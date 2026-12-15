"use client";

import { useState } from "react";
import { Flashcard } from "@/components/Flashcard";
import { TarjetaPregunta } from "@/components/TarjetaPregunta";
import type { ValoresPregunta } from "./esquemaPregunta";

/** Cómo verá el estudiante la pregunta, actualizada mientras se edita. */
export function VistaPreviaEstudiante({ valores, materia }: { valores: ValoresPregunta; materia: string }) {
  const [volteada, setVolteada] = useState(false);
  const enunciado = valores.enunciado || "Escribe el enunciado…";
  return (
    <section role="region" aria-label="Vista previa" className="space-y-2">
      <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">Vista previa</h2>
      {valores.tipo === "flashcard" ? (
        <Flashcard
          materia={materia}
          anverso={enunciado}
          reverso={valores.reverso || null}
          explicacion={valores.explicacion || null}
          volteada={volteada}
          onVoltear={() => setVolteada((v) => !v)}
        />
      ) : (
        <TarjetaPregunta
          materia={materia}
          enunciado={enunciado}
          opciones={valores.opciones}
          seleccion={valores.indice_correcto ?? undefined}
        />
      )}
    </section>
  );
}
