import {SITE_TIMEZONE} from '../site';
export {SITE_TIMEZONE} from '../site';
export function submittedDate(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-NZ', {timeZone: SITE_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(date);
  const part = (type: string) => parts.find(item => item.type === type)?.value || '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}
