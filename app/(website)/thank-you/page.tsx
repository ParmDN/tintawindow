import {cmsMetadata} from '@/lib/sanity/metadata';
export const generateMetadata = () => cmsMetadata("/thank-you");
import { PageMain } from '@/components/layout/PageMain';

export default function Page() {
  return <PageMain path='/thank-you' />;
}
