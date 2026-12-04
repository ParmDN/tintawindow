import {pageReferenceProjection} from './routes';
import {richTextProjection, relatedLinksProjection} from './richText';
export const pageQuery = `*[_id in $ids && _type in ["pageSettings", "pageSection"]]{
  _id,title,path,seo,content,outlineLabels,globalId,variant,copy[]{...,textRich${richTextProjection}},links[]{...,${pageReferenceProjection}},images,attributes,items[]{...,links[]{...,${pageReferenceProjection}}},${relatedLinksProjection}
}`;
export const globalsQuery = `*[_type in ["globalContent", "analyticsSettings"]]{
  _id,title,seo,regions[]{...,links[]{...,${pageReferenceProjection}},items[]{...,links[]{...,${pageReferenceProjection}}}},phone,email,facebook,instagram,siteUrl,siteName,logo,favicon,hours,hoursRich${richTextProjection},excludedPaths,messages,submitLabel,submittingLabel,submitError,confirmation,testimonials,customerLogos,structuredData,schemaMarkup,googleSiteVerification,customHeadCode,customBodyCode,provider,measurementId,containerId
}`;
