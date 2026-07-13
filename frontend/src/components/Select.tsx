import { useEffect, useId, useRef, useState } from "react";

export interface SelectOption {
  value: string;
  label: string;
}

interface Props {
  label: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
}

/**
 * Dropdown proprio. O <select> nativo abre a lista com o estilo do sistema
 * operacional (caixa branca no Windows), que nao da pra tematizar por CSS.
 */
export default function Select({ label, value, options, onChange, placeholder = "Todas" }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const all: SelectOption[] = [{ value: "", label: placeholder }, ...options];
  const selected = all.find((o) => o.value === value) ?? all[0];

  // Fecha ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Ao abrir, posiciona o destaque na opcao atual.
  useEffect(() => {
    if (open) setActive(Math.max(0, all.findIndex((o) => o.value === value)));
  }, [open]);

  // Mantem a opcao destacada visivel durante a navegacao por teclado.
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector<HTMLElement>('[data-active="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function pick(v: string) {
    onChange(v);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return setOpen(true);
      const dir = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i + dir + all.length) % all.length);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open) pick(all[active].value);
      else setOpen(true);
    } else if (e.key === "Tab" && open) {
      setOpen(false);
    }
  }

  return (
    <div className="field">
      <label id={`${listId}-label`}>{label}</label>
      <div className="select" ref={rootRef}>
        <button
          type="button"
          className={`select-trigger${open ? " open" : ""}${value ? " has-value" : ""}`}
          onClick={() => setOpen((o) => !o)}
          onKeyDown={onKeyDown}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${listId}-label`}
        >
          <span className="select-value">{selected.label}</span>
          <svg className="select-caret" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        {open && (
          <div className="select-menu" role="listbox" ref={listRef} aria-labelledby={`${listId}-label`}>
            {all.map((o, i) => (
              <button
                key={o.value || "__all"}
                type="button"
                role="option"
                aria-selected={o.value === value}
                data-active={i === active}
                className={`select-option${o.value === value ? " selected" : ""}${i === active ? " active" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(o.value)}
              >
                <span>{o.label}</span>
                {o.value === value && (
                  <svg width="13" height="13" viewBox="0 0 13 13" aria-hidden="true">
                    <path d="M2.5 6.8l2.6 2.6 5.4-5.8" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
