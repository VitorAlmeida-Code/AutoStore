import { Router } from "express";
import { query } from "../lib/db.js";

export const leadsRouter = Router();

// POST /api/leads -> captura o lead (persistido no banco)
leadsRouter.post("/", async (req, res) => {
  try {
    const { nome, email, telefone, car_id, interesse, mensagem } = req.body ?? {};

    if (!nome || (!email && !telefone)) {
      return res.status(400).json({
        error: "Informe nome e ao menos um contato (e-mail ou telefone).",
      });
    }

    const { rows } = await query(
      `insert into leads (nome, email, telefone, car_id, interesse, mensagem)
       values ($1, $2, $3, $4, $5, $6) returning *`,
      [
        nome,
        email ?? null,
        telefone ?? null,
        car_id ?? null,
        interesse ?? null,
        mensagem ?? null,
      ]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao registrar o lead." });
  }
});

// GET /api/leads -> lista os leads (para o avaliador consultar)
leadsRouter.get("/", async (_req, res) => {
  try {
    const { rows } = await query(
      `select l.*, c.modelo as carro_modelo, c.montadora as carro_montadora
       from leads l left join cars c on c.id = l.car_id
       order by l.created_at desc`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao listar leads." });
  }
});
