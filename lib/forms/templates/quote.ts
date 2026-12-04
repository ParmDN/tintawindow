import type {QuoteData} from '../validation';
import {escapeHtml} from '../../html';
import {SITE_ORIGIN, SITE_TIMEZONE} from '../../site';

const placements: Record<string, string> = {homepage: 'Homepage', contact: 'Contact page', 'quote-popup': 'Get a Quote popup'};
const multiline = (value: string) => escapeHtml(value).replace(/\r\n|\r|\n/g, '<br>');
const fieldStyle = 'padding:13px 0;border-bottom:1px solid #e6eae8;vertical-align:top;';
const labelStyle = fieldStyle + 'width:34%;padding-right:16px;color:#61716a;font-size:13px;';
const valueStyle = fieldStyle + 'color:#263d37;font-size:15px;line-height:1.6;overflow-wrap:anywhere;word-break:break-word;';

function sourceUrl(sourcePage: string) {
  if (!sourcePage.trim()) return '';
  try {
    const url = new URL(sourcePage, SITE_ORIGIN);
    return ['http:', 'https:'].includes(url.protocol) ? new URL(url.pathname, SITE_ORIGIN).href : '';
  } catch { return ''; }
}

export function quoteSubject(data: QuoteData) {
  const clean = (value: string) => value.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
  return `New window-film quote enquiry | ${clean(data.name)} | ${clean(data.city)}`;
}

/** Tables and inline styles keep the notification readable across email clients. */
export function quoteTemplate(data: QuoteData, sourcePage: string, receivedAt = new Date()) {
  const received = new Intl.DateTimeFormat('en-NZ', {timeZone: SITE_TIMEZONE, dateStyle: 'medium', timeStyle: 'short'}).format(receivedAt) + ' (New Zealand time)';
  const source = sourceUrl(sourcePage);
  const placement = placements[data.formId] || data.formId;
  const email = 'mailto:' + encodeURIComponent(data.email).replace(/%40/gi, '@');
  const digits = data.phone.replace(/[\s().-]/g, '');
  const telephone = /^\+?\d{6,15}$/.test(digits) ? 'tel:' + digits : '';
  const row = (label: string, value: string) => `<tr><th align="left" scope="row" style="${labelStyle}font-weight:400;">${escapeHtml(label)}</th><td style="${valueStyle}">${value}</td></tr>`;
  const section = (title: string, content: string) => `<tr><td class="content" style="padding:0 32px 28px;"><h2 style="margin:0 0 12px;color:#263d37;font-size:17px;line-height:1.4;">${title}</h2>${content}</td></tr>`;
  const table = (content: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">${content}</table>`;
  const contact = table([
    row('Name', escapeHtml(data.name)),
    row('Email', `<a href="${escapeHtml(email)}" style="color:#263d37;text-decoration:underline;">${escapeHtml(data.email)}</a>`),
    row('Phone', telephone ? `<a href="${escapeHtml(telephone)}" style="color:#263d37;text-decoration:underline;">${escapeHtml(data.phone)}</a>` : escapeHtml(data.phone || 'Not provided')),
    row('Town / city', escapeHtml(data.city)),
  ].join(''));
  const project = table([
    row('Property type', escapeHtml(data.property)),
    row('Services', data.services.length ? data.services.map(multiline).join('<br>') : 'Please advise on suitable options'),
    row('Measurements / access', multiline(data.measurements || 'Not provided')),
  ].join(''));
  const photoNames = data.photos.map(file => file.name);
  const attachmentNote = data.photos.length ? 'Original photo files are attached to this email and saved with the enquiry in Studio.' : 'No photos were attached to this enquiry.';
  const photos = data.photos.length ? `<ul style="margin:0 0 12px;padding-left:20px;color:#263d37;font-size:14px;line-height:1.8;">${data.photos.map(file => `<li>${escapeHtml(file.name)} <span style="color:#61716a;">(${file.size < 1024 * 1024 ? Math.max(1, Math.round(file.size / 1024)) + ' KB' : (file.size / 1024 / 1024).toFixed(1) + ' MB'})</span></li>`).join('')}</ul>` : '';
  const sourceLink = source ? `<a href="${escapeHtml(source)}" style="color:#263d37;text-decoration:underline;">${escapeHtml(source)}</a>` : 'Not available';
  const rows = [
    ['Received', received],
    ['Name', data.name], ['Email', data.email], ['Phone', data.phone || 'Not supplied'], ['Town or city', data.city],
    ['Property', data.property], ['Services', data.services.join(', ') || 'Help me choose'], ['Message', data.message],
    ['Measurements / access', data.measurements || 'Not supplied'], ['Placement', placement], ['Source page', source || 'Not supplied'],
    ['Attached photographs', photoNames.join(', ') || 'None'],
  ];
  return {
    text: 'TINT A WINDOW\nNEW QUOTE ENQUIRY\n\n' + rows.map(([label, value]) => `${label}: ${value}`).join('\n\n') + '\n\n' + attachmentNote + '\n\nReply to this email to contact the customer directly.',
    html: `<!doctype html>
<html lang="en-NZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>New quote enquiry | Tint A Window</title>
<style>@media screen and (max-width:480px){.outer{padding:12px 0!important}.content{padding-left:20px!important;padding-right:20px!important}.email-title{font-size:27px!important}.action{display:block!important;margin:0 0 10px!important;text-align:center!important}}</style></head>
<body style="margin:0;padding:0;background:#f2f5f3;font-family:Arial,Helvetica,sans-serif;color:#263d37;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">New enquiry from ${escapeHtml(data.name)} in ${escapeHtml(data.city)}. Reply to discuss their windows.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f2f5f3;border-collapse:collapse;"><tr><td class="outer" align="center" style="padding:32px 16px;">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;background:#ffffff;border:1px solid #e0e7e3;border-radius:12px;border-collapse:separate;overflow:hidden;">
<tr><td class="content" style="padding:26px 32px;background:#293f39;border-bottom:5px solid #ffd43b;border-radius:11px 11px 0 0;"><p style="margin:0;color:#ffffff;font-size:24px;font-weight:700;letter-spacing:-0.5px;">tint<span style="color:#ffd43b;">a</span>window</p><p style="margin:5px 0 0;color:#d5dfdb;font-size:12px;letter-spacing:1px;">ADVANCED FILM SOLUTIONS</p></td></tr>
<tr><td class="content" style="padding:30px 32px 26px;"><p style="margin:0 0 10px;color:#61716a;font-size:11px;font-weight:700;letter-spacing:1.5px;">WEBSITE ENQUIRY</p><h1 class="email-title" style="margin:0 0 12px;color:#263d37;font-size:32px;line-height:1.2;letter-spacing:-0.7px;">New quote enquiry</h1><p style="margin:0 0 22px;color:#52665c;font-size:15px;line-height:1.7;"><strong style="color:#263d37;">${escapeHtml(data.name)}</strong> would like to discuss window film for a property in <strong style="color:#263d37;">${escapeHtml(data.city)}</strong>.</p>
<a class="action" href="${escapeHtml(email)}" style="display:inline-block;margin:0 10px 0 0;padding:13px 20px;border-radius:6px;background:#ffd43b;border:1px solid #ffd43b;color:#263d37;text-decoration:none;font-size:14px;font-weight:700;">Reply to enquiry</a>${telephone ? `<a class="action" href="${escapeHtml(telephone)}" style="display:inline-block;padding:13px 20px;border-radius:6px;background:#ffffff;border:1px solid #b9c7c0;color:#263d37;text-decoration:none;font-size:14px;font-weight:700;">Call customer</a>` : ''}</td></tr>
${section('Contact details', contact)}
${section('Customer message', `<div style="padding:20px;background:#f5f7f5;border-left:3px solid #ffd43b;border-radius:4px;color:#263d37;font-size:15px;line-height:1.8;overflow-wrap:anywhere;word-break:break-word;">${multiline(data.message)}</div>`)}
${section('Project details', project)}
${section(`Photos (${data.photos.length})`, photos + `<p style="margin:0;color:#61716a;font-size:13px;line-height:1.7;">${attachmentNote}</p>`)}
${section('Enquiry information', table(row('Received', escapeHtml(received)) + row('Form', escapeHtml(placement)) + row('Source page', sourceLink)))}
<tr><td class="content" style="padding:22px 32px;background:#f8faf8;border-top:1px solid #e6eae8;border-radius:0 0 11px 11px;"><p style="margin:0 0 6px;color:#52665c;font-size:12px;line-height:1.7;">Reply to this email to contact the customer directly.</p><a href="${escapeHtml(SITE_ORIGIN)}" style="color:#263d37;font-size:12px;text-decoration:underline;">Tint A Window website</a></td></tr>
</table></td></tr></table></body></html>`,
  };
}
