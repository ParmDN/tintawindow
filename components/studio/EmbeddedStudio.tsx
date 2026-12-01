'use client';

import {Studio} from 'sanity';
import config from '../../sanity.config';

// Override standalone base paths only for the embedded Studio.
const embeddedConfig = Array.isArray(config)
  ? config.map(workspace => ({...workspace, basePath: '/studio' + (workspace.basePath || '')}))
  : {...config, basePath: '/studio'};

export default function EmbeddedStudio() {
  if (!process.env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim()) {
    return <section className="studio-message">
      <h1>Connect your Sanity project</h1>
      <p>Set NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET in .env.local, then restart the dev server.</p>
    </section>;
  }
  return <Studio config={embeddedConfig} />;
}
