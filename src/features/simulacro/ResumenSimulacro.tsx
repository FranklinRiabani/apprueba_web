"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatoDuracion } from "@/components/Cronometro";
import { VistaRevision } from "@/components/VistaRevision";
import { Button } from "@/components/ui/button";
import { colorVeredicto } from "@/features/diagnostico/PaginaResultado";
import { almacen } from "@/lib/almacen";
import { formatoPorcentaje } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { CLAVE_RESULTADO_SIMULACRO, type ResultadoSimulacro } from "./useSimulacro";

const BARRA = { verde: "bg-exito", azul: "bg-primary", naranja: "bg-naranja" } as const;

export function ResumenSimulacro() {
  const router = useRouter();
  const [r, setR] = useState<ResultadoSimulacro | null | undefined>(undefined);
  useEffect(() => {
    const guardado = almacen.leerSesion<ResultadoSimulacro>(CLAVE_RESULTADO_SIMULACRO);
    setR((previo) => previo ?? guardado);
    if (!guardado) router.replace("/simulacro");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!r) return null;
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section aria-label="Puntaje" className="space-y-2 rounded-tarjeta bg-card p-6 text-center shadow-md">
        <p className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Resultado del simulacro</p>
        <p className="text-5xl font-extrabold tabular-nums text-primary-dark">
          {r.aciertos} / {r.total}
        </p>
        <p className="text-lg font-semibold">{formatoPorcentaje(r.porcentaje)}</p>
        {r.duracion_seg != null && (
          <p className="text-sm text-muted-foreground">
            Duración: <span className="tabular-nums">{formatoDuracion(r.duracion_seg)}</span>
          </p>
        )}
      </section>

      {r.por_materia.length > 0 && (
        <section className="space-y-3 rounded-2xl bg-card p-5 shadow-sm">
          <h2 className="font-bold text-primary-dark">Por materia</h2>
          <ul className="space-y-3">
            {r.por_materia.map((m) => (
              <li key={m.materia_id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{m.materia_nombre}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {m.aciertos} / {m.total}
                  </span>
                </div>
                <div
                  className="h-2.5 overflow-hidden rounded-full bg-secondary"
                  role="progressbar"
                  aria-label={m.materia_nombre}
                  aria-valuenow={Math.round(m.porcentaje)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div className={cn("h-full rounded-full", BARRA[colorVeredicto(m.porcentaje)])} style={{ width: `${m.porcentaje}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {r.detalle.length > 0 && <VistaRevision detalle={r.detalle} />}

      <div className="flex justify-center gap-3">
        <Button asChild variant="outline">
          <Link href="/simulacro">Otro simulacro</Link>
        </Button>
        <Button asChild>
          <Link href="/inicio">Terminar</Link>
        </Button>
      </div>
    </div>
  );
}
