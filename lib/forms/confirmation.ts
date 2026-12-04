export const enquiryReceiptKey = 'tint-enquiry-preview-completion';
const formIds = new Set(['homepage', 'quote-popup', 'contact']);

/** Only non-personal attribution is kept between submission and confirmation. */
export function parseEnquiryReceipt(raw: string | null, now = Date.now()) {
  try {
    const receipt = JSON.parse(raw || 'null');
    if (!receipt || receipt.accepted !== true || !formIds.has(receipt.formId) ||
      typeof receipt.createdAt !== 'number' || !Number.isFinite(receipt.createdAt) ||
      now - receipt.createdAt < 0 || now - receipt.createdAt > 30 * 60 * 1000 ||
      typeof receipt.sourcePath !== 'string' || !/^\/(?!\/)[a-z0-9\-/]*$/.test(receipt.sourcePath)) return null;
    return {formId: receipt.formId as string, sourcePath: receipt.sourcePath as string};
  } catch { return null; }
}
