"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useId } from "react";
import { toast } from "sonner";
import { Tarjeta } from "@/components/base/Tarjeta";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEstadisticas } from "@/features/estudiante/useEstadisticas";
import { usePerfil } from "@/features/perfil/usePerfil";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoEntero, formatoPorcentaje } from "@/lib/formato";
import { cn } from "@/lib/utils";

type ItemLista = components["schemas"]["PreguntaResumenListaOut"];

function Kpi({ titulo, valor, className }: { titulo: string; valor: string; className?: string }) {
  return (
    <Tarjeta className="flex flex-col gap-1 p-3 lg:p-gutter-lg">
      <span className="text-label-xs text-muted-foreground lg:text-label-sm">{titulo}</span>
      <span className={cn("text-headline-md-mobile tabular-nums lg:text-headline-lg", className)}>{valor}</span>
    </Tarjeta>
  );
}

function Barra({
  etiqueta,
  valor,
  maximo,
  fina = false,
}: {
  etiqueta: string;
  valor: number;
  maximo: number;
  fina?: boolean;
}) {
  const pct = maximo > 0 ? Math.min(100, (valor / maximo) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuenow={Math.min(valor, maximo)}
      className={cn("overflow-hidden rounded-full", fina ? "h-1.5 bg-muted" : "h-2.5 bg-secondary")}
    >
      <div className={cn("h-full rounded-full", fina ? "bg-primary/30" : "bg-primary")} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Tarjeta con título que expone una región accesible con ese nombre. */
function Seccion({ titulo, className, children }: { titulo: string; className?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <Tarjeta role="region" aria-labelledby={id} className={cn("flex flex-col gap-gutter-sm p-gutter-md lg:gap-gutter-md lg:p-gutter-lg", className)}>
      <h2 id={id} className="text-headline-md-mobile lg:text-headline-md">
        {titulo}
      </h2>
      {children}
    </Tarjeta>
  );
}

function ListaPreguntas({
  titulo,
  items,
  cargando,
  vacio,
  accion,
}: {
  titulo: string;
  items: ItemLista[] | undefined;
  cargando: boolean;
  vacio: string;
  accion?: (p: ItemLista) => React.ReactNode;
}) {
  return (
    <>
      {cargando && <Skeleton className="h-16 w-full" />}
      {items && items.length === 0 && <p className="text-body-md-mobile text-muted-foreground">{vacio}</p>}
      {items && items.length > 0 && (
        <ul aria-label={titulo} className="divide-y divide-border">
          {items.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 py-2">
              <div className="min-w-0">
                <p className="line-clamp-2 text-label-sm text-foreground">{p.enunciado}</p>
                <p className="text-label-xs text-muted-foreground">{p.materia_nombre}</p>
              </div>
              {accion?.(p)}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** S10 — Estadísticas: KPIs, cobertura del banco, rendimiento por materia, favoritas y ocultas. */
export function PaginaEstadisticas() {
  const cliente = useQueryClient();
  const est = useEstadisticas();
  const perfil = usePerfil();
  const favoritas = useQuery({
    queryKey: ["preguntas", "favoritas"],
    queryFn: async () => desenvolver(await api.GET("/v1/preguntas/favoritas")),
  });
  const ocultas = useQuery({
    queryKey: ["preguntas", "ocultas"],
    queryFn: async () => desenvolver(await api.GET("/v1/preguntas/ocultas")),
  });

  const restaurar = useMutation({
    mutationFn: async (id: string) =>
      desenvolver(await api.PUT("/v1/preguntas/{pregunta_id}/ocultar", { params: { path: { pregunta_id: id } }, body: { oculta: false } })),
    onSuccess: (_r, id) => {
      cliente.setQueryData<components["schemas"]["PreguntasListaResponse"]>(["preguntas", "ocultas"], (previo) =>
        previo ? { total: Math.max(0, previo.total - 1), preguntas: previo.preguntas.filter((p) => p.id !== id) } : previo,
      );
      toast.success("La pregunta vuelve a tu feed.");
    },
    onError: (e) => toast.error(mensajeDeError(e)),
  });

  if (est.isLoading) return <Skeleton className="h-80 w-full" />;
  if (est.error || !est.data) {
    return (
      <div className="space-y-3 text-center">
        <p role="alert">{mensajeDeError(est.error)}</p>
        <Button onClick={() => est.refetch()}>Intentar de nuevo</Button>
      </div>
    );
  }
  const e = est.data;
  const esPro = perfil.data?.suscripcion.plan_estado === "activo";
  const etiquetaCobertura = esPro ? "Preguntas del banco resueltas" : "Preguntas gratuitas usadas";

  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col gap-gutter-lg">
      <h1 className="text-headline-lg-mobile tracking-tight lg:text-headline-lg">Tus estadísticas</h1>

      <section aria-label="Indicadores principales" className="grid grid-cols-3 gap-gutter-xs lg:gap-gutter-md">
        <Kpi titulo="Resueltas" valor={formatoEntero(e.total_resueltas)} />
        <Kpi titulo="% Acierto" valor={formatoPorcentaje(e.porcentaje_acierto_global)} className="text-exito" />
        <Kpi titulo="Racha" valor={`🔥 ${e.racha_dias} días`} className="text-primario-texto" />
      </section>

      <div className="grid items-start gap-gutter-lg lg:grid-cols-2">
        <div className="flex flex-col gap-gutter-lg">
          <Seccion titulo="Cobertura del banco">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-label-sm text-muted-foreground lg:text-body-md">{etiquetaCobertura}</span>
              <span className="text-title-md-mobile tabular-nums lg:text-headline-md">
                {esPro ? `${e.total_resueltas} / ${e.total_banco}` : `${e.cuota_gratis_usadas} / ${e.cuota_gratis_total}`}
              </span>
            </div>
            <Barra
              etiqueta={etiquetaCobertura}
              valor={esPro ? e.total_resueltas : e.cuota_gratis_usadas}
              maximo={esPro ? e.total_banco : e.cuota_gratis_total}
            />
            {!esPro && (
              <div className="flex flex-col gap-gutter-xs pt-1 lg:flex-row lg:items-center lg:justify-between">
                <span className="text-label-sm text-muted-foreground tabular-nums">
                  Pro: {e.total_resueltas} / {e.total_banco}
                </span>
                <Button asChild variant="naranja" className="w-full lg:w-auto">
                  <Link href="/suscripcion">Hazte Pro</Link>
                </Button>
              </div>
            )}
          </Seccion>

          <Seccion titulo="Rendimiento por materia">
            {e.por_materia.length === 0 && (
              <p className="text-body-md-mobile text-muted-foreground">Responde algunas preguntas para ver tu avance.</p>
            )}
            <ul className="flex flex-col gap-gutter-md">
              {e.por_materia.map((m) => (
                <li key={m.materia_id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-title-md-mobile lg:text-title-md">{m.materia_nombre}</span>
                    <span className="shrink-0 text-label-sm text-muted-foreground tabular-nums">
                      {formatoPorcentaje(m.porcentaje_acierto)}
                    </span>
                  </div>
                  <Barra etiqueta={`Acierto en ${m.materia_nombre}`} valor={Math.round(m.porcentaje_acierto)} maximo={100} />
                  <Barra etiqueta={`Cobertura de ${m.materia_nombre}`} valor={m.vistas} maximo={m.total_preguntas} fina />
                  <p className="flex flex-wrap gap-x-2 text-label-xs text-muted-foreground tabular-nums">
                    <span>
                      {m.vistas} / {m.total_preguntas} vistas
                    </span>
                    {m.falladas_pendientes > 0 && <span className="text-naranja">{m.falladas_pendientes} por repasar</span>}
                  </p>
                </li>
              ))}
            </ul>
            {e.errores_pendientes_count > 0 && (
              <Button asChild variant="secundario">
                <Link href="/para-ti?filtro=errores">Repasar {e.errores_pendientes_count} errores</Link>
              </Button>
            )}
          </Seccion>
        </div>

        <div className="flex flex-col gap-gutter-lg">
          <Seccion titulo="Favoritas">
            <ListaPreguntas
              titulo="Favoritas"
              items={favoritas.data?.preguntas}
              cargando={favoritas.isLoading}
              vacio="Aún no guardaste favoritas."
            />
            {favoritas.data && favoritas.data.preguntas.length > 0 && (
              <Button asChild variant="secundario">
                <Link href="/para-ti?filtro=favoritas">Practicar favoritas</Link>
              </Button>
            )}
          </Seccion>

          <Seccion titulo="Preguntas ocultas">
            <ListaPreguntas
              titulo="Preguntas ocultas"
              items={ocultas.data?.preguntas}
              cargando={ocultas.isLoading}
              vacio="No ocultaste ninguna pregunta."
              accion={(p) => (
                <Button
                  variant="ghost"
                  className="min-h-10 shrink-0 rounded-full px-3 text-label-sm text-primario-texto"
                  disabled={restaurar.isPending && restaurar.variables === p.id}
                  onClick={() => restaurar.mutate(p.id)}
                >
                  Restaurar
                </Button>
              )}
            />
          </Seccion>
        </div>
      </div>
    </div>
  );
}
