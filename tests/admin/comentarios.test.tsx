import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { nav } from "../navegacion";
import { mockSupabase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { PaginaComentarios } from "@/features/admin/comentarios/PaginaComentarios";

function servidorConEstado() {
  const c = {
    id: "c1",
    pregunta_id: "umss-cpe-001",
    pregunta_enunciado: "¿Cuál es la forma de gobierno que adopta Bolivia según la Constitución Política del Estado de 2009?",
    usuario_email: "ana@correo.test",
    contenido: "Comentario ofensivo",
    reportes_count: 2,
    oculto: false,
    motivos: ["spam", "lenguaje ofensivo"],
    creado_en: "2026-12-14T10:00:00Z",
  };
  const llamadas = { borrar: 0, restaurar: 0 };
  server.use(
    http.get(`${API}/v1/admin/comentarios`, ({ request }) => {
      const filtro = new URL(request.url).searchParams.get("filtro") ?? "reportados";
      const visible =
        filtro === "todos" || (filtro === "ocultos" ? c.oculto : !c.oculto && c.reportes_count > 0);
      return HttpResponse.json({ items: visible ? [{ ...c }] : [], total: visible ? 1 : 0 });
    }),
    http.delete(`${API}/v1/admin/comentarios/c1`, () => {
      llamadas.borrar += 1;
      c.oculto = true;
      return new HttpResponse(null, { status: 204 });
    }),
    http.post(`${API}/v1/admin/comentarios/c1/restaurar`, () => {
      llamadas.restaurar += 1;
      c.oculto = false;
      return HttpResponse.json({ ok: true });
    }),
  );
  return llamadas;
}

describe("moderación de comentarios", () => {
  test("ocultar_mueve_a_pestana_ocultos", async () => {
    nav.reset("/admin/comentarios");
    const llamadas = servidorConEstado();
    const { usuario } = renderizar(<PaginaComentarios />);
    await usuario.click(await screen.findByRole("button", { name: "Ocultar" }));
    const dialogo = await screen.findByRole("alertdialog");
    await usuario.click(within(dialogo).getByRole("button", { name: "Sí, ocultar" }));
    await waitFor(() => expect(llamadas.borrar).toBe(1));
    expect(await screen.findByText("No hay comentarios en esta vista.")).toBeInTheDocument();
    await usuario.click(screen.getByRole("tab", { name: "Ocultos" }));
    expect(await screen.findByText("Comentario ofensivo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restaurar" })).toBeInTheDocument();
  });

  test("restaurar_desde_ocultos", async () => {
    nav.reset("/admin/comentarios?filtro=ocultos");
    const llamadas = servidorConEstado();
    const { usuario } = renderizar(<PaginaComentarios />);
    await usuario.click(await screen.findByRole("tab", { name: "Reportados" }));
    await usuario.click(await screen.findByRole("button", { name: "Ocultar" }));
    await usuario.click(await screen.findByRole("button", { name: "Sí, ocultar" }));
    await waitFor(() => expect(llamadas.borrar).toBe(1));
    await usuario.click(screen.getByRole("tab", { name: "Ocultos" }));
    await usuario.click(await screen.findByRole("button", { name: "Restaurar" }));
    await waitFor(() => expect(llamadas.restaurar).toBe(1));
    expect(await screen.findByText("No hay comentarios en esta vista.")).toBeInTheDocument();
  });

  test("muestra_motivos", async () => {
    nav.reset("/admin/comentarios");
    servidorConEstado();
    renderizar(<PaginaComentarios />);
    expect(await screen.findByText("spam")).toBeInTheDocument();
    expect(screen.getByText("lenguaje ofensivo")).toBeInTheDocument();
    expect(screen.getByText("2 reportes")).toBeInTheDocument();
    const enlace = screen.getByRole("link", { name: /forma de gobierno/ });
    expect(enlace).toHaveAttribute("href", "/admin/preguntas/umss-cpe-001");
  });
});
