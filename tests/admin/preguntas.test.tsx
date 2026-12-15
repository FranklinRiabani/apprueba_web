import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { nav } from "../navegacion";
import { mockSupabase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { FormularioPregunta } from "@/features/admin/preguntas/FormularioPregunta";
import { PaginaPreguntas } from "@/features/admin/preguntas/PaginaPreguntas";

const materias = [
  { id: "umss-der-cpe", programa_id: "umss-derecho", nombre: "Constitución", slug: "cpe", orden: 1, activa: true },
  { id: "umss-der-civil", programa_id: "umss-derecho", nombre: "Civil", slug: "civil", orden: 2, activa: true },
];

function pregunta(cambios = {}) {
  return {
    id: "p1",
    materia_id: "umss-der-cpe",
    materia_nombre: "Constitución",
    tipo: "opcion_multiple",
    es_gratuita: true,
    es_diagnostico: false,
    enunciado: "¿Qué es la CPE?",
    opciones: ["Una ley", "La norma suprema"],
    indice_correcto: 1,
    reverso: null,
    explicacion: "Es la norma suprema.",
    likes_count: 3,
    favoritas_count: 1,
    comentarios_count: 0,
    compartidos_count: 0,
    activa: true,
    orden: null,
    ...cambios,
  };
}

function conMaterias() {
  server.use(http.get(`${API}/v1/admin/materias`, () => HttpResponse.json(materias)));
}

async function llenarMinimo(usuario: ReturnType<typeof renderizar>["usuario"]) {
  await usuario.type(screen.getByLabelText("Enunciado"), "¿Cuál es la capital?");
  await usuario.type(screen.getByLabelText("Opción A"), "Sucre");
  await usuario.type(screen.getByLabelText("Opción B"), "La Paz");
  await usuario.clear(screen.getByLabelText("Opción C"));
  await usuario.clear(screen.getByLabelText("Opción D"));
  await usuario.click(screen.getByRole("button", { name: "Quitar opción D" }));
  await usuario.click(screen.getByRole("button", { name: "Quitar opción C" }));
  await usuario.click(screen.getByRole("radio", { name: "Marcar A como correcta" }));
  await usuario.type(screen.getByLabelText("Explicación"), "Sucre es la capital constitucional.");
}

describe("formulario de pregunta", () => {
  test("agregar_y_quitar_opciones_hasta_5", async () => {
    conMaterias();
    const { usuario } = renderizar(<FormularioPregunta />);
    await screen.findByRole("option", { name: "Constitución" });
    expect(screen.getAllByLabelText(/^Opción [A-E]$/)).toHaveLength(4);
    await usuario.click(screen.getByRole("button", { name: "Agregar opción" }));
    expect(screen.getAllByLabelText(/^Opción [A-E]$/)).toHaveLength(5);
    expect(screen.getByRole("button", { name: "Agregar opción" })).toBeDisabled();
    await usuario.click(screen.getByRole("button", { name: "Quitar opción E" }));
    await usuario.click(screen.getByRole("button", { name: "Quitar opción D" }));
    await usuario.click(screen.getByRole("button", { name: "Quitar opción C" }));
    expect(screen.getAllByLabelText(/^Opción [A-E]$/)).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Quitar opción B" })).toBeDisabled();
  });

  test("vista_previa_refleja_cambios", async () => {
    conMaterias();
    const { usuario } = renderizar(<FormularioPregunta />);
    await screen.findByRole("option", { name: "Constitución" });
    await usuario.type(screen.getByLabelText("Enunciado"), "¿Cuántos departamentos tiene Bolivia?");
    await usuario.type(screen.getByLabelText("Opción A"), "Nueve");
    const vista = screen.getByRole("region", { name: "Vista previa" });
    expect(within(vista).getByText("¿Cuántos departamentos tiene Bolivia?")).toBeInTheDocument();
    expect(within(vista).getByText("Nueve")).toBeInTheDocument();
    await usuario.selectOptions(screen.getByLabelText("Tipo"), "flashcard");
    await usuario.type(screen.getByLabelText("Reverso"), "Nueve departamentos");
    await usuario.click(within(vista).getByRole("button", { name: "Voltear tarjeta" }));
    expect(within(vista).getByText("Nueve departamentos")).toBeInTheDocument();
  });

  test("crear_redirige_al_detalle", async () => {
    conMaterias();
    nav.reset("/admin/preguntas/nueva");
    const cuerpos: Record<string, unknown>[] = [];
    server.use(
      http.post(`${API}/v1/admin/preguntas`, async ({ request }) => {
        const b = (await request.json()) as Record<string, unknown>;
        cuerpos.push(b);
        return HttpResponse.json(pregunta({ id: "umss-der-cpe-ab12" }), { status: 201 });
      }),
    );
    const { usuario } = renderizar(<FormularioPregunta />);
    await screen.findByRole("option", { name: "Constitución" });
    await llenarMinimo(usuario);
    await usuario.click(screen.getByRole("button", { name: "Crear pregunta" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/admin/preguntas/umss-der-cpe-ab12"));
    expect(cuerpos[0]).toMatchObject({
      materia_id: "umss-der-cpe",
      tipo: "opcion_multiple",
      opciones: ["Sucre", "La Paz"],
      indice_correcto: 0,
      reverso: null,
      id: null,
    });
  });

  test("errores_del_cliente_no_envian", async () => {
    conMaterias();
    const post = vi.fn();
    server.use(
      http.post(`${API}/v1/admin/preguntas`, () => {
        post();
        return HttpResponse.json({}, { status: 201 });
      }),
    );
    const { usuario } = renderizar(<FormularioPregunta />);
    await screen.findByRole("option", { name: "Constitución" });
    await usuario.click(screen.getByRole("button", { name: "Crear pregunta" }));
    expect(await screen.findByText("El enunciado no puede estar vacío.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  test("error_422_del_servidor_visible", async () => {
    conMaterias();
    server.use(
      http.post(`${API}/v1/admin/preguntas`, () =>
        HttpResponse.json({ detail: { code: "PREGUNTA_INVALIDA", mensaje: "La materia 'x' no existe en el programa." } }, { status: 422 }),
      ),
    );
    const { usuario } = renderizar(<FormularioPregunta />);
    await screen.findByRole("option", { name: "Constitución" });
    await llenarMinimo(usuario);
    await usuario.click(screen.getByRole("button", { name: "Crear pregunta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("La materia 'x' no existe en el programa.");
  });

  test("id_duplicado_se_muestra_en_el_campo_id", async () => {
    conMaterias();
    server.use(
      http.post(`${API}/v1/admin/preguntas`, () =>
        HttpResponse.json({ detail: { code: "ID_DUPLICADO", mensaje: "Ya existe una pregunta con id 'p-001'." } }, { status: 409 }),
      ),
    );
    const { usuario } = renderizar(<FormularioPregunta />);
    await screen.findByRole("option", { name: "Constitución" });
    await usuario.type(screen.getByLabelText("Id (opcional)"), "p-001");
    await llenarMinimo(usuario);
    await usuario.click(screen.getByRole("button", { name: "Crear pregunta" }));
    expect(await screen.findByText("Ya existe una pregunta con id 'p-001'.")).toBeInTheDocument();
    expect(screen.getByLabelText("Id (opcional)")).toHaveAttribute("aria-invalid", "true");
  });

  test("editar_no_permite_cambiar_tipo_ni_envia_id", async () => {
    conMaterias();
    const cuerpos: Record<string, unknown>[] = [];
    server.use(
      http.put(`${API}/v1/admin/preguntas/p1`, async ({ request }) => {
        cuerpos.push((await request.json()) as Record<string, unknown>);
        return HttpResponse.json(pregunta({ enunciado: "Editada" }));
      }),
    );
    const { usuario } = renderizar(<FormularioPregunta pregunta={pregunta() as never} />);
    expect(screen.getByLabelText("Tipo")).toBeDisabled();
    const enunciado = screen.getByLabelText("Enunciado");
    await usuario.clear(enunciado);
    await usuario.type(enunciado, "Editada");
    await usuario.click(screen.getByRole("button", { name: "Guardar cambios" }));
    await waitFor(() => expect(cuerpos).toHaveLength(1));
    expect(cuerpos[0]).not.toHaveProperty("id");
    expect(cuerpos[0]).not.toHaveProperty("tipo");
    expect(cuerpos[0].enunciado).toBe("Editada");
  });
});

describe("lista de preguntas", () => {
  test("desactivar_pide_confirmacion", async () => {
    conMaterias();
    nav.reset("/admin/preguntas");
    const patches: unknown[] = [];
    server.use(
      http.get(`${API}/v1/admin/preguntas`, () =>
        HttpResponse.json({ items: [pregunta(), pregunta({ id: "p2", enunciado: "Otra", activa: false })], total: 2 }),
      ),
      http.patch(`${API}/v1/admin/preguntas/:id/activa`, async ({ request, params }) => {
        patches.push({ id: params.id, ...((await request.json()) as object) });
        return HttpResponse.json(pregunta());
      }),
    );
    const { usuario } = renderizar(<PaginaPreguntas />);
    await usuario.click(await screen.findByRole("switch", { name: "Activa p1" }));
    const dialogo = await screen.findByRole("alertdialog");
    expect(patches).toHaveLength(0);
    await usuario.click(within(dialogo).getByRole("button", { name: "Sí, desactivar" }));
    await waitFor(() => expect(patches).toEqual([{ id: "p1", activa: false }]));
    await usuario.click(screen.getByRole("switch", { name: "Activa p2" }));
    await waitFor(() => expect(patches).toContainEqual({ id: "p2", activa: true }));
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  test("filtros_se_envian_a_la_api", async () => {
    conMaterias();
    nav.reset("/admin/preguntas?tipo=flashcard&activa=no");
    const queries: URLSearchParams[] = [];
    server.use(
      http.get(`${API}/v1/admin/preguntas`, ({ request }) => {
        queries.push(new URL(request.url).searchParams);
        return HttpResponse.json({ items: [], total: 0 });
      }),
    );
    renderizar(<PaginaPreguntas />);
    await waitFor(() => expect(queries).toHaveLength(1));
    expect(queries[0].get("tipo")).toBe("flashcard");
    expect(queries[0].get("activa")).toBe("false");
    expect(queries[0].get("es_gratuita")).toBeNull();
  });
});
