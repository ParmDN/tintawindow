import type {MetadataRoute} from 'next';
import type {SeoSettings} from './sanity/types';
import {SITE_ORIGIN, canonicalUrl} from './site';

/** Preview deployments stay private to crawlers, even with inherited production settings. */
export function indexingEnabled() {
  return process.env.SITE_INDEXING_ENABLED === 'true' && process.env.VERCEL_ENV !== 'preview';
}

export const crawlerDisallowedPaths = ['/studio', '/api/', '/design-review', '/404.html'];
const sitemapExcludedPaths = [...crawlerDisallowedPaths, '/thank-you'];

export function sitemapEntry(path: string, seo: SeoSettings | undefined, excludedPaths: ReadonlySet<string>, defaultNoindex = true, dates: (string | undefined)[] = []): MetadataRoute.Sitemap[number] | undefined {
  if (!path.startsWith('/') || path.startsWith('//') || /[?#]/.test(path)) return;
  const clean = path === '/' ? '/' : path.replace(/\/+$/, '');
  if (excludedPaths.has(clean) || sitemapExcludedPaths.some(prefix => clean === prefix || clean.startsWith(prefix.endsWith('/') ? prefix : prefix + '/'))) return;
  if (seo?.noindex ?? defaultNoindex) return;
  const url = new URL(clean, SITE_ORIGIN).href;
  // A page canonicalized to another address should not compete in the sitemap.
  if (seo?.canonical?.trim() && canonicalUrl(seo.canonical, clean) !== url) return;
  const lastModified = dates.map(date => date ? new Date(date) : undefined).find(date => date && !Number.isNaN(date.getTime()));
  return {url, ...(lastModified ? {lastModified} : {})};
}
