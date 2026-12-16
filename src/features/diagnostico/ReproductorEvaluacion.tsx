"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { LETRAS } from "@/components/BotonOpcion";
import { BarraReproductor } from "@/components/BarraReproductor";
import { Cronometro, CuentaRegresiva } from "@/components/Cronometro";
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
/** Respuesta al enviar: `null` solo cuando se acaba el tiempo del simulacro sin haberla respondido. */
export type RespuestaSesion = components["schemas"]["RespuestaSimulacroIn"];

/** Textos del diálogo de salida; por defecto, los del diagnóstico. */
export type TextosSalida = { descripcion: string; quedarse: string; confirmar: string };

const SALIDA_POR_DEFECTO: TextosSalida = {
  descripcion: "Tus respuestas no se guardarán. Puedes volver a empezar cuando quieras.",
  quedarse: "Seguir respondiendo",
  confirmar: "Sí, salir",
};

/**
 * Una pregunta a la vez, con Anterior/Siguiente y atajos A–E. "Enviar y finalizar" solo aparece en la
 * última y se habilita cuando todas tienen respuesta. Pide confirmación antes de salir.
 * Con `finEn` muestra una cuenta regresiva y, al llegar a 0, envía solo: las no respondidas van en `null`.
 */
export function ReproductorEvaluacion({
  preguntas,
  onEnviar,
  enviando = false,
  titulo = "Diagnóstico",
  rutaSalida = "/",
  finEn,
  inicio: inicioProp,
  elegidasIniciales,
  onCambioElegidas,
  salida = SALIDA_POR_DEFECTO,
  onAbandonar,
  aviso,
  reloj,
}: {
  preguntas: PreguntaEvaluacion[];
  onEnviar: (respuestas: RespuestaSesion[], duracionSeg: number) => void;
  enviando?: boolean;
  titulo?: string;
  rutaSalida?: string;
  /** Fin del tiempo (epoch ms): activa la cuenta regresiva y el envío automático. */
  finEn?: number;
  /** Inicio real (epoch ms) para calcular la duración tras recargar; por defecto, al montar. */
  inicio?: number;
  elegidasIniciales?: Record<string, number>;
  onCambioElegidas?: (elegidas: Record<string, number>) => void;
  salida?: TextosSalida;
  onAbandonar?: () => void;
  aviso?: string;
  /** Reloj propio de la barra; tiene prioridad sobre el cronómetro y la cuenta regresiva. */
  reloj?: ReactNode;
}) {
  const router = useRouter();
  const [indice, setIndice] = useState(0);
  const [elegidas, setElegidas] = useState<Record<string, number>>(() => elegidasIniciales ?? {});
  const [saliendo, setSaliendo] = useState(false);
  const [inicio] = useState(() => inicioProp ?? Date.now());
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

  // Aviso del navegador al cerrar/recargar con respuestas sin enviar (no si quien llama las conserva).
  const conservaRespuestas = onCambioElegidas !== undefined;
  useEffect(() => {
    function antesDeSalir(e: BeforeUnloadEvent) {
      if (terminado.current || respondidas === 0 || conservaRespuestas) return;
      e.preventDefault();
      e.returnValue = "";
    }
    window.addEventListener("beforeunload", antesDeSalir);
    return () => window.removeEventListener("beforeunload", antesDeSalir);
  }, [respondidas, conservaRespuestas]);

  const alCambiar = useRef(onCambioElegidas);
  useEffect(() => {
    alCambiar.current = onCambioElegidas;
  });
  useEffect(() => {
    alCambiar.current?.(elegidas);
  }, [elegidas]);

  function duracionSeg() {
    const fin = finEn === undefined ? Date.now() : Math.min(Date.now(), finEn);
    return Math.max(0, Math.round((fin - inicio) / 1000));
  }

  function enviar() {
    if (faltan > 0 || enviando || terminado.current) return;
    terminado.current = true;
    onEnviar(
      preguntas.map((p) => ({ pregunta_id: p.id, opcion_elegida: elegidas[p.id] })),
      duracionSeg(),
    );
  }

  // Fin del tiempo: se envía tal cual; lo no respondido cuenta como incorrecto en el servidor.
  function enviarPorTiempo() {
    if (terminado.current) return;
    terminado.current = true;
    setSaliendo(false);
    onEnviar(
      preguntas.map((p) => ({ pregunta_id: p.id, opcion_elegida: elegidas[p.id] ?? null })),
      duracionSeg(),
    );
  }

  if (!pregunta) return null;

  const porcentaje = Math.round(((indice + 1) / preguntas.length) * 100);

  return (
    <div className="flex min-h-dvh flex-col">
      <BarraReproductor titulo={titulo} onSalir={() => setSaliendo(true)} reloj={
          reloj ??
          (finEn === undefined ? <Cronometro inicio={inicio} /> : <CuentaRegresiva
              finEn={finEn}
              onAgotado={enviarPorTiempo}
              className="text-headline-md-mobile md:text-timer"
            />)
        }
      />

      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-gutter-md px-page-margin pt-gutter-md pb-36 lg:gap-gutter-lg lg:px-0 lg:pt-gutter-xl lg:pb-section">
        <section aria-label="Progreso de evaluación" className="flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="text-label-xs tracking-wider text-muted-foreground uppercase">
              PREGUNTA {indice + 1} / {preguntas.length}
            </span>
            <span className="text-label-sm text-muted-foreground tabular-nums">
              {respondidas} de {preguntas.length} respondidas
            </span>
          </div>
          <div
            role="progressbar"
            aria-label={`Progreso del ${titulo.toLowerCase()}`}
            aria-valuenow={porcentaje}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-full overflow-hidden rounded-full bg-secondary"
          >
            <div className="h-full rounded-full bg-primary transition-[width] duration-200 ease-entrada" style={{ width: `${porcentaje}%` }} />
          </div>
        </section>

        <TarjetaPregunta
          materia={pregunta.materia_nombre}
          enunciado={pregunta.enunciado}
          opciones={pregunta.opciones}
          seleccion={elegidas[pregunta.id]}
          aviso={aviso}
          onResponder={elegir}
        />
        <p className="hidden text-center text-label-xs text-muted-foreground lg:block">
          Atajos: teclas A–{LETRAS[pregunta.opciones.length - 1]} para elegir, ← → para moverte.
        </p>

        <div className="fixed inset-x-0 bottom-0 z-20 flex flex-col gap-gutter-xs border-t border-border bg-card px-page-margin py-gutter-sm shadow-elevada lg:static lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
          {ultima && faltan > 0 && (
            <p className="text-center text-label-sm text-muted-foreground">
              Te {faltan === 1 ? "falta 1 pregunta" : `faltan ${faltan} preguntas`} por responder.
            </p>
          )}
          <div className="flex items-center justify-between gap-gutter-sm lg:gap-gutter-md">
            <Button variant="secundario" className="lg:px-gutter-xl" disabled={indice === 0} onClick={() => setIndice((n) => n - 1)}>
              Anterior
            </Button>
            {ultima ? (
              <Button variant="principal" className="flex-1 lg:flex-none lg:px-gutter-xl" disabled={faltan > 0 || enviando} onClick={enviar}>
                Enviar y finalizar
              </Button>
            ) : (
              <Button variant="principal" className="flex-1 lg:flex-none lg:px-gutter-xl" onClick={() => setIndice((n) => n + 1)}>
                Siguiente
              </Button>
            )}
          </div>
        </div>
      </main>

      <AlertDialog open={saliendo} onOpenChange={setSaliendo}>
        <AlertDialogContent className="rounded-hoja p-gutter-lg lg:p-gutter-xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-headline-md-mobile lg:text-headline-md">¿Salir del {titulo.toLowerCase()}?</AlertDialogTitle>
            <AlertDialogDescription className="text-body-md-mobile lg:text-body-md">
              {salida.descripcion}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col-reverse gap-gutter-sm sm:flex-row sm:justify-end">
            <AlertDialogAction
              variant="secundario"
              className="border-error text-error hover:bg-error-superficie"
              onClick={() => {
                terminado.current = true;
                onAbandonar?.();
                router.push(rutaSalida);
              }}
            >
              {salida.confirmar}
            </AlertDialogAction>
            <AlertDialogCancel variant="principal">{salida.quedarse}</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
