import {cmsMetadata} from '@/lib/sanity/metadata';
export const generateMetadata = () => cmsMetadata("/contact-for-window-tinting");
import { PageMain } from '@/components/layout/PageMain';

export default function Page() {
  return <PageMain path='/contact-for-window-tinting' />;
}
