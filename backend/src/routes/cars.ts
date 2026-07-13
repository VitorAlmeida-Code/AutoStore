import { Router } from "express";
import { query } from "../lib/db.js";

export const carsRouter = Router();

// GET /api/cars  -> lista com busca (?q=) e filtros (?categoria=, ?precoMax=, ?montadora=)
carsRouter.get("/", async (req, res) => {
  try {
    const { q, categoria, montadora, precoMin, precoMax } = req.query;
    const where: string[] = [];
    const params: unknown[] = [];

    if (q) {
      params.push(`%${String(q).toLowerCase()}%`);
      where.push(
        `(lower(modelo) like $${params.length} or lower(montadora) like $${params.length} or lower(descricao) like $${params.length} or lower(categoria) like $${params.length})`
      );
    }
    if (categoria) {
      params.push(String(categoria));
      where.push(`categoria = $${params.length}`);
    }
    if (montadora) {
      params.push(String(montadora));
      where.push(`montadora = $${params.length}`);
    }
    if (precoMin) {
      params.push(Number(precoMin));
      where.push(`preco_a_partir_rs >= $${params.length}`);
    }
    if (precoMax) {
      params.push(Number(precoMax));
      where.push(`preco_a_partir_rs <= $${params.length}`);
    }

    const sql = `select * from cars ${
      where.length ? "where " + where.join(" and ") : ""
    } order by preco_a_partir_rs asc`;
    const { rows } = await query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao listar carros." });
  }
});

// GET /api/cars/facets -> valores para os filtros (categorias, montadoras, faixa de preco)
carsRouter.get("/facets", async (_req, res) => {
  try {
    const cats = await query<{ categoria: string }>(
      "select distinct categoria from cars where categoria is not null order by categoria"
    );
    const marcas = await query<{ montadora: string }>(
      "select distinct montadora from cars order by montadora"
    );
    const faixa = await query<{ min: number; max: number }>(
      "select min(preco_a_partir_rs) as min, max(preco_a_partir_rs) as max from cars"
    );
    res.json({
      categorias: cats.rows.map((r) => r.categoria),
      montadoras: marcas.rows.map((r) => r.montadora),
      precoMin: faixa.rows[0]?.min ?? 0,
      precoMax: faixa.rows[0]?.max ?? 0,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao carregar filtros." });
  }
});

// GET /api/cars/:idOrSlug -> detalhe
carsRouter.get("/:idOrSlug", async (req, res) => {
  try {
    const { idOrSlug } = req.params;
    const isId = /^\d+$/.test(idOrSlug);
    const { rows } = await query(
      `select * from cars where ${isId ? "id = $1" : "slug = $1"}`,
      [isId ? Number(idOrSlug) : idOrSlug]
    );
    if (!rows[0]) return res.status(404).json({ error: "Carro nao encontrado." });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar carro." });
  }
});

const CAR_FIELDS = [
  "slug", "montadora", "modelo", "categoria", "ano", "motor", "potencia_cv",
  "cambio", "consumo", "preco_a_partir_rs", "preco_obs", "cores", "itens",
  "descricao", "imagem_arquivo", "imagens", "foto_referencia",
] as const;

// POST /api/cars -> cria
carsRouter.post("/", async (req, res) => {
  try {
    const body = req.body ?? {};
    if (!body.modelo || !body.montadora) {
      return res.status(400).json({ error: "modelo e montadora sao obrigatorios." });
    }
    const idRow = await query<{ next: number }>(
      "select coalesce(max(id), 0) + 1 as next from cars"
    );
    const id = idRow.rows[0].next;
    const slug =
      body.slug ??
      `${body.montadora}-${body.modelo}`
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    const cols = ["id", ...CAR_FIELDS];
    const values = [
      id,
      slug,
      body.montadora, body.modelo, body.categoria ?? null, body.ano ?? null,
      body.motor ?? null, body.potencia_cv ?? null, body.cambio ?? null,
      body.consumo ?? null, body.preco_a_partir_rs ?? null, body.preco_obs ?? null,
      body.cores ?? null, body.itens ?? null, body.descricao ?? null,
      body.imagem_arquivo ?? null, JSON.stringify(body.imagens ?? []),
      body.foto_referencia ?? null,
    ];
    const placeholders = cols.map((_, i) => `$${i + 1}`).join(", ");
    const { rows } = await query(
      `insert into cars (${cols.join(", ")}) values (${placeholders}) returning *`,
      values
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao criar carro." });
  }
});

// PUT /api/cars/:id -> edita
carsRouter.put("/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    const body = req.body ?? {};
    const sets: string[] = [];
    const params: unknown[] = [];
    for (const field of CAR_FIELDS) {
      if (field in body) {
        params.push(field === "imagens" ? JSON.stringify(body[field]) : body[field]);
        sets.push(`${field} = $${params.length}`);
      }
    }
    if (!sets.length) return res.status(400).json({ error: "Nada para atualizar." });
    params.push(id);
    const { rows } = await query(
      `update cars set ${sets.join(", ")}, updated_at = now() where id = $${params.length} returning *`,
      params
    );
    if (!rows[0]) return res.status(404).json({ error: "Carro nao encontrado." });
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao atualizar carro." });
  }
});

// DELETE /api/cars/:id -> remove
carsRouter.delete("/:id", async (req, res) => {
  try {
    const { rowCount } = await query("delete from cars where id = $1", [
      Number(req.params.id),
    ]);
    if (!rowCount) return res.status(404).json({ error: "Carro nao encontrado." });
    res.status(204).end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao remover carro." });
  }
});
