import type { Page } from "@playwright/test";

/** Fixtures de la API FastAPI para el smoke E2E (sin red ni BD reales). */
export const materias = [
  { id: "umss-der-cpe", programa_id: "umss-derecho", nombre: "Constitución", slug: "cpe", orden: 1, total_multiple: 10, total_flashcards: 5 },
  { id: "umss-der-civil", programa_id: "umss-derecho", nombre: "Civil", slug: "civil", orden: 2, total_multiple: 8, total_flashcards: 4 },
];

export const preguntasDiagnostico = Array.from({ length: 10 }, (_, i) => ({
  id: `d${i + 1}`,
  materia_id: i % 2 ? "umss-der-civil" : "umss-der-cpe",
  materia_nombre: i % 2 ? "Civil" : "Constitución",
  enunciado: `Pregunta de diagnóstico ${i + 1}`,
  opciones: ["Opción uno", "Opción dos", "Opción tres", "Opción cuatro"],
}));

export function resultadoDiagnostico(intentoId: string) {
  return {
    intento_id: intentoId,
    aciertos: 6,
    total: 10,
    porcentaje: 60,
    veredicto: {
      nivel: "intermedio",
      titulo: "Nivel intermedio",
      mensaje: "Vas por buen camino: con práctica diaria llegas listo.",
      porcentaje: 60,
      materias_reforzar: ["Civil"],
    },
    por_materia: [
      { materia_id: "umss-der-cpe", materia_nombre: "Constitución", aciertos: 4, total: 5, porcentaje: 80 },
      { materia_id: "umss-der-civil", materia_nombre: "Civil", aciertos: 2, total: 5, porcentaje: 40 },
    ],
    detalle: preguntasDiagnostico.map((p, i) => ({
      pregunta_id: p.id,
      materia_id: p.materia_id,
      materia_nombre: p.materia_nombre,
      enunciado: p.enunciado,
      opciones: p.opciones,
      opcion_elegida: 0,
      indice_correcto: i < 6 ? 0 : 1,
      es_correcta: i < 6,
      explicacion: `Explicación ${i + 1}`,
    })),
  };
}

/** Intercepta toda llamada `/v1/**` y responde con fixtures; cualquier otra ruta de la API falla con 404. */
export async function simularApi(page: Page) {
  await page.route("**/v1/**", async (route) => {
    const req = route.request();
    const ruta = new URL(req.url()).pathname;
    if (req.method() === "GET" && ruta === "/v1/materias") {
      return route.fulfill({ json: { programa_id: "umss-derecho", materias } });
    }
    if (req.method() === "GET" && ruta === "/v1/diagnostico") {
      return route.fulfill({ json: { total: preguntasDiagnostico.length, preguntas: preguntasDiagnostico } });
    }
    if (req.method() === "POST" && ruta === "/v1/diagnostico/evaluar") {
      const cuerpo = req.postDataJSON() as { intento_id: string };
      return route.fulfill({ json: resultadoDiagnostico(cuerpo.intento_id) });
    }
    return route.fulfill({ status: 404, json: { detail: "Sin fixture" } });
  });
}
