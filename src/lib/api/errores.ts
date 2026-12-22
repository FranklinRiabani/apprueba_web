export const MENSAJE_GENERICO = "Algo salió mal, intenta de nuevo.";

/** Error de la API FastAPI normalizado: `detail` puede ser objeto `{code, mensaje}`, texto o lista (422). */
export class ErrorApi extends Error {
  status: number;
  code: string | null;
  mensaje: string;
  detalle: unknown;

  constructor(status: number, cuerpo: unknown) {
    const detail = (cuerpo as { detail?: unknown } | null)?.detail;
    let code: string | null = null;
    let mensaje = MENSAJE_GENERICO;
    if (typeof detail === "string") {
      mensaje = detail;
    } else if (Array.isArray(detail)) {
      const primero = detail[0] as { msg?: string } | undefined;
      if (primero?.msg) mensaje = primero.msg;
    } else if (detail && typeof detail === "object") {
      const d = detail as { code?: unknown; mensaje?: unknown };
      if (typeof d.code === "string") code = d.code;
      if (typeof d.mensaje === "string") mensaje = d.mensaje;
    }
    super(mensaje);
    this.name = "ErrorApi";
    this.status = status;
    this.code = code;
    this.mensaje = mensaje;
    this.detalle = detail;
  }
}

/** La API no respondió dentro del tiempo límite (conexión lenta o caída). */
export class ErrorTiempoAgotado extends Error {
  constructor() {
    super("La conexión está lenta. Revisa tu internet e intenta de nuevo.");
    this.name = "ErrorTiempoAgotado";
  }
}

export function esLimiteFreemium(e: unknown): boolean {
  return e instanceof ErrorApi && e.status === 402 && e.code === "FREEMIUM_LIMIT";
}

/** Mensaje amigable para cualquier error (red incluida). */
export function mensajeDeError(e: unknown): string {
  if (e instanceof ErrorApi) return e.mensaje;
  if (e instanceof ErrorTiempoAgotado) return e.message;
  if (e instanceof TypeError) return "Sin conexión. Revisa tu internet e intenta de nuevo.";
  return MENSAJE_GENERICO;
}
