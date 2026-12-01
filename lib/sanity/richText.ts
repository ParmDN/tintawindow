/** Reference projections stay public; never project tokens or submissions. */
export const referenceProjection = 'reference->{_type,path,"slug":slug.current,audience,publishedAt}';
const marks = 'markDefs[]{...,' + referenceProjection + '}';
export const richTextProjection = '[]{...,' + marks + ',body[]{...,' + marks + '},transcript[]{...,' + marks + '}}';
export const relatedLinksProjection = '"relatedLinks":relatedLinks[]->[_type in ["pageSettings","service","location","blogPost"] && (_type != "blogPost" || defined(publishedAt) && dateTime(publishedAt) <= dateTime(now()))]{_id,_type,title,path,"slug":slug.current,audience}';
