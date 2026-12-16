import { CheckCircle2, RotateCcw, UploadCloud, X } from "lucide-react";
import { useRef, useState } from "react";

const MAX = 2 * 1024 * 1024; // 2 MB
const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/** Selector de logo con zona para arrastrar, validación y barra de progreso de la carga. */
export function SubirLogo({ logo, porDefecto, onChange, disabled = false }: {
  logo: string; porDefecto: string; onChange: (url: string) => void; disabled?: boolean;
}) {
  const entrada = useRef<HTMLInputElement>(null);
  const lector = useRef<FileReader | null>(null);
  const [pct, setPct] = useState<number | null>(null); // null = sin carga en curso
  const [archivo, setArchivo] = useState<{ nombre: string; peso: number } | null>(null);
  const [listo, setListo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [encima, setEncima] = useState(false);

  function cargar(f: File | undefined) {
    if (!f || disabled) return;
    setError(null); setListo(false);
    if (!f.type.startsWith("image/")) return setError("El archivo debe ser una imagen (PNG, JPG, SVG…).");
    if (f.size > MAX) return setError(`La imagen pesa ${kb(f.size)}; el máximo es 2 MB.`);
    setArchivo({ nombre: f.name, peso: f.size }); setPct(0);
    const r = new FileReader();
    lector.current = r;
    r.onprogress = (e) => { if (e.lengthComputable) setPct(Math.min(95, Math.round((e.loaded / e.total) * 100))); };
    r.onerror = () => { setPct(null); setError("No se pudo leer el archivo."); };
    r.onabort = () => { setPct(null); setArchivo(null); };
    r.onload = () => {
      setPct(100);
      // se mantiene un instante al 100 % para que la barra se vea completarse
      setTimeout(() => { onChange(String(r.result)); setPct(null); setListo(true); }, 500);
    };
    r.readAsDataURL(f);
  }
  function cancelar() { lector.current?.abort(); setPct(null); setArchivo(null); }

  const cargando = pct !== null;
  return (
    <div className={`sl ${disabled ? "off" : ""}`}>
      <input ref={entrada} type="file" accept="image/*" disabled={disabled} onChange={(e) => { cargar(e.target.files?.[0]); e.target.value = ""; }} />

      {cargando ? (
        <div className="sl-carga" role="status" aria-live="polite">
          <div className="sl-carga-cab">
            <span className="sl-nombre" title={archivo?.nombre}>{archivo?.nombre}</span>
            <button type="button" className="sl-x" onClick={cancelar} aria-label="Cancelar carga"><X size={14} /></button>
          </div>
          <div className="sl-barra" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div>
          <div className="sl-carga-pie"><span>{pct === 100 ? "Procesando…" : "Subiendo…"}</span><b>{pct}%</b></div>
        </div>
      ) : (
        <button type="button" disabled={disabled} className={`sl-zona ${encima ? "encima" : ""}`}
          onClick={() => entrada.current?.click()}
          onDragOver={(e) => { e.preventDefault(); if (!disabled) setEncima(true); }}
          onDragLeave={() => setEncima(false)}
          onDrop={(e) => { e.preventDefault(); setEncima(false); cargar(e.dataTransfer.files?.[0]); }}>
          <span className="sl-prev"><img src={logo} alt="" /></span>
          <span className="sl-txt">
            <b><UploadCloud size={15} /> Arrastre o elija una imagen</b>
            <small>PNG, JPG o SVG · máx. 2 MB</small>
          </span>
        </button>
      )}

      {error && <p className="sl-error">{error}</p>}
      {!cargando && listo && archivo && !error && (
        <p className="sl-ok"><CheckCircle2 size={14} /> <span>{archivo.nombre} <em>({kb(archivo.peso)})</em> cargado</span></p>
      )}
      {logo !== porDefecto && !cargando && (
        <button type="button" className="enlace" disabled={disabled} onClick={() => { onChange(porDefecto); setListo(false); setArchivo(null); }}>
          <RotateCcw size={13} /> Restaurar logo del consultorio
        </button>
      )}
    </div>
  );
}
