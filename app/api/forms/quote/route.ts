import {NextRequest, NextResponse, after} from 'next/server';
import {createHash} from 'node:crypto';
import {validateQuote} from '../../../../lib/forms/validation';
import {saveSubmission} from '../../../../lib/forms/saveSubmission';
import {sendQuoteEmail} from '../../../../lib/forms/email';
import {completePhotoUpload, PhotoUploadError, savePhotoPart, startPhotoUpload, type EmailPhoto} from '../../../../lib/forms/photoUploads';
import type {QuoteData} from '../../../../lib/forms/validation';

export const runtime = 'nodejs';
export const maxDuration = 60;
const attempts = new Map<string, {count: number; expires: number}>();
function allowedRate(request: NextRequest) {
  const now = Date.now();
  for (const [key, record] of attempts) if (record.expires < now) attempts.delete(key);
  const key = createHash('sha256').update(request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown').digest('hex');
  const record = attempts.get(key) || {count: 0, expires: now + 60000};
  if (record.count >= 5 || attempts.size > 10000) return false;
  record.count++; attempts.set(key, record); return true;
}
async function readBody(request: NextRequest, limit: number) {
  if (Number(request.headers.get('content-length') || 0) > limit) throw new PhotoUploadError(413, 'Request too large');
  const reader = request.body?.getReader(), chunks: Uint8Array[] = [];
  let size = 0;
  if (!reader) throw new PhotoUploadError(400, 'Empty request');
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {await reader.cancel(); throw new PhotoUploadError(413, 'Request too large');}
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}
function notify(data: QuoteData, sourcePage: string, attachments: EmailPhoto[] = []) {
  after(async () => {
    try { if (!await sendQuoteEmail(data, sourcePage, attachments)) console.error('[forms] email not configured'); }
    catch { console.error('[forms] email failed'); }
  });
}
async function handle(request: NextRequest) {
  const origin = request.headers.get('origin');
  if (origin && origin !== request.nextUrl.origin && origin !== process.env.NEXT_PUBLIC_SITE_URL) return new NextResponse(null, {status: 403});
  const contentType = request.headers.get('content-type') || '';
  if (contentType.startsWith('multipart/form-data')) {
    const body = await readBody(request, 600 * 1024);
    const fields = await new Response(new Uint8Array(body), {headers: {'content-type': contentType}}).formData();
    if (fields.get('action') !== 'photoPart') return new NextResponse(null, {status: 400});
    await savePhotoPart(fields);
    return NextResponse.json({uploaded: true});
  }
  if (!contentType.startsWith('application/json')) return new NextResponse(null, {status: 415});
  let input: unknown;
  try { input = JSON.parse((await readBody(request, 60000)).toString('utf8')); }
  catch (error) {if (error instanceof PhotoUploadError) throw error; return new NextResponse(null, {status: 400});}
  const action = (input as {action?: string})?.action;
  if (action === 'complete') {
    const {submissionId, uploadToken} = input as {submissionId?: string; uploadToken?: string};
    const result = await completePhotoUpload(submissionId, uploadToken);
    if (!result.alreadyComplete) notify(result.data, result.sourcePage, result.attachments);
    return NextResponse.json({accepted: true}, {status: 202});
  }
  if (!allowedRate(request)) return new NextResponse(null, {status: 429});
  if (action && action !== 'start') return new NextResponse(null, {status: 400});
  const data = validateQuote(input);
  if (!data) return NextResponse.json({error: 'Invalid enquiry'}, {status: 400});
  // Read request data before after(); never use Referer as authentication.
  const referer = request.headers.get('referer');
  let sourcePage = data.sourcePath?.split(/[?#]/)[0] || '';
  try {
    const url = new URL(referer || '');
    if (url.origin === request.nextUrl.origin || url.origin === process.env.NEXT_PUBLIC_SITE_URL) sourcePage = url.origin + url.pathname;
  } catch { /* A Referer header is optional. */ }
  if (action === 'start') return NextResponse.json(await startPhotoUpload(data, sourcePage));
  // Metadata alone must never be acknowledged as a stored photo.
  if (data.photos.length) return NextResponse.json({error: 'Upload photo files before submitting'}, {status: 400});
  // Acknowledge only after durable storage. Email failure must not lose an enquiry.
  const saved = await saveSubmission({formType: 'quote', ...data, sourcePage, photos: data.photos.map(file => file.name)});
  if (!saved) return NextResponse.json({error: 'Enquiry storage unavailable'}, {status: 503});
  notify(data, sourcePage);
  return NextResponse.json({accepted: true}, {status: 202});
}
export async function POST(request: NextRequest) {
  try {return await handle(request);}
  catch (error) {
    if (error instanceof PhotoUploadError) return NextResponse.json({error: error.message}, {status: error.status});
    console.error('[forms] photo storage failed');
    return NextResponse.json({error: 'Enquiry storage unavailable'}, {status: 503});
  }
}
