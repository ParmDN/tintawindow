import type { ReactNode } from 'react';
import { CmsShell } from '@/components/cms/CmsShell';
import '../globals.css';
import {getGlobals} from '@/lib/sanity/fetch';
import {imageUrl} from '@/lib/sanity/image';
import {serializeSchemaMarkup, siteVerification} from '@/lib/siteSettings';
import {CustomCode} from '@/components/cms/CustomCode';

export async function generateMetadata() {
  const globals = await getGlobals();
  const site = globals['global.siteSettings'];
  const favicon = imageUrl(site?.favicon);
  return {icons: {icon: {url: favicon || '/assets/logo-large.webp', type: favicon ? undefined : 'image/webp'}}, verification: siteVerification(site?.googleSiteVerification)};
}
export const viewport = {themeColor: '#FFD43B'};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const globals = await getGlobals();
  const schemaMarkup = serializeSchemaMarkup(globals['global.siteSettings']?.schemaMarkup);
  return <html lang="en-NZ">
    <head>
      <script src="/enquiry-flow.js" defer />
      <script src="/site.js" defer />
      <script src="/team-ui-715.js" defer />
      {schemaMarkup && <script id="site-schema-markup" type="application/ld+json" dangerouslySetInnerHTML={{__html: schemaMarkup}} />}
      <CustomCode code={globals['global.siteSettings']?.customHeadCode} placement="head" />
    </head>
    {/* Every route, including not-found, supplies the same native main slot. */}
    <CmsShell>{children}</CmsShell>
  </html>;
}
