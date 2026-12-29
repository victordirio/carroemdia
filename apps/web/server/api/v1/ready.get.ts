import { sql } from 'drizzle-orm';
import { getDatabase } from '~~/server/database/database.module';

defineRouteMeta({
  openAPI: {
    tags: ['Health'],
    responses: { 200: { description: 'Database ready.' }, 503: { description: 'Database unavailable.' } },
  },
});

export default defineEventHandler(async (event) => {
  try {
    await getDatabase().execute(sql`select 1`);
    setResponseStatus(event, 200);
    return { status: 'ready' };
  } catch (error) {
    console.error('Database readiness check failed', { error });
    setResponseStatus(event, 503);
    return { status: 'unavailable' };
  }
});
