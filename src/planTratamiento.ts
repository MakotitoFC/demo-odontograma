import type { HallazgoFila } from "@/lib/odontograma/tipos";

/** Tratamientos sugeridos por hallazgo (orientativo para el demo: el odontólogo decide el plan definitivo). */
const T: Record<string, string[]> = {
  MB: ["Barniz de flúor", "Control de higiene y dieta", "Seguimiento en 3 meses"],
  CE: ["Remineralización con flúor", "Sellante o resina conservadora"],
  CD: ["Restauración con resina o ionómero", "Control de higiene"],
  CDP: ["Pulpotomía o tratamiento de conductos", "Restauración definitiva o corona"],
  HP: ["Flúor tópico", "Restauración estética si hay compromiso"],
  HM: ["Flúor tópico", "Microabrasión o restauración estética"],
  O: ["Control", "Microabrasión o carilla estética"],
  D: ["Blanqueamiento o microabrasión", "Control"],
  S: ["Control del sellante", "Reposición si hay pérdida"],
  FFP: ["Sellante de fosas y fisuras", "Control en 6 meses"],
  FRA: ["Restauración con resina o corona", "Evaluación pulpar", "Exodoncia si compromete la raíz"],
  AUS: ["Evaluación protésica", "Implante, prótesis fija o removible"],
  PE: ["Control de erupción", "Radiografía de seguimiento"],
  EXT: ["Ajuste oclusal", "Evaluación ortodóntica"],
  INT: ["Control radiográfico", "Evaluación ortodóntica"],
  AM: ["Control y pulido", "Reemplazo si hay filtración"],
  R: ["Control y pulido", "Reparación si hay desgaste"],
  IV: ["Control periódico", "Reposición si hay pérdida"],
  IM: ["Control periódico", "Revisión del sellado marginal"],
  IE: ["Control periódico", "Revisión del sellado marginal"],
  C: ["Control periódico", "Mantenimiento estético"],
  RT: ["Restauración definitiva", "Evaluación pulpar si hay síntomas"],
  ETO: ["Prótesis total", "Control de la mucosa"],
  SUP: ["Radiografía de evaluación", "Exodoncia si está indicada"],
  DIA: ["Cierre con resina", "Evaluación ortodóntica"],
  GIR: ["Evaluación ortodóntica"],
  POS_M: ["Evaluación ortodóntica"], POS_D: ["Evaluación ortodóntica"], POS_V: ["Evaluación ortodóntica"],
  POS_P: ["Evaluación ortodóntica"], POS_L: ["Evaluación ortodóntica"],
  CLA: ["Restauración estética con resina", "Corona si es necesario"],
  E: ["Radiografía de evaluación", "Tracción ortodóntica o exodoncia"],
  I: ["Radiografía de evaluación", "Tracción ortodóntica o exodoncia"],
  MAC: ["Remodelado estético", "Evaluación ortodóntica"],
  MIC: ["Restauración estética con resina", "Carilla"],
  FUS: ["Evaluación radiográfica", "Restauración de la morfología"],
  GEM: ["Evaluación radiográfica", "Restauración de la morfología"],
  DES: ["Restauración del desgaste", "Férula oclusal si hay bruxismo"],
  RR: ["Exodoncia del remanente", "Plan de rehabilitación"],
  M1: ["Control periodontal", "Ajuste oclusal"],
  M2: ["Ferulización", "Tratamiento periodontal"],
  M3: ["Evaluación para exodoncia", "Plan de rehabilitación"],
  CT: ["Corona definitiva"],
  CM: ["Control y mantenimiento", "Revisión del ajuste marginal"],
  CF: ["Control y mantenimiento"],
  CMC: ["Control y mantenimiento", "Revisión del ajuste marginal"],
  CV: ["Control y mantenimiento"],
  CJ: ["Control y mantenimiento"],
  EM: ["Corona sobre espigo-muñón", "Control radiográfico"],
  IMP: ["Control periimplantario", "Profilaxis y mantenimiento"],
  AOF: ["Control ortodóntico mensual", "Higiene reforzada"],
  AOR: ["Control ortodóntico", "Higiene del aparato"],
  PF: ["Control y mantenimiento", "Higiene bajo el póntico"],
  PR: ["Control y ajuste", "Higiene de la prótesis"],
  PT: ["Control y ajuste", "Revisión de la mucosa"],
  TC: ["Restauración definitiva o corona", "Control radiográfico"],
  PC: ["Tratamiento de conductos", "Restauración definitiva"],
  PP: ["Restauración definitiva o corona", "Control radiográfico"],
  TRA: ["Evaluación ortodóntica", "Evaluación estética"],
};

/** Tratamientos únicos de los hallazgos de una pieza (máximo `max`). */
export function planDe(hallazgos: HallazgoFila[], max = 5): string[] {
  const out: string[] = [];
  for (const h of hallazgos) {
    const lista = T[h.codigo_nts] ?? (h.color === "rojo" ? ["Evaluación clínica", "Plan individualizado"] : ["Control periódico"]);
    for (const t of lista) if (!out.includes(t)) out.push(t);
  }
  return out.slice(0, max);
}
