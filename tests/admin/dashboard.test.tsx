import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { mockSupabase, perfilBase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { EnvolturaAdmin } from "@/features/admin/EnvolturaAdmin";
import { Dashboard } from "@/features/admin/dashboard/Dashboard";

const resumen = {
  usuarios_total: 120,
  usuarios_nuevos_7d: 14,
  usuarios_activos_hoy: 9,
  usuarios_activos_7d: 40,
  suscripciones_activas: 6,
  suscripciones_pendientes: 3,
  ingresos_mes_bs: 35,
  diagnosticos_total: 80,
  diagnosticos_vinculados: 50,
  comentarios_reportados_pendientes: 2,
  banco: [
    { materia_id: "m1", materia_nombre: "Constitución", tipo: "opcion_multiple", total: 10, gratuitas: 8, activas: 10 },
  ],
};

function serie(dias: number) {
  return Array.from({ length: dias }, (_, i) => ({
    fecha: `2026-12-${String(i + 1).padStart(2, "0")}`,
    intentos_diagnostico: 1,
    intentos_practica: 2,
    intentos_simulacro: 0,
    usuarios_nuevos: 1,
    ingresos_bs: 0,
  }));
}

describe("panel admin", () => {
  test("no_admin_ve_mensaje_y_no_llama_resumen", async () => {
    const llamadas = vi.fn();
    server.use(
      http.get(`${API}/v1/perfil`, () => HttpResponse.json({ ...perfilBase, es_admin: false })),
      http.get(`${API}/v1/admin/resumen`, () => {
        llamadas();
        return HttpResponse.json(resumen);
      }),
    );
    renderizar(
      <EnvolturaAdmin>
        <Dashboard />
      </EnvolturaAdmin>,
    );
    expect(await screen.findByText("No tienes acceso a esta sección.")).toBeInTheDocument();
    expect(llamadas).not.toHaveBeenCalled();
  });

  test("muestra_kpis_y_formatea_bs", async () => {
    server.use(
      http.get(`${API}/v1/perfil`, () => HttpResponse.json({ ...perfilBase, es_admin: true })),
      http.get(`${API}/v1/admin/resumen`, () => HttpResponse.json(resumen)),
      http.get(`${API}/v1/admin/series`, () => HttpResponse.json(serie(30))),
    );
    renderizar(
      <EnvolturaAdmin>
        <Dashboard />
      </EnvolturaAdmin>,
    );
    expect(await screen.findByText("35,00 Bs")).toBeInTheDocument();
    expect(screen.getByText("120")).toBeInTheDocument();
    expect(screen.getByText("Constitución")).toBeInTheDocument();
  });

  test("selector_7_30_90_cambia_parametro_dias", async () => {
    const dias: (string | null)[] = [];
    server.use(
      http.get(`${API}/v1/perfil`, () => HttpResponse.json({ ...perfilBase, es_admin: true })),
      http.get(`${API}/v1/admin/resumen`, () => HttpResponse.json(resumen)),
      http.get(`${API}/v1/admin/series`, ({ request }) => {
        const d = new URL(request.url).searchParams.get("dias");
        dias.push(d);
        return HttpResponse.json(serie(Number(d)));
      }),
    );
    const { usuario } = renderizar(<Dashboard />);
    await waitFor(() => expect(dias).toEqual(["30"]));
    await usuario.click(screen.getByRole("button", { name: "7 días" }));
    await waitFor(() => expect(dias).toContain("7"));
    await usuario.click(screen.getByRole("button", { name: "90 días" }));
    await waitFor(() => expect(dias).toContain("90"));
  });

  test("badge_de_pendientes_enlaza_a_suscripciones", async () => {
    server.use(
      http.get(`${API}/v1/perfil`, () => HttpResponse.json({ ...perfilBase, es_admin: true })),
      http.get(`${API}/v1/admin/resumen`, () => HttpResponse.json(resumen)),
      http.get(`${API}/v1/admin/series`, () => HttpResponse.json(serie(30))),
    );
    renderizar(
      <EnvolturaAdmin>
        <p>contenido</p>
      </EnvolturaAdmin>,
    );
    const navegacion = await screen.findByRole("navigation", { name: "Panel admin" });
    const enlace = within(navegacion).getByRole("link", { name: /Suscripciones/ });
    expect(enlace).toHaveAttribute("href", "/admin/suscripciones");
    await waitFor(() => expect(within(enlace).getByText("3")).toBeInTheDocument());
    const comentarios = within(navegacion).getByRole("link", { name: /Comentarios/ });
    expect(within(comentarios).getByText("2")).toBeInTheDocument();
  });
});
