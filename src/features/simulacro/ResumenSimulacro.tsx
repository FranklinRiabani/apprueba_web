"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { formatoDuracion } from "@/components/Cronometro";
import { VistaRevision } from "@/components/VistaRevision";
import { Tarjeta } from "@/components/base/Tarjeta";
import { Button } from "@/components/ui/button";
import { colorVeredicto } from "@/features/diagnostico/PaginaResultado";
import { almacen } from "@/lib/almacen";
import { formatoPorcentaje } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { CLAVE_RESULTADO_SIMULACRO, type ResultadoSimulacro } from "./useSimulacro";

const CIFRA = { verde: "text-exito", azul: "text-primario-texto", naranja: "text-naranja" } as const;

/** S9 — Resumen final: puntaje, porcentaje y duración; barras por materia y revisión de respuestas. */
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
    <div className="mx-auto flex w-full max-w-[768px] flex-col gap-gutter-lg">
      <h1 className="text-headline-lg-mobile tracking-tight lg:text-headline-lg">Resultado del simulacro</h1>

      <section aria-label="Resumen de puntaje" className="grid grid-cols-3 gap-gutter-xs lg:gap-gutter-md">
        <Dato etiqueta="Puntaje" valor={`${r.aciertos} / ${r.total}`} />
        <Dato etiqueta="Porcentaje" valor={formatoPorcentaje(r.porcentaje)} className={CIFRA[colorVeredicto(r.porcentaje)]} />
        <Dato etiqueta="Duración" valor={r.duracion_seg != null ? formatoDuracion(r.duracion_seg) : "—"} />
      </section>

      {r.por_materia.length > 0 && (
        <Tarjeta aria-labelledby="por-materia" className="flex flex-col gap-gutter-md p-gutter-md lg:p-gutter-lg">
          <h2 id="por-materia" className="text-headline-md-mobile lg:text-headline-md">
            Por materia
          </h2>
          <ul className="flex flex-col gap-gutter-sm lg:gap-gutter-md">
            {r.por_materia.map((m) => (
              <li key={m.materia_id} className="flex flex-col gap-1 lg:gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-title-md-mobile lg:text-title-md">{m.materia_nombre}</span>
                  <span className="shrink-0 text-label-sm text-muted-foreground tabular-nums">
                    {m.aciertos} / {m.total} · {formatoPorcentaje(m.porcentaje)}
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
                  <div className="h-full rounded-full bg-primary" style={{ width: `${m.porcentaje}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Tarjeta>
      )}

      {r.detalle.length > 0 && (
        <section aria-labelledby="revisa" className="flex flex-col gap-gutter-sm lg:gap-gutter-md">
          <h2 id="revisa" className="text-headline-md-mobile lg:text-headline-md">
            Revisa tus respuestas
          </h2>
          <VistaRevision detalle={r.detalle} />
        </section>
      )}

      <div className="flex flex-col gap-gutter-sm sm:flex-row-reverse">
        <Button asChild variant="principal" className="sm:flex-1">
          <Link href="/simulacro">Otro simulacro</Link>
        </Button>
        <Button asChild variant="secundario" className="sm:flex-1">
          <Link href="/inicio">Terminar</Link>
        </Button>
      </div>
    </div>
  );
}

function Dato({ etiqueta, valor, className }: { etiqueta: string; valor: string; className?: string }) {
  return (
    <Tarjeta className="flex flex-col gap-1 p-3 lg:p-gutter-md">
      <span className="text-label-xs text-muted-foreground lg:text-label-sm">{etiqueta}</span>
      <span className={cn("text-headline-md-mobile tabular-nums lg:text-headline-lg", className)}>{valor}</span>
    </Tarjeta>
  );
}
