"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Tarjeta } from "@/components/base/Tarjeta";
import { SelectorTema } from "@/components/tema/SelectorTema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mensajeDeError } from "@/lib/api/errores";
import { cn } from "@/lib/utils";
import { useActualizarPerfil } from "./useActualizarPerfil";
import { cerrarSesion, type Perfil } from "./usePerfil";

export const META_MIN = 5;
export const META_MAX = 100;

const BOTON_PASO =
  "inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-reposo transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-40";

/** S12 — Ajustes: meta diaria, fecha del examen, tema y cierre de sesión. */
export function FormularioAjustes({ perfil }: { perfil: Perfil }) {
  const actualizar = useActualizarPerfil();
  const [meta, setMeta] = useState(String(perfil.meta_diaria));
  const [fecha, setFecha] = useState(perfil.fecha_examen ?? "");
  const [saliendo, setSaliendo] = useState(false);

  const n = Number(meta);
  const metaValida = Number.isInteger(n) && n >= META_MIN && n <= META_MAX;

  function pasar(delta: number) {
    const base = meta.trim() !== "" && Number.isFinite(n) ? Math.round(n) : perfil.meta_diaria;
    setMeta(String(Math.min(META_MAX, Math.max(META_MIN, base + delta))));
  }

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!metaValida) return;
    actualizar.mutate(
      { meta_diaria: n, fecha_examen: fecha || null },
      { onSuccess: () => toast.success("Ajustes guardados") },
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-gutter-lg">
      <h1 className="text-headline-lg-mobile tracking-tight lg:text-headline-lg">Ajustes</h1>
      <form onSubmit={guardar} className="flex flex-col gap-gutter-lg">
        <Tarjeta className="flex flex-col gap-gutter-sm p-gutter-md lg:p-gutter-lg">
          <h2 className="text-headline-md-mobile lg:text-headline-md">Meta diaria (preguntas)</h2>
          <div className="flex items-center justify-between gap-gutter-md">
            <button
              type="button"
              aria-label="Disminuir meta diaria"
              className={BOTON_PASO}
              disabled={metaValida && n <= META_MIN}
              onClick={() => pasar(-1)}
            >
              <Minus aria-hidden className="size-5" />
            </button>
            <Input
              type="number"
              inputMode="numeric"
              min={META_MIN}
              max={META_MAX}
              value={meta}
              onChange={(e) => setMeta(e.target.value)}
              aria-label="Meta diaria de preguntas"
              aria-invalid={!metaValida}
              aria-describedby="meta-ayuda"
              className="h-auto min-h-12 w-28 text-center text-headline-md-mobile tabular-nums lg:text-headline-lg"
            />
            <button
              type="button"
              aria-label="Aumentar meta diaria"
              className={BOTON_PASO}
              disabled={metaValida && n >= META_MAX}
              onClick={() => pasar(1)}
            >
              <Plus aria-hidden className="size-5" />
            </button>
          </div>
          <p id="meta-ayuda" className={cn("text-center text-label-sm", metaValida ? "text-muted-foreground" : "text-error")}>
            Entre {META_MIN} y {META_MAX}.
          </p>
        </Tarjeta>

        <Tarjeta className="flex flex-col gap-gutter-sm p-gutter-md lg:p-gutter-lg">
          <Label htmlFor="fecha" className="text-headline-md-mobile lg:text-headline-md">
            Fecha de tu examen
          </Label>
          <div className="flex items-center gap-gutter-sm">
            <Input id="fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="h-auto min-h-12 flex-1" />
            {fecha && (
              <Button type="button" variant="ghost" className="min-h-12 rounded-full text-label-sm text-muted-foreground" onClick={() => setFecha("")}>
                Quitar fecha
              </Button>
            )}
          </div>
        </Tarjeta>

        {actualizar.error && (
          <p role="alert" className="text-label-sm text-error">
            {mensajeDeError(actualizar.error)}
          </p>
        )}
        <Button type="submit" variant="principal" size="cta" disabled={!metaValida || actualizar.isPending}>
          {actualizar.isPending ? "Guardando…" : "Guardar cambios"}
        </Button>
      </form>

      <Tarjeta className="p-gutter-md lg:p-gutter-lg">
        <SelectorTema />
      </Tarjeta>

      <section className="flex flex-col gap-gutter-sm border-t border-border pt-gutter-md">
        <p className="text-label-sm text-muted-foreground">Sesión iniciada como {perfil.email}</p>
        <Button
          variant="secundario"
          className="min-h-12 w-full border-error text-label-lg text-error hover:bg-error-superficie hover:text-error"
          disabled={saliendo}
          onClick={() => {
            setSaliendo(true);
            void cerrarSesion();
          }}
        >
          Cerrar sesión
        </Button>
      </section>
    </div>
  );
}
