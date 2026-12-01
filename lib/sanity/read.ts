import 'server-only';
import {connection} from 'next/server';
import {getContentClient} from './client';
import {contentTags} from './tags';

/** Read published content on every request, without requiring webhook invalidation. */
export async function sanityFetch<T>(query: string, params: Record<string, unknown>, fallback: T, options: {types: readonly string[]; ids?: readonly string[]; slug?: string}): Promise<T> {
  // Keep this outside the fallback catch: Next.js must handle its prerender bailout.
  await connection();
  const client = getContentClient();
  if (!client) return fallback;
  try {
    return await client.fetch<T>(query, params, {cache: 'no-store', next: {tags: contentTags(options.types, options.ids, options.slug)}}) ?? fallback;
  } catch { return fallback; }
}
