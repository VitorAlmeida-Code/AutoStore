import { useEffect, useState } from "react";
import { api, formatPrice } from "../api";
import type { Car, Lead } from "../types";

type Tab = "carros" | "leads";

export default function Admin() {
  const [tab, setTab] = useState<Tab>("carros");
  return (
    <div className="container" style={{ padding: "28px 0 60px" }}>
      <div className="section-head">
        <h2>Área da loja</h2>
        <div className="nav-links">
          <a className={tab === "carros" ? "active" : ""} onClick={() => setTab("carros")} style={{ cursor: "pointer" }}>Carros</a>
          <a className={tab === "leads" ? "active" : ""} onClick={() => setTab("leads")} style={{ cursor: "pointer" }}>Leads</a>
        </div>
      </div>
      {tab === "carros" ? <CarsAdmin /> : <LeadsAdmin />}
    </div>
  );
}

const EMPTY: Partial<Car> = {
  montadora: "", modelo: "", categoria: "", ano: 2026, motor: "",
  potencia_cv: "", cambio: "", consumo: "", preco_a_partir_rs: 0,
  cores: "", itens: "", descricao: "",
};

function CarsAdmin() {
  const [cars, setCars] = useState<Car[]>([]);
  const [editing, setEditing] = useState<Partial<Car> | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  function reload() {
    setLoading(true);
    api.listCars().then(setCars).finally(() => setLoading(false));
  }
  useEffect(reload, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    try {
      if (editing.id) await api.updateCar(editing.id, editing);
      else await api.createCar(editing);
      setEditing(null);
      setMsg("Salvo com sucesso.");
      reload();
    } catch (err: any) {
      setMsg(err.message);
    }
  }

  async function remove(car: Car) {
    if (!confirm(`Remover ${car.montadora} ${car.modelo}?`)) return;
    await api.deleteCar(car.id);
    reload();
  }

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16, alignItems: "center" }}>
        <span className="count">{loading ? "carregando..." : `${cars.length} carros`}</span>
        <button className="btn btn-primary" onClick={() => setEditing({ ...EMPTY })}>+ Novo carro</button>
      </div>
      {msg && <div className="alert ok" style={{ marginBottom: 14 }}>{msg}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Montadora</th><th>Modelo</th><th>Categoria</th><th>Preço</th><th></th></tr>
          </thead>
          <tbody>
            {cars.map((c) => (
              <tr key={c.id}>
                <td>{c.montadora}</td>
                <td>{c.modelo}</td>
                <td>{c.categoria}</td>
                <td>{formatPrice(c.preco_a_partir_rs)}</td>
                <td style={{ display: "flex", gap: 8 }}>
                  <button className="btn btn-ghost" style={{ padding: "6px 12px" }} onClick={() => setEditing(c)}>Editar</button>
                  <button className="btn btn-danger" style={{ padding: "6px 12px" }} onClick={() => remove(c)}>Excluir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="panel" style={{ marginTop: 24, maxWidth: 620 }}>
          <h3>{editing.id ? "Editar carro" : "Novo carro"}</h3>
          <form className="form-grid" onSubmit={save} style={{ marginTop: 12 }}>
            <div className="form-row">
              <Input label="Montadora *" value={editing.montadora} onChange={(v) => setEditing({ ...editing, montadora: v })} />
              <Input label="Modelo *" value={editing.modelo} onChange={(v) => setEditing({ ...editing, modelo: v })} />
            </div>
            <div className="form-row">
              <Input label="Categoria" value={editing.categoria} onChange={(v) => setEditing({ ...editing, categoria: v })} />
              <Input label="Ano" value={editing.ano} onChange={(v) => setEditing({ ...editing, ano: Number(v) })} />
            </div>
            <div className="form-row">
              <Input label="Motor" value={editing.motor} onChange={(v) => setEditing({ ...editing, motor: v })} />
              <Input label="Potência (cv)" value={editing.potencia_cv} onChange={(v) => setEditing({ ...editing, potencia_cv: v })} />
            </div>
            <div className="form-row">
              <Input label="Câmbio" value={editing.cambio} onChange={(v) => setEditing({ ...editing, cambio: v })} />
              <Input label="Consumo" value={editing.consumo} onChange={(v) => setEditing({ ...editing, consumo: v })} />
            </div>
            <div className="form-row">
              <Input label="Preço (R$)" value={editing.preco_a_partir_rs} onChange={(v) => setEditing({ ...editing, preco_a_partir_rs: Number(v) })} />
              <Input label="Cores (separadas por vírgula)" value={editing.cores} onChange={(v) => setEditing({ ...editing, cores: v })} />
            </div>
            <Input label="Itens (separados por vírgula)" value={editing.itens} onChange={(v) => setEditing({ ...editing, itens: v })} />
            <div className="field">
              <label>Descrição</label>
              <textarea rows={3} value={editing.descricao ?? ""} onChange={(e) => setEditing({ ...editing, descricao: e.target.value })} />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn btn-primary">Salvar</button>
              <button type="button" className="btn btn-ghost" onClick={() => setEditing(null)}>Cancelar</button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

function Input({ label, value, onChange }: { label: string; value: any; onChange: (v: string) => void }) {
  return (
    <div className="field">
      <label>{label}</label>
      <input value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function LeadsAdmin() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.listLeads().then(setLeads).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="state"><div className="spinner" />Carregando leads...</div>;
  if (leads.length === 0)
    return <div className="state"><div style={{ fontSize: 40, marginBottom: 8 }}>📭</div>Nenhum lead ainda. Envie um interesse na página de um carro.</div>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr><th>Data</th><th>Nome</th><th>Contato</th><th>Interesse</th><th>Mensagem</th></tr>
        </thead>
        <tbody>
          {leads.map((l) => (
            <tr key={l.id}>
              <td style={{ whiteSpace: "nowrap" }}>{new Date(l.created_at).toLocaleString("pt-BR")}</td>
              <td>{l.nome}</td>
              <td>{l.email ?? l.telefone}</td>
              <td>{l.interesse ?? (l.carro_modelo ? `${l.carro_montadora} ${l.carro_modelo}` : "-")}</td>
              <td style={{ color: "var(--muted)", maxWidth: 260 }}>{l.mensagem ?? "-"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
