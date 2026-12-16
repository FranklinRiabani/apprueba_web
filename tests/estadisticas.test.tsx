import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "./msw";
import { mockSupabase, perfilBase, renderizar } from "./utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { PaginaEstadisticas } from "@/features/estadisticas/PaginaEstadisticas";

const estadisticas = {
  total_banco: 800,
  total_resueltas: 120,
  porcentaje_acierto_global: 64.5,
  cuota_gratis_usadas: 120,
  cuota_gratis_total: 500,
  favoritas_count: 1,
  me_gusta_count: 2,
  ocultas_count: 2,
  errores_pendientes_count: 7,
  flashcards_pendientes_count: 4,
  racha_dias: 5,
  estudio_hoy: true,
  respondidas_hoy: 6,
  meta_diaria: 15,
  dias_para_examen: null,
  materia_recomendada_id: null,
  materia_recomendada_nombre: null,
  por_materia: [
    { materia_id: "umss-der-civil", materia_nombre: "Civil", total_preguntas: 100, vistas: 40, acertadas: 30, falladas_pendientes: 5, porcentaje_acierto: 75 },
  ],
};

const item = (id: string, enunciado: string, cambios = {}) => ({
  id,
  materia_id: "umss-der-civil",
  materia_nombre: "Civil",
  tipo: "opcion_multiple",
  enunciado,
  me_gusta: false,
  es_favorita: false,
  oculta: true,
  ...cambios,
});

describe("estadísticas", () => {
  test("restaurar_oculta_la_quita_de_la_lista", async () => {
    let ocultas = [item("p1", "Pregunta oculta uno"), item("p2", "Pregunta oculta dos")];
    const cuerpos: unknown[] = [];
    server.use(
      http.get(`${API}/v1/perfil`, () => HttpResponse.json(perfilBase)),
      http.get(`${API}/v1/estadisticas`, () => HttpResponse.json(estadisticas)),
      http.get(`${API}/v1/preguntas/favoritas`, () =>
        HttpResponse.json({ total: 1, preguntas: [item("p9", "Mi favorita", { es_favorita: true, oculta: false })] }),
      ),
      http.get(`${API}/v1/preguntas/ocultas`, () => HttpResponse.json({ total: ocultas.length, preguntas: ocultas })),
      http.put(`${API}/v1/preguntas/p1/ocultar`, async ({ request }) => {
        cuerpos.push(await request.json());
        ocultas = ocultas.filter((p) => p.id !== "p1");
        return HttpResponse.json({ pregunta_id: "p1", oculta: false });
      }),
    );
    const { usuario } = renderizar(<PaginaEstadisticas />);
    expect(await screen.findByText("120 / 500")).toBeInTheDocument();
    expect(screen.getByText("64,5 %")).toBeInTheDocument();
    const lista = await screen.findByRole("list", { name: "Preguntas ocultas" });
    const fila = within(lista).getByText("Pregunta oculta uno").closest("li")!;
    await usuario.click(within(fila as HTMLElement).getByRole("button", { name: "Restaurar" }));
    await waitFor(() => expect(within(lista).queryByText("Pregunta oculta uno")).not.toBeInTheDocument());
    expect(within(lista).getByText("Pregunta oculta dos")).toBeInTheDocument();
    expect(cuerpos).toEqual([{ oculta: false }]);
  });
test("cobertura_y_rendimiento_con_dos_barras_segun_stitch", async () => {
    server.use(
      http.get(`${API}/v1/perfil`, () => HttpResponse.json(perfilBase)),
      http.get(`${API}/v1/estadisticas`, () => HttpResponse.json(estadisticas)),
      http.get(`${API}/v1/preguntas/favoritas`, () =>
        HttpResponse.json({ total: 1, preguntas: [item("p9", "Mi favorita", { es_favorita: true, oculta: false })] }),
      ),
      http.get(`${API}/v1/preguntas/ocultas`, () => HttpResponse.json({ total: 0, preguntas: [] })),
    );
    renderizar(<PaginaEstadisticas />);
    const cobertura = await screen.findByRole("region", { name: "Cobertura del banco" });
    expect(within(cobertura).getByText("Preguntas gratuitas usadas")).toBeInTheDocument();
    expect(within(cobertura).getByText("120 / 500")).toBeInTheDocument();
    expect(within(cobertura).getByText("Pro: 120 / 800")).toBeInTheDocument();
    expect(within(cobertura).getByRole("link", { name: "Hazte Pro" })).toHaveAttribute("href", "/suscripcion");
    expect(screen.getByText("🔥 5 días")).toBeInTheDocument();

    const rendimiento = screen.getByRole("region", { name: "Rendimiento por materia" });
    expect(within(rendimiento).getByRole("progressbar", { name: "Acierto en Civil" })).toHaveAttribute("aria-valuenow", "75");
    const cubierta = within(rendimiento).getByRole("progressbar", { name: "Cobertura de Civil" });
    expect(cubierta).toHaveAttribute("aria-valuenow", "40");
    expect(cubierta).toHaveAttribute("aria-valuemax", "100");
    expect(within(rendimiento).getByText("75 %")).toBeInTheDocument();
    expect(within(rendimiento).getByText("40 / 100 vistas")).toBeInTheDocument();
    expect(within(rendimiento).getByText("5 por repasar")).toBeInTheDocument();

    const favoritas = await screen.findByRole("region", { name: "Favoritas" });
    expect(await within(favoritas).findByRole("link", { name: "Practicar favoritas" })).toHaveAttribute("href", "/para-ti?filtro=favoritas");
  });
});

