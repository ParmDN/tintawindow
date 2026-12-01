import 'server-only';
import {cache} from 'react';
import {pageRegistry} from '../../sanity/pageRegistry';
import {pageReferenceProjection} from './routes';
import {sanityFetch} from './read';
import {hydrateRichReferences} from './references';
import {relatedLinksProjection} from './richText';
import type {CmsDocument, ContentSlots} from './types';

export interface CollectionPage extends CmsDocument {
  _type: 'service' | 'location'; slug: string; audience?: 'residential' | 'commercial';
  layout?: {_ref?: string}; sections?: ContentSlots[]; _updatedAt?: string; summary?: string; summaryRich?: import('./types').PortableContent[]; region?: string; cardImage?: import('./types').CmsImage;
}
const projection = `_id,_type,title,"slug":slug.current,audience,layout,summary,summaryRich,region,cardImage,outlineLabels,sections[]{...,links[]{...,${pageReferenceProjection}},items[]{...,links[]{...,${pageReferenceProjection}}}},seo,_updatedAt,${relatedLinksProjection}`;
export function collectionPath(doc: Pick<CollectionPage, '_type' | 'slug' | 'audience'>) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(doc.slug || '')) return undefined;
  if (doc._type === 'location') return '/locations/' + doc.slug;
  if (!['residential', 'commercial'].includes(doc.audience || '')) return undefined;
  return '/' + doc.audience + '-window-tinting/' + doc.slug;
}
async function read<T>(query: string, params: Record<string, unknown>, fallback: T): Promise<T> {
  return hydrateRichReferences(await sanityFetch(query, params, fallback, {types: ['service', 'location', 'pageSettings', 'pageSection'], slug: typeof params.slug === 'string' ? params.slug : undefined}));
}
export const getCollectionPages = cache(async () => (await read<CollectionPage[]>('*[_type in ["service", "location"] && defined(slug.current)]{' + projection + '}', {}, [])).filter(doc => {
  const layout = pageRegistry.find(page => page.id === doc.layout?._ref);
  return Boolean(collectionPath(doc) && layout && (doc._type === 'location' ? layout.type === 'location' : layout.type === doc.audience));
}));
export const getCollectionPage = cache(async (path: string) => {
  const match = path.match(/^\/(locations|residential-window-tinting|commercial-window-tinting)\/([a-z0-9-]+)$/);
  if (!match || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(match[2])) return null;
  const type = match[1] === 'locations' ? 'location' : 'service';
  const audience = match[1].startsWith('commercial') ? 'commercial' : 'residential';
  return read<CollectionPage | null>('*[_type == $type && slug.current == $slug && ($type == "location" || audience == $audience)] | order(_id asc)[0]{' + projection + '}', {type, slug: match[2], audience}, null);
});
