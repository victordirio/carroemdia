import { createDatabase } from './client';

export function getDatabase() {
  const databaseUrl = useRuntimeConfig().databaseUrl;
  if (!databaseUrl) {
    throw new Error('NUXT_DATABASE_URL is not configured');
  }
  return createDatabase(databaseUrl);
}
