import { describe, expect, test } from "vitest";
import { aCuerpo, erroresDe, esquemaPregunta, valoresIniciales, type ValoresPregunta } from "@/features/admin/preguntas/esquemaPregunta";

function mc(cambios: Partial<ValoresPregunta> = {}): ValoresPregunta {
  return {
    ...valoresIniciales(),
    materia_id: "umss-der-cpe",
    enunciado: "¿Pregunta?",
    opciones: ["a", "b", "c", "d"],
    indice_correcto: 1,
    explicacion: "Porque sí",
    ...cambios,
  };
}

function flash(cambios: Partial<ValoresPregunta> = {}): ValoresPregunta {
  return mc({ tipo: "flashcard", reverso: "Respuesta", es_diagnostico: false, ...cambios });
}

describe("esquemaPregunta", () => {
  test("opción múltiple válida", () => {
    expect(esquemaPregunta.safeParse(mc()).success).toBe(true);
  });

  test.each([
    [{ opciones: ["a"], indice_correcto: 0 }, "opciones", "entre 2 y 5 opciones"],
    [{ opciones: ["a", "b", "c", "d", "e", "f"] }, "opciones", "entre 2 y 5 opciones"],
    [{ opciones: ["a", " ", "c"] }, "opciones", "Ninguna opción puede estar vacía."],
    [{ indice_correcto: null }, "indice_correcto", "La respuesta correcta debe ser una de las opciones existentes."],
    [{ enunciado: "   " }, "enunciado", "El enunciado no puede estar vacío."],
    [{ explicacion: "" }, "explicacion", "La explicación no puede estar vacía."],
    [{ materia_id: "" }, "materia_id", "Elige una materia."],
    [{ id: "con espacios" }, "id", "Solo letras, números, guion y guion bajo"],
    [{ id: "ab" }, "id", "Solo letras, números, guion y guion bajo"],
  ])("opción múltiple inválida %o → error en %s", (cambios, campo, mensaje) => {
    const errores = erroresDe(esquemaPregunta.safeParse(mc(cambios as Partial<ValoresPregunta>)));
    expect(errores[campo]).toContain(mensaje);
  });

  test("quitar una opción deja el índice fuera de rango → error en indice_correcto", () => {
    const errores = erroresDe(esquemaPregunta.safeParse(mc({ opciones: ["a", "b", "c"], indice_correcto: 3 })));
    expect(errores.indice_correcto).toBe("La respuesta correcta debe ser una de las opciones existentes.");
  });

  test("flashcard válida y sus reglas", () => {
    expect(esquemaPregunta.safeParse(flash()).success).toBe(true);
    expect(erroresDe(esquemaPregunta.safeParse(flash({ reverso: " " }))).reverso).toBe(
      "La flashcard necesita un reverso (la respuesta).",
    );
    expect(erroresDe(esquemaPregunta.safeParse(flash({ es_diagnostico: true }))).es_diagnostico).toBe(
      "Una flashcard no puede ser pregunta de diagnóstico.",
    );
  });

  test("aCuerpo limpia los campos que no corresponden al tipo", () => {
    expect(aCuerpo(mc({ reverso: "x", id: "" }))).toMatchObject({ reverso: null, opciones: ["a", "b", "c", "d"], indice_correcto: 1, id: null });
    expect(aCuerpo(flash())).toMatchObject({ opciones: null, indice_correcto: null, reverso: "Respuesta" });
  });
});
