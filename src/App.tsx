import {
  Eraser, Filter, Info, List, MousePointerClick, Plus, RotateCcw, Trash2, Wand2, Printer, X, ZoomIn, ZoomOut, ClipboardPlus, Check, Copy, MapPin, ChevronDown, ChevronUp, ClipboardList,
} from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  aIdLibreria, denticionDePieza, desdeFdiLibreria, piezasDe, sonAdyacentes, tramoArco, type Denticion,
} from "@/lib/odontograma/geometria";
import {
  CATEGORIAS, HALLAZGOS_NTS, HALLAZGO_POR_CODIGO, SUPERFICIES, estadoForzado, hex, siglaVisible, type Estado,
} from "@/lib/odontograma/nomenclaturaMinsa";
import type { HallazgoFila } from "@/lib/odontograma/tipos";
import { OdontogramaMinsa } from "./odontograma/OdontogramaMinsa";
import { COPYRIGHT, LOGO_URL } from "./config";
import { Expediente } from "./Expediente";
import { EditorHallazgo, borradorVacio, evaluar, type Borrador } from "./EditorHallazgo";
import { crearHallazgo, hallazgosEjemplo } from "./datosDemo";
import { planDe } from "./planTratamiento";

const CLAVE = "odontograma-demo-v1";
type Datos = { adulto: HallazgoFila[]; infantil: HallazgoFila[] };

function cargar(): Datos {
  try {
    const raw = localStorage.getItem(CLAVE);
    if (raw) return JSON.parse(raw) as Datos;
  } catch { /* sin almacenamiento: se usa el ejemplo */ }
  return hallazgosEjemplo();
}

const ZOOM_BASE = 0.8, ZOOM_MIN = 0.6, ZOOM_MAX = 2.4;

function ubicacion(fdi: number) {
  const q = Math.floor(fdi / 10);
  const superior = q === 1 || q === 2 || q === 5 || q === 6;
  const derecha = q === 1 || q === 4 || q === 5 || q === 8;
  return { arcada: superior ? "Superior" : "Inferior", lado: derecha ? "derecha" : "izquierda", cuadrante: q };
}

export function App() {
  const [datos, setDatos] = useState<Datos>(cargar);
  const [denticion, setDenticion] = useState<Denticion>("adulto");
  const [seleccion, setSeleccion] = useState<number[]>([]);
  const [reinicio, setReinicio] = useState(0);
  const [filtro, setFiltro] = useState("");
  const [filtrando, setFiltrando] = useState(false);
  const [zoom, setZoom] = useState(ZOOM_BASE); // solo para mostrar el porcentaje y deshabilitar botones
  const zoomRef = useRef(ZOOM_BASE);
  const marco = useRef<HTMLDivElement>(null);
  const interior = useRef<HTMLDivElement>(null);
  const anim = useRef(0);
  const lienzo = useRef<HTMLDivElement>(null);
  const [enfoque, setEnfoque] = useState<{ fdis: number[]; n: number } | null>(null);
  const [tip, setTip] = useState<{ x: number; y: number; fdi: number } | null>(null);
  // Tooltip fijo: queda anclado a la pieza del registro elegido mientras la vista se mueve y se acerca
  const [tipsFijos, setTipsFijos] = useState<{ x: number; y: number; fdi: number; lado: "izq" | "der" }[]>([]);
  const fijoRef = useRef<number[]>([]);
  const listaRef = useRef<HTMLUListElement>(null);
  const [masAbajo, setMasAbajo] = useState(false); // hay más registros por debajo
  const [masArriba, setMasArriba] = useState(false); // hay más registros por encima
  const [regSel, setRegSel] = useState<string | null>(null); // registro elegido en la lista (card resaltada)
  const [expediente, setExpediente] = useState(false);
  const [panel, setPanel] = useState<"registrar" | "registros">("registrar");

  // Formulario de hallazgo
  const [modo, setModo] = useState<"igual" | "distinto">("igual");
  const [bor, setBor] = useState<Borrador>(borradorVacio); // hallazgo común (modo «mismo para todas»)
  const [porPieza, setPorPieza] = useState<Record<number, Borrador>>({}); // un hallazgo por pieza (modo «distinto»)
  const borDe = (p: number) => porPieza[p] ?? borradorVacio();
  const setBorPieza = (p: number, parcial: Partial<Borrador>) => setPorPieza((m) => ({ ...m, [p]: { ...(m[p] ?? borradorVacio()), ...parcial } }));

  useEffect(() => { document.body.classList.toggle("exp-abierto", expediente); return () => document.body.classList.remove("exp-abierto"); }, [expediente]);
  useEffect(() => { try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* ignorar */ } }, [datos]);

  const todos = datos[denticion];
  const hallazgos = filtro ? todos.filter((h) => h.codigo_nts === filtro) : todos;
  const codigosPresentes = useMemo(() => [...new Set(todos.map((h) => h.codigo_nts))], [todos]);
  const piezasDeLaDenticion = useMemo(() => piezasDe(denticion), [denticion]);
  const resumen = useMemo(() => {
    const piezas = new Set<number>();
    for (const h of todos) { piezas.add(h.pieza_fdi); if (h.pieza_fdi_fin) piezas.add(h.pieza_fdi_fin); }
    const rojos = todos.filter((h) => h.color === "rojo").length;
    return { piezas: piezas.size, rojos, azules: todos.length - rojos };
  }, [todos]);

  function actualizarMas() {
    const L = listaRef.current;
    setMasAbajo(!!L && L.scrollHeight - L.scrollTop - L.clientHeight > 12);
    setMasArriba(!!L && L.scrollTop > 12);
  }
  useEffect(() => {
    const id = requestAnimationFrame(actualizarMas);
    window.addEventListener("resize", actualizarMas);
    return () => { cancelAnimationFrame(id); window.removeEventListener("resize", actualizarMas); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hallazgos, panel, denticion]);
  /** Desplaza suavemente la lista hasta que la card elegida se vea completa (con holgura para el realce). */
  function mostrarCard(el: HTMLElement) {
    const L = listaRef.current; if (!L) return;
    const holgura = 28, top = el.offsetTop, bottom = top + el.offsetHeight;
    let destino = L.scrollTop;
    if (top - holgura < L.scrollTop) destino = top - holgura;
    else if (bottom + holgura > L.scrollTop + L.clientHeight) destino = bottom + holgura - L.clientHeight;
    if (destino !== L.scrollTop) L.scrollTo({ top: Math.max(0, destino), behavior: "smooth" });
  }

  const orden = [...seleccion].sort((a, b) => a - b);
  const distinto = modo === "distinto" && seleccion.length > 1;
  const evComun = evaluar(bor, "igual", seleccion, null);
  const evPiezas = orden.map((p) => ({ p, ev: evaluar(borDe(p), "pieza", seleccion, p) }));
  const listas = evPiezas.filter((x) => x.ev.valido).length;
  const puedeAgregar = seleccion.length > 0 && (distinto ? listas === orden.length : evComun.valido);

  function limpiarFormulario() {
    setBor(borradorVacio()); setPorPieza({}); setModo("igual");
  }

  function agregar() {
    if (!puedeAgregar) return;
    const desde = (b: Borrador, ev: ReturnType<typeof evaluar>, pieza: number, fin: number | null) => crearHallazgo({
      pieza_fdi: pieza, pieza_fdi_fin: fin, superficies: b.superficies, zona: ev.def!.codigo === "FRA" ? b.zona : null,
      codigo_nts: ev.def!.codigo, estado: ev.estadoEf!, descripcion: b.descripcion.trim() || null,
    });
    const nuevos = distinto
      ? evPiezas.map(({ p, ev }) => desde(borDe(p), ev, ev.inicio ?? p, ev.finEf))
      : evComun.esRango ? [desde(bor, evComun, evComun.inicio!, evComun.finEf)] : seleccion.map((p) => desde(bor, evComun, p, null));
    setDatos((d) => ({ ...d, [denticion]: [...d[denticion], ...nuevos] }));
    limpiarFormulario();
    cambiarSeleccion([]); // el registro terminó: también se deseleccionan las piezas
    setReinicio((n) => n + 1);
  }

  function quitar(id: string) {
    setDatos((d) => ({ ...d, [denticion]: d[denticion].filter((h) => h.id !== id) }));
  }

  // ── Zoom con transición suave ──────────────────────────────────────────────
  // El contenido se escala con transform (no con CSS zoom): así el dibujo cambia de tamaño sin reflujo y la
  // animación es fluida. `marco` ocupa el tamaño escalado más media pantalla de holgura por lado, de modo que
  // cualquier punto del dibujo se puede llevar al centro de la vista.
  function geo() {
    const L = lienzo.current!, I = interior.current!;
    return { vw: L.clientWidth, vh: L.clientHeight, W: I.offsetWidth, H: I.offsetHeight };
  }
  function pintar(z: number) {
    if (!lienzo.current || !interior.current || !marco.current) return;
    const { vw, vh, W, H } = geo();
    marco.current.style.width = `${W * z + vw}px`;
    marco.current.style.height = `${H * z + vh}px`;
    interior.current.style.transform = `translate(${vw / 2}px, ${vh / 2}px) scale(${z})`;
  }
  /** Anima el zoom hasta `z1` dejando en el centro de la vista el punto `punto` (coordenadas del dibujo sin escalar). */
  function irA(z1: number, punto?: [number, number], dur = 550) {
    const L = lienzo.current; if (!L) return;
    z1 = Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, +z1.toFixed(2)));
    const z0 = zoomRef.current;
    const p: [number, number] = punto ?? [L.scrollLeft / z0, L.scrollTop / z0]; // sin punto: se mantiene el centro actual
    const s0: [number, number] = [L.scrollLeft, L.scrollTop];
    const s1: [number, number] = [p[0] * z1, p[1] * z1];
    zoomRef.current = z1; setZoom(z1);
    cancelAnimationFrame(anim.current);
    const t0 = performance.now();
    const paso = (t: number) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); // ease-out cúbico
      pintar(z0 + (z1 - z0) * e);
      L.scrollLeft = s0[0] + (s1[0] - s0[0]) * e;
      L.scrollTop = s0[1] + (s1[1] - s0[1]) * e;
      actualizarFijo();
      if (k < 1) anim.current = requestAnimationFrame(paso);
    };
    anim.current = requestAnimationFrame(paso);
  }
  /** Un tooltip por cada pieza del registro elegido (1, 2…); el de la izquierda se abre hacia la izquierda y el otro hacia la derecha. */
  function actualizarFijo() {
    const fdis = fijoRef.current;
    if (!fdis.length || !lienzo.current) return;
    const pos = fdis.flatMap((f) => {
      const els = lienzo.current!.querySelectorAll(`g.${aIdLibreria(f)}`);
      const el = els.length > 1 && f >= 70 ? els[1] : els[0]; // dentición decidua: gráfico superior (0) e inferior (1)
      if (!el) return [];
      const r = el.getBoundingClientRect();
      return [{ f, cx: r.left + r.width / 2, izq: r.left, der: r.right, y: r.top + r.height / 2 }];
    });
    const media = pos.reduce((a, p) => a + p.cx, 0) / (pos.length || 1);
    setTipsFijos(pos.map((p) => {
      const lado: "izq" | "der" = pos.length > 1 ? (p.cx < media ? "izq" : "der") : "der";
      return { fdi: p.f, y: p.y, lado, x: lado === "izq" ? p.izq : p.der };
    }));
  }
  function soltarFijo() { fijoRef.current = []; setTipsFijos([]); setRegSel(null); }
  const centroDibujo = (): [number, number] => { const { W, H } = geo(); return [W / 2, H / 2]; };

  // La librería añade un <title> a cada pieza (tooltip nativo del navegador): se quita para usar solo el propio.
  useEffect(() => {
    const L = lienzo.current!;
    const limpiar = () => L.querySelectorAll("svg.Odontogram title").forEach((t) => t.remove());
    limpiar();
    const mo = new MutationObserver(limpiar);
    mo.observe(L, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);

  // Montaje: tamaño inicial, vista centrada y recálculo si cambia el contenido (rótulos, dentición) o la ventana
  useLayoutEffect(() => {
    pintar(zoomRef.current);
    const [cx, cy] = centroDibujo();
    lienzo.current!.scrollLeft = cx * zoomRef.current; lienzo.current!.scrollTop = cy * zoomRef.current;
    const ro = new ResizeObserver(() => pintar(zoomRef.current));
    ro.observe(interior.current!); ro.observe(lienzo.current!);
    return () => { ro.disconnect(); cancelAnimationFrame(anim.current); };
  }, []);

  /** Acerca el gráfico a un registro: selecciona sus piezas y agranda esas piezas centrándolas en la vista. */
  function enfocarRegistro(h: HallazgoFila) {
    const fdis = h.pieza_fdi_fin ? [h.pieza_fdi, h.pieza_fdi_fin] : [h.pieza_fdi];
    setDenticion(denticionDePieza(h.pieza_fdi));
    cambiarSeleccion(fdis);
    setReinicio((n) => n + 1);
    fijoRef.current = fdis;
    setRegSel(h.id);
    setEnfoque({ fdis, n: Date.now() });
  }

  useEffect(() => {
    if (!enfoque || !lienzo.current || !interior.current) return;
    const t = setTimeout(() => {
      const origen = interior.current!.getBoundingClientRect(), z = zoomRef.current;
      const centros = enfoque.fdis.flatMap((f) => {
        const els = lienzo.current!.querySelectorAll(`g.${aIdLibreria(f)}`);
        const el = els.length > 1 && f >= 70 ? els[1] : els[0]; // dentición decidua: gráfico superior (0) e inferior (1)
        if (!el) return [];
        const r = el.getBoundingClientRect();
        return [[(r.left + r.width / 2 - origen.left) / z, (r.top + r.height / 2 - origen.top) / z]];
      });
      if (!centros.length) return;
      const cx = centros.reduce((a, c) => a + c[0], 0) / centros.length;
      const cy = centros.reduce((a, c) => a + c[1], 0) / centros.length;
      irA(enfoque.fdis.length > 1 ? 1.5 : 2.2, [cx, cy]);
    }, 90);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enfoque]);

  // ── Mover el dibujo arrastrando (manita) ──
  const arrastre = useRef<{ x: number; y: number; sl: number; st: number; movido: boolean } | null>(null);
  const ignorarClic = useRef(false);
  const [arrastrando, setArrastrando] = useState(false);
  function empezarArrastre(e: React.PointerEvent) {
    if (e.button !== 0 || e.pointerType !== "mouse" || !lienzo.current) return;
    const L = lienzo.current;
    arrastre.current = { x: e.clientX, y: e.clientY, sl: L.scrollLeft, st: L.scrollTop, movido: false };
    const mover = (ev: PointerEvent) => {
      const a = arrastre.current; if (!a) return;
      const dx = ev.clientX - a.x, dy = ev.clientY - a.y;
      if (!a.movido && Math.hypot(dx, dy) < 5) return;
      if (!a.movido) { a.movido = true; cancelAnimationFrame(anim.current); setArrastrando(true); setTip(null); }
      L.scrollLeft = a.sl - dx; L.scrollTop = a.st - dy;
    };
    const soltar = () => {
      window.removeEventListener("pointermove", mover); window.removeEventListener("pointerup", soltar);
      if (arrastre.current?.movido) { ignorarClic.current = true; setTimeout(() => { ignorarClic.current = false; }, 0); }
      arrastre.current = null; setArrastrando(false);
    };
    window.addEventListener("pointermove", mover); window.addEventListener("pointerup", soltar);
  }

  function alMover(e: React.MouseEvent) {
    if (arrastre.current?.movido) return;
    const g = (e.target as Element).closest?.('g[class*="teeth-"]');
    const m = g?.getAttribute("class")?.match(/teeth-(\d+)/);
    if (!m) { if (tip) setTip(null); return; }
    setTip({ x: e.clientX, y: e.clientY, fdi: desdeFdiLibreria(m[1], denticion) });
  }

  function cambiarSeleccion(nueva: number[]) { soltarFijo(); setSeleccion(nueva); setBor((b) => (b.fin === null ? b : { ...b, fin: null })); }
  function deseleccionar(p?: number) {
    cambiarSeleccion(p ? seleccion.filter((x) => x !== p) : []);
    setReinicio((n) => n + 1);
  }
  function cambiarDenticion(d: Denticion) {
    setDenticion(d); cambiarSeleccion([]); setFiltro(""); setReinicio((n) => n + 1);
  }
  function restablecerVista() {
    setFiltro(""); setFiltrando(false); cambiarSeleccion([]); setReinicio((n) => n + 1);
    irA(ZOOM_BASE, centroDibujo());
  }

  const deLaSeleccion = todos.filter((h) => seleccion.includes(h.pieza_fdi) || (!!h.pieza_fdi_fin && seleccion.includes(h.pieza_fdi_fin)));

  return (
    <div className="app">
      <header className="cabecera">
        <div className="marca-bloque">
          <img src={LOGO_URL} alt="Logo" className="logo-app" />
          <div>
            <h1>Odontograma <span className="demo">DEMO</span></h1>
            <p>NTS N.° 150-MINSA/2019/DGIESP</p>
          </div>
        </div>
        <div className="acciones">
          <div className="segmentado" role="group" aria-label="Dentición">
            {([["adulto", "Permanente"], ["infantil", "Decidua"]] as const).map(([v, t]) => (
              <button key={v} aria-pressed={denticion === v} onClick={() => cambiarDenticion(v)}>{t}</button>
            ))}
          </div>
          <span className="sep-v" />
          <div className="grupo-datos">
            <button className="btn suave" onClick={() => { if (confirm("¿Volver a los hallazgos de ejemplo?")) { setDatos(hallazgosEjemplo()); restablecerVista(); } }}><Wand2 size={15} /> Cargar ejemplo</button>
            <button className="btn suave peligro" onClick={() => { if (confirm("¿Borrar todos los hallazgos de esta dentición?")) setDatos((d) => ({ ...d, [denticion]: [] })); }}><Trash2 size={15} /> Vaciar</button>
          </div>
          <span className="sep-v" />
          <button className="btn primario" onClick={() => setExpediente(true)}><Printer size={15} /> Imprimir expediente</button>
        </div>
      </header>

      <main className="rejilla">
        <section className="tarjeta">
          <div className="lienzo-marco">
            <div className={`lienzo ${arrastrando ? "arrastrando" : ""}`} ref={lienzo} onPointerDown={empezarArrastre} onClickCapture={(e) => { if (ignorarClic.current) { e.stopPropagation(); e.preventDefault(); } }} onMouseMove={alMover} onMouseLeave={() => setTip(null)} onScroll={() => { setTip(null); actualizarFijo(); }}>
              <div className="lienzo-marco-escala" ref={marco}>
              <div className="lienzo-interior" ref={interior}>
                <OdontogramaMinsa hallazgos={hallazgos} denticion={denticion} seleccion={seleccion} claveReinicio={reinicio}
                  onSeleccion={cambiarSeleccion} />
              </div>
              </div>
            </div>
            <span className="lado izq">DERECHA</span>
            <span className="lado der">IZQUIERDA</span>

            <div className="barra-flotante">
              {filtrando && (
                <div className="menu-filtro">
                  {[["", "Todos los hallazgos"] as const, ...codigosPresentes.map((c) => [c, HALLAZGO_POR_CODIGO[c]?.nombre ?? c] as const)].map(([c, nombre]) => (
                    <button key={c || "todos"} className={filtro === c ? "activo" : ""} onClick={() => { setFiltro(c); setFiltrando(false); }}>{nombre}</button>
                  ))}
                </div>
              )}
              <div className="herramientas">
                <button title="Filtrar por hallazgo" aria-label="Filtrar por hallazgo" aria-pressed={!!filtro || filtrando} onClick={() => setFiltrando((v) => !v)}><Filter size={16} /></button>
                <span className="sep" />
                <button disabled={zoom <= ZOOM_MIN} onClick={() => irA(zoomRef.current - 0.2, undefined, 300)} aria-label="Reducir"><ZoomOut size={16} /></button>
                <span className="zoom">{Math.round(zoom * 100)}%</span>
                <button disabled={zoom >= ZOOM_MAX} onClick={() => irA(zoomRef.current + 0.2, undefined, 300)} aria-label="Ampliar"><ZoomIn size={16} /></button>
                <span className="sep" />
                <button title="Restablecer zoom, filtro y selección" aria-label="Restablecer" onClick={restablecerVista}><RotateCcw size={16} /></button>
                <span className="leyenda-wrap">
                  <button aria-label="Leyenda de colores"><Info size={16} /></button>
                  <span className="leyenda">
                    <span><i style={{ background: hex("azul") }} />Buen estado / no patológico</span>
                    <span><i style={{ background: hex("rojo") }} />Mal estado / patológico</span>
                  </span>
                </span>
              </div>
            </div>
          </div>
          <p className="ayuda"><MousePointerClick size={14} /> Clic en uno o varios dientes para seleccionarlos (otro clic los deselecciona). Arrastre el fondo para moverse.</p>
        </section>

        <div className="columna">
          <div className="resumen">
            {([
              ["Piezas con registros", resumen.piezas, piezasDeLaDenticion.length, "#016d94"],
              ["Mal estado (rojo)", resumen.rojos, todos.length, hex("rojo")],
              ["Buen estado (azul)", resumen.azules, todos.length, hex("azul")],
            ] as const).map(([t, v, total, color]) => (
              <div key={t} className="mini">
                <p className="et">{t}</p>
                <p className="num" style={{ color }}>{v}<span> / {total}</span></p>
              </div>
            ))}
          </div>

          <section className="tarjeta panel">
            <div className="pestanas" role="tablist">
              <button role="tab" aria-selected={panel === "registrar"} onClick={() => setPanel("registrar")}><ClipboardPlus size={16} /> Registrar hallazgo</button>
              <button role="tab" aria-selected={panel === "registros"} onClick={() => setPanel("registros")}><List size={16} /> Registros <span className="cuenta">{hallazgos.length}</span></button>
            </div>

            {panel === "registrar" ? (
              <div className="form">
                <div className="paso">
                  <span className="n">1</span>
                  <div className="paso-cuerpo">
                    <div className="sel-cab">
                      <span className="lbl">Piezas dentarias {seleccion.length > 0 && <span className="cuenta">{seleccion.length}</span>}</span>
                      {seleccion.length > 0 && <button className="enlace" onClick={() => deseleccionar()}><X size={13} /> Deseleccionar todas</button>}
                    </div>
                    {seleccion.length === 0 ? (
                      <p className="vacio-pieza"><MousePointerClick size={16} /> Seleccione uno o más dientes en el odontograma</p>
                    ) : (
                      <>
                        <div className="pz-lista">
                          {orden.map((p) => (
                            <span key={p} className="pz">{p}<button aria-label={`Deseleccionar pieza ${p}`} onClick={() => deseleccionar(p)}><X size={12} /></button></span>
                          ))}
                        </div>
                        {seleccion.length === 1 && <p className="sub">{ubicacion(seleccion[0]).arcada} · {ubicacion(seleccion[0]).lado} · cuadrante {ubicacion(seleccion[0]).cuadrante}</p>}
                        {deLaSeleccion.length > 0 && (
                          <div className="chips">
                            {deLaSeleccion.map((h) => { const c = hex(h.color); return <span key={h.id} className="chip" style={{ background: c + "1a", color: c, borderColor: c + "55" }}>{h.pieza_fdi} · {HALLAZGO_POR_CODIGO[h.codigo_nts]?.nombre ?? h.codigo_nts}</span>; })}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {seleccion.length > 1 && (
                  <div className="modo">
                    <div className="segmentado chico" role="group" aria-label="Hallazgo por pieza">
                      {([["igual", "Mismo hallazgo para todas"], ["distinto", "Distinto por pieza"]] as const).map(([v, t]) => (
                        <button key={v} aria-pressed={modo === v} onClick={() => setModo(v)}>{t}</button>
                      ))}
                    </div>
                  </div>
                )}

                {!distinto ? (
                  <div className="paso">
                    <span className="n">2</span>
                    <div className="paso-col">
                      <EditorHallazgo b={bor} set={(p) => setBor((x) => ({ ...x, ...p }))} modo="igual" seleccion={seleccion} pieza={null}
                        piezasDeLaDenticion={piezasDeLaDenticion} disabled={seleccion.length === 0} />
                    </div>
                  </div>
                ) : (
                  <div className="por-pieza">
                    <p className="sub">Elija el hallazgo de cada pieza ({listas} de {orden.length} listas).</p>
                    {evPiezas.map(({ p, ev }) => (
                      <div key={p} className={`pieza-card ${ev.valido ? "lista" : ""}`}>
                        <div className="pieza-card-cab">
                          <span className="pz-num">{p}</span>
                          <span className="sub">{ubicacion(p).arcada} · {ubicacion(p).lado}</span>
                          {ev.valido && <Check size={15} className="ok" />}
                          <button className="enlace" title="Copiar este hallazgo a todas las demás piezas seleccionadas"
                            disabled={!borDe(p).codigo}
                            onClick={() => setPorPieza((m) => Object.fromEntries(orden.map((q) => [q, q === p ? borDe(p) : { ...borDe(p), fin: null }])))}>
                            <Copy size={13} /> Copiar a todas
                          </button>
                        </div>
                        <EditorHallazgo b={borDe(p)} set={(parcial) => setBorPieza(p, parcial)} modo="pieza" seleccion={seleccion} pieza={p}
                          piezasDeLaDenticion={piezasDeLaDenticion} />
                      </div>
                    ))}
                  </div>
                )}

                <div className="fila pie">
                  <button className="btn primario" disabled={!puedeAgregar} onClick={agregar}><Plus size={16} /> Agregar al odontograma</button>
                  <button className="btn" onClick={limpiarFormulario}><Eraser size={15} /> Limpiar</button>
                </div>
              </div>
            ) : hallazgos.length === 0 ? <p className="sub">Sin registros.</p> : (
              <div className={`lista-wrap ${masAbajo ? "hay-abajo" : ""} ${masArriba ? "hay-arriba" : ""}`}>
              <ul className="lista cards" ref={listaRef} onScroll={actualizarMas}>
                {hallazgos.map((h) => {
                  const d = HALLAZGO_POR_CODIGO[h.codigo_nts];
                  const c = hex(h.color);
                  const piezas = h.pieza_fdi_fin ? `${h.pieza_fdi}–${h.pieza_fdi_fin}` : String(h.pieza_fdi);
                  const sigla = d ? siglaVisible(d, h.zona) || d.codigo : h.codigo_nts;
                  const activa = regSel === h.id;
                  const detalle = [h.superficies.length ? `Superficies: ${h.superficies.join(", ")}` : "", h.descripcion ?? ""].filter(Boolean).join(" · ");
                  return (
                    <li key={h.id} className={`reg-card ${activa ? "activa" : ""} ${h.color === "rojo" ? "rojo" : "azul"}`} style={{ ["--estado" as string]: c }} onClick={(e) => { enfocarRegistro(h); mostrarCard(e.currentTarget); }} title="Acercar en el odontograma">
                      <span className="reg-icono">{sigla}</span>
                      <div className="reg-cuerpo">
                        <div className="reg-cab">
                          <p className="reg-tit">{d?.nombre ?? h.codigo_nts}</p>
                          <span className="reg-num">{piezas}</span>
                        </div>
                        <p className="reg-desc">{detalle || (h.color === "azul" ? "Pieza en buen estado." : "Hallazgo patológico registrado.")}</p>
                        <div className="reg-pie">
                          <span className="reg-chip"><i style={{ background: c }} />{h.color === "azul" ? "Buen estado" : "Patológico"}</span>
                          <span className="reg-chip"><MapPin size={12} /> {ubicacion(h.pieza_fdi).arcada} · {ubicacion(h.pieza_fdi).lado}</span>
                          <button className="quitar" aria-label="Quitar registro" title="Quitar registro" onClick={(e) => { e.stopPropagation(); quitar(h.id); }}><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {masArriba && <button className="mas-arriba" aria-label="Ver registros anteriores" title="Ver registros anteriores" onClick={() => listaRef.current?.scrollBy({ top: -220, behavior: "smooth" })}><ChevronUp size={20} /></button>}
              {masAbajo && <button className="mas-abajo" aria-label="Ver más registros" title="Ver más registros" onClick={() => listaRef.current?.scrollBy({ top: 220, behavior: "smooth" })}><ChevronDown size={20} /></button>}
              </div>
            )}
          </section>
        </div>
      </main>
      {(tip ? [{ ...tip, lado: tip.x > window.innerWidth - 320 ? "izq" as const : "der" as const, fijo: false }] : tipsFijos.map((t) => ({ ...t, fijo: true }))).map((t) => {
        const items = hallazgos.filter((h) => h.pieza_fdi === t.fdi || h.pieza_fdi_fin === t.fdi);
        const u = ubicacion(t.fdi);
        const d = t.fijo ? 12 : 14;
        const izq = t.lado === "izq";
        return (
          <div key={t.fdi} className={`tooltip ${t.fijo ? "fijo" : ""}`}
            style={{ left: izq ? t.x - d : t.x + d, top: t.fijo ? t.y : t.y + d, transform: `${izq ? "translateX(-100%)" : ""}${t.fijo ? " translateY(-50%)" : ""}` || undefined }}>
            <p className="tt-tit">Pieza {t.fdi} <small>{u.arcada} · {u.lado}</small></p>
            {items.length === 0 ? <p className="tt-vacio">Sin hallazgos</p> : items.map((h) => {
              const dd = HALLAZGO_POR_CODIGO[h.codigo_nts];
              return (
                <p key={h.id} className="tt-item">
                  <i style={{ background: hex(h.color) }} />
                  <span><b>{dd?.nombre ?? h.codigo_nts}</b>
                    <small>{[h.pieza_fdi_fin ? `Piezas ${h.pieza_fdi}–${h.pieza_fdi_fin}` : "", h.superficies.length ? `Superficies: ${h.superficies.join(", ")}` : "", h.color === "azul" ? "Buen estado" : "Patológico", h.descripcion ?? ""].filter(Boolean).join(" · ")}</small>
                  </span>
                </p>
              );
            })}
            {items.length > 0 && (
              <div className="tt-plan">
                <p className="tt-plan-tit"><ClipboardList size={12} /> Plan de tratamiento sugerido</p>
                <ul>{planDe(items).map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            )}
          </div>
        );
      })}
      <footer className="pie-app">{COPYRIGHT}</footer>
      {expediente && <Expediente adulto={datos.adulto} infantil={datos.infantil} onCerrar={() => setExpediente(false)} />}
    </div>
  );
}
