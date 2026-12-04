import type {MetadataRoute} from 'next';
import {SITE_ORIGIN} from '../lib/site';
import {crawlerDisallowedPaths, indexingEnabled} from '../lib/seo';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: indexingEnabled()
      ? {userAgent: '*', allow: '/', disallow: crawlerDisallowedPaths}
      : {userAgent: '*', disallow: '/'},
    sitemap: SITE_ORIGIN + '/sitemap.xml',
  };
}
