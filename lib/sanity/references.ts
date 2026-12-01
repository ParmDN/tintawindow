import 'server-only';
import {sanityFetch} from './read';
import type {ContentSlots, PublicPageReference} from './types';
import {referencePath} from './routes';

/** Resolve optional Rich annotations anywhere in page/global data, including old embedded objects. */
export async function hydrateRichReferences<T>(value: T): Promise<T> {
  const ids = new Set<string>();
  const collect = (node: any) => {
    if (!node || typeof node !== 'object') return;
    if (node._type === 'internalLink' && node.reference?._ref) ids.add(node.reference._ref);
    for (const child of Object.values(node)) collect(child);
  };
  collect(value);
  if (!ids.size) return value;
  const docs = await sanityFetch<PublicPageReference[]>('*[_id in $ids && _type in ["pageSettings","service","location","blogPost"] && (_type != "blogPost" || defined(publishedAt) && dateTime(publishedAt) <= dateTime(now()))]{_id,_type,path,"slug":slug.current,audience}', {ids: [...ids]}, [], {types: ['pageSettings', 'service', 'location', 'blogPost'], ids: [...ids]});
  const published = new Map(docs.map(doc => [doc._id, doc]));
  const hydrate = (node: any): any => {
    if (!node || typeof node !== 'object') return node;
    if (Array.isArray(node)) return node.map(hydrate);
    const next = Object.fromEntries(Object.entries(node).map(([key, child]) => [key, hydrate(child)]));
    if (node._type === 'internalLink' && node.reference?._ref) next.reference = published.get(node.reference._ref) ?? null;
    return next;
  };
  return hydrate(value);
}

/** Expand links in embedded sections without hardcoding hundreds of GROQ field names. */
export async function hydrateSlotReferences(sections: (ContentSlots | undefined)[]) {
  const ids = new Set<string>();
  const collect = (slots?: ContentSlots) => {
    for (const link of slots?.links ?? []) if (link.page?._ref) ids.add(link.page._ref);
    for (const item of slots?.items ?? []) collect(item);
  };
  sections.forEach(collect);
  const docs = ids.size ? await sanityFetch<PublicPageReference[]>('*[_id in $ids && _type in ["pageSettings", "service", "location", "blogPost"]]{_id,_type,path,"slug":slug.current,audience}', {ids: [...ids]}, [], {types: ['pageSettings', 'service', 'location', 'blogPost'], ids: [...ids]}) : [];
  const references = new Map(docs.map(doc => [doc._id, doc]));
  const hydrate = <T extends ContentSlots>(slots?: T): T | undefined => slots ? {...slots,
    ...(slots.links != null ? {links: slots.links.map(link => ({...link, page: link.page?._ref ? {...link.page, path: referencePath(references.get(link.page._ref))} : link.page}))} : {}),
    ...(slots.items != null ? {items: slots.items.map(item => hydrate(item)!)} : {}),
  } : undefined;
  return sections.map(section => hydrate(section));
}
