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

O `.env` está no `.gitignore` e **nunca** vai para o Git.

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

---

## Roteiro de validação

1. **Catálogo**: a home lista os 15 carros. Use a busca e os filtros (categoria, montadora, preço). ✅ US01
2. **Detalhe**: clique num card. Veja fotos, specs, cores e itens. ✅ US02
3. **Chat**: clique no botão 💬 (canto inferior direito) e pergunte:
   - "Quais cores e o consumo do Corolla Cross?"
   - "Compare o Onix e o HB20 para uso urbano"
   - "Qual SUV elétrico você recomenda?"
   - "Vocês vendem motos?" (deve dizer que não sabe / não vende, sem inventar) ✅ US03
4. **Lead**: na página de um carro, preencha "Tenho interesse" e envie. ✅ US04
5. **Consultar leads**: vá em **Área da loja → Leads**. O lead aparece lá (persistido no banco). Recarregue a página: continua lá. ✅ US05
6. **Health check**: `GET http://localhost:3001/api/health` mostra se a chave e o banco estão configurados e o modo do chat.

---

## Endpoints da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/cars` | Lista carros. Filtros: `?q=&categoria=&montadora=&precoMin=&precoMax=` |
| GET | `/api/cars/facets` | Categorias, montadoras e faixa de preço para os filtros |
| GET | `/api/cars/:idOrSlug` | Detalhe de um carro |
| POST | `/api/cars` | Cria carro |
| PUT | `/api/cars/:id` | Edita carro |
| DELETE | `/api/cars/:id` | Remove carro |
| POST | `/api/chat` | Chat RAG. Body: `{ "message": "..." }` |
| POST | `/api/leads` | Cria lead. Body: `{ nome, email?, telefone?, car_id?, interesse?, mensagem? }` |
| GET | `/api/leads` | Lista leads (consulta do avaliador) |
| GET | `/api/health` | Status do sistema |

---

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

---

## Alternativa: Postgres com Docker (sem Supabase)

Se preferir rodar o banco local com Docker, use o `docker-compose.yml` na raiz:

```bash
docker compose up -d      # sobe Postgres 16 com pgvector em localhost:5432
```

E no `backend/.env`:

```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/autostore
```

Depois siga os passos 3 e 4 normalmente.

---

## Limitações conhecidas

- Preços e specs são de referência (linha 2026), conforme o pacote oficial. Não devem ser usados para venda real sem confirmação.
- A área da loja (CRUD e leads) não tem autenticação; é uma tela administrativa simples para a demo.
- O reranking (reordenar resultados) não foi implementado; é opcional no desafio.

Veja **DECISOES_TECNICAS.md** para as escolhas de arquitetura e trade-offs.
