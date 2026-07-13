import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";

interface Props {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** Janela centralizada com overlay. Fecha no Esc, no X e no clique fora. */
export default function Modal({ title, onClose, children }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);

    // Trava o scroll do fundo enquanto a janela esta aberta.
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    cardRef.current?.querySelector<HTMLElement>("input, textarea, button")?.focus();

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" ref={cardRef} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h3>{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Fechar">
            <svg width="15" height="15" viewBox="0 0 15 15" aria-hidden="true">
              <path d="M3.5 3.5l8 8M11.5 3.5l-8 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
