"use client";

import { useEffect, useState } from "react";

export function formatoDuracion(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

/** Tiempo transcurrido desde `inicio` (epoch ms) en `HH:MM:SS`. */
export function Cronometro({ inicio }: { inicio: number }) {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <span role="timer" aria-label="Tiempo transcurrido" className="font-mono text-sm font-semibold tabular-nums">
      {formatoDuracion((ahora - inicio) / 1000)}
    </span>
  );
}
