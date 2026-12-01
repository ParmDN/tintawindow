import {cmsMetadata} from '@/lib/sanity/metadata';
import {getCmsPage} from '@/lib/sanity/pages';
import {notFound} from 'next/navigation';
import {routes} from '@/content/routes';
import {PageMain} from '@/components/layout/PageMain';

export const dynamicParams = true;
export function generateStaticParams() {
  return routes.filter(page => page.path.startsWith('/residential-window-tinting/')).map(page => ({slug: page.path.split('/').at(-1)!}));
}
export async function generateMetadata({params}: {params: Promise<{slug: string}>}) {
  return cmsMetadata('/residential-window-tinting/' + (await params).slug);
}
export default async function Page({params}: {params: Promise<{slug: string}>}) {
  const path = '/residential-window-tinting/' + (await params).slug;
  if (!await getCmsPage(path)) notFound();
  return <PageMain path={path} />;
}
