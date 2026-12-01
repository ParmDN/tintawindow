import {useFormValue, type StringInputProps} from 'sanity';
import {IntentLink} from 'sanity/router';
export function SectionTitleInput(props: StringInputProps) {
  const globalId = useFormValue([...props.path.slice(0, -1), 'globalId']);
  return <div>{props.renderDefault({...props, value: props.value === 'section faq-tools' ? 'Search questions' : props.value === 'gallery-grid section' ? 'Project photographs' : props.value})}{typeof globalId === 'string' && globalId && <p><IntentLink intent="edit" params={[{id: globalId, type: 'globalContent', template: 'globalContent-default'}, {id: globalId}]}>Edit this shared content</IntentLink></p>}</div>;
}
