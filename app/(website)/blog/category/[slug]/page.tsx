import {richTextOrPlain} from '@/lib/sanity/richContent';
import {notFound} from 'next/navigation';
import {getBlogTerm} from '@/lib/sanity/blog';
import {contentMetadata} from '@/lib/sanity/metadataFields';
import BlogListing from '@/components/blog/BlogListing';

export async function generateMetadata({params}: {params: Promise<{slug: string}>}) {
  const term = await getBlogTerm('category', (await params).slug);
  if (!term) return {robots: {index: false, follow: false}};
  return contentMetadata({path: '/blog/category/' + term.slug, seo: term.seo, title: term.title, description: richTextOrPlain(term.descriptionRich, term.description ?? '')});
}
export default async function Page({params, searchParams}: {params: Promise<{slug: string}>; searchParams: Promise<{page?: string}>}) {
  const term = await getBlogTerm('category', (await params).slug);
  if (!term) notFound();
  return <BlogListing taxonomy={{kind: 'category', term}} searchParams={searchParams} />;
}
