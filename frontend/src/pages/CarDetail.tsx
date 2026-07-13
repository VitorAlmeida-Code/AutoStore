import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, imageUrl, formatPrice } from "../api";
import type { Car } from "../types";
import LeadForm from "../components/LeadForm";

export default function CarDetail() {
  const { slug } = useParams();
  const [car, setCar] = useState<Car | null>(null);
  const [active, setActive] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    api.getCar(slug)
      .then((c) => { setCar(c); setActive(0); setError(null); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <div className="container state"><div className="spinner" />Carregando...</div>;
  if (error || !car)
    return (
      <div className="container state">
        <div style={{ fontSize: 40, marginBottom: 8 }}>🚧</div>
        {error ?? "Carro não encontrado."}
        <div style={{ marginTop: 16 }}><Link to="/" className="btn">Voltar à vitrine</Link></div>
      </div>
    );

  const imgs = car.imagens?.length ? car.imagens : car.imagem_arquivo ? [car.imagem_arquivo] : [];
  const cores = car.cores?.split(",").map((c) => c.trim()).filter(Boolean) ?? [];
  const itens = car.itens?.split(",").map((c) => c.trim()).filter(Boolean) ?? [];

  const specs = [
    ["Categoria", car.categoria],
    ["Ano", car.ano],
    ["Motor", car.motor],
    ["Potência", car.potencia_cv ? `${car.potencia_cv} cv` : null],
    ["Câmbio", car.cambio],
    ["Consumo", car.consumo],
  ].filter(([, v]) => v);

  return (
    <div className="container">
      <div style={{ padding: "18px 0 0" }}>
        <Link to="/" className="btn btn-ghost" style={{ padding: "6px 12px", fontSize: 13 }}>← Vitrine</Link>
      </div>
      <div className="detail">
        <div>
          <div className="gallery-main">
            <img src={imageUrl(imgs[active])} alt={`${car.montadora} ${car.modelo}`}
              onError={(e) => (e.currentTarget.style.opacity = "0.2")} />
          </div>
          {imgs.length > 1 && (
            <div className="thumbs">
              {imgs.map((img, i) => (
                <img key={img} src={imageUrl(img)} className={i === active ? "active" : ""}
                  onClick={() => setActive(i)} alt={`foto ${i + 1}`} />
              ))}
            </div>
          )}

          <div className="section-title">Descrição</div>
          <p style={{ color: "var(--muted)", lineHeight: 1.6 }}>{car.descricao}</p>

          {itens.length > 0 && (
            <>
              <div className="section-title">Itens de série</div>
              <div className="colors">
                {itens.map((it) => <span key={it} className="color-pill">✓ {it}</span>)}
              </div>
            </>
          )}
        </div>

        <div>
          <div className="card-brand">{car.montadora}</div>
          <h1>{car.modelo}</h1>
          <div className="price" style={{ fontSize: 30, marginBottom: 4 }}>
            {formatPrice(car.preco_a_partir_rs)}
          </div>
          <small style={{ color: "var(--muted)" }}>preço {car.preco_obs ?? "de referência"} · a partir de</small>

          <div className="specs-table">
            {specs.map(([k, v]) => (
              <div key={String(k)} className="spec-item">
                <div className="k">{k}</div>
                <div className="v">{String(v)}</div>
              </div>
            ))}
          </div>

          {cores.length > 0 && (
            <>
              <div className="section-title">Cores disponíveis</div>
              <div className="colors">
                {cores.map((c) => <span key={c} className="color-pill">{c}</span>)}
              </div>
            </>
          )}

          <div style={{ marginTop: 24 }}>
            <LeadForm car={car} />
          </div>
        </div>
      </div>
    </div>
  );
}
