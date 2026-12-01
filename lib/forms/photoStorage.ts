/** Shared storage format. No credentials or file contents belong in this module. */
export const PHOTO_PART_SIZE = 512 * 1024;
export interface StoredPhoto {
  _key: string; name: string; type: string; size: number; parts: number; sha256?: string;
}
export const submissionIdPattern = /^formSubmissions\.[0-9a-f-]{36}$/;
export function photoPartId(submissionId: string, photo: number, part: number) {
  if (!submissionIdPattern.test(submissionId)) throw new Error('Invalid submission');
  return 'formSubmissionPhotos.' + submissionId.slice('formSubmissions.'.length) + '.' + photo + '-' + part;
}
