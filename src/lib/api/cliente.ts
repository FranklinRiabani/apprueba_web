import createClient, { type Middleware } from "openapi-fetch";
import { obtenerSupabase } from "@/lib/supabase/navegador";
import type { paths } from "./esquema";
import { ErrorApi, ErrorTiempoAgotado } from "./errores";

const REINTENTO = "x-reintento";
/** Igual que el `receiveTimeout` de Dio en la app: con red lenta, mejor un error con "Reintentar" que una carga eterna. */
export const TIEMPO_LIMITE_MS = 15_000;

/**
 * Envuelve `fetch` para abortar si no llegan las cabeceras a tiempo (lanza `ErrorTiempoAgotado`).
 * Respeta la señal propia de la petición (p. ej. la cancelación de TanStack Query).
 */
export function conTiempoLimite(
  pedir: (r: Request) => Promise<Response>,
  ms: number = TIEMPO_LIMITE_MS,
): (r: Request) => Promise<Response> {
  return async (request) => {
    const control = new AbortController();
    let agotado = false;
    const reloj = setTimeout(() => {
      agotado = true;
      control.abort();
    }, ms);
    const cancelar = () => control.abort();
    if (request.signal.aborted) control.abort();
    else request.signal.addEventListener("abort", cancelar, { once: true });
    try {
      return await pedir(new Request(request, { signal: control.signal }));
    } catch (e) {
      if (agotado) throw new ErrorTiempoAgotado();
      throw e;
    } finally {
      clearTimeout(reloj);
      request.signal.removeEventListener("abort", cancelar);
    }
  };
}

const pedir = conTiempoLimite((r) => globalThis.fetch(r));
/** Copias de cada petición (el cuerpo se consume al enviarla) para poder reintentar tras un 401. */
const copias = new WeakMap<Request, Request>();

async function cerrarSesionExpirada() {
  await obtenerSupabase().auth.signOut();
  window.location.assign("/?sesion=expirada");
}

const sesion: Middleware = {
  async onRequest({ request }) {
    const { data } = await obtenerSupabase().auth.getSession();
    const token = data.session?.access_token;
    if (token) request.headers.set("Authorization", `Bearer ${token}`);
    copias.set(request, request.clone());
    return request;
  },
  async onResponse({ request, response }) {
    if (response.status !== 401) return response;
    const copia = copias.get(request);
    if (request.headers.get(REINTENTO) || !copia) {
      await cerrarSesionExpirada();
      return response;
    }
    const { data } = await obtenerSupabase().auth.refreshSession();
    const token = data.session?.access_token;
    if (!token) {
      await cerrarSesionExpirada();
      return response;
    }
    const reintento = new Request(copia, { headers: new Headers(copia.headers) });
    reintento.headers.set("Authorization", `Bearer ${token}`);
    reintento.headers.set(REINTENTO, "1");
    const segunda = await pedir(reintento);
    if (segunda.status === 401) await cerrarSesionExpirada();
    return segunda;
  },
};

export const api = createClient<paths>({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
  fetch: pedir,
});
api.use(sesion);

/** Devuelve `data` o lanza `ErrorApi`. */
export function desenvolver<T>(r: { data?: T; error?: unknown; response: Response }): T {
  if (r.error !== undefined || !r.response.ok) {
    throw new ErrorApi(r.response.status, r.error ?? null);
  }
  return r.data as T;
}
