"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { mensajeDeError } from "@/lib/api/errores";
import { useActualizarPerfil, consultaMaterias } from "./useActualizarPerfil";

export const METAS_DIARIAS = [10, 15, 25] as const;

export function FormularioOnboarding() {
  const router = useRouter();
  const materias = useQuery(consultaMaterias());
  const actualizar = useActualizarPerfil();
  const [elegidas, setElegidas] = useState<string[] | null>(null);
  const [meta, setMeta] = useState<number>(15);
  const [fecha, setFecha] = useState("");

  // Todas marcadas por defecto en cuanto llegan las materias.
  useEffect(() => {
    if (materias.data) setElegidas((previo) => previo ?? materias.data.materias.map((m) => m.id));
  }, [materias.data]);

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
    actualizar.mutate(
      { materias_objetivo: orden, meta_diaria: meta, fecha_examen: fecha || null, onboarding_completado: true },
      { onSuccess: () => router.push("/inicio") },
    );
  }

  return (
    <form onSubmit={enviar} className="mx-auto max-w-xl space-y-8">
      <div className="space-y-2">
        <span className="inline-block rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
          UMSS — Derecho
        </span>
        <h1 className="text-2xl font-extrabold">Armemos tu plan de estudio</h1>
        <p className="text-muted-foreground">Elige qué materias quieres practicar y cuánto al día. Puedes cambiarlo luego.</p>
      </div>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-semibold">Materias</legend>
        {materias.isLoading && <Skeleton className="h-32 w-full" />}
        {materias.error && <p role="alert">{mensajeDeError(materias.error)}</p>}
        {materias.data?.materias.map((m) => (
          <div key={m.id} className="flex min-h-11 items-center gap-3">
            <Checkbox
              id={`materia-${m.id}`}
              checked={elegidas?.includes(m.id) ?? false}
              onCheckedChange={(v) => alternar(m.id, v === true)}
            />
            <Label htmlFor={`materia-${m.id}`}>{m.nombre}</Label>
          </div>
        ))}
        {elegidas?.length === 0 && <p className="text-sm text-naranja">Elige al menos una materia.</p>}
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-semibold">Meta diaria</legend>
        <div className="flex flex-wrap gap-3">
          {METAS_DIARIAS.map((n) => (
            <label
              key={n}
              className="flex min-h-11 cursor-pointer items-center gap-2 rounded-boton border px-4 has-[:checked]:border-primary has-[:checked]:bg-primary/10"
            >
              <input type="radio" name="meta" value={n} checked={meta === n} onChange={() => setMeta(n)} />
              {n} preguntas
            </label>
          ))}
        </div>
      </fieldset>

      <div className="space-y-2">
        <Label htmlFor="fecha-examen">Fecha de tu examen (opcional)</Label>
        <Input id="fecha-examen" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="max-w-56" />
      </div>

      {actualizar.error && (
        <p role="alert" className="text-destructive">
          {mensajeDeError(actualizar.error)}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={!elegidas?.length || actualizar.isPending}>
        {actualizar.isPending ? "Guardando…" : "Comenzar mi preparación"}
      </Button>
    </form>
  );
}
