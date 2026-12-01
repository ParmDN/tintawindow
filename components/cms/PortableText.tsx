import {PortableText as Text, type PortableTextComponents} from '@portabletext/react';
import {SanityImage} from './SanityImage';
import type {PortableContent} from '../../lib/sanity/types';
import {referencePath} from '../../lib/sanity/routes';
import {hasRichText} from '../../lib/sanity/richContent';

const safeLink = (href: string) => /^(\/(?!\/)|#|https?:\/\/|tel:|mailto:)/i.test(href || '') && !/[\u0000-\u001f]/.test(href);
function videoUrl(raw: string) {
  try {
    const url = new URL(raw);
    if (['youtube.com', 'www.youtube.com', 'youtu.be'].includes(url.hostname)) {
      const id = url.hostname === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v') || url.pathname.split('/').at(-1);
      if (/^[\w-]{11}$/.test(id || '')) return 'https://www.youtube-nocookie.com/embed/' + id;
    }
    if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(url.hostname)) {
      const id = url.pathname.split('/').at(-1); if (/^\d+$/.test(id || '')) return 'https://player.vimeo.com/video/' + id;
    }
  } catch { /* Invalid media is not embedded. */ }
  return undefined;
}
const components: Partial<PortableTextComponents> = {
  marks: {internalLink: ({value, children}) => {
    const ref = value?.reference;
    const href = referencePath(ref);
    return href && safeLink(href) ? <a href={href}>{children}</a> : <>{children}</>;
  }, link: ({value, children}) => safeLink(value?.href) ? <a href={value.href} rel={value.href.startsWith('http') ? 'noopener noreferrer' : undefined}>{children}</a> : <>{children}</>},
  types: {
    accessibleImage: ({value}) => <figure><SanityImage image={value} showCaption={false} />{(value.caption || hasRichText(value.captionRich)) && <figcaption>{hasRichText(value.captionRich) ? <PortableText value={value.captionRich} inline /> : value.caption}</figcaption>}</figure>,
    video: ({value}) => { const src = videoUrl(value.url); return <figure>{src && <iframe src={src} title={value.title} loading="lazy" allowFullScreen sandbox="allow-scripts allow-same-origin allow-presentation" />}{(value.caption || hasRichText(value.captionRich)) && <figcaption>{hasRichText(value.captionRich) ? <PortableText value={value.captionRich} inline /> : value.caption}</figcaption>}{value.transcript && <PortableText value={value.transcript} />}</figure>; },
    contentTable: ({value}) => <div className="table-scroll"><table>{value.caption && <caption>{value.caption}</caption>}<tbody>{(value.rows || []).map((row: {cells?: string[]}, i: number) => <tr key={i}>{(row.cells || []).map((cell, j) => i === 0 && value.headerRow ? <th scope="col" key={j}>{cell}</th> : <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>,
    callout: ({value}) => <aside className="scope-note">{value.title && <h3>{value.title}</h3>}<PortableText value={value.body || []} /></aside>,
    divider: () => <hr />,
    codeBlock: ({value}) => <figure>{value.filename && <figcaption>{value.filename}</figcaption>}<pre><code className={value.language ? 'language-' + value.language.replace(/[^\w-]/g, '') : undefined}>{value.code}</code></pre></figure>,
  },
};
const inlineBlock = ({children}: {children?: React.ReactNode}) => <span>{children}</span>;
const inlineComponents = {block: inlineBlock, list: inlineBlock, listItem: inlineBlock};
const unlinked = {link: inlineBlock, internalLink: inlineBlock};
export function PortableText({value, inline = false, allowLinks = true}: {value: PortableContent[]; inline?: boolean; allowLinks?: boolean}) {
  return <Text value={value} components={{...components, ...(inline ? inlineComponents : {}), ...(!allowLinks ? {marks: {...components.marks, ...unlinked}} : {})}} />;
}
