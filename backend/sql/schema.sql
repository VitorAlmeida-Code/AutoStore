-- Schema da AutoStore. Idempotente: pode rodar mais de uma vez sem quebrar.

-- Extensao de busca vetorial (RAG). No Supabase tambem pode ser ativada em Database > Extensions.
create extension if not exists vector;

-- Catalogo de carros
create table if not exists cars (
  id                 integer primary key,
  slug               text unique not null,
  montadora          text not null,
  modelo             text not null,
  categoria          text,
  ano                integer,
  motor              text,
  potencia_cv        text,
  cambio             text,
  consumo            text,
  preco_a_partir_rs  integer,
  preco_obs          text,
  cores              text,
  itens              text,
  descricao          text,
  imagem_arquivo     text,
  imagens            jsonb default '[]'::jsonb,
  foto_referencia    text,
  created_at         timestamptz default now(),
  updated_at         timestamptz default now()
);

-- Pedacos de texto (chunks) da base tecnica com seus embeddings, usados no RAG.
-- A dimensao do vetor (768) precisa bater com EMBEDDING_DIM no .env.
create table if not exists car_chunks (
  id         serial primary key,
  car_id     integer references cars(id) on delete cascade,
  fonte      text,
  content    text not null,
  embedding  vector(768),
  created_at timestamptz default now()
);

-- Indice aproximado pra busca vetorial rapida por similaridade de cosseno.
create index if not exists car_chunks_embedding_idx
  on car_chunks using ivfflat (embedding vector_cosine_ops) with (lists = 100);

-- Leads capturados no formulario de interesse. Persistencia duravel e consultavel.
create table if not exists leads (
  id         serial primary key,
  nome       text not null,
  email      text,
  telefone   text,
  car_id     integer references cars(id) on delete set null,
  interesse  text,
  mensagem   text,
  created_at timestamptz default now()
);
