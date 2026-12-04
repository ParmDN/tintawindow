type SchemaNode = Record<string, unknown>;

const isObject = (value: unknown): value is SchemaNode => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const hasType = (value: unknown) => typeof value === 'string' && Boolean(value.trim()) || Array.isArray(value) && value.length > 0 && value.every(type => typeof type === 'string' && Boolean(type.trim()));

/** Accept a schema object, an array of objects, or an @graph document. */
export function parseSchemaMarkup(source?: string): SchemaNode | SchemaNode[] | undefined {
  if (!source?.trim()) return undefined;
  let value: unknown;
  try { value = JSON.parse(source); }
  catch { throw new Error('Enter valid JSON-LD without <script> tags.'); }
  const nodes = Array.isArray(value) ? value : [value];
  if (!nodes.length || nodes.some(node => !isObject(node) || !hasType(node['@type']) && !(Array.isArray(node['@graph']) && node['@graph'].length > 0 && node['@graph'].every(isObject)))) {
    throw new Error('Use a JSON object or array of objects with @type, or an object containing a non-empty @graph.');
  }
  const schemas = nodes.map(node => ({'@context': 'https://schema.org', ...node as SchemaNode}));
  return Array.isArray(value) ? schemas : schemas[0];
}

export function validateSchemaMarkup(source?: string): true | string {
  try { parseSchemaMarkup(source); return true; }
  catch (error) { return error instanceof Error ? error.message : 'Enter valid JSON-LD.'; }
}

/** Invalid legacy/API values must not crash a public page. Escape script delimiters. */
export function serializeSchemaMarkup(source?: string): string | undefined {
  try {
    const schema = parseSchemaMarkup(source);
    return schema ? JSON.stringify(schema).replaceAll('<', '\\u003c') : undefined;
  } catch { return undefined; }
}

export function siteVerification(code?: string): {google: string} | undefined {
  const value = code?.trim();
  return value && !/[\s<>"']/.test(value) ? {google: value} : undefined;
}

export function validateGoogleSiteVerification(code?: string): true | string {
  return !code?.trim() || siteVerification(code) ? true : 'Paste only the verification code from the content attribute, without the meta tag.';
}
