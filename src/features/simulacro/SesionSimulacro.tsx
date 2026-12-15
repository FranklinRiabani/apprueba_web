"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { DialogoLimiteFreemium } from "@/components/DialogoLimiteFreemium";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ReproductorEvaluacion } from "@/features/diagnostico/ReproductorEvaluacion";
import { almacen } from "@/lib/almacen";
import {
  CLAVE_INTENTO_SIMULACRO,
  CLAVE_SESION_SIMULACRO,
  useEnviarSimulacro,
  type SesionPractica,
} from "./useSimulacro";

export function SesionSimulacro() {
  const router = useRouter();
  const { enviar, reintentar, descartarPendiente, enviando, error, limite, cerrarLimite } = useEnviarSimulacro();
  const [sesion, setSesion] = useState<SesionPractica | null | undefined>(undefined);
  const [pendienteAnterior, setPendienteAnterior] = useState(false);

  useEffect(() => {
    const guardada = almacen.leerSesion<SesionPractica>(CLAVE_SESION_SIMULACRO);
    // Conserva el previo: el router simulado cambia de identidad y no debe re-leer en bucle.
    setSesion((previo) => (previo === undefined ? guardada : previo));
    setPendienteAnterior(!!almacen.intentoPendiente(CLAVE_INTENTO_SIMULACRO));
  }, []);

  useEffect(() => {
    if (sesion === null && !pendienteAnterior) router.replace("/simulacro");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion, pendienteAnterior]);

  if (error || pendienteAnterior) {
    return (
      <div className="mx-auto max-w-md space-y-4 rounded-tarjeta bg-card p-6 text-center shadow-md">
        <p role="alert" className="font-semibold text-primary-dark">
          {error ?? "Tienes un simulacro sin enviar."}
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
            Descartar y volver
          </Button>
        )}
        <DialogoLimiteFreemium abierto={limite} onCerrar={cerrarLimite} />
      </div>
    );
  }

  if (!sesion) return <Skeleton className="mx-auto h-96 w-full max-w-2xl rounded-tarjeta" />;
  return (
    <ReproductorEvaluacion
      preguntas={sesion.preguntas}
      onEnviar={enviar}
      enviando={enviando}
      titulo="Simulacro"
      rutaSalida="/simulacro"
    />
  );
}
