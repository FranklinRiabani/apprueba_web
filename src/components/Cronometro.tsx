"use client";

import { Clock } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Bajo este número de segundos restantes el reloj pasa al naranja de acento. */
export const UMBRAL_URGENTE_SEG = 120;

export function formatoDuracion(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function useAhora() {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return ahora;
}

/** Tiempo transcurrido desde `inicio` (epoch ms) en `HH:MM:SS`. */
export function Cronometro({ inicio, className }: { inicio: number; className?: string }) {
  const ahora = useAhora();
  return (
    <span
      role="timer"
      aria-label="Tiempo transcurrido"
      className={cn("inline-flex items-center gap-1.5 tabular-nums", className)}
    >
      <Clock aria-hidden className="size-[0.85em]" />
      {formatoDuracion((ahora - inicio) / 1000)}
    </span>
  );
}

/**
 * Cuenta regresiva hasta `finEn` (epoch ms). Con menos de 2 minutos se vuelve naranja;
 * al llegar a 0 llama `onAgotado` una sola vez.
 */
export function CuentaRegresiva({
  finEn,
  onAgotado,
  className,
}: {
  finEn: number;
  onAgotado: () => void;
  className?: string;
}) {
  const ahora = useAhora();
  const restantes = Math.max(0, Math.ceil((finEn - ahora) / 1000));
  const urgente = restantes < UMBRAL_URGENTE_SEG;
  const agotado = useRef(false);
  const alAgotar = useRef(onAgotado);
  useEffect(() => {
    alAgotar.current = onAgotado;
  });
  useEffect(() => {
    if (restantes === 0 && !agotado.current) {
      agotado.current = true;
      alAgotar.current();
    }
  }, [restantes]);

  return (
    <span
      role="timer"
      aria-label="Tiempo restante"
      data-urgente={urgente || undefined}
      className={cn(
        "inline-flex items-center gap-1.5 text-timer-mobile tabular-nums transition-colors duration-250 md:text-timer",
        urgente && "text-naranja",
        className,
      )}
    >
      <Clock aria-hidden className="size-[0.8em]" />
      {formatoDuracion(restantes)}
    </span>
  );
}
