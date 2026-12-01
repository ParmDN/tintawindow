import {readFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createClient} from '@sanity/client';
import nextEnv from '@next/env';
export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
// Migration commands use the same ignored local configuration as Next.js.
nextEnv.loadEnvConfig(root, process.env.NODE_ENV !== 'production', {info() {}, error() {}});
export async function sources() {
  return {manifest: JSON.parse(await readFile(resolve(root, 'migration/sanity/source-manifest.json'), 'utf8')), defaults: JSON.parse(await readFile(resolve(root, 'sanity/defaults.json'), 'utf8'))};
}
export async function seedDocuments() {
  return (await readFile(resolve(root, 'migration/sanity/seed-documents.ndjson'), 'utf8')).trim().split(/\r?\n/).filter(Boolean).map(line => normalizePageContent(JSON.parse(line)));
}
/** Shared section shapes avoid one unique attribute tree per page section. */
export function normalizePageContent(doc) {
  if (doc._type !== 'pageSettings' || !doc.content || Array.isArray(doc.content)) return doc;
  const entries = Object.entries(doc.content).filter(([key]) => key !== '_type');
  if (entries.some(([key, value]) => !value || typeof value !== 'object' || Array.isArray(value) || value._key && value._key !== key)) throw new Error('Unexpected page section value');
  return {...doc, content: entries.map(([key, value]) => ({...value, _key: key}))};
}
export function normalizeImageRow(row) {
  if (row.mode !== 'embedded' || row.documentType !== 'pageSettings') return row;
  const convert = tokens => tokens?.[0] === 'content' && typeof tokens[1] === 'string' ? ['content', {key: tokens[1]}, ...tokens.slice(2)] : tokens;
  return {...row, slotTokens: convert(row.slotTokens), imageTokens: convert(row.imageTokens)};
}
export function migrationClient() {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || process.env.SANITY_STUDIO_PROJECT_ID;
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || process.env.SANITY_STUDIO_DATASET;
  const privateDataset = process.env.SANITY_STUDIO_SUBMISSIONS_DATASET || process.env.SANITY_SUBMISSIONS_DATASET;
  const token = process.env.SANITY_IMPORT_TOKEN?.trim() || process.env.SANITY_API_TOKEN?.trim();
  if (!projectId || !dataset || !token || dataset === privateDataset) throw new Error('Explicit editorial migration configuration required');
  return createClient({projectId, dataset, token, apiVersion: '2024-01-01', perspective: 'published', useCdn: false, maxRetries: 0});
}
export function mergeMissing(fallback, value) {
  if (value == null) return fallback;
  if (Array.isArray(value) || typeof value !== 'object' || !fallback || typeof fallback !== 'object' || Array.isArray(fallback)) return value;
  const result = {...fallback};
  for (const [key, child] of Object.entries(value)) result[key] = mergeMissing(result[key], child);
  return result;
}
export function scaffold(source) {
  if (Array.isArray(source)) return source.map(scaffold);
  if (!source || typeof source !== 'object') return source;
  const value = Object.fromEntries(Object.entries(source).map(([key, child]) => [key, scaffold(child)]));
  if (value._type === 'contentImage' && value.image == null) value.image = {_type: 'accessibleImage', alt: value.fallbackAlt ?? '', decorative: value.fallbackAlt === ''};
  return value;
}
export const fieldPath = tokens => tokens.map((token, index) => typeof token === 'string' ? (index ? '.' : '') + token : '[_key==' + JSON.stringify(token.key) + ']').join('');
export const at = (doc, tokens) => tokens.reduce((node, token) => typeof token === 'string' ? node?.[token] : Array.isArray(node) ? node.find(item => item?._key === token.key) : undefined, doc);
export async function publishedDocuments(client, ids) {
  return new Map((await client.fetch('*[_id in $ids && _type in ["pageSettings", "pageSection", "blogPageSection", "globalContent"]]', {ids: [...new Set(ids)]})).map(doc => [doc._id, doc]));
}
