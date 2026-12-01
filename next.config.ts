import type { NextConfig } from 'next';
import {sanityEnvironment} from './sanity/environment';

const config: NextConfig = {
  trailingSlash: false,
  images: {
    unoptimized: true,
    remotePatterns: [{protocol: 'https', hostname: 'cdn.sanity.io', pathname: `/images/${sanityEnvironment.projectId || '*'}/${sanityEnvironment.contentDataset}/**`}],
  },
};

// CMS revalidation and form handlers require the Next.js server runtime.
export default config;
