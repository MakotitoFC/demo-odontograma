import { BadgeCheck, FileText, Lock, PenLine, Phone, Smartphone, Printer, ShieldCheck, Unlock, X } from "lucide-react";
import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { HALLAZGO_POR_CODIGO, hex, siglaVisible } from "@/lib/odontograma/nomenclaturaMinsa";
import type { HallazgoFila } from "@/lib/odontograma/tipos";
import { COPYRIGHT, LOGO_URL } from "./config";
import { SubirLogo } from "./SubirLogo";
import { FirmaPad } from "./FirmaPad";
import { OdontogramaMinsa } from "./odontograma/OdontogramaMinsa";
import { sha256 } from "./sha256";

/* Diseño tomado del talonario de recetas del sistema (solo como ejemplo de color y forma):
   logo + título en cursiva azul, datos del consultorio, doble línea azul, rótulo serif en cursiva,
   marca de agua y «Fecha:» al pie. Datos del consultorio tomados de la configuración por defecto del sistema. */
const AZUL = "#1c75bc";
const MEMBRETE = {
  titulo: "Mego Zárate",
  subtitulo: "Consultorio Odontológico",
  direccion: "Av. Manuel Vera Enriquez 497 - Casino Militar - Urb. Las Quintanas - Trujillo",
  fijo: "044 - 294773",
  movil: "926 911 018",
  horario: "Atención de: 6:00 a. m. a 12:00 p. m. - 4:00 p. m. a 8:00 p. m.",
};

const fechaLarga = (d: Date) => [d.getDate(), d.getMonth() + 1, d.getFullYear()].map((n, i) => String(n).padStart(i === 2 ? 4 : 2, "0")).join(" / ");
const fechaHora = (d: Date) => `${fechaLarga(d)}  ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;

interface Firmado { hash: string; en: Date }

export function Expediente({ adulto, infantil, onCerrar }: { adulto: HallazgoFila[]; infantil: HallazgoFila[]; onCerrar: () => void }) {
  const hoy = useMemo(() => new Date(), []);
  const [pac, setPac] = useState({ nombre: "Paciente de ejemplo", dni: "00000000", edad: "30", sexo: "F", hc: "HC-000123", telefono: "900 000 000" });
  const [odo, setOdo] = useState({ nombre: "C.D. Odontólogo de ejemplo", cop: "COP 00000" });
  const [esp, setEsp] = useState("");
  const [obs, setObs] = useState("");
  const [rubrica, setRubrica] = useState<string | null>(null);
  const [logo, setLogo] = useState<string>(LOGO_URL);
  const [firmado, setFirmado] = useState<Firmado | null>(null);

  const todos = useMemo(() => [...adulto, ...infantil].sort((a, b) => a.pieza_fdi - b.pieza_fdi), [adulto, infantil]);
  const resumenDe = (lista: HallazgoFila[]) => {
    const piezas = new Set<number>();
    for (const h of lista) { piezas.add(h.pieza_fdi); if (h.pieza_fdi_fin) piezas.add(h.pieza_fdi_fin); }
    const rojos = lista.filter((h) => h.color === "rojo").length;
    return { piezas: piezas.size, rojos, azules: lista.length - rojos };
  };

  /** El código cubre todo el contenido clínico: si algo cambia, el código ya no coincide. */
  function firmar() {
    const en = new Date();
    const contenido = JSON.stringify({
      pac, odo, esp, obs, fecha: en.toISOString(),
      hallazgos: todos.map((h) => [h.pieza_fdi, h.pieza_fdi_fin, h.codigo_nts, h.estado, h.superficies, h.zona, h.descripcion]),
    });
    setFirmado({ hash: sha256(contenido).toUpperCase(), en });
  }
  const bloqueado = !!firmado;
  const hashFmt = firmado ? firmado.hash.slice(0, 32).match(/.{1,8}/g)!.join("  ") : "";
  const campo = (k: keyof typeof pac) => ({ value: pac[k], disabled: bloqueado, onChange: (e: React.ChangeEvent<HTMLInputElement>) => setPac({ ...pac, [k]: e.target.value }) });

  const bloque = (titulo: string, lista: HallazgoFila[], den: "adulto" | "infantil") => {
    const resumen = resumenDe(lista);
    return (
    <section className="ex-seccion ex-evitar">
      <h3 className="ex-h3">{titulo}</h3>
      <div className="ex-fig-fila">
        <div className="ex-fig">
          <span className="ex-lado izq">DERECHA</span><span className="ex-lado der">IZQUIERDA</span>
          <OdontogramaMinsa hallazgos={lista} denticion={den} seleccion={[]} onSeleccion={() => {}} soloLectura />
        </div>
        <div className="ex-lateral">
          <div className="ex-kpis">
            {([["Piezas con registros", resumen.piezas, AZUL], ["Patológicos (rojo)", resumen.rojos, hex("rojo")], ["Buen estado (azul)", resumen.azules, hex("azul")]] as const).map(([t, v, c]) => (
              <div key={t}><b style={{ color: c }}>{v}</b><span>{t}</span></div>
            ))}
          </div>
          <div className="ex-leyenda">
            <p className="ex-mini">Leyenda</p>
            <p><i style={{ background: hex("azul") }} />Azul: buen estado / no patológico</p>
            <p><i style={{ background: hex("rojo") }} />Rojo: mal estado / patológico</p>
            <p className="ex-nota">Simbología según NTS N.° 150-MINSA/2019/DGIESP.</p>
          </div>
        </div>
      </div>
    </section>
    );
  };

  const contenido = (
    <div className="exp-overlay">
      {/* ── Barra superior y panel de datos (no se imprimen) ── */}
      <div className="exp-barra no-imprimir">
        <div className="exp-barra-tit"><FileText size={18} /> Expediente · Odontograma</div>
        <div className="exp-barra-acc">
          <button className="btn primario" onClick={() => window.print()}><Printer size={16} /> Imprimir / Guardar PDF</button>
          <button className="btn" onClick={onCerrar}><X size={16} /> Cerrar</button>
        </div>
      </div>

      <div className="exp-cuerpo">
        <aside className="exp-lateral-form no-imprimir">
          <h4>Paciente</h4>
          <label>Nombres y apellidos<input {...campo("nombre")} /></label>
          <div className="dos"><label>DNI<input {...campo("dni")} /></label><label>Edad<input {...campo("edad")} /></label></div>
          <div className="dos"><label>Sexo<input {...campo("sexo")} /></label><label>N.° de historia<input {...campo("hc")} /></label></div>
          <label>Teléfono<input {...campo("telefono")} /></label>
          <h4>Odontólogo</h4>
          <label>Nombre<input value={odo.nombre} disabled={bloqueado} onChange={(e) => setOdo({ ...odo, nombre: e.target.value })} /></label>
          <label>Colegiatura<input value={odo.cop} disabled={bloqueado} onChange={(e) => setOdo({ ...odo, cop: e.target.value })} /></label>
          <h4>Notas</h4>
          <label>Especificaciones<textarea rows={3} value={esp} disabled={bloqueado} onChange={(e) => setEsp(e.target.value)} /></label>
          <label>Observaciones<textarea rows={3} value={obs} disabled={bloqueado} onChange={(e) => setObs(e.target.value)} /></label>

          <h4>Logo del documento</h4>
          <SubirLogo logo={logo} porDefecto={LOGO_URL} onChange={setLogo} disabled={bloqueado} />
          <h4>Firma digital</h4>
          <FirmaPad valor={rubrica} onChange={setRubrica} disabled={bloqueado} />
          {!firmado ? (
            <button className="btn primario ancho" onClick={firmar}><PenLine size={16} /> Firmar digitalmente</button>
          ) : (
            <>
              <p className="exp-ok"><BadgeCheck size={16} /> Documento firmado. El contenido está bloqueado.</p>
              <button className="btn ancho" onClick={() => setFirmado(null)}><Unlock size={15} /> Quitar firma para editar</button>
            </>
          )}
          <p className="exp-aviso">Demostración: el sello se genera con un código SHA-256 del contenido (detecta cambios) pero no usa un certificado digital con validez legal.</p>
        </aside>

        {/* ── Hoja imprimible ── */}
        <div className="exp-scroll">
          <article className="hoja">
            <div className="marca-agua" aria-hidden="true"><img src={logo} alt="" /></div>

            <header className="ex-membrete">
              <div className="ex-marca">
                <img src={logo} alt="Logo" className="ex-logo" />
                <div>
                  <p className="ex-titulo">{MEMBRETE.titulo}</p>
                  <p className="ex-subtitulo">{MEMBRETE.subtitulo}</p>
                </div>
              </div>
              <p className="ex-dir">{MEMBRETE.direccion}</p>
              <p className="ex-tel"><span><Phone size={11} strokeWidth={2.4} /> {MEMBRETE.fijo}</span><span><Smartphone size={11} strokeWidth={2.4} /> {MEMBRETE.movil}</span></p>
              <p className="ex-hor">{MEMBRETE.horario}</p>
              <div className="ex-doble"><i /><i /></div>
            </header>

            <div className="ex-cabecera">
              <div>
                <h2 className="ex-rotulo">ODONTOGRAMA</h2>
                <p className="ex-sub">Expediente clínico · NTS N.° 150-MINSA/2019/DGIESP</p>
              </div>
              <div className="ex-folio"><span>N.° de historia</span><b>{pac.hc || "—"}</b></div>
            </div>

            <section className="ex-datos ex-evitar">
              <div className="c2"><span>Paciente</span><b>{pac.nombre || "—"}</b></div>
              <div><span>DNI</span><b>{pac.dni || "—"}</b></div>
              <div><span>Edad</span><b>{pac.edad ? `${pac.edad} años` : "—"}</b></div>
              <div><span>Sexo</span><b>{pac.sexo || "—"}</b></div>
              <div><span>Teléfono</span><b>{pac.telefono || "—"}</b></div>
              <div className="c2"><span>Odontólogo tratante</span><b>{odo.nombre}</b></div>
              <div><span>Colegiatura</span><b>{odo.cop}</b></div>
              <div><span>Fecha de emisión</span><b>{fechaLarga(hoy)}</b></div>
            </section>

            {bloque("Dentición permanente", adulto, "adulto")}
            {infantil.length > 0 && bloque("Dentición decidua", infantil, "infantil")}

            <section className="ex-seccion">
              <h3 className="ex-h3">Registro de hallazgos <small>({todos.length})</small></h3>
              {todos.length === 0 ? <p className="ex-vacio">Sin hallazgos registrados.</p> : (
                <table className="ex-tabla">
                  <thead><tr><th>N.°</th><th>Pieza(s)</th><th>Hallazgo</th><th>Símbolo</th><th>Superficies</th><th>Estado</th><th>Observación</th></tr></thead>
                  <tbody>
                    {todos.map((h, i) => {
                      const d = HALLAZGO_POR_CODIGO[h.codigo_nts], c = hex(h.color);
                      return (
                        <tr key={h.id}>
                          <td>{i + 1}</td>
                          <td><b>{h.pieza_fdi_fin ? `${h.pieza_fdi}–${h.pieza_fdi_fin}` : h.pieza_fdi}</b></td>
                          <td>{d?.nombre ?? h.codigo_nts}</td>
                          <td><b style={{ color: c }}>{d ? siglaVisible(d, h.zona) || d.codigo : h.codigo_nts}</b></td>
                          <td>{h.superficies.length ? h.superficies.join(", ") : "—"}</td>
                          <td><span className="ex-estado" style={{ color: c, borderColor: c }}>{h.color === "azul" ? "Buen estado" : "Patológico"}</span></td>
                          <td>{h.descripcion ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </section>

            <section className="ex-notas ex-evitar">
              <div><h4>Especificaciones</h4><p>{esp || "—"}</p></div>
              <div><h4>Observaciones</h4><p>{obs || "—"}</p></div>
            </section>

            <section className="ex-firma ex-evitar">
              <div className="ex-firma-izq">
                {rubrica && <img src={rubrica} alt="Rúbrica del odontólogo" />}
                <div className={`ex-linea ${rubrica ? "" : "sin"}`}>
                  <b>{odo.nombre}</b>
                  <span>{odo.cop} · Odontólogo tratante</span>
                </div>
              </div>
              {firmado ? (
                <div className="ex-sello">
                  <div className="ex-sello-cab"><ShieldCheck size={22} /><div><b>FIRMADO DIGITALMENTE</b><span>Sello de integridad del documento</span></div></div>
                  <dl>
                    <dt>Firmante</dt><dd>{odo.nombre} · {odo.cop}</dd>
                    <dt>Fecha y hora</dt><dd>{fechaHora(firmado.en)}</dd>
                    <dt>Algoritmo</dt><dd>SHA-256</dd>
                    <dt>Código</dt><dd className="mono">{hashFmt}</dd>
                  </dl>
                  <p>Cualquier modificación posterior del contenido invalida este código.</p>
                </div>
              ) : (
                <div className="ex-sello vacio"><Lock size={18} /><span>Sello de firma digital<br />(pendiente de firmar)</span></div>
              )}
            </section>

            <footer className="ex-pie">
              <p className="ex-fecha">Fecha: <span>{fechaLarga(firmado?.en ?? hoy)}</span></p>
              <p className="ex-nota">{COPYRIGHT}</p>
            </footer>
          </article>
        </div>
      </div>
    </div>
  );

  return createPortal(contenido, document.body);
}
