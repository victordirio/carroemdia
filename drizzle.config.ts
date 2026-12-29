import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './apps/web/server/database/schema/index.ts',
  out: './apps/web/server/database/migrations',
  dbCredentials: {
    url: process.env.DATABASE_MIGRATION_URL ?? '',
  },
});
