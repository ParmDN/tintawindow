import {richSibling, relatedLinksField} from './richFields';
import {defineField, defineType} from 'sanity';
import defaults from '../defaults.json';
import {seedEditorValue} from '../contentMap';
import {pageRegistry} from '../pageRegistry';
import {SectionTitleInput} from '../inputs/SectionTitleInput';
import {contentFields} from './objects';

export const collectionSection = defineType({name: 'collectionSection', title: 'Section', type: 'object',
  options: {collapsible: true, collapsed: true}, fields: [
    defineField({name: 'title', title: 'Section name', type: 'string', readOnly: true, components: {input: SectionTitleInput}}), defineField({name: 'globalId', type: 'string', hidden: true, readOnly: true}), ...contentFields.map(field => ({...field, hidden: ({parent}: {parent?: {globalId?: string}}) => Boolean(parent?.globalId) || field.name === 'attributes'})),
  ], preview: {select: {title: 'title'}},
});
export function collectionInitialValue(kind: 'residential' | 'commercial' | 'location') {
  const page = pageRegistry.find(page => page.type === kind)!;
  const source = defaults as Record<string, Record<string, unknown>>;
  return {audience: kind === 'location' ? undefined : kind,
    layout: {_type: 'reference', _ref: page.id, _weak: true},
    sections: page.sections.map((section, index) => {
      const {_id, _type, variant, ...content} = source[section.id];
      return {...seedEditorValue(content), _type: 'collectionSection', _key: 'section-' + index};
    }),
  };
}
const validateSlug = (value: {current?: string} | undefined, context: {document?: Record<string, unknown>}) => {
  const slug = value?.current;
  if (!slug) return true;
  if (slug.length > 96 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return 'Use up to 96 lowercase letters, numbers and hyphens.';
  const doc = context.document;
  const prefix = doc?._type === 'location' ? '/locations/' : '/' + doc?.audience + '-window-tinting/';
  return pageRegistry.some(page => page.path === prefix + slug) ? 'This address already belongs to an existing page. Edit that page in Collections instead.' : true;
};
const groups = [{name: 'content', title: 'Content', default: true}, {name: 'seo', title: 'SEO Settings'}];
const fields = [
  defineField({name: 'title', title: 'Page name', type: 'string', group: ['content'], validation: rule => rule.required()}),
  defineField({name: 'slug', title: 'Page address', type: 'slug', group: ['content'], options: {source: 'title', maxLength: 96}, validation: rule => rule.required().custom(validateSlug)}),
  defineField({name: 'summary', title: 'Short description', description: 'The text on the card linking to this page.', type: 'text', group: ['content']}), richSibling("summary", 'Short description', {group: ['content']}),
  defineField({name: 'cardImage', title: 'Card image', type: 'accessibleImage', group: ['content'], hidden: ({document}) => document?._type === 'location'}),
  defineField({name: 'region', title: 'Region', type: 'string', group: ['content'], hidden: ({document}) => document?._type !== 'location'}),
  defineField({name: 'layout', type: 'reference', weak: true, to: [{type: 'pageSettings'}], hidden: true, readOnly: true}),
  defineField({name: 'sections', title: 'Page content', type: 'array', group: ['content'], description: 'Edit sections in the existing page design and order.', of: [{type: 'collectionSection'}], options: {sortable: false, disableActions: ['add', 'remove', 'duplicate']}}),
  defineField({name: 'seo', title: 'SEO Settings', type: 'seo', group: ['seo']}),
];
export const service = defineType({name: 'service', title: 'Service', type: 'document', groups, fields: [
  {...relatedLinksField(), group: ['content']},
  ...fields, defineField({name: 'outlineLabels', title: 'On-page links', type: 'object', group: ['content'], options: {collapsible: true, collapsed: true}, description: 'The visible labels for links to sections of this service page.', fields: ['introduction', 'overview', 'options', 'spaces', 'guide', 'projects', 'questions'].map(name => ({name, title: ({introduction: 'Introduction', overview: 'Overview', options: 'Film choices', spaces: 'Suitable spaces', guide: 'Film guide', projects: 'Projects', questions: 'Questions'} as Record<string, string>)[name], type: 'string'}))}), defineField({name: 'audience', type: 'string', hidden: true, readOnly: true, options: {list: ['residential', 'commercial']}}),
], initialValue: () => collectionInitialValue('residential'), preview: {select: {title: 'title', subtitle: 'audience'}}});
export const location = defineType({name: 'location', title: 'Location', type: 'document', groups, fields,
  initialValue: () => collectionInitialValue('location'), preview: {select: {title: 'title'}}});
