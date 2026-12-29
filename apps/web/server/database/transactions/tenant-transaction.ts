import { sql } from 'drizzle-orm';
import { z } from 'zod';
import type { Database, Transaction } from '../database.types';

const uuidSchema = z.string().uuid();

export async function withTenantTransaction<T>(
  db: Database,
  principal: { userId: string },
  workshopId: string,
  operation: (tx: Transaction) => Promise<T>,
): Promise<T> {
  const userId = uuidSchema.parse(principal.userId);
  const tenantId = uuidSchema.parse(workshopId);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('app.user_id', ${userId}, true)`);
    const result = await tx.execute(sql`
      select id
      from workshop_memberships
      where workshop_id = ${tenantId}::uuid
        and user_id = ${userId}::uuid
        and status = 'ACTIVE'
        and revoked_at is null
      for update
    `);
    if (result.length !== 1) {
      throw new Error('Active workshop membership not found');
    }
    await tx.execute(sql`select set_config('app.tenant_id', ${tenantId}, true)`);
    return operation(tx);
  });
}
