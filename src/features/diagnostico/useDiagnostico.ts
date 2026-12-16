"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { almacen } from "@/lib/almacen";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { mensajeDeError } from "@/lib/api/errores";
import type { Respuesta, RespuestaSesion } from "./ReproductorEvaluacion";

export type PayloadDiagnostico = components["schemas"]["EvaluarDiagnosticoRequest"];
export type ResultadoDiagnostico = components["schemas"]["EvaluarDiagnosticoResponse"];

export const CLAVE_INTENTO = "diagnostico";
export const CLAVE_RESULTADO = "resultadoDiagnostico";

export function useDiagnostico() {
  const router = useRouter();
  const preguntas = useQuery({
    queryKey: ["diagnostico"],
    queryFn: async () => desenvolver(await api.GET("/v1/diagnostico")),
    staleTime: Infinity,
  });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const enCurso = useRef(false);

  async function enviarPayload(payload: PayloadDiagnostico) {
    if (enCurso.current) return;
    enCurso.current = true;
    setEnviando(true);
    setError(null);
    try {
      const r = desenvolver(await api.POST("/v1/diagnostico/evaluar", { body: payload }));
      almacen.guardarDiagnosticoPendiente(r.intento_id);
      almacen.borrarIntentoPendiente(CLAVE_INTENTO);
      almacen.guardarSesion(CLAVE_RESULTADO, r);
      router.push("/diagnostico/resultado");
    } catch (e) {
      setError(e instanceof TypeError ? "Sin conexión. No cierres esta pantalla, tus respuestas están a salvo." : mensajeDeError(e));
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  }

  /** Genera el `intento_id` y guarda el payload ANTES de enviar: un reintento reusa el mismo. */
  function enviar(respuestas: RespuestaSesion[], duracionSeg: number) {
    // El diagnóstico no tiene reloj: nunca hay respuestas en null (solo las produce el fin de tiempo).
    const elegidas = respuestas.flatMap((r): Respuesta[] =>
      r.opcion_elegida == null ? [] : [{ pregunta_id: r.pregunta_id, opcion_elegida: r.opcion_elegida }],
    );
    const payload: PayloadDiagnostico = { intento_id: crypto.randomUUID(), duracion_seg: duracionSeg, respuestas: elegidas };
    almacen.guardarIntentoPendiente(CLAVE_INTENTO, payload);
    void enviarPayload(payload);
  }

  function reintentar() {
    const payload = almacen.intentoPendiente<PayloadDiagnostico>(CLAVE_INTENTO);
    if (payload) void enviarPayload(payload);
  }

  function descartarPendiente() {
    almacen.borrarIntentoPendiente(CLAVE_INTENTO);
    setError(null);
  }

  return { preguntas, enviar, reintentar, descartarPendiente, enviando, error };
}
