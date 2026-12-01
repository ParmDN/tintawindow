import 'server-only';
import {createClient} from '@sanity/client';
import {sanityEnvironment} from '../../sanity/environment';

export const contentDataset = sanityEnvironment.contentDataset;
export function getContentClient() {
  const {projectId} = sanityEnvironment;
  if (!projectId || !/^[a-z0-9-]+$/.test(projectId)) return null;
  try { return createClient({projectId, token: process.env.SANITY_READ_TOKEN?.trim() || process.env.SANITY_API_TOKEN?.trim() || undefined, dataset: contentDataset, apiVersion: '2024-01-01', useCdn: false, perspective: 'published', timeout: 3000, maxRetries: 0}); }
  catch { return null; }
}
