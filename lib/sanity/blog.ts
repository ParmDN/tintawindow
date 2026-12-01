import 'server-only';
import {cache} from 'react';
import {sanityFetch} from './read';
import type {CmsImage, SeoSettings, PortableContent} from './types';
import {withFallback} from './values';
import {richTextProjection, relatedLinksProjection} from './richText';
import {hydrateRichReferences} from './references';
import {pageReferenceProjection} from './routes';
import type {PublicPageReference} from './types';
import {blogPageItems} from '../../sanity/blogRegistry';
import defaults from '../../sanity/defaults.json';
export interface BlogPost {
  _id: string; title: string; slug: string; publishedAt: string; _updatedAt?: string; excerpt: string; excerptRich?: PortableContent[]; relatedLinks?: PublicPageReference[];
  featuredImage?: CmsImage; seo?: SeoSettings; body?: PortableContent[];
  category?: {_id: string; title: string; slug: string}; tags?: {title: string; slug: string}[];
  author?: {name: string; role?: string; bio?: PortableContent[]; portrait?: CmsImage}; relatedPosts?: BlogPost[];
}
export interface BlogSection {
  _id: string; title?: string; heading?: string; eyebrow?: string; intro?: string; introRich?: PortableContent[]; seo?: SeoSettings; image?: CmsImage;
  enabled?: boolean; allLabel?: string; emptyState?: string; selectionMode?: string; limit?: number;
  categories?: {_id: string; title: string; slug: string}[]; posts?: BlogPost[]; actions?: {label: string; href: string; page?: PublicPageReference}[]; body?: PortableContent[];
  content?: Record<string, Partial<BlogSection>>;
  labels?: {home?: string; blog?: string; previous?: string; next?: string; related?: string};
}
export interface BlogTerm {_id: string; title: string; slug: string; description?: string; descriptionRich?: PortableContent[]; seo?: SeoSettings; _updatedAt?: string}
const published = '_type == "blogPost" && defined(slug.current) && defined(publishedAt) && dateTime(publishedAt) <= dateTime(now()) && !(_id in path("drafts.**"))';
const projection = '_id,title,"slug":slug.current,publishedAt,_updatedAt,excerpt,excerptRich,featuredImage,seo,category->{_id,title,"slug":slug.current},tags[]->{title,"slug":slug.current},author->{name,role,"bio":bio' + richTextProjection + ',portrait},' + relatedLinksProjection;
async function read<T>(query: string, params: Record<string, any>, fallback: T): Promise<T> {
  return hydrateRichReferences(await sanityFetch(query, params, fallback, {types: ['blogPost', 'blogAuthor', 'blogCategory', 'blogTag', 'blogPageSection', 'pageSettings', 'service', 'location'], slug: typeof params.slug === 'string' ? params.slug : undefined}));
}
export const getBlogSections = cache(async (): Promise<Record<string, BlogSection>> => {
  const sectionProjection = '_id,title,heading,eyebrow,intro,introRich,seo,image,enabled,allLabel,emptyState,selectionMode,limit,labels,"body":body' + richTextProjection + ',actions[]{...,' + pageReferenceProjection + '},categories[]->{_id,title,"slug":slug.current},"posts":posts[]->[' + published + ']{' + projection + '}';
  const embeddedProjection = blogPageItems.filter(([id]) => id !== 'blogPage.seo').map(([id]) => id.slice('blogPage.'.length) + '{' + sectionProjection + '}').join(',');
  const docs = await read<BlogSection[]>('*[_type == "blogPageSection"]{' + sectionProjection + ',content{' + embeddedProjection + '}}', {}, []);
  const result: Record<string, BlogSection> = Object.fromEntries(Object.entries(defaults).filter(([id]) => id.startsWith('blogPage.')).map(([id, value]) => [id, {_id: id, ...value} as BlogSection]));
  for (const doc of docs) result[doc._id] = withFallback(result[doc._id], doc);
  const native = result['blogPage.seo']?.content;
  for (const [id] of blogPageItems) {
    const section = native?.[id.slice('blogPage.'.length)];
    if (id !== 'blogPage.seo' && section != null) result[id] = withFallback(result[id], section);
  }
  return result;
});
export const getBlogPost = cache(async (slug: string) => read<BlogPost | null>('*[' + published + ' && slug.current == $slug][0]{' + projection + ',"body":body' + richTextProjection + ',"relatedPosts":relatedPosts[]->[' + published + ']{' + projection + '}}', {slug}, null));
export async function getBlogList(category = '', page = 1, tag = '', excludeIds: string[] = []) {
  const start = (Math.max(1, page) - 1) * 12;
  return read<BlogPost[]>('*[' + published + ' && ($category == "" || category->slug.current == $category) && ($tag == "" || $tag in tags[]->slug.current) && !(_id in $excludeIds)] | order(publishedAt desc, _id desc)[$start...$end]{' + projection + '}', {category, tag, excludeIds, start, end: start + 13}, []);
}
export async function getBlogCategories() { return read<BlogTerm[]>('*[_type == "blogCategory"] | order(title asc){_id,title,"slug":slug.current,description,descriptionRich,seo,_updatedAt}', {}, []); }
export async function getBlogTags() { return read<BlogTerm[]>('*[_type == "blogTag"] | order(title asc){_id,title,"slug":slug.current,description,descriptionRich,seo,_updatedAt}', {}, []); }
export const getBlogTerm = cache((kind: 'category' | 'tag', slug: string) => read<BlogTerm | null>('*[_type == $type && slug.current == $slug][0]{_id,title,"slug":slug.current,description,descriptionRich,seo,_updatedAt}', {type: kind === 'category' ? 'blogCategory' : 'blogTag', slug}, null));
export async function getRecentPosts(limit = 3) { return read<BlogPost[]>('*[' + published + '] | order(publishedAt desc,_id desc)[0...$limit]{' + projection + '}', {limit: Math.min(12, Math.max(0, limit))}, []); }
export async function getRelatedPosts(post: BlogPost) {
  if (post.relatedPosts != null) return post.relatedPosts.filter(item => item._id !== post._id).slice(0, 3);
  return read<BlogPost[]>('*[' + published + ' && _id != $id] | order(category._ref == $category desc, publishedAt desc,_id desc)[0...3]{' + projection + '}', {id: post._id, category: post.category?._id ?? ''}, []);
}
export async function getBlogSitemap() { return read<Pick<BlogPost, 'slug' | 'publishedAt' | '_updatedAt' | 'seo'>[]>('*[' + published + ' && seo.noindex != true]{"slug":slug.current,publishedAt,_updatedAt,seo}', {}, []); }
