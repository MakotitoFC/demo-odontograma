/**
 * <OdontogramaMinsa />: envoltorio sobre react-odontogram (igual que el del sistema).
 *  - La librería dibuja las coronas y gestiona el clic/selección (layout "circle", vista oclusal).
 *  - `CapaSimbolos` dibuja encima numeración FDI, siglas y símbolos de la NTS 150 (azul/rojo).
 */
import { Odontogram, type ToothDetail } from "react-odontogram";
import "react-odontogram/style.css";
import { useCallback, useEffect, useRef } from "react";
import {
  INFANTIL_CROP_Y, INFANTIL_MARGEN, VIEWBOX_H, VIEWBOX_W, aIdLibreria, desdeFdiLibreria,
  type Denticion,
} from "@/lib/odontograma/geometria";
import type { HallazgoFila } from "@/lib/odontograma/tipos";
import { CapaSimbolos } from "./CapaSimbolos";

// La selección de la librería usa la paleta de la app (verde), nunca el azul/rojo clínico de la NTS.
const COLORES_SELECCION = { darkBlue: "#047857", baseBlue: "#94a3b8", lightBlue: "#a7f3d0" };

function Tramo({ y0, y1, recortarV, ancho, children }: { y0: number; y1: number; recortarV: boolean; ancho: number; children: React.ReactNode }) {
  // clip-path: recorta el tramo en vertical (dentición infantil) pero deja asomar numeración y siglas a los lados.
  return (
    <div style={{ position: "relative", width: "100%", height: 0, paddingBottom: `${((y1 - y0) / VIEWBOX_W) * 100}%`,
      clipPath: recortarV ? `inset(0 -${ancho}px 0 -${ancho}px)` : `inset(-48px -${ancho}px -48px -${ancho}px)` }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: "100%", transform: `translateY(${(-y0 / VIEWBOX_H) * 100}%)` }}>
        <div style={{ position: "relative", width: "100%", aspectRatio: `${VIEWBOX_W} / ${VIEWBOX_H}` }}>{children}</div>
      </div>
    </div>
  );
}

export function OdontogramaMinsa({
  hallazgos, denticion, seleccion, onSeleccion, claveReinicio = 0, soloLectura = false,
}: {
  hallazgos: HallazgoFila[];
  denticion: Denticion;
  /** Piezas FDI seleccionadas (varias). Un clic en una pieza seleccionada la deselecciona. */
  seleccion: number[];
  onSeleccion: (fdis: number[]) => void;
  /** Cambiarla vuelve a montar el gráfico con la selección actual (para cambios hechos desde fuera). */
  claveReinicio?: number;
  soloLectura?: boolean;
}) {
  // En la dentición infantil hay dos gráficos (arcada superior e inferior), cada uno con su propia selección interna.
  const ref = useRef(seleccion);
  useEffect(() => { ref.current = seleccion; }, [seleccion]);

  const alCambiar = useCallback(
    (sufijo: string) => (sel: ToothDetail[]) => {
      // La librería llama a onChange dentro de su propio setState: se saca del ciclo de render.
      setTimeout(() => {
        const propia = (f: number) => sufijo === "a" || (sufijo === "sup" ? f < 70 : f >= 70);
        const mias = sel.map((t) => desdeFdiLibreria(t.notations.fdi, denticion)).filter(propia);
        const next = [...ref.current.filter((f) => !propia(f)), ...mias];
        ref.current = next;
        onSeleccion(next);
      }, 0);
    },
    [denticion, onSeleccion],
  );

  const grafico = (sufijo: string) => (
    <>
      <Odontogram
        key={`${denticion}-${claveReinicio}-${sufijo}`}
        layout="circle"
        theme="light"
        colors={COLORES_SELECCION}
        maxTeeth={denticion === "adulto" ? 8 : 5}
        defaultSelected={seleccion.map(aIdLibreria)}
        readOnly={soloLectura}
        showTooltip={false}
        showLabels={false}
        onChange={alCambiar(sufijo)}
      />
      <CapaSimbolos hallazgos={hallazgos} denticion={denticion} activas={seleccion} />
    </>
  );

  const ancho = 48;
  return (
    <div style={{ width: "100%", maxWidth: "28rem" }}>
      <div style={{ width: "100%", minWidth: 0, userSelect: "none", padding: "0 2rem" }}>
        {denticion === "adulto" ? (
          <Tramo y0={0} y1={VIEWBOX_H} recortarV={false} ancho={ancho}>{grafico("a")}</Tramo>
        ) : (
          <div style={{ display: "flex", width: "100%", flexDirection: "column", gap: "0.5rem" }}>
            <Tramo y0={-INFANTIL_MARGEN} y1={INFANTIL_CROP_Y} recortarV ancho={ancho}>{grafico("sup")}</Tramo>
            <Tramo y0={VIEWBOX_H - INFANTIL_CROP_Y} y1={VIEWBOX_H + INFANTIL_MARGEN} recortarV ancho={ancho}>{grafico("inf")}</Tramo>
          </div>
        )}
      </div>
    </div>
  );
}
