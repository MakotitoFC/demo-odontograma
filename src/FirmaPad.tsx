import { Eraser } from "lucide-react";
import { useEffect, useRef } from "react";

/** Lienzo para dibujar la rúbrica con el mouse, el dedo o un lápiz. Devuelve la imagen (PNG transparente) al terminar cada trazo. */
export function FirmaPad({ valor, onChange, disabled }: { valor: string | null; onChange: (png: string | null) => void; disabled?: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  const dibujando = useRef(false);

  useEffect(() => {
    const c = cv.current!, ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    if (valor) { const img = new Image(); img.onload = () => ctx.drawImage(img, 0, 0); img.src = valor; }
  }, [valor]);

  function punto(e: React.PointerEvent) {
    const c = cv.current!, r = c.getBoundingClientRect();
    return [(e.clientX - r.left) * (c.width / r.width), (e.clientY - r.top) * (c.height / r.height)] as const;
  }
  function inicio(e: React.PointerEvent) {
    if (disabled) return;
    const ctx = cv.current!.getContext("2d")!;
    cv.current!.setPointerCapture(e.pointerId);
    dibujando.current = true;
    ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#0f2a5c";
    const [x, y] = punto(e); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 0.01, y); ctx.stroke();
  }
  function mover(e: React.PointerEvent) {
    if (!dibujando.current) return;
    const ctx = cv.current!.getContext("2d")!, [x, y] = punto(e);
    ctx.lineTo(x, y); ctx.stroke();
  }
  function fin() {
    if (!dibujando.current) return;
    dibujando.current = false;
    onChange(cv.current!.toDataURL("image/png"));
  }

  return (
    <div className={`fpad ${disabled ? "off" : ""}`}>
      <canvas ref={cv} width={600} height={200} onPointerDown={inicio} onPointerMove={mover} onPointerUp={fin} onPointerCancel={fin} />
      {!valor && <span className="fpad-hint">Dibuje aquí la rúbrica (opcional)</span>}
      <button type="button" className="fpad-borrar" disabled={disabled || !valor} onClick={() => onChange(null)} title="Borrar rúbrica"><Eraser size={14} /></button>
    </div>
  );
}
