import {PortableText} from './PortableText';
import {hasRichText} from '../../lib/sanity/richContent';
import type {PortableContent} from '../../lib/sanity/types';

export function RichText({rich, text, inline = false, allowLinks = true}: {rich?: PortableContent[]; text?: string; inline?: boolean; allowLinks?: boolean}) {
  if (hasRichText(rich)) return <PortableText value={rich} inline={inline} allowLinks={allowLinks} />;
  if (text == null) return null;
  return inline ? <>{text}</> : <p>{text}</p>;
}
