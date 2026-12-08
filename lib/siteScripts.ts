/** Classic scripts mutate page markup, so load them only after its React commit. */
export const siteScriptSources = ['/enquiry-flow.js', '/site.js', '/team-ui-715.js'] as const;
let loading: Promise<void> | undefined;

function loadScript(source: string): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>(`script[data-site-runtime="${source}"]`);
  if (existing?.dataset.loaded === 'true') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = existing || document.createElement('script');
    script.addEventListener('load', () => {script.dataset.loaded = 'true'; resolve();}, {once: true});
    script.addEventListener('error', () => {script.remove(); reject(new Error(`Could not load website controls: ${source}`));}, {once: true});
    if (!existing) {
      script.src = source;
      script.async = false;
      script.dataset.siteRuntime = source;
      document.body.append(script);
    }
  });
}

/** Shared by Strict Mode effects and route renderers; execute once per document. */
export function loadSiteScripts(): Promise<void> {
  if (!loading) loading = (async () => {
    // A streamed route may commit before the footer and popup finish parsing.
    if (document.readyState === 'loading') await new Promise<void>(resolve => {
      document.addEventListener('DOMContentLoaded', () => resolve(), {once: true});
    });
    for (const source of siteScriptSources) await loadScript(source);
  })().catch(error => {loading = undefined; throw error;});
  return loading;
}
