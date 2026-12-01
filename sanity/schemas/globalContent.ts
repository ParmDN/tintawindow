import {richSibling} from './richFields';
import {defineType, defineField} from 'sanity';
import {initialDocument} from '../contentMap';
const only = (id: string) => ({document}: {document?: {_id?: string}}) => document?._id?.replace(/^drafts\./, '') !== id;
const messages = ['serviceNone', 'serviceOne', 'serviceMany', 'tooManyPhotos', 'photoTooLarge', 'photoUnsupported', 'photoOne', 'photoMany', 'faqNoMatches', 'faqOne', 'faqMany', 'galleryOne', 'galleryMany', 'previousPhotos', 'nextPhotos', 'photoControls'];
export const globalContent = defineType({name: 'globalContent', title: 'Global settings', type: 'document',
  initialValue: params => initialDocument(params?.id || ''),
  groups: [{name: 'content', title: 'Content', default: true}, {name: 'seo', title: 'SEO Settings', hidden: only('global.siteSettings')}, {name: 'structured', title: 'Structured Data', hidden: only('global.siteSettings')}],
  fields: [
    ...[['submitLabel', 'Submit label', 'Submit'], ['submittingLabel', 'Loading label', 'Submitting...'], ['submitError', 'Submission error', 'We could not send your enquiry. Your details are still here. Please try again or call us.']].map(([name, title, initialValue]) => defineField({name, title, type: 'string', initialValue, hidden: only('global.enquiryUi')})),
    defineField({name: 'confirmation', title: 'Enquiry confirmation', type: 'object', group: ['content'], hidden: only('global.enquiryUi'), description: 'The existing completion message shown after preparing an enquiry.', fields: [{name: 'heading', title: 'Heading', type: 'string'}, {name: 'message', title: 'Message', type: 'text'}, richSibling("message", 'Message')]}),
    defineField({name: 'testimonials', title: 'Customer reviews', type: 'array', group: ['content'], hidden: only('global.customerProof'), of: [{type: 'object', name: 'customerReview', fields: [{name: 'excerpt', title: 'Review text', type: 'text', validation: rule => rule.required()}, richSibling("excerpt", 'Review text'), {name: 'author', title: 'Customer name', type: 'string', validation: rule => rule.required()}], preview: {select: {title: 'author', subtitle: 'excerpt'}}}]}),
    defineField({name: 'customerLogos', title: 'Customer logos', type: 'array', group: ['content'], hidden: only('global.customerProof'), of: [{type: 'object', name: 'customerLogo', fields: [{name: 'name', title: 'Customer name', type: 'string'}, {name: 'image', title: 'Logo', type: 'accessibleImage'}, {name: 'fallbackSrc', type: 'string', hidden: true, readOnly: true}, {name: 'width', type: 'number', hidden: true, readOnly: true}, {name: 'height', type: 'number', hidden: true, readOnly: true}], preview: {select: {title: 'name', media: 'image'}}}]}),
    defineField({name: 'structuredData', title: 'Business information for search engines', type: 'object', group: ['structured'], hidden: only('global.siteSettings'), fields: [{name: 'description', title: 'Business description', type: 'text'}, richSibling("description", 'Business description'), {name: 'serviceAreas', title: 'Service areas', type: 'array', of: [{type: 'string'}]}, {name: 'sameAs', title: 'Business profile links', type: 'array', of: [{type: 'url'}]}]}),
    defineField({name: 'title', type: 'string', readOnly: true}),
    defineField({name: 'seo', title: 'SEO Settings', group: ['seo'], type: 'seo', hidden: only('global.siteSettings')}),
    defineField({name: 'phone', type: 'string', hidden: only('global.contactDetails')}), defineField({name: 'email', type: 'string', hidden: only('global.contactDetails')}),
    defineField({name: 'siteUrl', type: 'url', hidden: true}),
    defineField({name: 'siteName', title: 'Business name', type: 'string', hidden: only('global.siteSettings')}),
    defineField({name: 'logo', type: 'accessibleImage', hidden: only('global.siteSettings')}), defineField({name: 'favicon', title: 'Browser icon', type: 'accessibleImage', hidden: only('global.siteSettings')}),
    defineField({name: 'hours', title: 'Opening hours', type: 'text', description: 'One line per opening-hours entry.', hidden: only('global.contactDetails')}), richSibling("hours", 'Opening hours', {hidden: only('global.contactDetails')}),
    defineField({name: 'facebook', type: 'url', hidden: only('global.socialLinks')}), defineField({name: 'instagram', type: 'url', hidden: only('global.socialLinks')}),
    defineField({name: 'excludedPaths', title: 'Sitemap exclusions', type: 'array', of: [{type: 'string'}], hidden: only('global.sitemap')}),
    defineField({name: 'messages', title: 'Interactive UI messages', type: 'object', hidden: true, fields: messages.map(name => defineField({name, type: 'string', description: 'Keep placeholders such as {count}, {files} and {title}.'}))}),
    defineField({name: 'regions', hidden: ({document}) => !['global.header', 'global.footer', 'global.enquiryUi', 'global.customerProof', 'global.filmGuides', 'global.locationShared'].includes(String(document?._id || '').replace(/^drafts\./, '')), group: ['content'], title: 'Shared content', type: 'array', of: [{type: 'contentRegion'}], options: {sortable: false, disableActions: ['add', 'remove', 'duplicate', 'addBefore', 'addAfter']}}),
  ].map(field => ({...field, group: 'group' in field ? field.group : ['content']})), preview: {select: {title: 'title'}},
});
