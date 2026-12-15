import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { nav } from "../navegacion";
import { mockSupabase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { PaginaActividad } from "@/features/admin/actividad/PaginaActividad";
import { DetalleUsuario } from "@/features/admin/usuarios/DetalleUsuario";
import { PaginaUsuarios } from "@/features/admin/usuarios/PaginaUsuarios";

function usuario(cambios = {}) {
  return {
    id: "u1",
    email: "ana@correo.test",
    nombre: "Ana",
    creado_en: "2026-12-01T10:00:00Z",
    onboarding_completado: true,
    plan_estado: "free",
    plan_fin: null,
    respondidas: 42,
    ultima_actividad: "2026-12-14T10:00:00Z",
    ...cambios,
  };
}

const estadisticas = {
  total_banco: 500,
  total_resueltas: 42,
  porcentaje_acierto_global: 71.5,
  cuota_gratis_usadas: 42,
  cuota_gratis_total: 500,
  favoritas_count: 3,
  me_gusta_count: 5,
  ocultas_count: 0,
  errores_pendientes_count: 7,
  flashcards_pendientes_count: 2,
  racha_dias: 4,
  estudio_hoy: true,
  respondidas_hoy: 10,
  meta_diaria: 20,
  dias_para_examen: 30,
  materia_recomendada_id: null,
  materia_recomendada_nombre: null,
  por_materia: [],
};

const suscripcion = {
  id: "s1",
  usuario_id: "u1",
  plan_id: "mensual",
  estado: "activo",
  monto_bs: 35,
  referencia_qr: "REF-123",
  inicio: "2026-12-01T10:00:00Z",
  fin: "2026-12-31T10:00:00Z",
  creado_en: "2026-12-01T09:00:00Z",
  usuario_email: "ana@correo.test",
  usuario_nombre: "Ana",
  plan_nombre: "Mensual",
  nota_admin: null,
  revisado_por_email: "admin@correo.test",
  revisado_en: "2026-12-01T10:00:00Z",
  estado_efectivo: "activo",
};

function conDetalle() {
  server.use(
    http.get(`${API}/v1/admin/usuarios/u1`, () =>
      HttpResponse.json({ ...usuario({ plan_estado: "activo" }), suscripciones: [suscripcion], estadisticas }),
    ),
    http.get(`${API}/v1/admin/planes`, () =>
      HttpResponse.json([{ id: "mensual", nombre: "Mensual", descripcion: null, duracion_dias: 30, monto_bs: 35, activo: true }]),
    ),
  );
}

describe("usuarios", () => {
  test("filtro_pro_envia_plan_pro", async () => {
    nav.reset("/admin/usuarios");
    const queries: URLSearchParams[] = [];
    server.use(
      http.get(`${API}/v1/admin/usuarios`, ({ request }) => {
        queries.push(new URL(request.url).searchParams);
        return HttpResponse.json({ items: [usuario()], total: 1 });
      }),
    );
    const { usuario: u } = renderizar(<PaginaUsuarios />);
    expect(await screen.findByRole("link", { name: "ana@correo.test" })).toHaveAttribute("href", "/admin/usuarios/u1");
    expect(queries[0].get("plan")).toBeNull();
    await u.selectOptions(screen.getByLabelText("Plan"), "pro");
    await waitFor(() => expect(queries.at(-1)?.get("plan")).toBe("pro"));
  });

  test("detalle_muestra_historial", async () => {
    conDetalle();
    renderizar(<DetalleUsuario id="u1" />);
    expect(await screen.findByRole("heading", { name: "Ana" })).toBeInTheDocument();
    const historial = screen.getByRole("region", { name: "Historial de suscripciones" });
    expect(within(historial).getByText("Mensual")).toBeInTheDocument();
    expect(within(historial).getByText("REF-123")).toBeInTheDocument();
    expect(within(historial).queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("71,5 %")).toBeInTheDocument();
    expect(screen.getByText("4 días")).toBeInTheDocument();
  });

  test("activar_desde_detalle_prellena_email", async () => {
    conDetalle();
    const { usuario: u } = renderizar(<DetalleUsuario id="u1" />);
    await u.click(await screen.findByRole("button", { name: "Activar suscripción" }));
    const dialogo = await screen.findByRole("dialog");
    expect(within(dialogo).getByLabelText("Correo del estudiante")).toHaveValue("ana@correo.test");
  });
});

describe("actividad", () => {
  test("actividad_enlaza_pregunta", async () => {
    nav.reset("/admin/actividad");
    const queries: URLSearchParams[] = [];
    server.use(
      http.get(`${API}/v1/admin/acciones`, ({ request }) => {
        queries.push(new URL(request.url).searchParams);
        return HttpResponse.json({
          items: [
            { id: "a1", admin_id: "x", admin_email: "admin@correo.test", accion: "pregunta.editar", objeto_tipo: "pregunta", objeto_id: "p1", detalle: {}, creado_en: "2026-12-14T10:00:00Z" },
            { id: "a2", admin_id: "x", admin_email: "admin@correo.test", accion: "plan.editar", objeto_tipo: "plan", objeto_id: "mensual", detalle: {}, creado_en: "2026-12-14T09:00:00Z" },
          ],
          total: 2,
        });
      }),
    );
    const { usuario: u } = renderizar(<PaginaActividad />);
    expect(await screen.findByRole("link", { name: "p1" })).toHaveAttribute("href", "/admin/preguntas/p1");
    expect(screen.getByText("mensual").closest("a")).toBeNull();
    expect(within(screen.getByRole("table")).getByText("Editó una pregunta")).toBeInTheDocument();
    await u.selectOptions(screen.getByLabelText("Acción"), "pregunta.crear");
    await waitFor(() => expect(queries.at(-1)?.get("accion")).toBe("pregunta.crear"));
  });
});
