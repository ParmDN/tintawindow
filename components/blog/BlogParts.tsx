import type {BlogPost, BlogSection} from '../../lib/sanity/blog';
import {SanityImage} from '../cms/SanityImage';
import {PortableText} from '../cms/PortableText';
import {referencePath} from '../../lib/sanity/routes';
import {SITE_TIMEZONE} from '../../lib/site';
import {RichText} from '../cms/RichText';

export function BlogCard({post}: {post: BlogPost}) {
  return <article className="project-card"><a href={'/blog/' + post.slug}>
    <SanityImage image={post.featuredImage} alt={post.title} />
    {post.category && <p className="eyebrow">{post.category.title}</p>}<h2>{post.title}</h2>
    <RichText rich={post.excerptRich} text={post.excerpt} allowLinks={false} /><time dateTime={post.publishedAt}>{new Intl.DateTimeFormat('en-NZ', {timeZone: SITE_TIMEZONE, dateStyle: 'medium'}).format(new Date(post.publishedAt))}</time>
  </a></article>;
}
export function BlogCta({section}: {section?: BlogSection}) {
  if (!section || section.enabled === false || !section.heading?.trim()) return null;
  return <section className="section revision-next"><div>{section.eyebrow && <p className="eyebrow">{section.eyebrow}</p>}<h2>{section.heading}</h2><SanityImage image={section.image} /></div><div><RichText rich={section.introRich} text={section.intro} />{section.body && <PortableText value={section.body} />}<div className="enquiry-actions">{section.actions?.map(action => ({...action, href: referencePath(action.page) ?? action.href})).filter(action => /^(\/(?!\/)|https?:\/\/|tel:|mailto:)/.test(action.href || '')).map((action, i) => <a key={i} className="button primary" href={action.href} data-quote-action={/contact-for-window-tinting|^#start-enquiry$/.test(action.href) ? '' : undefined} aria-haspopup={/contact-for-window-tinting|^#start-enquiry$/.test(action.href) ? 'dialog' : undefined}>{action.label}</a>)}</div></div></section>;
}
export function BlogSidebar({section, recent}: {section?: BlogSection; recent: BlogPost[]}) {
  if (!section || section.enabled === false) return null;
  return <aside aria-label={section.heading || 'Blog sidebar'}><h2>{section.heading ?? 'Explore more'}</h2><RichText rich={section.introRich} text={section.intro} />
    {section.categories?.map(category => <p key={category._id}><a href={'/blog?category=' + encodeURIComponent(category.slug)}>{category.title}</a></p>)}
    {(section.posts ?? recent).map(post => <p key={post._id}><a href={'/blog/' + post.slug}>{post.title}</a></p>)}
    {section.body && <PortableText value={section.body} />}
  </aside>;
}
