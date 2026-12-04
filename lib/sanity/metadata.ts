import 'server-only';
import type {Metadata} from 'next';
import {getCmsPage} from './pages';
import {getHead, origin} from '../metadata';
import {imageUrl} from './image';
import {canonicalUrl} from '../site';
import {richTextOrPlain} from './richContent';
import {indexingEnabled} from '../seo';

const filled = (value: string | undefined, fallback: string) => value ?? fallback;
export async function cmsMetadata(path: string): Promise<Metadata> {
  const page = await getCmsPage(path);
  if (!page) return {robots: {index: false, follow: false}};
  const fallback = getHead(page.definition), seo = page.cms?.seo;
  const title = filled(seo?.metaTitle, fallback.title);
  const description = richTextOrPlain(seo?.metaDescriptionRich, filled(seo?.metaDescription, fallback.description));
  const socialDescription = richTextOrPlain(seo?.ogDescriptionRich, filled(seo?.ogDescription, fallback.fullDescription));
  const canonical = seo?.canonical === '' ? undefined : canonicalUrl(seo?.canonical, new URL(fallback.canonical).pathname);
  const image = imageUrl(seo?.ogImage) || imageUrl(page.globals['global.siteSettings']?.seo?.ogImage) || fallback.image;
  const noindex = ['confirmation', 'review', 'missing'].includes(page.definition.type) || !indexingEnabled() || (seo?.noindex ?? true);
  return {
    metadataBase: new URL(origin), title, description,
    alternates: {canonical}, robots: {index: !noindex, follow: page.definition.type !== 'confirmation' && !(seo?.nofollow ?? noindex)},
    openGraph: {title: filled(seo?.ogTitle, fallback.socialTitle), description: socialDescription, url: canonical, images: [image], type: 'website', locale: 'en_NZ', siteName: page.globals['global.siteSettings']?.siteName ?? 'Tint A Window'},
    twitter: {card: 'summary_large_image', title: filled(seo?.ogTitle, fallback.socialTitle), description: socialDescription, images: [image]},
  };
}
