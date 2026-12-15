"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoBs } from "@/lib/formato";
import { Buscador } from "../comun/Buscador";
import { Paginador } from "../comun/Paginador";
import { useFiltrosUrl } from "../comun/useFiltrosUrl";
import { DialogoActivarManual } from "./DialogoActivarManual";
import { DialogoNota } from "./DialogoNota";
import { TablaSuscripciones, type Suscripcion } from "./TablaSuscripciones";
import { LIMITE, useAccionSuscripcion, useSuscripciones } from "./useSuscripciones";

const PESTANAS = [
  { valor: "pendiente", texto: "Pendientes" },
  { valor: "activa", texto: "Activas" },
  { valor: "vencida", texto: "Vencidas" },
  { valor: "rechazado", texto: "Rechazadas" },
  { valor: "todas", texto: "Todas" },
];

export function PaginaSuscripciones() {
  const [filtros, setFiltros] = useFiltrosUrl({ filtro: "pendiente", q: "", offset: 0 });
  const lista = useSuscripciones(filtros);
  const accion = useAccionSuscripcion();
  const [aprobando, setAprobando] = useState<Suscripcion | null>(null);
  const [conNota, setConNota] = useState<{ s: Suscripcion; tipo: "rechazar" | "cancelar" } | null>(null);
  const [manual, setManual] = useState(false);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-primary-dark">Suscripciones</h1>
        <Button onClick={() => setManual(true)}>Activar manualmente</Button>
      </div>
      <Tabs value={filtros.filtro} onValueChange={(v) => setFiltros({ filtro: v })}>
        <TabsList className="flex-wrap">
          {PESTANAS.map((p) => (
            <TabsTrigger key={p.valor} value={p.valor}>
              {p.texto}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Buscador valor={filtros.q} onBuscar={(q) => setFiltros({ q })} placeholder="Buscar por correo o referencia" />
      <div className="rounded-2xl bg-card p-2 shadow-sm">
        {lista.error && <p className="p-4 text-error">{mensajeDeError(lista.error)}</p>}
        {lista.isLoading && <Skeleton className="h-40 w-full" />}
        {lista.data && (
          <>
            <TablaSuscripciones
              items={lista.data.items}
              onAprobar={setAprobando}
              onRechazar={(s) => setConNota({ s, tipo: "rechazar" })}
              onCancelar={(s) => setConNota({ s, tipo: "cancelar" })}
            />
            <Paginador total={lista.data.total} limit={LIMITE} offset={filtros.offset} onCambio={(offset) => setFiltros({ offset })} />
          </>
        )}
      </div>

      <AlertDialog open={!!aprobando} onOpenChange={(a) => !a && setAprobando(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Aprobar este pago?</AlertDialogTitle>
            <AlertDialogDescription>
              {aprobando &&
                `Se activará el plan ${aprobando.plan_nombre} (${formatoBs(aprobando.monto_bs)}) para ${aprobando.usuario_email}. Verifica antes que el pago llegó.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction
              disabled={accion.isPending}
              onClick={() => aprobando && accion.mutate({ id: aprobando.id, accion: { tipo: "aprobar" } })}
            >
              Sí, aprobar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DialogoNota
        abierto={!!conNota}
        titulo={conNota?.tipo === "cancelar" ? "Cancelar suscripción" : "Rechazar solicitud"}
        descripcion={
          conNota
            ? `${conNota.s.usuario_email} — ${conNota.s.plan_nombre}. La nota queda registrada en la bitácora.`
            : ""
        }
        textoBoton={conNota?.tipo === "cancelar" ? "Cancelar suscripción" : "Rechazar solicitud"}
        onCerrar={() => setConNota(null)}
        onConfirmar={(nota) => accion.mutateAsync({ id: conNota!.s.id, accion: { tipo: conNota!.tipo, nota } })}
      />
      <DialogoActivarManual abierto={manual} onCerrar={() => setManual(false)} />
    </div>
  );
}
