import type { Car, Facets, ChatResponse, Lead } from "./types";

async function req<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Erro ${res.status}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export interface CarFilters {
  q?: string;
  categoria?: string;
  montadora?: string;
  precoMin?: number;
  precoMax?: number;
}

export const api = {
  listCars(filters: CarFilters = {}): Promise<Car[]> {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(filters)) {
      if (v !== undefined && v !== "" && v !== null) params.set(k, String(v));
    }
    const qs = params.toString();
    return req<Car[]>(`/api/cars${qs ? `?${qs}` : ""}`);
  },
  getCar(idOrSlug: string | number): Promise<Car> {
    return req<Car>(`/api/cars/${idOrSlug}`);
  },
  facets(): Promise<Facets> {
    return req<Facets>("/api/cars/facets");
  },
  chat(message: string): Promise<ChatResponse> {
    return req<ChatResponse>("/api/chat", {
      method: "POST",
      body: JSON.stringify({ message }),
    });
  },
  createLead(data: Partial<Lead>): Promise<Lead> {
    return req<Lead>("/api/leads", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  listLeads(): Promise<Lead[]> {
    return req<Lead[]>("/api/leads");
  },
  createCar(data: Partial<Car>): Promise<Car> {
    return req<Car>("/api/cars", { method: "POST", body: JSON.stringify(data) });
  },
  updateCar(id: number, data: Partial<Car>): Promise<Car> {
    return req<Car>(`/api/cars/${id}`, { method: "PUT", body: JSON.stringify(data) });
  },
  deleteCar(id: number): Promise<void> {
    return req<void>(`/api/cars/${id}`, { method: "DELETE" });
  },
};

export function imageUrl(path: string | null): string {
  if (!path) return "";
  // path do dataset: "imagens/toyota_corolla.jpg" -> servido em /assets/imagens/...
  return `/assets/${path}`;
}

export function formatPrice(v: number | null): string {
  if (v == null) return "sob consulta";
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
}
