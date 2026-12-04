import type { NextConfig } from 'next';
import {PHASE_DEVELOPMENT_SERVER} from 'next/constants';
import {sanityEnvironment} from './sanity/environment';
import {SITE_ORIGIN} from './lib/site';

const config: NextConfig = {
  trailingSlash: false,
  async redirects() {
    const canonical = new URL(SITE_ORIGIN);
    if (!canonical.hostname.startsWith('www.')) return [];
    return [{
      source: '/:path*',
      has: [{type: 'host', value: canonical.hostname.slice(4).replace(/\./g, '\\.') }],
      destination: canonical.origin + '/:path*',
      permanent: true,
    }];
  },
  images: {
    unoptimized: true,
    remotePatterns: [{protocol: 'https', hostname: 'cdn.sanity.io', pathname: `/images/${sanityEnvironment.projectId || '*'}/${sanityEnvironment.contentDataset}/**`}],
  },
};

// CMS revalidation and form handlers require the Next.js server runtime.
export default function nextConfig(phase: string): NextConfig {
  // A production build must never replace files used by a running dev server.
  return {...config, distDir: phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'};
}
