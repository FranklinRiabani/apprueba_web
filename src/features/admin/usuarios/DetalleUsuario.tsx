"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api, desenvolver } from "@/lib/api/cliente";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoEntero, formatoFecha, formatoFechaHora, formatoPorcentaje } from "@/lib/formato";
import { DialogoActivarManual } from "../suscripciones/DialogoActivarManual";
import { TablaSuscripciones } from "../suscripciones/TablaSuscripciones";
import { PlanUsuario } from "./PaginaUsuarios";

function Kpi({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-2xl bg-card p-4 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
      <p className="text-xl font-bold text-primary-dark">{valor}</p>
    </div>
  );
}

export function DetalleUsuario({ id }: { id: string }) {
  const [activando, setActivando] = useState(false);
  const detalle = useQuery({
    queryKey: ["admin", "usuario", id],
    queryFn: async () => desenvolver(await api.GET("/v1/admin/usuarios/{usuario_id}", { params: { path: { usuario_id: id } } })),
  });
  const u = detalle.data;

  return (
    <div className="space-y-5">
      <Link href="/admin/usuarios" className="text-sm text-primary hover:underline">
        ← Volver a usuarios
      </Link>
      {detalle.isLoading && <Skeleton className="h-64 w-full" />}
      {detalle.error && <p className="text-error">{mensajeDeError(detalle.error)}</p>}
      {u && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h1 className="text-2xl font-bold text-primary-dark">{u.nombre ?? u.email}</h1>
              <p className="text-sm text-muted-foreground">{u.email}</p>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <PlanUsuario estado={u.plan_estado} fin={u.plan_fin} />
                <span>Registro: {formatoFecha(u.creado_en)}</span>
                <span>· Última actividad: {formatoFechaHora(u.ultima_actividad)}</span>
                {!u.onboarding_completado && <span>· Onboarding pendiente</span>}
              </div>
            </div>
            <Button onClick={() => setActivando(true)}>Activar suscripción</Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Kpi titulo="Preguntas respondidas" valor={formatoEntero(u.estadisticas.total_resueltas)} />
            <Kpi titulo="Acierto global" valor={formatoPorcentaje(u.estadisticas.porcentaje_acierto_global)} />
            <Kpi titulo="Racha" valor={`${u.estadisticas.racha_dias} ${u.estadisticas.racha_dias === 1 ? "día" : "días"}`} />
            <Kpi
              titulo="Cuota gratis usada"
              valor={`${formatoEntero(u.estadisticas.cuota_gratis_usadas)} / ${formatoEntero(u.estadisticas.cuota_gratis_total)}`}
            />
            <Kpi titulo="Hoy" valor={`${u.estadisticas.respondidas_hoy} / ${u.estadisticas.meta_diaria}`} />
            <Kpi titulo="Errores por repasar" valor={formatoEntero(u.estadisticas.errores_pendientes_count)} />
            <Kpi titulo="Flashcards pendientes" valor={formatoEntero(u.estadisticas.flashcards_pendientes_count)} />
            <Kpi
              titulo="Días para el examen"
              valor={u.estadisticas.dias_para_examen == null ? "—" : formatoEntero(u.estadisticas.dias_para_examen)}
            />
          </div>

          <section role="region" aria-label="Historial de suscripciones" className="space-y-2">
            <h2 className="text-lg font-bold text-primary-dark">Historial de suscripciones</h2>
            {u.suscripciones.length === 0 ? (
              <p className="rounded-2xl bg-card p-6 text-center text-muted-foreground shadow-sm">Todavía no tiene suscripciones.</p>
            ) : (
              <div className="rounded-2xl bg-card shadow-sm">
                <TablaSuscripciones items={u.suscripciones} soloLectura />
              </div>
            )}
          </section>
          <DialogoActivarManual abierto={activando} onCerrar={() => setActivando(false)} emailInicial={u.email} />
        </>
      )}
    </div>
  );
}
