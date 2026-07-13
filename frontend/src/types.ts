export interface Car {
  id: number;
  slug: string;
  montadora: string;
  modelo: string;
  categoria: string | null;
  ano: number | null;
  motor: string | null;
  potencia_cv: string | null;
  cambio: string | null;
  consumo: string | null;
  preco_a_partir_rs: number | null;
  preco_obs: string | null;
  cores: string | null;
  itens: string | null;
  descricao: string | null;
  imagem_arquivo: string | null;
  imagens: string[];
  foto_referencia: string | null;
}

export interface Facets {
  categorias: string[];
  montadoras: string[];
  precoMin: number;
  precoMax: number;
}

export interface ChatSource {
  car_id: number | null;
  fonte: string | null;
}

export interface ChatResponse {
  answer: string;
  mode: "vector" | "lexical";
  sources: ChatSource[];
}

export interface Lead {
  id: number;
  nome: string;
  email: string | null;
  telefone: string | null;
  car_id: number | null;
  interesse: string | null;
  mensagem: string | null;
  created_at: string;
  carro_modelo?: string | null;
  carro_montadora?: string | null;
}
