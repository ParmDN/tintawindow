import {defineCliConfig} from 'sanity/cli';
import {loadEnv} from '@sanity/cli';
import {resolveSanityEnvironment, type PublicSanityEnvironment} from './sanity/environment';

// Sanity 3 uses Vite and exposes SANITY_STUDIO_* by default, not NEXT_PUBLIC_*.
// Explicitly define only these public identifiers. Never expose all process.env.
const publicNames = [
  'NEXT_PUBLIC_SANITY_PROJECT_ID', 'NEXT_PUBLIC_SANITY_DATASET',
  'SANITY_STUDIO_SUBMISSIONS_DATASET', 'SANITY_STUDIO_PROJECT_ID',
  'SANITY_STUDIO_DATASET', 'SANITY_SUBMISSIONS_DATASET',
] as const;
const readPublicEnvironment = (mode: string) => loadEnv(mode, process.cwd(), [...publicNames]) as PublicSanityEnvironment;
const mode = process.env.NODE_ENV === 'production' || process.argv.some(arg => ['build', 'deploy'].includes(arg)) ? 'production' : 'development';
const publicEnvironment = readPublicEnvironment(mode);
// Also support Node-side CLI configuration consumers; do not modify env files.
for (const name of publicNames) if (process.env[name] === undefined && publicEnvironment[name] !== undefined) process.env[name] = publicEnvironment[name];
const api = resolveSanityEnvironment(publicEnvironment);

export default defineCliConfig({
  api: {projectId: api.projectId || undefined, dataset: api.contentDataset},
  vite: (config, {mode}) => {
    const env = readPublicEnvironment(mode);
    return {...config, define: {
      ...config.define,
      ...Object.fromEntries(publicNames.map(name => ['process.env.' + name, JSON.stringify(env[name] || '')])),
    }};
  },
});
