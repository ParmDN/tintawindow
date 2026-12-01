import {cmsMetadata} from '@/lib/sanity/metadata';
export const generateMetadata = () => cmsMetadata("/residential-window-tinting-services");
import { PageMain } from '@/components/layout/PageMain';

export default function Page() {
  return <PageMain path='/residential-window-tinting-services' />;
}
