import parse, {domToReact, Element, attributesToProps, type DOMNode} from 'html-react-parser';
import Image, {getImageProps} from 'next/image';
import {preload} from 'react-dom';
import {imageHotspotStyle} from '../../lib/sanity/imageStyle';
import {imageUrl} from '../../lib/sanity/image';
import type {CmsImage} from '../../lib/sanity/types';
import {hasRichText} from '../../lib/sanity/richContent';
import {PortableText} from './PortableText';
import {RichText} from './RichText';
import type {ReactNode} from 'react';
import {EnquiryConfirmation} from '../forms/EnquiryConfirmation';

function metadata(node?: Element): CmsImage | undefined {
  try { return JSON.parse(node?.attribs['data-cms-image'] || 'null') ?? undefined; } catch { return undefined; }
}
function captionImage(node: Element): Element | undefined {
  for (const child of node.children) if (child instanceof Element) {
    if (child.name === 'img' && (metadata(child)?.caption != null || hasRichText(metadata(child)?.captionRich))) return child;
    if (child.name !== 'figure') {const image = captionImage(child); if (image) return image;}
  }
  return undefined;
}
/** Local markup/attributes stay intact. Only explicitly supplied CMS image content is replaced. */
export function CmsMarkup({html, confirmation}: {html: string; confirmation?: {heading?: string; message?: ReactNode}}) {
  const replace = (node: DOMNode) => {
    if (!(node instanceof Element)) return;
    if ('data-enquiry-confirmation' in node.attribs) {
      const renderConfirmation = (accepted: boolean) => <section {...attributesToProps(node.attribs)}>{domToReact(node.children as DOMNode[], {replace(child) {
        if (child instanceof Element) {
          const props = attributesToProps(child.attribs);
          if (accepted && child.name === 'h1') return <h1 {...props}>{confirmation?.heading ?? 'Thank you for your enquiry.'}</h1>;
          if (accepted && 'data-confirmation-message' in child.attribs) return <p {...props}>{confirmation?.message ?? 'Your enquiry has been received by our team.'}</p>;
          if (child.name === 'p' && child.parent instanceof Element && child.parent.attribs.class?.split(/\s+/).includes('thank-you-note')) {
            if (accepted) return <p {...props}>Your enquiry and any attached photos have been recorded for our team.</p>;
            if (child.children.some(text => text.type === 'text' && text.data.startsWith('Online sending is not available yet.'))) return <p {...props}>Use the enquiry form to send your details and photos, or call or email us to discuss your windows.</p>;
          }
        }
        return replace(child);
      }})}</section>;
      return <EnquiryConfirmation received={renderConfirmation(true)}>{renderConfirmation(false)}</EnquiryConfirmation>;
    }
    if (node.attribs['data-cms-rich']) {
      let rich;
      try {rich = JSON.parse(node.attribs['data-cms-rich']);} catch { /* Keep the original markup if malformed. */ }
      if (hasRichText(rich)) {
        const props = attributesToProps(node.attribs); delete props['data-cms-rich'];
        const Tag = (node.name === 'p' ? 'div' : node.name) as React.ElementType;
        let allowLinks = !['a', 'button'].includes(node.name);
        for (let parent = node.parent; parent instanceof Element; parent = parent.parent) if (['a', 'button'].includes(parent.name)) allowLinks = false;
        return <Tag {...props}><PortableText value={rich} inline={node.name !== 'p'} allowLinks={allowLinks} /></Tag>;
      }
    }
    if (node.name === 'figure') {
      const image = captionImage(node), caption = metadata(image)?.caption, rich = metadata(image)?.captionRich;
      if (caption != null || hasRichText(rich)) {
        const current = node.children.find(child => child instanceof Element && child.name === 'figcaption') as Element | undefined;
        return <figure {...attributesToProps(node.attribs)}>{domToReact(node.children.filter(child => child !== current) as DOMNode[], {replace})}{(hasRichText(rich) || caption !== '' || current) && <figcaption {...attributesToProps(current?.attribs ?? {})}><RichText rich={rich} text={caption} inline /></figcaption>}</figure>;
      }
    }
    if (node.name !== 'img') return;
    const attributes = node.attribs, image = metadata(node);
    const width = Number(attributes.width) || 1600, height = Number(attributes.height) || 1000;
    const cmsSource = imageUrl(image, width);
    const src = cmsSource || attributes.src;
    const props = attributesToProps(attributes);
    delete props.srcSet; delete props.src; delete props.fetchpriority; delete props['data-cms-image']; delete props['data-cms-caption'];
    const alt = image?.decorative ? '' : image?.alt ?? attributes.alt ?? '';
    const priority = attributes.fetchpriority === 'high';
    const hotspot = imageHotspotStyle(image, Boolean(cmsSource));
    const style = hotspot ? {...props.style, ...hotspot} : props.style;
    const imageProps = {...props, src, alt, width, height, style, unoptimized: true, priority, loading: priority ? undefined : attributes.loading === 'lazy' ? 'lazy' as const : 'eager' as const};
    let element = <Image {...props} src={src} alt={alt} width={width} height={height} style={style} unoptimized priority={priority} loading={priority ? undefined : attributes.loading === 'lazy' ? 'lazy' : 'eager'} />;
    if (!cmsSource && attributes.srcset) {
      // Next's unoptimized Image drops user srcSet. Keep the template's responsive sources on the same img element.
      const responsive = getImageProps(imageProps).props;
      if (priority) preload(src, {as: 'image', imageSrcSet: attributes.srcset, imageSizes: attributes.sizes, fetchPriority: 'high'});
      element = <img {...responsive} data-nimg="1" srcSet={attributes.srcset} sizes={attributes.sizes} />;
    }
    let parent = node.parent;
    while (parent instanceof Element) {
      if (parent.name === 'figure' || /(?:^|\s)(?:brand|footer-brand)(?:\s|$)/.test(parent.attribs.class ?? '')) return element;
      parent = parent.parent;
    }
    const caption = image?.caption ?? attributes['data-cms-caption'];
    return caption || hasRichText(image?.captionRich) ? <figure>{element}<figcaption><RichText rich={image?.captionRich} text={caption} inline /></figcaption></figure> : element;
  };
  return <>{parse(html, {replace})}</>;
}
