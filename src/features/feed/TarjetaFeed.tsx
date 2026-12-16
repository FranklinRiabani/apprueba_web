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

/** Una diapositiva del feed (S7): pregunta o flashcard (10/12) y carril de acciones (2/12) en la zona del pulgar. */
export const TarjetaFeed = forwardRef<
  HTMLElement,
  { tarjeta: Tarjeta; indice: number; estado?: EstadoTarjeta; acciones: AccionesTarjeta }
>(function TarjetaFeed({ tarjeta, indice, estado, acciones }, ref) {
  const calificada = estado?.intervaloDias !== undefined ? { intervaloDias: estado.intervaloDias } : null;
  return (
    <article
      ref={ref}
      aria-label={`Pregunta ${indice + 1}`}
      data-indice={indice}
      className="flex h-full snap-start snap-always flex-col overflow-y-auto py-gutter-md"
    >
      {/* my-auto centra sin recortar arriba cuando la explicación no cabe (se desplaza dentro). */}
      <div className="my-auto grid grid-cols-12 items-end gap-gutter-sm md:flex md:gap-gutter-md">
        <div className="col-span-10 min-w-0 md:w-full md:max-w-[600px]">
          {tarjeta.tipo === "flashcard" ? (
            <Flashcard
              materia={tarjeta.materia_nombre}
              anverso={tarjeta.enunciado}
              reverso={estado?.revelado?.reverso}
              explicacion={estado?.revelado?.explicacion}
              volteada={!!estado?.volteada}
              calificada={calificada}
              onVoltear={acciones.onVoltear}
              onCalificar={calificada ? undefined : acciones.onCalificar}
              onVolverAVoltear={acciones.onVoltear}
            />
          ) : (
            <TarjetaPregunta
              modo="feed"
              materia={tarjeta.materia_nombre}
              enunciado={tarjeta.enunciado}
              opciones={tarjeta.opciones ?? []}
              seleccion={estado?.seleccion}
              resultado={estado?.resultado}
              ocupada={!!estado?.enviando}
              onResponder={acciones.onResponder}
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
      </div>
    </article>
  );
});
