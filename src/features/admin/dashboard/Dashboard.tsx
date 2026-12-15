"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { mensajeDeError } from "@/lib/api/errores";
import { GraficoSeries } from "./GraficoSeries";
import { TablaBanco } from "./TablaBanco";
import { TarjetasKpi } from "./TarjetasKpi";
import { useResumen, useSeries } from "./useResumen";

const RANGOS = [7, 30, 90] as const;

export function Dashboard() {
  const [dias, setDias] = useState<number>(30);
  const resumen = useResumen();
  const series = useSeries(dias);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-primary-dark">Dashboard</h1>
      {resumen.error && <p className="text-error">{mensajeDeError(resumen.error)}</p>}
      {resumen.data ? <TarjetasKpi resumen={resumen.data} /> : <Skeleton className="h-28 w-full" />}
      <div className="flex items-center gap-2" role="group" aria-label="Rango de días">
        {RANGOS.map((r) => (
          <Button key={r} size="sm" variant={r === dias ? "default" : "outline"} aria-pressed={r === dias} onClick={() => setDias(r)}>
            {r} días
          </Button>
        ))}
      </div>
      {series.data ? <GraficoSeries datos={series.data} /> : <Skeleton className="h-64 w-full" />}
      {resumen.data && <TablaBanco banco={resumen.data.banco} />}
    </div>
  );
}
