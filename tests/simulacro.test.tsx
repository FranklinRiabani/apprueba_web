import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "./msw";
import { nav } from "./navegacion";
import { mockSupabase, perfilBase, renderizar } from "./utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { SelectorSimulacro } from "@/features/simulacro/SelectorSimulacro";
import { ResumenSimulacro } from "@/features/simulacro/ResumenSimulacro";
import { SesionSimulacro } from "@/features/simulacro/SesionSimulacro";
import { CLAVE_RESULTADO_SIMULACRO, CLAVE_SESION_SIMULACRO, minutosSimulacro } from "@/features/simulacro/useSimulacro";
import { almacen } from "@/lib/almacen";

const materias = [
  { id: "umss-der-cpe", programa_id: "umss-derecho", nombre: "Constitución", slug: "cpe", orden: 1, total_multiple: 10, total_flashcards: 5 },
  { id: "umss-der-civil", programa_id: "umss-derecho", nombre: "Civil", slug: "civil", orden: 2, total_multiple: 8, total_flashcards: 4 },
];

const preguntas = [
  { id: "q1", materia_id: "umss-der-cpe", materia_nombre: "Constitución", enunciado: "¿Capital de Bolivia?", opciones: ["Sucre", "La Paz", "Cochabamba", "Oruro"] },
  { id: "q2", materia_id: "umss-der-civil", materia_nombre: "Civil", enunciado: "¿Mayoría de edad?", opciones: ["16", "18", "21", "25"] },
];

function resultado(intentoId: string) {
  return {
    intento_id: intentoId,
    tipo: "simulacro",
    aciertos: 1,
    total: 2,
    porcentaje: 50,
    por_materia: [],
    detalle: [],
  };
}

function prepararSelector() {
  const cuerpos: Record<string, unknown>[] = [];
  server.use(
    http.get(`${API}/v1/materias`, () => HttpResponse.json({ programa_id: "umss-derecho", materias })),
    http.get(`${API}/v1/perfil`, () => HttpResponse.json({ ...perfilBase, materias_objetivo: [] })),
    http.post(`${API}/v1/sesiones/practica`, async ({ request }) => {
      cuerpos.push((await request.json()) as Record<string, unknown>);
      return HttpResponse.json({ modo: "simulacro", total: 2, preguntas });
    }),
  );
  return cuerpos;
}

async function responderTodo(usuario: ReturnType<typeof renderizar>["usuario"]) {
  await usuario.click(await screen.findByRole("button", { name: /Sucre/ }));
  await usuario.click(screen.getByRole("button", { name: "Siguiente" }));
  await usuario.click(screen.getByRole("button", { name: /^A\s*16$/ }));
}

describe("simulacro", () => {
  test("iniciar_envia_modo_simulacro_y_cantidad", async () => {
    const cuerpos = prepararSelector();
    const { usuario } = renderizar(<SelectorSimulacro />);
    expect(await screen.findByRole("checkbox", { name: "Civil" })).toBeChecked();
    await usuario.click(screen.getByRole("checkbox", { name: "Constitución" }));
    await usuario.click(screen.getByRole("radio", { name: /25/ }));
    expect(screen.getByText("25 preguntas")).toBeInTheDocument();
    expect(screen.getByText("30 minutos")).toBeInTheDocument();
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
    const antes = Date.now();
    await usuario.click(screen.getByRole("button", { name: "Iniciar simulacro" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/simulacro/sesion"));
    expect(cuerpos).toEqual([{ modo: "simulacro", cantidad: 25, materia_ids: ["umss-der-civil"] }]);
    const guardada = almacen.leerSesion<{ fin_en: number }>(CLAVE_SESION_SIMULACRO);
    expect(guardada).toMatchObject({ preguntas });
    expect(guardada!.fin_en).toBeGreaterThanOrEqual(antes + 30 * 60_000);
    expect(guardada!.fin_en).toBeLessThanOrEqual(Date.now() + 30 * 60_000);
  });

  test("tipo_completo_usa_25_preguntas_de_todas_las_materias", async () => {
    const cuerpos = prepararSelector();
    const { usuario } = renderizar(<SelectorSimulacro />);
    await screen.findByRole("checkbox", { name: "Civil" });
    await usuario.click(screen.getByRole("radio", { name: "Completo" }));
    expect(screen.queryByRole("group", { name: "Cantidad de preguntas" })).not.toBeInTheDocument();
    expect(screen.getByText("25 preguntas")).toBeInTheDocument();
    expect(screen.getByText("2 de 2")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Iniciar simulacro" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/simulacro/sesion"));
    expect(cuerpos).toEqual([{ modo: "simulacro", cantidad: 25, materia_ids: ["umss-der-cpe", "umss-der-civil"] }]);
  });

  test("tipo_por_tema_permite_una_sola_materia", async () => {
    const cuerpos = prepararSelector();
    const { usuario } = renderizar(<SelectorSimulacro />);
    await screen.findByRole("checkbox", { name: "Civil" });
    await usuario.click(screen.getByRole("radio", { name: "Por tema" }));
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
    await usuario.click(screen.getByRole("radio", { name: "Civil" }));
    expect(screen.getByRole("radio", { name: "Constitución" })).not.toBeChecked();
    expect(screen.getByText("1 de 2")).toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: "Iniciar simulacro" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/simulacro/sesion"));
    expect(cuerpos).toEqual([{ modo: "simulacro", cantidad: 15, materia_ids: ["umss-der-civil"] }]);
  });

  test("minutos_simulacro", () => {
    expect(minutosSimulacro(10)).toBe(12);
    expect(minutosSimulacro(15)).toBe(18);
    expect(minutosSimulacro(25)).toBe(30);
  });

  test("sin_feedback_durante_la_sesion", async () => {
    const peticiones: string[] = [];
    server.events.removeAllListeners();
    server.events.on("request:start", ({ request }) => peticiones.push(`${request.method} ${new URL(request.url).pathname}`));
    almacen.guardarSesion(CLAVE_SESION_SIMULACRO, { modo: "simulacro", total: 2, preguntas });
    const { usuario } = renderizar(<SesionSimulacro />);
    expect(await screen.findByRole("timer")).toBeInTheDocument();
    await usuario.click(await screen.findByRole("button", { name: /Sucre/ }));
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByText(/Correcto|Casi/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Comentarios/ })).not.toBeInTheDocument();
    expect(peticiones).toEqual([]);
  });

  test("reintento_reusa_intento_id", async () => {
    almacen.guardarSesion(CLAVE_SESION_SIMULACRO, { modo: "simulacro", total: 2, preguntas });
    const cuerpos: { intento_id: string; tipo: string; respuestas: unknown[] }[] = [];
    let primera = true;
    server.use(
      http.post(`${API}/v1/sesiones/finalizar`, async ({ request }) => {
        const c = (await request.json()) as (typeof cuerpos)[number];
        cuerpos.push(c);
        if (primera) {
          primera = false;
          return HttpResponse.error();
        }
        return HttpResponse.json(resultado(c.intento_id));
      }),
    );
    const { usuario } = renderizar(<SesionSimulacro />);
    await responderTodo(usuario);
    await usuario.click(screen.getByRole("button", { name: "Enviar y finalizar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin conexión");
    await usuario.click(screen.getByRole("button", { name: "Reintentar envío" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/simulacro/resumen"));
    expect(cuerpos).toHaveLength(2);
    expect(cuerpos[0].intento_id).toBe(cuerpos[1].intento_id);
    expect(cuerpos[0]).toMatchObject({ tipo: "simulacro", respuestas: [{ pregunta_id: "q1", opcion_elegida: 0 }, { pregunta_id: "q2", opcion_elegida: 0 }] });
  });

  test("salir_pide_confirmacion", async () => {
    almacen.guardarSesion(CLAVE_SESION_SIMULACRO, { modo: "simulacro", total: 2, preguntas, fin_en: Date.now() + 600_000 });
    const { usuario } = renderizar(<SesionSimulacro />);
    await usuario.click(await screen.findByRole("button", { name: "Salir" }));
    let dialogo = await screen.findByRole("alertdialog", { name: "¿Salir del simulacro?" });
    expect(dialogo).toHaveTextContent("El reloj seguirá corriendo y perderás el intento actual.");
    await usuario.click(within(dialogo).getByRole("button", { name: "Seguir en el simulacro" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
    expect(nav.push).not.toHaveBeenCalled();

    await usuario.click(screen.getByRole("button", { name: "Salir" }));
    dialogo = await screen.findByRole("alertdialog", { name: "¿Salir del simulacro?" });
    await usuario.click(within(dialogo).getByRole("button", { name: "Sí, abandonar" }));
    expect(nav.push).toHaveBeenCalledWith("/simulacro");
    expect(almacen.leerSesion(CLAVE_SESION_SIMULACRO)).toBeNull();
  });

  test("tiempo_agotado_envia_con_no_respondidas_en_null", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const cuerpos: { respuestas: unknown[] }[] = [];
      server.use(
        http.post(`${API}/v1/sesiones/finalizar`, async ({ request }) => {
          const c = (await request.json()) as { intento_id: string; respuestas: unknown[] };
          cuerpos.push(c);
          return HttpResponse.json(resultado(c.intento_id));
        }),
      );
      almacen.guardarSesion(CLAVE_SESION_SIMULACRO, { modo: "simulacro", total: 2, preguntas, fin_en: Date.now() + 3_000 });
      const { usuario } = renderizar(<SesionSimulacro />);
      await usuario.click(await screen.findByRole("button", { name: /Sucre/ }));
      expect(cuerpos).toEqual([]);
      await vi.advanceTimersByTimeAsync(4_000);
      await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/simulacro/resumen"));
      expect(cuerpos).toHaveLength(1);
      expect(cuerpos[0].respuestas).toEqual([
        { pregunta_id: "q1", opcion_elegida: 0 },
        { pregunta_id: "q2", opcion_elegida: null },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  test("recargar_conserva_fin_en", async () => {
    almacen.guardarSesion(CLAVE_SESION_SIMULACRO, { modo: "simulacro", total: 2, preguntas, fin_en: Date.now() + 90_000 });
    const { unmount } = renderizar(<SesionSimulacro />);
    const reloj = await screen.findByRole("timer", { name: "Tiempo restante" });
    expect(reloj).toHaveTextContent("00:01:30");
    expect(reloj).toHaveAttribute("data-urgente", "true");
    unmount();

    // Con el tiempo ya vencido (y una respuesta guardada antes de recargar) se envía al montar.
    const cuerpos: { respuestas: unknown[] }[] = [];
    server.use(
      http.post(`${API}/v1/sesiones/finalizar`, async ({ request }) => {
        const c = (await request.json()) as { intento_id: string; respuestas: unknown[] };
        cuerpos.push(c);
        return HttpResponse.json(resultado(c.intento_id));
      }),
    );
    almacen.guardarSesion(CLAVE_SESION_SIMULACRO, {
      modo: "simulacro",
      total: 2,
      preguntas,
      fin_en: Date.now() - 1_000,
      elegidas: { q1: 1 },
    });
    renderizar(<SesionSimulacro />);
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/simulacro/resumen"));
    expect(cuerpos[0].respuestas).toEqual([
      { pregunta_id: "q1", opcion_elegida: 1 },
      { pregunta_id: "q2", opcion_elegida: null },
    ]);
  });

  test("recargar_no_pide_confirmacion_porque_se_conserva", async () => {
    almacen.guardarSesion(CLAVE_SESION_SIMULACRO, { modo: "simulacro", total: 2, preguntas, fin_en: Date.now() + 600_000 });
    const { usuario } = renderizar(<SesionSimulacro />);
    await usuario.click(await screen.findByRole("button", { name: /Sucre/ }));
    expect(almacen.leerSesion<{ elegidas: Record<string, number> }>(CLAVE_SESION_SIMULACRO)?.elegidas).toEqual({ q1: 0 });
    const evento = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(evento);
    expect(evento.defaultPrevented).toBe(false);
  });

  test("resumen_por_materia_y_sin_responder", async () => {
    almacen.guardarSesion(CLAVE_RESULTADO_SIMULACRO, {
      intento_id: "i1",
      tipo: "simulacro",
      aciertos: 1,
      total: 2,
      porcentaje: 50,
      duracion_seg: 144,
      por_materia: [
        { materia_id: "umss-der-cpe", materia_nombre: "Constitución", aciertos: 1, total: 1, porcentaje: 100 },
        { materia_id: "umss-der-civil", materia_nombre: "Civil", aciertos: 0, total: 1, porcentaje: 0 },
      ],
      detalle: [
        { ...preguntas[0], opcion_elegida: 0, indice_correcto: 0, es_correcta: true, explicacion: "Sucre es la capital." },
        { ...preguntas[1], opcion_elegida: null, indice_correcto: 1, es_correcta: false, explicacion: "18 años." },
      ],
    });
    renderizar(<ResumenSimulacro />);
    expect(await screen.findByRole("heading", { level: 1, name: "Resultado del simulacro" })).toBeInTheDocument();
    const puntaje = screen.getByRole("region", { name: "Resumen de puntaje" });
    expect(within(puntaje).getByText("1 / 2")).toHaveClass("tabular-nums");
    expect(within(puntaje).getByText("50 %")).toBeInTheDocument();
    expect(within(puntaje).getByText("00:02:24")).toBeInTheDocument();
    expect(screen.getByText("1 / 1 · 100 %")).toHaveClass("tabular-nums");
    expect(screen.getByText("0 / 1 · 0 %")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Civil" })).toHaveAttribute("aria-valuenow", "0");
    expect(screen.getByRole("heading", { name: "Revisa tus respuestas" })).toBeInTheDocument();
    const revision = screen.getByRole("list", { name: "Revisión de respuestas" });
    expect(within(revision).getByLabelText("Sin responder")).toBeInTheDocument();
    expect(within(revision).queryByLabelText("Incorrecta")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Otro simulacro" })).toHaveAttribute("href", "/simulacro");
    expect(screen.getByRole("link", { name: "Terminar" })).toHaveAttribute("href", "/inicio");
  });

  test("402_lleva_a_suscripcion", async () => {
    prepararSelector();
    server.use(
      http.post(`${API}/v1/sesiones/practica`, () =>
        HttpResponse.json({ detail: { code: "FREEMIUM_LIMIT", mensaje: "Límite alcanzado" } }, { status: 402 }),
      ),
    );
    const { usuario } = renderizar(<SelectorSimulacro />);
    await screen.findByRole("checkbox", { name: "Civil" });
    await usuario.click(screen.getByRole("button", { name: "Iniciar simulacro" }));
    const dialogo = await screen.findByRole("alertdialog");
    await usuario.click(within(dialogo).getByRole("button", { name: "Ver planes" }));
    expect(nav.push).toHaveBeenCalledWith("/suscripcion");
  });
});
