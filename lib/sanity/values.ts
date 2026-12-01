/** Missing/null use the fallback. Empty strings, false, zero and arrays are deliberate values. */
export function withFallback<T>(fallback: T, value: unknown): T {
  if (value === undefined || value === null) return fallback;
  if (Array.isArray(value) || typeof value !== 'object' || !fallback || typeof fallback !== 'object' || Array.isArray(fallback)) return value as T;
  const result = {...fallback} as Record<string, unknown>;
  for (const [key, child] of Object.entries(value)) result[key] = withFallback(result[key], child);
  return result as T;
}
