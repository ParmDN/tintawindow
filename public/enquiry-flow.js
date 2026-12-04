// Store only non-personal attribution after the API accepts the enquiry.
(() => {
 const key='tint-enquiry-preview-completion';
 const formIds=new Set(['homepage','quote-popup','contact']);
 window.tintEnquiry={
  complete(formId){
   if(!formIds.has(formId))return;
   // Store only attribution, never contact details, message text or photographs.
   try{sessionStorage.setItem(key,JSON.stringify({formId,sourcePath:location.pathname,createdAt:Date.now(),accepted:true}));}catch{}
   location.assign('/thank-you');
  }
 };
})();
