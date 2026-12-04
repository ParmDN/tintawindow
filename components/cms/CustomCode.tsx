import {createHash} from 'node:crypto';
import parse, {Element, attributesToProps} from 'html-react-parser';
import Script, {type ScriptProps} from 'next/script';

const javascriptTypes = new Set(['', 'module', 'text/javascript', 'application/javascript', 'text/ecmascript', 'application/ecmascript']);

/** Published administrator snippets only. Next.js manages executable script loading. */
export function CustomCode({code, placement}: {code?: string; placement: 'head' | 'body'}) {
  if (!code?.trim()) return null;
  const digest = createHash('sha256').update(code).digest('hex').slice(0, 16);
  let scriptIndex = 0;
  return <>{parse(code, {replace(node) {
    if (!(node instanceof Element) || node.name !== 'script' || !javascriptTypes.has((node.attribs.type || '').trim().toLowerCase())) return;
    const props = attributesToProps(node.attribs) as ScriptProps;
    const id = props.id || `site-custom-${placement}-${digest}-${scriptIndex++}`;
    const source = node.children.map(child => child.type === 'text' ? child.data : '').join('');
    return <Script {...props} id={id} strategy={placement === 'head' ? 'beforeInteractive' : 'afterInteractive'}
      {...(props.src ? {} : {dangerouslySetInnerHTML: {__html: source}})} />;
  }})}</>;
}
