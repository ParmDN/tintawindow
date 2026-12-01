import type {PublicPageReference} from './types';
import {pageRegistry} from '../../sanity/pageRegistry';
/** One route mapping for native references, CTA references and Portable Text annotations. */
export function referencePath(ref?: PublicPageReference | null): string | undefined {
  if (ref?._type === 'blogPost' && ref.publishedAt != null && !(Date.parse(ref.publishedAt) <= Date.now())) return undefined;
  if (ref?._type === 'pageSettings' && ref.path != null) return pageRegistry.some(page => page.path === ref.path && page.type !== 'missing') ? ref.path : undefined;
  if (ref?.path != null) return ref.path;
  // Blog slug fields allow a valid Unicode URL segment; collections have the stricter ASCII contract.
  if (ref?._type === 'blogPost' && ref.slug && !/[\/?#\u0000-\u001f]/.test(ref.slug) && !['.', '..'].includes(ref.slug)) return '/blog/' + encodeURIComponent(ref.slug);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(ref?.slug ?? '')) return undefined;
  if (ref?._type === 'location') return '/locations/' + ref.slug;
  if (ref?._type === 'service' && ['residential', 'commercial'].includes(ref.audience ?? '')) return '/' + ref.audience + '-window-tinting/' + ref.slug;
  return undefined;
}
export const pageReferenceProjection = 'page->{_id,_type,path,"slug":slug.current,audience}';
