/** Acceso tipado a localStorage/sessionStorage con prefijo `apprueba.`; tolera JSON corrupto. */
const P = "apprueba.";

function leerJson<T>(s: Storage, clave: string): T | null {
  try {
    const v = s.getItem(P + clave);
    return v === null ? null : (JSON.parse(v) as T);
  } catch {
    return null;
  }
}

export const almacen = {
  guardarDiagnosticoPendiente(id: string) {
    localStorage.setItem(`${P}diagnosticoPendiente`, id);
  },
  diagnosticoPendiente(): string | null {
    return localStorage.getItem(`${P}diagnosticoPendiente`);
  },
  borrarDiagnosticoPendiente() {
    localStorage.removeItem(`${P}diagnosticoPendiente`);
  },
  guardarIntentoPendiente(clave: string, payload: unknown) {
    sessionStorage.setItem(`${P}intento.${clave}`, JSON.stringify(payload));
  },
  intentoPendiente<T>(clave: string): T | null {
    return leerJson<T>(sessionStorage, `intento.${clave}`);
  },
  borrarIntentoPendiente(clave: string) {
    sessionStorage.removeItem(`${P}intento.${clave}`);
  },
  guardarSesion(clave: string, valor: unknown) {
    sessionStorage.setItem(P + clave, JSON.stringify(valor));
  },
  leerSesion<T>(clave: string): T | null {
    return leerJson<T>(sessionStorage, clave);
  },
  borrarSesion(clave: string) {
    sessionStorage.removeItem(P + clave);
  },
};
