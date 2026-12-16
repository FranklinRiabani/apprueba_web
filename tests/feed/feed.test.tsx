import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { nav } from "../navegacion";
import { mockSupabase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { Feed } from "@/features/feed/Feed";
import { useAtajosTeclado } from "@/features/feed/useAtajosTeclado";

type Tarjeta = Record<string, unknown> & { id: string };

function tarjeta(n: number, cambios: Partial<Tarjeta> = {}): Tarjeta {
  return {
    id: `p${n}`,
    materia_id: "umss-der-civil",
    materia_nombre: "Civil",
    tipo: "opcion_multiple",
    es_gratuita: true,
    enunciado: `Enunciado ${n}`,
    opciones: [`Uno ${n}`, `Dos ${n}`, `Tres ${n}`, `Cuatro ${n}`],
    likes_count: 5,
    favoritas_count: 2,
    comentarios_count: 3,
    compartidos_count: 0,
    me_gusta: false,
    es_favorita: false,
    ya_respondida: false,
    ...cambios,
  };
}

const lote = (desde: number, n: number) => Array.from({ length: n }, (_, i) => tarjeta(desde + i));

/** Registra cada petición (método + ruta) y responde el feed con los lotes dados, en orden. */
function prepararFeed(lotes: Tarjeta[][]) {
  const peticiones: string[] = [];
  const cuerposFeed: Record<string, unknown>[] = [];
  server.events.removeAllListeners();
  server.events.on("request:start", ({ request }) => {
    peticiones.push(`${request.method} ${new URL(request.url).pathname}`);
  });
  let i = 0;
  server.use(
    http.post(`${API}/v1/feed`, async ({ request }) => {
      cuerposFeed.push((await request.json()) as Record<string, unknown>);
      const tarjetas = lotes[i] ?? [];
      i += 1;
      return HttpResponse.json({ tarjetas, restantes_estimadas: 0 });
    }),
    http.get(`${API}/v1/materias`, () => HttpResponse.json({ programa_id: "umss-derecho", materias: [] })),
  );
  return { peticiones, cuerposFeed };
}

function tarjetaVisible(n: number) {
  return screen.getByRole("article", { name: `Pregunta ${n}` });
}

describe("feed Para ti", () => {
  test("scroll_sin_responder_no_llama_api", async () => {
    nav.reset("/para-ti");
    const { peticiones } = prepararFeed([lote(1, 10)]);
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    await usuario.keyboard("{ArrowDown}{ArrowDown}{ArrowUp}");
    await new Promise((r) => setTimeout(r, 50));
    expect(peticiones.filter((p) => p !== "GET /v1/materias")).toEqual(["POST /v1/feed"]);
  });

  test("responder_muestra_explicacion_en_la_misma_tarjeta", async () => {
    nav.reset("/para-ti");
    prepararFeed([lote(1, 10)]);
    const respuestas: unknown[] = [];
    server.use(
      http.post(`${API}/v1/sesiones/responder`, async ({ request }) => {
        respuestas.push(await request.json());
        return HttpResponse.json({ pregunta_id: "p1", es_correcta: false, indice_correcto: 2, explicacion: "Porque lo dice el Código Civil." });
      }),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    await usuario.click(within(tarjetaVisible(1)).getByRole("button", { name: /Dos 1/ }));
    expect(await within(tarjetaVisible(1)).findByText("Porque lo dice el Código Civil.")).toBeInTheDocument();
    expect(respuestas).toEqual([{ pregunta_id: "p1", opcion_elegida: 1 }]);
    expect(within(tarjetaVisible(2)).queryByRole("status")).not.toBeInTheDocument();
  });

  test("precarga_en_n_menos_3_envia_excluir_ids", async () => {
    nav.reset("/para-ti");
    const { cuerposFeed } = prepararFeed([lote(1, 10), lote(11, 10)]);
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    await usuario.keyboard("{ArrowDown}".repeat(6));
    await new Promise((r) => setTimeout(r, 30));
    expect(cuerposFeed).toHaveLength(1);
    await usuario.keyboard("{ArrowDown}"); // índice 7 = N-3
    await waitFor(() => expect(cuerposFeed).toHaveLength(2));
    expect(cuerposFeed[1]).toMatchObject({
      filtro: "para_ti",
      cantidad: 10,
      excluir_ids: lote(1, 10).map((t) => t.id),
    });
    expect(await screen.findByText("Enunciado 11")).toBeInTheDocument();
  });

  test("lote_vacio_muestra_estado_vacio_sin_bucle", async () => {
    nav.reset("/para-ti");
    const { cuerposFeed } = prepararFeed([lote(1, 3), []]);
    renderizar(<Feed />);
    expect(await screen.findByText("¡Completaste todas las preguntas nuevas de esta selección!")).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 150));
    expect(cuerposFeed).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Repasar errores" })).toHaveAttribute("href", "/para-ti?filtro=errores");
    expect(screen.getByRole("link", { name: "Ver favoritas" })).toHaveAttribute("href", "/para-ti?filtro=favoritas");
  });

  test("comentarios_bloqueados_antes_de_responder", async () => {
    nav.reset("/para-ti");
    const { peticiones } = prepararFeed([lote(1, 10)]);
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    await usuario.click(within(tarjetaVisible(1)).getByRole("button", { name: /Comentarios/ }));
    expect(await screen.findByText("Responde primero para ver los comentarios")).toBeInTheDocument();
    expect(peticiones.some((p) => p.includes("/comentarios"))).toBe(false);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("like_actualiza_contador_optimista_y_revierte_en_error", async () => {
    nav.reset("/para-ti");
    prepararFeed([lote(1, 10)]);
    server.use(
      http.put(`${API}/v1/preguntas/p1/like`, async () => {
        await delay(80);
        return HttpResponse.json({ detail: "Error interno" }, { status: 500 });
      }),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    const boton = within(tarjetaVisible(1)).getByRole("button", { name: /Me gusta/ });
    expect(boton).toHaveAccessibleDescription("5");
    await usuario.click(boton);
    expect(boton).toHaveAccessibleDescription("6");
    expect(boton).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => expect(boton).toHaveAccessibleDescription("5"));
    expect(boton).toHaveAttribute("aria-pressed", "false");
  });

  test("402_lleva_a_suscripcion", async () => {
    nav.reset("/para-ti");
    prepararFeed([lote(1, 10)]);
    server.use(
      http.post(`${API}/v1/sesiones/responder`, () =>
        HttpResponse.json({ detail: { code: "FREEMIUM_LIMIT", mensaje: "Límite alcanzado" } }, { status: 402 }),
      ),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    await usuario.click(within(tarjetaVisible(1)).getByRole("button", { name: /Uno 1/ }));
    const dialogo = await screen.findByRole("alertdialog");
    expect(within(dialogo).getByText("Alcanzaste tus preguntas gratuitas de esta selección")).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole("button", { name: "Ver planes" }));
    expect(nav.push).toHaveBeenCalledWith("/suscripcion");
  });

  test("flashcard_voltear_y_calificar", async () => {
    nav.reset("/para-ti?filtro=flashcard");
    const { cuerposFeed } = prepararFeed([[tarjeta(1, { tipo: "flashcard", opciones: null, enunciado: "¿Qué es la usucapión?" }), ...lote(2, 9)]]);
    const calificaciones: unknown[] = [];
    server.use(
      http.get(`${API}/v1/flashcards/p1/revelar`, () =>
        HttpResponse.json({ pregunta_id: "p1", reverso: "Modo de adquirir por posesión", explicacion: "Art. 138 CC." }),
      ),
      http.post(`${API}/v1/flashcards/p1/calificar`, async ({ request }) => {
        calificaciones.push(await request.json());
        return HttpResponse.json({ pregunta_id: "p1", intervalo_dias: 4, proxima_revision: "2026-12-19" });
      }),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("¿Qué es la usucapión?");
    expect(cuerposFeed[0]).toMatchObject({ filtro: "flashcard" });
    await usuario.keyboard(" ");
    expect(await within(tarjetaVisible(1)).findByText("Modo de adquirir por posesión")).toBeInTheDocument();
    await usuario.click(within(tarjetaVisible(1)).getByRole("button", { name: "Lo domino" }));
    await waitFor(() => expect(calificaciones).toEqual([{ calificacion: "domino" }]));
    expect(await within(tarjetaVisible(1)).findByText(/en 4 días/)).toBeInTheDocument();
  });

  test("elegir_opcion_bloquea_mientras_responde_y_llama_una_vez", async () => {
    nav.reset("/para-ti");
    const { peticiones } = prepararFeed([lote(1, 10)]);
    server.use(
      http.post(`${API}/v1/sesiones/responder`, async () => {
        await delay(120);
        return HttpResponse.json({ pregunta_id: "p1", es_correcta: true, indice_correcto: 0, explicacion: "Bien." });
      }),
    );
    renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    const tarjeta1 = tarjetaVisible(1);
    const opcionA = within(tarjeta1).getByRole("button", { name: /Uno 1/ });
    fireEvent.click(opcionA);
    fireEvent.click(opcionA);
    fireEvent.click(within(tarjeta1).getByRole("button", { name: /Dos 1/ }));
    const opciones = within(within(tarjeta1).getByRole("group", { name: "Opciones de respuesta" })).getAllByRole("button");
    opciones.forEach((o) => expect(o).toHaveAttribute("aria-busy", "true"));
    expect(opcionA).toHaveAttribute("data-estado", "seleccionada");
    expect(await within(tarjeta1).findByText("¡Correcto! 🎉")).toBeInTheDocument();
    expect(peticiones.filter((p) => p === "POST /v1/sesiones/responder")).toHaveLength(1);
    opciones.forEach((o) => expect(o).not.toHaveAttribute("aria-busy"));
  });

  test("correccion_en_vivo_marca_correcta_incorrecta_y_atenua", async () => {
    nav.reset("/para-ti");
    prepararFeed([lote(1, 10)]);
    server.use(
      http.post(`${API}/v1/sesiones/responder`, () =>
        HttpResponse.json({ pregunta_id: "p1", es_correcta: false, indice_correcto: 2, explicacion: "Lo dice el art. 1." }),
      ),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    expect(screen.getByText("Desliza para la siguiente")).toBeInTheDocument();
    const tarjeta1 = tarjetaVisible(1);
    expect(within(tarjeta1).getByRole("button", { name: "Comentarios (responde primero)" })).toBeInTheDocument();
    await usuario.click(within(tarjeta1).getByRole("button", { name: /Uno 1/ }));
    expect(await within(tarjeta1).findByText("Casi. Esta es la clave:")).toBeInTheDocument();
    const opciones = within(within(tarjeta1).getByRole("group", { name: "Opciones de respuesta" })).getAllByRole("button");
    expect(opciones.map((o) => o.getAttribute("data-estado"))).toEqual(["incorrecta", "deshabilitada", "correcta", "deshabilitada"]);
    expect(within(tarjeta1).getByRole("button", { name: "Comentarios" })).toBeInTheDocument();
  });

  test("fallo_de_red_devuelve_opcion_a_normal", async () => {
    nav.reset("/para-ti");
    prepararFeed([lote(1, 10)]);
    const cuerpos: unknown[] = [];
    server.use(
      http.post(`${API}/v1/sesiones/responder`, async ({ request }) => {
        cuerpos.push(await request.json());
        if (cuerpos.length === 1) return HttpResponse.error();
        return HttpResponse.json({ pregunta_id: "p1", es_correcta: true, indice_correcto: 1, explicacion: "Bien." });
      }),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    const tarjeta1 = tarjetaVisible(1);
    const opcionB = within(tarjeta1).getByRole("button", { name: /Dos 1/ });
    await usuario.click(opcionB);
    expect(await screen.findByText("No pudimos enviar tu respuesta. Revisa tu conexión e inténtalo de nuevo.")).toBeInTheDocument();
    expect(opcionB).toHaveAttribute("data-estado", "normal");
    expect(within(tarjeta1).queryByRole("status")).not.toBeInTheDocument();
    await usuario.click(opcionB);
    expect(await within(tarjeta1).findByText("¡Correcto! 🎉")).toBeInTheDocument();
    expect(cuerpos).toEqual([
      { pregunta_id: "p1", opcion_elegida: 1 },
      { pregunta_id: "p1", opcion_elegida: 1 },
    ]);
  });

  test("flashcard_calificar_muestra_intervalo_del_servidor", async () => {
    nav.reset("/para-ti?filtro=flashcard");
    prepararFeed([[tarjeta(1, { tipo: "flashcard", opciones: null, enunciado: "¿Qué artículo define el Estado?" }), ...lote(2, 9)]]);
    server.use(
      http.get(`${API}/v1/flashcards/p1/revelar`, () =>
        HttpResponse.json({ pregunta_id: "p1", reverso: "Artículo 1", explicacion: "Base del Estado." }),
      ),
      http.post(`${API}/v1/flashcards/p1/calificar`, () =>
        HttpResponse.json({ pregunta_id: "p1", intervalo_dias: 3, proxima_revision: "2026-12-19" }),
      ),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("¿Qué artículo define el Estado?");
    const tarjeta1 = tarjetaVisible(1);
    await usuario.click(within(tarjeta1).getByRole("button", { name: "Voltear tarjeta" }));
    await usuario.click(await within(tarjeta1).findByRole("button", { name: "Me costó" }));
    expect(await within(tarjeta1).findByText("¡Anotado! La volverás a ver en 3 días.")).toBeInTheDocument();
    expect(within(tarjeta1).queryByRole("button", { name: "Me costó" })).not.toBeInTheDocument();
    expect(within(tarjeta1).getByRole("button", { name: "Voltear" })).toBeInTheDocument();
  });

  test("espacio_en_comentario_no_voltea_ni_responde", async () => {
    nav.reset("/para-ti?filtro=flashcard");
    const { peticiones } = prepararFeed([[tarjeta(1, { tipo: "flashcard", opciones: null, enunciado: "¿Qué es la usucapión?" }), ...lote(2, 9)]]);
    server.use(
      http.get(`${API}/v1/flashcards/p1/revelar`, () =>
        HttpResponse.json({ pregunta_id: "p1", reverso: "Modo de adquirir por posesión", explicacion: "Art. 138 CC." }),
      ),
      http.get(`${API}/v1/preguntas/p1/comentarios`, () => HttpResponse.json({ total: 0, comentarios: [] })),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("¿Qué es la usucapión?");
    await usuario.keyboard(" ");
    expect(await within(tarjetaVisible(1)).findByText("Modo de adquirir por posesión")).toBeInTheDocument();
    await usuario.click(within(tarjetaVisible(1)).getByRole("button", { name: "Comentarios" }));
    const area = await screen.findByRole("textbox", { name: "Escribe un comentario" });
    await usuario.click(area);
    const antes = peticiones.length;
    await usuario.keyboard(" a ");
    expect(area).toHaveValue(" a ");
    expect(peticiones.slice(antes).filter((p) => p.startsWith("POST") || p.includes("/revelar"))).toEqual([]);
    // Con el panel modal abierto, el resto de la página queda aria-hidden.
    const tarjeta1 = screen.getByRole("article", { name: "Pregunta 1", hidden: true });
    expect(within(tarjeta1).getByText("Modo de adquirir por posesión")).toBeInTheDocument();
  });

  test("panel_comentarios_muestra_iniciales_y_se_cierra", async () => {
    nav.reset("/para-ti");
    prepararFeed([lote(1, 10)]);
    server.use(
      http.post(`${API}/v1/sesiones/responder`, () =>
        HttpResponse.json({ pregunta_id: "p1", es_correcta: true, indice_correcto: 0, explicacion: "Bien." }),
      ),
      http.get(`${API}/v1/preguntas/p1/comentarios`, () =>
        HttpResponse.json({
          total: 1,
          comentarios: [
            { id: "c1", pregunta_id: "p1", autor_nombre: "Mateo Rojas", contenido: "Sucre es la capital.", reportes_count: 0, creado_en: "2026-12-15T14:32:00-04:00" },
          ],
        }),
      ),
    );
    const { usuario } = renderizar(<Feed />);
    await screen.findByText("Enunciado 1");
    await usuario.click(within(tarjetaVisible(1)).getByRole("button", { name: /Uno 1/ }));
    await usuario.click(await within(tarjetaVisible(1)).findByRole("button", { name: "Comentarios" }));
    const panel = await screen.findByRole("dialog", { name: "Comentarios" });
    expect(await within(panel).findByText("Sucre es la capital.")).toBeInTheDocument();
    expect(within(panel).getByText("MR")).toBeInTheDocument();
    expect(within(panel).getByText("0/300")).toBeInTheDocument();
    expect(within(panel).getByRole("button", { name: "Publicar" })).toBeDisabled();
    await usuario.click(within(panel).getByRole("button", { name: "Cerrar comentarios" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});

function Sonda({ onA }: { onA: () => void }) {
  useAtajosTeclado({ a: onA });
  return (
    <div>
      <textarea aria-label="Comentario" />
      <input aria-label="Buscar" />
      <div contentEditable suppressContentEditableWarning aria-label="Editable" />
    </div>
  );
}

describe("atajos de teclado", () => {
  test("atajos_ignorados_al_escribir_comentario", async () => {
    const onA = vi.fn();
    render(<Sonda onA={onA} />);
    const area = screen.getByLabelText("Comentario");
    area.focus();
    fireEvent.keyDown(area, { key: "a" });
    fireEvent.keyDown(screen.getByLabelText("Buscar"), { key: "a" });
    expect(onA).not.toHaveBeenCalled();

    area.blur();
    fireEvent.keyDown(document.body, { key: "a" });
    expect(onA).toHaveBeenCalledTimes(1);

    const dialogo = document.createElement("div");
    dialogo.setAttribute("role", "dialog");
    document.body.appendChild(dialogo);
    fireEvent.keyDown(document.body, { key: "a" });
    expect(onA).toHaveBeenCalledTimes(1);
    dialogo.remove();
  });
});
