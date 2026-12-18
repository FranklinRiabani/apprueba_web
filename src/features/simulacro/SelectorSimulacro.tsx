"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, ListChecks, Sparkles, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import { DialogoLimiteFreemium } from "@/components/DialogoLimiteFreemium";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { consultaMaterias } from "@/features/perfil/useActualizarPerfil";
import { usePerfil } from "@/features/perfil/usePerfil";
import { mensajeDeError } from "@/lib/api/errores";
import { cn } from "@/lib/utils";
import { CANTIDADES_SIMULACRO, minutosSimulacro, useIniciarSimulacro } from "./useSimulacro";

const ETIQUETA_CANTIDAD: Record<(typeof CANTIDADES_SIMULACRO)[number], string> = {
  10: "Rápido",
  15: "Recomendado",
  25: "Completo",
};

/** Tipo de simulacro: atajos sobre cantidad y materias (el backend solo recibe ambos datos). */
export type TipoSimulacro = "tema" | "completo" | "personalizado";
const TIPOS: { valor: TipoSimulacro; texto: string; ayuda: string }[] = [
  { valor: "tema", texto: "Por tema", ayuda: "Una sola materia, a fondo." },
  { valor: "completo", texto: "Completo", ayuda: "25 preguntas de todas las materias, como el examen." },
  { valor: "personalizado", texto: "Personalizado", ayuda: "Tú eliges cantidad y materias." },
];
const CANTIDAD_COMPLETO = 25;

const TARJETA_OPCION =
  "rounded-tarjeta border border-border bg-card shadow-reposo transition-colors hover:border-primary/50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary";

/** S9 — Selector del simulacro: cantidad (con minutos), materias y resumen antes de empezar. */
export function SelectorSimulacro() {
  const materias = useQuery(consultaMaterias());
  const perfil = usePerfil();
  const { iniciar, iniciando, error, limite, cerrarLimite } = useIniciarSimulacro();
  const [elegidas, setElegidas] = useState<string[] | null>(null);
  const [cantidad, setCantidad] = useState<number>(15);
  const [tipo, setTipo] = useState<TipoSimulacro>("personalizado");

  // Por defecto: las materias objetivo del perfil, o todas si no eligió ninguna.
  useEffect(() => {
    if (!materias.data || !perfil.data) return;
    const ids = materias.data.materias.map((m) => m.id);
    const objetivo = perfil.data.materias_objetivo.filter((id) => ids.includes(id));
    setElegidas((previo) => previo ?? (objetivo.length ? objetivo : ids));
  }, [materias.data, perfil.data]);

  const lista = materias.data?.materias ?? [];
  const todasMarcadas = !!elegidas && lista.length > 0 && elegidas.length === lista.length;
  const minutos = minutosSimulacro(cantidad);

  function alternar(id: string, marcada: boolean) {
    if (tipo === "tema") {
      if (marcada) setElegidas([id]);
      return;
    }
    setElegidas((previo) => {
      const actual = previo ?? [];
      return marcada ? [...actual, id] : actual.filter((x) => x !== id);
    });
  }

  function cambiarTipo(nuevo: TipoSimulacro) {
    setTipo(nuevo);
    if (nuevo === "tema") {
      setElegidas((previo) => {
        const primera = previo?.[0] ?? lista[0]?.id;
        return primera ? [primera] : [];
      });
    } else if (nuevo === "completo") {
      setElegidas(lista.map((m) => m.id));
      setCantidad(CANTIDAD_COMPLETO);
    }
  }

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!materias.data || !elegidas?.length) return;
    const orden = materias.data.materias.map((m) => m.id).filter((id) => elegidas.includes(id));
    void iniciar(cantidad, orden);
  }

  return (
    <form onSubmit={enviar} className="mx-auto flex w-full max-w-[1040px] flex-col gap-gutter-lg">
      <header className="flex flex-col gap-1">
        <span className="hidden items-center gap-1.5 text-label-xs tracking-wider text-primario-texto uppercase lg:inline-flex">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden />
          Modo examen UMSS
        </span>
        <h1 className="text-headline-lg-mobile tracking-tight lg:text-headline-lg">
          <span className="lg:hidden">Simulacro</span>
          <span className="hidden lg:inline">Configura tu simulacro</span>
        </h1>
        <p className="text-body-md-mobile text-muted-foreground lg:text-body-md">
          Pon a prueba tu ritmo con tiempo real. Verás las respuestas al final.
        </p>
      </header>

      <div className="grid items-start gap-gutter-lg lg:grid-cols-12">
        <div className="flex flex-col gap-gutter-lg lg:col-span-7">
          <fieldset className="flex flex-col gap-gutter-sm">
            <legend className="mb-gutter-sm text-headline-md-mobile lg:text-headline-md">Tipo de simulacro</legend>
            <div className="flex gap-gutter-xs overflow-x-auto">
              {TIPOS.map((t) => (
                <label
                  key={t.valor}
                  className={cn(
                    "inline-flex min-h-12 shrink-0 cursor-pointer items-center rounded-full border border-border bg-card px-4 text-label-sm transition-colors duration-150 ease-entrada has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
                    "has-[:checked]:border-primario-texto has-[:checked]:bg-hero has-[:checked]:text-primario-texto dark:has-[:checked]:bg-primary/15",
                  )}
                >
                  <input
                    type="radio"
                    name="tipo"
                    value={t.valor}
                    checked={tipo === t.valor}
                    onChange={() => cambiarTipo(t.valor)}
                    className="sr-only"
                  />
                  {t.texto}
                </label>
              ))}
            </div>
            <p className="text-label-sm text-muted-foreground">{TIPOS.find((t) => t.valor === tipo)?.ayuda}</p>
          </fieldset>

          {tipo !== "completo" && (
            <fieldset className="flex flex-col gap-gutter-sm">
              <legend className="mb-gutter-sm text-headline-md-mobile lg:text-headline-md">Cantidad de preguntas</legend>
              <div className="grid grid-cols-3 gap-gutter-sm lg:gap-gutter-md">
                {CANTIDADES_SIMULACRO.map((n) => (
                  <label
                    key={n}
                    className={cn(
                      TARJETA_OPCION,
                      "flex min-h-20 cursor-pointer flex-col items-center justify-center gap-0.5 p-gutter-sm has-[:checked]:border-2 has-[:checked]:border-primary has-[:checked]:bg-hero lg:min-h-[104px] lg:items-start lg:justify-between lg:p-gutter-md dark:has-[:checked]:bg-primary/15",
                    )}
                  >
                    <input
                      type="radio"
                      name="cantidad"
                      value={n}
                      checked={cantidad === n}
                      onChange={() => setCantidad(n)}
                      className="sr-only"
                    />
                    <span className="hidden text-label-xs tracking-wider text-muted-foreground uppercase lg:block">
                      {ETIQUETA_CANTIDAD[n]}
                    </span>
                    <span className="flex flex-col items-center lg:items-start">
                      <span className="text-headline-lg-mobile tabular-nums lg:text-headline-lg">{n}</span>
                      <span className="text-label-xs text-muted-foreground lg:hidden">preguntas</span>
                      <span className="text-label-xs text-muted-foreground tabular-nums lg:text-label-sm">
                        ~{minutosSimulacro(n)} min
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {tipo !== "completo" && (
            <fieldset className="flex flex-col gap-gutter-sm">
              <div className="mb-gutter-sm flex items-center justify-between gap-gutter-sm">
                <legend className="text-headline-md-mobile lg:text-headline-md">{tipo === "tema" ? "Materia" : "Materias"}</legend>
                {tipo === "personalizado" && elegidas && lista.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setElegidas(todasMarcadas ? [] : lista.map((m) => m.id))}
                    className="min-h-12 px-2 text-label-sm font-semibold text-primario-texto hover:underline focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                  >
                    {todasMarcadas ? "Desmarcar todas" : "Marcar todas"}
                  </button>
                )}
              </div>
              {(materias.isLoading || perfil.isLoading) && <Skeleton className="h-40 w-full rounded-tarjeta" />}
              {materias.error && <p role="alert">{mensajeDeError(materias.error)}</p>}
              {elegidas && (
                <div className="grid gap-gutter-xs lg:grid-cols-2 lg:gap-gutter-sm">
                  {lista.map((m) => (
                    <label
                      key={m.id}
                      className={cn(
                        TARJETA_OPCION,
                        "flex min-h-[52px] cursor-pointer items-center gap-gutter-sm p-gutter-sm pr-gutter-md has-[:checked]:border-2 has-[:checked]:border-primary lg:min-h-[72px] lg:items-start lg:p-gutter-md lg:odd:last:col-span-2",
                      )}
                    >
                      <input
                        type={tipo === "tema" ? "radio" : "checkbox"}
                        name={tipo === "tema" ? "materia" : undefined}
                        checked={elegidas.includes(m.id)}
                        onChange={(e) => alternar(m.id, e.target.checked)}
                        aria-labelledby={`sim-${m.id}`}
                        aria-describedby={`sim-${m.id}-total`}
                        className="size-5 shrink-0 accent-primary lg:mt-0.5"
                      />
                      <span className="flex flex-col">
                        <span id={`sim-${m.id}`} className="text-title-md-mobile leading-snug lg:text-title-md">
                          {m.nombre}
                        </span>
                        <span id={`sim-${m.id}-total`} className="text-label-xs text-muted-foreground tabular-nums">
                          {m.total_multiple} preguntas
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              )}
              {elegidas?.length === 0 && (
                <p role="alert" className="text-label-sm text-naranja">
                  Elige al menos una materia para iniciar el simulacro.
                </p>
              )}
            </fieldset>
          )}
        </div>

        <aside
          aria-labelledby="resumen-simulacro"
          className="flex flex-col gap-gutter-md rounded-tarjeta border border-border bg-card p-gutter-md shadow-elevada lg:sticky lg:top-8 lg:col-span-5 lg:p-gutter-lg"
        >
          <div className="flex items-center justify-between border-b border-border pb-gutter-sm">
            <h2 id="resumen-simulacro" className="text-headline-md-mobile lg:text-headline-md">
              Resumen del simulacro
            </h2>
            <span className="rounded-full bg-hero px-2.5 py-0.5 text-label-xs font-semibold text-primario-texto dark:bg-primary/15">
              Tiempo real
            </span>
          </div>
          <dl className="flex flex-col gap-3">
            <FilaResumen icono={ListChecks} termino="Preguntas" valor={`${cantidad} preguntas`} />
            <FilaResumen icono={Timer} termino="Tiempo" valor={`${minutos} minutos`} />
            <FilaResumen
              icono={BookOpen}
              termino="Materias incluidas"
              valor={elegidas ? `${elegidas.length} de ${lista.length}` : "—"}
            />
          </dl>
          <p className="flex items-start gap-2.5 rounded-chip border border-naranja/30 bg-naranja-superficie p-3 text-label-sm">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-naranja" aria-hidden />
            Al finalizar verás tu puntaje por materia y la explicación de cada respuesta.
          </p>

          {error && (
            <p role="alert" className="text-label-sm text-destructive">
              {error}
            </p>
          )}

          <Button type="submit" variant="principal" size="cta" disabled={!elegidas?.length || iniciando}>
            {iniciando ? "Preparando…" : "Iniciar simulacro"}
            {!iniciando && <ArrowRight className="size-5" aria-hidden />}
          </Button>
        </aside>
      </div>

      <DialogoLimiteFreemium abierto={limite} onCerrar={cerrarLimite} />
    </form>
  );
}

function FilaResumen({ icono: Icono, termino, valor }: { icono: typeof Timer; termino: string; valor: string }) {
  return (
    <div className="flex items-center justify-between gap-gutter-sm">
      <dt className="flex items-center gap-2 text-body-md-mobile text-muted-foreground lg:text-body-md">
        <Icono className="size-4 text-primary" aria-hidden />
        {termino}
      </dt>
      <dd className="text-title-md-mobile tabular-nums lg:text-title-md">{valor}</dd>
    </div>
  );
}
