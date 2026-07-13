import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import type { Car, Facets } from "../types";
import CarCard from "../components/CarCard";

export default function Catalog() {
  const [cars, setCars] = useState<Car[]>([]);
  const [facets, setFacets] = useState<Facets | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [q, setQ] = useState("");
  const [categoria, setCategoria] = useState("");
  const [montadora, setMontadora] = useState("");
  const [precoMax, setPrecoMax] = useState<number | "">("");

  useEffect(() => {
    api.facets().then(setFacets).catch(() => {});
  }, []);

  // Busca com filtros (debounce leve pra nao chamar a cada tecla).
  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      api
        .listCars({
          q: q || undefined,
          categoria: categoria || undefined,
          montadora: montadora || undefined,
          precoMax: precoMax === "" ? undefined : precoMax,
        })
        .then((data) => {
          setCars(data);
          setError(null);
        })
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q, categoria, montadora, precoMax]);

  const hasFilters = q || categoria || montadora || precoMax !== "";
  const maxTeto = facets?.precoMax ?? 500000;

  const priceLabel = useMemo(
    () => (precoMax === "" ? "sem limite" : `até ${Number(precoMax).toLocaleString("pt-BR")}`),
    [precoMax]
  );

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="kicker">Showroom digital · Linha 2026</div>
          <h1>
            O carro certo,<br />
            <span className="mark">na sua garagem.</span>
          </h1>
          <p>
            Compare specs, cores e preços, tire dúvidas com o nosso assistente de IA e
            demonstre interesse em segundos. Sem fila, sem pressão.
          </p>
          <div className="hero-stats">
            <div className="stat">
              <div className="n">15<span className="u">.</span></div>
              <div className="l">modelos no pátio</div>
            </div>
            <div className="stat">
              <div className="n">5<span className="u">.</span></div>
              <div className="l">montadoras</div>
            </div>
            <div className="stat">
              <div className="n">IA<span className="u">.</span></div>
              <div className="l">tira dúvidas na hora</div>
            </div>
          </div>
        </div>
      </section>

      <section className="container">
        <div className="toolbar">
          <div className="field">
            <label>Buscar</label>
            <input
              placeholder="Modelo, montadora, categoria..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Categoria</label>
            <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              <option value="">Todas</option>
              {facets?.categorias.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Montadora</label>
            <select value={montadora} onChange={(e) => setMontadora(e.target.value)}>
              <option value="">Todas</option>
              {facets?.montadoras.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Preço máx · {priceLabel}</label>
            <input
              type="range"
              min={facets?.precoMin ?? 0}
              max={maxTeto}
              step={5000}
              value={precoMax === "" ? maxTeto : precoMax}
              onChange={(e) =>
                setPrecoMax(Number(e.target.value) >= maxTeto ? "" : Number(e.target.value))
              }
            />
          </div>
        </div>

        <div className="section-head">
          <h2>Vitrine</h2>
          <span className="count">
            {loading ? "carregando..." : `${cars.length} carro(s)`}
            {hasFilters && !loading && (
              <>
                {" · "}
                <button
                  className="btn btn-ghost"
                  style={{ padding: "2px 8px", fontSize: 12 }}
                  onClick={() => { setQ(""); setCategoria(""); setMontadora(""); setPrecoMax(""); }}
                >
                  limpar filtros
                </button>
              </>
            )}
          </span>
        </div>

        {error && <div className="alert err">{error}</div>}

        {loading ? (
          <div className="grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="skeleton" style={{ height: 320 }} />
            ))}
          </div>
        ) : cars.length === 0 ? (
          <div className="state">
            <div style={{ fontSize: 40, marginBottom: 8 }}>🔍</div>
            Nenhum carro encontrado com esses filtros.
          </div>
        ) : (
          <div className="grid">
            {cars.map((car, i) => (
              <CarCard key={car.id} car={car} index={i} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
