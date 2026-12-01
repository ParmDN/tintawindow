import {defineField, defineType, type FieldDefinition} from 'sanity';
import {pageRegistry} from '../pageRegistry';
import {blogPageItems} from '../blogRegistry';
import {friendlySectionName, listingContentFields, sectionFieldName} from '../contentMap';
import {richSibling} from './richFields';

export const embeddedPageContent = defineType({name: 'embeddedPageContent', title: 'Page content', type: 'object', fields:
  pageRegistry.filter(page => !['home', 'review'].includes(page.type)).flatMap(page => page.sections.map(section => defineField({
    name: sectionFieldName(section.id), title: friendlySectionName(section.title), type: 'collectionSection',
    description: 'Edit this section in its existing website position.', options: {collapsible: true, collapsed: true},
    hidden: ({document}) => document?._id?.replace(/^drafts\./, '') !== page.id,
  }))),
});
const fields = {
  heading: defineField({name: 'heading', title: 'Heading', type: 'string'}),
  eyebrow: defineField({name: 'eyebrow', title: 'Short introduction', type: 'string'}),
  intro: defineField({name: 'intro', title: 'Introduction', type: 'text'}),
  image: defineField({name: 'image', title: 'Image', type: 'accessibleImage'}),
  enabled: defineField({name: 'enabled', title: 'Show this section', type: 'boolean'}),
  allLabel: defineField({name: 'allLabel', title: 'All articles label', type: 'string'}),
  emptyState: defineField({name: 'emptyState', title: 'Message when there are no articles', type: 'string'}),
  selectionMode: defineField({name: 'selectionMode', title: 'Choose articles', type: 'string', options: {list: [{title: 'Latest articles', value: 'latest'}, {title: 'Choose articles myself', value: 'manual'}]}}),
  limit: defineField({name: 'limit', title: 'Number of articles', type: 'number', validation: rule => rule.integer().min(1).max(12)}),
  categories: defineField({name: 'categories', title: 'Categories', type: 'array', of: [{type: 'reference', to: [{type: 'blogCategory'}]}]}),
  posts: defineField({name: 'posts', title: 'Articles', type: 'array', of: [{type: 'reference', to: [{type: 'blogPost'}]}]}),
  actions: defineField({name: 'actions', title: 'Buttons', type: 'array', of: [{type: 'contentLink'}]}),
  body: defineField({name: 'body', title: 'Text', type: 'portableText'}),
};
const sectionFields = listingContentFields;
export const blogListingSections = Object.entries(sectionFields).map(([key, names]) => defineType({
  name: 'blogListing_' + key, title: blogPageItems.find(([id]) => id === 'blogPage.' + key)![1], type: 'object',
  options: {collapsible: true, collapsed: true}, fields: names.flatMap<FieldDefinition>(name => name === 'intro' ? [fields.intro, richSibling('intro', 'Introduction')] : [fields[name as keyof typeof fields]]),
}));
export const blogListingContent = defineType({name: 'blogListingContent', title: 'Listing page content', type: 'object', fields:
  blogPageItems.filter(([id]) => id !== 'blogPage.seo').map(([id, title]) => {
    const key = id.slice('blogPage.'.length);
    return defineField({name: key, title, description: 'Edit this section in its existing blog layout.', type: 'blogListing_' + key,
      options: {collapsible: true, collapsed: true}});
  }),
});
export const embeddedContentTypes = [embeddedPageContent, ...blogListingSections, blogListingContent];
