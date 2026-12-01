import type {Metadata} from 'next';
import {getBlogSections} from '@/lib/sanity/blog';
import {contentMetadata} from '@/lib/sanity/metadataFields';
import BlogListing from '@/components/blog/BlogListing';

export async function generateMetadata(): Promise<Metadata> {
  const sections = await getBlogSections();
  return contentMetadata({path: '/blog', seo: sections['blogPage.seo']?.seo, title: 'Window Film Advice | Tint A Window', description: 'Window film advice, practical guidance and updates from Tint A Window.'});
}
export default function BlogPage({searchParams}: {searchParams: Promise<{category?: string; tag?: string; page?: string}>}) {
  return <BlogListing searchParams={searchParams} />;
}
