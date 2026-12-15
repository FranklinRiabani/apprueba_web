import createClient, { type Middleware } from "openapi-fetch";
import { obtenerSupabase } from "@/lib/supabase/navegador";
import type { paths } from "./esquema";
import { ErrorApi } from "./errores";

const REINTENTO = "x-reintento";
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
    const segunda = await globalThis.fetch(reintento);
    if (segunda.status === 401) await cerrarSesionExpirada();
    return segunda;
  },
};

export const api = createClient<paths>({
  baseUrl: process.env.NEXT_PUBLIC_API_BASE_URL,
  fetch: (r) => globalThis.fetch(r),
});
api.use(sesion);

/** Devuelve `data` o lanza `ErrorApi`. */
export function desenvolver<T>(r: { data?: T; error?: unknown; response: Response }): T {
  if (r.error !== undefined || !r.response.ok) {
    throw new ErrorApi(r.response.status, r.error ?? null);
  }
  return r.data as T;
}
