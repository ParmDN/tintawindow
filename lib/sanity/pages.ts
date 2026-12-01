import 'server-only';
import {cache} from 'react';
import {parse} from 'node-html-parser';
import {getPage} from '../pages';
import {pageRegistry} from '../../sanity/pageRegistry';
import {getGlobals, readDocuments, defaultDocuments} from './fetch';
import {getCollectionPage, getCollectionPages, collectionPath} from './collections';
import {applySlots, applyGlobals, preserveFormHooks} from './template';
import {escapeHtml} from '../html';
import {sectionFieldName} from '../../sanity/contentMap';
import {withFallback} from './values';
import {hydrateSlotReferences} from './references';
import {hasRichText} from './richContent';

export const getCmsPage = cache(async (path: string) => {
  const existing = pageRegistry.find(page => page.path === path);
  // Reserved legacy URLs keep their original IDs, ordering and content owners.
  const collection = existing ? null : await getCollectionPage(path);
  const registered = existing ?? pageRegistry.find(page => page.id === collection?.layout?._ref);
  if (!registered) return undefined;
  if (collection && (collection._type === 'location' ? registered.type !== 'location' : registered.type !== collection.audience)) return undefined;
  const fallback = getPage(registered.path);
  if (!fallback) return undefined;
  const [documents, globals] = await Promise.all([
    readDocuments([registered.id, ...registered.sections.map(section => section.id)]), getGlobals(),
  ]);
  const root = parse(fallback.mainHtml);
  preserveFormHooks(root);
  const sections = root.querySelectorAll('section').filter(section => {
    for (let parent = section.parentNode; parent && parent !== root; parent = parent.parentNode) if (parent.tagName === 'SECTION') return false;
    return true;
  });
  const selectedSlots = registered.sections.map((section, index) => {
    if (collection) return collection.sections?.[index];
    const content = documents[registered.id]?.content;
    const key = sectionFieldName(section.id);
    const native = Array.isArray(content) ? content.find(item => item._key === key) : content?.[key];
    return native == null ? documents[section.id] : withFallback(documents[section.id] ?? defaultDocuments[section.id], native);
  });
  const hydratedSlots = await hydrateSlotReferences(selectedSlots);
  registered.sections.forEach((section, index) => {
    const slots = hydratedSlots[index];
    if (sections[index]) applySlots(sections[index], collection?.sections?.length === 0 ? {copy: [], images: [], links: [], items: []} : slots, defaultDocuments[section.id]);
  });
  const cms = collection ?? documents[registered.id];
  const outline = root.querySelector('.service-outline');
  if (outline && cms?.outlineLabels) {
    const labels = cms.outlineLabels;
    for (const [selector, value] of [['span', labels.introduction], ['a[href="#possibilities"]', labels.overview], ['a[href="#content-3"]', labels.options], ['a[href="#suitable-spaces"]', labels.spaces], ['a[href="#tint-guide-title"]', labels.guide], ['a[href="#project-examples"]', labels.projects], ['a[href="#content-7"]', labels.questions]]) {
      if (value !== undefined && value !== null) outline.querySelector(selector)?.set_content(escapeHtml(value));
    }
  }
  applyGlobals(root, globals, collection?.sections?.length === 0 ? undefined : registered.type);
  // Append published new collection items using the existing card markup, never a new layout.
  const listKind = path === '/locations' ? 'location' : path === '/residential-window-tinting-services' ? 'residential' : path === '/commercial-window-tinting-services' ? 'commercial' : undefined;
  if (listKind) {
    const container = root.querySelector(listKind === 'location' ? '.location-index' : '#content-3 .revision-choices');
    const template = container?.firstElementChild;
    if (container && template) for (const doc of await getCollectionPages()) {
      const destination = collectionPath(doc);
      if (!destination || pageRegistry.some(page => page.path === destination) || (listKind === 'location' ? doc._type !== 'location' : doc._type !== 'service' || doc.audience !== listKind)) continue;
      const card = parse(template.toString()).firstChild as import('node-html-parser').HTMLElement;
      const heading = card.querySelector('h2, h3');
      const link = card.tagName === 'A' ? card : card.querySelector('a');
      link?.setAttribute('href', destination);
      if (doc.title != null) (heading?.querySelector('a') ?? heading)?.set_content(escapeHtml(doc.title));
      if (hasRichText(doc.summaryRich)) card.querySelector('p')?.setAttribute('data-cms-rich', JSON.stringify(doc.summaryRich));
      else if (doc.summary != null) card.querySelector('p')?.set_content(escapeHtml(doc.summary));
      if (doc.region != null) card.querySelector('small')?.set_content(escapeHtml(doc.region));
      if (doc.cardImage) card.querySelector('img')?.setAttribute('data-cms-image', JSON.stringify(doc.cardImage));
      container.appendChild(card);
    }
  }
  const definition = collection ? {...fallback.definition, path, title: collection.title ?? fallback.definition.title, label: collection.title ?? fallback.definition.label} : fallback.definition;
  return {...fallback, path, definition, mainHtml: root.toString(), cms, globals};
});
