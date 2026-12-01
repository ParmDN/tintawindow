import imageUrlBuilder from '@sanity/image-url';
import type {CmsImage} from './types';
import {sanityEnvironment} from '../../sanity/environment';

export function imageUrl(image?: CmsImage, width = 1600): string | undefined {
  const {projectId, contentDataset} = sanityEnvironment;
  if (!projectId || !image?.asset?._ref?.startsWith('image-')) return undefined;
  try {
    return imageUrlBuilder({projectId, dataset: contentDataset})
      .image(image).width(width).fit('max').auto('format').url();
  } catch { return undefined; }
}
