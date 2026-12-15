"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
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
      <div className="mx-auto max-w-md space-y-4 rounded-tarjeta bg-card p-6 text-center shadow-md">
        <p role="alert" className="font-semibold text-primary-dark">
          {error ?? "Tienes un diagnóstico sin enviar."}
        </p>
        <Button className="w-full" disabled={enviando} onClick={reintentar}>
          {enviando ? "Enviando…" : "Reintentar envío"}
        </Button>
        {pendienteAnterior && !error && (
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              descartarPendiente();
              setPendienteAnterior(false);
            }}
          >
            Empezar de nuevo
          </Button>
        )}
      </div>
    );
  }

  if (preguntas.isLoading) return <Skeleton className="mx-auto h-96 w-full max-w-2xl rounded-tarjeta" />;
  if (preguntas.error || !preguntas.data) {
    return (
      <div className="mx-auto max-w-md space-y-3 text-center">
        <p className="text-error">{mensajeDeError(preguntas.error)}</p>
        <Button onClick={() => preguntas.refetch()}>Intentar de nuevo</Button>
      </div>
    );
  }
  if (preguntas.data.preguntas.length === 0) {
    return <p className="text-center text-muted-foreground">El diagnóstico aún no tiene preguntas. Vuelve pronto.</p>;
  }
  return <ReproductorEvaluacion preguntas={preguntas.data.preguntas} onEnviar={enviar} enviando={enviando} />;
}
