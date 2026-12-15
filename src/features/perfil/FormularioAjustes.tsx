"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { mensajeDeError } from "@/lib/api/errores";
import { useActualizarPerfil } from "./useActualizarPerfil";
import { cerrarSesion, type Perfil } from "./usePerfil";

export const META_MIN = 5;
export const META_MAX = 100;

export function FormularioAjustes({ perfil }: { perfil: Perfil }) {
  const actualizar = useActualizarPerfil();
  const [meta, setMeta] = useState(String(perfil.meta_diaria));
  const [fecha, setFecha] = useState(perfil.fecha_examen ?? "");
  const [saliendo, setSaliendo] = useState(false);

  const n = Number(meta);
  const metaValida = Number.isInteger(n) && n >= META_MIN && n <= META_MAX;

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (!metaValida) return;
    actualizar.mutate(
      { meta_diaria: n, fecha_examen: fecha || null },
      { onSuccess: () => toast.success("Ajustes guardados") },
    );
  }

  return (
    <div className="mx-auto max-w-xl space-y-10">
      <h1 className="text-2xl font-extrabold">Ajustes</h1>
      <form onSubmit={guardar} className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="meta">Meta diaria (preguntas)</Label>
          <Input
            id="meta"
            type="number"
            inputMode="numeric"
            min={META_MIN}
            max={META_MAX}
            value={meta}
            onChange={(e) => setMeta(e.target.value)}
            aria-invalid={!metaValida}
            aria-describedby="meta-ayuda"
            className="max-w-32"
          />
          <p id="meta-ayuda" className={metaValida ? "text-sm text-muted-foreground" : "text-sm text-destructive"}>
            Entre {META_MIN} y {META_MAX}.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="fecha">Fecha de tu examen</Label>
          <div className="flex items-center gap-2">
            <Input id="fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="max-w-56" />
            {fecha && (
              <Button type="button" variant="ghost" onClick={() => setFecha("")}>
                Quitar fecha
              </Button>
            )}
          </div>
        </div>
        {actualizar.error && (
          <p role="alert" className="text-destructive">
            {mensajeDeError(actualizar.error)}
          </p>
        )}
        <Button type="submit" disabled={!metaValida || actualizar.isPending}>
          {actualizar.isPending ? "Guardando…" : "Guardar cambios"}
        </Button>
      </form>

      <section className="space-y-3 border-t pt-6">
        <p className="text-sm text-muted-foreground">Sesión iniciada como {perfil.email}</p>
        <Button
          variant="outline"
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
