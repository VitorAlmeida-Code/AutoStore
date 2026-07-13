import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.warn(
    "[db] DATABASE_URL nao definida. Configure o .env antes de rodar (veja .env.example)."
  );
}

// Supabase e a maioria dos Postgres gerenciados exigem SSL.
const needsSsl = /supabase\.co|neon\.tech|render\.com|amazonaws\.com/.test(
  process.env.DATABASE_URL ?? ""
);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
});

export async function query<T extends pg.QueryResultRow = any>(
  text: string,
  params?: unknown[]
): Promise<pg.QueryResult<T>> {
  return pool.query<T>(text, params as any[]);
}
