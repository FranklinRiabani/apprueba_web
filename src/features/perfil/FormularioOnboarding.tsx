"use client";

import { useQuery } from "@tanstack/react-query";
import { Building2, Gavel, GraduationCap, Landmark, Scale, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BotonTema } from "@/components/tema/BotonTema";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { mensajeDeError } from "@/lib/api/errores";
import { useActualizarPerfil, consultaMaterias } from "./useActualizarPerfil";

export const METAS_DIARIAS = [10, 15, 25] as const;

const ICONOS_MATERIA: LucideIcon[] = [Scale, Gavel, Landmark, GraduationCap, Building2];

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
    <form
      onSubmit={enviar}
      className="mx-auto w-full max-w-[560px] px-page-margin pt-gutter-lg pb-36 lg:my-section lg:rounded-hoja lg:border lg:border-border lg:bg-card lg:p-gutter-xl lg:shadow-elevada"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="inline-flex items-center gap-2 rounded-full bg-cromo px-gutter-md py-2 text-label-sm text-white">
          <GraduationCap className="size-4" aria-hidden />
          UMSS — Derecho
        </span>
        <BotonTema className="border border-border bg-card shadow-reposo hover:bg-muted" />
      </div>

      <div className="mt-gutter-lg space-y-2">
        <h1 className="text-headline-lg-mobile lg:text-headline-lg">Armemos tu plan de estudio</h1>
        <p className="text-body-md-mobile text-muted-foreground lg:text-body-md">
          Elige qué materias quieres practicar y cuánto al día. Puedes cambiarlo luego.
        </p>
      </div>

      <fieldset className="mt-gutter-xl space-y-gutter-sm">
        <legend className="mb-gutter-sm text-headline-md-mobile">Materias</legend>
        {materias.isLoading && <Skeleton className="h-40 w-full rounded-tarjeta" />}
        {materias.error && (
          <p role="alert" className="text-label-sm text-error">
            {mensajeDeError(materias.error)}
          </p>
        )}
        {materias.data?.materias.map((m, i) => {
          const marcada = elegidas?.includes(m.id) ?? false;
          const Icono = ICONOS_MATERIA[i % ICONOS_MATERIA.length];
          return (
            <label
              key={m.id}
              data-seleccionada={marcada}
              className="flex min-h-14 cursor-pointer items-center gap-gutter-md rounded-tarjeta border-2 border-border bg-card px-gutter-md py-gutter-sm transition-colors hover:bg-muted data-[seleccionada=true]:border-primary has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-chip bg-primary text-white">
                <Icono className="size-5" aria-hidden />
              </span>
              <span className="flex-1 text-title-md-mobile">{m.nombre}</span>
              <input
                type="checkbox"
                checked={marcada}
                onChange={(e) => alternar(m.id, e.target.checked)}
                className="size-5 shrink-0 accent-primary focus-visible:outline-none"
              />
            </label>
          );
        })}
        {elegidas?.length === 0 && (
          <p role="alert" className="text-label-sm text-error">
            Elige al menos una materia.
          </p>
        )}
      </fieldset>

      <fieldset className="mt-gutter-xl">
        <legend className="mb-gutter-sm text-headline-md-mobile">Meta diaria</legend>
        <div className="grid grid-cols-3 gap-gutter-sm">
          {METAS_DIARIAS.map((n) => (
            <label
              key={n}
              className="flex min-h-[84px] cursor-pointer flex-col items-center justify-center gap-1 rounded-tarjeta border-2 border-border bg-card p-gutter-sm text-center transition-colors hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-hero has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <input
                type="radio"
                name="meta"
                value={n}
                checked={meta === n}
                onChange={() => setMeta(n)}
                className="sr-only"
              />
              <span className="text-headline-lg-mobile tabular-nums">{n}</span>{" "}
              <span className="text-label-xs text-muted-foreground">preguntas al día</span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-gutter-xl space-y-gutter-sm">
        <label htmlFor="fecha-examen" className="block text-headline-md-mobile">
          Fecha de tu examen (opcional)
        </label>
        <input
          id="fecha-examen"
          type="date"
          value={fecha}
          onChange={(e) => setFecha(e.target.value)}
          className="min-h-12 w-full rounded-tarjeta border border-border bg-card px-gutter-md text-body-md-mobile text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:max-w-64"
        />
      </div>

      {actualizar.error && (
        <p role="alert" className="mt-gutter-md text-label-sm text-error">
          {mensajeDeError(actualizar.error)}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 border-t border-border bg-background px-page-margin py-gutter-md lg:static lg:mt-gutter-xl lg:border-0 lg:bg-transparent lg:p-0">
        <Button
          type="submit"
          variant="principal"
          size="cta"
          className="mx-auto min-h-[52px] w-full max-w-[560px] rounded-full"
          disabled={!elegidas?.length || actualizar.isPending}
        >
          {actualizar.isPending ? "Guardando…" : "Comenzar mi preparación"}
        </Button>
      </div>
    </form>
  );
}
