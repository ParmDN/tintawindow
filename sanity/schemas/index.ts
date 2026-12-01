import {objectTypes} from './objects';
import {globalContent} from './globalContent';
import {pageSettings, pageSection} from './pages';
import {blogTypes} from './blog';
import {formSubmission} from './formSubmission';
import {embeddedContentTypes} from './embeddedContent';
import {analyticsSettings} from './analytics';
import {collectionSection, service, location} from './collections';
// Append new schema modules here; keep existing registration order stable.
export const schemaTypes = [...objectTypes, globalContent, pageSettings, pageSection, ...blogTypes, formSubmission, collectionSection, service, location, analyticsSettings, ...embeddedContentTypes];
