"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { api, desenvolver } from "@/lib/api/cliente";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoEntero } from "@/lib/formato";
import { FormularioPregunta } from "./FormularioPregunta";

function Metrica({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-2xl bg-card p-4 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{titulo}</p>
      <p className="text-2xl font-bold text-primary-dark">{valor}</p>
    </div>
  );
}

export function DetallePregunta({ id }: { id: string }) {
  const detalle = useQuery({
    queryKey: ["admin", "pregunta", id],
    queryFn: async () =>
      desenvolver(await api.GET("/v1/admin/preguntas/{pregunta_id}", { params: { path: { pregunta_id: id } } })),
  });

  return (
    <div className="space-y-4">
      <Link href="/admin/preguntas" className="text-sm text-primary hover:underline">
        ← Volver a preguntas
      </Link>
      <h1 className="text-2xl font-bold text-primary-dark">Editar pregunta</h1>
      {detalle.isLoading && <Skeleton className="h-96 w-full" />}
      {detalle.error && <p className="text-error">{mensajeDeError(detalle.error)}</p>}
      {detalle.data && (
        <>
          <p className="text-sm text-muted-foreground">
            {detalle.data.id} · {detalle.data.tipo === "flashcard" ? "Flashcard" : "Opción múltiple"}
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Metrica titulo="Estudiantes que respondieron" valor={formatoEntero(detalle.data.usuarios_respondieron)} />
            <Metrica
              titulo="Porcentaje de acierto"
              valor={detalle.data.porcentaje_acierto == null ? "—" : `${Math.round(detalle.data.porcentaje_acierto)} %`}
            />
            <Metrica
              titulo="Me gusta · Favoritas · Comentarios"
              valor={`${detalle.data.likes_count} · ${detalle.data.favoritas_count} · ${detalle.data.comentarios_count}`}
            />
          </div>
          <FormularioPregunta key={detalle.data.id} pregunta={detalle.data} />
        </>
      )}
    </div>
  );
}
