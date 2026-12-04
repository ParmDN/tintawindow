import {richSibling} from './richFields';
import {defineType, defineField, defineArrayMember} from 'sanity';
import {ContextImageInput} from '../inputs/ContextImageInput';
import {ContentCopyInput} from '../inputs/ContentCopyInput';

export const accessibleImage = defineType({
  name: 'accessibleImage', title: 'Image', type: 'image', components: {input: ContextImageInput}, options: {hotspot: true},
  fields: [
    defineField({name: 'alt', title: 'Alt text', type: 'string', description: 'Describe the image for people who cannot see it. Leave empty only for decorative images.', validation: rule => rule.custom((value, context) => {
      const image = context.parent as {asset?: {_ref?: string}; decorative?: boolean} | undefined;
      // Optional image objects can exist from field defaults without an asset.
      return !image?.asset?._ref || image.decorative || Boolean(value?.trim()) ? true : 'Add alt text or mark this image decorative.';
    })}),
    defineField({name: 'decorative', title: 'Decorative image', type: 'boolean', initialValue: false}),
    defineField({name: 'caption', type: 'text'}), richSibling("caption", "caption"), defineField({name: 'credit', type: 'string', hidden: true}),
  ],
});
export const seo = defineType({name: 'seo', title: 'SEO settings', type: 'object', fields: [
  defineField({name: 'metaTitle', hidden: ({document}) => document?._type === 'globalContent', title: 'Search title', type: 'string'}), defineField({name: 'metaDescription', hidden: ({document}) => document?._type === 'globalContent', title: 'Search description', type: 'text', rows: 3}), richSibling("metaDescription", 'Search description', {hidden: ({document}) => document?._type === 'globalContent'}),
  defineField({name: 'ogTitle', hidden: ({document}) => document?._type === 'globalContent', title: 'Social title', type: 'string'}), defineField({name: 'ogDescription', hidden: ({document}) => document?._type === 'globalContent', title: 'Social description', type: 'text', rows: 3}), richSibling("ogDescription", 'Social description', {hidden: ({document}) => document?._type === 'globalContent'}),
  defineField({name: 'ogImage', title: 'Social image', type: 'accessibleImage'}), defineField({name: 'canonical', hidden: ({document}) => document?._type === 'globalContent', title: 'Preferred page address', type: 'url'}),
  defineField({name: 'noindex', hidden: ({document}) => document?._type === 'globalContent', title: 'Hide from search engines', type: 'boolean', initialValue: true}), defineField({name: 'nofollow', hidden: ({document}) => document?._type === 'globalContent', title: 'Do not follow page links', type: 'boolean'}),
]});
export const link = defineType({name: 'contentLink', title: 'Link', type: 'object', fields: [
  defineField({name: 'label', type: 'string'}), defineField({name: 'href', title: 'Destination', type: 'string', description: 'A relative page address, #anchor, https URL, tel: or mailto: address.'}),
  defineField({name: 'newTab', type: 'boolean', hidden: true}),
  defineField({name: 'page', title: 'Internal page (optional)', type: 'reference', to: [{type: 'pageSettings'}, {type: 'service'}, {type: 'location'}, {type: 'blogPost'}]}),
], preview: {select: {title: 'label', subtitle: 'href'}}});
export const portableText = defineType({name: 'portableText', type: 'array', of: [defineArrayMember({type: 'block', lists: [{title: 'Bullet list', value: 'bullet'}, {title: 'Numbered list', value: 'number'}], styles: [{title: 'Normal', value: 'normal'}, {title: 'Heading 2', value: 'h2'}, {title: 'Heading 3', value: 'h3'}, {title: 'Heading 4', value: 'h4'}], marks: {decorators: [{title: 'Strong', value: 'strong'}, {title: 'Emphasis', value: 'em'}, {title: 'Code', value: 'code'}], annotations: [{name: 'link', type: 'object', fields: [{name: 'href', title: 'Destination', type: 'string'}]}, {name: 'internalLink', title: 'Link to a website page', type: 'object', fields: [{name: 'reference', title: 'Page', type: 'reference', to: [{type: 'pageSettings'}, {type: 'service'}, {type: 'location'}, {type: 'blogPost'}]}]}]}}), defineArrayMember({type: 'accessibleImage'})]});
export const contentCopy = defineType({name: 'contentCopy', type: 'object', fields: [
  defineField({name: 'path', title: 'Template position', type: 'string', readOnly: true, hidden: true}),
  defineField({name: 'label', title: 'Content label', type: 'string', readOnly: true, hidden: true}),
  defineField({name: 'text', title: 'Text', type: 'text', rows: 3, hidden: ({parent}) => /^(?:\/|\+|×|0[1-9])$/.test(String(parent?.label || '').trim())}), richSibling("text", 'Text', {hidden: ({parent}) => /^(?:\/|\+|×|0[1-9])$/.test(String(parent?.label || '').trim())}),
  defineField({name: 'formattedText', hidden: ({parent}) => /^(?:\/|\+|×|0[1-9])$/.test(String(parent?.label || '').trim()), title: 'Formatted text (optional)', type: 'inlineText', description: 'Add emphasis or a link. An explicitly empty formatted value leaves this text blank; images have their own fields.'}),
], preview: {select: {title: 'label', subtitle: 'text'}}});
export const contentImage = defineType({name: 'contentImage', type: 'object', fields: [
  defineField({name: 'path', type: 'string', readOnly: true, hidden: true}),
  defineField({name: 'label', type: 'string', readOnly: true, hidden: true}),
  defineField({name: 'image', type: 'accessibleImage'}),
  defineField({name: 'fallbackSrc', title: 'Current image', type: 'string', readOnly: true, hidden: true}),
  defineField({name: 'fallbackAlt', title: 'Current alt text', type: 'string', readOnly: true, hidden: true}),
], preview: {select: {title: 'label', media: 'image'}}});
export const templateLink = defineType({name: 'templateLink', type: 'object', fields: [
  defineField({name: 'path', type: 'string', readOnly: true, hidden: true}),
  defineField({name: 'label', type: 'string', readOnly: true, hidden: true}), defineField({name: 'href', title: 'Destination', type: 'string'}),
  defineField({name: 'page', title: 'Internal page (optional)', type: 'reference', to: [{type: 'pageSettings'}, {type: 'service'}, {type: 'location'}, {type: 'blogPost'}]}),
], preview: {select: {title: 'label', subtitle: 'href'}}});
export const contentAttribute = defineType({name: 'contentAttribute', type: 'object', fields: [
  defineField({name: 'path', type: 'string', hidden: true, readOnly: true}),
  defineField({name: 'attribute', type: 'string', readOnly: true, hidden: true}),
  defineField({name: 'label', type: 'string', readOnly: true, hidden: true}), defineField({name: 'text', type: 'string'}),
], preview: {select: {title: 'label', subtitle: 'text'}}});
export const contentFields = [
  defineField({name: 'copy', title: 'Text', type: 'array', components: {input: ContentCopyInput}, of: [{type: 'contentCopy'}], options: {sortable: false, disableActions: ['add', 'remove', 'duplicate', 'addBefore', 'addAfter']} }),
  defineField({name: 'links', type: 'array', of: [{type: 'templateLink'}], options: {sortable: false, disableActions: ['add', 'remove', 'duplicate', 'addBefore', 'addAfter']} }),
  defineField({name: 'images', hidden: ({document, parent}) => {
    const id = String(document?._id ?? '').replace(/^drafts\./, '');
    if (id === 'global.customerProof' && document?.customerLogos != null && parent?.selector === '#customer-logos') return true;
    // Header/footer logo positions share the single Site Settings logo control.
    return id === 'global.header' && parent?.selector === 'header.site-header' || id === 'global.footer' && parent?.selector === 'footer.site-footer';
  }, type: 'array', of: [{type: 'contentImage'}], options: {sortable: false, disableActions: ['add', 'remove', 'duplicate', 'addBefore', 'addAfter']} }),
  defineField({name: 'attributes', hidden: true, title: 'Accessible labels and placeholders', type: 'array', of: [{type: 'contentAttribute'}], options: {sortable: false, disableActions: ['add', 'remove', 'duplicate', 'addBefore', 'addAfter']} }),
  defineField({name: 'items', title: 'Cards, questions and repeating items', type: 'array', of: [{type: 'contentItem'}], description: 'Duplicate an existing item to add another in the same design. Drag to reorder. Remove all items to leave this list empty.', options: {sortable: true, disableActions: ['add', 'addBefore', 'addAfter']} }),
];
export const inlineText = defineType({name: 'inlineText', type: 'array', of: [defineArrayMember({type: 'block', styles: [{title: 'Text', value: 'normal'}], lists: [], marks: {decorators: [{title: 'Strong', value: 'strong'}, {title: 'Emphasis', value: 'em'}, {title: 'Code', value: 'code'}], annotations: [{name: 'link', type: 'object', fields: [{name: 'href', title: 'Destination', type: 'string'}]}]}})]});
export const contentItem = defineType({name: 'contentItem', title: 'Content item', type: 'object', fields: [
  defineField({name: 'path', type: 'string', readOnly: true, hidden: true}), defineField({name: 'label', type: 'string', readOnly: true, hidden: true}),
  ...contentFields.filter(field => field.name !== 'items'),
], preview: {select: {title: 'label', media: 'images.0.image'}}});
export const contentRegion = defineType({name: 'contentRegion', title: 'Shared section', type: 'object', fields: [defineField({name: 'selector', type: 'string', readOnly: true, hidden: true}), ...contentFields], preview: {select: {selector: 'selector'}, prepare: ({selector}) => ({title: ({'header.site-header': 'Header & Navigation', 'footer.site-footer': 'Footer', 'dialog.quote-dialog': 'Quote form', 'nav.mobile-enquiry-bar': 'Mobile enquiry buttons', '#customer-feedback': 'Testimonials', '#customer-logos': 'Customer logos', '#content-2': 'Everyday benefits', '#content-3': 'Services', '#content-5': 'Process', '#content-7': 'Questions'} as Record<string, string>)[selector] ?? 'Film guide'})}});
export const objectTypes = [accessibleImage, seo, link, portableText, contentCopy, contentImage, templateLink, contentAttribute, contentRegion, inlineText, contentItem];
