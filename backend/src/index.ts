import "dotenv/config";
import express from "express";
import cors from "cors";
import { carsRouter } from "./routes/cars.js";
import { leadsRouter } from "./routes/leads.js";
import { chatRouter } from "./routes/chat.js";
import { hasGeminiKey } from "./lib/gemini.js";
import { IMAGES_DIR } from "./lib/paths.js";

const app = express();
app.use(express.json());
app.use(
  cors({ origin: process.env.CORS_ORIGIN?.split(",") ?? "http://localhost:5173" })
);

// Fotos dos carros do pacote de dados: /assets/imagens/toyota_corolla.jpg
app.use("/assets/imagens", express.static(IMAGES_DIR));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: hasGeminiKey(),
    databaseConfigured: Boolean(process.env.DATABASE_URL),
    chatMode: hasGeminiKey() ? "rag-vetorial" : "reserva-lexical",
  });
});

app.use("/api/cars", carsRouter);
app.use("/api/leads", leadsRouter);
app.use("/api/chat", chatRouter);

const port = Number(process.env.PORT ?? 3001);
app.listen(port, () => {
  console.log(`[autostore] backend em http://localhost:${port}`);
  if (!process.env.DATABASE_URL) {
    console.warn("[autostore] DATABASE_URL ausente. Configure o .env.");
  }
  if (!hasGeminiKey()) {
    console.warn(
      "[autostore] GEMINI_API_KEY ausente. Chat em modo reserva (lexical)."
    );
  }
});
