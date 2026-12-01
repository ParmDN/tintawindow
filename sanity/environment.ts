/** Public identifiers only. Never add tokens or other secrets to this module. */
export interface PublicSanityEnvironment {
  NEXT_PUBLIC_SANITY_PROJECT_ID?: string;
  NEXT_PUBLIC_SANITY_DATASET?: string;
  SANITY_STUDIO_SUBMISSIONS_DATASET?: string;
  /** Read-only compatibility aliases for existing deployments. */
  SANITY_STUDIO_PROJECT_ID?: string;
  SANITY_STUDIO_DATASET?: string;
  SANITY_SUBMISSIONS_DATASET?: string;
}

export function resolveSanityEnvironment(env: PublicSanityEnvironment) {
  const projectId = env.NEXT_PUBLIC_SANITY_PROJECT_ID?.trim() || env.SANITY_STUDIO_PROJECT_ID?.trim() || '';
  const contentDataset = env.NEXT_PUBLIC_SANITY_DATASET?.trim() || env.SANITY_STUDIO_DATASET?.trim() || 'production';
  const requestedSubmissions = env.SANITY_STUDIO_SUBMISSIONS_DATASET?.trim() || env.SANITY_SUBMISSIONS_DATASET?.trim() || '';
  const submissionsDataset = requestedSubmissions && requestedSubmissions !== contentDataset && /^[a-z0-9][a-z0-9_-]*$/.test(requestedSubmissions)
    ? requestedSubmissions : null;
  return {projectId, contentDataset, submissionsDataset};
}

export const getSanityEnvironment = () => resolveSanityEnvironment({
  NEXT_PUBLIC_SANITY_PROJECT_ID: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  NEXT_PUBLIC_SANITY_DATASET: process.env.NEXT_PUBLIC_SANITY_DATASET,
  SANITY_STUDIO_SUBMISSIONS_DATASET: process.env.SANITY_STUDIO_SUBMISSIONS_DATASET,
  SANITY_STUDIO_PROJECT_ID: process.env.SANITY_STUDIO_PROJECT_ID,
  SANITY_STUDIO_DATASET: process.env.SANITY_STUDIO_DATASET,
  SANITY_SUBMISSIONS_DATASET: process.env.SANITY_SUBMISSIONS_DATASET,
});
export const sanityEnvironment = getSanityEnvironment();
