const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const ts = require('typescript');

// Load the actual TypeScript modules with the project's existing compiler.
for (const extension of ['.ts', '.tsx']) {
  require.extensions[extension] = (module, filename) => module._compile(ts.transpileModule(readFileSync(filename, 'utf8'), {
    compilerOptions: {target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true},
  }).outputText, filename);
}

process.env.NEXT_PUBLIC_SITE_URL = 'https://www.tintawindow.co.nz';
const {pageRegistry} = require('../sanity/pageRegistry.ts');
const defaults = require('../sanity/defaults.json');
const {initialDocument} = require('../sanity/contentMap.ts');
const {indexingEnabled, sitemapEntry} = require('../lib/seo.ts');
const robots = require('../app/robots.ts').default;
const origin = process.env.NEXT_PUBLIC_SITE_URL;

test('non-www requests redirect to the configured www host, preserving paths and queries', async () => {
  const {unstable_getResponseFromNextConfig, getRedirectUrl} = require('next/experimental/testing/server');
  const nextConfig = require('../next.config.ts').default;
  for (const path of ['/', '/locations/christchurch?source=quote&film=privacy']) {
    const response = await unstable_getResponseFromNextConfig({url: 'https://tintawindow.co.nz' + path, nextConfig});
    assert.equal(response.status, 308);
    assert.equal(getRedirectUrl(response), origin + path);
  }
  for (const host of ['www.tintawindow.co.nz', 'localhost:3000', 'tintawindow.vercel.app', 'tintawindowXcoXnz']) {
    const response = await unstable_getResponseFromNextConfig({url: 'http://' + host + '/about', nextConfig});
    assert.equal(response.status, 200, host);
    assert.equal(getRedirectUrl(response), null, host);
  }
});

test('every page initializes without references to uncreated section documents', () => {
  for (const page of pageRegistry) {
    const value = initialDocument(page.id);
    assert.equal(value._type, 'pageSettings', page.id);
    assert.equal(Object.hasOwn(value, 'sections'), false, page.id);
    assert.deepEqual(value.seo, defaults[page.id].seo, page.id);
    assert.equal(value.path, page.path);
    if (!['home', 'review'].includes(page.type)) assert.equal(value.content.length, page.sections.length, page.id);
  }
  // Original migration evidence stays intact; initialization must not mutate it.
  assert.equal(defaults['page.home'].sections[2]._ref, 'section.home.03');
});

test('Home Page can publish without a social image and selected images still require alt text', async () => {
  const {createSchema, validateDocument} = require('sanity');
  const {schemaTypes} = require('../sanity/schemas/index.ts');
  const schema = createSchema({name: 'test', types: schemaTypes});
  // Sanity 3's validation scheduler uses window timers, including in Node.
  const previousWindow = global.window;
  global.window = {setTimeout, clearTimeout};
  const asset = {_type: 'reference', _ref: 'image-test-100x100-png'};
  const cases = [
    {name: 'unset image', image: undefined, invalid: false},
    {name: 'empty image', image: {_type: 'accessibleImage'}, invalid: false},
    {name: 'empty image with defaults', image: {_type: 'accessibleImage', decorative: false}, invalid: false},
    {name: 'selected image missing alt', image: {_type: 'accessibleImage', asset}, invalid: true},
    {name: 'selected image with blank alt', image: {_type: 'accessibleImage', asset, alt: '   '}, invalid: true},
    {name: 'selected image with alt', image: {_type: 'accessibleImage', asset, alt: 'Sunlit Christchurch home'}, invalid: false},
    {name: 'selected decorative image', image: {_type: 'accessibleImage', asset, decorative: true}, invalid: false},
  ];
  try {
    for (const {name, image, invalid} of cases) {
      const page = initialDocument('page.home');
      const markers = await validateDocument({
        document: {...page, _id: 'drafts.page.home', seo: {...page.seo, ogImage: image}},
        workspace: {schema},
        getDocumentExists: async () => true,
        getClient: () => {throw new Error('Document validation must not make network requests');},
      });
      const errors = markers.filter(marker => marker.level === 'error');
      assert.equal(errors.length, invalid ? 1 : 0, name + ': ' + JSON.stringify(errors));
      if (invalid) assert.deepEqual(errors[0].path, ['seo', 'ogImage', 'alt']);
    }
  } finally {
    if (previousWindow === undefined) delete global.window;
    else global.window = previousWindow;
  }
});

test('the complete Studio menu and Home Page document panes serialize', () => {
  const {createSchema} = require('sanity');
  const {createStructureBuilder} = require('sanity/structure');
  const config = require('../sanity.config.ts').default;
  const content = Array.isArray(config) ? config[0] : config;
  const schema = createSchema({name: 'test', types: content.schema.types});
  const templates = content.schema.templates(content.schema.types.filter(type => type.type === 'document').map(type => ({
    id: type.name, title: type.title || type.name, schemaType: type.name, value: {_type: type.name},
  })));
  const source = {...content, schema, templates, document: {...content.document, resolveNewDocumentOptions: () => []}, i18n: {t: key => key}};
  const S = createStructureBuilder({source, perspectiveStack: ['published']});
  const {structureFor} = require('../sanity/structure.ts');
  for (const includeSubmissions of [false, true]) {
    const tree = structureFor(includeSubmissions)(S, {getClient: () => ({withConfig() {return this;}})}).serialize();
    const home = tree.items.find(item => item.id === 'home-page').child;
    assert.equal(home.items.length, pageRegistry.find(page => page.type === 'home').sections.length + 1);
    for (const item of home.items) {
      assert.equal(item.child.options.id, item.id);
      assert.equal(initialDocument(item.child.options.templateParameters.id)._type, item.child.options.type);
    }
    assert.equal(tree.items.some(item => item.id === 'form-submissions'), includeSubmissions);
  }
});

test('robots and indexing use the same switch and always block previews', () => {
  for (const enabled of ['false', 'true']) for (const environment of ['development', 'production', 'preview']) {
    process.env.SITE_INDEXING_ENABLED = enabled;
    process.env.VERCEL_ENV = environment;
    const expected = enabled === 'true' && environment !== 'preview';
    assert.equal(indexingEnabled(), expected);
    const value = robots();
    assert.equal(value.sitemap, origin + '/sitemap.xml');
    if (expected) {
      assert.equal(value.rules.allow, '/');
      for (const path of ['/studio', '/api/', '/thank-you', '/design-review']) assert.ok(value.rules.disallow.includes(path));
    } else assert.equal(value.rules.disallow, '/');
  }
});

test('sitemap entries respect noindex, exclusions, canonical URLs and valid dates', () => {
  const excluded = new Set(['/about']);
  const visible = {noindex: false};
  assert.deepEqual(sitemapEntry('/', visible, excluded), {url: origin + '/'});
  assert.equal(sitemapEntry('/about/', visible, excluded), undefined);
  assert.equal(sitemapEntry('/contact-for-window-tinting', undefined, excluded), undefined);
  assert.equal(sitemapEntry('/blog/hidden', {noindex: true}, excluded, false), undefined);
  assert.deepEqual(sitemapEntry('/blog/advice', undefined, excluded, false), {url: origin + '/blog/advice'});
  for (const path of ['/studio', '/studio/structure', '/api/forms/quote', '/design-review/project-story', '/thank-you', '/404.html', '//example.com', '/blog?page=2']) {
    assert.equal(sitemapEntry(path, visible, excluded), undefined, path);
  }
  assert.equal(sitemapEntry('/blog/copy', {...visible, canonical: 'https://example.com/original'}, excluded), undefined);
  assert.equal(sitemapEntry('/blog/copy', {...visible, canonical: origin + '/blog/original'}, excluded), undefined);
  assert.deepEqual(sitemapEntry('/blog/advice', {...visible, canonical: origin + '/blog/advice'}, excluded), {url: origin + '/blog/advice'});
  const dated = sitemapEntry('/blog/advice', visible, excluded, false, ['invalid', '2026-12-01T00:00:00Z']);
  assert.equal(dated.lastModified.toISOString(), '2026-12-01T00:00:00.000Z');
  assert.equal(Object.hasOwn(sitemapEntry('/', visible, excluded, false, ['invalid']), 'lastModified'), false);
});

test('sitemap combines CMS pages, posts, services, locations and taxonomy without duplicates', async () => {
  const fixtures = {
    '../lib/sanity/fetch.ts': {
      getGlobals: async () => ({'global.sitemap': {excludedPaths: ['/about/', '/blog/excluded']}}),
      readSeoDocuments: async () => Object.fromEntries(pageRegistry.map(page => [page.id, {seo: {noindex: false}}])),
    },
    '../lib/sanity/blog.ts': {
      getBlogSections: async () => ({'blogPage.seo': {seo: {noindex: false}}}),
      getBlogSitemap: async () => [
        {slug: 'advice', publishedAt: '2026-12-01'}, {slug: 'advice', _updatedAt: 'invalid'},
        {slug: 'hidden', seo: {noindex: true}}, {slug: 'excluded'}, {slug: 'bad/path'},
      ],
      getBlogCategories: async () => [{slug: 'privacy', seo: {noindex: false}}, {slug: 'hidden', seo: {noindex: true}}],
      getBlogTags: async () => [{slug: 'glare', seo: {noindex: false}}],
    },
    '../lib/sanity/collections.ts': {
      getCollectionPages: async () => [
        {path: '/locations/new-area', seo: {noindex: false}},
        {path: '/residential-window-tinting/new-film', seo: {noindex: false}},
        {path: '/locations/hidden', seo: {noindex: true}}, {path: '/about', seo: {noindex: false}},
      ],
      collectionPath: document => document.path,
    },
  };
  const previous = new Map();
  const sitemapPath = require.resolve('../app/sitemap.ts');
  try {
    for (const [path, exports] of Object.entries(fixtures)) {
      const id = require.resolve(path);
      previous.set(id, require.cache[id]);
      require.cache[id] = {id, filename: id, loaded: true, exports};
    }
    delete require.cache[sitemapPath];
    const sitemap = require(sitemapPath).default;
    process.env.SITE_INDEXING_ENABLED = 'true';
    process.env.VERCEL_ENV = 'production';
    const entries = await sitemap();
    const urls = entries.map(entry => entry.url);
    assert.equal(new Set(urls).size, urls.length);
    for (const path of ['/', '/blog', '/blog/advice', '/locations/new-area', '/residential-window-tinting/new-film', '/blog/category/privacy', '/blog/tag/glare']) assert.ok(urls.includes(origin + path), path);
    for (const path of ['/about', '/blog/excluded', '/blog/hidden', '/locations/hidden', '/thank-you', '/design-review', '/404.html']) assert.ok(!urls.includes(origin + path), path);
    process.env.SITE_INDEXING_ENABLED = 'false';
    assert.deepEqual(await sitemap(), []);
    process.env.SITE_INDEXING_ENABLED = 'true';
    process.env.VERCEL_ENV = 'preview';
    assert.deepEqual(await sitemap(), []);
  } finally {
    delete require.cache[sitemapPath];
    for (const [id, module] of previous) {if (module) require.cache[id] = module; else delete require.cache[id];}
  }
});
