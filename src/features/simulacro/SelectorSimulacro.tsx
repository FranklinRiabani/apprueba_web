"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { DialogoLimiteFreemium } from "@/components/DialogoLimiteFreemium";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { consultaMaterias } from "@/features/perfil/useActualizarPerfil";
import { usePerfil } from "@/features/perfil/usePerfil";
import { mensajeDeError } from "@/lib/api/errores";
import { CANTIDADES_SIMULACRO, useIniciarSimulacro } from "./useSimulacro";

export function SelectorSimulacro() {
  const materias = useQuery(consultaMaterias());
  const perfil = usePerfil();
  const { iniciar, iniciando, error, limite, cerrarLimite } = useIniciarSimulacro();
  const [elegidas, setElegidas] = useState<string[] | null>(null);
  const [cantidad, setCantidad] = useState<number>(10);

  // Por defecto: las materias objetivo del perfil, o todas si no eligió ninguna.
  useEffect(() => {
    if (!materias.data || !perfil.data) return;
    const ids = materias.data.materias.map((m) => m.id);
    const objetivo = perfil.data.materias_objetivo.filter((id) => ids.includes(id));
    setElegidas((previo) => previo ?? (objetivo.length ? objetivo : ids));
  }, [materias.data, perfil.data]);

  function alternar(id: string, marcada: boolean) {
    setElegidas((previo) => {
      const actual = previo ?? [];
      return marcada ? [...actual, id] : actual.filter((x) => x !== id);
    });
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!materias.data || !elegidas?.length) return;
    const orden = materias.data.materias.map((m) => m.id).filter((id) => elegidas.includes(id));
    void iniciar(cantidad, orden);
  }

  return (
    <form onSubmit={enviar} className="mx-auto max-w-xl space-y-8">
      <div className="space-y-2">
        <h1 className="text-2xl font-extrabold">Simulacro</h1>
        <p className="text-muted-foreground">
          Practica como en el examen: con cronómetro y sin ver las respuestas hasta el final.
        </p>
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-semibold">Materias</legend>
        {(materias.isLoading || perfil.isLoading) && <Skeleton className="h-32 w-full" />}
        {materias.error && <p role="alert">{mensajeDeError(materias.error)}</p>}
        {elegidas &&
          materias.data?.materias.map((m) => (
            <div key={m.id} className="flex min-h-11 items-center gap-3">
              <Checkbox
                id={`sim-${m.id}`}
                checked={elegidas.includes(m.id)}
                onCheckedChange={(v) => alternar(m.id, v === true)}
              />
              <Label htmlFor={`sim-${m.id}`}>{m.nombre}</Label>
            </div>
          ))}
        {elegidas?.length === 0 && <p className="text-sm text-naranja">Elige al menos una materia.</p>}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-semibold">Cantidad de preguntas</legend>
        <div className="flex flex-wrap gap-3">
          {CANTIDADES_SIMULACRO.map((n) => (
            <label
              key={n}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-boton border px-4 has-[:checked]:border-primary has-[:checked]:bg-primary/10"
            >
              <input type="radio" name="cantidad" value={n} checked={cantidad === n} onChange={() => setCantidad(n)} />
              {n} preguntas
            </label>
          ))}
        </div>
      </fieldset>

      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={!elegidas?.length || iniciando}>
        {iniciando ? "Preparando…" : "Iniciar simulacro"}
      </Button>

      <DialogoLimiteFreemium abierto={limite} onCerrar={cerrarLimite} />
    </form>
  );
}
