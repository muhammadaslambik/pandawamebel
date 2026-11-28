import { neon } from "@neondatabase/serverless";
import type { Env } from "./env";

// Helper query: selalu pakai parameter ($1, $2, ...) agar aman dari SQL injection
export function getDb(env: Env) {
  const sql: any = neon(env.DATABASE_URL);
  // neon v1.x memakai sql.query(); v0.10.x memakai sql(teks, parameter)
  const run = typeof sql.query === "function" ? sql.query.bind(sql) : sql;
  return async <T = Record<string, any>>(text: string, params: any[] = []): Promise<T[]> => {
    const rows = await run(text, params);
    return rows as T[];
  };
}
export type Db = ReturnType<typeof getDb>;