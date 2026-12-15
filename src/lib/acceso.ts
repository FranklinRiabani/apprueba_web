/** Reglas puras de redirección por estado de sesión y perfil. */

export const RUTAS_ESTUDIANTE = ["/inicio", "/para-ti", "/simulacro", "/estadisticas", "/suscripcion", "/ajustes"];
export const RUTAS_PRIVADAS = [...RUTAS_ESTUDIANTE, "/onboarding", "/admin"];

function coincide(ruta: string, base: string) {
  return ruta === base || ruta.startsWith(`${base}/`) || ruta.startsWith(`${base}?`);
}

export function esRutaPrivada(ruta: string): boolean {
  return RUTAS_PRIVADAS.some((b) => coincide(ruta, b));
}

export function esRutaEstudiante(ruta: string): boolean {
  return RUTAS_ESTUDIANTE.some((b) => coincide(ruta, b));
}

/** Solo rutas internas (`/algo`): rechaza `//dominio`, `/\\dominio`, espacios/control y esquemas. */
export function siguienteSeguro(siguiente: string | null | undefined): string {
  if (!siguiente || !siguiente.startsWith("/") || /[\u0000-\u001F\u007F\s\\]/.test(siguiente)) {
    return "/inicio";
  }
  try {
    const u = new URL(siguiente, "http://interno.local");
    if (u.origin !== "http://interno.local") return "/inicio";
    const r = u.pathname + u.search + u.hash;
    if (!r.startsWith("/") || r.startsWith("//") || r.startsWith("/\\")) return "/inicio";
    return r;
  } catch {
    return "/inicio";
  }
}

export type EstadoAcceso = {
  haySesion: boolean;
  onboardingCompletado?: boolean;
  esAdmin?: boolean;
  siguiente?: string | null;
};

/** Devuelve la ruta a la que hay que redirigir, o `null` si se puede quedar. */
export function resolverAcceso(ruta: string, estado: EstadoAcceso): string | null {
  if (coincide(ruta, "/auth/vincular")) return siguienteSeguro(estado.siguiente);
  if (esRutaPrivada(ruta) && !estado.haySesion) return "/";
  if (coincide(ruta, "/admin")) return null; // el layout admin muestra "No tienes acceso" si no es admin
  if (coincide(ruta, "/onboarding")) return estado.onboardingCompletado === true ? "/inicio" : null;
  if (esRutaEstudiante(ruta) && estado.onboardingCompletado === false) return "/onboarding";
  return null;
}
