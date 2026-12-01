/** Fixed business timezone, shared by submissions, Studio previews and articles. */
export const SITE_TIMEZONE = 'Pacific/Auckland';

const legacyOrigin = 'https://www.tintawindow.co.nz';
function configuredOrigin() {
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || legacyOrigin);
    return ['http:', 'https:'].includes(url.protocol) ? url.origin : legacyOrigin;
  } catch { return legacyOrigin; }
}
export const SITE_ORIGIN = configuredOrigin();

/** Rebase seeded production URLs; preserve intentionally external canonical URLs. */
export function canonicalUrl(value: string | undefined, fallbackPath: string): string {
  try {
    const url = new URL(value?.trim() || fallbackPath, SITE_ORIGIN);
    if (!['http:', 'https:'].includes(url.protocol)) return new URL(fallbackPath, SITE_ORIGIN).href;
    return url.origin === legacyOrigin || url.origin === SITE_ORIGIN
      ? new URL(url.pathname + url.search + url.hash, SITE_ORIGIN).href : url.href;
  } catch { return new URL(fallbackPath, SITE_ORIGIN).href; }
}
