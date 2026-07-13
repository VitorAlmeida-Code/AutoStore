import { query } from "../lib/db.js";
import { embed, hasGeminiKey } from "../lib/gemini.js";

export interface RetrievedChunk {
  content: string;
  car_id: number | null;
  fonte: string | null;
  score: number;
}

/** Busca vetorial (dense retrieval) por similaridade de cosseno no pgvector. */
async function retrieveVector(question: string, k: number): Promise<RetrievedChunk[]> {
  const qvec = await embed(question, "RETRIEVAL_QUERY");
  const vecLiteral = `[${qvec.join(",")}]`;
  const { rows } = await query<RetrievedChunk>(
    `select content, car_id, fonte,
            1 - (embedding <=> $1::vector) as score
     from car_chunks
     where embedding is not null
     order by embedding <=> $1::vector
     limit $2`,
    [vecLiteral, k]
  );
  return rows;
}

/** Reserva lexical: ranqueia os chunks por sobreposicao de termos (sem chave Gemini). */
async function retrieveLexical(question: string, k: number): Promise<RetrievedChunk[]> {
  const { rows } = await query<{ content: string; car_id: number | null; fonte: string | null }>(
    "select content, car_id, fonte from car_chunks"
  );
  const terms = normalize(question)
    .split(/\s+/)
    .filter((t) => t.length > 2);

  const scored = rows.map((r) => {
    const text = normalize(r.content);
    let score = 0;
    for (const t of terms) if (text.includes(t)) score += 1;
    return { ...r, score };
  });

  return scored
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export interface RetrieveResult {
  chunks: RetrievedChunk[];
  mode: "vector" | "lexical";
}

/** Recupera os k chunks mais relevantes. Usa busca vetorial se houver chave, senao lexical. */
export async function retrieve(question: string, k = 5): Promise<RetrieveResult> {
  if (hasGeminiKey()) {
    try {
      const chunks = await retrieveVector(question, k);
      if (chunks.length > 0) return { chunks, mode: "vector" };
      // Zero resultados com a chave presente quase sempre significa base sem
      // embeddings (ingest nunca rodou com a chave), nao pergunta sem resposta.
      console.warn(
        "[retrieve] busca vetorial voltou vazia. Os chunks provavelmente estao sem embedding. " +
          "Rode 'npm run rag:ingest' com a GEMINI_API_KEY no .env (ou 'npm run doctor' pra diagnosticar)."
      );
    } catch (err) {
      console.error("[retrieve] busca vetorial falhou, caindo pra lexical:", err);
    }
  }
  return { chunks: await retrieveLexical(question, k), mode: "lexical" };
}
