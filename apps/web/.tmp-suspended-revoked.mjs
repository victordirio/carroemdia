import { readFile } from "node:fs/promises";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { withTenantTransaction } from "./server/database/transactions/tenant-transaction.ts";
const pw=(await readFile("C:/Users/victo/AppData/Local/CarroEmDia/runtime-password.pw","utf8")).trim();
const pool=new Pool({host:"127.0.0.1",port:55432,database:"carroemdia_test",user:"carroemdia_runtime",password:pw,max:5});
const db=drizzle({client:pool});
const userA="11111111-1111-4111-8111-111111111111";
for(const tenant of ["cccccccc-cccc-4ccc-8ccc-cccccccccccc","dddddddd-dddd-4ddd-8ddd-dddddddddddd"]){try{await withTenantTransaction(db,{userId:userA},tenant,async()=>"unexpected"); console.log(tenant+" unexpected");}catch(e){console.log(tenant+" denied="+(e instanceof Error?e.message:String(e)));}}
await pool.end();
