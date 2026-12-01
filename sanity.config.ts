import {defineConfig} from 'sanity';
import {structureTool} from 'sanity/structure';
import {structureFor} from './sanity/structure';
import {schemaTypes} from './sanity/schemas';
import {singletonTypes, singletonActions} from './sanity/singletons';
import {initialDocument} from './sanity/contentMap';
import {collectionInitialValue} from './sanity/schemas/collections';
import {formSubmission} from './sanity/schemas/formSubmission';
import {formSubmissionsStructure} from './sanity/structure/formSubmissionsStructure';
import {getSanityEnvironment} from './sanity/environment';

const {projectId, contentDataset, submissionsDataset} = getSanityEnvironment();
// One dataset by default; an existing separate submissions workspace remains supported.
const contentStructure = structureFor(!submissionsDataset);
const content = defineConfig({
  name: 'tint-a-window', title: 'Tint A Window',
  projectId: projectId || 'unconfigured',
  dataset: contentDataset,
  plugins: [structureTool({structure: contentStructure})], schema: {types: schemaTypes.filter(type => !submissionsDataset || type.name !== 'formSubmission'), templates: previous => [...previous.filter(template => template.id !== 'service'),
    ...(['residential', 'commercial'] as const).map(audience => ({id: 'service-' + audience, title: audience === 'residential' ? 'Residential service' : 'Commercial service', schemaType: 'service', value: () => collectionInitialValue(audience)})),
    ...['globalContent', 'pageSettings', 'pageSection', 'blogPageSection', 'analyticsSettings'].map(schemaType => ({
      id: schemaType + '-default', title: schemaType, schemaType,
      parameters: [{name: 'id', type: 'string'}],
      value: (params: {id: string}) => {
        return initialDocument(params.id);
      },
    })),
  ]},
  document: {
    actions: (actions, context) => singletonTypes.has(context.schemaType) ? actions.filter(action => singletonActions.has(action.action || '')) : context.schemaType === 'formSubmission' ? actions.filter(action => action.action !== 'duplicate') : actions,
    newDocumentOptions: options => options.filter(option => option.templateId !== 'formSubmission' && option.templateId !== 'service' && !singletonTypes.has(option.templateId.replace(/-default$/, ''))),
  },
});

export default submissionsDataset ? defineConfig([
  {...content, basePath: '/content'},
  {
    name: 'submissions', title: 'Private Form Submissions', basePath: '/submissions',
    projectId: content.projectId, dataset: submissionsDataset,
    schema: {types: [formSubmission]},
    plugins: [structureTool({structure: (S, context) => S.list().title('Submissions').items([formSubmissionsStructure(S, context)])})],
    document: {newDocumentOptions: () => [], actions: actions => actions.filter(action => action.action !== 'duplicate')},
  },
]) : content;
