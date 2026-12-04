'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import {enquiryReceiptKey, parseEnquiryReceipt} from '../../lib/forms/confirmation';

/** Read the receipt after hydration so React owns the confirmation text. */
export function EnquiryConfirmation({children, received}: {children: ReactNode; received: ReactNode}) {
  const [accepted, setAccepted] = useState(false);
  const handled = useRef(false);
  useEffect(() => {
    if (handled.current) return;
    handled.current = true;
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(enquiryReceiptKey);
      sessionStorage.removeItem(enquiryReceiptKey);
    } catch { /* Storage may be disabled; keep the neutral direct-visit message. */ }
    const receipt = parseEnquiryReceipt(raw);
    if (!receipt) return;
    setAccepted(true);
    // Preserve the existing analytics event; consume the receipt only once.
    const tracking = window as Window & {dataLayer?: Record<string, unknown>[]};
    tracking.dataLayer = tracking.dataLayer || [];
    tracking.dataLayer.push({event: 'enquiry_preview_complete', form_id: receipt.formId, form_source_path: receipt.sourcePath, submission_mode: 'live'});
  }, []);
  return accepted ? received : children;
}
