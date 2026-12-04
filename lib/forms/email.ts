import 'server-only';
import {Resend} from 'resend';
import {quoteSubject, quoteTemplate} from './templates/quote';
import type {QuoteData} from './validation';
import type {EmailPhoto} from './photoUploads';

export async function sendQuoteEmail(data: QuoteData, sourcePage: string, attachments: EmailPhoto[] = []) {
  const key = process.env.RESEND_API_KEY, from = process.env.RESEND_FROM_EMAIL, recipients = process.env.RESEND_TO_EMAIL;
  if (!key || !from || !recipients || /[\r\n]/.test(from)) return false;
  const to = recipients.split(',').map(value => value.trim()).filter(Boolean);
  if (!to.length || to.some(value => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) return false;
  const result = await new Resend(key).emails.send({from, to, replyTo: data.email, subject: quoteSubject(data), ...quoteTemplate(data, sourcePage), attachments});
  if (result.error) throw new Error('Notification delivery failed');
  return true;
}
