import {getBlogSections, getBlogList, getBlogCategories, getRecentPosts, type BlogTerm} from '../../lib/sanity/blog';
import {BlogCard, BlogCta, BlogSidebar} from './BlogParts';
import {SanityImage} from '../cms/SanityImage';
import {RichText} from '../cms/RichText';
import {PageScripts} from '../layout/PageScripts';

export default async function BlogListing({searchParams, taxonomy}: {searchParams: Promise<{category?: string; tag?: string; page?: string}>; taxonomy?: {kind: 'category' | 'tag'; term: BlogTerm}}) {
  const query = await searchParams;
  const page = Math.min(10000, Math.max(1, Number.parseInt(query.page ?? '1', 10) || 1));
  const category = taxonomy?.kind === 'category' ? taxonomy.term.slug : (query.category ?? '').slice(0, 96);
  const tag = taxonomy?.kind === 'tag' ? taxonomy.term.slug : (query.tag ?? '').slice(0, 96);
  const [sections, categories] = await Promise.all([getBlogSections(), getBlogCategories()]);
  const banner = sections['blogPage.banner'], filters = sections['blogPage.categoryFilters'], featured = sections['blogPage.featuredArticles'];
  const labels = sections['blogPage.seo']?.labels;
  const recent = await getRecentPosts(sections['blogPage.sidebar']?.limit ?? 3);
  const pinned = featured?.enabled === false ? [] : featured?.selectionMode === 'manual' ? (featured.posts ?? []).slice(0, featured.limit ?? 3) : await getRecentPosts(featured?.limit ?? 3);
  const posts = await getBlogList(category, page, tag, !category && !tag ? pinned.map(post => post._id) : []);
  const cards = posts.slice(0, 12);
  const base = taxonomy ? '/blog/' + taxonomy.kind + '/' + encodeURIComponent(taxonomy.term.slug) : '/blog';
  const suffix = taxonomy ? '' : (category ? '&category=' + encodeURIComponent(category) : '') + (tag ? '&tag=' + encodeURIComponent(tag) : '');
  return <main id="main">
    <section className="fresh-hero fresh-internal"><div className="fresh-hero-copy"><nav className="editorial-breadcrumbs" aria-label="Breadcrumb"><a href="/">{labels?.home ?? 'Home'}</a><span>/</span><span>{labels?.blog ?? 'Blog'}</span></nav><p className="eyebrow">{banner?.eyebrow ?? 'Tint A Window'}</p><h1>{taxonomy?.term.title ?? banner?.heading ?? 'Window film advice.'}</h1><RichText rich={taxonomy ? taxonomy.term.descriptionRich : banner?.introRich} text={taxonomy?.term.description ?? banner?.intro ?? 'Practical guidance for your glass, your space and your priorities.'} /></div>{banner?.image && <div className="fresh-hero-media"><SanityImage image={banner.image} className="fresh-cover wide-cover" priority /></div>}</section>
    {filters?.enabled !== false && <nav className="section gallery-filters" aria-label={filters?.heading || 'Article categories'}><a href="/blog" aria-current={!category ? 'page' : undefined}>{filters?.allLabel ?? 'All articles'}</a>{(filters?.categories ?? categories).map(item => <a key={item._id} href={'/blog?category=' + encodeURIComponent(item.slug)} aria-current={category === item.slug ? 'page' : undefined}>{item.title}</a>)}</nav>}
    {!category && !tag && page === 1 && pinned.length > 0 && <section className="section"><h2>{featured?.heading ?? 'Featured articles'}</h2><div className="project-pair">{pinned.map(post => <BlogCard key={post._id} post={post} />)}</div></section>}
    <section className="section"><div className="project-pair">{cards.map(post => <BlogCard key={post._id} post={post} />)}</div>{!cards.length && <p>{filters?.emptyState ?? 'Articles will appear here when published.'}</p>}<nav aria-label="Article pages">{page > 1 && <a href={base + '?page=' + (page - 1) + suffix}>{labels?.previous ?? 'Previous'}</a>}{posts.length > 12 && <a href={base + '?page=' + (page + 1) + suffix}>{labels?.next ?? 'Next'}</a>}</nav></section>
    <BlogCta section={sections['blogPage.internalCta']} />
    {sections['blogPage.sidebar']?.enabled && <section className="section"><BlogSidebar section={sections['blogPage.sidebar']} recent={recent} /></section>}
    <BlogCta section={sections['blogPage.footerCta']} />
    <PageScripts />
  </main>;
}
