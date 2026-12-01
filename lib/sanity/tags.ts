export const editorialTypes = ['pageSettings', 'pageSection', 'globalContent', 'blogPageSection', 'blogPost', 'blogAuthor', 'blogCategory', 'blogTag', 'service', 'location', 'analyticsSettings'] as const;
export function contentTags(types: readonly string[], ids: readonly string[] = [], slug?: string): string[] {
  return [...new Set(['sanity', ...types, ...ids.map(id => 'sanity:' + id), ...(slug ? types.map(type => type + ':' + slug) : [])])].map(tag => tag.slice(0, 256));
}
