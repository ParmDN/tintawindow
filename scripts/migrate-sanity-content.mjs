// Prepared only. Default mode reads local mappings; no Sanity operation occurs without an explicit flag.
import {sources, migrationClient, publishedDocuments, mergeMissing, scaffold, seedDocuments, normalizePageContent} from './lib/sanity-migration.mjs';
const {manifest, defaults} = await sources();
const apply = process.argv.includes('--apply'), preview = process.argv.includes('--preview'), seedMissing = process.argv.includes('--seed-missing');
const blogFields = {
  banner: ['eyebrow', 'heading', 'intro', 'image'], categoryFilters: ['enabled', 'allLabel', 'categories', 'emptyState'],
  featuredArticles: ['enabled', 'heading', 'selectionMode', 'limit', 'posts'],
  internalCta: ['enabled', 'eyebrow', 'heading', 'intro', 'image', 'body', 'actions'],
  sidebar: ['enabled', 'heading', 'intro', 'categories', 'posts', 'limit', 'body'],
  footerCta: ['enabled', 'eyebrow', 'heading', 'intro', 'image', 'body', 'actions'],
};
if (!apply && !preview) {
  console.log(JSON.stringify({mode: 'local-only manifest; no network or writes', documents: manifest.documents.map(({targetId, sections}) => ({targetId, sources: sections.map(section => section.sourceId)}))}, null, 2));
} else {
  try {
    const client = migrationClient();
    const seeds = seedMissing ? await seedDocuments() : [];
    const docs = await publishedDocuments(client, [...seeds.map(doc => doc._id), ...manifest.documents.flatMap(recipe => [recipe.targetId, ...recipe.sections.map(section => section.sourceId)])]);
    const drafts = seedMissing ? new Set((await client.withConfig({perspective: 'raw'}).fetch('*[_id in $ids]{_id}', {ids: seeds.map(doc => 'drafts.' + doc._id)})).map(doc => doc._id)) : new Set();
    const missing = seeds.filter(doc => !docs.has(doc._id) && !drafts.has('drafts.' + doc._id));
    // A missing page-settings document can still have published section content. Preserve that content.
    for (const seed of missing) {
      const recipe = manifest.documents.find(recipe => recipe.targetId === seed._id);
      if (!recipe) continue;
      for (const section of recipe.sections) {
        const current = docs.get(section.sourceId);
        const expected = recipe.targetType === 'pageSettings' ? 'pageSection' : 'blogPageSection';
        if (current && current._type !== expected) throw new Error('Source type mismatch');
        const source = scaffold(mergeMissing(defaults[section.sourceId], current));
        const {_id, _type, _rev, _createdAt, _updatedAt, variant, ...content} = source;
        const fields = recipe.targetType === 'pageSettings' ? content : Object.fromEntries(blogFields[section.key].filter(key => Object.hasOwn(content, key)).map(key => [key, content[key]]));
        if (recipe.targetType === 'pageSettings') {
          seed.content ??= [];
          const index = seed.content.findIndex(item => item._key === section.key);
          const entry = {...fields, _type: section.type, _key: section.key};
          if (index >= 0) seed.content[index] = entry; else seed.content.push(entry);
        } else seed.content[section.key] = {...fields, _type: section.type};
      }
    }
    const plans = [];
    for (const recipe of manifest.documents) {
      const target = docs.get(recipe.targetId);
      if (!target || target._type !== recipe.targetType || !target._rev || target.content === null) continue;
      if (recipe.targetType === 'pageSettings') {
        const content = normalizePageContent(target).content ?? [];
        if (!Array.isArray(content)) throw new Error('Unexpected page content shape');
        const next = [...content];
        for (const section of recipe.sections) {
          if (next.some(item => item._key === section.key)) continue;
          const current = docs.get(section.sourceId);
          if (current && current._type !== 'pageSection') throw new Error('Source type mismatch');
          const {_id, _type, _rev, _createdAt, _updatedAt, variant, ...fields} = scaffold(mergeMissing(defaults[section.sourceId], current));
          next.push({...fields, _type: section.type, _key: section.key});
        }
        if (next.length !== content.length || !Array.isArray(target.content)) plans.push({id: target._id, revision: target._rev, patch: {content: next}, replace: true});
        continue;
      }
      if (target.content !== undefined && (typeof target.content !== 'object' || Array.isArray(target.content))) continue;
      const additions = {};
      for (const section of recipe.sections) {
        if (target.content && Object.hasOwn(target.content, section.key)) continue;
        const current = docs.get(section.sourceId);
        const expected = recipe.targetType === 'pageSettings' ? 'pageSection' : 'blogPageSection';
        if (current && current._type !== expected) throw new Error('Source type mismatch');
        const source = scaffold(mergeMissing(defaults[section.sourceId], current));
        const {_id, _type, _rev, _createdAt, _updatedAt, variant, ...content} = source;
        const fields = recipe.targetType === 'pageSettings' ? content : Object.fromEntries(blogFields[section.key].filter(key => Object.hasOwn(content, key)).map(key => [key, content[key]]));
        additions[section.key] = {...fields, _type: section.type};
      }
      if (!Object.keys(additions).length) continue;
      const patch = target.content === undefined ? {content: {_type: recipe.contentType, ...additions}} : Object.fromEntries(Object.entries(additions).map(([key, value]) => ['content.' + key, value]));
      if (target.content && !Object.hasOwn(target.content, '_type')) patch['content._type'] = recipe.contentType;
      plans.push({id: target._id, revision: target._rev, patch});
    }
    console.log(JSON.stringify({mode: apply ? 'approved apply' : 'read-only preview', missingDocuments: missing.map(doc => doc._id), plans: plans.map(plan => ({id: plan.id, fields: Object.keys(plan.patch)}))}, null, 2));
    if (apply && missing.length) {
      let transaction = client.transaction();
      for (const doc of missing) transaction = transaction.createIfNotExists(doc);
      await transaction.commit();
    }
    if (apply) for (const plan of plans) {
      const patch = client.patch(plan.id).ifRevisionId(plan.revision);
      await (plan.replace ? patch.set(plan.patch) : patch.setIfMissing(plan.patch)).commit();
    }
  } catch {
    console.error('Content migration stopped. Review configuration, source types and revision conflicts. No secrets or document bodies are logged.');
    process.exitCode = 1;
  }
}
