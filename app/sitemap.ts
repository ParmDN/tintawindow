import type {MetadataRoute} from 'next';
import {pageRegistry} from '../sanity/pageRegistry';
import {readSeoDocuments, getGlobals} from '../lib/sanity/fetch';
import {getBlogSitemap, getBlogSections, getBlogCategories, getBlogTags} from '../lib/sanity/blog';
import {origin} from '../lib/metadata';
import {getCollectionPages, collectionPath} from '../lib/sanity/collections';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (process.env.SITE_INDEXING_ENABLED !== 'true') return [];
  const globals = await getGlobals();
  const base = origin;
  const excluded = new Set(globals['global.sitemap']?.excludedPaths || []);
  const pages = pageRegistry.filter(page => !['review', 'missing', 'confirmation'].includes(page.type) && !excluded.has(page.path));
  const documents = await readSeoDocuments(pages.map(page => page.id));
  const result: MetadataRoute.Sitemap = pages.filter(page => documents[page.id]?.seo?.noindex === false).map(page => ({url: base.replace(/\/$/, '') + (page.path === '/' ? '/' : page.path)}));
  const sections = await getBlogSections();
  if (sections['blogPage.seo']?.seo?.noindex === false && !excluded.has('/blog')) result.push({url: base + '/blog'});
  const posts = await getBlogSitemap();
  result.push(...posts.filter(post => !excluded.has('/blog/' + post.slug)).map(post => ({url: base.replace(/\/$/, '') + '/blog/' + post.slug, lastModified: new Date(post._updatedAt ?? post.publishedAt)})));
  const collectionPages = await getCollectionPages();
  for (const doc of collectionPages) {
    const path = collectionPath(doc);
    if (path && !excluded.has(path) && !pageRegistry.some(page => page.path === path) && doc.seo?.noindex === false) result.push({url: base + path, ...(doc._updatedAt ? {lastModified: new Date(doc._updatedAt)} : {})});
  }
  const [categories, tags] = await Promise.all([getBlogCategories(), getBlogTags()]);
  for (const [kind, terms] of [['category', categories], ['tag', tags]] as const) for (const term of terms) {
    const path = '/blog/' + kind + '/' + term.slug;
    if (term.slug && term.seo?.noindex === false && !excluded.has(path)) result.push({url: base + path, ...(term._updatedAt ? {lastModified: new Date(term._updatedAt)} : {})});
  }
  return result;
}
