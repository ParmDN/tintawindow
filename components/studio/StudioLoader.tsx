'use client';

import dynamic from 'next/dynamic';

const EmbeddedStudio = dynamic(() => import('./EmbeddedStudio'), {
  ssr: false,
  loading: () => <div className="studio-loading" role="status">Opening content studio…</div>,
});

export function StudioLoader() {
  return <EmbeddedStudio />;
}
