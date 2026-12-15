import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { mockSupabase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { AsistenteImportacion } from "@/features/admin/importar/AsistenteImportacion";

type Llamada = { tipo: string; dry_run: string; contenido: string };

function resultado(cambios = {}) {
  return {
    total_filas: 2,
    validas: 2,
    errores: [],
    insertadas: 0,
    actualizadas: 0,
    total_gratuitas_en_bd: 120,
    aviso_gratuitas: null,
    ...cambios,
  };
}

/** Responde según `dry_run`; registra cada llamada. */
function conImportador(validar: object, importar: object = resultado({ insertadas: 2 })) {
  const llamadas: Llamada[] = [];
  server.use(
    http.post(`${API}/v1/admin/preguntas/importar`, async ({ request }) => {
      const form = await request.formData();
      const archivo = form.get("archivo") as File;
      const llamada = { tipo: String(form.get("tipo")), dry_run: String(form.get("dry_run")), contenido: await archivo.text() };
      llamadas.push(llamada);
      return HttpResponse.json(llamada.dry_run === "true" ? validar : importar);
    }),
  );
  return llamadas;
}

function csv(nombre = "preguntas.csv", contenido = "id_externo,materia_id\n1,umss-der-cpe\n") {
  return new File([contenido], nombre, { type: "text/csv" });
}

describe("asistente de importación", () => {
  test("importar_deshabilitado_hasta_validar_sin_errores", async () => {
    const llamadas = conImportador(resultado());
    const { usuario } = renderizar(<AsistenteImportacion />);
    expect(screen.getByRole("button", { name: "Validar" })).toBeDisabled();
    await usuario.selectOptions(screen.getByLabelText("Tipo de pregunta"), "flashcard");
    await usuario.upload(screen.getByLabelText("Archivo CSV"), csv());
    expect(screen.getByRole("button", { name: "Importar" })).toBeDisabled();
    await usuario.click(screen.getByRole("button", { name: "Validar" }));
    expect(await screen.findByText(/2 filas válidas de 2/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Importar" })).toBeEnabled();
    expect(llamadas).toEqual([{ tipo: "flashcard", dry_run: "true", contenido: "id_externo,materia_id\n1,umss-der-cpe\n" }]);
  });

  test("muestra_errores_por_fila", async () => {
    conImportador(resultado({ validas: 1, errores: [{ fila: 3, mensaje: "La materia 'x' no existe." }, { fila: null, mensaje: "Falta la columna explicacion." }] }));
    const { usuario } = renderizar(<AsistenteImportacion />);
    await usuario.upload(screen.getByLabelText("Archivo CSV"), csv());
    await usuario.click(screen.getByRole("button", { name: "Validar" }));
    const tabla = await screen.findByRole("table", { name: "Errores de validación" });
    const filas = within(tabla).getAllByRole("row");
    expect(within(filas[1]).getByText("3")).toBeInTheDocument();
    expect(within(filas[1]).getByText("La materia 'x' no existe.")).toBeInTheDocument();
    expect(within(filas[2]).getByText("—")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Importar" })).toBeDisabled();
  });

  test("archivo_mayor_5mb_rechazado_en_cliente", async () => {
    const llamadas = conImportador(resultado());
    const { usuario } = renderizar(<AsistenteImportacion />);
    const grande = new File([new Uint8Array(5 * 1024 * 1024 + 1)], "grande.csv", { type: "text/csv" });
    await usuario.upload(screen.getByLabelText("Archivo CSV"), grande);
    expect(screen.getByRole("alert")).toHaveTextContent("El archivo supera el límite de 5 MB.");
    expect(screen.getByRole("button", { name: "Validar" })).toBeDisabled();
    expect(llamadas).toHaveLength(0);
  });

  test("doble_clic_en_importar_envia_una_sola_peticion", async () => {
    const llamadas = conImportador(resultado(), resultado({ insertadas: 2 }));
    const { usuario } = renderizar(<AsistenteImportacion />);
    await usuario.upload(screen.getByLabelText("Archivo CSV"), csv());
    await usuario.click(screen.getByRole("button", { name: "Validar" }));
    await usuario.click(await screen.findByRole("button", { name: "Importar" }));
    const dialogo = await screen.findByRole("alertdialog");
    await usuario.dblClick(within(dialogo).getByRole("button", { name: "Sí, importar" }));
    expect(await screen.findByText(/Importación completada/)).toBeInTheDocument();
    expect(llamadas.filter((l) => l.dry_run === "false")).toHaveLength(1);
  });

  test("cambiar_archivo_reinicia", async () => {
    conImportador(resultado({ validas: 1, errores: [{ fila: 2, mensaje: "Opción vacía." }] }));
    const { usuario } = renderizar(<AsistenteImportacion />);
    await usuario.upload(screen.getByLabelText("Archivo CSV"), csv());
    await usuario.click(screen.getByRole("button", { name: "Validar" }));
    expect(await screen.findByText("Opción vacía.")).toBeInTheDocument();
    await usuario.upload(screen.getByLabelText("Archivo CSV"), csv("otro.csv"));
    expect(screen.queryByText("Opción vacía.")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Importar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Validar" })).toBeEnabled();
  });

  test("muestra_aviso_gratuitas", async () => {
    conImportador(
      resultado(),
      resultado({ insertadas: 2, actualizadas: 1, total_gratuitas_en_bd: 480, aviso_gratuitas: "Hay 480 preguntas gratuitas; la cuota es 500." }),
    );
    const { usuario } = renderizar(<AsistenteImportacion />);
    await usuario.upload(screen.getByLabelText("Archivo CSV"), csv());
    await usuario.click(screen.getByRole("button", { name: "Validar" }));
    await usuario.click(await screen.findByRole("button", { name: "Importar" }));
    await usuario.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Sí, importar" }));
    const resumen = await screen.findByRole("status");
    expect(resumen).toHaveTextContent("Insertadas: 2");
    expect(resumen).toHaveTextContent("Actualizadas: 1");
    expect(resumen).toHaveTextContent("Gratuitas en total: 480");
    expect(screen.getByText("Hay 480 preguntas gratuitas; la cuota es 500.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("button", { name: "Importar" })).toBeDisabled());
  });
});
