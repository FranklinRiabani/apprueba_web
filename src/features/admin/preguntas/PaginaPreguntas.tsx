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
import { Label } from "@/components/ui/label";
import { SelectNativo } from "@/components/ui/select-nativo";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { mensajeDeError } from "@/lib/api/errores";
import { Buscador } from "../comun/Buscador";
import { Paginador } from "../comun/Paginador";
import { useFiltrosUrl } from "../comun/useFiltrosUrl";
import { useMateriasAdmin } from "./useMaterias";

type Pregunta = components["schemas"]["PreguntaAdminOut"];
const LIMITE = 20;

/** "si"/"no" de la URL → booleano de la API; vacío ⇒ sin filtro. */
function aBooleano(v: string): boolean | undefined {
  if (v === "si") return true;
  if (v === "no") return false;
  return undefined;
}

function recortar(texto: string, n = 90) {
  return texto.length > n ? `${texto.slice(0, n)}…` : texto;
}

function FiltroSiNo({ id, etiqueta, valor, onCambio }: { id: string; etiqueta: string; valor: string; onCambio: (v: string) => void }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{etiqueta}</Label>
      <SelectNativo id={id} value={valor} onChange={(e) => onCambio(e.target.value)}>
        <option value="">Todas</option>
        <option value="si">Sí</option>
        <option value="no">No</option>
      </SelectNativo>
    </div>
  );
}

export function PaginaPreguntas() {
  const qc = useQueryClient();
  const materias = useMateriasAdmin();
  const [f, setF] = useFiltrosUrl({
    materia_id: "",
    tipo: "",
    es_gratuita: "",
    es_diagnostico: "",
    activa: "",
    q: "",
    offset: 0,
  });
  const [desactivando, setDesactivando] = useState<Pregunta | null>(null);

  const lista = useQuery({
    queryKey: ["admin", "preguntas", f],
    queryFn: async () =>
      desenvolver(
        await api.GET("/v1/admin/preguntas", {
          params: {
            query: {
              materia_id: f.materia_id || undefined,
              tipo: (f.tipo || undefined) as "opcion_multiple" | "flashcard" | undefined,
              es_gratuita: aBooleano(f.es_gratuita),
              es_diagnostico: aBooleano(f.es_diagnostico),
              activa: aBooleano(f.activa),
              q: f.q || undefined,
              limit: LIMITE,
              offset: f.offset,
            },
          },
        }),
      ),
  });

  const cambiarActiva = useMutation({
    mutationFn: async ({ id, activa }: { id: string; activa: boolean }) =>
      desenvolver(
        await api.PATCH("/v1/admin/preguntas/{pregunta_id}/activa", {
          params: { path: { pregunta_id: id } },
          body: { activa },
        }),
      ),
    onSuccess: (_, { activa }) => {
      toast.success(activa ? "Pregunta activada." : "Pregunta desactivada.");
      void qc.invalidateQueries({ queryKey: ["admin", "preguntas"] });
    },
    onError: (e) => toast.error(mensajeDeError(e)),
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold text-primary-dark">Preguntas</h1>
        <Button asChild>
          <Link href="/admin/preguntas/nueva">Nueva pregunta</Link>
        </Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="space-y-1">
          <Label htmlFor="filtro-materia">Materia</Label>
          <SelectNativo id="filtro-materia" value={f.materia_id} onChange={(e) => setF({ materia_id: e.target.value })}>
            <option value="">Todas</option>
            {materias.data?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nombre}
              </option>
            ))}
          </SelectNativo>
        </div>
        <div className="space-y-1">
          <Label htmlFor="filtro-tipo">Tipo</Label>
          <SelectNativo id="filtro-tipo" value={f.tipo} onChange={(e) => setF({ tipo: e.target.value })}>
            <option value="">Todos</option>
            <option value="opcion_multiple">Opción múltiple</option>
            <option value="flashcard">Flashcard</option>
          </SelectNativo>
        </div>
        <FiltroSiNo id="filtro-gratuita" etiqueta="Gratuita" valor={f.es_gratuita} onCambio={(v) => setF({ es_gratuita: v })} />
        <FiltroSiNo id="filtro-diagnostico" etiqueta="Diagnóstico" valor={f.es_diagnostico} onCambio={(v) => setF({ es_diagnostico: v })} />
        <FiltroSiNo id="filtro-activa" etiqueta="Activa" valor={f.activa} onCambio={(v) => setF({ activa: v })} />
      </div>
      <Buscador valor={f.q} onBuscar={(q) => setF({ q })} placeholder="Buscar en el enunciado o id" />
      {lista.isLoading && <Skeleton className="h-40 w-full" />}
      {lista.error && <p className="text-error">{mensajeDeError(lista.error)}</p>}
      {lista.data && (
        <>
          {lista.data.items.length === 0 ? (
            <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground shadow-sm">No hay preguntas con estos filtros.</p>
          ) : (
            <div className="rounded-2xl bg-card shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Enunciado</TableHead>
                    <TableHead>Materia</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Etiquetas</TableHead>
                    <TableHead>Activa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lista.data.items.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="max-w-md whitespace-normal">
                        <Link href={`/admin/preguntas/${p.id}`} className="font-medium text-primary hover:underline">
                          {recortar(p.enunciado)}
                        </Link>
                        <p className="text-xs text-muted-foreground">{p.id}</p>
                      </TableCell>
                      <TableCell>{p.materia_nombre}</TableCell>
                      <TableCell>{p.tipo === "flashcard" ? "Flashcard" : "Opción múltiple"}</TableCell>
                      <TableCell className="space-x-1">
                        {p.es_gratuita && <Badge variant="secondary">Gratuita</Badge>}
                        {p.es_diagnostico && <Badge variant="outline">Diagnóstico</Badge>}
                      </TableCell>
                      <TableCell>
                        <Switch
                          aria-label={`Activa ${p.id}`}
                          checked={p.activa}
                          disabled={cambiarActiva.isPending}
                          onCheckedChange={(activa) =>
                            activa ? cambiarActiva.mutate({ id: p.id, activa: true }) : setDesactivando(p)
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <Paginador total={lista.data.total} limit={LIMITE} offset={f.offset} onCambio={(offset) => setF({ offset })} />
        </>
      )}
      <AlertDialog open={!!desactivando} onOpenChange={(a) => !a && setDesactivando(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Desactivar esta pregunta?</AlertDialogTitle>
            <AlertDialogDescription>
              Dejará de aparecer a los estudiantes. Su historial se conserva y puedes reactivarla cuando quieras.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={() => desactivando && cambiarActiva.mutate({ id: desactivando.id, activa: false })}>
              Sí, desactivar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
