export interface QuoteData {
  name: string; email: string; phone: string; city: string; property: string;
  services: string[]; message: string; measurements: string;
  photos: {name: string; type: string; size: number}[]; formId: string; sourcePath?: string;
}
const services = new Set([
  'Residential: Fade Reduction', 'Residential: Privacy', 'Residential: Heat Control', 'Residential: Anti-glare', 'Residential: Frosted & Opaque', 'Residential: Safety & Security',
  'Commercial: Heat & Solar Control', 'Commercial: Anti-glare', 'Commercial: Anti-graffiti', 'Commercial: Frosted & Decorative', 'Commercial: Safety & Security',
]);
export function validateQuote(input: unknown): QuoteData | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const data = input as Record<string, unknown>;
  for (const [key, max, required] of [['name', 100, true], ['email', 200, true], ['phone', 30, false], ['city', 100, true], ['message', 3000, true], ['measurements', 1000, false]] as const) {
    if (typeof data[key] !== 'string' || (data[key] as string).length > max || (required && !(data[key] as string).trim())) return null;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email as string) || /[\r\n]/.test(data.name as string)) return null;
  if (!['Residential', 'Commercial', 'Both', 'Unsure'].includes(data.property as string)) return null;
  if (!['homepage', 'quote-popup', 'contact'].includes(data.formId as string)) return null;
  if (!Array.isArray(data.services) || data.services.length > services.size || data.services.some(value => !services.has(value))) return null;
  if (!Array.isArray(data.photos) || data.photos.length > 5 || data.photos.some(file => !file || typeof file.name !== 'string' || !file.name.trim() || file.name.length > 255 || /[\u0000-\u001f\\/]/.test(file.name) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || !Number.isInteger(file.size) || file.size <= 0 || file.size > 5 * 1024 * 1024)) return null;
  if (data.sourcePath !== undefined && (typeof data.sourcePath !== 'string' || data.sourcePath.length > 2048 || !/^\/(?!\/)/.test(data.sourcePath))) return null;
  return {
    name: data.name as string, email: data.email as string, phone: data.phone as string,
    city: data.city as string, property: data.property as string, services: data.services as string[],
    message: data.message as string, measurements: data.measurements as string,
    photos: data.photos as QuoteData['photos'], formId: data.formId as string, sourcePath: data.sourcePath as string | undefined,
  };
}
