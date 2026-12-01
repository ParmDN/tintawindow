import {useFormValue, type ArrayOfObjectsInputProps} from 'sanity';
import {IntentLink} from 'sanity/router';
import {pageRegistry} from '../pageRegistry';
import {blogPageItems} from '../blogRegistry';

/** Existing documents remain the source of truth; this input never copies or patches them. */
export function LinkedSectionsInput(_props: ArrayOfObjectsInputProps) {
  const id = String(useFormValue(['_id']) || '').replace(/^drafts\./, '');
  const page = pageRegistry.find(item => item.id === id);
  const sections = page?.sections.map(section => ({id: section.id, title: section.title, type: 'pageSection'}))
    ?? (id === 'blogPage.seo' ? blogPageItems.filter(([key]) => key !== 'blogPage.seo').map(([key, title]) => ({id: key, title, type: 'blogPageSection'})) : []);
  return <div>{sections.map((section, index) => <details key={section.id} style={{padding: '12px 0'}}>
    <summary>{section.title === 'section faq-tools' ? 'Search questions' : section.title === 'gallery-grid section' ? 'Project photographs' : section.title}</summary>
    <p>Edit the content of section {index + 1} in its existing website position.</p>
    <IntentLink intent="edit" params={[{id: section.id, type: section.type, template: section.type + '-default'}, {id: section.id}]}>Edit this section</IntentLink>
  </details>)}</div>;
}
