import defaults from './defaults.json';
import {pageRegistry} from './pageRegistry';
import {blogPageItems} from './blogRegistry';
import {customerEvidence} from '../content/customer-evidence';

export const listingContentFields: Record<string, string[]> = {
  "banner": [
    "eyebrow",
    "heading",
    "intro",
    "image"
  ],
  "categoryFilters": [
    "enabled",
    "allLabel",
    "categories",
    "emptyState"
  ],
  "featuredArticles": [
    "enabled",
    "heading",
    "selectionMode",
    "limit",
    "posts"
  ],
  "internalCta": [
    "enabled",
    "eyebrow",
    "heading",
    "intro",
    "image",
    "body",
    "actions"
  ],
  "sidebar": [
    "enabled",
    "heading",
    "intro",
    "categories",
    "posts",
    "limit",
    "body"
  ],
  "footerCta": [
    "enabled",
    "eyebrow",
    "heading",
    "intro",
    "image",
    "body",
    "actions"
  ]
};

export const sectionFieldName = (id: string) => 'section_' + id.replace(/[^a-zA-Z0-9_]/g, '_');
export const friendlySectionName = (title: string) => title === 'section faq-tools' ? 'Search questions' : title === 'gallery-grid section' ? 'Project photographs' : title;
/** Local editor scaffold only. No asset references or network writes are invented. */
export function seedEditorValue<T>(source: T): T {
  if (Array.isArray(source)) return source.map(value => seedEditorValue(value)) as T;
  if (!source || typeof source !== 'object') return source;
  const result = Object.fromEntries(Object.entries(source).map(([key, value]) => [key, seedEditorValue(value)]));
  if (result._type === 'contentImage' && result.image == null) result.image = {_type: 'accessibleImage', alt: result.fallbackAlt ?? '', decorative: result.fallbackAlt === ''};
  return result as T;
}
export function initialPageContent(id: string) {
  const page = pageRegistry.find(page => page.id === id);
  if (!page || ['home', 'review'].includes(page.type)) return undefined;
  return page.sections.map(section => {
    const {_id, _type, variant, ...value} = (defaults as Record<string, Record<string, unknown>>)[section.id];
    return {...seedEditorValue(value), _type: 'collectionSection', _key: sectionFieldName(section.id)};
  });
}
export function initialBlogContent() {
  return {_type: 'blogListingContent', ...Object.fromEntries(blogPageItems.filter(([id]) => id !== 'blogPage.seo').map(([id]) => {
    const key = id.slice('blogPage.'.length);
    const {_id, _type, title, ...value} = (defaults as Record<string, Record<string, unknown>>)[id];
    const fields = Object.fromEntries(listingContentFields[key].filter(name => Object.hasOwn(value, name)).map(name => [name, value[name]]));
    return [key, {...seedEditorValue(fields), _type: 'blogListing_' + key}];
  }))};
}
export function initialDocument(id: string) {
  const {_id, ...value} = seedEditorValue((defaults as Record<string, Record<string, unknown>>)[id] ?? {});
  if (value._type === 'pageSettings') {
    // Sections are opened by registry ID, and may not exist in the dataset yet.
    // Seeding these legacy strong references makes Sanity reject the first draft.
    const {sections, ...settings} = value;
    return {...settings, content: initialPageContent(id)};
  }
  if (id === 'global.customerProof') return {...value, testimonials: customerEvidence.reviews.map((review, index) => ({...review, _type: 'customerReview', _key: 'review-' + (index + 1)})), customerLogos: customerEvidence.logos.map((logo, index) => ({_type: 'customerLogo', _key: 'logo-' + (index + 1), name: logo.name, fallbackSrc: '/assets/customer-logos/' + logo.file, width: logo.width, height: logo.height, image: {_type: 'accessibleImage', alt: logo.name, decorative: false}}))};
  if (id === 'blogPage.seo') return {...value, content: initialBlogContent()};
  return value;
}
