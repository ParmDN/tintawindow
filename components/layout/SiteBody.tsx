'use client';

import { type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { routeForPath } from '../../lib/metadata';

// Native document navigation keeps server-rendered chrome stable. Deferred
// scripts continue to manage the existing interactive controls and descendants.

export function SiteBody({ children, bodyStart, header, contactHeader, footer, dialog }: { children: ReactNode; bodyStart?: ReactNode; header: ReactNode; contactHeader: ReactNode; footer: ReactNode; dialog: ReactNode }) {
  const pathname = usePathname() || '/';
  const page = routeForPath(pathname);
  return <body className={`fresh page-${pathname === '/blog' || pathname.startsWith('/blog/') ? 'blog' : page.type}`}>
    {bodyStart}
    {page.index === 26 ? contactHeader : header}
    {/* PageMain supplies this layout's one MainRegion, directly on main#main. */}
    {children}
    {footer}
    {dialog}
  </body>;
}
