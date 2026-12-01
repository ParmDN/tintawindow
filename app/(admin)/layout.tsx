import type {Metadata, Viewport} from 'next';
import type {ReactNode} from 'react';
import './studio.css';

export const metadata: Metadata = {
  title: 'Tint A Window | Content Studio',
  robots: {index: false, follow: false},
};
export const viewport: Viewport = {width: 'device-width', initialScale: 1, viewportFit: 'cover'};

export default function StudioLayout({children}: {children: ReactNode}) {
  return <html lang="en"><body>{children}</body></html>;
}
