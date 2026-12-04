import type {ReactNode} from 'react';
import {parse} from 'node-html-parser';
import {AnalyticsScripts} from './AnalyticsScripts';
import {SiteBody} from '../layout/SiteBody';
import {CmsMarkup} from './CmsMarkup';
import {getGlobals} from '../../lib/sanity/fetch';
import {applyGlobals, preserveFormHooks} from '../../lib/sanity/template';
import {headerMarkup} from '../../lib/layout-markup';
import {routes} from '../../content/routes';
import {atelierFooter} from '../../content/footer';
import {quoteDialog} from '../../content/quote-form';
import {customerPolish} from '../../content/customer-polish';
import * as navigation from '../../content/navigation';
import {escapeHtml, normalizeLocalHrefs} from '../../lib/html';
import {FloatingQuoteCta} from './FloatingQuoteCta';
import {hasRichText} from '../../lib/sanity/richContent';
import {PortableText} from './PortableText';
import {CustomCode} from './CustomCode';

export async function CmsShell({children}: {children: ReactNode}) {
  const globals = await getGlobals();
  const footer = atelierFooter({...navigation, esc: escapeHtml, display: (name: string) => name === 'Wanaka' ? 'Wānaka' : name});
  const render = (html: string, polished = false) => {
    const root = parse(polished ? html : customerPolish(normalizeLocalHrefs(html)));
    preserveFormHooks(root);
    applyGlobals(root, globals);
    return <CmsMarkup html={root.toString()} />;
  };
  const home = routes.find(page => page.path === '/')!;
  // Header markup includes the skip link; SiteBody does not add another one.
  const contact = routes.find(page => page.type === 'contact')!;
  const enquiry = globals['global.enquiryUi'];
  const ui = JSON.stringify({...enquiry?.messages, submittingLabel: enquiry?.submittingLabel, submitError: enquiry?.submitError}).replaceAll('<', '\\u003c');
  const confirmation = JSON.stringify(globals['global.enquiryUi']?.confirmation ?? {}).replaceAll('<', '\\u003c');
  const messageRich = enquiry?.confirmation?.messageRich;
  const dialog = <>{render(quoteDialog())}<script id="cms-confirmation" type="application/json" dangerouslySetInnerHTML={{__html: confirmation}} />{hasRichText(messageRich) && <template id="cms-confirmation-rich"><PortableText value={messageRich} inline /></template>}<script id="cms-ui" type="application/json" dangerouslySetInnerHTML={{__html: ui}} /></>;
  const floating = <FloatingQuoteCta>{render('<a class="button primary" href="/contact-for-window-tinting" data-quote-action>Get a Quote</a>', true)}</FloatingQuoteCta>;
  return <SiteBody bodyStart={<CustomCode code={globals['global.siteSettings']?.customBodyCode} placement="body" />} header={render(headerMarkup(home), true)} contactHeader={render(headerMarkup(contact), true)} footer={render(footer)} dialog={<>{dialog}{floating}<AnalyticsScripts /></>}>{children}</SiteBody>;
}
