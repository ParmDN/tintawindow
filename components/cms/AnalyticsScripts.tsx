import Script from 'next/script';
import {getGlobals} from '../../lib/sanity/fetch';
/** Public identifiers only; disabled unless a client explicitly configures a provider. */
export async function AnalyticsScripts() {
  const settings = (await getGlobals())['global.analyticsTracking'];
  if (settings?.provider === 'googleAnalytics' && /^G-[A-Z0-9]+$/.test(settings.measurementId ?? '')) {
    const id = settings.measurementId!;
    return <><Script src={'https://www.googletagmanager.com/gtag/js?id=' + id} strategy="afterInteractive" /><Script id="site-analytics" strategy="afterInteractive">{'window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config",' + JSON.stringify(id) + ');'}</Script></>;
  }
  if (settings?.provider === 'tagManager' && /^GTM-[A-Z0-9]+$/.test(settings.containerId ?? '')) return <><Script id="site-tag-manager-init" strategy="afterInteractive">{'window.dataLayer=window.dataLayer||[];window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});'}</Script><Script src={'https://www.googletagmanager.com/gtm.js?id=' + settings.containerId} strategy="afterInteractive" /></>;
  return null;
}
