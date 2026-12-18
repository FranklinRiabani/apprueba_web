import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "./msw";
import { nav } from "./navegacion";
import { mockSupabase, renderizar } from "./utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { ReproductorEvaluacion } from "@/features/diagnostico/ReproductorEvaluacion";
import { PaginaDiagnostico } from "@/features/diagnostico/PaginaDiagnostico";
import { PaginaResultado } from "@/features/diagnostico/PaginaResultado";
import { Landing } from "@/features/landing/Landing";
import { almacen } from "@/lib/almacen";

const preguntas = [
  { id: "q1", materia_id: "umss-der-cpe", materia_nombre: "Constitución", enunciado: "¿Capital de Bolivia?", opciones: ["Sucre", "La Paz", "Cochabamba", "Oruro"] },
  { id: "q2", materia_id: "umss-der-civil", materia_nombre: "Civil", enunciado: "¿Mayoría de edad?", opciones: ["16", "18", "21", "25"] },
];

function resultado(porcentaje = 50, cambios = {}) {
  return {
    intento_id: "i1",
    aciertos: 1,
    total: 2,
    porcentaje,
    veredicto: {
      nivel: porcentaje >= 70 ? "bien_preparado" : porcentaje >= 50 ? "intermedio" : "inicial",
      titulo: "Nivel intermedio",
      mensaje: "Vas por buen camino.",
      porcentaje,
      materias_reforzar: ["Civil", "Constitución"],
    },
    por_materia: [
      { materia_id: "umss-der-cpe", materia_nombre: "Constitución", aciertos: 1, total: 1, porcentaje: 100 },
      { materia_id: "umss-der-civil", materia_nombre: "Civil", aciertos: 0, total: 1, porcentaje: 0 },
    ],
    detalle: [
      { pregunta_id: "q1", materia_id: "umss-der-cpe", materia_nombre: "Constitución", enunciado: "¿Capital de Bolivia?", opciones: preguntas[0].opciones, opcion_elegida: 0, indice_correcto: 0, es_correcta: true, explicacion: "Sucre es la capital constitucional." },
      { pregunta_id: "q2", materia_id: "umss-der-civil", materia_nombre: "Civil", enunciado: "¿Mayoría de edad?", opciones: preguntas[1].opciones, opcion_elegida: 0, indice_correcto: 1, es_correcta: false, explicacion: "Se alcanza a los 18 años." },
    ],
    ...cambios,
  };
}

async function responderTodo(usuario: ReturnType<typeof renderizar>["usuario"]) {
  await usuario.click(await screen.findByRole("button", { name: /Sucre/ }));
  await usuario.click(screen.getByRole("button", { name: "Siguiente" }));
  await usuario.click(screen.getByRole("button", { name: /^A\s*16$/ }));
}

describe("landing", () => {
  test("cta_lleva_a_diagnostico", async () => {
    server.use(
      http.get(`${API}/v1/materias`, () =>
        HttpResponse.json({
          programa_id: "umss-derecho",
          universidad_sigla: "UMSS",
          programa_nombre: "Derecho",
          materias: [{ id: "umss-der-cpe", programa_id: "umss-derecho", nombre: "Constitución", slug: "cpe", orden: 1, total_multiple: 120, total_flashcard: 30, total_gratuitas: 100, respondidas_usuario: 0 }],
        }),
      ),
    );
    nav.reset("/?sesion=expirada");
    renderizar(<Landing />);
    expect(screen.getByRole("link", { name: /PRUEBA TUS CONOCIMIENTOS/ })).toHaveAttribute("href", "/diagnostico");
    expect(screen.getByText("Diagnóstico gratis de 10 preguntas · Sin registro")).toBeInTheDocument();
    expect(await screen.findByText("Constitución")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Tu sesión expiró, vuelve a ingresar con Google");
    expect(await screen.findByRole("link", { name: "Ir a mi estudio" })).toHaveAttribute("href", "/inicio");
  });

  test("aviso_de_error_de_login_usa_superficie_de_error", () => {
    nav.reset("/?error=login");
    renderizar(<Landing />);
    const aviso = screen.getByRole("status");
    expect(aviso).toHaveTextContent("No pudimos iniciar sesión. Intenta de nuevo.");
    expect(aviso).toHaveAttribute("data-tipo", "error");
  });

  test("cabecera_con_logo_tema_y_resumen_de_contenido", async () => {
    server.use(
      http.get(`${API}/v1/materias`, () =>
        HttpResponse.json({
          programa_id: "umss-derecho",
          universidad_sigla: "UMSS",
          programa_nombre: "Derecho",
          materias: [
            { id: "umss-der-cpe", programa_id: "umss-derecho", nombre: "Constitución", slug: "cpe", orden: 1, total_multiple: 1200, total_flashcard: 30, total_gratuitas: 100, respondidas_usuario: 0 },
            { id: "umss-der-civil", programa_id: "umss-derecho", nombre: "Civil", slug: "civil", orden: 2, total_multiple: 40, total_flashcard: 10, total_gratuitas: 40, respondidas_usuario: 0 },
          ],
        }),
      ),
    );
    nav.reset("/");
    renderizar(<Landing />);
    expect(screen.getAllByRole("img", { name: "APPrueba" }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ })).toBeInTheDocument();
    const resumen = await screen.findByRole("region", { name: "Contenido disponible" });
    expect(within(resumen).getByText("2 materias")).toBeInTheDocument();
    expect(within(resumen).getByText("1.240")).toHaveClass("tabular-nums");
    expect(within(resumen).getByText("40")).toBeInTheDocument();
    expect(screen.getByText(/^2 áreas/)).toBeInTheDocument();
  });
});

describe("reproductor", () => {
  test("no_se_puede_enviar_hasta_la_ultima", async () => {
    const onEnviar = vi.fn();
    const { usuario } = renderizar(<ReproductorEvaluacion preguntas={preguntas} onEnviar={onEnviar} />);
    expect(screen.getByText("PREGUNTA 1 / 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enviar y finalizar" })).not.toBeInTheDocument();
    await usuario.click(screen.getByRole("button", { name: /Sucre/ }));
    await usuario.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(screen.getByText("PREGUNTA 2 / 2")).toBeInTheDocument();
    const enviar = screen.getByRole("button", { name: "Enviar y finalizar" });
    expect(enviar).toBeDisabled();
    await usuario.click(screen.getByRole("button", { name: /^B\s*18$/ }));
    expect(enviar).toBeEnabled();
    await usuario.click(enviar);
    expect(onEnviar).toHaveBeenCalledWith(
      [
        { pregunta_id: "q1", opcion_elegida: 0 },
        { pregunta_id: "q2", opcion_elegida: 1 },
      ],
      expect.any(Number),
    );
  });

  test("barra_oscura_con_titulo_reloj_tema_y_progreso", async () => {
    const { usuario } = renderizar(<ReproductorEvaluacion preguntas={preguntas} onEnviar={vi.fn()} />);
    expect(screen.getByRole("heading", { level: 1, name: "Diagnóstico" })).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent("00:00:00");
    expect(screen.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ })).toBeInTheDocument();
    const progreso = screen.getByRole("progressbar", { name: "Progreso del diagnóstico" });
    expect(progreso).toHaveAttribute("aria-valuenow", "50");
    expect(screen.getByText("0 de 2 respondidas")).toHaveClass("tabular-nums");
    await usuario.click(screen.getByRole("button", { name: /Sucre/ }));
    expect(screen.getByText("1 de 2 respondidas")).toBeInTheDocument();
  });

  test("reloj_personalizado_reemplaza_al_cronometro", () => {
    renderizar(<ReproductorEvaluacion preguntas={preguntas} onEnviar={vi.fn()} reloj={<span>RELOJ-SIMULACRO</span>} />);
    expect(screen.getByText("RELOJ-SIMULACRO")).toBeInTheDocument();
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
  });

  test("salir_pide_confirmacion_con_seguir_como_accion_principal", async () => {
    const { usuario } = renderizar(<ReproductorEvaluacion preguntas={preguntas} onEnviar={vi.fn()} />);
    await usuario.click(screen.getByRole("button", { name: "Salir" }));
    const dialogo = await screen.findByRole("alertdialog", { name: "¿Salir del diagnóstico?" });
    expect(within(dialogo).getByText("Tus respuestas no se guardarán. Puedes volver a empezar cuando quieras.")).toBeInTheDocument();
    expect(within(dialogo).getByRole("button", { name: "Sí, salir" })).toHaveClass("text-error");
    await usuario.click(within(dialogo).getByRole("button", { name: "Seguir respondiendo" }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  test("atajos_A_D_seleccionan_opcion", async () => {
    const { usuario } = renderizar(<ReproductorEvaluacion preguntas={preguntas} onEnviar={vi.fn()} />);
    await usuario.keyboard("c");
    expect(screen.getByRole("button", { name: /Cochabamba/ })).toHaveAttribute("aria-pressed", "true");
    await usuario.keyboard("A");
    expect(screen.getByRole("button", { name: /Sucre/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /Cochabamba/ })).toHaveAttribute("aria-pressed", "false");
  });
});

describe("diagnóstico", () => {
  test("reintento_reusa_mismo_intento_id", async () => {
    const ids: string[] = [];
    let primera = true;
    server.use(
      http.get(`${API}/v1/diagnostico`, () => HttpResponse.json({ total: 2, preguntas })),
      http.post(`${API}/v1/diagnostico/evaluar`, async ({ request }) => {
        const cuerpo = (await request.json()) as { intento_id: string };
        ids.push(cuerpo.intento_id);
        if (primera) {
          primera = false;
          return HttpResponse.error();
        }
        return HttpResponse.json(resultado(50, { intento_id: cuerpo.intento_id }));
      }),
    );
    const { usuario } = renderizar(<PaginaDiagnostico />);
    await responderTodo(usuario);
    await usuario.click(screen.getByRole("button", { name: "Enviar y finalizar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sin conexión. No cierres esta pantalla");
    await usuario.click(screen.getByRole("button", { name: "Reintentar envío" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/diagnostico/resultado"));
    expect(ids).toHaveLength(2);
    expect(ids[0]).toBe(ids[1]);
    expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/);
  });

  test("reloj_de_45_s_por_pregunta_y_al_agotarse_envia_no_respondidas_en_null", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const cuerpos: { respuestas: unknown[] }[] = [];
      server.use(
        http.get(`${API}/v1/diagnostico`, () => HttpResponse.json({ total: 2, preguntas })),
        http.post(`${API}/v1/diagnostico/evaluar`, async ({ request }) => {
          const c = (await request.json()) as { intento_id: string; respuestas: unknown[] };
          cuerpos.push(c);
          return HttpResponse.json(resultado(0, { intento_id: c.intento_id }));
        }),
      );
      const { usuario } = renderizar(<PaginaDiagnostico />);
      const reloj = await screen.findByRole("timer", { name: "Tiempo restante" });
      expect(reloj).toHaveTextContent("00:01:30"); // 2 preguntas × 45 s
      await usuario.click(screen.getByRole("button", { name: /Sucre/ }));
      await vi.advanceTimersByTimeAsync(91_000);
      await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/diagnostico/resultado"));
      expect(cuerpos).toHaveLength(1);
      expect(cuerpos[0].respuestas).toEqual([
        { pregunta_id: "q1", opcion_elegida: 0 },
        { pregunta_id: "q2", opcion_elegida: null },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  test("resultado_guarda_diagnostico_pendiente", async () => {
    let enviado: { intento_id: string; respuestas: unknown[]; duracion_seg: number } | null = null;
    server.use(
      http.get(`${API}/v1/diagnostico`, () => HttpResponse.json({ total: 2, preguntas })),
      http.post(`${API}/v1/diagnostico/evaluar`, async ({ request }) => {
        enviado = (await request.json()) as typeof enviado;
        return HttpResponse.json(resultado(50, { intento_id: enviado!.intento_id }));
      }),
    );
    const { usuario } = renderizar(<PaginaDiagnostico />);
    await responderTodo(usuario);
    await usuario.click(screen.getByRole("button", { name: "Enviar y finalizar" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/diagnostico/resultado"));
    expect(enviado!.respuestas).toHaveLength(2);
    expect(almacen.diagnosticoPendiente()).toBe(enviado!.intento_id);
    expect(almacen.intentoPendiente("diagnostico")).toBeNull();
    expect(almacen.leerSesion<{ intento_id: string }>("resultadoDiagnostico")?.intento_id).toBe(enviado!.intento_id);
  });
});

describe("resultado", () => {
  test.each([
    [80, "verde"],
    [60, "azul"],
    [30, "naranja"],
  ])("veredicto_color_por_nivel %i%% → %s", (porcentaje, color) => {
    almacen.guardarSesion("resultadoDiagnostico", resultado(porcentaje));
    renderizar(<PaginaResultado />);
    const tarjeta = screen.getByRole("region", { name: "Veredicto" });
    expect(tarjeta).toHaveAttribute("data-color", color);
    expect(within(tarjeta).getByText("1 / 2")).toBeInTheDocument();
  });

  test("resultado_muestra_revision_y_cta", () => {
    almacen.guardarSesion("resultadoDiagnostico", resultado(50));
    renderizar(<PaginaResultado />);
    expect(screen.getByText("Guarda tu diagnóstico y arma tu plan UMSS")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continuar con Google" })).toBeInTheDocument();
    expect(screen.getByText("Se alcanza a los 18 años.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terminar" })).toHaveAttribute("href", "/");
  });

  test("veredicto_resume_aciertos_porcentaje_y_refuerzo", () => {
    const base = resultado(50);
    almacen.guardarSesion("resultadoDiagnostico", {
      ...base,
      total: 3,
      detalle: [...base.detalle, { ...base.detalle[1], pregunta_id: "q3", enunciado: "¿Sin tiempo?", opcion_elegida: null }],
    });
    renderizar(<PaginaResultado />);
    const tarjeta = screen.getByRole("region", { name: "Veredicto" });
    expect(within(tarjeta).getByText("50% de acierto")).toHaveClass("tabular-nums");
    expect(within(tarjeta).getByLabelText("Correctas: 1")).toBeInTheDocument();
    expect(within(tarjeta).getByLabelText("Incorrectas: 1")).toBeInTheDocument();
    expect(within(tarjeta).getByLabelText("Sin responder: 1")).toBeInTheDocument();
    expect(within(tarjeta).getByText(/Te sugerimos reforzar/)).toHaveTextContent("Te sugerimos reforzar: Civil y Constitución.");
    expect(screen.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "APPrueba" })).toBeInTheDocument();
  });

  test("filtro_por_revisar_muestra_solo_las_que_fallaste", async () => {
    almacen.guardarSesion("resultadoDiagnostico", resultado(50));
    const { usuario } = renderizar(<PaginaResultado />);
    const lista = screen.getByRole("list", { name: "Revisión de respuestas" });
    expect(within(lista).getAllByRole("listitem")).toHaveLength(2);
    await usuario.click(screen.getByRole("tab", { name: "Por revisar (1)" }));
    expect(screen.getByRole("tab", { name: "Por revisar (1)" })).toHaveAttribute("aria-selected", "true");
    expect(within(lista).getAllByRole("listitem")).toHaveLength(1);
    expect(within(lista).getByText("2. ¿Mayoría de edad?")).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: "Correctas (1)" }));
    expect(within(lista).getByText("1. ¿Capital de Bolivia?")).toBeInTheDocument();
  });

  test("sin_resultado_redirige_al_inicio", async () => {
    renderizar(<PaginaResultado />);
    await waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/"));
  });
});
