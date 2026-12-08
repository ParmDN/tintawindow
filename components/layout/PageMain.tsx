import { getCmsPage } from '../../lib/sanity/pages';
import { CmsMarkup } from '../cms/CmsMarkup';
import {getHead} from '../../lib/metadata';
import {imageUrl} from '../../lib/sanity/image';
import {canonicalUrl} from '../../lib/site';
import {RelatedPages} from '../cms/RelatedPages';
import {richTextOrPlain, hasRichText} from '../../lib/sanity/richContent';
import {PortableText} from '../cms/PortableText';
import {PageScripts} from './PageScripts';

/** Server-only route adapter. It neither wraps nor re-polishes final mainHtml. */
export async function PageMain({ path }: { path: string }) {
  const page = await getCmsPage(path);
  // Fixed routes retain their original documents; collections also resolve published CMS slugs.
  // Unknown collection routes are rejected by their route adapter.
  if (!page) throw new Error(`Missing migrated document: ${path}`);
  const head = getHead(page.definition);
  const seo = page.cms?.seo, site = page.globals['global.siteSettings'], contact = page.globals['global.contactDetails'];
  for (const schema of head.schemas) {
    if (schema['@type'] === 'WebPage') {
      schema.name = seo?.metaTitle ?? schema.name;
      schema.description = richTextOrPlain(seo?.metaDescriptionRich, seo?.metaDescription ?? String(schema.description));
      schema.url = canonicalUrl(seo?.canonical, new URL(String(schema.url)).pathname);
    }
    if (schema['@type'] === 'Organization') {
      schema.name = site?.siteName ?? schema.name;
      schema.logo = imageUrl(site?.logo) || schema.logo;
      schema.telephone = contact?.phone ?? schema.telephone;
      schema.email = contact?.email ?? schema.email;
      if (site?.structuredData?.description != null || hasRichText(site?.structuredData?.descriptionRich)) schema.description = richTextOrPlain(site.structuredData.descriptionRich, site.structuredData.description ?? String(schema.description ?? ''));
      if (site?.structuredData?.serviceAreas != null) schema.areaServed = site.structuredData.serviceAreas;
      if (site?.structuredData?.sameAs != null) schema.sameAs = site.structuredData.sameAs;
    }
    if (schema['@type'] === 'Service' && site?.structuredData?.serviceAreas != null) schema.areaServed = site.structuredData.serviceAreas.map(name => ({'@type': 'Place', name}));
  }
  const jsonLd = JSON.stringify(head.schemas).replaceAll('<', '\\u003c');
  const confirmation = page.globals['global.enquiryUi']?.confirmation;
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: jsonLd}} />
    <main id="main" suppressHydrationWarning><CmsMarkup html={page.mainHtml} confirmation={{heading: confirmation?.heading, message: hasRichText(confirmation?.messageRich) ? <PortableText value={confirmation.messageRich} inline /> : confirmation?.message}} /><RelatedPages links={page.cms?.relatedLinks} /></main>
    <PageScripts />
  </>;
}
