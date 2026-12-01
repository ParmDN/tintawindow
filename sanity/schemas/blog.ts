import {richSibling, relatedLinksField} from './richFields';
import {defineType, defineField, defineArrayMember} from 'sanity';
import {portableText} from './objects';

const pageOnly = (ids: string[]) => ({document}: {document?: {_id?: string}}) => !ids.includes(document?._id?.replace(/^drafts\./, '') || '');
const listingGroups = [{name: 'content', title: 'Content', default: true}, {name: 'seo', title: 'SEO Settings'}];

export const video = defineType({name: 'video', title: 'Video', type: 'object', fields: [
  defineField({name: 'title', type: 'string', validation: rule => rule.required()}),
  defineField({name: 'url', type: 'url', description: 'YouTube or Vimeo video URL.', validation: rule => rule.required()}),
  defineField({name: 'caption', type: 'text'}), richSibling("caption", "caption"), defineField({name: 'transcript', type: 'portableText'}),
], preview: {select: {title: 'title', subtitle: 'url'}}});
export const table = defineType({name: 'contentTable', title: 'Table', type: 'object', fields: [
  defineField({name: 'caption', type: 'string'}), defineField({name: 'headerRow', title: 'First row contains headings', type: 'boolean', initialValue: true}),
  defineField({name: 'rows', type: 'array', of: [{type: 'object', name: 'tableRow', fields: [{name: 'cells', type: 'array', of: [{type: 'string'}]}], preview: {select: {cells: 'cells'}, prepare: ({cells}) => ({title: (cells || []).join(' | ')})}}]}),
]});
export const callout = defineType({name: 'callout', type: 'object', fields: [defineField({name: 'title', type: 'string'}), defineField({name: 'tone', type: 'string', hidden: true, options: {list: ['note', 'tip', 'warning']}}), defineField({name: 'body', type: 'portableText'})]});
export const divider = defineType({name: 'divider', type: 'object', fields: [defineField({name: 'label', title: 'Accessible label (optional)', type: 'string', hidden: true})], preview: {prepare: () => ({title: 'Divider'})}});
export const codeBlock = defineType({name: 'codeBlock', title: 'Code', type: 'object', fields: [defineField({name: 'filename', title: 'File name', type: 'string'}), defineField({name: 'language', title: 'Code language', type: 'string'}), defineField({name: 'code', type: 'text'})], preview: {select: {title: 'filename', subtitle: 'language'}}});
export const blogBody = defineType({name: 'blogBody', title: 'Article body', type: 'array', of: [...portableText.of, ...['video', 'contentTable', 'callout', 'divider', 'codeBlock'].map(type => defineArrayMember({type}))]});
const slug = defineField({name: 'slug', title: 'Page address', type: 'slug', options: {source: 'title', maxLength: 96}, validation: rule => rule.required()});
export const blogCategory = defineType({name: 'blogCategory', title: 'Blog Category', type: 'document', fields: [defineField({name: 'title', type: 'string', validation: rule => rule.required()}), slug, defineField({name: 'description', title: 'Description', type: 'text'}), richSibling("description", 'Description'), defineField({name: 'seo', title: 'SEO Settings', type: 'seo'})]});
export const blogTag = defineType({name: 'blogTag', title: 'Blog Tag', type: 'document', fields: [defineField({name: 'title', type: 'string', validation: rule => rule.required()}), slug, defineField({name: 'description', title: 'Description', type: 'text'}), richSibling("description", 'Description'), defineField({name: 'seo', title: 'SEO Settings', type: 'seo'})]});
export const blogAuthor = defineType({name: 'blogAuthor', title: 'Blog Author', type: 'document', fields: [defineField({name: 'name', type: 'string', validation: rule => rule.required()}), defineField({name: 'role', title: 'Role', type: 'string', hidden: true}), defineField({name: 'bio', title: 'Biography', type: 'portableText'}), defineField({name: 'portrait', title: 'Author photo', type: 'accessibleImage'})], preview: {select: {title: 'name', media: 'portrait'}}});
export const blogPost = defineType({name: 'blogPost', title: 'Blog Post', type: 'document', groups: listingGroups, fields: [
  relatedLinksField(),
  defineField({name: 'title', type: 'string', validation: rule => rule.required()}), slug,
  defineField({name: 'publishedAt', title: 'Publication date', type: 'datetime', validation: rule => rule.required()}),
  defineField({name: 'category', type: 'reference', to: [{type: 'blogCategory'}], validation: rule => rule.required()}),
  defineField({name: 'tags', type: 'array', of: [{type: 'reference', to: [{type: 'blogTag'}]}]}),
  defineField({name: 'excerpt', type: 'text', rows: 3, validation: rule => rule.required()}), richSibling("excerpt", "excerpt"),
  defineField({name: 'featuredImage', type: 'accessibleImage', validation: rule => rule.required()}),
  defineField({name: 'author', type: 'reference', to: [{type: 'blogAuthor'}], validation: rule => rule.required()}),
  defineField({name: 'body', type: 'blogBody', validation: rule => rule.required()}),
  defineField({name: 'seo', title: 'SEO Settings', group: ['seo'], type: 'seo'}), defineField({name: 'featured', type: 'boolean', hidden: true}),
  defineField({name: 'relatedPosts', type: 'array', of: [{type: 'reference', to: [{type: 'blogPost'}]}]}),
].map(field => ({...field, group: 'group' in field ? field.group : ['content']})), orderings: [{title: 'Newest first', name: 'newest', by: [{field: 'publishedAt', direction: 'desc'}]}], preview: {select: {title: 'title', subtitle: 'publishedAt', media: 'featuredImage'}}});
export {blogPageItems} from '../blogRegistry';
export const blogPageSection = defineType({name: 'blogPageSection', title: 'Blog Page Section', type: 'document', groups: listingGroups, fields: [
  defineField({name: 'content', title: 'Listing page content', type: 'blogListingContent', group: ['content'], hidden: pageOnly(['blogPage.seo'])}),
  defineField({name: 'labels', title: 'Article navigation labels', type: 'object', group: ['content'], hidden: pageOnly(['blogPage.seo']), options: {collapsible: true, collapsed: true}, fields: [{name: 'home', title: 'Home link', type: 'string'}, {name: 'blog', title: 'Blog link', type: 'string'}, {name: 'previous', title: 'Previous page', type: 'string'}, {name: 'next', title: 'Next page', type: 'string'}, {name: 'related', title: 'Related articles heading', type: 'string'}]}),
  defineField({name: 'listingSections', title: 'Listing page content', type: 'array', of: [{type: 'reference', to: [{type: 'blogPageSection'}]}], readOnly: true, hidden: true, group: ['content']}),
  defineField({name: 'title', type: 'string'}), defineField({name: 'heading', title: 'Heading', group: ['content'], hidden: pageOnly(["blogPage.banner","blogPage.featuredArticles","blogPage.internalCta","blogPage.sidebar","blogPage.footerCta"]), type: 'string'}), defineField({name: 'eyebrow', title: 'Short introduction', group: ['content'], hidden: pageOnly(["blogPage.banner","blogPage.internalCta","blogPage.footerCta"]), type: 'string'}),
  defineField({name: 'intro', title: 'Intro', group: ['content'], hidden: pageOnly(["blogPage.banner","blogPage.internalCta","blogPage.sidebar","blogPage.footerCta"]), type: 'text'}), richSibling("intro", 'Intro', {group: ['content'], hidden: pageOnly(["blogPage.banner","blogPage.internalCta","blogPage.sidebar","blogPage.footerCta"])}), defineField({name: 'seo', title: 'SEO Settings', type: 'seo', group: ['seo'], hidden: pageOnly(['blogPage.seo'])}), defineField({name: 'image', title: 'Image', group: ['content'], hidden: pageOnly(["blogPage.banner","blogPage.internalCta","blogPage.footerCta"]), type: 'accessibleImage'}),
  defineField({name: 'enabled', title: 'Enabled', group: ['content'], hidden: pageOnly(["blogPage.categoryFilters","blogPage.featuredArticles","blogPage.internalCta","blogPage.sidebar","blogPage.footerCta"]), type: 'boolean', initialValue: true}), defineField({name: 'allLabel', title: 'All articles label', group: ['content'], hidden: pageOnly(["blogPage.categoryFilters"]), type: 'string'}), defineField({name: 'emptyState', title: 'Message when there are no articles', group: ['content'], hidden: pageOnly(["blogPage.categoryFilters"]), type: 'string'}),
  defineField({name: 'selectionMode', title: 'Choose articles', group: ['content'], hidden: pageOnly(["blogPage.featuredArticles"]), type: 'string', options: {list: [{title: 'Choose articles myself', value: 'manual'}, {title: 'Latest articles', value: 'latest'}]}, initialValue: 'latest'}),
  defineField({name: 'limit', title: 'Number of articles', group: ['content'], hidden: pageOnly(["blogPage.featuredArticles","blogPage.sidebar"]), type: 'number', initialValue: 3, validation: rule => rule.min(1).max(12)}),
  defineField({name: 'categories', title: 'Categories', group: ['content'], hidden: pageOnly(["blogPage.categoryFilters","blogPage.sidebar"]), type: 'array', of: [{type: 'reference', to: [{type: 'blogCategory'}]}]}),
  defineField({name: 'posts', title: 'Posts', group: ['content'], hidden: pageOnly(["blogPage.featuredArticles","blogPage.sidebar"]), type: 'array', of: [{type: 'reference', to: [{type: 'blogPost'}]}]}),
  defineField({name: 'actions', title: 'Buttons', group: ['content'], hidden: pageOnly(["blogPage.internalCta","blogPage.footerCta"]), type: 'array', of: [{type: 'contentLink'}]}), defineField({name: 'body', title: 'Body', group: ['content'], hidden: pageOnly(["blogPage.internalCta","blogPage.sidebar","blogPage.footerCta"]), type: 'portableText'}),
].map(field => ({...field, group: 'group' in field ? field.group : ['content']})), preview: {select: {title: 'title', subtitle: 'heading'}}});
export const blogTypes = [video, table, callout, divider, codeBlock, blogBody, blogCategory, blogTag, blogAuthor, blogPost, blogPageSection];
