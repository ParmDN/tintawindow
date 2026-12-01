import {cmsMetadata} from '@/lib/sanity/metadata';
export const generateMetadata = () => cmsMetadata("/commercial-window-tinting-services");
import { PageMain } from '@/components/layout/PageMain';

export default function Page() {
  return <PageMain path='/commercial-window-tinting-services' />;
}
