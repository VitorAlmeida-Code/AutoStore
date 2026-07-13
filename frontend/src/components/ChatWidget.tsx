import { useEffect, useRef, useState } from "react";
import { api } from "../api";

interface Msg { role: "user" | "bot"; text: string; }

const SUGESTOES = [
  "Quais cores e o consumo do Corolla Cross?",
  "Compare o Onix e o HB20 para uso urbano",
  "Qual SUV elétrico você recomenda?",
  "Qual carro tem o menor preço?",
];

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<string>("");
  const [messages, setMessages] = useState<Msg[]>([
    { role: "bot", text: "Olá! Sou o assistente da AutoStore. Posso ajudar com specs, preços, cores e comparações dos nossos carros. O que você procura?" },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, sending]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || sending) return;
    setMessages((m) => [...m, { role: "user", text: q }]);
    setInput("");
    setSending(true);
    try {
      const res = await api.chat(q);
      setMode(res.mode);
      setMessages((m) => [...m, { role: "bot", text: res.answer }]);
    } catch (e: any) {
      setMessages((m) => [...m, { role: "bot", text: `Ops, tive um problema: ${e.message}` }]);
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <button className="chat-fab" onClick={() => setOpen((o) => !o)} aria-label="Abrir chat">
        {open ? (
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 11.5a8.38 8.38 0 0 1-8.5 8.5 8.5 8.5 0 0 1-3.9-.9L3 21l1.9-5.6A8.5 8.5 0 0 1 12.5 3 8.38 8.38 0 0 1 21 11.5z" />
          </svg>
        )}
      </button>

      {open && (
        <div className="chat-panel">
          <div className="chat-head">
            <span className="dot" />
            <div>
              <div style={{ fontWeight: 700 }}>Assistente AutoStore</div>
              <div style={{ fontSize: 12, color: "var(--muted)" }}>Respostas com base no catálogo</div>
            </div>
            {mode && <span className="mode">{mode === "vector" ? "RAG vetorial" : "modo reserva"}</span>}
          </div>

          <div className="chat-body" ref={bodyRef}>
            {messages.map((m, i) => (
              <div key={i} className={`msg ${m.role}`}>{m.text}</div>
            ))}
            {sending && <div className="msg bot typing">digitando...</div>}
          </div>

          {messages.length <= 1 && (
            <div className="chat-suggest">
              {SUGESTOES.map((s) => (
                <button key={s} onClick={() => send(s)}>{s}</button>
              ))}
            </div>
          )}

          <form
            className="chat-input"
            onSubmit={(e) => { e.preventDefault(); send(input); }}
          >
            <input
              placeholder="Pergunte sobre os carros..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn btn-primary" disabled={sending} aria-label="Enviar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>
        </div>
      )}
    </>
  );
}
