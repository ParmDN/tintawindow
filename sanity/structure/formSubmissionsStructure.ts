import type {StructureBuilder, StructureResolverContext} from 'sanity/structure';
import {FORMS} from '../../lib/forms/config';
import {submittedDate as localDate} from '../../lib/forms/date';

interface SubmissionDate {_id: string; formType?: string; submittedDate?: string; submittedAt?: string}
function dateFor(entry: SubmissionDate) {
  const stored = entry.submittedDate;
  const parsed = stored ? new Date(stored + 'T12:00:00Z') : undefined;
  if (parsed && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === stored) return stored!;
  const received = entry.submittedAt ? new Date(entry.submittedAt) : undefined;
  return received && !Number.isNaN(received.getTime()) ? localDate(received) : undefined;
}
export function formSubmissionsStructure(S: StructureBuilder, context: StructureResolverContext) {
  const client = context.getClient({apiVersion: '2024-01-01'}).withConfig({useCdn: false, perspective: 'published'});
  return S.listItem().id('form-submissions').title('Form Submissions').child(async () => {
    // Only IDs/dates are loaded to build folders; personal fields stay in authenticated panes.
    const entries = await client.fetch<SubmissionDate[]>('*[_type == "formSubmission" && !(_id in path("drafts.**"))]{_id,formType,submittedDate,submittedAt}');
    const groups = new Map<string, Map<string, Map<string, string[]>>>();
    for (const entry of entries) {
      if (!FORMS.some(form => form.id === entry.formType)) continue;
      const date = dateFor(entry);
      if (!date) continue;
      const year = date.slice(0, 4), month = date.slice(5, 7);
      if (!groups.has(entry.formType!)) groups.set(entry.formType!, new Map());
      const years = groups.get(entry.formType!)!;
      if (!years.has(year)) years.set(year, new Map());
      const months = years.get(year)!;
      months.set(month, [...(months.get(month) ?? []), entry._id]);
    }
    return S.list().title('Form Submissions').items(FORMS.map(form => {
      const years = groups.get(form.id) ?? new Map<string, Map<string, string[]>>();
      return S.listItem().id('form-' + form.id).title(form.title).child(S.list().title(form.title).items([...years.keys()].sort().reverse().map(year => {
        const months = years.get(year)!;
        const count = [...months.values()].reduce((total, ids) => total + ids.length, 0);
        return S.listItem().id(form.id + '-' + year).title(year + ' (' + count + ')').child(S.list().title(year).items([...months.keys()].sort().reverse().map(month => {
          const name = new Intl.DateTimeFormat('en', {month: 'long', timeZone: 'UTC'}).format(new Date(year + '-' + month + '-01T12:00:00Z'));
          return S.listItem().id(form.id + '-' + year + '-' + month).title(name + ' (' + months.get(month)!.length + ')').child(
            S.documentList().title(form.title + ' — ' + name + ' ' + year).schemaType('formSubmission').apiVersion('2024-01-01')
              .filter('_type == "formSubmission" && formType == $formType && _id in $ids && !(_id in path("drafts.**"))')
              .params({formType: form.id, ids: months.get(month)!})
              .defaultOrdering([{field: 'submittedAt', direction: 'desc'}]).initialValueTemplates([])
          );
        })));
      })));
    }));
  });
}
