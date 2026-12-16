"use client";

import { BookOpen, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { Tarjeta } from "@/components/base/Tarjeta";
import { Button } from "@/components/ui/button";
import { almacen } from "@/lib/almacen";
import { mensajeDeError } from "@/lib/api/errores";
import { ReproductorEvaluacion } from "./ReproductorEvaluacion";
import { CLAVE_INTENTO, useDiagnostico } from "./useDiagnostico";

export function PaginaDiagnostico() {
  const { preguntas, enviar, reintentar, descartarPendiente, enviando, error } = useDiagnostico();
  // Envío pendiente de una visita anterior (p. ej. se recargó la página sin conexión).
  const [pendienteAnterior, setPendienteAnterior] = useState(false);
  useEffect(() => {
    setPendienteAnterior(!!almacen.intentoPendiente(CLAVE_INTENTO));
  }, []);

  if (error || pendienteAnterior) {
    return (
      <Estado>
        <Tarjeta className="flex flex-col items-center gap-gutter-md p-gutter-lg text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-naranja-superficie text-naranja">
            <WifiOff className="size-6" aria-hidden />
          </span>
          <p role="alert" className="text-headline-md-mobile text-foreground">
            {error ?? "Tienes un diagnóstico sin enviar."}
          </p>
          <div className="flex w-full flex-col gap-gutter-sm">
            <Button variant="principal" className="w-full" disabled={enviando} onClick={reintentar}>
              {enviando ? "Enviando…" : "Reintentar envío"}
            </Button>
            {pendienteAnterior && !error && (
              <Button
                variant="ghost"
                className="min-h-12 w-full rounded-full text-label-lg text-muted-foreground"
                onClick={() => {
                  descartarPendiente();
                  setPendienteAnterior(false);
                }}
              >
                Empezar de nuevo
              </Button>
            )}
          </div>
        </Tarjeta>
      </Estado>
    );
  }

  if (preguntas.isLoading) {
    return (
      <Estado>
        <Tarjeta aria-busy="true" aria-label="Cargando pregunta" className="flex flex-col gap-gutter-md p-gutter-md">
          <div className="h-6 w-48 rounded-full bg-muted" />
          <div className="flex flex-col gap-2">
            <div className="h-5 w-full rounded-chip bg-muted" />
            <div className="h-5 w-4/5 rounded-chip bg-muted" />
          </div>
          <div className="flex flex-col gap-gutter-sm">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="h-14 w-full rounded-tarjeta bg-muted" />
            ))}
          </div>
        </Tarjeta>
      </Estado>
    );
  }
  if (preguntas.error || !preguntas.data) {
    return (
      <Estado>
        <Tarjeta className="flex flex-col items-center gap-gutter-md p-gutter-lg text-center">
          <p className="text-body-md-mobile text-foreground">{mensajeDeError(preguntas.error)}</p>
          <Button variant="principal" className="w-full" onClick={() => preguntas.refetch()}>
            Intentar de nuevo
          </Button>
        </Tarjeta>
      </Estado>
    );
  }
  if (preguntas.data.preguntas.length === 0) {
    return (
      <Estado>
        <Tarjeta className="flex flex-col items-center gap-gutter-sm p-gutter-lg text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primario-texto">
            <BookOpen className="size-6" aria-hidden />
          </span>
          <p className="text-body-md-mobile text-muted-foreground">El diagnóstico aún no tiene preguntas. Vuelve pronto.</p>
        </Tarjeta>
      </Estado>
    );
  }
  return <ReproductorEvaluacion preguntas={preguntas.data.preguntas} onEnviar={enviar} enviando={enviando} />;
}

/** Contenedor de los estados previos al reproductor (carga, error, vacío). */
function Estado({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto w-full max-w-[720px] px-page-margin py-gutter-xl">{children}</div>;
}
