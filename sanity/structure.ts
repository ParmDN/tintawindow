import type {StructureResolver} from 'sanity/structure';
import {globalItems} from './globals';
import {pageRegistry} from './pageRegistry';
import {formSubmissionsStructure} from './structure/formSubmissionsStructure';
import {friendlySectionName} from './contentMap';
import {MediaLibrary} from './components/MediaLibrary';

export const structureFor = (includeSubmissions = true): StructureResolver => (S, context) => {
  const fixed = (id: string, title: string, type: string) => S.listItem().id(id).title(title)
    .child(S.document().schemaType(type).documentId(id).initialValueTemplate(type + '-default', {id}));
  const standalone = pageRegistry.filter(page => !['home', 'residential', 'commercial', 'location'].includes(page.type));
  const home = pageRegistry.find(page => page.type === 'home')!;
  const page = (path: string, title: string) => {
    const entry = pageRegistry.find(page => page.path === path)!;
    return fixed(entry.id, title, 'pageSettings');
  };
  const collection = (type: string, title: string, kinds: string[]) => S.listItem().id(type + '-collection').title(title).child(
    S.documentList().title(title).schemaType(type).apiVersion('2024-01-01')
      .filter('_type == $type || (_type == "pageSettings" && _id in $ids)')
      .params({type, ids: pageRegistry.filter(page => kinds.includes(page.type)).map(page => page.id)})
      .initialValueTemplates(type === 'service' ? [S.initialValueTemplateItem('service-residential'), S.initialValueTemplateItem('service-commercial')] : [S.initialValueTemplateItem(type)])
  );
  return S.list().title('Website').items([
    S.listItem().id('home-page').title('Home Page').child(S.list().title('Home Page').items([
      fixed('page.home', 'Page Settings & SEO Settings', 'pageSettings'),
      ...home.sections.map(section => fixed(section.id, friendlySectionName(section.title), 'pageSection')),
    ])),
    S.listItem().id('services').title('Services').child(S.list().title('Services').items([
      page('/residential-window-tinting-services', 'Residential Services Page'),
      page('/commercial-window-tinting-services', 'Commercial Services Page'),
      collection('service', 'Service Detail Pages', ['residential', 'commercial']),
    ])),
    page('/about', 'About Us Page'),
    page('/window-tinting-gallery', 'Gallery Page'),
    page('/contact-for-window-tinting', 'Contact Page'),
    page('/window-tinting-faq', 'FAQs Page'),
    S.listItem().id('locations').title('Locations').child(S.list().title('Locations').items([
      page('/locations', 'Locations Page'), collection('location', 'Location Detail Pages', ['location']),
    ])),
    S.listItem().title('Blogs').child(S.list().title('Blogs').items([
      fixed('blogPage.seo', 'Listing Page Settings', 'blogPageSection'),
      ...[['blogPost', 'Blog Posts'], ['blogCategory', 'Categories'], ['blogAuthor', 'Authors'], ['blogTag', 'Tags']].map(([type, title]) => S.documentTypeListItem(type).title(title)),
    ])),
    fixed('global.customerProof', 'Testimonials & Customer Logos', 'globalContent'),
    S.listItem().id('site-settings').title('Site Settings').child(S.list().title('Site Settings').items([...globalItems.filter(item => !['global.customerProof', 'global.enquiryUi'].includes(item.id)).map(item => fixed(item.id, item.id === 'global.siteSettings' ? 'Site Identity & SEO' : item.title, 'globalContent')), fixed('global.analyticsTracking', 'Analytics & Tracking', 'analyticsSettings')])),
    S.listItem().id('forms').title('Forms & Enquiries').child(S.list().title('Forms & Enquiries').items([
      fixed('global.enquiryUi', 'Form Labels & Confirmation', 'globalContent'),
      page('/thank-you', 'Thank You Page'),
    ])),
    ...(includeSubmissions ? [formSubmissionsStructure(S, context)] : []),
    S.listItem().id('media-library').title('Media Library').child(S.component().id('media-library').title('Media Library').component(MediaLibrary)),
    S.listItem().title('Legal Pages').child(S.documentList().title('Legal Pages').schemaType('pageSettings').apiVersion('2024-01-01').filter('_type == "pageSettings" && path in ["/privacy", "/privacy-policy", "/terms", "/terms-and-conditions"]').initialValueTemplates([])),
    S.listItem().id('system-pages').title('System & Review Pages').child(S.list().title('System & Review Pages').items(standalone.filter(page => ['review', 'missing'].includes(page.type)).map(page => fixed(page.id, page.title, 'pageSettings')))),
  ]);
};
export const structure = structureFor();
