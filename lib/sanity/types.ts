export interface PublicPageReference {_ref?: string; _id?: string; _type?: string; title?: string; path?: string; slug?: string; audience?: string; publishedAt?: string}
export interface InlineTextBlock {
  _type: string; _key?: string; children?: {text?: string; marks?: string[]}[];
  markDefs?: {_key: string; _type: string; href?: string}[];
}
export type PortableContent =
  | {_type: 'block'; _key?: string; style?: string; listItem?: 'bullet' | 'number'; level?: number; children: {text: string; marks?: string[]; _type?: string; _key?: string}[]; markDefs?: {_key: string; _type: string; href?: string; reference?: PublicPageReference}[]}
  | (CmsImage & {_type: 'accessibleImage'; _key?: string})
  | {_type: 'video'; _key?: string; title: string; url: string; caption?: string; captionRich?: PortableContent[]; transcript?: PortableContent[]}
  | {_type: 'contentTable'; _key?: string; caption?: string; headerRow?: boolean; rows?: {cells?: string[]}[]}
  | {_type: 'callout'; _key?: string; title?: string; body?: PortableContent[]}
  | {_type: 'divider'; _key?: string}
  | {_type: 'codeBlock'; _key?: string; filename?: string; language?: string; code?: string};
export interface CmsImage {
  asset?: {_ref?: string; _id?: string; url?: string};
  alt?: string; decorative?: boolean;
  hotspot?: {x: number; y: number; width: number; height: number};
  crop?: {top: number; bottom: number; left: number; right: number};
  caption?: string; captionRich?: PortableContent[];
}
export interface SeoSettings {
  metaTitle?: string; metaDescription?: string; ogTitle?: string; ogDescription?: string;
  metaDescriptionRich?: PortableContent[]; ogDescriptionRich?: PortableContent[];
  ogImage?: CmsImage; canonical?: string; noindex?: boolean; nofollow?: boolean;
}
export interface ContentSlots {
  globalId?: string;
  copy?: {path: string; text?: string; textRich?: PortableContent[]; formattedText?: InlineTextBlock[]; label?: string}[];
  links?: {path: string; href?: string; label?: string; page?: PublicPageReference}[];
  images?: {path: string; image?: CmsImage; fallbackSrc?: string; fallbackAlt?: string}[];
  attributes?: {path: string; attribute: string; text?: string}[];
  items?: (ContentSlots & {_key?: string; path: string; label?: string})[];
}
export interface CmsDocument extends ContentSlots {
  _id: string; title?: string; path?: string; seo?: SeoSettings;
  content?: Record<string, ContentSlots> | (ContentSlots & {_key: string})[];
  globalId?: string; variant?: string;
  regions?: (ContentSlots & {selector: string})[];
  phone?: string; email?: string; facebook?: string; instagram?: string;
  siteUrl?: string; siteName?: string; hours?: string; hoursRich?: PortableContent[]; logo?: CmsImage; favicon?: CmsImage; excludedPaths?: string[];
  confirmation?: {heading?: string; message?: string; messageRich?: PortableContent[]};
  testimonials?: {excerpt?: string; excerptRich?: PortableContent[]; author?: string}[];
  customerLogos?: {name?: string; image?: CmsImage; fallbackSrc?: string; width?: number; height?: number}[];
  messages?: Record<string, string>;
  submitLabel?: string; submittingLabel?: string; submitError?: string;
  structuredData?: {description?: string; descriptionRich?: PortableContent[]; serviceAreas?: string[]; sameAs?: string[]};
  schemaMarkup?: string; googleSiteVerification?: string;
  customHeadCode?: string; customBodyCode?: string;
  relatedLinks?: PublicPageReference[];
  provider?: string; measurementId?: string; containerId?: string;
  outlineLabels?: {introduction?: string; overview?: string; options?: string; spaces?: string; guide?: string; projects?: string; questions?: string};
}
