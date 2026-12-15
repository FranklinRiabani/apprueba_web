"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoFechaHora } from "@/lib/formato";
import { Buscador } from "../comun/Buscador";
import { Paginador } from "../comun/Paginador";
import { useFiltrosUrl } from "../comun/useFiltrosUrl";

type Comentario = components["schemas"]["ComentarioAdminOut"];
const LIMITE = 20;

function recortar(texto: string, n = 90) {
  return texto.length > n ? `${texto.slice(0, n)}…` : texto;
}

export function PaginaComentarios() {
  const qc = useQueryClient();
  const [f, setF] = useFiltrosUrl({ filtro: "reportados", q: "", offset: 0 });
  const [ocultando, setOcultando] = useState<Comentario | null>(null);
  const lista = useQuery({
    queryKey: ["admin", "comentarios", f],
    queryFn: async () =>
      desenvolver(
        await api.GET("/v1/admin/comentarios", {
          params: {
            query: {
              filtro: f.filtro as "reportados" | "ocultos" | "todos",
              q: f.q || undefined,
              limit: LIMITE,
              offset: f.offset,
            },
          },
        }),
      ),
  });
  const refrescar = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "comentarios"] });
    void qc.invalidateQueries({ queryKey: ["admin", "resumen"] });
  };
  const ocultar = useMutation({
    mutationFn: async (id: string) => {
      const r = await api.DELETE("/v1/admin/comentarios/{comentario_id}", { params: { path: { comentario_id: id } } });
      if (!r.response.ok) desenvolver(r);
    },
    onSuccess: () => {
      toast.success("Comentario oculto.");
      refrescar();
    },
    onError: (e) => toast.error(mensajeDeError(e)),
  });
  const restaurar = useMutation({
    mutationFn: async (id: string) =>
      desenvolver(await api.POST("/v1/admin/comentarios/{comentario_id}/restaurar", { params: { path: { comentario_id: id } } })),
    onSuccess: () => {
      toast.success("Comentario restaurado.");
      refrescar();
    },
    onError: (e) => toast.error(mensajeDeError(e)),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary-dark">Comentarios</h1>
      <Tabs value={f.filtro} onValueChange={(v) => setF({ filtro: v })}>
        <TabsList>
          <TabsTrigger value="reportados">Reportados</TabsTrigger>
          <TabsTrigger value="ocultos">Ocultos</TabsTrigger>
          <TabsTrigger value="todos">Todos</TabsTrigger>
        </TabsList>
      </Tabs>
      <Buscador valor={f.q} onBuscar={(q) => setF({ q })} placeholder="Buscar en el contenido o correo" />
      {lista.isLoading && <Skeleton className="h-40 w-full" />}
      {lista.error && <p className="text-error">{mensajeDeError(lista.error)}</p>}
      {lista.data && (
        <>
          {lista.data.items.length === 0 && (
            <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground shadow-sm">No hay comentarios en esta vista.</p>
          )}
          <ul className="space-y-3">
            {lista.data.items.map((c) => (
              <li key={c.id} className="space-y-2 rounded-2xl bg-card p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <p className="whitespace-pre-wrap break-words">{c.contenido}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.usuario_email} · {formatoFechaHora(c.creado_en)}
                    </p>
                  </div>
                  {c.oculto ? (
                    <Button size="sm" variant="outline" disabled={restaurar.isPending} onClick={() => restaurar.mutate(c.id)}>
                      Restaurar
                    </Button>
                  ) : (
                    <Button size="sm" variant="destructive" onClick={() => setOcultando(c)}>
                      Ocultar
                    </Button>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {c.reportes_count > 0 && (
                    <Badge className="bg-red-100 text-red-800">
                      {c.reportes_count} {c.reportes_count === 1 ? "reporte" : "reportes"}
                    </Badge>
                  )}
                  {c.oculto && <Badge variant="secondary">Oculto</Badge>}
                  {c.motivos.map((m) => (
                    <Badge key={m} variant="outline">
                      {m}
                    </Badge>
                  ))}
                </div>
                <Link href={`/admin/preguntas/${c.pregunta_id}`} className="block text-sm text-primary hover:underline">
                  {recortar(c.pregunta_enunciado)}
                </Link>
              </li>
            ))}
          </ul>
          <Paginador total={lista.data.total} limit={LIMITE} offset={f.offset} onCambio={(offset) => setF({ offset })} />
        </>
      )}
      <AlertDialog open={!!ocultando} onOpenChange={(a) => !a && setOcultando(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Ocultar este comentario?</AlertDialogTitle>
            <AlertDialogDescription>
              Dejará de verse en la app. Podrás restaurarlo desde la pestaña Ocultos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={() => ocultando && ocultar.mutate(ocultando.id)}>Sí, ocultar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
