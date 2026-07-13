import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { pool } from "../lib/db.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(here, "..", "..", "sql", "schema.sql");

async function main() {
  const sql = fs.readFileSync(schemaPath, "utf-8");
  console.log("[schema] aplicando schema.sql...");
  await pool.query(sql);
  console.log("[schema] pronto (tabelas cars, car_chunks, leads).");
  await pool.end();
}

main().catch((err) => {
  console.error("[schema] falhou:", err.message);
  console.error(
    "Dica: confirme DATABASE_URL no .env e que a extensao 'vector' pode ser criada (Supabase: Database > Extensions > vector)."
  );
  process.exit(1);
});
