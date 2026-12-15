import { z } from "zod";
import type { components } from "@/lib/api/esquema";

/** Réplica de `validar_campos_pregunta` (backend/app/services/validacion_preguntas.py). */
export const MIN_OPCIONES = 2;
export const MAX_OPCIONES = 5;

export type TipoPregunta = "opcion_multiple" | "flashcard";

export type ValoresPregunta = {
  id: string;
  materia_id: string;
  tipo: TipoPregunta;
  es_gratuita: boolean;
  es_diagnostico: boolean;
  activa: boolean;
  enunciado: string;
  opciones: string[];
  indice_correcto: number | null;
  reverso: string;
  explicacion: string;
  orden: string;
};

export function valoresIniciales(): ValoresPregunta {
  return {
    id: "",
    materia_id: "",
    tipo: "opcion_multiple",
    es_gratuita: true,
    es_diagnostico: false,
    activa: true,
    enunciado: "",
    opciones: ["", "", "", ""],
    indice_correcto: null,
    reverso: "",
    explicacion: "",
    orden: "",
  };
}

export function valoresDesde(p: components["schemas"]["PreguntaAdminOut"]): ValoresPregunta {
  return {
    id: p.id,
    materia_id: p.materia_id,
    tipo: p.tipo,
    es_gratuita: p.es_gratuita,
    es_diagnostico: p.es_diagnostico,
    activa: p.activa,
    enunciado: p.enunciado,
    opciones: p.opciones ?? ["", "", "", ""],
    indice_correcto: p.indice_correcto ?? null,
    reverso: p.reverso ?? "",
    explicacion: p.explicacion,
    orden: p.orden == null ? "" : String(p.orden),
  };
}

const vacio = (s: string) => !s.trim();

export const esquemaPregunta = z
  .object({
    id: z.string().refine((v) => v === "" || /^[A-Za-z0-9_-]{3,80}$/.test(v), {
      message: "Solo letras, números, guion y guion bajo (3 a 80 caracteres).",
    }),
    materia_id: z.string().min(1, "Elige una materia."),
    tipo: z.enum(["opcion_multiple", "flashcard"]),
    es_gratuita: z.boolean(),
    es_diagnostico: z.boolean(),
    activa: z.boolean(),
    enunciado: z.string().refine((v) => !vacio(v), { message: "El enunciado no puede estar vacío." }),
    opciones: z.array(z.string()),
    indice_correcto: z.number().int().nullable(),
    reverso: z.string(),
    explicacion: z.string().refine((v) => !vacio(v), { message: "La explicación no puede estar vacía." }),
    orden: z.string().refine((v) => v === "" || /^\d+$/.test(v), { message: "El orden debe ser un número entero." }),
  })
  .superRefine((v, ctx) => {
    if (v.tipo === "opcion_multiple") {
      if (v.opciones.length < MIN_OPCIONES || v.opciones.length > MAX_OPCIONES) {
        ctx.addIssue({
          code: "custom",
          path: ["opciones"],
          message: `Una pregunta de opción múltiple necesita entre ${MIN_OPCIONES} y ${MAX_OPCIONES} opciones.`,
        });
      } else if (v.opciones.some(vacio)) {
        ctx.addIssue({ code: "custom", path: ["opciones"], message: "Ninguna opción puede estar vacía." });
      }
      if (v.indice_correcto === null || v.indice_correcto < 0 || v.indice_correcto >= v.opciones.length) {
        ctx.addIssue({
          code: "custom",
          path: ["indice_correcto"],
          message: "La respuesta correcta debe ser una de las opciones existentes.",
        });
      }
      return;
    }
    if (vacio(v.reverso)) {
      ctx.addIssue({ code: "custom", path: ["reverso"], message: "La flashcard necesita un reverso (la respuesta)." });
    }
    if (v.es_diagnostico) {
      ctx.addIssue({ code: "custom", path: ["es_diagnostico"], message: "Una flashcard no puede ser pregunta de diagnóstico." });
    }
  });

/** Primer mensaje por campo (`path[0]`). */
export function erroresDe(r: { success: boolean; error?: z.ZodError }): Record<string, string> {
  const errores: Record<string, string> = {};
  if (r.success || !r.error) return errores;
  for (const issue of r.error.issues) {
    const campo = String(issue.path[0] ?? "general");
    errores[campo] ??= issue.message;
  }
  return errores;
}

/** Cuerpo para POST (incluye id/tipo). PUT usa `aCuerpoEdicion`. */
export function aCuerpo(v: ValoresPregunta): components["schemas"]["PreguntaCrearRequest"] {
  const mc = v.tipo === "opcion_multiple";
  return {
    id: v.id.trim() || null,
    materia_id: v.materia_id,
    tipo: v.tipo,
    es_gratuita: v.es_gratuita,
    es_diagnostico: mc ? v.es_diagnostico : false,
    activa: v.activa,
    enunciado: v.enunciado.trim(),
    opciones: mc ? v.opciones.map((o) => o.trim()) : null,
    indice_correcto: mc ? v.indice_correcto : null,
    reverso: mc ? null : v.reverso.trim(),
    explicacion: v.explicacion.trim(),
    orden: v.orden === "" ? null : Number(v.orden),
  };
}

export function aCuerpoEdicion(v: ValoresPregunta): components["schemas"]["PreguntaEditarRequest"] {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, tipo, ...resto } = aCuerpo(v);
  return resto;
}
