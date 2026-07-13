import "dotenv/config";
import fs from "node:fs";
import { pool } from "../lib/db.js";
import { CATALOG_JSON } from "../lib/paths.js";

function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

interface RawCar {
  id: number;
  montadora: string;
  modelo: string;
  categoria?: string;
  ano?: number;
  motor?: string;
  potencia_cv?: string;
  cambio?: string;
  consumo?: string;
  preco_a_partir_rs?: number;
  preco_obs?: string;
  cores?: string;
  itens?: string;
  desc?: string;
  imagem_arquivo?: string;
  imagens?: string[];
  foto_referencia?: string;
}

async function main() {
  const cars: RawCar[] = JSON.parse(fs.readFileSync(CATALOG_JSON, "utf-8"));
  console.log(`[seed] carregando ${cars.length} carros do dataset...`);

  for (const c of cars) {
    const slug = slugify(`${c.montadora}-${c.modelo}`);
    await pool.query(
      `insert into cars
        (id, slug, montadora, modelo, categoria, ano, motor, potencia_cv, cambio,
         consumo, preco_a_partir_rs, preco_obs, cores, itens, descricao,
         imagem_arquivo, imagens, foto_referencia)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
       on conflict (id) do update set
         slug=excluded.slug, montadora=excluded.montadora, modelo=excluded.modelo,
         categoria=excluded.categoria, ano=excluded.ano, motor=excluded.motor,
         potencia_cv=excluded.potencia_cv, cambio=excluded.cambio, consumo=excluded.consumo,
         preco_a_partir_rs=excluded.preco_a_partir_rs, preco_obs=excluded.preco_obs,
         cores=excluded.cores, itens=excluded.itens, descricao=excluded.descricao,
         imagem_arquivo=excluded.imagem_arquivo, imagens=excluded.imagens,
         foto_referencia=excluded.foto_referencia, updated_at=now()`,
      [
        c.id, slug, c.montadora, c.modelo, c.categoria ?? null, c.ano ?? null,
        c.motor ?? null, c.potencia_cv ?? null, c.cambio ?? null, c.consumo ?? null,
        c.preco_a_partir_rs ?? null, c.preco_obs ?? null, c.cores ?? null,
        c.itens ?? null, c.desc ?? null, c.imagem_arquivo ?? null,
        JSON.stringify(c.imagens ?? []), c.foto_referencia ?? null,
      ]
    );
  }

  const { rows } = await pool.query<{ count: string }>("select count(*) from cars");
  console.log(`[seed] pronto. ${rows[0].count} carros na base.`);
  await pool.end();
}

main().catch((err) => {
  console.error("[seed] falhou:", err.message);
  process.exit(1);
});
