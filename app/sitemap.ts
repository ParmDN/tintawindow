import type {MetadataRoute} from 'next';
import {pageRegistry} from '../sanity/pageRegistry';
import {readSeoDocuments, getGlobals} from '../lib/sanity/fetch';
import {getBlogSitemap, getBlogSections, getBlogCategories, getBlogTags} from '../lib/sanity/blog';
import {getCollectionPages, collectionPath} from '../lib/sanity/collections';
import {indexingEnabled, sitemapEntry} from '../lib/seo';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexingEnabled()) return [];
  const globals = await getGlobals();
  const excluded = new Set((globals['global.sitemap']?.excludedPaths || []).map(path => path === '/' ? '/' : path.replace(/\/+$/, '')));
  const pages = pageRegistry.filter(page => !['review', 'missing', 'confirmation'].includes(page.type));
  const [documents, sections, posts, collectionPages, categories, tags] = await Promise.all([
    readSeoDocuments(pages.map(page => page.id)), getBlogSections(), getBlogSitemap(), getCollectionPages(), getBlogCategories(), getBlogTags(),
  ]);
  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  const add = (entry: ReturnType<typeof sitemapEntry>) => {if (entry) entries.set(entry.url, entry);};
  for (const page of pages) add(sitemapEntry(page.path, documents[page.id]?.seo, excluded));
  add(sitemapEntry('/blog', sections['blogPage.seo']?.seo, excluded));
  for (const post of posts) {
    if (post.slug && !/[/?#]/.test(post.slug)) add(sitemapEntry('/blog/' + post.slug, post.seo, excluded, false, [post._updatedAt, post.publishedAt]));
  }
  for (const doc of collectionPages) {
    const path = collectionPath(doc);
    if (path && !pageRegistry.some(page => page.path === path)) add(sitemapEntry(path, doc.seo, excluded, true, [doc._updatedAt]));
  }
  for (const [kind, terms] of [['category', categories], ['tag', tags]] as const) for (const term of terms) {
    if (term.slug && !/[/?#]/.test(term.slug)) add(sitemapEntry('/blog/' + kind + '/' + term.slug, term.seo, excluded, true, [term._updatedAt]));
  }
  return [...entries.values()];
}
