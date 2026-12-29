import { sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Database, Transaction } from '../database.types';

const uuidSchema = z.string().uuid();

export async function withUserTransaction<T>(
  db: Database,
  principal: { userId: string },
  operation: (tx: Transaction) => Promise<T>,
): Promise<T> {
  const userId = uuidSchema.parse(principal.userId);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    return operation(tx);
  });
}
