import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool, type PoolConfig } from 'pg';
import { z } from 'zod';
import * as schema from './schema';

const databaseConfigSchema = z.object({
  databaseUrl: z.string().url(),
});

const globalDatabase = globalThis as typeof globalThis & {
  carroemdiaDatabasePool?: Pool;
};

export function createDatabase(databaseUrl: string) {
  const { databaseUrl: validatedUrl } = databaseConfigSchema.parse({ databaseUrl });
  if (!globalDatabase.carroemdiaDatabasePool) {
    const config: PoolConfig = {
      connectionString: validatedUrl,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    };
    globalDatabase.carroemdiaDatabasePool = new Pool(config);
  }
  return drizzle({ client: globalDatabase.carroemdiaDatabasePool, schema });
}

