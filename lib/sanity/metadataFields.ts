import 'server-only';
import type {Metadata} from 'next';
import type {CmsImage, SeoSettings} from './types';
import {getGlobals} from './fetch';
import {imageUrl} from './image';
import {origin} from '../metadata';
import {canonicalUrl} from '../site';
import {richTextOrPlain} from './richContent';
import {indexingEnabled} from '../seo';

export async function contentMetadata({path, seo, title: fallbackTitle, description: fallbackDescription, image: fallbackImage, articleDate, defaultNoindex = true}: {
  path: string; seo?: SeoSettings; title: string; description: string; image?: CmsImage | string; articleDate?: string; defaultNoindex?: boolean;
}): Promise<Metadata> {
  const globals = await getGlobals();
  const site = globals['global.siteSettings'];
  const title = seo?.metaTitle ?? fallbackTitle, description = richTextOrPlain(seo?.metaDescriptionRich, seo?.metaDescription ?? fallbackDescription);
  const socialTitle = seo?.ogTitle ?? title, socialDescription = richTextOrPlain(seo?.ogDescriptionRich, seo?.ogDescription ?? description);
  const image = canonicalUrl(imageUrl(seo?.ogImage) || (typeof fallbackImage === 'string' ? fallbackImage : imageUrl(fallbackImage)) || imageUrl(site?.seo?.ogImage), '/assets/architecture.webp');
  const canonical = seo?.canonical === '' ? undefined : canonicalUrl(seo?.canonical, path);
  const enabled = indexingEnabled();
  const noindex = seo?.noindex ?? defaultNoindex;
  return {metadataBase: new URL(origin), title, description,
    alternates: {canonical}, robots: {index: enabled && !noindex, follow: enabled && !(seo?.nofollow ?? noindex)},
    openGraph: {title: socialTitle, description: socialDescription, url: canonical, siteName: site?.siteName ?? 'Tint A Window', locale: 'en_NZ', type: articleDate ? 'article' : 'website', ...(articleDate ? {publishedTime: articleDate} : {}), ...(image ? {images: [image]} : {})},
    twitter: {card: 'summary_large_image', title: socialTitle, description: socialDescription, ...(image ? {images: [image]} : {})},
  };
}
