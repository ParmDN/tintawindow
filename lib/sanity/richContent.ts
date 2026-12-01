import type {PortableContent} from './types';

export const hasRichText = (value?: PortableContent[] | null): value is PortableContent[] =>
  Array.isArray(value) && value.some(block => block?._type === 'block' && 'children' in block && block.children?.some(span => span.text?.trim()));

/** SEO/JSON-LD remain plain text even when editors use the optional Rich field. */
export function richTextOrPlain(value: PortableContent[] | undefined, fallback = '') {
  return hasRichText(value) ? value.filter(block => block._type === 'block').map(block => 'children' in block ? block.children?.map(span => span.text).join('') : '').join('\n\n') : fallback;
}
