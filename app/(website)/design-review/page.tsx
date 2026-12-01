import {cmsMetadata} from '@/lib/sanity/metadata';
export const generateMetadata = () => cmsMetadata("/design-review");
import { PageMain } from '@/components/layout/PageMain';

export default function Page() {
  return <PageMain path='/design-review' />;
}
