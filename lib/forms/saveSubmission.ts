import 'server-only';
import {randomUUID} from 'node:crypto';
import {getWriteClient} from '../../sanity/lib/writeClient';
import {FORMS} from './config';
import {submittedDate} from './date';
import {submissionIdPattern, type StoredPhoto} from './photoStorage';

export interface PhotoUploadOptions {
  id: string; photos: StoredPhoto[]; uploadTokenHash: string; uploadExpiresAt: string; notificationPayload: string;
}

export interface SubmissionInput {
  formType?: string; formId?: string; name?: unknown; email?: unknown; phone?: unknown;
  message?: unknown; sourcePage?: unknown; extraFields?: {label: unknown; value: unknown}[];
  [key: string]: unknown;
}
const honeypot = /^(?:_gotcha|honeypot|honey_pot|website|fax|botfield|bot_field)$/i;
const limit = (value: unknown, max: number) => typeof value === 'string' ? value.trim().slice(0, max) : typeof value === 'number' || typeof value === 'boolean' ? String(value).slice(0, max) : '';
const aliases: Record<string, string> = {homepage: 'quote', 'quote-popup': 'quote', contact: 'quote', 'Get a Quote': 'quote', 'Window film quote enquiry': 'quote'};

/** Restricted IDs keep enquiries authenticated-only, including in a public dataset. */
export async function saveSubmission(input: SubmissionInput, upload?: PhotoUploadOptions): Promise<boolean> {
  try {
    const client = getWriteClient();
    if (!client) { console.error('[forms] storage not configured'); return false; }
    const requested = limit(input.formType || input.formId, 100);
    const formType = FORMS.find(form => form.id === requested)?.id || aliases[requested] || FORMS[0].id;
    const known = new Set(['formType', 'formId', 'name', 'email', 'phone', 'message', 'sourcePage', 'sourcePath', 'extraFields']);
    const extraFields: {label: string; value: string}[] = [];
    const add = (label: unknown, value: unknown) => {
      const cleanLabel = limit(label, 100);
      if (!cleanLabel || honeypot.test(cleanLabel) || extraFields.length >= 50) return;
      const text = Array.isArray(value) ? value.map(item => limit(item, 4000)).filter(Boolean).join(', ') : limit(value, 4000);
      extraFields.push({label: cleanLabel, value: text.slice(0, 4000)});
    };
    for (const field of Array.isArray(input.extraFields) ? input.extraFields : []) if (field && typeof field === 'object') add(field.label, field.value);
    if (input.formId) add('Form placement', input.formId);
    for (const [label, value] of Object.entries(input)) if (!known.has(label) && !honeypot.test(label)) add(label, value);
    const now = new Date();
    const id = upload?.id ?? 'formSubmissions.' + randomUUID();
    if (!submissionIdPattern.test(id)) return false;
    await client.create({
      _id: id,
      _type: 'formSubmission', formType,
      name: limit(input.name, 200), email: limit(input.email, 320), phone: limit(input.phone, 100),
      message: limit(input.message, 10000), sourcePage: limit(input.sourcePage, 2048),
      extraFields: extraFields.map((field, index) => ({_key: 'field-' + index, ...field})),
      status: 'new', submittedAt: now.toISOString(), submittedDate: submittedDate(now),
      ...(upload ? {photos: upload.photos, photoUploadState: 'pending', uploadTokenHash: upload.uploadTokenHash, uploadExpiresAt: upload.uploadExpiresAt, notificationPayload: upload.notificationPayload} : {}),
    });
    return true;
  } catch { console.error('[forms] save failed'); return false; }
}
