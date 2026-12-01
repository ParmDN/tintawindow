import {defineField} from 'sanity';

const targets = [{type: 'pageSettings'}, {type: 'service'}, {type: 'location'}, {type: 'blogPost'}];

/** Optional sibling fields only; existing plain fields and validation stay intact. */
export function richSibling(name: string, title = name, options: Record<string, any> = {}) {
  return defineField({
    name: name + 'Rich', title: title + ' (rich text, optional)', type: 'array',
    description: 'Optional. When this contains text, the website uses it instead of the plain field. Leave empty to keep the existing content.',
    of: [{type: 'block',
      styles: [{title: 'Normal', value: 'normal'}, {title: 'Heading 2', value: 'h2'}, {title: 'Heading 3', value: 'h3'}],
      lists: [{title: 'Bullet list', value: 'bullet'}, {title: 'Numbered list', value: 'number'}],
      marks: {
        decorators: [{title: 'Bold', value: 'strong'}, {title: 'Italic', value: 'em'}],
        annotations: [
          {name: 'link', title: 'External link', type: 'object', fields: [{name: 'href', title: 'URL', type: 'url', validation: rule => rule.required().uri({scheme: ['http', 'https', 'mailto', 'tel']})}]},
          {name: 'internalLink', title: 'Internal page', type: 'object', fields: [{name: 'reference', title: 'Page', type: 'reference', to: targets, validation: rule => rule.required()}]},
        ],
      },
    }],
    ...options,
  });
}

export const relatedLinksField = () => defineField({
  name: 'relatedLinks', title: 'Related pages', type: 'array',
  description: 'Optional links to published pages that already exist on the website.',
  of: [{type: 'reference', to: targets}],
});
