/**
 * ════════════════════════════════════════════════════════════════
 *  DATOS DEL DESARROLLADOR Y DE LA MARCA  →  EDITAR AQUÍ
 * ════════════════════════════════════════════════════════════════
 *  - desarrollador: nombre que aparece en el «© …» (pie de la aplicación y del expediente impreso).
 *  - anio:          año del copyright.
 *  - contacto:      (opcional) correo o web; déjelo vacío ("") para no mostrarlo.
 *  - Logo:          es el logo del consultorio del sistema: src/assets/logo.png. Para cambiarlo, reemplace ese archivo
 *                   (si usa otro formato, ajuste el import de abajo). Después ejecute  npm run build  y copie dist/index.html.
 */
import logo from "./assets/logo.png"; // logo del consultorio (copia de public/logo-mego-zarate.png del sistema)

export const DESARROLLADOR = "Maria Caffo";
export const ANIO = 2026;
export const CONTACTO = "UX/UI Designer | Frontend Developer";
export const LOGO_URL: string = logo;

export const COPYRIGHT = `© ${ANIO} ${DESARROLLADOR}.${CONTACTO ? ` ${CONTACTO}` : ""}. Todos los derechos reservados`;
