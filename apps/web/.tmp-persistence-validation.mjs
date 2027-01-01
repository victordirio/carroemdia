import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { sql } from 'drizzle-orm';
import { withTenantTransaction } from './server/database/transactions/tenant-transaction.ts';
import { withUserTransaction } from './server/database/transactions/user-transaction.ts';

const password = (await readFile('C:/Users/victo/AppData/Local/CarroEmDia/runtime-password.pw', 'utf8')).trim();
const pool = new Pool({ host: '127.0.0.1', port: 55432, database: 'carroemdia_test', user: 'carroemdia_runtime', password, max: 5 });
const db = drizzle({ client: pool });
const userA = '11111111-1111-4111-8111-111111111111';
const userB = '22222222-2222-4222-8222-222222222222';
const tenantA = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const tenantB = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const results = {};

results.commit = await withTenantTransaction(db, { userId: userA }, tenantA, async (tx) => {
  await tx.execute(sql`insert into persistence_test.transaction_probe(tenant_id,marker) values (${tenantA}::uuid,'commit-a')`);
  const row = await tx.execute(sql`select current_user,current_setting('app.user_id',true) as user_id,current_setting('app.tenant_id',true) as tenant_id,pg_backend_pid() as pid`);
  return row.rows[0];
});

results.rollback = await (async () => {
  try {
    await withTenantTransaction(db, { userId: userA }, tenantA, async (tx) => {
      await tx.execute(sql`insert into persistence_test.transaction_probe(tenant_id,marker) values (${tenantA}::uuid,'rollback-a')`);
      throw new Error('controlled rollback');
    });
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
})();

results.crossTenantAuth = await (async () => {
  try {
    await withTenantTransaction(db, { userId: userA }, tenantB, async () => 'unexpected');
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
})();

results.missingContext = await withUserTransaction(db, { userId: userA }, async (tx) => {
  const row = await tx.execute(sql`select current_setting('app.user_id',true) as user_id,current_setting('app.tenant_id',true) as tenant_id`);
  return row.rows[0];
});

results.sequential = [];
for (const [userId, tenantId, marker] of [[userA, tenantA, 'seq-a'], [userB, tenantB, 'seq-b'], [userA, tenantA, 'seq-a-2']]) {
  results.sequential.push(await withTenantTransaction(db, { userId }, tenantId, async (tx) => {
    await tx.execute(sql`insert into persistence_test.transaction_probe(tenant_id,marker) values (${tenantId}::uuid,${marker})`);
    const row = await tx.execute(sql`select current_setting('app.user_id',true) as user_id,current_setting('app.tenant_id',true) as tenant_id,pg_backend_pid() as pid`);
    return row.rows[0];
  }));
}

results.concurrent = await Promise.all(Array.from({ length: 20 }, (_, index) => {
  const userId = index % 2 === 0 ? userA : userB;
  const tenantId = index % 2 === 0 ? tenantA : tenantB;
  return withTenantTransaction(db, { userId }, tenantId, async (tx) => {
    await tx.execute(sql`insert into persistence_test.transaction_probe(tenant_id,marker) values (${tenantId}::uuid,${`concurrent-${index}`})`);
    const row = await tx.execute(sql`select current_setting('app.user_id',true) as user_id,current_setting('app.tenant_id',true) as tenant_id,pg_backend_pid() as pid`);
    return row.rows[0];
  });
}));

const persisted = await pool.query("select marker,tenant_id from persistence_test.transaction_probe where marker in ('commit-a','rollback-a','seq-a','seq-b','seq-a-2') or marker like 'concurrent-%' order by marker");
results.persisted = persisted.rows;
console.log(JSON.stringify(results, null, 2));
await pool.end();
