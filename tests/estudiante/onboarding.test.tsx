import { screen, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { nav } from "../navegacion";
import { mockSupabase, perfilBase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { FormularioOnboarding } from "@/features/perfil/FormularioOnboarding";

const materias = [
  { id: "umss-der-cpe", programa_id: "umss-derecho", nombre: "Constitución", slug: "cpe", orden: 1, total_multiple: 10, total_flashcards: 5 },
  { id: "umss-der-civil", programa_id: "umss-derecho", nombre: "Civil", slug: "civil", orden: 2, total_multiple: 8, total_flashcards: 4 },
];

function prepararApi() {
  const cuerpos: unknown[] = [];
  server.use(
    http.get(`${API}/v1/materias`, () => HttpResponse.json({ programa_id: "umss-derecho", materias })),
    http.patch(`${API}/v1/perfil`, async ({ request }) => {
      const cuerpo = (await request.json()) as Record<string, unknown>;
      cuerpos.push(cuerpo);
      return HttpResponse.json({ ...perfilBase, ...cuerpo });
    }),
  );
  return cuerpos;
}

describe("onboarding", () => {
  test("onboarding_envia_todas_las_materias_por_defecto", async () => {
    const cuerpos = prepararApi();
    const { usuario } = renderizar(<FormularioOnboarding />);
    expect(screen.getByText("UMSS — Derecho")).toBeInTheDocument();
    expect(await screen.findByRole("checkbox", { name: "Constitución" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Civil" })).toBeChecked();
    expect(screen.getByRole("radio", { name: /15/ })).toBeChecked();
    await usuario.click(screen.getByRole("button", { name: "Comenzar mi preparación" }));
    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0]).toEqual({
      materias_objetivo: ["umss-der-cpe", "umss-der-civil"],
      meta_diaria: 15,
      fecha_examen: null,
      onboarding_completado: true,
    });
  });

  test("sin_materias_avisa_y_bloquea_el_envio", async () => {
    prepararApi();
    const { usuario } = renderizar(<FormularioOnboarding />);
    expect(screen.getByRole("button", { name: /Cambiar a modo (oscuro|claro)/ })).toBeInTheDocument();
    const cpe = await screen.findByRole("checkbox", { name: "Constitución" });
    expect(cpe.closest("label")).toHaveAttribute("data-seleccionada", "true");
    expect(screen.getByRole("radio", { name: "15 preguntas al día" })).toBeChecked();
    await usuario.click(cpe);
    await usuario.click(screen.getByRole("checkbox", { name: "Civil" }));
    expect(cpe.closest("label")).toHaveAttribute("data-seleccionada", "false");
    expect(screen.getByRole("alert")).toHaveTextContent("Elige al menos una materia.");
    expect(screen.getByRole("button", { name: "Comenzar mi preparación" })).toBeDisabled();
  });

  test("onboarding_completo_redirige_a_inicio", async () => {
    const cuerpos = prepararApi();
    const { usuario } = renderizar(<FormularioOnboarding />);
    await usuario.click(await screen.findByRole("checkbox", { name: "Civil" }));
    await usuario.click(screen.getByRole("radio", { name: /25/ }));
    await usuario.click(screen.getByRole("button", { name: "Comenzar mi preparación" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/inicio"));
    expect(cuerpos[0]).toMatchObject({ materias_objetivo: ["umss-der-cpe"], meta_diaria: 25 });
  });
});
