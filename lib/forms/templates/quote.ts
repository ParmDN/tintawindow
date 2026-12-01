import type {QuoteData} from '../validation';
import {escapeHtml} from '../../html';
export function quoteTemplate(data: QuoteData, sourcePage: string) {
  const rows = [
    ['Name', data.name], ['Email', data.email], ['Phone', data.phone || 'Not supplied'], ['Town or city', data.city],
    ['Property', data.property], ['Services', data.services.join(', ') || 'Help me choose'], ['Message', data.message],
    ['Measurements / access', data.measurements || 'Not supplied'], ['Placement', data.formId], ['Source page', sourcePage || 'Not supplied'],
    ['Attached photographs', data.photos.map(file => file.name).join(', ') || 'None'],
  ];
  const note = data.photos.length ? 'The original photograph files are attached and saved with the enquiry in Sanity.' : 'No photographs were attached.';
  return {
    text: rows.map(([label, value]) => `${label}: ${value}`).join('\n\n') + '\n\n' + note,
    html: '<h1>Window film quote enquiry</h1>' + rows.map(([label, value]) => `<h2>${escapeHtml(label)}</h2><p>${escapeHtml(value).replaceAll('\n', '<br>')}</p>`).join('') + `<p>${note}</p>`,
  };
}
