import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export interface Opcion { value: string; label: string; grupo?: string }

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Selector con búsqueda: se escribe y la lista se filtra (sin tildes ni mayúsculas). Admite grupos y teclado. */
export function Combobox({ value, onChange, opciones, placeholder = "Seleccionar…", disabled = false }: {
  value: string; onChange: (v: string) => void; opciones: Opcion[]; placeholder?: string; disabled?: boolean;
}) {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [indice, setIndice] = useState(0);
  const raiz = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const actual = opciones.find((o) => o.value === value);

  const filtradas = useMemo(() => {
    const q = norm(texto.trim());
    return q ? opciones.filter((o) => norm(`${o.label} ${o.grupo ?? ""}`).includes(q)) : opciones;
  }, [opciones, texto]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) cerrar(); };
    document.addEventListener("mousedown", fuera);
    return () => document.removeEventListener("mousedown", fuera);
  });
  useEffect(() => { lista.current?.querySelector<HTMLElement>('[data-activa="true"]')?.scrollIntoView({ block: "nearest" }); }, [indice, abierto]);

  function abrir() {
    if (disabled) return;
    setTexto(""); setAbierto(true);
    setIndice(Math.max(0, opciones.findIndex((o) => o.value === value)));
  }
  function cerrar() { setAbierto(false); setTexto(""); }
  function elegir(o: Opcion) { onChange(o.value); cerrar(); }

  function teclas(e: React.KeyboardEvent) {
    if (!abierto) { if (e.key === "ArrowDown" || e.key === "Enter") { e.preventDefault(); abrir(); } return; }
    if (e.key === "ArrowDown") { e.preventDefault(); setIndice((i) => Math.min(i + 1, filtradas.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setIndice((i) => Math.max(i - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); if (filtradas[indice]) elegir(filtradas[indice]); }
    else if (e.key === "Escape") { e.preventDefault(); cerrar(); }
  }

  let grupoPrevio: string | undefined;
  return (
    <div className={`cb ${abierto ? "abierto" : ""} ${disabled ? "off" : ""}`} ref={raiz}>
      <div className="cb-campo" onClick={() => !abierto && abrir()}>
        <input
          role="combobox" aria-expanded={abierto} aria-autocomplete="list" disabled={disabled}
          value={abierto ? texto : actual?.label ?? ""}
          placeholder={abierto ? (actual?.label ?? "Escriba para buscar…") : placeholder}
          onFocus={abrir} onChange={(e) => { setTexto(e.target.value); setIndice(0); if (!abierto) setAbierto(true); }}
          onKeyDown={teclas}
        />
        {value && !abierto && !disabled && (
          <button type="button" className="cb-x" aria-label="Quitar selección" onMouseDown={(e) => { e.preventDefault(); onChange(""); }}><X size={13} /></button>
        )}
        <ChevronDown className="cb-flecha" size={16} aria-hidden="true" />
      </div>
      {abierto && (
        <ul className="cb-lista" role="listbox" ref={lista}>
          {filtradas.length === 0 && <li className="cb-vacio">Sin resultados para «{texto}»</li>}
          {filtradas.map((o, i) => {
            const cab = o.grupo && o.grupo !== grupoPrevio ? <li key={`g-${o.grupo}`} className="cb-grupo">{o.grupo}</li> : null;
            grupoPrevio = o.grupo;
            return [cab,
              <li key={o.value} role="option" aria-selected={o.value === value} data-activa={i === indice}
                className={`cb-op ${i === indice ? "act" : ""} ${o.value === value ? "sel" : ""}`}
                onMouseEnter={() => setIndice(i)} onMouseDown={(e) => { e.preventDefault(); elegir(o); }}><span>{o.label}</span>{o.value === value && <Check size={14} />}</li>];
          })}
        </ul>
      )}
    </div>
  );
}
