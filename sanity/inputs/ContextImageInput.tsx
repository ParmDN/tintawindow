import {useFormValue, type ImageInputProps} from 'sanity';
/** Brand, browser and SEO images do not have visible captions. Normal content images do. */
export function ContextImageInput(props: ImageInputProps) {
  const localSource = useFormValue([...props.path.slice(0, -1), 'fallbackSrc']);
  const localAlt = useFormValue([...props.path.slice(0, -1), 'fallbackAlt']);
  const noCaption = props.path.some(part => typeof part === 'string' && ['seo', 'ogImage', 'logo', 'favicon'].includes(part)) || /\/(?:logo|favicon)[-.]/i.test(String(localSource ?? ''));
  const members = noCaption ? props.members.filter(member => member.kind !== 'field' || !['caption', 'captionRich'].includes(member.name)) : props.members;
  const showCurrent = !props.value?.asset && typeof localSource === 'string' && /^\/assets\//.test(localSource);
  return <div>
    {showCurrent && <figure style={{margin: '0 0 16px'}}>
      <img src={localSource} alt={typeof localAlt === 'string' ? localAlt : 'Current website image'} style={{display: 'block', width: '100%', maxHeight: 220, objectFit: 'contain', background: '#f3f4f6', borderRadius: 6}} />
      <figcaption style={{fontSize: 13, marginTop: 8}}>Current website image. Upload or select a replacement below, then publish.</figcaption>
    </figure>}
    {props.renderDefault({...props, members})}
  </div>;
}
