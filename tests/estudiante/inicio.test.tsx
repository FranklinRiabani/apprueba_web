import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { nav } from "../navegacion";
import { mockSupabase, perfilBase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { EnvolturaEstudiante } from "@/features/estudiante/EnvolturaEstudiante";
import { PaginaInicio } from "@/features/estudiante/PaginaInicio";

const estadisticas = {
  total_banco: 800,
  total_resueltas: 120,
  porcentaje_acierto_global: 64.5,
  cuota_gratis_usadas: 120,
  cuota_gratis_total: 500,
  favoritas_count: 3,
  me_gusta_count: 2,
  ocultas_count: 0,
  errores_pendientes_count: 7,
  flashcards_pendientes_count: 4,
  racha_dias: 5,
  estudio_hoy: true,
  respondidas_hoy: 6,
  meta_diaria: 15,
  dias_para_examen: null,
  materia_recomendada_id: "umss-der-civil",
  materia_recomendada_nombre: "Civil",
  por_materia: [],
};

function prepararApi(perfil: object) {
  server.use(
    http.get(`${API}/v1/perfil`, () => HttpResponse.json(perfil)),
    http.get(`${API}/v1/estadisticas`, () => HttpResponse.json(estadisticas)),
  );
}

describe("inicio", () => {
  test("inicio_muestra_cuota_free", async () => {
    prepararApi({ ...perfilBase, cuota_gratis_usadas: 120 });
    renderizar(<PaginaInicio />);
    expect(await screen.findByText("Free: 120 / 500 gratis")).toBeInTheDocument();
    expect(await screen.findByText("🔥 5 días")).toBeInTheDocument();
    expect(screen.getByText("6 / 15")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Abrir feed de hoy" })).toHaveAttribute("href", "/para-ti");
    expect(screen.getByRole("link", { name: /Repasar errores/ })).toHaveAttribute("href", "/para-ti?filtro=errores");
    expect(screen.getByRole("link", { name: /Hazte Pro/ })).toHaveAttribute("href", "/suscripcion");
    expect(screen.getByText("40%")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Accesos rápidos" })).toBeInTheDocument();
    expect(screen.getByText("Meta diaria")).toBeInTheDocument();
  });

  test("inicio_cargando_muestra_esqueleto_de_sesion", async () => {
    server.use(
      http.get(`${API}/v1/perfil`, () => HttpResponse.json(perfilBase)),
      http.get(`${API}/v1/estadisticas`, () => new Promise(() => {})),
    );
    renderizar(<PaginaInicio />);
    expect(await screen.findByLabelText("Cargando sesión recomendada")).toHaveAttribute("aria-busy", "true");
  });

  test("inicio_error_muestra_mensaje_amable_y_reintenta", async () => {
    let llamadas = 0;
    server.use(
      http.get(`${API}/v1/perfil`, () => {
        llamadas += 1;
        return llamadas === 1 ? HttpResponse.json({ detail: "boom" }, { status: 500 }) : HttpResponse.json(perfilBase);
      }),
      http.get(`${API}/v1/estadisticas`, () => HttpResponse.json(estadisticas)),
    );
    renderizar(<PaginaInicio />);
    expect(await screen.findByText("No pudimos cargar tu perfil.")).toBeInTheDocument();
    screen.getByRole("button", { name: "Intentar de nuevo" }).click();
    expect(await screen.findByText("6 / 15")).toBeInTheDocument();
  });

  test("inicio_muestra_pro_con_fecha", async () => {
    prepararApi({
      ...perfilBase,
      suscripcion: { plan_estado: "activo", plan_id: "mensual", plan_nombre: "Mensual", fin: "2027-01-31T23:59:00-04:00" },
    });
    renderizar(<PaginaInicio />);
    expect(await screen.findByText("Pro activo hasta 31/01")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Hazte Pro/ })).not.toBeInTheDocument();
  });
});

describe("shell del estudiante", () => {
  test("enlace_admin_solo_para_admin", async () => {
    nav.reset("/inicio");
    prepararApi({ ...perfilBase, es_admin: false });
    const { unmount } = renderizar(<EnvolturaEstudiante>contenido</EnvolturaEstudiante>);
    expect(await screen.findByText("contenido")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Para ti/ })[0]).toHaveAttribute("href", "/para-ti");
    expect(screen.queryByRole("link", { name: /Panel admin/ })).not.toBeInTheDocument();
    unmount();

    prepararApi({ ...perfilBase, es_admin: true });
    renderizar(<EnvolturaEstudiante>contenido</EnvolturaEstudiante>);
    expect((await screen.findAllByRole("link", { name: /Panel admin/ }))[0]).toHaveAttribute("href", "/admin");
  });

  test("shell_muestra_boton_tema_y_marca_pagina_actual", async () => {
    nav.reset("/para-ti");
    prepararApi({ ...perfilBase, es_admin: false });
    renderizar(<EnvolturaEstudiante>contenido</EnvolturaEstudiante>);
    expect(await screen.findByText("contenido")).toBeInTheDocument();
    expect((await screen.findAllByRole("button", { name: "Cambiar a modo oscuro" })).length).toBeGreaterThan(0);
    const activos = screen.getAllByRole("link", { name: /Para ti/ });
    activos.forEach((a) => expect(a).toHaveAttribute("aria-current", "page"));
    screen.getAllByRole("link", { name: /Inicio/ }).forEach((a) => expect(a).not.toHaveAttribute("aria-current"));
    expect(screen.getAllByAltText("APPrueba")[0]).toHaveClass("invert");
  });

  test("simulacro_en_curso_va_a_pantalla_completa", async () => {
    nav.reset("/simulacro/sesion");
    prepararApi({ ...perfilBase, es_admin: false });
    renderizar(<EnvolturaEstudiante>contenido</EnvolturaEstudiante>);
    expect(await screen.findByText("contenido")).toBeInTheDocument();
    expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ajustes" })).not.toBeInTheDocument();
  });

  test("sin_onboarding_redirige_a_onboarding", async () => {
    nav.reset("/inicio");
    prepararApi({ ...perfilBase, onboarding_completado: false });
    renderizar(<EnvolturaEstudiante>contenido</EnvolturaEstudiante>);
    await vi.waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/onboarding"));
  });
});
