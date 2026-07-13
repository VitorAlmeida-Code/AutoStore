import "dotenv/config";

const API_BASE = "https://generativelanguage.googleapis.com/v1beta";

const CHAT_MODEL = process.env.GEMINI_CHAT_MODEL ?? "gemini-3.1-flash-lite";
const EMBED_MODEL = process.env.GEMINI_EMBED_MODEL ?? "gemini-embedding-001";
export const EMBEDDING_DIM = Number(process.env.EMBEDDING_DIM ?? 768);

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

function keyOrThrow(): string {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("GEMINI_API_KEY nao configurada.");
  return key;
}

type TaskType = "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY";

/** Gera o embedding de um texto. Use RETRIEVAL_DOCUMENT ao indexar e RETRIEVAL_QUERY nas perguntas. */
export async function embed(text: string, taskType: TaskType): Promise<number[]> {
  const key = keyOrThrow();
  const res = await fetch(
    `${API_BASE}/models/${EMBED_MODEL}:embedContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: `models/${EMBED_MODEL}`,
        content: { parts: [{ text }] },
        taskType,
        outputDimensionality: EMBEDDING_DIM,
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini embed falhou (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as { embedding?: { values?: number[] } };
  const values = data.embedding?.values;
  if (!values) throw new Error("Resposta de embedding sem valores.");
  return values;
}

/** Gera uma resposta de texto ancorada no contexto (system + pergunta do usuario). */
export async function generate(
  systemInstruction: string,
  userMessage: string
): Promise<string> {
  const key = keyOrThrow();
  const res = await fetch(
    `${API_BASE}/models/${CHAT_MODEL}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: "user", parts: [{ text: userMessage }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 800 },
      }),
    }
  );
  if (!res.ok) {
    throw new Error(`Gemini generate falhou (${res.status}): ${await res.text()}`);
  }
  const data = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("");
  if (!text) throw new Error("Resposta de geracao vazia.");
  return text.trim();
}
