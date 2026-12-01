import 'server-only';
import {createHash, randomBytes, randomUUID, timingSafeEqual} from 'node:crypto';
import {getWriteClient} from '../../sanity/lib/writeClient';
import {saveSubmission} from './saveSubmission';
import {PHOTO_PART_SIZE, photoPartId, submissionIdPattern, type StoredPhoto} from './photoStorage';
import {validateQuote, type QuoteData} from './validation';

export interface EmailPhoto {filename: string; content: Buffer; contentType: string}
interface UploadRecord {
  _id: string; _rev: string; photos: StoredPhoto[]; photoUploadState: string;
  uploadTokenHash: string; uploadExpiresAt: string; notificationPayload: string; sourcePage: string;
}
export class PhotoUploadError extends Error {
  constructor(public status: number, message: string) {super(message);}
}
const sha256 = (value: Buffer | string) => createHash('sha256').update(value).digest('hex');
function writer() {
  const client = getWriteClient();
  if (!client) throw new PhotoUploadError(503, 'Enquiry storage unavailable');
  return client;
}
async function authorized(id: unknown, token: unknown) {
  if (typeof id !== 'string' || !submissionIdPattern.test(id) || typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) throw new PhotoUploadError(403, 'Upload unavailable');
  const doc = await writer().getDocument<UploadRecord>(id);
  const expected = doc?.uploadTokenHash;
  if (!doc || !expected || !/^[a-f0-9]{64}$/.test(expected) || !timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(sha256(token), 'hex')) || !(Date.parse(doc.uploadExpiresAt) > Date.now())) throw new PhotoUploadError(403, 'Upload unavailable');
  return doc;
}
export async function startPhotoUpload(data: QuoteData, sourcePage: string) {
  if (!data.photos.length) throw new PhotoUploadError(400, 'No photos selected');
  const id = 'formSubmissions.' + randomUUID(), token = randomBytes(32).toString('hex');
  const photos = data.photos.map((file, index) => ({_key: 'photo-' + index, ...file, parts: Math.ceil(file.size / PHOTO_PART_SIZE)}));
  const saved = await saveSubmission({...data, formType: 'quote', sourcePage, photos: photos.map(file => file.name)}, {
    id, photos, uploadTokenHash: sha256(token), uploadExpiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(), notificationPayload: JSON.stringify(data),
  });
  if (!saved) throw new PhotoUploadError(503, 'Enquiry storage unavailable');
  return {submissionId: id, uploadToken: token, partSize: PHOTO_PART_SIZE};
}
export async function savePhotoPart(fields: FormData) {
  const doc = await authorized(fields.get('submissionId'), fields.get('uploadToken'));
  if (doc.photoUploadState !== 'pending') throw new PhotoUploadError(409, 'Upload already completed');
  const photoIndex = Number(fields.get('photoIndex') ?? NaN), partIndex = Number(fields.get('partIndex') ?? NaN);
  const photo = doc.photos?.[photoIndex], file = fields.get('file');
  if (!Number.isInteger(photoIndex) || !Number.isInteger(partIndex) || !photo || partIndex < 0 || partIndex >= photo.parts || !(file instanceof File)) throw new PhotoUploadError(400, 'Invalid photo part');
  const expected = Math.min(PHOTO_PART_SIZE, photo.size - partIndex * PHOTO_PART_SIZE);
  if (file.size !== expected) throw new PhotoUploadError(400, 'Invalid photo size');
  const bytes = Buffer.from(await file.arrayBuffer()), digest = sha256(bytes);
  const part = await writer().createIfNotExists({_id: photoPartId(doc._id, photoIndex, partIndex), _type: 'formSubmissionPhotoChunk', submissionId: doc._id, photoIndex, partIndex, sha256: digest, data: bytes.toString('base64')});
  if (part.sha256 !== digest) throw new PhotoUploadError(409, 'Photo part differs from saved data');
}
function matchesImage(bytes: Buffer, type: string) {
  if (type === 'image/jpeg') return bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
  if (type === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  return type === 'image/webp' && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
}
export async function completePhotoUpload(id: unknown, token: unknown) {
  const doc = await authorized(id, token);
  if (doc.photoUploadState === 'complete') return {alreadyComplete: true as const};
  if (doc.photoUploadState !== 'pending') throw new PhotoUploadError(409, 'Upload unavailable');
  const data = validateQuote(JSON.parse(doc.notificationPayload));
  if (!data) throw new PhotoUploadError(400, 'Invalid enquiry');
  const attachments: EmailPhoto[] = [], photos: StoredPhoto[] = [];
  for (const [photoIndex, photo] of doc.photos.entries()) {
    const ids = Array.from({length: photo.parts}, (_, part) => photoPartId(doc._id, photoIndex, part));
    const chunks = await writer().fetch<{_id: string; data: string; sha256: string}[]>('*[_id in $ids]{_id,data,sha256}', {ids}, {cache: 'no-store'});
    const byId = new Map(chunks.map(part => [part._id, part]));
    const buffers = ids.map(partId => {
      const chunk = byId.get(partId);
      if (!chunk) throw new PhotoUploadError(409, 'Photo upload incomplete');
      const buffer = Buffer.from(chunk.data, 'base64');
      if (sha256(buffer) !== chunk.sha256) throw new PhotoUploadError(409, 'Photo integrity check failed');
      return buffer;
    });
    const content = Buffer.concat(buffers);
    if (content.length !== photo.size || !matchesImage(content, photo.type)) throw new PhotoUploadError(400, 'Photo is not a supported image');
    photos.push({...photo, sha256: sha256(content)});
    attachments.push({filename: photo.name, content, contentType: photo.type});
  }
  await writer().patch(doc._id).ifRevisionId(doc._rev).set({photoUploadState: 'complete', photos}).unset(['notificationPayload']).commit();
  return {alreadyComplete: false as const, data, sourcePage: doc.sourcePage, attachments};
}
