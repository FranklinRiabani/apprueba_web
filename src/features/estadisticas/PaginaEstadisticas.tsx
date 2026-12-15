"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEstadisticas } from "@/features/estudiante/useEstadisticas";
import { usePerfil } from "@/features/perfil/usePerfil";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoEntero, formatoPorcentaje } from "@/lib/formato";

type ItemLista = components["schemas"]["PreguntaResumenListaOut"];

function Kpi({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-xl border bg-card p-4">
      <p className="text-sm text-muted-foreground">{titulo}</p>
      <p className="text-2xl font-extrabold tabular-nums">{valor}</p>
    </div>
  );
}

function Barra({ etiqueta, valor, maximo }: { etiqueta: string; valor: number; maximo: number }) {
  const pct = maximo > 0 ? Math.min(100, (valor / maximo) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-label={etiqueta}
      aria-valuemin={0}
      aria-valuemax={maximo}
      aria-valuenow={Math.min(valor, maximo)}
      className="h-2.5 overflow-hidden rounded-full bg-secondary"
    >
      <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
    </div>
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
    <section className="space-y-3 rounded-2xl bg-card p-5 shadow-sm">
      <h2 className="font-bold">{titulo}</h2>
      {cargando && <Skeleton className="h-16 w-full" />}
      {items && items.length === 0 && <p className="text-sm text-muted-foreground">{vacio}</p>}
      {items && items.length > 0 && (
        <ul aria-label={titulo} className="divide-y">
          {items.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{p.enunciado}</p>
                <p className="text-xs text-muted-foreground">{p.materia_nombre}</p>
              </div>
              {accion?.(p)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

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

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold">Tus estadísticas</h1>

      <div className="grid grid-cols-3 gap-3">
        <Kpi titulo="Resueltas" valor={formatoEntero(e.total_resueltas)} />
        <Kpi titulo="% Acierto" valor={formatoPorcentaje(e.porcentaje_acierto_global)} />
        <Kpi titulo="Racha" valor={`🔥 ${e.racha_dias} días`} />
      </div>

      <section className="space-y-2 rounded-2xl bg-card p-5 shadow-sm">
        <div className="flex items-baseline justify-between">
          <h2 className="font-bold">{esPro ? "Cobertura del banco" : "Preguntas gratuitas usadas"}</h2>
          <span className="font-semibold tabular-nums">
            {esPro ? `${e.total_resueltas} / ${e.total_banco}` : `${e.cuota_gratis_usadas} / ${e.cuota_gratis_total}`}
          </span>
        </div>
        <Barra
          etiqueta={esPro ? "Cobertura del banco" : "Preguntas gratuitas usadas"}
          valor={esPro ? e.total_resueltas : e.cuota_gratis_usadas}
          maximo={esPro ? e.total_banco : e.cuota_gratis_total}
        />
        {!esPro && (
          <p className="text-sm text-muted-foreground">
            ¿Quieres más? <Link href="/suscripcion" className="font-semibold text-primary underline-offset-2 hover:underline">Hazte Pro</Link>
          </p>
        )}
      </section>

      <section className="space-y-3 rounded-2xl bg-card p-5 shadow-sm">
        <h2 className="font-bold">Rendimiento por materia</h2>
        {e.por_materia.length === 0 && <p className="text-sm text-muted-foreground">Responde algunas preguntas para ver tu avance.</p>}
        <ul className="space-y-4">
          {e.por_materia.map((m) => (
            <li key={m.materia_id} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{m.materia_nombre}</span>
                <span className="tabular-nums text-muted-foreground">
                  {formatoPorcentaje(m.porcentaje_acierto)} · {m.vistas} / {m.total_preguntas} vistas
                </span>
              </div>
              <Barra etiqueta={m.materia_nombre} valor={m.vistas} maximo={m.total_preguntas} />
              {m.falladas_pendientes > 0 && (
                <p className="text-xs text-naranja">{m.falladas_pendientes} por repasar</p>
              )}
            </li>
          ))}
        </ul>
        {e.errores_pendientes_count > 0 && (
          <Button asChild variant="outline">
            <Link href="/para-ti?filtro=errores">Repasar {e.errores_pendientes_count} errores</Link>
          </Button>
        )}
      </section>

      <ListaPreguntas
        titulo="Favoritas"
        items={favoritas.data?.preguntas}
        cargando={favoritas.isLoading}
        vacio="Aún no guardaste favoritas."
      />
      {favoritas.data && favoritas.data.preguntas.length > 0 && (
        <Button asChild variant="outline">
          <Link href="/para-ti?filtro=favoritas">Practicar favoritas</Link>
        </Button>
      )}

      <ListaPreguntas
        titulo="Preguntas ocultas"
        items={ocultas.data?.preguntas}
        cargando={ocultas.isLoading}
        vacio="No ocultaste ninguna pregunta."
        accion={(p) => (
          <Button
            size="sm"
            variant="outline"
            disabled={restaurar.isPending && restaurar.variables === p.id}
            onClick={() => restaurar.mutate(p.id)}
          >
            Restaurar
          </Button>
        )}
      />
    </div>
  );
}
