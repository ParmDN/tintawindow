import {useFormValue, type ArrayOfObjectsInputProps} from 'sanity';
const technical = (value: unknown) => /^(?:\/|\+|×|0[1-9])$/.test(String(value ?? '').trim());
/** Omit technical rows from the editor without removing their stored values or changing paths. */
export function ContentCopyInput(props: ArrayOfObjectsInputProps) {
  const id = String(useFormValue(['_id']) ?? '').replace(/^drafts\./, '');
  const reviews = useFormValue(['testimonials']);
  const selector = useFormValue([...props.path.slice(0, -1), 'selector']);
  const nativeReviews = id === 'global.customerProof' && Array.isArray(reviews) && selector === '#customer-feedback';
  const members = props.members.filter(member => {
    if (member.kind !== 'item') return true;
    const item = props.value?.find(value => value._key === member.key) as {label?: string; path?: string} | undefined;
    if (technical(item?.label)) return false;
    if (!nativeReviews) return true;
    if (/^1\.\d+\.(?:1|2)\.0$/.test(item?.path ?? '')) return false;
    // Native cards clone the first attribution label; later legacy copies no longer have consumers.
    const attribution = item?.path?.match(/^1\.(\d+)\.2\.1\.0$/);
    return !attribution || reviews.length > 0 && attribution[1] === '0';
  });
  return props.renderDefault({...props, members});
}
