# AutoStore 🚗

Loja de carros online com catálogo, vitrine com filtros, página de detalhe, **chat de IA com RAG** e captura de leads. Projeto do Hackathon AutoStore (desafio de estágio Dev Full-Stack).

Fluxo do produto: **Catálogo → Detalhe → Chat (IA/RAG) → Interesse → Lead** persistido para a loja.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React + Vite + TypeScript + React Router |
| Backend | Node + TypeScript + Express |
| Banco | PostgreSQL + pgvector (via Supabase) |
| IA / RAG | Gemini (`gemini-3.1-flash-lite` + `gemini-embedding-001`) |

Arquitetura: o frontend fala só com o backend; o backend guarda os dados no Postgres e é o único que chama a API do Gemini (a chave nunca aparece no front).

```
frontend (Vite/React) ──> backend (Node/Express) ──> Postgres + pgvector
                                    └──> Gemini API (embeddings + geração)
```

---

## Pré-requisitos

- Node.js 20+ (testado no Node 24)
- Um banco PostgreSQL com a extensão `vector`. O caminho recomendado é o **Supabase** (grátis). Alternativa com Docker no fim deste README.
- Uma **GEMINI_API_KEY** (Google AI Studio: https://aistudio.google.com/apikey). O sistema roda sem ela em **modo reserva** (busca lexical), mas o RAG vetorial exigido no desafio precisa da chave.

---

## Setup passo a passo

### 1. Criar o banco (Supabase)

1. Crie um projeto grátis em https://supabase.com.
2. Ative a extensão vetorial: **Database → Extensions → `vector` → Enable** (o script de schema também tenta ativar sozinho).
3. Pegue a connection string: **Project Settings → Database → Connection string → URI**. Fica parecido com:
   `postgresql://postgres:SUA_SENHA@db.xxxx.supabase.co:5432/postgres`

### 2. Configurar variáveis de ambiente

```bash
cd backend
cp .env.example .env
```

Edite `backend/.env` e preencha:

```
DATABASE_URL=postgresql://postgres:...@db.xxxx.supabase.co:5432/postgres
GEMINI_API_KEY=sua_chave_aqui        # deixe vazio para rodar em modo reserva
```

### 3. Instalar e preparar o backend

```bash
cd backend
npm install
npm run db:schema     # cria as tabelas (cars, car_chunks, leads)
npm run db:seed       # carrega os 15 carros do dataset
npm run rag:ingest    # monta os chunks e gera os embeddings (precisa da chave)
```

Ou tudo de uma vez: `npm run setup`.

> Sem a chave Gemini, o `rag:ingest` grava os chunks **sem** embeddings e avisa. O chat funciona em modo reserva. Quando a chave chegar, rode `npm run rag:ingest` de novo para gerar os embeddings (roda **uma vez** e reutiliza o índice).

### 4. Rodar

Em dois terminais:

```bash
# terminal 1
cd backend && npm run dev      # http://localhost:3001

# terminal 2
cd frontend && npm install && npm run dev   # http://localhost:5173
```

Abra **http://localhost:5173**.

## Como funciona o RAG

1. **Indexação** (`npm run rag:ingest`, roda uma vez): a base técnica (`.md`) é quebrada em pedaços (chunks) e, junto com uma ficha estruturada de cada carro, vira embeddings com `gemini-embedding-001` (`task_type=RETRIEVAL_DOCUMENT`), salvos no pgvector.
2. **Recuperação**: a pergunta do usuário vira embedding (`task_type=RETRIEVAL_QUERY`) e busca os chunks mais similares por distância de cosseno (`<=>`).
3. **Geração**: os chunks recuperados vão como contexto para o `gemini-3.1-flash-lite`, com instrução de responder **só** com base neles e admitir quando não sabe (evita alucinação).

Busca vetorial é obrigatória e é o padrão quando há chave. Sem chave, há uma reserva lexical sobre o mesmo conteúdo, para a demo não travar.

---

## Estrutura do projeto

```
autostore/
├── backend/
│   ├── src/
│   │   ├── index.ts            # servidor Express
│   │   ├── lib/                # db (pg), gemini (API), paths
│   │   ├── routes/             # cars, leads, chat
│   │   ├── rag/                # ingest (indexação) + retrieve (busca)
│   │   └── scripts/            # applySchema, seed
│   └── sql/schema.sql          # tabelas + pgvector
├── frontend/
│   └── src/
│       ├── pages/              # Catalog, CarDetail, Admin
│       └── components/         # CarCard, ChatWidget, LeadForm
├── pacote-dados/               # dataset oficial do hackathon (carros, fotos, corpus RAG)
├── PLANEJAMENTO.md
└── DECISOES_TECNICAS.md
```

---

## Segurança

- A `GEMINI_API_KEY` fica só no backend (`.env`, fora do Git) e nunca é enviada ao frontend.
- O banco usa consultas parametrizadas (sem concatenar SQL), evitando injeção.


