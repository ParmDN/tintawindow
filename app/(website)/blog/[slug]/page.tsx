import {RichText} from '@/components/cms/RichText';
import {RelatedPages} from '@/components/cms/RelatedPages';
import {richTextOrPlain} from '@/lib/sanity/richContent';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {getBlogPost, getBlogSections, getRecentPosts, getRelatedPosts} from '@/lib/sanity/blog';
import {BlogCard, BlogCta, BlogSidebar} from '@/components/blog/BlogParts';
import {PortableText} from '@/components/cms/PortableText';
import {SanityImage} from '@/components/cms/SanityImage';
import {imageUrl} from '@/lib/sanity/image';
import {origin} from '@/lib/metadata';
import {contentMetadata} from '@/lib/sanity/metadataFields';
import {SITE_TIMEZONE, canonicalUrl} from '@/lib/site';
import {PageScripts} from '@/components/layout/PageScripts';

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const post = await getBlogPost((await params).slug);
  if (!post) return {robots: {index: false, follow: false}};
  return contentMetadata({path: '/blog/' + post.slug, seo: post.seo, title: post.title, description: richTextOrPlain(post.excerptRich, post.excerpt), image: post.featuredImage, articleDate: post.publishedAt, defaultNoindex: false});
}
export default async function ArticlePage({params}: {params: Promise<{slug: string}>}) {
  const post = await getBlogPost((await params).slug);
  if (!post) notFound();
  const [sections, related, recent] = await Promise.all([getBlogSections(), getRelatedPosts(post), getRecentPosts()]);
  const labels = sections['blogPage.seo']?.labels;
  const jsonLd = {'@context': 'https://schema.org', '@type': 'Article', headline: post.title, description: richTextOrPlain(post.excerptRich, post.excerpt), datePublished: post.publishedAt, image: imageUrl(post.featuredImage), author: post.author ? {'@type': 'Person', name: post.author.name} : undefined, mainEntityOfPage: origin + '/blog/' + post.slug};
  return <main id="main">
    <script type="application/ld+json" dangerouslySetInnerHTML={{__html: JSON.stringify(jsonLd).replaceAll('<', '\\u003c')}} />
    <section className="section"><nav className="breadcrumbs" aria-label="Breadcrumb"><a href="/">{labels?.home ?? 'Home'}</a><span>/</span><a href="/blog">{labels?.blog ?? 'Blog'}</a><span>/</span><span>{post.title}</span></nav>{post.category && <p className="eyebrow"><a href={'/blog?category=' + encodeURIComponent(post.category.slug)}>{post.category.title}</a></p>}<h1>{post.title}</h1><RichText rich={post.excerptRich} text={post.excerpt} /><p><time dateTime={post.publishedAt}>{new Intl.DateTimeFormat('en-NZ', {timeZone: SITE_TIMEZONE, dateStyle: 'long'}).format(new Date(post.publishedAt))}</time>{post.author && <> · {post.author.name}</>}</p><SanityImage image={post.featuredImage} alt={post.title} priority /></section>
    <section className="section"><article className="prose"><PortableText value={post.body || []} /></article><BlogSidebar section={sections['blogPage.sidebar']} recent={recent} /></section>
    {post.tags?.length ? <section className="section" aria-label="Article tags">{post.tags.map(tag => <span key={tag.slug}><a href={'/blog/tag/' + encodeURIComponent(tag.slug)} style={{color: 'inherit', textDecoration: 'none'}}>{tag.title}</a> </span>)}</section> : null}
    {post.author && (post.author.bio?.length || post.author.portrait?.asset?._ref) ? <section className="section"><SanityImage image={post.author.portrait} alt={post.author.name} /><h2>{post.author.name}</h2><PortableText value={post.author.bio ?? []} /></section> : null}
    <BlogCta section={sections['blogPage.internalCta']} />
    {related.length > 0 && <section className="section"><h2>{labels?.related ?? 'Related articles'}</h2><div className="project-pair">{related.map(item => <BlogCard key={item._id} post={item} />)}</div></section>}
    <BlogCta section={sections['blogPage.footerCta']} />
    <RelatedPages links={post.relatedLinks} />
    <PageScripts />
  </main>;
}
