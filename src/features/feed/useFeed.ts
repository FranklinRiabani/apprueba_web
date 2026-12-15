"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { esLimiteFreemium } from "@/lib/api/errores";

export type TarjetaFeed = components["schemas"]["TarjetaFeedOut"];
export type FiltroFeed = components["schemas"]["FeedRequest"]["filtro"];
export const FILTROS_FEED: readonly FiltroFeed[] = ["para_ti", "multiple", "flashcard", "errores", "favoritas"];
export const TAMANO_LOTE = 10;
/** Se pide el siguiente lote al llegar a la tarjeta N-3. */
export const MARGEN_PRECARGA = 3;

export function useFeed({ filtro, materiaIds }: { filtro: FiltroFeed; materiaIds: string[] }) {
  const [tarjetas, setTarjetas] = useState<TarjetaFeed[]>([]);
  const [agotado, setAgotado] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [limiteAlcanzado, setLimiteAlcanzado] = useState(false);

  const vistos = useRef<Set<string>>(new Set());
  const enCurso = useRef(false);
  const agotadoRef = useRef(false);
  const generacion = useRef(0);
  const clave = `${filtro}|${materiaIds.join(",")}`;
  const parametros = useRef({ filtro, materiaIds });
  parametros.current = { filtro, materiaIds };

  const cargarMas = useCallback(async () => {
    if (enCurso.current || agotadoRef.current) return;
    enCurso.current = true;
    const gen = generacion.current;
    setCargando(true);
    setError(null);
    try {
      const { filtro: f, materiaIds: m } = parametros.current;
      const r = desenvolver(
        await api.POST("/v1/feed", {
          body: { filtro: f, materia_ids: m, excluir_ids: [...vistos.current], cantidad: TAMANO_LOTE },
        }),
      );
      if (gen !== generacion.current) return; // cambió el filtro mientras tanto
      const nuevas = r.tarjetas.filter((t) => !vistos.current.has(t.id));
      if (nuevas.length === 0) {
        agotadoRef.current = true;
        setAgotado(true);
      } else {
        nuevas.forEach((t) => vistos.current.add(t.id));
        setTarjetas((previas) => [...previas, ...nuevas]);
      }
    } catch (e) {
      if (gen !== generacion.current) return;
      if (esLimiteFreemium(e)) setLimiteAlcanzado(true);
      else setError(e);
    } finally {
      if (gen === generacion.current) {
        enCurso.current = false;
        setCargando(false);
      }
    }
  }, []);

  // Reinicia y carga el primer lote al cambiar filtro o materias.
  useEffect(() => {
    generacion.current += 1;
    vistos.current = new Set();
    enCurso.current = false;
    agotadoRef.current = false;
    setTarjetas([]);
    setAgotado(false);
    setError(null);
    void cargarMas();
  }, [clave, cargarMas]);

  /** Avisa qué tarjeta está a la vista; precarga si quedan pocas. */
  const alVer = useCallback(
    (indice: number) => {
      if (indice >= tarjetas.length - MARGEN_PRECARGA) void cargarMas();
    },
    [tarjetas.length, cargarMas],
  );

  const actualizar = useCallback((id: string, cambios: Partial<TarjetaFeed>) => {
    setTarjetas((ts) => ts.map((t) => (t.id === id ? { ...t, ...cambios } : t)));
  }, []);

  const quitar = useCallback((id: string) => {
    setTarjetas((ts) => ts.filter((t) => t.id !== id));
  }, []);

  return {
    tarjetas,
    cargarMas,
    alVer,
    agotado,
    cargando,
    error,
    limiteAlcanzado,
    cerrarLimite: () => setLimiteAlcanzado(false),
    mostrarLimite: () => setLimiteAlcanzado(true),
    actualizar,
    quitar,
  };
}
