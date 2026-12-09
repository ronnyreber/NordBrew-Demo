import { Pool } from "pg";

// One pool per process. Next.js reloads modules in development, so the pool is
// cached on globalThis to avoid opening a new pool on every hot reload.
const globalForPool = globalThis as unknown as { nordbrewPool?: Pool };

export function pool(): Pool {
  if (!globalForPool.nordbrewPool) {
    globalForPool.nordbrewPool = new Pool({
      host: process.env.POSTGRES_HOST ?? "localhost",
      port: Number(process.env.POSTGRES_PORT ?? 5432),
      database: process.env.POSTGRES_DB ?? "nordbrew",
      user: process.env.POSTGRES_USER ?? "nordbrew",
      password: process.env.POSTGRES_PASSWORD ?? "REDACTED_LOCAL_PASSWORD",
      max: 5,
      connectionTimeoutMillis: 3000,
    });
  }
  return globalForPool.nordbrewPool;
}

export async function query<T extends Record<string, unknown>>(
  text: string,
  values: unknown[] = [],
): Promise<T[]> {
  const result = await pool().query(text, values);
  return result.rows as T[];
}
