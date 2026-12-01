import Image from 'next/image';
import {imageHotspotStyle} from '../../lib/sanity/imageStyle';
import {imageUrl} from '../../lib/sanity/image';
import type {CmsImage} from '../../lib/sanity/types';
import {hasRichText} from '../../lib/sanity/richContent';
import {PortableText} from './PortableText';
export function SanityImage({image, fallback, alt = '', className, priority = false, showCaption = true}: {image?: CmsImage; fallback?: string; alt?: string; className?: string; priority?: boolean; showCaption?: boolean}) {
  const cmsSource = imageUrl(image);
  const src = cmsSource || fallback;
  if (!src) return null;
  const dimensions = image?.asset?._ref?.match(/-(\d+)x(\d+)-/);
  const element = <Image src={src} alt={image?.decorative ? '' : image?.alt ?? alt} width={dimensions ? Number(dimensions[1]) : 1600} height={dimensions ? Number(dimensions[2]) : 1000} className={className} style={imageHotspotStyle(image, Boolean(cmsSource))} sizes="(max-width: 800px) 100vw, 50vw" unoptimized priority={priority} />;
  return showCaption && (image?.caption || hasRichText(image?.captionRich)) ? <figure>{element}<figcaption>{hasRichText(image.captionRich) ? <PortableText value={image.captionRich} inline /> : image.caption}</figcaption></figure> : element;
}
