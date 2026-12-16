import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "./msw";
import { nav } from "./navegacion";
import { mockSupabase, perfilBase, renderizar } from "./utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { SelectorSimulacro } from "@/features/simulacro/SelectorSimulacro";
import { SesionSimulacro } from "@/features/simulacro/SesionSimulacro";
import { CLAVE_SESION_SIMULACRO, minutosSimulacro } from "@/features/simulacro/useSimulacro";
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
