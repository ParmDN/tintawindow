import 'server-only';
import {createClient, type SanityClient} from '@sanity/client';
import {sanityEnvironment} from '../environment';

let client: SanityClient | undefined;
/** Lazy and optional; this module must never be imported by Studio/client code. */
export function getWriteClient(): SanityClient | null {
  const token = process.env.SANITY_WRITE_TOKEN || process.env.SANITY_API_TOKEN;
  const {projectId, submissionsDataset, contentDataset} = sanityEnvironment;
  if (!token || !projectId) return null;
  if (!client) client = createClient({
    projectId, token,
    dataset: submissionsDataset || contentDataset,
    apiVersion: '2024-01-01', useCdn: false, timeout: 10000, maxRetries: 0,
  });
  return client;
}
