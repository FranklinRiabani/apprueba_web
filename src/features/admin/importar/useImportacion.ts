"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef } from "react";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";

export type Importacion = components["schemas"]["ImportacionOut"];
export type TipoImportacion = "opcion_multiple" | "flashcard";

/** Mismo límite que el backend (`MAX_CSV_BYTES`). */
export const MAX_BYTES_CSV = 5 * 1024 * 1024;

export async function enviarImportacion(archivo: File, tipo: TipoImportacion, dryRun: boolean): Promise<Importacion> {
  const form = new FormData();
  form.append("archivo", archivo, archivo.name);
  form.append("tipo", tipo);
  form.append("dry_run", dryRun ? "true" : "false");
  // El endpoint lee el multipart a mano (no declara requestBody en el OpenAPI).
  return desenvolver(await api.POST("/v1/admin/preguntas/importar", { body: form as never }));
}

type Variables = { archivo: File; tipo: TipoImportacion; dryRun: boolean };

/**
 * Validar (`dryRun`) o importar. Un candado síncrono descarta un segundo envío
 * mientras el primero sigue en curso (doble clic), antes de que `isPending` cambie.
 */
export function useImportacion() {
  const qc = useQueryClient();
  const enCurso = useRef(false);
  const mutacion = useMutation({
    mutationFn: ({ archivo, tipo, dryRun }: Variables) => enviarImportacion(archivo, tipo, dryRun),
    onSettled: () => {
      enCurso.current = false;
    },
    onSuccess: (_, { dryRun }) => {
      if (!dryRun) {
        void qc.invalidateQueries({ queryKey: ["admin", "preguntas"] });
        void qc.invalidateQueries({ queryKey: ["admin", "resumen"] });
      }
    },
  });
  function enviar(v: Variables, opciones: { onSuccess: (r: Importacion) => void; onError: (e: unknown) => void }) {
    if (enCurso.current) return;
    enCurso.current = true;
    mutacion.mutate(v, opciones);
  }
  return { enviar, enviando: mutacion.isPending, variables: mutacion.variables };
}
