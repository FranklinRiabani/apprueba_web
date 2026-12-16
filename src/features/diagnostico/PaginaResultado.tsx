"use client";

import { Target } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useState } from "react";
import { Logo } from "@/components/marca/Logo";
import { BotonTema } from "@/components/tema/BotonTema";
import { type FiltroRevision, VistaRevision, pasaFiltro } from "@/components/VistaRevision";
import { Button } from "@/components/ui/button";
import { BotonGoogle } from "@/features/perfil/BotonGoogle";
import { almacen } from "@/lib/almacen";
import { cn } from "@/lib/utils";
import { CLAVE_RESULTADO, type ResultadoDiagnostico } from "./useDiagnostico";

type Color = "verde" | "azul" | "naranja";

export function colorVeredicto(porcentaje: number): Color {
  if (porcentaje >= 70) return "verde";
  if (porcentaje >= 50) return "azul";
  return "naranja";
}

const ESTILO: Record<Color, { chip: string; punto: string; trazo: string; barra: string; cifra: string }> = {
  verde: { chip: "bg-exito-superficie", punto: "bg-exito", trazo: "text-exito", barra: "bg-exito", cifra: "text-exito" },
  azul: { chip: "bg-hero", punto: "bg-primary", trazo: "text-primary", barra: "bg-primary", cifra: "text-muted-foreground" },
  naranja: { chip: "bg-naranja-superficie", punto: "bg-naranja", trazo: "text-naranja", barra: "bg-naranja", cifra: "text-muted-foreground" },
};

const FILTROS: { id: FiltroRevision; texto: string }[] = [
  { id: "todas", texto: "Todas" },
  { id: "revisar", texto: "Por revisar" },
  { id: "correctas", texto: "Correctas" },
];

/** Circunferencia del anillo de puntaje (r = 40). */
const CIRCUNFERENCIA = 2 * Math.PI * 40;

/** "A", "A y B", "A, B y C". */
function enumerar(nombres: string[]) {
  return nombres.map((n, i) => (
    <Fragment key={n}>
      {i > 0 && (i === nombres.length - 1 ? " y " : ", ")}
      <strong className="font-semibold">{n}</strong>
    </Fragment>
  ));
}

export function PaginaResultado() {
  const router = useRouter();
  const [r, setR] = useState<ResultadoDiagnostico | null | undefined>(undefined);
  const [filtro, setFiltro] = useState<FiltroRevision>("todas");
  useEffect(() => {
    const guardado = almacen.leerSesion<ResultadoDiagnostico>(CLAVE_RESULTADO);
    // Conserva el previo: un objeto recién parseado en cada efecto provocaría re-renders sin fin.
    setR((previo) => previo ?? guardado);
    if (!guardado) router.replace("/");
  }, [router]);

  if (!r) return null;
  const color = colorVeredicto(r.porcentaje);
  const estilo = ESTILO[color];
  const porcentaje = Math.round(r.porcentaje);
  const sinResponder = r.detalle.filter((d) => !d.es_correcta && d.opcion_elegida === null).length;
  const correctas = r.detalle.filter((d) => d.es_correcta).length;
  const incorrectas = r.detalle.length - correctas - sinResponder;
  const conteo = (f: FiltroRevision) => r.detalle.filter((d) => pasaFiltro(d, f)).length;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-center bg-cromo px-page-margin text-white shadow-sm lg:px-gutter-lg">
        <div className="flex w-full max-w-[1160px] items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <Logo sobreOscuro className="h-7 lg:h-8" />
            <span className="hidden items-center rounded-full bg-white/10 px-3 py-1 text-label-xs text-white/90 sm:inline-flex">
              Evaluación diagnóstica · Derecho UMSS
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-label-sm text-white/80">Resultado</span>
            <BotonTema className="border border-white/15 bg-cromo-hover/80 hover:bg-cromo-hover" />
          </div>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-[1160px] flex-1 grid-cols-1 items-start gap-gutter-lg px-page-margin py-gutter-lg lg:grid-cols-12 lg:px-gutter-lg">
        <div className="flex flex-col gap-gutter-lg lg:col-span-5 lg:gap-gutter-md">
          <section
            role="region"
            aria-label="Veredicto"
            data-color={color}
            className="flex flex-col gap-gutter-md rounded-tarjeta border border-border bg-card p-gutter-lg shadow-elevada"
          >
            <div className="flex flex-wrap items-center justify-center gap-2 lg:justify-between">
              <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-label-xs tracking-wider text-foreground uppercase", estilo.chip)}>
                <span className={cn("size-1.5 rounded-full", estilo.punto)} aria-hidden />
                {r.veredicto.titulo}
              </span>
              <span className="text-label-sm text-foreground tabular-nums">{porcentaje}% de acierto</span>
            </div>

            <div className="flex flex-col items-center gap-gutter-sm text-center lg:flex-row lg:gap-gutter-md lg:text-left">
              <div className="relative flex shrink-0 items-center justify-center lg:size-24">
                <svg className="hidden size-24 -rotate-90 lg:block" viewBox="0 0 96 96" aria-hidden>
                  <circle cx="48" cy="48" r="40" fill="none" stroke="currentColor" strokeWidth="8" className="text-secondary" />
                  <circle
                    cx="48"
                    cy="48"
                    r="40"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={CIRCUNFERENCIA}
                    strokeDashoffset={CIRCUNFERENCIA * (1 - Math.min(100, Math.max(0, r.porcentaje)) / 100)}
                    className={estilo.trazo}
                  />
                </svg>
                <span className="text-display-lg-mobile tracking-tight text-foreground tabular-nums lg:absolute lg:inset-0 lg:flex lg:items-center lg:justify-center lg:text-headline-lg">
                  {r.aciertos} / {r.total}
                </span>
              </div>
              <p className="max-w-[34ch] text-balance text-title-md-mobile text-foreground lg:text-title-md">{r.veredicto.mensaje}</p>
            </div>

            <div className="grid grid-cols-3 gap-gutter-sm">
              <div aria-label={`Correctas: ${correctas}`} className="rounded-chip border border-exito/25 bg-exito-superficie px-3 py-2 text-center">
                <p aria-hidden className="text-title-md text-exito tabular-nums">{correctas}</p>
                <p aria-hidden className="text-label-xs text-foreground">Correctas</p>
              </div>
              <div aria-label={`Incorrectas: ${incorrectas}`} className="rounded-chip border border-error/25 bg-error-superficie px-3 py-2 text-center">
                <p aria-hidden className="text-title-md text-error tabular-nums">{incorrectas}</p>
                <p aria-hidden className="text-label-xs text-foreground">Incorrectas</p>
              </div>
              <div aria-label={`Sin responder: ${sinResponder}`} className="rounded-chip border border-border bg-muted px-3 py-2 text-center">
                <p aria-hidden className="text-title-md text-foreground tabular-nums">{sinResponder}</p>
                <p aria-hidden className="text-label-xs text-foreground">Sin resp.</p>
              </div>
            </div>

            {r.veredicto.materias_reforzar.length > 0 && (
              <div className="flex items-start gap-2.5 rounded-chip border border-naranja/25 bg-naranja-superficie p-3.5">
                <Target className="mt-0.5 size-4 shrink-0 text-naranja" aria-hidden />
                <p className="text-pretty text-label-sm font-normal text-foreground">
                  Te sugerimos reforzar: {enumerar(r.veredicto.materias_reforzar)}.
                </p>
              </div>
            )}
          </section>

          <section className="flex flex-col gap-gutter-md rounded-tarjeta border border-border bg-card p-gutter-md shadow-reposo lg:p-gutter-lg">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-headline-md-mobile text-foreground lg:text-headline-md">Resultado por materia</h2>
              <span className="text-label-xs text-muted-foreground">
                {r.por_materia.length === 1 ? "1 área" : `${r.por_materia.length} áreas`}
              </span>
            </div>
            <ul className="flex flex-col gap-3.5">
              {r.por_materia.map((m) => {
                const e = ESTILO[colorVeredicto(m.porcentaje)];
                return (
                  <li key={m.materia_id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <span className="text-title-md-mobile text-foreground lg:text-label-sm">{m.materia_nombre}</span>
                      <span className={cn("shrink-0 text-label-sm tabular-nums lg:text-label-xs", e.cifra)}>
                        {m.aciertos} / {m.total} · {Math.round(m.porcentaje)}%
                      </span>
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full bg-secondary"
                      role="progressbar"
                      aria-label={m.materia_nombre}
                      aria-valuenow={Math.round(m.porcentaje)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <div className={cn("h-full rounded-full", e.barra)} style={{ width: `${m.porcentaje}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="flex flex-col gap-gutter-md rounded-tarjeta border border-cromo-hover bg-cromo p-gutter-lg text-white shadow-[0_10px_28px_rgb(13_27_62/0.14)]">
            <div className="flex flex-col gap-1.5">
              <h2 className="text-headline-md-mobile lg:text-headline-md">Guarda tu diagnóstico y arma tu plan UMSS</h2>
              <p className="text-pretty text-body-md-mobile text-white/85 lg:text-label-sm lg:font-normal lg:text-white/80">
                Inicia sesión para guardar este resultado, practicar con preguntas a tu medida y seguir tu progreso.
              </p>
            </div>
            <BotonGoogle
              siguiente="/onboarding"
              className="min-h-12 w-full rounded-full border-transparent bg-card text-label-lg text-foreground hover:bg-muted"
            />
          </section>
        </div>

        <section className="flex flex-col gap-gutter-md lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-headline-md-mobile text-foreground lg:text-headline-md">Revisa tus respuestas</h2>
              <p className="text-label-sm font-normal text-muted-foreground">Explicación rápida de cada pregunta del diagnóstico</p>
            </div>
            <div role="tablist" aria-label="Filtrar respuestas" className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card p-1 shadow-reposo">
              {FILTROS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={filtro === f.id}
                  onClick={() => setFiltro(f.id)}
                  className={cn(
                    "min-h-10 rounded-full px-3 py-1.5 text-label-xs transition-colors duration-150 ease-entrada focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
                    filtro === f.id ? "bg-cromo text-white" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {f.texto} ({conteo(f.id)})
                </button>
              ))}
            </div>
          </div>
          <VistaRevision detalle={r.detalle} filtro={filtro} />
          <div className="pt-gutter-xs pb-gutter-lg lg:flex lg:justify-end lg:pt-1 lg:pb-0">
            <Button asChild variant="secundario" className="w-full lg:w-auto lg:px-gutter-xl">
              <Link href="/">Terminar</Link>
            </Button>
          </div>
        </section>
      </main>
    </div>
  );
}
