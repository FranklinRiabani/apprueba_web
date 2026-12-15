"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LETRAS } from "@/components/BotonOpcion";
import { Cronometro } from "@/components/Cronometro";
import { TarjetaPregunta } from "@/components/TarjetaPregunta";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { components } from "@/lib/api/esquema";

export type PreguntaEvaluacion = components["schemas"]["PreguntaPublicaOut"];
export type Respuesta = components["schemas"]["RespuestaUsuarioIn"];

/**
 * Una pregunta a la vez, con Anterior/Siguiente y atajos A–E. "Enviar y finalizar" solo aparece en la
 * última y se habilita cuando todas tienen respuesta. Pide confirmación antes de salir.
 */
export function ReproductorEvaluacion({
  preguntas,
  onEnviar,
  enviando = false,
  titulo = "Diagnóstico",
  rutaSalida = "/",
}: {
  preguntas: PreguntaEvaluacion[];
  onEnviar: (respuestas: Respuesta[], duracionSeg: number) => void;
  enviando?: boolean;
  titulo?: string;
  rutaSalida?: string;
}) {
  const router = useRouter();
  const [indice, setIndice] = useState(0);
  const [elegidas, setElegidas] = useState<Record<string, number>>({});
  const [saliendo, setSaliendo] = useState(false);
  const [inicio] = useState(() => Date.now());
  const terminado = useRef(false);

  const pregunta = preguntas[indice];
  const ultima = indice === preguntas.length - 1;
  const respondidas = preguntas.filter((p) => elegidas[p.id] !== undefined).length;
  const faltan = preguntas.length - respondidas;

  function elegir(i: number) {
    if (!pregunta || i >= pregunta.opciones.length) return;
    setElegidas((prev) => ({ ...prev, [pregunta.id]: i }));
  }

  // Atajos de teclado: A–E eligen opción; flechas navegan.
  useEffect(() => {
    function alPulsar(e: KeyboardEvent) {
      if (saliendo || e.ctrlKey || e.metaKey || e.altKey) return;
      const destino = e.target as HTMLElement | null;
      if (destino && ["INPUT", "TEXTAREA", "SELECT"].includes(destino.tagName)) return;
      const letra = LETRAS.indexOf(e.key.toUpperCase() as (typeof LETRAS)[number]);
      if (letra >= 0) {
        e.preventDefault();
        elegir(letra);
      } else if (e.key === "ArrowRight" && !ultima) {
        setIndice((n) => n + 1);
      } else if (e.key === "ArrowLeft" && indice > 0) {
        setIndice((n) => n - 1);
      }
    }
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  });

  // Aviso del navegador al cerrar/recargar con respuestas sin enviar.
  useEffect(() => {
    function antesDeSalir(e: BeforeUnloadEvent) {
      if (terminado.current || respondidas === 0) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", antesDeSalir);
    return () => window.removeEventListener("beforeunload", antesDeSalir);
  }, [respondidas]);

  function enviar() {
    if (faltan > 0 || enviando) return;
    terminado.current = true;
    onEnviar(
      preguntas.map((p) => ({ pregunta_id: p.id, opcion_elegida: elegidas[p.id] })),
      Math.round((Date.now() - inicio) / 1000),
    );
  }

  if (!pregunta) return null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <header className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => setSaliendo(true)}>
          ← Salir
        </Button>
        <p className="text-sm font-bold text-primary-dark">{titulo}</p>
        <Cronometro inicio={inicio} />
      </header>

      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-bold tracking-wide text-muted-foreground">
          <span>
            PREGUNTA {indice + 1} / {preguntas.length}
          </span>
          <span>
            {respondidas} de {preguntas.length} respondidas
          </span>
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-secondary" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${((indice + 1) / preguntas.length) * 100}%` }} />
        </div>
      </div>

      <TarjetaPregunta
        materia={pregunta.materia_nombre}
        enunciado={pregunta.enunciado}
        opciones={pregunta.opciones}
        seleccion={elegidas[pregunta.id]}
        onResponder={elegir}
      />
      <p className="hidden text-center text-xs text-muted-foreground sm:block">
        Atajos: teclas A–{LETRAS[pregunta.opciones.length - 1]} para elegir, ← → para moverte.
      </p>

      <div className="flex items-center justify-between gap-3">
        <Button variant="outline" disabled={indice === 0} onClick={() => setIndice((n) => n - 1)}>
          Anterior
        </Button>
        {ultima ? (
          <Button className="bg-naranja hover:bg-naranja/90" disabled={faltan > 0 || enviando} onClick={enviar}>
            Enviar y finalizar
          </Button>
        ) : (
          <Button onClick={() => setIndice((n) => n + 1)}>Siguiente</Button>
        )}
      </div>
      {ultima && faltan > 0 && (
        <p className="text-center text-sm text-muted-foreground">
          Te {faltan === 1 ? "falta 1 pregunta" : `faltan ${faltan} preguntas`} por responder.
        </p>
      )}

      <AlertDialog open={saliendo} onOpenChange={setSaliendo}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Salir del {titulo.toLowerCase()}?</AlertDialogTitle>
            <AlertDialogDescription>Tus respuestas no se guardarán. Puedes volver a empezar cuando quieras.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Seguir respondiendo</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                terminado.current = true;
                router.push(rutaSalida);
              }}
            >
              Sí, salir
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
