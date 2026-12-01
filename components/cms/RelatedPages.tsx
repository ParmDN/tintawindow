import type {PublicPageReference} from '../../lib/sanity/types';
import {referencePath} from '../../lib/sanity/routes';

export function RelatedPages({links}: {links?: PublicPageReference[]}) {
  const pages = links?.filter(Boolean).map(page => ({...page, href: referencePath(page)})).filter(page => page.title && page.href?.startsWith('/')) ?? [];
  if (!pages.length) return null;
  return <section className="section"><h2>Related pages</h2><ul>{pages.map(page => <li key={page._id}><a href={page.href}>{page.title}</a></li>)}</ul></section>;
}
