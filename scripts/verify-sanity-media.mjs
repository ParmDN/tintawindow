// Read-only remote verification; saves only a local result report.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {migrationClient, sources, normalizeImageRow, root, at} from './lib/sanity-migration.mjs';

const directory = resolve(root, '.sanity/media-import-backups');
const journal = JSON.parse(await readFile(resolve(directory, 'normalization-journal.json'), 'utf8'));
const before = (await readFile(resolve(directory, journal.backupName), 'utf8')).trim().split('\n').map(line => JSON.parse(line));
const {manifest} = await sources();
const client = migrationClient();
const ids = [...new Set(manifest.images.map(row => row.documentId))];
const docs = new Map((await client.fetch('*[_id in $ids]', {ids})).map(doc => [doc._id, doc]));
const assets = new Map((await client.fetch('*[_type == "sanity.imageAsset"]{_id,sha1hash}')).map(asset => [asset._id, asset]));
const sourceHashes = new Map();
for (const source of new Set(manifest.images.map(row => row.source))) {
  const bytes = await readFile(resolve(root, 'public', source.slice(1)));
  sourceHashes.set(source, createHash('sha1').update(bytes).digest('hex'));
}
let linked = 0;
for (const original of manifest.images) {
  const doc = docs.get(original.documentId);
  const row = Array.isArray(doc?.content) ? normalizeImageRow(original) : original;
  const image = at(doc, row.imageTokens);
  assert(image?.asset?._ref, 'Missing image reference: ' + row.documentId);
  assert.equal(assets.get(image.asset._ref)?.sha1hash, sourceHashes.get(row.source), 'Image checksum mismatch: ' + row.documentId);
  linked++;
}

function preserve(expected, actual, path = '', top = false) {
  if (Array.isArray(expected)) {
    assert(Array.isArray(actual), path + ' must remain an array');
    assert.equal(actual.length, expected.length, path + ' array length changed');
    expected.forEach((value, index) => preserve(value, actual[index], path + '[' + index + ']'));
  } else if (expected && typeof expected === 'object') {
    assert(actual && typeof actual === 'object', path + ' object missing');
    for (const [key, value] of Object.entries(expected)) {
      if (top && ['_rev', '_updatedAt'].includes(key)) continue;
      preserve(value, actual[key], path + '.' + key);
    }
  } else assert.deepEqual(actual, expected, 'Original value changed: ' + path);
}
let verifiedDocuments = 0, verifiedSections = 0;
for (const original of before.filter(doc => ids.includes(doc._id))) {
  const actual = docs.get(original._id);
  assert(actual, 'Original document missing: ' + original._id);
  let expected = original, comparable = actual;
  if (original._type === 'pageSettings' && original.content && !Array.isArray(original.content)) {
    assert(Array.isArray(actual.content), original._id + ' not converted');
    const {_type, ...originalSections} = original.content;
    const restored = Object.fromEntries(actual.content.map(({_key, ...section}) => [_key, section]));
    assert.deepEqual(Object.keys(restored).sort(), Object.keys(originalSections).sort(), 'Section identities changed');
    expected = {...original, content: originalSections};
    comparable = {...actual, content: restored};
    verifiedSections += actual.content.length;
  }
  preserve(expected, comparable, original._id, true);
  verifiedDocuments++;
}
for (const entry of journal.pages) assert(Array.isArray(docs.get(entry.id)?.content), 'Converted page missing');
const stats = await client.request({uri: '/data/stats/' + client.config().dataset});
assert(stats.fields.count.value <= stats.fields.count.limit, 'Dataset remains above attribute limit');
const report = {
  verifiedAt: new Date().toISOString(), backupName: journal.backupName,
  convertedPages: journal.pages.length, preservedDocuments: verifiedDocuments,
  preservedSections: verifiedSections, linkedPlacements: linked,
  uniqueImageFiles: sourceHashes.size, imageAssets: assets.size,
  attributes: stats.fields.count, contentLoss: false,
};
await writeFile(resolve(directory, 'verification.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
