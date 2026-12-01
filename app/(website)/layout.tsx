import type { ReactNode } from 'react';
import { CmsShell } from '@/components/cms/CmsShell';
import '../globals.css';
import {getGlobals} from '@/lib/sanity/fetch';
import {imageUrl} from '@/lib/sanity/image';

export async function generateMetadata() {
  const globals = await getGlobals();
  const favicon = imageUrl(globals['global.siteSettings']?.favicon);
  return {icons: {icon: {url: favicon || '/assets/logo-large.webp', type: favicon ? undefined : 'image/webp'}}};
}
export const viewport = {themeColor: '#FFD43B'};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en-NZ">
    <head>
      <script src="/enquiry-flow.js" defer />
      <script src="/site.js" defer />
      <script src="/team-ui-715.js" defer />
    </head>
    {/* Every route, including not-found, supplies the same native main slot. */}
    <CmsShell>{children}</CmsShell>
  </html>;
}
