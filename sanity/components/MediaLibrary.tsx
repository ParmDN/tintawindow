import {useCallback, useEffect, useRef, useState, type ChangeEvent} from 'react';
import {useClient} from 'sanity';

interface ImageAsset {
  _id: string; url: string; originalFilename?: string;
  metadata?: {dimensions?: {width: number; height: number}};
}
const query = '*[_type == "sanity.imageAsset"] | order(_createdAt desc)[0...500]{_id,url,originalFilename,metadata{dimensions}}';

/** Uses the signed-in editor's Sanity permissions, never a server write token. */
export function MediaLibrary() {
  const client = useClient({apiVersion: '2024-01-01'});
  const [assets, setAssets] = useState<ImageAsset[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const uploadLock = useRef(false);
  const refresh = useCallback(async (signal?: AbortSignal) => {
    const images = await client.fetch<ImageAsset[]>(query, {}, {useCdn: false, signal});
    setAssets(images);
  }, [client]);

  useEffect(() => {
    const controller = new AbortController();
    refresh(controller.signal).catch(() => {
      if (!controller.signal.aborted) setError('Could not load images. Check your connection and project permissions.');
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [refresh]);

  async function upload(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = '';
    if (!files.length || uploadLock.current) return;
    if (files.some(file => !['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif'].includes(file.type) || file.size > 20 * 1024 * 1024)) {
      setError('Choose JPG, PNG, WebP, GIF, SVG or AVIF files up to 20 MB each.');
      return;
    }
    uploadLock.current = true;
    setUploading(true); setError(''); setNotice('');
    let uploaded = 0;
    try {
      for (const file of files) {
        await client.assets.upload('image', file, {filename: file.name, contentType: file.type});
        uploaded++;
      }
      setNotice(`${uploaded} image${uploaded === 1 ? '' : 's'} uploaded. Open a page image field and choose Select to use an image, then publish the page.`);
    } catch {
      setError(`Upload stopped. ${uploaded} of ${files.length} images uploaded. Check your connection and upload permissions before trying again.`);
    } finally {
      await refresh().catch(() => setError('Could not refresh images. Reopen Media Library to reload.'));
      uploadLock.current = false;
      setUploading(false);
    }
  }

  const visible = assets.filter(asset => (asset.originalFilename || asset._id).toLowerCase().includes(search.toLowerCase()));
  return <section className="media-library" aria-label="Media Library">
    <div className="media-toolbar">
      <div><h1>Media Library</h1><p>Upload images once and reuse them across your website.</p></div>
      <label className="media-upload" aria-disabled={uploading}>
        {uploading ? 'Uploading…' : 'Upload images'}
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif" disabled={uploading} onChange={upload} />
      </label>
    </div>
    <p>To replace a website image, open its page or section, choose Upload or Select in the image field, add alt text, and publish. This library shows the latest 500 uploads.</p>
    <input type="search" aria-label="Search images by filename" placeholder="Search images by filename…" value={search} onChange={event => setSearch(event.target.value)} />
    {error && <p role="alert">{error}</p>}
    <p role="status">{loading ? 'Loading images…' : notice || `${visible.length} image${visible.length === 1 ? '' : 's'}`}</p>
    {!loading && !assets.length && !error && <p>No images uploaded yet. Upload your first image above, or use the Upload button inside any page image field.</p>}
    <div className="media-grid">{visible.map(asset => <article className="media-card" key={asset._id}>
      <img src={asset.url + '?w=360&h=240&fit=max&auto=format'} alt={asset.originalFilename || 'Uploaded image'} loading="lazy" />
      <div><p>{asset.originalFilename || 'Untitled image'}</p>
        {asset.metadata?.dimensions && <p>{asset.metadata.dimensions.width} × {asset.metadata.dimensions.height}</p>}
        <a href={asset.url} target="_blank" rel="noopener noreferrer">View original</a>
      </div>
    </article>)}</div>
  </section>;
}
