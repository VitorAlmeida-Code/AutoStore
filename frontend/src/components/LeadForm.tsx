import { useState } from "react";
import { api } from "../api";
import type { Car } from "../types";

export default function LeadForm({ car }: { car: Car }) {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    try {
      await api.createLead({
        nome,
        email: email || undefined,
        telefone: telefone || undefined,
        car_id: car.id,
        interesse: `${car.montadora} ${car.modelo}`,
        mensagem: mensagem || undefined,
      });
      setStatus("ok");
      setMsg("Recebemos seu interesse! A loja vai entrar em contato.");
      setNome(""); setEmail(""); setTelefone(""); setMensagem("");
    } catch (err: any) {
      setStatus("err");
      setMsg(err.message ?? "Erro ao enviar.");
    }
  }

  return (
    <div className="panel">
      <h3>Tenho interesse</h3>
      <p className="sub">Deixe seu contato e a loja retorna sobre o {car.modelo}.</p>
      <form className="form-grid" onSubmit={submit}>
        <div className="field">
          <label>Nome *</label>
          <input value={nome} onChange={(e) => setNome(e.target.value)} required placeholder="Seu nome" />
        </div>
        <div className="form-row">
          <div className="field">
            <label>E-mail</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" />
          </div>
          <div className="field">
            <label>Telefone</label>
            <input value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(00) 00000-0000" />
          </div>
        </div>
        <div className="field">
          <label>Mensagem (opcional)</label>
          <textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} rows={3} placeholder="Quero saber sobre condições de pagamento..." />
        </div>
        <button className="btn btn-primary btn-block" disabled={status === "sending"}>
          {status === "sending" ? "Enviando..." : "Enviar interesse"}
        </button>
        {status === "ok" && <div className="alert ok">{msg}</div>}
        {status === "err" && <div className="alert err">{msg}</div>}
        <small style={{ color: "var(--muted)" }}>
          * Informe ao menos um contato (e-mail ou telefone).
        </small>
      </form>
    </div>
  );
}
