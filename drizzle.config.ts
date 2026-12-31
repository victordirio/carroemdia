import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

const cwd = process.cwd().replaceAll('\\', '/');
const isWebWorkspace = cwd.endsWith('/apps/web');
const schema = isWebWorkspace
  ? './server/database/schema/index.ts'
  : './apps/web/server/database/schema/index.ts';
const out = isWebWorkspace
  ? './server/database/migrations'
  : './apps/web/server/database/migrations';

export default defineConfig({
  dialect: 'postgresql',
  schema,
  out,
  dbCredentials: {
    url: process.env.DATABASE_MIGRATION_URL ?? '',
  },
});
