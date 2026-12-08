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

function runtimeDocument(readyState = 'complete') {
  const events = new EventTarget(), appended = [], elements = new Map();
  class Script extends EventTarget {
    dataset = {};
    remove() {elements.delete(this.dataset.siteRuntime);}
  }
  return {
    readyState, appended,
    querySelector: selector => elements.get(selector.match(/data-site-runtime="([^"]+)"/)?.[1]),
    createElement: () => new Script(),
    addEventListener: (...args) => events.addEventListener(...args),
    dispatchEvent: event => events.dispatchEvent(event),
    body: {append(script) {appended.push(script); elements.set(script.dataset.siteRuntime, script);}},
  };
}
const nextRuntimeTask = () => new Promise(resolve => setImmediate(resolve));

test('website controls wait for the page commit and complete HTML, then load once in order', async () => {
  const previousDocument = global.document;
  const runtimePath = require.resolve('../lib/siteScripts.ts');
  const previousRuntime = require.cache[runtimePath];
  delete require.cache[runtimePath];
  const document = global.document = runtimeDocument('loading');
  try {
    const React = require('react');
    const {renderToStaticMarkup} = require('react-dom/server');
    const {PageScripts} = require('../components/layout/PageScripts.tsx');
    assert.equal(renderToStaticMarkup(React.createElement(PageScripts)), '');
    assert.equal(document.appended.length, 0, 'server rendering must not start DOM scripts');
    const {loadSiteScripts, siteScriptSources} = require(runtimePath);
    const first = loadSiteScripts();
    assert.equal(loadSiteScripts(), first, 'Strict Mode must share the pending load');
    assert.equal(document.appended.length, 0, 'streamed footer must finish parsing');
    document.readyState = 'interactive';
    document.dispatchEvent(new Event('DOMContentLoaded'));
    await nextRuntimeTask();
    for (const [index, source] of siteScriptSources.entries()) {
      assert.equal(document.appended.length, index + 1);
      assert.equal(document.appended[index].src, source);
      assert.equal(document.appended[index].async, false);
      document.appended[index].dispatchEvent(new Event('load'));
      await nextRuntimeTask();
    }
    await first;
    await loadSiteScripts();
    assert.equal(document.appended.length, 3, 'a repeated mount must not duplicate listeners or carousels');
  } finally {
    if (previousDocument === undefined) delete global.document; else global.document = previousDocument;
    if (previousRuntime) require.cache[runtimePath] = previousRuntime; else delete require.cache[runtimePath];
    delete require.cache[require.resolve('../components/layout/PageScripts.tsx')];
  }
});

test('website script loading can retry a failed request without reexecuting loaded scripts', async () => {
  const previousDocument = global.document;
  const runtimePath = require.resolve('../lib/siteScripts.ts');
  const previousRuntime = require.cache[runtimePath];
  delete require.cache[runtimePath];
  const document = global.document = runtimeDocument();
  try {
    const {loadSiteScripts} = require(runtimePath);
    const first = loadSiteScripts();
    document.appended[0].dispatchEvent(new Event('load'));
    await nextRuntimeTask();
    document.appended[1].dispatchEvent(new Event('error'));
    await assert.rejects(first, /Could not load website controls: \/site.js/);
    const retry = loadSiteScripts();
    await nextRuntimeTask();
    assert.deepEqual(document.appended.map(script => script.src), ['/enquiry-flow.js', '/site.js', '/site.js']);
    document.appended[2].dispatchEvent(new Event('load'));
    await nextRuntimeTask();
    document.appended[3].dispatchEvent(new Event('load'));
    await retry;
    assert.equal(document.appended.filter(script => script.src === '/enquiry-flow.js').length, 1);
  } finally {
    if (previousDocument === undefined) delete global.document; else global.document = previousDocument;
    if (previousRuntime) require.cache[runtimePath] = previousRuntime; else delete require.cache[runtimePath];
  }
});

test('quote notification formats every enquiry field and keeps source URLs on the configured domain', () => {
  const {quoteTemplate} = require('../lib/forms/templates/quote.ts');
  const {parse} = require('node-html-parser');
  const data = {name: 'Taylor Brown', email: 'taylor@example.com', phone: '+64 21 123 4567', city: 'Christchurch', property: 'Residential', services: ['Residential: Heat Control', 'Residential: Privacy'], message: 'Afternoon heat\nPlease keep the view.', measurements: 'Two windows\n1200 x 1800 mm', photos: [{name: 'lounge-window.jpg', type: 'image/jpeg', size: 1572864}], formId: 'contact'};
  const result = quoteTemplate(data, 'http://localhost:3000/contact-for-window-tinting?private=value', new Date('2026-12-04T10:00:00Z'));
  const root = parse(result.html);
  for (const value of ['Taylor Brown', 'Christchurch', 'Residential: Heat Control', 'Residential: Privacy', 'Afternoon heat', '1200 x 1800 mm', 'lounge-window.jpg', '1.5 MB', 'Contact page', 'New Zealand time', 'Photos (1)']) assert.ok(root.textContent.includes(value), value);
  assert.ok(root.querySelector('a[href="mailto:taylor@example.com"]'));
  assert.ok(root.querySelector('a[href="tel:+64211234567"]'));
  assert.ok(root.querySelector('a[href="https://www.tintawindow.co.nz/contact-for-window-tinting"]'));
  assert.ok(!result.html.includes('localhost') && !result.html.includes('private=value'));
  assert.ok(result.html.includes('Afternoon heat<br>Please keep the view.'));
  assert.ok(result.text.includes(data.message) && result.text.includes(data.measurements));
  assert.ok(result.text.includes('lounge-window.jpg') && result.text.includes('taylor@example.com'));
});

test('quote notification escapes user HTML and handles optional fields without unsafe links', () => {
  const {quoteTemplate, quoteSubject} = require('../lib/forms/templates/quote.ts');
  const {parse} = require('node-html-parser');
  const data = {name: '<img src=x onerror=alert(1)>', email: 'customer?bcc=other@example.com', phone: 'javascript:alert(1)', city: 'Test\r\nBcc: unwanted', property: 'Unsure', services: [], message: '<script>alert(1)</script>\nA & B', measurements: '', photos: [], formId: 'quote-popup'};
  const result = quoteTemplate(data, 'javascript:alert(1)');
  const root = parse(result.html);
  assert.equal(root.querySelectorAll('script,img').length, 0);
  assert.ok(root.textContent.includes(data.name) && root.textContent.includes('<script>alert(1)</script>'));
  assert.ok(!result.html.includes('href="javascript:') && !result.html.includes('href="tel:'));
  assert.ok(result.html.includes('mailto:customer%3Fbcc%3Dother@example.com'));
  assert.ok(result.html.includes('No photos were attached') && result.html.includes('Get a Quote popup'));
  assert.ok(result.text.includes('Not supplied') && result.text.includes('Help me choose'));
  assert.ok(!/[\r\n]/.test(quoteSubject(data)));
});

test('enquiry confirmation accepts only a fresh receipt from a supported form', () => {
  const {parseEnquiryReceipt} = require('../lib/forms/confirmation.ts');
  const now = 1800000000000;
  const valid = {accepted: true, formId: 'contact', sourcePath: '/contact-for-window-tinting', createdAt: now};
  const parse = value => parseEnquiryReceipt(JSON.stringify(value), now);
  for (const formId of ['homepage', 'quote-popup', 'contact']) {
    assert.deepEqual(parse({...valid, formId}), {formId, sourcePath: valid.sourcePath});
  }
  for (const value of [null, {}, {...valid, accepted: false}, {...valid, formId: 'unknown'}, {...valid, sourcePath: '//example.com'}, {...valid, sourcePath: '/?email=private@example.com'}, {...valid, createdAt: now + 1}, {...valid, createdAt: now - 1800001}]) assert.equal(parse(value), null);
  assert.equal(parseEnquiryReceipt('invalid JSON', now), null);
  assert.equal(parseEnquiryReceipt(null, now), null);
});

test('enquiry completion stores attribution without mutating React confirmation markup', () => {
  const vm = require('node:vm');
  const stored = new Map();
  const destinations = [];
  const context = {window: {}, sessionStorage: {setItem: (key, value) => stored.set(key, value)}, location: {pathname: '/contact-for-window-tinting', assign: path => destinations.push(path)}};
  vm.runInNewContext(readFileSync(require.resolve('../public/enquiry-flow.js'), 'utf8'), context);
  context.window.tintEnquiry.complete('unknown');
  assert.equal(stored.size, 0);
  context.window.tintEnquiry.complete('contact');
  const {enquiryReceiptKey, parseEnquiryReceipt} = require('../lib/forms/confirmation.ts');
  const receipt = JSON.parse(stored.get(enquiryReceiptKey));
  assert.deepEqual(Object.keys(receipt).sort(), ['accepted', 'createdAt', 'formId', 'sourcePath']);
  assert.ok(parseEnquiryReceipt(stored.get(enquiryReceiptKey)));
  assert.deepEqual(destinations, ['/thank-you']);
});

test('Site Settings validates JSON-LD and the Search Console verification code', async () => {
  const {parseSchemaMarkup, serializeSchemaMarkup, validateSchemaMarkup, siteVerification, validateGoogleSiteVerification} = require('../lib/siteSettings.ts');
  const {globalContent} = require('../sanity/schemas/globalContent.ts');
  for (const name of ['schemaMarkup', 'googleSiteVerification', 'customHeadCode', 'customBodyCode']) {
    const field = globalContent.fields.find(field => field.name === name);
    assert.ok(field, name);
    for (const id of ['global.siteSettings', 'drafts.global.siteSettings']) assert.equal(field.hidden({document: {_id: id}}), false);
    assert.equal(field.hidden({document: {_id: 'global.contactDetails'}}), true);
  }
  assert.equal(validateSchemaMarkup(undefined), true);
  assert.equal(validateSchemaMarkup('  '), true);
  for (const value of ['invalid JSON', '<script>{}</script>', 'null', '[]', '[1]', '{"name":"Missing schema type"}']) {
    assert.equal(typeof validateSchemaMarkup(value), 'string', value);
    assert.equal(serializeSchemaMarkup(value), undefined, value);
  }
  const schema = {'@type': 'Organization', name: '</script><script>alert("test")</script>'};
  const json = serializeSchemaMarkup(JSON.stringify(schema));
  assert.ok(!json.includes('<'));
  assert.equal(JSON.parse(json).name, schema.name);
  assert.equal(JSON.parse(json)['@context'], 'https://schema.org');
  assert.equal(parseSchemaMarkup('{"@graph":[{"@type":"WebSite"}]}')['@graph'].length, 1);
  assert.equal(parseSchemaMarkup('[{"@type":"Organization"},{"@type":["WebSite","Thing"]}]').length, 2);
  assert.deepEqual(siteVerification(' code_123-abc '), {google: 'code_123-abc'});
  assert.equal(siteVerification(''), undefined);
  assert.equal(validateGoogleSiteVerification(undefined), true);
  assert.equal(typeof validateGoogleSiteVerification('<meta name="google-site-verification" content="code">'), 'string');

  const {createSchema, validateDocument} = require('sanity');
  const {schemaTypes} = require('../sanity/schemas/index.ts');
  const compiled = createSchema({name: 'test', types: schemaTypes});
  const previousWindow = global.window;
  global.window = {setTimeout, clearTimeout};
  try {
    for (const invalid of [false, true]) {
      const document = {_id: 'global.siteSettings', _type: 'globalContent', schemaMarkup: invalid ? 'invalid' : JSON.stringify(schema), googleSiteVerification: invalid ? '<meta content="code">' : 'code_123-abc'};
      const markers = await validateDocument({document, workspace: {schema: compiled}, getDocumentExists: async () => false});
      const errors = markers.filter(marker => marker.level === 'error');
      assert.deepEqual(errors.map(error => error.path[0]).sort(), invalid ? ['googleSiteVerification', 'schemaMarkup'] : []);
    }
  } finally {
    if (previousWindow === undefined) delete global.window; else global.window = previousWindow;
  }
});

test('public layout renders site JSON-LD and exposes Google verification metadata', async () => {
  const Module = require('node:module');
  const React = require('react');
  const {renderToStaticMarkup} = require('react-dom/server');
  const {parse} = require('node-html-parser');
  const layoutPath = require.resolve('../app/(website)/layout.tsx');
  const site = {googleSiteVerification: 'verification-code_123', customHeadCode: '<meta name="custom-head-test" content="active">', schemaMarkup: JSON.stringify({'@type': 'WebSite', name: 'Tint A Window', description: '</script><script>unexpected</script>'})};
  const mocks = {
    '@/lib/sanity/fetch': {getGlobals: async () => ({'global.siteSettings': site})},
    '@/lib/sanity/image': {imageUrl: () => ''},
    '@/lib/siteSettings': require('../lib/siteSettings.ts'),
    '@/components/cms/CustomCode': require('../components/cms/CustomCode.tsx'),
    '@/components/cms/CmsShell': {CmsShell: ({children}) => React.createElement('body', null, children)},
  };
  const originalLoad = Module._load;
  const originalCss = require.extensions['.css'];
  const originalLayout = require.cache[layoutPath];
  Module._load = function(request, parent, isMain) {
    if (parent?.filename === layoutPath && Object.hasOwn(mocks, request)) return mocks[request];
    return originalLoad.call(this, request, parent, isMain);
  };
  require.extensions['.css'] = () => {};
  delete require.cache[layoutPath];
  try {
    const layout = require(layoutPath);
    const metadata = await layout.generateMetadata();
    assert.deepEqual(metadata.verification, {google: 'verification-code_123'});
    const html = renderToStaticMarkup(await layout.default({children: React.createElement('main', null, 'Public page')}));
    const dom = parse(html);
    assert.equal(dom.querySelector('head meta[name="custom-head-test"]').getAttribute('content'), 'active');
    const scripts = dom.querySelectorAll('script#site-schema-markup');
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].getAttribute('type'), 'application/ld+json');
    assert.equal(JSON.parse(scripts[0].text)['@type'], 'WebSite');
    assert.equal(dom.querySelectorAll('script').some(script => script.text === 'unexpected'), false);
    site.schemaMarkup = 'invalid';
    site.googleSiteVerification = '';
    assert.equal((await layout.generateMetadata()).verification, undefined);
    const fallback = parse(renderToStaticMarkup(await layout.default({children: null})));
    assert.equal(fallback.querySelector('#site-schema-markup'), null);
  } finally {
    Module._load = originalLoad;
    if (originalCss) require.extensions['.css'] = originalCss; else delete require.extensions['.css'];
    if (originalLayout) require.cache[layoutPath] = originalLayout; else delete require.cache[layoutPath];
  }
});

test('custom snippets preserve HTML and use stable Next.js script IDs and placement', () => {
  const React = require('react');
  const {renderToStaticMarkup} = require('react-dom/server');
  const {parse} = require('node-html-parser');
  const {CustomCode} = require('../components/cms/CustomCode.tsx');
  const scriptModule = require('next/script');
  const Script = scriptModule.default || scriptModule;
  assert.equal(CustomCode({placement: 'head'}), null);
  assert.equal(CustomCode({placement: 'body', code: '  '}), null);
  const code = '<script async src="https://example.com/tag.js"></script><script>window.dataLayer=window.dataLayer||[];</script><script type="application/ld+json">{"@type":"Organization"}</script><noscript><iframe title="Tag manager" src="https://example.com/ns.html" height="0" width="0" style="display:none"></iframe></noscript>';
  for (const placement of ['head', 'body']) {
    const element = CustomCode({code, placement});
    const children = React.Children.toArray(element.props.children);
    const scripts = children.filter(child => child.type === Script);
    assert.equal(scripts.length, 2);
    assert.equal(scripts[0].props.src, 'https://example.com/tag.js');
    assert.equal(scripts[0].props.async, true);
    assert.equal(scripts[1].props.dangerouslySetInnerHTML.__html, 'window.dataLayer=window.dataLayer||[];');
    assert.ok(scripts.every(script => script.props.strategy === (placement === 'head' ? 'beforeInteractive' : 'afterInteractive')));
    assert.equal(new Set(scripts.map(script => script.props.id)).size, 2);
    const repeated = React.Children.toArray(CustomCode({code, placement}).props.children).filter(child => child.type === Script);
    assert.deepEqual(scripts.map(script => script.props.id), repeated.map(script => script.props.id));
    const html = parse(renderToStaticMarkup(element));
    assert.deepEqual(JSON.parse(html.querySelector('script[type="application/ld+json"]').text), {'@type': 'Organization'});
    assert.equal(parse(html.querySelector('noscript').innerHTML).querySelector('iframe').getAttribute('title'), 'Tag manager');
  }
  const changed = React.Children.toArray(CustomCode({code: '<script>window.updated=true;</script>', placement: 'head'}).props.children);
  const original = React.Children.toArray(CustomCode({code, placement: 'head'}).props.children);
  assert.notEqual(changed[0].props.id, original[0].props.id);
});

test('body snippets are rendered before the site header', () => {
  const Module = require('node:module'), React = require('react');
  const {renderToStaticMarkup} = require('react-dom/server');
  const {parse} = require('node-html-parser');
  const {CustomCode} = require('../components/cms/CustomCode.tsx');
  const bodyPath = require.resolve('../components/layout/SiteBody.tsx');
  const originalLoad = Module._load, originalBody = require.cache[bodyPath];
  Module._load = function(request, parent, isMain) {
    if (parent?.filename === bodyPath && request === 'next/navigation') return {usePathname: () => '/'};
    return originalLoad.call(this, request, parent, isMain);
  };
  delete require.cache[bodyPath];
  try {
    const {SiteBody} = require(bodyPath);
    const html = renderToStaticMarkup(React.createElement(SiteBody, {
      bodyStart: React.createElement(CustomCode, {placement: 'body', code: '<noscript><iframe title="Tag manager" src="https://example.com/ns.html"></iframe></noscript>'}),
      header: React.createElement('header', null, 'Site header'), contactHeader: null, footer: null, dialog: null,
    }, React.createElement('main', null, 'Page content')));
    const dom = parse(html);
    assert.equal(dom.querySelector('body').firstElementChild.tagName, 'NOSCRIPT');
    assert.equal(dom.querySelectorAll('body > header').length, 1);
    assert.equal(dom.querySelectorAll('main').length, 1);
  } finally {
    Module._load = originalLoad;
    if (originalBody) require.cache[bodyPath] = originalBody; else delete require.cache[bodyPath];
  }
});

test('legacy section references allow unpublished sections while content links stay validated', async () => {
  const {createSchema, validateDocument} = require('sanity');
  const {schemaTypes} = require('../sanity/schemas/index.ts');
  const schema = createSchema({name: 'test', types: schemaTypes});
  const previousWindow = global.window;
  global.window = {setTimeout, clearTimeout};
  try {
    const page = {_id: 'drafts.page.about', _type: 'pageSettings', title: 'About', sections: [{_key: 'legacy', _type: 'reference', _ref: 'section.about.unpublished', _weak: true}]};
    const validate = document => validateDocument({document, workspace: {schema}, getDocumentExists: async () => false});
    assert.deepEqual((await validate(page)).filter(marker => marker.level === 'error'), []);
    const invalid = {...page, relatedLinks: [{_key: 'link', _type: 'reference', _ref: 'page.unpublished'}]};
    const errors = (await validate(invalid)).filter(marker => marker.level === 'error');
    assert.equal(errors.length, 1);
    assert.equal(errors[0].path[0], 'relatedLinks');
  } finally {
    if (previousWindow === undefined) delete global.window; else global.window = previousWindow;
  }
});

test('non-www requests redirect to the configured www host, preserving paths and queries', async () => {
  const {unstable_getResponseFromNextConfig, getRedirectUrl} = require('next/experimental/testing/server');
  const {PHASE_PRODUCTION_BUILD} = require('next/constants');
  const nextConfig = require('../next.config.ts').default(PHASE_PRODUCTION_BUILD);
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

test('development and production keep page chunks in separate build directories', () => {
  const {PHASE_DEVELOPMENT_SERVER, PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER} = require('next/constants');
  const configure = require('../next.config.ts').default;
  assert.equal(configure(PHASE_DEVELOPMENT_SERVER).distDir, '.next-dev');
  assert.equal(configure(PHASE_PRODUCTION_BUILD).distDir, '.next');
  assert.equal(configure(PHASE_PRODUCTION_SERVER).distDir, '.next');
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
    assert.equal(tree.items[0].id, 'site-settings');
    assert.equal(tree.items.filter(item => item.id === 'site-settings').length, 1);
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
      for (const path of ['/studio', '/api/', '/design-review']) assert.ok(value.rules.disallow.includes(path));
      assert.ok(!value.rules.disallow.includes('/thank-you'), 'crawlers must be able to read the thank-you noindex');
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
