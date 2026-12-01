import {cmsMetadata} from '@/lib/sanity/metadata';
export const generateMetadata = () => cmsMetadata("/locations");
import { PageMain } from '@/components/layout/PageMain';

export default function Page() {
  return <PageMain path='/locations' />;
}
