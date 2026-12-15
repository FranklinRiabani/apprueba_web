import { Check, X } from "lucide-react";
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

function opcion(opciones: string[], i: number | null) {
  if (i === null || i < 0 || i >= opciones.length) return "Sin responder";
  return `${LETRAS[i] ?? i + 1}) ${opciones[i]}`;
}

/** Revisión pregunta por pregunta: ✓/✗, elegida vs correcta y explicación. */
export function VistaRevision({ detalle }: { detalle: DetalleRevision[] }) {
  return (
    <ol className="space-y-3">
      {detalle.map((d, n) => (
        <li key={d.pregunta_id} className="space-y-2 rounded-2xl bg-card p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <span
              className={
                d.es_correcta
                  ? "flex size-7 shrink-0 items-center justify-center rounded-full bg-exito text-white"
                  : "flex size-7 shrink-0 items-center justify-center rounded-full bg-error text-white"
              }
            >
              {d.es_correcta ? <Check className="size-4" aria-label="Correcta" /> : <X className="size-4" aria-label="Incorrecta" />}
            </span>
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                {n + 1}. {d.materia_nombre}
              </p>
              <p className="font-semibold">{d.enunciado}</p>
            </div>
          </div>
          <dl className="grid gap-1 pl-10 text-sm">
            {!d.es_correcta && (
              <div className="flex gap-2">
                <dt className="text-muted-foreground">Tu respuesta:</dt>
                <dd className="text-error">{opcion(d.opciones, d.opcion_elegida)}</dd>
              </div>
            )}
            <div className="flex gap-2">
              <dt className="text-muted-foreground">Correcta:</dt>
              <dd className="font-medium text-exito">{opcion(d.opciones, d.indice_correcto)}</dd>
            </div>
          </dl>
          <p className="pl-10 text-sm leading-relaxed text-muted-foreground">{d.explicacion}</p>
        </li>
      ))}
    </ol>
  );
}
