import { Layers } from "lucide-react";
import { useMemo } from "react";
import { sonAdyacentes, tramoArco } from "@/lib/odontograma/geometria";
import {
  CATEGORIAS, HALLAZGOS_NTS, HALLAZGO_POR_CODIGO, SUPERFICIES, estadoForzado, hex, type Estado,
} from "@/lib/odontograma/nomenclaturaMinsa";
import { Combobox, type Opcion } from "./Combobox";

/** Datos de un hallazgo en edición (uno para todas las piezas, o uno por pieza). */
export interface Borrador {
  codigo: string; estado: Estado | null; superficies: string[]; fin: number | null; zona: "corona" | "raiz"; descripcion: string;
}
export const borradorVacio = (): Borrador => ({ codigo: "", estado: null, superficies: [], fin: null, zona: "corona", descripcion: "" });

const OPCIONES_HALLAZGO: Opcion[] = CATEGORIAS.flatMap((cat) =>
  HALLAZGOS_NTS.filter((h) => h.categoria === cat).map((h) => ({ value: h.codigo, label: `${h.sigla ? `${h.sigla} — ` : ""}${h.nombre}`, grupo: cat })));

/**
 * Evalúa un borrador. `modo "igual"`: el hallazgo se aplica a todas las piezas seleccionadas (en los de tramo, 1 pieza + su final
 * elegida, o 2 piezas seleccionadas = extremos). `modo "pieza"`: el borrador es de una sola pieza (`pieza`).
 */
export function evaluar(b: Borrador, modo: "igual" | "pieza", seleccion: number[], pieza: number | null) {
  const def = b.codigo ? HALLAZGO_POR_CODIGO[b.codigo] : null;
  const forzado = def ? estadoForzado(def) : null;
  const estadoEf = forzado ?? b.estado;
  const esRango = !!def?.rango;
  const validoFin = (a: number, c: number) => a !== c && !!tramoArco(a, c) && (def?.rangoTipo !== "adyacente" || sonAdyacentes(a, c));
  let inicio: number | null = null, finEf: number | null = null;
  if (esRango) {
    if (modo === "pieza") { inicio = pieza; finEf = b.fin; }
    else if (seleccion.length === 1) { inicio = seleccion[0]; finEf = b.fin; }
    else if (seleccion.length === 2) { inicio = seleccion[0]; finEf = seleccion[1]; }
  }
  const rangoMal = esRango && modo === "igual" && (seleccion.length > 2 || (seleccion.length === 2 && !validoFin(seleccion[0], seleccion[1])));
  const valido = !!def && !!estadoEf && (def.nivel === "pieza" || b.superficies.length > 0) &&
    (esRango ? !!inicio && !!finEf && validoFin(inicio, finEf) : modo === "pieza" ? !!pieza : seleccion.length > 0);
  return { def, forzado, estadoEf, esRango, inicio, finEf, validoFin, rangoMal, valido };
}

export function EditorHallazgo({ b, set, modo, seleccion, pieza, piezasDeLaDenticion, disabled = false }: {
  b: Borrador; set: (p: Partial<Borrador>) => void; modo: "igual" | "pieza"; seleccion: number[]; pieza: number | null;
  piezasDeLaDenticion: number[]; disabled?: boolean;
}) {
  const ev = useMemo(() => evaluar(b, modo, seleccion, pieza), [b, modo, seleccion, pieza]);
  const { def, forzado, esRango, inicio, rangoMal, validoFin } = ev;
  const desdeUna = modo === "pieza" || seleccion.length === 1; // el extremo final se elige en el selector
  const opcionesFin: Opcion[] = def && esRango && inicio && desdeUna
    ? piezasDeLaDenticion.filter((p) => validoFin(inicio, p)).map((p) => ({ value: String(p), label: `Pieza ${p}` })) : [];

  return (
    <>
      <div className="paso-cuerpo">
        <span className="lbl">Hallazgo (NTS 150)</span>
        <Combobox value={b.codigo} opciones={OPCIONES_HALLAZGO} placeholder="Escriba para buscar…" disabled={disabled}
          onChange={(v) => set({ codigo: v, estado: null, superficies: [], fin: null })} />
      </div>

      {def && (
        <div className="detalles">
          <span className="lbl">Detalles</span>
          {modo === "igual" && !esRango && seleccion.length > 1 && (
            <p className="info"><Layers size={13} style={{ verticalAlign: "-2px" }} /> Se creará un registro por cada una de las {seleccion.length} piezas seleccionadas.</p>
          )}
          {forzado ? (
            <p className="nota">Color: <strong style={{ color: hex(forzado === "bueno" ? "azul" : "rojo") }}>{forzado === "bueno" ? "azul (buen estado)" : "rojo (patológico)"}</strong></p>
          ) : (
            <div className="fila">
              {([["bueno", "Buen estado", "azul"], ["malo", "Mal estado", "rojo"]] as const).map(([v, t, c]) => (
                <button key={v} type="button" aria-pressed={b.estado === v} onClick={() => set({ estado: v })}
                  className="estado" style={b.estado === v ? { background: hex(c), borderColor: hex(c), color: "#fff" } : { borderColor: hex(c) + "66", color: hex(c) }}>{t}</button>
              ))}
            </div>
          )}
          {def.nivel === "superficie" && (
            <div className="fila envolver">
              {SUPERFICIES.map((s) => {
                const on = b.superficies.includes(s.clave);
                return <button key={s.clave} type="button" aria-pressed={on} title={s.nombre} className="sup"
                  onClick={() => set({ superficies: on ? b.superficies.filter((x) => x !== s.clave) : [...b.superficies, s.clave] })}>{s.clave} · {s.nombre}</button>;
              })}
            </div>
          )}
          {esRango && (
            desdeUna ? (
              <div>
                <span className="sublbl">{def.rangoTipo === "adyacente" ? "Pieza vecina" : "Hasta la pieza (misma arcada)"}{modo === "igual" ? " — o selecciónela en el gráfico" : ""}</span>
                <Combobox value={b.fin === null ? "" : String(b.fin)} opciones={opcionesFin} placeholder="Escriba un número…" onChange={(v) => set({ fin: v ? Number(v) : null })} />
              </div>
            ) : rangoMal ? (
              <p className="aviso">Este hallazgo abarca {def.rangoTipo === "adyacente" ? "dos piezas vecinas" : "dos piezas de la misma arcada"}: seleccione solo {def.rangoTipo === "adyacente" ? "dos piezas contiguas" : "las dos de los extremos"}, o use «Distinto por pieza».</p>
            ) : <p className="info">Tramo: pieza {seleccion[0]} → pieza {seleccion[1]}.</p>
          )}
          {def.codigo === "FRA" && (
            <div className="segmentado chico">
              {([["corona", "En corona"], ["raiz", "En raíz"]] as const).map(([v, t]) => (
                <button key={v} aria-pressed={b.zona === v} onClick={() => set({ zona: v })}>{t}</button>
              ))}
            </div>
          )}
          <input className="txt" placeholder="Descripción (opcional)" value={b.descripcion} onChange={(e) => set({ descripcion: e.target.value })} maxLength={500} />
          {def.pendiente && <p className="aviso">{def.pendiente}</p>}
          {def.adaptado && (def.codigo !== "FRA" || b.zona === "raiz") && <p className="info">{def.adaptado}</p>}
        </div>
      )}
    </>
  );
}
