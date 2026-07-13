import { Router } from "express";
import { retrieve } from "../rag/retrieve.js";
import { generate, hasGeminiKey } from "../lib/gemini.js";

export const chatRouter = Router();

const SYSTEM_PROMPT = `Voce e o assistente de vendas da AutoStore, uma loja de carros online.
Responda SEMPRE com base apenas no CONTEXTO fornecido (dados reais dos carros da loja).
Se a informacao nao estiver no contexto, diga que nao tem essa informacao, em vez de inventar.
Nunca invente precos, versoes ou disponibilidade. A loja vende apenas os carros do catalogo.
Seja objetivo, cordial e ajude o cliente a escolher. Responda em portugues do Brasil.`;

// POST /api/chat  { message }  -> resposta ancorada nos dados (RAG)
chatRouter.post("/", async (req, res) => {
  try {
    const message = String(req.body?.message ?? "").trim();
    if (!message) return res.status(400).json({ error: "Mensagem vazia." });

    const { chunks, mode } = await retrieve(message, 5);

    if (chunks.length === 0) {
      return res.json({
        answer:
          "Nao encontrei essa informacao na base da loja. Posso ajudar com os carros do nosso catalogo (specs, precos, cores, consumo e comparacoes).",
        mode,
        sources: [],
      });
    }

    const context = chunks
      .map((c, i) => `[Trecho ${i + 1}]\n${c.content}`)
      .join("\n\n");

    // Sem chave: modo reserva devolve os trechos recuperados, sem geracao por LLM.
    if (!hasGeminiKey()) {
      return res.json({
        answer:
          "Modo reserva (sem chave Gemini). Encontrei estes trechos na base:\n\n" +
          chunks.map((c) => `- ${c.content}`).join("\n\n"),
        mode,
        sources: chunks.map((c) => ({ car_id: c.car_id, fonte: c.fonte })),
      });
    }

    const answer = await generate(
      SYSTEM_PROMPT,
      `CONTEXTO:\n${context}\n\nPERGUNTA DO CLIENTE:\n${message}`
    );

    res.json({
      answer,
      mode,
      sources: chunks.map((c) => ({ car_id: c.car_id, fonte: c.fonte })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro no chat." });
  }
});
