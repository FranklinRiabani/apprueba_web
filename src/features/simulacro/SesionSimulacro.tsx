"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { DialogoLimiteFreemium } from "@/components/DialogoLimiteFreemium";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ReproductorEvaluacion } from "@/features/diagnostico/ReproductorEvaluacion";
import { almacen } from "@/lib/almacen";
import {
  CLAVE_INTENTO_SIMULACRO,
  CLAVE_SESION_SIMULACRO,
  minutosSimulacro,
  useEnviarSimulacro,
  type SesionSimulacroGuardada,
} from "./useSimulacro";

const SALIDA_SIMULACRO = {
  descripcion: "El reloj seguirá corriendo y perderás el intento actual.",
  quedarse: "Seguir en el simulacro",
  confirmar: "Sí, abandonar",
};

/** Completa `fin_en`/`inicio_en` en sesiones guardadas antes de que existieran (una sola vez). */
function conTiempo(sesion: SesionSimulacroGuardada): SesionSimulacroGuardada & { fin_en: number; inicio_en: number } {
  if (sesion.fin_en !== undefined && sesion.inicio_en !== undefined) return sesion as never;
  const total = minutosSimulacro(sesion.preguntas.length) * 60_000;
  const fin = sesion.fin_en ?? Date.now() + total;
  return { ...sesion, fin_en: fin, inicio_en: sesion.inicio_en ?? fin - total };
}

export function SesionSimulacro() {
  const router = useRouter();
  const { enviar, reintentar, descartarPendiente, enviando, error, limite, cerrarLimite } = useEnviarSimulacro();
  const [sesion, setSesion] = useState<ReturnType<typeof conTiempo> | null | undefined>(undefined);
  const enviada = useRef(false);
  const [pendienteAnterior, setPendienteAnterior] = useState(false);

  useEffect(() => {
    const leida = almacen.leerSesion<SesionSimulacroGuardada>(CLAVE_SESION_SIMULACRO);
    const guardada = leida && conTiempo(leida);
    if (guardada && guardada !== leida) almacen.guardarSesion(CLAVE_SESION_SIMULACRO, guardada);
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
      onEnviar={(respuestas, duracion) => {
        enviada.current = true;
        enviar(respuestas, duracion);
      }}
      enviando={enviando}
      titulo="Simulacro"
      rutaSalida="/simulacro"
      finEn={sesion.fin_en}
      inicio={sesion.inicio_en}
      elegidasIniciales={sesion.elegidas}
      onCambioElegidas={(elegidas) => {
        // Guarda lo respondido para no perderlo al recargar (el reloj sigue desde fin_en).
        if (!enviada.current) almacen.guardarSesion(CLAVE_SESION_SIMULACRO, { ...sesion, elegidas });
      }}
      salida={SALIDA_SIMULACRO}
      onAbandonar={() => almacen.borrarSesion(CLAVE_SESION_SIMULACRO)}
      aviso="Sin pistas"
    />
  );
}
