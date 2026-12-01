import type {CSSProperties} from 'react';
import type {CmsImage} from './types';

/** Width-only CDN URLs retain the crop; CSS cover needs the selected focal point as well. */
export function imageHotspotStyle(image?: CmsImage, hasAsset = false): CSSProperties | undefined {
  const hotspot = image?.hotspot;
  if (!hasAsset || !hotspot || !Number.isFinite(hotspot.x) || !Number.isFinite(hotspot.y)) return undefined;
  // Sanity's untouched full-image hotspot must not replace the existing template's position.
  if (hotspot.x === 0.5 && hotspot.y === 0.5 && (hotspot.width ?? 1) === 1 && (hotspot.height ?? 1) === 1) return undefined;
  const left = image?.crop?.left ?? 0, top = image?.crop?.top ?? 0;
  const width = 1 - left - (image?.crop?.right ?? 0), height = 1 - top - (image?.crop?.bottom ?? 0);
  if (!(width > 0 && height > 0)) return undefined;
  const percent = (value: number) => Math.max(0, Math.min(1, value)) * 100;
  return {objectPosition: percent((hotspot.x - left) / width) + '% ' + percent((hotspot.y - top) / height) + '%'};
}
