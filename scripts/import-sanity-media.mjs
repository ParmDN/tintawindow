// Prepared only. Default mode reads a local manifest. No uploads occur without --apply.
import {readFile, realpath, mkdir, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {resolve, basename, sep} from 'node:path';
import {sources, migrationClient, publishedDocuments, seedDocuments, normalizePageContent, normalizeImageRow, root, fieldPath, at} from './lib/sanity-migration.mjs';
const {manifest} = await sources();
const normalizePages = process.argv.includes('--normalize-page-content');
const allowStagedNormalization = process.argv.includes('--allow-staged-normalization');
if (normalizePages) manifest.images = manifest.images.map(normalizeImageRow);
const apply = process.argv.includes('--apply'), preview = process.argv.includes('--preview');
const seedMissing = process.argv.includes('--seed-missing');
if (!apply && !preview) {
  console.log(JSON.stringify({mode: 'local-only manifest; no network or writes', slots: manifest.images.map(row => ({id: row.documentId, field: fieldPath(row.imageTokens), source: row.source, alt: row.alt}))}, null, 2));
} else {
  let stage = 'preflight';
  try {
    const client = migrationClient();
    const docs = await publishedDocuments(client, manifest.images.map(row => row.documentId));
    const sourceFiles = new Map();
    const assetsRoot = await realpath(resolve(root, 'public/assets'));
    // Verify every local input before any remote writes or uploads.
    for (const source of new Set(manifest.images.map(row => row.source))) {
      if (!/^\/assets\/[a-zA-Z0-9_./-]+$/.test(source) || source.split('/').some(part => part === '..' || part === '.')) throw new Error('Unsafe asset path');
      const file = await realpath(resolve(root, 'public', source.slice(1)));
      if (!file.startsWith(assetsRoot + sep)) throw new Error('Unsafe asset path');
      const bytes = await readFile(file);
      sourceFiles.set(source, {bytes, sha: createHash('sha1').update(bytes).digest('hex'), filename: basename(file)});
    }
    const ids = [...new Set(manifest.images.map(row => row.documentId))];
    const drafts = new Set((await client.withConfig({perspective: 'raw'}).fetch('*[_id in $ids]{_id}', {ids: ids.map(id => 'drafts.' + id)})).map(doc => doc._id));
    const backupRoot = resolve(root, '.sanity/media-import-backups');
    const journalPath = resolve(backupRoot, 'normalization-journal.json');
    if (apply && normalizePages) {
      let journal;
      try {journal = JSON.parse(await readFile(journalPath, 'utf8'));} catch (error) {if (error.code !== 'ENOENT') throw error;}
      if (journal?.stage === 'cleared') {
        let recovery = client.transaction();
        for (const entry of journal.pages) {
          const current = docs.get(entry.id);
          if (!ids.includes(entry.id) || !current || current._rev !== entry.clearedRevision || current.content !== undefined) throw new Error('Normalization recovery requires review');
          recovery = recovery.patch(entry.id, patch => patch.ifRevisionId(current._rev).setIfMissing({content: entry.content}));
        }
        await recovery.commit();
        journal.stage = 'restored';
        await writeFile(journalPath, JSON.stringify(journal, null, 2));
        for (const [id, doc] of await publishedDocuments(client, journal.pages.map(entry => entry.id))) docs.set(id, doc);
      }
    }
    const legacyPages = normalizePages ? [...docs.values()].filter(doc => doc._type === 'pageSettings' && doc.content && !Array.isArray(doc.content)) : [];
    if (apply && legacyPages.length) {
      stage = 'normalize page sections';
      await mkdir(backupRoot, {recursive: true});
      const approved = JSON.parse(await readFile(resolve(backupRoot, 'status-and-plan.json'), 'utf8'));
      const approvedIds = new Set(approved.normalization.map(entry => entry.id));
      if (legacyPages.some(doc => !approvedIds.has(doc._id))) throw new Error('Page outside approved conversion scope');
      const backupName = 'full-production-' + Date.now() + '.ndjson';
      const fullBackup = await client.withConfig({perspective: 'raw'}).fetch('*[]');
      await writeFile(resolve(backupRoot, backupName), fullBackup.map(doc => JSON.stringify(doc)).join('\n') + '\n', {flag: 'wx'});
      const saved = (await readFile(resolve(backupRoot, backupName), 'utf8')).trim().split('\n').map(line => JSON.parse(line));
      assert.deepEqual(saved, fullBackup, 'Dataset backup must round-trip before any content changes');
      const pages = legacyPages.map(doc => {
        const content = normalizePageContent(doc).content;
        const restored = Object.fromEntries(content.map(({_key, ...value}) => [_key, value]));
        const {_type, ...original} = doc.content;
        assert.deepEqual(restored, original, 'Conversion must preserve every section value');
        return {id: doc._id, originalRevision: doc._rev, content};
      });
      const journal = {stage: 'prepared', backupName, pages};
      await writeFile(journalPath, JSON.stringify(journal, null, 2));
      let transaction = client.transaction();
      const stats = await client.request({uri: '/data/stats/' + client.config().dataset});
      if (stats.fields.count.value > stats.fields.count.limit) {
        if (!allowStagedNormalization) throw new Error('Explicit approval for staged production normalization required');
        // Sanity blocks added attribute paths while over quota. Remove only the
        // backed-up old paths first; the website retains its local fallbacks.
        for (const doc of legacyPages) transaction = transaction.patch(doc._id, patch => patch.ifRevisionId(doc._rev).unset(['content']));
        await transaction.commit();
        const cleared = await publishedDocuments(client, legacyPages.map(doc => doc._id));
        transaction = client.transaction();
        for (const entry of pages) {
          const current = cleared.get(entry.id);
          if (!current || current.content !== undefined) throw new Error('Concurrent page change during normalization');
          entry.clearedRevision = current._rev;
          transaction = transaction.patch(entry.id, patch => patch.ifRevisionId(current._rev).setIfMissing({content: entry.content}));
        }
        journal.stage = 'cleared';
        await writeFile(journalPath, JSON.stringify(journal, null, 2));
        await transaction.commit();
      } else {
        for (const doc of legacyPages) transaction = transaction.patch(doc._id, patch => patch.ifRevisionId(doc._rev).set({content: normalizePageContent(doc).content}));
        await transaction.commit();
      }
      for (const [id, doc] of await publishedDocuments(client, legacyPages.map(doc => doc._id))) docs.set(id, doc);
      for (const entry of pages) assert.deepEqual(docs.get(entry.id)?.content, entry.content, 'Restored content must exactly match the conversion');
      journal.stage = 'restored';
      await writeFile(journalPath, JSON.stringify(journal, null, 2));
      console.log(JSON.stringify({normalizedPages: legacyPages.length, backupSaved: true, contentVerified: true}));
    } else if (preview) for (const doc of legacyPages) docs.set(doc._id, normalizePageContent(doc));
    const missing = seedMissing ? (await seedDocuments())
      .filter(doc => ids.includes(doc._id) && !docs.has(doc._id) && !drafts.has('drafts.' + doc._id))
      .map(doc => normalizePages ? normalizePageContent(doc) : doc)
      .map(doc => doc._type === 'pageSettings' && Array.isArray(doc.sections)
        // Legacy navigation links must not require seeding unrelated text-only sections.
        ? {...doc, sections: doc.sections.map(reference => ({...reference, _weak: true}))}
        : doc) : [];
    if (apply && missing.length) {
      let transaction = client.transaction();
      for (const doc of missing) transaction = transaction.createIfNotExists(doc);
      await transaction.commit();
      for (const [id, doc] of await publishedDocuments(client, missing.map(doc => doc._id))) docs.set(id, doc);
    } else if (preview) for (const doc of missing) docs.set(doc._id, doc);
    console.log(JSON.stringify({mode: apply ? 'apply' : 'preview', uniqueFiles: sourceFiles.size, totalBytes: [...sourceFiles.values()].reduce((sum, file) => sum + file.bytes.length, 0), missingDocumentsToSeed: missing.length, preservedDraftDocuments: drafts.size}));
    const plan = [];
    let skipped = 0, uploaded = 0;
    for (const originalRow of manifest.images) {
      const row = Array.isArray(docs.get(originalRow.documentId)?.content) ? normalizeImageRow(originalRow) : originalRow;
      const doc = docs.get(row.documentId), slot = row.slotTokens ? at(doc, row.slotTokens) : undefined;
      if (!doc || doc._type !== row.documentType || (row.slotTokens && (!slot || slot.fallbackSrc !== row.source || slot.path !== row.position)) || (!/^\/assets\/[a-zA-Z0-9_./-]+$/.test(row.source) || row.source.split('/').some(part => part === '..' || part === '.'))) {skipped++; continue;}
      const current = at(doc, row.imageTokens);
      // Null/empty objects and any existing asset are preserved. Add an asset only to a known image scaffold.
      if (current !== undefined && (!current || current._type !== 'accessibleImage' || Object.hasOwn(current, 'asset'))) {skipped++; continue;}
      plan.push({row, doc, current});
    }
    if (apply && plan.length) {
      const needed = new Map(plan.map(({row}) => {const file = sourceFiles.get(row.source); return [file.sha, file];}));
      stage = 'asset lookup';
      const assets = new Map((await client.fetch('*[_type == "sanity.imageAsset" && sha1hash in $hashes]{_id,sha1hash}', {hashes: [...needed.keys()]})).map(asset => [asset.sha1hash, asset._id]));
      const reused = assets.size;
      const queue = [...needed.values()].filter(file => !assets.has(file.sha));
      let nextFile = 0;
      stage = 'asset upload';
      // Upload distinct files with bounded concurrency; a repeated placement reuses its hash.
      const workers = await Promise.allSettled(Array.from({length: Math.min(3, queue.length)}, async () => {
        while (nextFile < queue.length) {
          const file = queue[nextFile++];
          const asset = await client.assets.upload('image', file.bytes, {filename: file.filename});
          assets.set(file.sha, asset._id); uploaded++;
          if (uploaded % 5 === 0 || uploaded === queue.length) console.log(JSON.stringify({uploaded, remainingUploads: queue.length - uploaded, reused}));
        }
      }));
      const failed = workers.find(result => result.status === 'rejected');
      if (failed) throw failed.reason;
      const patches = new Map();
      for (const {row, doc, current} of plan) {
        const ref = {_type: 'reference', _ref: assets.get(sourceFiles.get(row.source).sha)};
        if (!ref._ref) throw new Error('Missing imported asset');
        const patch = current === undefined ? {[fieldPath(row.imageTokens)]: {_type: 'accessibleImage', asset: ref, alt: row.alt, decorative: row.alt === ''}} : {[fieldPath(row.imageTokens) + '.asset']: ref};
        if (!patches.has(doc._id)) patches.set(doc._id, {revision: doc._rev, fields: {}, count: 0});
        const entry = patches.get(doc._id);
        Object.assign(entry.fields, patch); entry.count++;
      }
      stage = 'link image fields';
      const entries = [...patches.entries()];
      let linked = 0;
      for (let offset = 0; offset < entries.length; offset += 20) {
        const batch = entries.slice(offset, offset + 20);
        let transaction = client.transaction();
        for (const [id, patch] of batch) transaction = transaction.patch(id, update => update.ifRevisionId(patch.revision).setIfMissing(patch.fields));
        await transaction.commit();
        linked += batch.reduce((sum, [, patch]) => sum + patch.count, 0);
        console.log(JSON.stringify({linked, totalToLink: plan.length}));
      }
      console.log(JSON.stringify({mode: 'approved apply', planned: plan.length, skipped, uploaded, reused}));
    } else console.log(JSON.stringify({mode: apply ? 'approved apply' : 'read-only preview', planned: plan.length, skipped, uploaded: 0}));
  } catch (error) {
    console.error('Media import stopped. Review configuration, source slots, permissions and revision conflicts. No secrets are logged.');
    console.error(JSON.stringify({stage, status: error.statusCode, code: error.code, type: error.response?.body?.error?.type, description: error.response?.body?.error?.description}));
    process.exitCode = 1;
  }
}
