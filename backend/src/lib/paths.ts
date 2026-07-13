import { fileURLToPath } from "node:url";
import path from "node:path";

// .../backend/src/lib/paths.ts  ->  raiz do projeto = quatro niveis acima
const here = path.dirname(fileURLToPath(import.meta.url));
export const PROJECT_ROOT = path.resolve(here, "..", "..", "..");
export const DATA_DIR = path.join(PROJECT_ROOT, "pacote-dados", "assets");
export const IMAGES_DIR = path.join(DATA_DIR, "imagens");
export const CATALOG_JSON = path.join(DATA_DIR, "carros_catalogo.json");
export const RAG_CORPUS_MD = path.join(
  DATA_DIR,
  "enriquecidos",
  "RAG-AutoStore_Base_Tecnica.enriched.md"
);
