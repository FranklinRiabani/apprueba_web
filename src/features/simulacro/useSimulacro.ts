"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { RespuestaSesion } from "@/features/diagnostico/ReproductorEvaluacion";
import { almacen } from "@/lib/almacen";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { esLimiteFreemium, mensajeDeError } from "@/lib/api/errores";

export type SesionPractica = components["schemas"]["PracticaResponse"];
/**
 * Sesión guardada para `/simulacro/sesion`: `fin_en`/`inicio_en` (epoch ms) y las respuestas elegidas
 * sobreviven a recargar la página, así el reloj no se reinicia.
 */
export type SesionSimulacroGuardada = SesionPractica & {
  fin_en?: number;
  inicio_en?: number;
  elegidas?: Record<string, number>;
};
export type PayloadSimulacro = components["schemas"]["FinalizarSesionRequest"];
export type ResultadoSimulacro = components["schemas"]["FinalizarSesionResponse"] & { duracion_seg: number | null };

export const CANTIDADES_SIMULACRO = [10, 15, 25] as const;

/** Minutos del simulacro: 1,2 min por pregunta (10 → 12, 15 → 18, 25 → 30). */
export function minutosSimulacro(cantidad: number): number {
  return Math.round(cantidad * 1.2);
}
export const CLAVE_SESION_SIMULACRO = "sesionSimulacro";
export const CLAVE_INTENTO_SIMULACRO = "simulacro";
export const CLAVE_RESULTADO_SIMULACRO = "resultadoSimulacro";

/** Inicia el simulacro: `POST /v1/sesiones/practica` y guarda las preguntas para `/simulacro/sesion`. */
export function useIniciarSimulacro() {
  const router = useRouter();
  const [iniciando, setIniciando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limite, setLimite] = useState(false);
  const enCurso = useRef(false);

  async function iniciar(cantidad: number, materiaIds: string[]) {
    if (enCurso.current) return;
    enCurso.current = true;
    setIniciando(true);
    setError(null);
    try {
      const sesion = desenvolver(
        await api.POST("/v1/sesiones/practica", { body: { modo: "simulacro", cantidad, materia_ids: materiaIds } }),
      );
      if (sesion.preguntas.length === 0) {
        setError("No hay preguntas disponibles para esta selección. Prueba con otras materias.");
        return;
      }
      almacen.borrarIntentoPendiente(CLAVE_INTENTO_SIMULACRO);
      const inicio = Date.now();
      const guardada: SesionSimulacroGuardada = {
        ...sesion,
        inicio_en: inicio,
        fin_en: inicio + minutosSimulacro(cantidad) * 60_000,
      };
      almacen.guardarSesion(CLAVE_SESION_SIMULACRO, guardada);
      router.push("/simulacro/sesion");
    } catch (e) {
      if (esLimiteFreemium(e)) setLimite(true);
      else setError(mensajeDeError(e));
    } finally {
      enCurso.current = false;
      setIniciando(false);
    }
  }

  return { iniciar, iniciando, error, limite, cerrarLimite: () => setLimite(false) };
}

/** Envía el simulacro con el mismo patrón idempotente del diagnóstico (intento_id guardado antes del POST). */
export function useEnviarSimulacro() {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limite, setLimite] = useState(false);
  const enCurso = useRef(false);

  async function enviarPayload(payload: PayloadSimulacro) {
    if (enCurso.current) return;
    enCurso.current = true;
    setEnviando(true);
    setError(null);
    try {
      const r = desenvolver(await api.POST("/v1/sesiones/finalizar", { body: payload }));
      almacen.guardarSesion(CLAVE_RESULTADO_SIMULACRO, { ...r, duracion_seg: payload.duracion_seg ?? null });
      almacen.borrarIntentoPendiente(CLAVE_INTENTO_SIMULACRO);
      almacen.borrarSesion(CLAVE_SESION_SIMULACRO);
      router.push("/simulacro/resumen");
    } catch (e) {
      if (esLimiteFreemium(e)) setLimite(true);
      setError(e instanceof TypeError ? "Sin conexión. No cierres esta pantalla, tus respuestas están a salvo." : mensajeDeError(e));
    } finally {
      enCurso.current = false;
      setEnviando(false);
    }
  }

  function enviar(respuestas: RespuestaSesion[], duracionSeg: number) {
    const payload: PayloadSimulacro = {
      intento_id: crypto.randomUUID(),
      tipo: "simulacro",
      duracion_seg: duracionSeg,
      respuestas,
    };
    almacen.guardarIntentoPendiente(CLAVE_INTENTO_SIMULACRO, payload);
    void enviarPayload(payload);
  }

  function reintentar() {
    const payload = almacen.intentoPendiente<PayloadSimulacro>(CLAVE_INTENTO_SIMULACRO);
    if (payload) void enviarPayload(payload);
  }

  function descartarPendiente() {
    almacen.borrarIntentoPendiente(CLAVE_INTENTO_SIMULACRO);
    setError(null);
  }

  return { enviar, reintentar, descartarPendiente, enviando, error, limite, cerrarLimite: () => setLimite(false) };
}
