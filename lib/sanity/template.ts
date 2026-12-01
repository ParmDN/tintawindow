import 'server-only';
import {parse, TextNode, type HTMLElement, type Node} from 'node-html-parser';
import {escapeHtml} from '../html';
import {referencePath} from './routes';
import type {CmsDocument, ContentSlots, InlineTextBlock} from './types';
import {defaultDocuments} from './fetch';
import {imageUrl} from './image';
import {withFallback} from './values';
import {hasRichText} from './richContent';

export const safeHref = (value: string) => /^(\/(?!\/)|#|https?:\/\/|tel:|mailto:)/i.test(value) && !/[\u0000-\u001f]/.test(value);
function inlineHtml(blocks: InlineTextBlock[], allowLinks: boolean) {
  return blocks.filter(block => block?._type === 'block').map(block => (block.children || []).map((span: {text?: string; marks?: string[]}) => {
    let html = escapeHtml(span.text || '').replaceAll('\n', '<br>');
    for (const mark of span.marks || []) {
      if (['strong', 'em', 'code'].includes(mark)) html = `<${mark}>${html}</${mark}>`;
      else {
        const link = block.markDefs?.find((definition: {_key: string; _type: string; href?: string}) => definition._key === mark && definition._type === 'link');
        if (allowLinks && link?.href && safeHref(link.href)) html = `<a href="${escapeHtml(link.href)}">${html}</a>`;
      }
    }
    return html;
  }).join('')).join('<br>');
}
function at(root: Node, path: string): Node | undefined {
  if (path === '') return root;
  if (!/^\d+(\.\d+)*$/.test(path) || path.length > 180) return undefined;
  return path.split('.').reduce<Node | undefined>((node, part) => node?.childNodes?.[Number(part)], root);
}
export function applySlots(root: HTMLElement, slots?: ContentSlots, baseline?: ContentSlots) {
  if (!slots) return;
  // Resolve all positions before replacements: markup hooks and sibling indices stay fixed.
  const effective = withFallback(baseline ?? {}, slots);
  const clearedImages = effective.images?.length === 0 ? (baseline?.images ?? []).map(item => at(root, item.path) as HTMLElement) : [];
  if (effective.links?.length === 0) for (const item of baseline?.links ?? []) (at(root, item.path) as HTMLElement)?.removeAttribute?.('href');
  const copy = effective.copy?.length === 0 ? baseline?.copy?.map(item => ({...item, text: '', formattedText: undefined})) ?? [] : effective.copy ?? [];
  for (const incoming of copy) {
    const item = withFallback(baseline?.copy?.find(item => item.path === incoming.path) ?? {}, incoming) as NonNullable<ContentSlots['copy']>[number];
    const node = at(root, item.path);
    if (node?.nodeType === 3 && hasRichText(item.textRich)) {
      if (node.parentNode?.tagName === 'P' && node.parentNode.childNodes.length === 1) node.parentNode.setAttribute('data-cms-rich', JSON.stringify(item.textRich));
      else node.parentNode?.exchangeChild(node, parse('<span data-cms-rich="' + escapeHtml(JSON.stringify(item.textRich)) + '"></span>').firstChild);
    } else if (node?.nodeType === 3 && Array.isArray(item.formattedText)) {
      const html = inlineHtml(item.formattedText, node.parentNode?.tagName !== 'A');
      node.parentNode?.exchangeChild(node, html ? parse(`<span>${html}</span>`).firstChild : new TextNode('', node.parentNode));
    } else if (node?.nodeType === 3 && typeof item.text === 'string') {
      node.parentNode?.exchangeChild(node, new TextNode(escapeHtml(item.text), node.parentNode));
    }
  }
  for (const item of effective.links || []) {
    const node = at(root, item.path) as HTMLElement;
    const href = referencePath(item.page) ?? item.href;
    if (node?.tagName === 'A' && typeof href === 'string' && (href === '' || safeHref(href))) node.setAttribute('href', href);
  }
  for (const item of effective.attributes || []) {
    const node = at(root, item.path) as HTMLElement;
    if (node?.setAttribute && ['aria-label', 'title', 'placeholder'].includes(item.attribute) && typeof item.text === 'string') node.setAttribute(item.attribute, item.text);
  }
  for (const item of effective.images || []) {
    const node = at(root, item.path) as HTMLElement;
    if (node?.tagName === 'IMG' && item.image && (item.image.asset?._ref?.startsWith('image-') || item.image.alt !== undefined && item.image.alt !== null || item.image.decorative)) {
      // Public image metadata only. No token or private dataset metadata enters HTML.
      node.setAttribute('data-cms-image', JSON.stringify(item.image));
      if (item.image.caption != null && !hasRichText(item.image.captionRich)) {
        let figure = node.parentNode;
        while (figure && figure.tagName !== 'FIGURE') figure = figure.parentNode;
        if (figure) {
          const caption = figure.querySelector('figcaption');
          if (caption) caption.set_content(escapeHtml(item.image.caption));
          else if (item.image.caption !== '') figure.appendChild(parse('<figcaption>' + escapeHtml(item.image.caption) + '</figcaption>').firstChild);
        } else if (!node.parentNode?.classNames?.split(/\s+/).some(name => ['brand', 'footer-brand'].includes(name))) node.setAttribute('data-cms-caption', item.image.caption);
      }
      for (let parent = node.parentNode; parent; parent = parent.parentNode) if (parent.classNames?.includes('gallery-item')) {
        const url = imageUrl(item.image); if (url) parent.setAttribute('data-src', url);
        break;
      }
    }
  }
  if (Array.isArray(effective.items)) applyRepeatingItems(root, effective.items, baseline?.items);
  for (const image of clearedImages) image?.remove?.();
}
function applyRepeatingItems(root: HTMLElement, items: NonNullable<ContentSlots['items']>, baseline = items) {
  const source = new Map(baseline.map(item => [item.path, at(root, item.path) as HTMLElement]));
  if (items.length === baseline.length && items.every((item, index) => item.path === baseline[index].path)) {
    for (const item of items) { const node = source.get(item.path); if (node?.tagName) applySlots(node, item, baseline.find(value => value.path === item.path)); }
    return;
  }
  const groups = new Map<HTMLElement, {originals: HTMLElement[]; incoming: HTMLElement[]}>();
  for (const item of baseline) {
    const node = source.get(item.path), parent = node?.parentNode;
    if (!node?.tagName || !parent) continue;
    if (!groups.has(parent)) groups.set(parent, {originals: [], incoming: []});
    groups.get(parent)!.originals.push(node);
  }
  const used = new Map<string, number>();
  for (const item of items) {
    const original = source.get(item.path);
    if (!original?.parentNode || !groups.has(original.parentNode)) continue;
    const clone = parse(original.toString()).firstChild as HTMLElement;
    applySlots(clone, item, baseline.find(value => value.path === item.path));
    const occurrences = used.get(item.path) || 0; used.set(item.path, occurrences + 1);
    if (occurrences) {
      const suffix = '-' + (item._key || String(occurrences)).replace(/[^\w-]/g, '');
      const ids = new Map<string, string>();
      for (const element of [clone, ...clone.querySelectorAll('[id]')]) if (element.id) { ids.set(element.id, element.id + suffix); element.id += suffix; }
      for (const element of [clone, ...clone.querySelectorAll('*')]) for (const attr of ['aria-controls', 'aria-labelledby', 'aria-describedby']) {
        const value = element.getAttribute(attr); if (value) element.setAttribute(attr, value.split(' ').map(id => ids.get(id) || id).join(' '));
      }
      for (const anchor of clone.querySelectorAll('a[href^="#"]')) { const id = anchor.getAttribute('href')!.slice(1); if (ids.has(id)) anchor.setAttribute('href', '#' + ids.get(id)); }
    }
    groups.get(original.parentNode)!.incoming.push(clone);
  }
  for (const [parent, {originals, incoming}] of groups) {
    const positions = new Set<Node>(originals);
    const last = originals.at(-1);
    let index = 0;
    const children: Node[] = [];
    for (const node of parent.childNodes) {
      if (!positions.has(node)) children.push(node);
      else {
        if (incoming[index]) children.push(incoming[index++]);
        if (node === last) while (incoming[index]) children.push(incoming[index++]);
      }
    }
    parent.set_content(children);
  }
}
export function preserveFormHooks(root: HTMLElement) {
  for (const option of root.querySelectorAll('select option')) if (!option.hasAttribute('value')) option.setAttribute('value', option.textContent);
  for (const anchor of root.querySelectorAll('a')) if (anchor.hasAttribute('data-quote-action') || /get a quote/i.test(anchor.textContent) && /contact-for-window-tinting|#start-enquiry/.test(anchor.getAttribute('href') || '')) {
    anchor.setAttribute('data-quote-action', '');
    anchor.setAttribute('aria-haspopup', 'dialog');
  }
}
export function applyGlobals(root: HTMLElement, globals: Record<string, CmsDocument>, pageType?: string) {
  for (const global of Object.values(globals)) {
    if (global._id === 'global.locationShared' && pageType !== 'location') continue;
    const regions = global.regions?.length === 0 ? (defaultDocuments[global._id]?.regions ?? []).map(region => ({...region, copy: [], links: [], images: [], items: []})) : global.regions ?? [];
    for (const region of regions) {
      // Selectors are fixed in the approved local templates, never executable CMS input.
      const allowed = defaultDocuments[global._id]?.regions?.find(item => item.selector === region.selector);
      if (allowed) for (const target of root.querySelectorAll(allowed.selector)) applySlots(target, region, allowed);
    }
  }
  // Form labels and repeated CTA wording have one global owner across placements.
  const ui = globals['global.enquiryUi'];
  const originalUi = defaultDocuments['global.enquiryUi'];
  const replacements = new Map<string, string>();
  const attributes = new Map<string, string>();
  const collect = (original: ContentSlots | undefined, region: ContentSlots) => {
    for (const item of region.copy || []) {
      const before = original?.copy?.find(value => value.path === item.path)?.text;
      if (before && typeof item.text === 'string' && before !== item.text) replacements.set(before, item.text);
    }
    for (const item of region.attributes || []) {
      const before = original?.attributes?.find(value => value.path === item.path)?.text;
      if (before && typeof item.text === 'string') attributes.set(item.attribute + ':' + before, item.text);
    }
    for (const item of region.items || []) collect(original?.items?.find(value => value.path === item.path), item);
  };
  for (const region of ui?.regions || []) {
    const original = originalUi.regions?.find(item => item.selector === region.selector);
    collect(original, region);
  }
  const walk = (node: Node) => {
    if (node.nodeType === 3 && replacements.has(node.textContent)) {
      node.parentNode?.exchangeChild(node, new TextNode(escapeHtml(replacements.get(node.textContent)!), node.parentNode));
    } else if (!['SVG', 'SCRIPT', 'STYLE'].includes((node as HTMLElement).tagName)) {
      const element = node as HTMLElement;
      for (const attr of ['aria-label', 'title', 'placeholder']) {
        const value = element.getAttribute?.(attr);
        const replacement = value && attributes.get(attr + ':' + value);
        if (replacement !== undefined) element.setAttribute(attr, replacement);
      }
      for (const child of [...node.childNodes || []]) walk(child);
    }
  };
  walk(root);
  if (typeof ui?.submitLabel === 'string' && ui.submitLabel.trim()) for (const button of root.querySelectorAll('.form-submit')) button.set_content(escapeHtml(ui.submitLabel));
  for (const item of root.querySelectorAll('.gallery-item')) {
    const title = item.querySelector('strong')?.textContent;
    if (title) item.setAttribute('data-title', title);
  }
  const proof = globals['global.customerProof'];
  if (proof?.testimonials != null) for (const reel of root.querySelectorAll('#customer-feedback .review-reel')) {
    const template = reel.querySelector('blockquote');
    if (!template) continue;
    const cards = proof.testimonials.map((review, index) => {
      const card = parse(template.toString()).firstChild as HTMLElement;
      if (hasRichText(review.excerptRich)) card.querySelector('p')?.setAttribute('data-cms-rich', JSON.stringify(review.excerptRich));
      else if (review.excerpt != null) card.querySelector('p')?.set_content('“' + escapeHtml(review.excerpt) + '”');
      const cite = card.querySelector('cite');
      const name = cite?.childNodes.find(node => node.nodeType === 3);
      if (cite && name && review.author != null) cite.exchangeChild(name, new TextNode(escapeHtml(review.author) + ' ', cite));
      card.querySelector('.review-order')?.set_content(String(index + 1).padStart(2, '0'));
      return card;
    });
    reel.set_content(cards);
  }
  if (proof?.customerLogos != null) for (const reel of root.querySelectorAll('#customer-logos .logo-reel')) {
    const templates = reel.querySelectorAll('figure');
    if (!templates.length) continue;
    const cards = proof.customerLogos.flatMap((logo, index) => {
      const local = templates[index]?.querySelector('img')?.getAttribute('src');
      const source = logo.fallbackSrc ?? imageUrl(logo.image) ?? local;
      if (!source) return [];
      const card = parse((templates[index] ?? templates[0]).toString()).firstChild as HTMLElement;
      const image = card.querySelector('img');
      if (!image) return [];
      const dimensions = logo.image?.asset?._ref?.match(/-(\d+)x(\d+)-/);
      image.setAttribute('src', source);
      image.setAttribute('alt', logo.image?.decorative ? '' : logo.image?.alt ?? logo.name ?? '');
      if (logo.width ?? dimensions?.[1]) image.setAttribute('width', String(logo.width ?? dimensions![1]));
      if (logo.height ?? dimensions?.[2]) image.setAttribute('height', String(logo.height ?? dimensions![2]));
      if (logo.image) image.setAttribute('data-cms-image', JSON.stringify(logo.image));
      if (logo.image?.caption) card.appendChild(parse('<figcaption>' + escapeHtml(logo.image.caption) + '</figcaption>').firstChild);
      return [card];
    });
    reel.set_content(cards);
  }
  const contacts = globals['global.contactDetails'];
  const original = defaultDocuments['global.contactDetails'];
  if (hasRichText(contacts?.hoursRich)) for (const paragraph of root.querySelectorAll('details.hours p, .footer-hours > p:not(.eyebrow)')) paragraph.setAttribute('data-cms-rich', JSON.stringify(contacts.hoursRich));
  else if (contacts?.hours !== undefined && contacts.hours !== null && contacts.hours !== original.hours) for (const paragraph of root.querySelectorAll('details.hours p, .footer-hours > p:not(.eyebrow)')) paragraph.set_content(contacts.hours.split('\n').map(escapeHtml).join('<br>'));
  const logo = globals['global.siteSettings']?.logo;
  if (logo && (logo.asset?._ref || logo.alt !== undefined && logo.alt !== null || logo.decorative)) for (const image of root.querySelectorAll('.brand img, .footer-brand img')) image.setAttribute('data-cms-image', JSON.stringify(logo));
  for (const anchor of root.querySelectorAll('a[href^="tel:"]')) {
    if (contacts?.phone !== undefined && contacts.phone !== null) {
      anchor.setAttribute('href', 'tel:' + contacts.phone.replace(/[^+\d]/g, ''));
      if (contacts.phone !== original.phone) anchor.set_content(anchor.innerHTML.replaceAll(original.phone!, escapeHtml(contacts.phone)));
    }
  }
  for (const anchor of root.querySelectorAll('a[href^="mailto:"]')) {
    if (contacts?.email !== undefined && contacts.email !== null && (contacts.email === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contacts.email))) {
      anchor.setAttribute('href', 'mailto:' + contacts.email);
      if (contacts.email !== original.email) anchor.set_content(anchor.innerHTML.replaceAll(original.email!, escapeHtml(contacts.email)));
    }
  }
  for (const platform of ['facebook', 'instagram'] as const) {
    const url = globals['global.socialLinks']?.[platform];
    if (url && /^https:\/\//.test(url)) for (const target of root.querySelectorAll('.social-' + platform)) {
      const link = parse(`<a class="${target.getAttribute('class')?.replace('social-pending', '')}" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${target.innerHTML}</a>`).firstChild;
      target.parentNode?.exchangeChild(target, link);
    }
  }
}
