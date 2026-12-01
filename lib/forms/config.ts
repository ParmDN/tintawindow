/** One entry per distinct audited form, independent of its three placements. */
export const FORMS = [{id: 'quote', title: 'Window film quote enquiry'}] as const;
export type FormType = typeof FORMS[number]['id'];
