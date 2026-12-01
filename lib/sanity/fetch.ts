import 'server-only';
import {cache} from 'react';
import {sanityFetch} from './read';
import {globalsQuery, pageQuery} from './queries';
import type {CmsDocument} from './types';
import defaults from '../../sanity/defaults.json';
import {withFallback} from './values';
import {hydrateRichReferences} from './references';

export const defaultDocuments = defaults as unknown as Record<string, CmsDocument>;
export const readDocuments = cache(async (ids: string[]): Promise<Record<string, CmsDocument>> => {
  const documents = await sanityFetch<CmsDocument[]>(pageQuery, {ids}, [], {types: ['pageSettings', 'pageSection'], ids});
  return Object.fromEntries((await hydrateRichReferences(documents)).map(document => [document._id, document]));
});
export const readSeoDocuments = cache(async (ids: string[]): Promise<Record<string, CmsDocument>> => {
  const documents = await sanityFetch<CmsDocument[]>('*[_id in $ids && _type == "pageSettings"]{_id,title,path,seo}', {ids}, [], {types: ['pageSettings'], ids});
  return Object.fromEntries(documents.map(document => [document._id, document]));
});
export const getGlobals = cache(async (): Promise<Record<string, CmsDocument>> => {
  const documents = await sanityFetch<CmsDocument[]>(globalsQuery, {}, [], {types: ['globalContent', 'analyticsSettings', 'pageSettings', 'service', 'location', 'blogPost']});
  const result = Object.fromEntries(Object.entries(defaultDocuments).filter(([id]) => id.startsWith('global.')));
  for (const document of documents) result[document._id] = withFallback(result[document._id], document);
  return hydrateRichReferences(result);
});
