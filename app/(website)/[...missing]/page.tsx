import {notFound} from 'next/navigation';

// Keep unknown public URLs inside the branded website's not-found layout.
export default function MissingPage() {
  notFound();
}
