import { BookOpen, Check, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { LETRAS } from "./BotonOpcion";

export type DetalleRevision = {
  pregunta_id: string;
  materia_nombre: string;
  enunciado: string;
  opciones: string[];
  opcion_elegida: number | null;
  indice_correcto: number;
  es_correcta: boolean;
  explicacion: string;
};

export type FiltroRevision = "todas" | "revisar" | "correctas";

function opcion(opciones: string[], i: number | null) {
  if (i === null || i < 0 || i >= opciones.length) return "Sin responder";
  return `${LETRAS[i] ?? i + 1}) ${opciones[i]}`;
}

function sinResponder(d: DetalleRevision) {
  return d.opcion_elegida === null || d.opcion_elegida < 0 || d.opcion_elegida >= d.opciones.length;
}

/** ¿La pregunta entra en el filtro? "Por revisar" = incorrectas y sin responder. */
export function pasaFiltro(d: DetalleRevision, filtro: FiltroRevision) {
  if (filtro === "correctas") return d.es_correcta;
  if (filtro === "revisar") return !d.es_correcta;
  return true;
}

/** Revisión pregunta por pregunta (S3 de Stitch): estado, elegida vs correcta y explicación. */
export function VistaRevision({ detalle, filtro = "todas" }: { detalle: DetalleRevision[]; filtro?: FiltroRevision }) {
  return (
    <ol aria-label="Revisión de respuestas" className="flex flex-col gap-gutter-sm lg:gap-gutter-md">
      {detalle.map((d, n) => {
        if (!pasaFiltro(d, filtro)) return null;
        const vacia = sinResponder(d);
        const estado = d.es_correcta ? "Correcta" : vacia ? "Sin responder" : "Incorrecta";
        return (
          <li
            key={d.pregunta_id}
            className="flex flex-col gap-gutter-sm rounded-tarjeta border border-border bg-card p-gutter-md shadow-reposo lg:gap-3 lg:p-gutter-lg"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-gutter-sm lg:gap-3">
                <span
                  aria-label={estado}
                  className={cn(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full lg:size-7",
                    d.es_correcta ? "bg-exito-superficie text-exito" : vacia ? "bg-muted text-muted-foreground" : "bg-error-superficie text-error",
                  )}
                >
                  {d.es_correcta ? <Check className="size-4" aria-hidden /> : vacia ? <Minus className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
                </span>
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-label-xs tracking-wider text-muted-foreground uppercase">{d.materia_nombre}</span>
                  <p className="max-w-[65ch] text-title-md-mobile text-foreground lg:text-title-md">
                    {n + 1}. {d.enunciado}
                  </p>
                </div>
              </div>
              <span
                aria-hidden
                className={cn(
                  "hidden shrink-0 rounded-full px-2.5 py-0.5 text-label-xs lg:inline-flex",
                  d.es_correcta ? "bg-exito-superficie text-exito" : vacia ? "bg-muted text-muted-foreground" : "bg-error-superficie text-error",
                )}
              >
                {estado}
              </span>
            </div>
            <div className="flex flex-col gap-1 pl-8 text-label-sm lg:flex-row lg:flex-wrap lg:gap-x-5 lg:pl-10">
              {vacia ? (
                <p className="text-muted-foreground">Sin responder</p>
              ) : (
                <p className={d.es_correcta ? "text-exito" : "text-error"}>Tu respuesta: {opcion(d.opciones, d.opcion_elegida)}</p>
              )}
              {!d.es_correcta && <p className="text-exito">Correcta: {opcion(d.opciones, d.indice_correcto)}</p>}
            </div>
            <div className="ml-8 flex items-start gap-2.5 rounded-chip border border-border bg-background p-gutter-sm lg:ml-10 lg:p-3.5">
              <BookOpen className="mt-0.5 hidden size-4 shrink-0 text-primario-texto lg:block" aria-hidden />
              <p className="max-w-[65ch] text-label-sm font-normal text-foreground">{d.explicacion}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
