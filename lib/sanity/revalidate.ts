import 'server-only';
import {NextRequest, NextResponse} from 'next/server';
import {revalidateTag, revalidatePath} from 'next/cache';
import {isValidSignature, SIGNATURE_HEADER_NAME} from '@sanity/webhook';
import {editorialTypes, contentTags} from './tags';
import {pageRegistry} from '../../sanity/pageRegistry';

interface ChangeDocument {_id?: string; _type?: string; slug?: string | {current?: string}; path?: string; audience?: string}
interface Change extends ChangeDocument {before?: ChangeDocument | null; after?: ChangeDocument | null; oldSlug?: string; newSlug?: string}
const object = (value: unknown): value is Record<string, unknown> => Boolean(value && typeof value === 'object' && !Array.isArray(value));
function document(value: unknown): ChangeDocument | undefined {
  if (!object(value)) return undefined;
  return {_id: typeof value._id === 'string' ? value._id : undefined, _type: typeof value._type === 'string' ? value._type : undefined,
    slug: typeof value.slug === 'string' ? value.slug : object(value.slug) && typeof value.slug.current === 'string' ? value.slug.current : undefined,
    path: typeof value.path === 'string' ? value.path : undefined, audience: typeof value.audience === 'string' ? value.audience : undefined};
}
const validPath = (value: unknown): value is string => typeof value === 'string' && /^\/(?!\/)[a-zA-Z0-9_\-/ .]*$/.test(value) && !value.includes('..');
export async function revalidateSanity(request: NextRequest) {
  // The old name is a compatibility alias, not a second invalidation mechanism.
  const secrets = [...new Set([process.env.SANITY_REVALIDATE_SECRET, process.env.SANITY_WEBHOOK_SECRET].filter((value): value is string => Boolean(value)))];
  if (!secrets.length) return NextResponse.json({error: 'Webhook not configured'}, {status: 503});
  if (Number(request.headers.get('content-length') || 0) > 16384) return new NextResponse(null, {status: 413});
  const body = await request.text();
  if (body.length > 16384) return new NextResponse(null, {status: 413});
  let valid = false;
  try { valid = (await Promise.all(secrets.map(secret => isValidSignature(body, request.headers.get(SIGNATURE_HEADER_NAME) || '', secret)))).some(Boolean); } catch { /* Invalid signature, never log request bodies or secrets. */ }
  if (!valid) return NextResponse.json({error: 'Invalid signature'}, {status: 401});
  let change: Change;
  try { const parsed: unknown = JSON.parse(body); if (!object(parsed)) throw new Error(); change = parsed as Change; }
  catch { return NextResponse.json({error: 'Invalid payload'}, {status: 400}); }
  const versions = [document(change.before), document(change.after), document(change)].filter((value): value is ChangeDocument => Boolean(value));
  const supported = versions.filter(value => editorialTypes.includes(value._type as typeof editorialTypes[number]) && !value._id?.startsWith('drafts.'));
  // Webhooks may have no filter; private records never reach the public cache.
  if (!supported.length) return NextResponse.json({revalidated: false, ignored: true, tags: []});
  const tags = new Set<string>(['sanity']);
  const paths = new Set<string>(['/sitemap.xml']);
  let global = false, blog = false;
  for (const doc of supported) {
    const slug = typeof doc.slug === 'string' ? doc.slug : doc.slug?.current;
    const slugs = [...new Set([slug, change.oldSlug, change.newSlug].filter((value): value is string => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)))];
    for (const tag of contentTags([doc._type!], doc._id ? [doc._id] : [])) tags.add(tag);
    for (const item of slugs) for (const tag of contentTags([doc._type!], [], item)) tags.add(tag);
    for (const page of pageRegistry) if (page.id === doc._id || page.sections.some(section => section.id === doc._id)) paths.add(page.path);
    if (validPath(doc.path)) paths.add(doc.path);
    if (doc._type === 'globalContent' || doc._type === 'analyticsSettings') global = true;
    if (doc._type?.startsWith('blog')) {
      blog = true; paths.add('/blog');
      for (const item of slugs) paths.add(doc._type === 'blogPost' ? '/blog/' + item : doc._type === 'blogCategory' ? '/blog/category/' + item : doc._type === 'blogTag' ? '/blog/tag/' + item : '/blog');
    }
    if (doc._type === 'service') {
      paths.add('/residential-window-tinting-services'); paths.add('/commercial-window-tinting-services');
      for (const item of slugs) for (const audience of ['residential', 'commercial']) paths.add('/' + audience + '-window-tinting/' + item);
    }
    if (doc._type === 'location') {paths.add('/locations'); for (const item of slugs) paths.add('/locations/' + item);}
  }
  for (const tag of tags) revalidateTag(tag);
  for (const path of paths) revalidatePath(path);
  if (global) revalidatePath('/', 'layout');
  if (blog) {
    revalidatePath('/blog/[slug]', 'page');
    revalidatePath('/blog/category/[slug]', 'page');
    revalidatePath('/blog/tag/[slug]', 'page');
  }
  return NextResponse.json({revalidated: true, tags: [...tags], paths: [...paths]});
}
