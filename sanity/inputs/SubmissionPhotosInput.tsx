import {useEffect, useRef, useState} from 'react';
import {useClient, useFormValue, type ArrayOfObjectsInputProps} from 'sanity';
import {photoPartId, submissionIdPattern, type StoredPhoto} from '../../lib/forms/photoStorage';

function PhotoPreview({photo, index, submissionId, complete}: {photo: StoredPhoto; index: number; submissionId: string; complete: boolean}) {
  const client = useClient({apiVersion: '2024-01-01'});
  const [url, setUrl] = useState(''), [loading, setLoading] = useState(false), [error, setError] = useState('');
  const currentUrl = useRef(''), request = useRef<AbortController | null>(null);
  useEffect(() => () => {request.current?.abort(); if (currentUrl.current) URL.revokeObjectURL(currentUrl.current);}, []);
  async function load() {
    setLoading(true); setError('');
    const controller = new AbortController(); request.current = controller;
    try {
      const ids = Array.from({length: photo.parts}, (_, part) => photoPartId(submissionId, index, part));
      const chunks = await client.fetch<{_id: string; data: string}[]>('*[_id in $ids]{_id,data}', {ids}, {useCdn: false, signal: controller.signal});
      const byId = new Map(chunks.map(chunk => [chunk._id, chunk]));
      const parts = ids.map(id => {
        const chunk = byId.get(id);
        if (!chunk) throw new Error('Missing photo part');
        return Uint8Array.from(atob(chunk.data), char => char.charCodeAt(0));
      });
      const blob = new Blob(parts, {type: photo.type});
      if (blob.size !== photo.size) throw new Error('Incomplete photo');
      const digest = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await blob.arrayBuffer()))].map(byte => byte.toString(16).padStart(2, '0')).join('');
      if (!photo.sha256 || digest !== photo.sha256) throw new Error('Photo integrity check failed');
      if (!controller.signal.aborted) {currentUrl.current = URL.createObjectURL(blob); setUrl(currentUrl.current);}
    } catch {if (!controller.signal.aborted) setError('Could not load this photo. Check your connection and try again.');}
    finally {if (!controller.signal.aborted) setLoading(false);}
  }
  return <article style={{border: '1px solid #b9bdc8', padding: 16, borderRadius: 6, marginBottom: 12}}>
    <strong>{photo.name}</strong><p>{Math.ceil(photo.size / 1024)} KB · {photo.type}</p>
    {url ? <><img src={url} alt={'Submitted photo: ' + photo.name} style={{display: 'block', maxWidth: '100%', maxHeight: 320, objectFit: 'contain', marginBottom: 12}} /><a href={url} download={photo.name}>Download original photo</a></> : <button type="button" onClick={load} disabled={loading || !complete}>{loading ? 'Loading photo…' : 'Preview / download photo'}</button>}
    {error && <p role="alert">{error}</p>}
  </article>;
}
/** Photo bytes are fetched only through the signed-in Studio client, never a public asset URL. */
export function SubmissionPhotosInput(props: ArrayOfObjectsInputProps) {
  const id = String(useFormValue(['_id']) ?? '').replace(/^drafts\./, '');
  const state = useFormValue(['photoUploadState']);
  const photos = props.value as StoredPhoto[] | undefined;
  if (!photos?.length) return <p>No photo files attached.</p>;
  if (!submissionIdPattern.test(id)) return <p>Photo preview unavailable.</p>;
  return <div><p>{state === 'complete' ? 'Original photos saved with this enquiry.' : 'Photo upload is incomplete. The visitor has not received a success confirmation.'}</p>{photos.map((photo, index) => <PhotoPreview key={photo._key} photo={photo} index={index} submissionId={id} complete={state === 'complete'} />)}</div>;
}
