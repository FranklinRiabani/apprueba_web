import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";

const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  refreshSession: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@/lib/supabase/navegador", () => ({
  obtenerSupabase: () => ({ auth }),
}));

import { api, conTiempoLimite, desenvolver } from "@/lib/api/cliente";
import { ErrorApi, ErrorTiempoAgotado, esLimiteFreemium, mensajeDeError } from "@/lib/api/errores";

/** fetch que nunca responde, pero que sí se rechaza al abortar su señal (como el real). */
const fetchColgado = (r: Request) =>
  new Promise<Response>((_, rechazar) => {
    r.signal.addEventListener("abort", () => rechazar(new DOMException("abortado", "AbortError")));
  });

const assign = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  auth.getSession.mockResolvedValue({ data: { session: { access_token: "tok-1" } } });
  auth.refreshSession.mockResolvedValue({ data: { session: { access_token: "tok-2" } } });
  auth.signOut.mockResolvedValue({ error: null });
  Object.defineProperty(window, "location", {
    configurable: true,
    value: { ...window.location, assign },
  });
});

describe("cliente API", () => {
  test("convierte_402_en_limite_freemium", async () => {
    server.use(
      http.post(`${API}/v1/feed`, () =>
        HttpResponse.json(
          { detail: { code: "FREEMIUM_LIMIT", mensaje: "Alcanzaste el límite" } },
          { status: 402 },
        ),
      ),
    );
    const r = await api.POST("/v1/feed", { body: { cantidad: 10 } as never });
    let capturado: unknown;
    try {
      desenvolver(r);
    } catch (e) {
      capturado = e;
    }
    expect(capturado).toBeInstanceOf(ErrorApi);
    expect((capturado as ErrorApi).status).toBe(402);
    expect((capturado as ErrorApi).mensaje).toBe("Alcanzaste el límite");
    expect(esLimiteFreemium(capturado)).toBe(true);
  });

  test("detail_string_se_usa_como_mensaje", async () => {
    server.use(
      http.get(`${API}/v1/perfil`, () =>
        HttpResponse.json({ detail: "Perfil no encontrado" }, { status: 404 }),
      ),
    );
    const r = await api.GET("/v1/perfil");
    expect(() => desenvolver(r)).toThrowError("Perfil no encontrado");
    try {
      desenvolver(r);
    } catch (e) {
      expect((e as ErrorApi).code).toBeNull();
      expect(esLimiteFreemium(e)).toBe(false);
    }
  });

  test("agrega_el_token_de_la_sesion", async () => {
    let autorizacion: string | null = null;
    server.use(
      http.get(`${API}/v1/perfil`, ({ request }) => {
        autorizacion = request.headers.get("authorization");
        return HttpResponse.json({ id: "u1" });
      }),
    );
    await api.GET("/v1/perfil");
    expect(autorizacion).toBe("Bearer tok-1");
  });

  test("401_refresca_y_reintenta_una_vez", async () => {
    const tokens: (string | null)[] = [];
    server.use(
      http.post(`${API}/v1/sesiones/responder`, async ({ request }) => {
        tokens.push(request.headers.get("authorization"));
        const cuerpo = (await request.json()) as { intento_id: string };
        if (tokens.length === 1) return HttpResponse.json({ detail: "expirado" }, { status: 401 });
        return HttpResponse.json({ ok: true, intento_id: cuerpo.intento_id });
      }),
    );
    const r = await api.POST("/v1/sesiones/responder", {
      body: { intento_id: "abc" } as never,
    });
    expect(desenvolver(r)).toEqual({ ok: true, intento_id: "abc" });
    expect(auth.refreshSession).toHaveBeenCalledTimes(1);
    expect(tokens).toEqual(["Bearer tok-1", "Bearer tok-2"]);
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  test("401_tras_refresco_cierra_sesion_sin_bucle", async () => {
    let peticiones = 0;
    server.use(
      http.get(`${API}/v1/perfil`, () => {
        peticiones += 1;
        return HttpResponse.json({ detail: "expirado" }, { status: 401 });
      }),
    );
    const r = await api.GET("/v1/perfil");
    expect(r.response.status).toBe(401);
    expect(peticiones).toBe(2);
    expect(auth.refreshSession).toHaveBeenCalledTimes(1);
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith("/?sesion=expirada");
  });

  test("red_lenta_agota_el_tiempo_con_mensaje_amigable", async () => {
    const pedir = conTiempoLimite(fetchColgado, 20);
    const error = await pedir(new Request("http://api.test/v1/perfil")).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ErrorTiempoAgotado);
    expect(mensajeDeError(error)).toMatch(/conexión está lenta/);
  });

  test("cancelar_la_peticion_no_se_confunde_con_tiempo_agotado", async () => {
    const pedir = conTiempoLimite(fetchColgado, 10_000);
    const control = new AbortController();
    const promesa = pedir(new Request("http://api.test/v1/perfil", { signal: control.signal }));
    control.abort();
    const error = await promesa.catch((e: unknown) => e);
    expect(error).not.toBeInstanceOf(ErrorTiempoAgotado);
    expect((error as Error).name).toBe("AbortError");
  });

  test("401_sin_sesion_refrescable_cierra_sesion", async () => {
    auth.refreshSession.mockResolvedValue({ data: { session: null } });
    let peticiones = 0;
    server.use(
      http.get(`${API}/v1/perfil`, () => {
        peticiones += 1;
        return HttpResponse.json({ detail: "x" }, { status: 401 });
      }),
    );
    await api.GET("/v1/perfil");
    expect(peticiones).toBe(1);
    expect(auth.signOut).toHaveBeenCalledTimes(1);
    expect(assign).toHaveBeenCalledWith("/?sesion=expirada");
  });
});
