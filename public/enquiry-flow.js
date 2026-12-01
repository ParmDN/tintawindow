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
 const page=document.querySelector('[data-enquiry-confirmation]');
 if(!page)return;
 let receipt;
 try{const raw=sessionStorage.getItem(key);sessionStorage.removeItem(key);receipt=JSON.parse(raw);}catch{}
 if(!receipt||receipt.accepted!==true||!formIds.has(receipt.formId)||typeof receipt.createdAt!=='number'||Date.now()-receipt.createdAt<0||Date.now()-receipt.createdAt>30*60*1000||typeof receipt.sourcePath!=='string'||!/^\/(?!\/)[a-z0-9\-/]*$/.test(receipt.sourcePath))return;
 let confirmation={};
 try{confirmation=JSON.parse(document.getElementById('cms-confirmation')?.textContent||'{}');}catch{}
 page.querySelector('h1').textContent=confirmation.heading??'Thank you for your enquiry.';
 const message=page.querySelector('[data-confirmation-message]'),rich=document.getElementById('cms-confirmation-rich');
 if(rich?.content?.childNodes.length)message.replaceChildren(rich.content.cloneNode(true));
 else message.textContent=confirmation.message??'Your enquiry has been sent to our team.';
 const note=page.querySelector('.thank-you-note p');
 if(note?.textContent==='Online sending is not available yet. No enquiry or photographs have been sent. Please call or email us to request your quote.')note.textContent='Your enquiry and any attached photos have been recorded for our team.';
 // Consumed once: refresh, back/forward and direct visits do not emit another event.
 window.dataLayer=window.dataLayer||[];
 window.dataLayer.push({event:'enquiry_preview_complete',form_id:receipt.formId,form_source_path:receipt.sourcePath,submission_mode:'preview'});
})();
