import type { HallazgoFila } from "@/lib/odontograma/tipos";
import { HALLAZGO_POR_CODIGO, colorDeEstado, estadoForzado, type Estado } from "@/lib/odontograma/nomenclaturaMinsa";

let contador = 0;
export const nuevoId = () => `h${Date.now().toString(36)}${(contador++).toString(36)}`;

export function crearHallazgo(
  p: { pieza_fdi: number; codigo_nts: string; estado?: Estado; superficies?: string[]; pieza_fdi_fin?: number | null; zona?: "corona" | "raiz" | null; descripcion?: string | null },
): HallazgoFila {
  const def = HALLAZGO_POR_CODIGO[p.codigo_nts];
  const estado = (def && estadoForzado(def)) ?? p.estado ?? "malo";
  return {
    id: nuevoId(), odontograma_id: "demo", pieza_fdi: p.pieza_fdi, pieza_fdi_fin: p.pieza_fdi_fin ?? null,
    superficies: p.superficies ?? [], zona: p.zona ?? null, codigo_nts: p.codigo_nts, estado, color: colorDeEstado(estado),
    descripcion: p.descripcion ?? null, plan_detalle_id: null, fecha: new Date().toISOString(), autor: "Demo", procedimiento: null,
  };
}

/** Hallazgos de ejemplo para mostrar los distintos símbolos de la NTS 150 al abrir el demo. */
export function hallazgosEjemplo(): { adulto: HallazgoFila[]; infantil: HallazgoFila[] } {
  const c = crearHallazgo;
  return {
    adulto: [
      c({ pieza_fdi: 16, codigo_nts: "CD", superficies: ["O", "M"] }),
      c({ pieza_fdi: 26, codigo_nts: "AM", estado: "bueno", superficies: ["O", "D"] }),
      c({ pieza_fdi: 15, codigo_nts: "RT", superficies: ["O"] }),
      c({ pieza_fdi: 36, codigo_nts: "AUS" }),
      c({ pieza_fdi: 11, codigo_nts: "CMC", estado: "bueno" }),
      c({ pieza_fdi: 46, codigo_nts: "TC", estado: "bueno" }),
      c({ pieza_fdi: 37, codigo_nts: "S", estado: "bueno", superficies: ["O"] }),
      c({ pieza_fdi: 47, codigo_nts: "RR" }),
      c({ pieza_fdi: 38, codigo_nts: "M2" }),
      c({ pieza_fdi: 12, codigo_nts: "CLA" }),
      c({ pieza_fdi: 22, codigo_nts: "GIR" }),
      c({ pieza_fdi: 21, codigo_nts: "FRA", zona: "corona" }),
      c({ pieza_fdi: 24, codigo_nts: "PF", estado: "bueno", pieza_fdi_fin: 27 }),
      c({ pieza_fdi: 33, codigo_nts: "AOF", estado: "bueno", pieza_fdi_fin: 43 }),
      c({ pieza_fdi: 14, codigo_nts: "DIA", pieza_fdi_fin: 13 }),
      c({ pieza_fdi: 18, codigo_nts: "PE" }),
    ],
    infantil: [
      c({ pieza_fdi: 54, codigo_nts: "CD", superficies: ["O"] }),
      c({ pieza_fdi: 75, codigo_nts: "AUS" }),
      c({ pieza_fdi: 64, codigo_nts: "PP", estado: "malo" }),
      c({ pieza_fdi: 82, codigo_nts: "CT" }),
    ],
  };
}
