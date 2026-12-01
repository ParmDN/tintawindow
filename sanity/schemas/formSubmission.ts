import {defineType, defineField} from 'sanity';
import {FORMS} from '../../lib/forms/config';
import {SITE_TIMEZONE} from '../../lib/forms/date';
import {SubmissionPhotosInput} from '../inputs/SubmissionPhotosInput';

export const formSubmission = defineType({name: 'formSubmission', title: 'Form Submission', type: 'document',
  fields: [
    defineField({name: 'formType', title: 'Form', type: 'string', options: {list: FORMS.map(form => ({title: form.title, value: form.id}))}, readOnly: true}),
    ...['name', 'email', 'phone'].map(name => defineField({name, title: ({name: 'Name', email: 'Email', phone: 'Phone'} as Record<string, string>)[name], type: 'string', readOnly: true})),
    defineField({name: 'message', type: 'text', readOnly: true}), defineField({name: 'sourcePage', title: 'Page the enquiry came from', type: 'string', readOnly: true}),
    defineField({name: 'photos', title: 'Attached photos', type: 'array', readOnly: true, components: {input: SubmissionPhotosInput}, of: [{type: 'object', fields: [
      {name: 'name', type: 'string'}, {name: 'type', type: 'string'}, {name: 'size', type: 'number'}, {name: 'parts', type: 'number'}, {name: 'sha256', type: 'string'},
    ]}]}),
    ...['photoUploadState', 'uploadTokenHash', 'uploadExpiresAt', 'notificationPayload'].map(name => defineField({name, type: 'string', hidden: true, readOnly: true})),
    defineField({name: 'extraFields', title: 'Additional details', type: 'array', readOnly: true, of: [{type: 'object', name: 'submissionExtraField', fields: [{name: 'label', type: 'string', readOnly: true}, {name: 'value', type: 'text', readOnly: true}], preview: {select: {title: 'label', subtitle: 'value'}}}]}),
    defineField({name: 'status', title: 'Status', type: 'string', validation: rule => rule.required().custom(value => ['new', 'contacted', 'closed'].includes(value ?? '') ? true : 'Choose New, Contacted or Closed.'), options: {list: ['new', 'contacted', 'closed']}, initialValue: 'new'}),
    defineField({name: 'submittedAt', title: 'Received at', type: 'datetime', readOnly: true}), defineField({name: 'submittedDate', title: 'Local date', type: 'string', readOnly: true}),
  ],
  orderings: [{title: 'Newest first', name: 'newest', by: [{field: 'submittedAt', direction: 'desc'}]}],
  preview: {select: {name: 'name', email: 'email', status: 'status', submittedAt: 'submittedAt'}, prepare: ({name, email, status, submittedAt}) => {
    const date = new Date(submittedAt);
    const formatted = Number.isNaN(date.getTime()) ? 'Date unavailable' : date.toLocaleString('en-NZ', {timeZone: SITE_TIMEZONE, dateStyle: 'medium', timeStyle: 'short'});
    return {title: name || 'Unnamed enquiry', subtitle: `${formatted} | ${email || ''} | ${status || 'new'}`};
  }},
});
