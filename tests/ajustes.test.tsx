import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, test, vi } from "vitest";
import { API, server } from "./msw";
import { mockSupabase, perfilBase, renderizar } from "./utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { SelectorTema } from "@/components/tema/SelectorTema";
import { FormularioAjustes } from "@/features/perfil/FormularioAjustes";

const raiz = () => document.documentElement;

beforeEach(() => {
  raiz().className = "";
  raiz().removeAttribute("style");
  localStorage.clear();
});

describe("ajustes", () => {
  test("selector_tema_aplica_grafito", async () => {
    const { usuario } = renderizar(<SelectorTema />);
    const grupo = await screen.findByRole("radiogroup", { name: "Tema" });
    expect(within(grupo).getAllByRole("radio").map((r) => r.getAttribute("aria-label") ?? r.textContent)).toEqual([
      "Claro",
      "Grafito Neutro",
      "Sistema",
    ]);
    expect(within(grupo).getByRole("radio", { name: "Sistema" })).toBeChecked();

    await usuario.click(within(grupo).getByRole("radio", { name: "Grafito Neutro" }));
    await waitFor(() => expect(raiz()).toHaveClass("dark"));
    expect(within(grupo).getByRole("radio", { name: "Grafito Neutro" })).toBeChecked();
    expect(localStorage.getItem("apprueba-tema")).toBe("dark");

    await usuario.click(within(grupo).getByRole("radio", { name: "Claro" }));
    await waitFor(() => expect(raiz()).not.toHaveClass("dark"));
    expect(localStorage.getItem("apprueba-tema")).toBe("light");
  });

  test("meta_con_botones_y_guardar", async () => {
    const cuerpos: unknown[] = [];
    server.use(
      http.patch(`${API}/v1/perfil`, async ({ request }) => {
        const c = (await request.json()) as Record<string, unknown>;
        cuerpos.push(c);
        return HttpResponse.json({ ...perfilBase, ...c });
      }),
    );
    const { usuario } = renderizar(<FormularioAjustes perfil={{ ...perfilBase, meta_diaria: 15, fecha_examen: null }} />);
    const meta = screen.getByRole("spinbutton", { name: "Meta diaria de preguntas" });
    expect(meta).toHaveValue(15);
    await usuario.click(screen.getByRole("button", { name: "Aumentar meta diaria" }));
    expect(meta).toHaveValue(16);
    await usuario.click(screen.getByRole("button", { name: "Disminuir meta diaria" }));
    await usuario.click(screen.getByRole("button", { name: "Disminuir meta diaria" }));
    expect(meta).toHaveValue(14);
    expect(screen.getByRole("radiogroup", { name: "Tema" })).toBeInTheDocument();

    await usuario.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(cuerpos).toEqual([{ meta_diaria: 14, fecha_examen: null }]));
  });

  test("meta_no_baja_del_minimo", async () => {
    const { usuario } = renderizar(<FormularioAjustes perfil={{ ...perfilBase, meta_diaria: 5, fecha_examen: null }} />);
    expect(screen.getByRole("button", { name: "Disminuir meta diaria" })).toBeDisabled();
    await usuario.click(screen.getByRole("button", { name: "Aumentar meta diaria" }));
    expect(screen.getByRole("spinbutton", { name: "Meta diaria de preguntas" })).toHaveValue(6);
  });
});
