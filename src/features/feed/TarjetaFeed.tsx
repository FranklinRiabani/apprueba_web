"use client";

import { forwardRef } from "react";
import { Flashcard, type Calificacion } from "@/components/Flashcard";
import { TarjetaPregunta, type ResultadoPregunta } from "@/components/TarjetaPregunta";
import { CarrilAcciones } from "./CarrilAcciones";
import type { TarjetaFeed as Tarjeta } from "./useFeed";

export type EstadoTarjeta = {
  seleccion?: number;
  resultado?: ResultadoPregunta;
  enviando?: boolean;
  volteada?: boolean;
  revelado?: { reverso: string; explicacion: string };
  intervaloDias?: number;
};

export function estaRespondida(t: Tarjeta, e: EstadoTarjeta | undefined): boolean {
  return t.ya_respondida || !!e?.resultado || !!e?.revelado;
}

export type AccionesTarjeta = {
  onResponder: (i: number) => void;
  onVoltear: () => void;
  onCalificar: (c: Calificacion) => void;
  onLike: () => void;
  onFavorita: () => void;
  onComentarios: () => void;
  onCompartir: () => void;
  onOcultar: () => void;
};

export const TarjetaFeed = forwardRef<
  HTMLElement,
  { tarjeta: Tarjeta; indice: number; estado?: EstadoTarjeta; acciones: AccionesTarjeta }
>(function TarjetaFeed({ tarjeta, indice, estado, acciones }, ref) {
  return (
    <article
      ref={ref}
      aria-label={`Pregunta ${indice + 1}`}
      data-indice={indice}
      className="flex h-full snap-start snap-always flex-col justify-center gap-4 py-4 md:flex-row md:items-center"
    >
      <div className="w-full max-w-[560px] md:flex-1">
        {tarjeta.tipo === "flashcard" ? (
          <div className="space-y-3">
            <Flashcard
              materia={tarjeta.materia_nombre}
              anverso={tarjeta.enunciado}
              reverso={estado?.revelado?.reverso}
              explicacion={estado?.revelado?.explicacion}
              volteada={!!estado?.volteada}
              onVoltear={acciones.onVoltear}
              onCalificar={estado?.intervaloDias === undefined ? acciones.onCalificar : undefined}
            />
            {estado?.intervaloDias !== undefined && (
              <p role="status" className="text-center text-sm font-medium text-exito">
                ¡Anotado! La volverás a ver en {estado.intervaloDias} días.
              </p>
            )}
          </div>
        ) : (
          <TarjetaPregunta
            materia={tarjeta.materia_nombre}
            enunciado={tarjeta.enunciado}
            opciones={tarjeta.opciones ?? []}
            seleccion={estado?.seleccion}
            resultado={estado?.resultado}
            onResponder={estado?.enviando ? undefined : acciones.onResponder}
          />
        )}
      </div>
      <CarrilAcciones
        tarjeta={tarjeta}
        desbloqueado={estaRespondida(tarjeta, estado)}
        onLike={acciones.onLike}
        onFavorita={acciones.onFavorita}
        onComentarios={acciones.onComentarios}
        onCompartir={acciones.onCompartir}
        onOcultar={acciones.onOcultar}
      />
    </article>
  );
});
