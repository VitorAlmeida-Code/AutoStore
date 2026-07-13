import "dotenv/config";
import { pool } from "../lib/db.js";
import { embed, hasGeminiKey, generate, EMBEDDING_DIM } from "../lib/gemini.js";

/**
 * Diagnostico de setup: checa .env, banco, extensao vector, seed, embeddings e a API
 * do Gemini, em ordem. Roda com `npm run doctor`.
 */

let problemas = 0;

function ok(msg: string) {
  console.log(`  \x1b[32mOK\x1b[0m    ${msg}`);
}
function falha(msg: string, comoResolver: string) {
  problemas++;
  console.log(`  \x1b[31mFALHA\x1b[0m ${msg}`);
  console.log(`        \x1b[33m-> ${comoResolver}\x1b[0m`);
}

async function main() {
  console.log("\nDiagnostico da AutoStore\n" + "=".repeat(46) + "\n");

  console.log("1. Variaveis de ambiente (.env)");
  if (process.env.DATABASE_URL) ok("DATABASE_URL definida");
  else {
    falha("DATABASE_URL ausente", "Copie backend/.env.example para backend/.env e preencha.");
    console.log("\nSem banco nao da pra checar o resto. Parando aqui.\n");
    process.exit(1);
  }
  if (hasGeminiKey()) ok("GEMINI_API_KEY definida");
  else falha("GEMINI_API_KEY ausente", "Pegue a chave em https://aistudio.google.com/apikey e coloque no .env.");

  console.log("\n2. Conexao com o Postgres (Supabase)");
  try {
    await pool.query("select 1");
    ok("conectou no banco");
  } catch (err: any) {
    falha(
      `nao conectou: ${err.message}`,
      "Confira a DATABASE_URL. No Supabase use a Session pooler (porta 5432), nao a conexao direta."
    );
    console.log("");
    process.exit(1);
  }

  console.log("\n3. Extensao pgvector");
  const { rows: ext } = await pool.query("select 1 from pg_extension where extname = 'vector'");
  if (ext.length > 0) ok("extensao vector ativa");
  else falha("extensao vector nao instalada", "Rode: npm run db:schema (ou ative em Database > Extensions no Supabase).");

  console.log("\n4. Tabelas e dados");
  let cars = 0;
  try {
    const r = await pool.query<{ n: string }>("select count(*)::text as n from cars");
    cars = Number(r.rows[0].n);
    if (cars > 0) ok(`${cars} carros no catalogo`);
    else falha("tabela cars vazia", "Rode: npm run db:seed");
  } catch {
    falha("tabela cars nao existe", "Rode: npm run db:schema && npm run db:seed");
  }

  console.log("\n5. Chunks e embeddings (o coracao do RAG)");
  try {
    const r = await pool.query<{ total: string; comvec: string }>(
      "select count(*)::text as total, count(embedding)::text as comvec from car_chunks"
    );
    const total = Number(r.rows[0].total);
    const comVetor = Number(r.rows[0].comvec);

    if (total === 0) {
      falha(
        "nenhum chunk na base: o chat nao tem o que responder",
        "Rode: npm run rag:ingest"
      );
    } else if (comVetor === 0) {
      falha(
        `${total} chunks gravados, mas NENHUM tem embedding`,
        "O ingest rodou sem a chave do Gemini. Com a chave ja no .env, rode de novo: npm run rag:ingest"
      );
    } else if (comVetor < total) {
      falha(
        `${comVetor} de ${total} chunks tem embedding (incompleto)`,
        "O ingest parou no meio. Rode de novo: npm run rag:ingest"
      );
    } else {
      ok(`${total} chunks, todos com embedding`);
    }
  } catch {
    falha("tabela car_chunks nao existe", "Rode: npm run db:schema");
  }

  if (!hasGeminiKey()) {
    resumo();
    await pool.end();
    return;
  }

  console.log("\n6. API do Gemini");
  try {
    const v = await embed("teste de conexao", "RETRIEVAL_QUERY");
    if (v.length === EMBEDDING_DIM) ok(`embeddings respondendo (${v.length} dimensoes)`);
    else
      falha(
        `a API devolveu ${v.length} dimensoes, mas o banco espera ${EMBEDDING_DIM}`,
        `Ajuste EMBEDDING_DIM no .env para ${v.length} e recrie a coluna (a tabela usa vector(${EMBEDDING_DIM})).`
      );
  } catch (err: any) {
    falha(
      `embeddings falharam: ${err.message}`,
      "Chave invalida, sem permissao ou modelo errado. Confira GEMINI_API_KEY e GEMINI_EMBED_MODEL."
    );
  }

  try {
    await generate("Responda apenas: ok", "ok?");
    ok("geracao de texto respondendo");
  } catch (err: any) {
    falha(
      `geracao falhou: ${err.message}`,
      "Confira GEMINI_CHAT_MODEL no .env (o nome do modelo precisa existir na sua conta)."
    );
  }

  resumo();
  await pool.end();
}

function resumo() {
  console.log("\n" + "=".repeat(46));
  if (problemas === 0) {
    console.log("\x1b[32mTudo certo. O chat deve responder com RAG vetorial.\x1b[0m\n");
  } else {
    console.log(
      `\x1b[31m${problemas} problema(s) encontrado(s).\x1b[0m Resolva as linhas em amarelo, de cima pra baixo, e rode de novo.\n`
    );
  }
}

main().catch(async (err) => {
  console.error("\nDiagnostico quebrou:", err.message, "\n");
  await pool.end();
  process.exit(1);
});
