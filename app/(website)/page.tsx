import {cmsMetadata} from '@/lib/sanity/metadata';
export const generateMetadata = () => cmsMetadata("/");
import { PageMain } from '@/components/layout/PageMain';

export default function Page() {
  return <PageMain path='/' />;
}
