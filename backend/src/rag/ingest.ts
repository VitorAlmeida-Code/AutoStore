import "dotenv/config";
import fs from "node:fs";
import { pool } from "../lib/db.js";
import { RAG_CORPUS_MD } from "../lib/paths.js";
import { embed, hasGeminiKey } from "../lib/gemini.js";

function normalize(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

interface CarRow {
  id: number;
  montadora: string;
  modelo: string;
  categoria: string | null;
  ano: number | null;
  motor: string | null;
  potencia_cv: string | null;
  cambio: string | null;
  consumo: string | null;
  preco_a_partir_rs: number | null;
  cores: string | null;
  itens: string | null;
  descricao: string | null;
}

interface Chunk {
  car_id: number | null;
  fonte: string;
  content: string;
}

/** Chunk estruturado a partir dos campos do catalogo (fonte objetiva para o RAG). */
function fichaChunk(c: CarRow): Chunk {
  const preco = c.preco_a_partir_rs
    ? `R$ ${c.preco_a_partir_rs.toLocaleString("pt-BR")}`
    : "nao informado";
  const content = [
    `${c.montadora} ${c.modelo} (${c.categoria ?? "-"}), ano ${c.ano ?? "-"}.`,
    `Motor: ${c.motor ?? "-"}. Potencia: ${c.potencia_cv ?? "-"} cv. Cambio: ${c.cambio ?? "-"}.`,
    `Consumo: ${c.consumo ?? "-"}. Preco a partir de: ${preco}.`,
    `Cores disponiveis: ${c.cores ?? "-"}.`,
    `Itens de serie: ${c.itens ?? "-"}.`,
    `Descricao: ${c.descricao ?? "-"}.`,
  ].join(" ");
  return { car_id: c.id, fonte: "catalogo", content };
}

/** Quebra o corpus enriquecido (.md) em secoes por titulo "## " e casa cada uma com um carro. */
function corpusChunks(md: string, cars: CarRow[]): Chunk[] {
  const sections = md.split(/\n(?=## )/g);
  const chunks: Chunk[] = [];
  for (const section of sections) {
    const heading = section.match(/^##\s+(.+)$/m)?.[1]?.trim() ?? "";
    const body = section.trim();
    if (body.length < 40) continue;
    const nHead = normalize(heading);
    const car = cars.find(
      (c) => nHead.includes(normalize(c.modelo)) && nHead.includes(normalize(c.montadora))
    );
    chunks.push({
      car_id: car?.id ?? null,
      fonte: "base_tecnica",
      content: body.slice(0, 2500),
    });
  }
  return chunks;
}

async function main() {
  const { rows: cars } = await pool.query<CarRow>("select * from cars order by id");
  if (cars.length === 0) {
    console.error("[ingest] nenhum carro na base. Rode o seed antes (npm run db:seed).");
    process.exit(1);
  }

  const chunks: Chunk[] = cars.map(fichaChunk);
  if (fs.existsSync(RAG_CORPUS_MD)) {
    const md = fs.readFileSync(RAG_CORPUS_MD, "utf-8");
    chunks.push(...corpusChunks(md, cars));
  } else {
    console.warn("[ingest] corpus .md nao encontrado; usando so as fichas do catalogo.");
  }

  console.log(`[ingest] regravando ${chunks.length} chunks...`);
  await pool.query("delete from car_chunks");
  for (const ch of chunks) {
    await pool.query(
      "insert into car_chunks (car_id, fonte, content) values ($1, $2, $3)",
      [ch.car_id, ch.fonte, ch.content]
    );
  }

  if (!hasGeminiKey()) {
    console.warn(
      "[ingest] GEMINI_API_KEY ausente: chunks gravados SEM embeddings. " +
        "O chat roda em modo reserva (lexical). Rode 'npm run rag:ingest' de novo com a chave para gerar os embeddings."
    );
    await pool.end();
    return;
  }

  // Gera embeddings uma vez e reutiliza (evita consumo desnecessario da API).
  const { rows: pending } = await pool.query<{ id: number; content: string }>(
    "select id, content from car_chunks where embedding is null"
  );
  console.log(`[ingest] gerando embeddings de ${pending.length} chunks com Gemini...`);
  let done = 0;
  for (const row of pending) {
    const vec = await embed(row.content, "RETRIEVAL_DOCUMENT");
    await pool.query("update car_chunks set embedding = $1::vector where id = $2", [
      `[${vec.join(",")}]`,
      row.id,
    ]);
    done++;
    if (done % 5 === 0) console.log(`[ingest]   ${done}/${pending.length}`);
  }
  console.log(`[ingest] pronto. ${done} embeddings gerados.`);
  await pool.end();
}

main().catch((err) => {
  console.error("[ingest] falhou:", err.message);
  process.exit(1);
});
