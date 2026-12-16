"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  Clock,
  Gavel,
  GraduationCap,
  Landmark,
  Layers,
  Scale,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Logo } from "@/components/marca/Logo";
import { BotonTema } from "@/components/tema/BotonTema";
import { Skeleton } from "@/components/ui/skeleton";
import { BotonGoogle } from "@/features/perfil/BotonGoogle";
import { useSesion } from "@/features/perfil/usePerfil";
import { api, desenvolver } from "@/lib/api/cliente";
import { formatoEntero } from "@/lib/formato";
import { cn } from "@/lib/utils";

type Aviso = { texto: string; tipo: "error" | "aviso" };

const AVISO_EXPIRADA: Aviso = { texto: "Tu sesión expiró, vuelve a ingresar con Google", tipo: "aviso" };
const AVISO_ERROR_LOGIN: Aviso = { texto: "No pudimos iniciar sesión. Intenta de nuevo.", tipo: "error" };

/** Íconos de las tarjetas de materia, en el orden del diseño de Stitch. */
const ICONOS_MATERIA = [Scale, Gavel, Landmark, GraduationCap, Building2];

/** Superficie clara de la cabecera pública (botón de tema, Google y chip). */
const SUPERFICIE_CABECERA = "border border-border bg-card shadow-reposo hover:bg-muted";

export function Landing() {
  const params = useSearchParams();
  const { sesion } = useSesion();
  const aviso =
    params.get("sesion") === "expirada" ? AVISO_EXPIRADA : params.get("error") === "login" ? AVISO_ERROR_LOGIN : null;
  const materias = useQuery({
    queryKey: ["materias"],
    queryFn: async () => desenvolver(await api.GET("/v1/materias")),
    staleTime: 10 * 60_000,
  });
  const lista = materias.data?.materias ?? [];
  const totalPreguntas = lista.reduce((suma, m) => suma + m.total_multiple, 0);
  const totalFlashcards = lista.reduce((suma, m) => suma + m.total_flashcard, 0);

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-hero via-background to-secondary">
      <div className="hero-degradado border-b border-border/70">
        <header className="mx-auto flex w-full max-w-[1120px] items-center justify-between gap-gutter-sm px-page-margin pt-gutter-md pb-gutter-sm lg:px-gutter-lg lg:pt-gutter-lg lg:pb-gutter-md">
          <Link href="/" className="inline-flex items-center rounded-chip focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none">
            <Logo className="h-7 lg:h-8" />
          </Link>
          <div className="flex items-center gap-2 lg:gap-3">
            <BotonTema className={SUPERFICIE_CABECERA} />
            {!sesion && (
              <BotonGoogle
                siguiente="/inicio"
                texto="Iniciar sesión"
                className={`h-12 rounded-full px-gutter-md text-label-sm text-foreground lg:px-gutter-lg ${SUPERFICIE_CABECERA}`}
              />
            )}
          </div>
        </header>

        {aviso && (
          <div className="mx-auto w-full max-w-[1120px] px-page-margin pt-gutter-sm lg:px-gutter-lg">
            <p
              role="status"
              data-tipo={aviso.tipo}
              className={cn(
                "flex items-center gap-gutter-sm rounded-tarjeta border p-gutter-md text-label-sm font-normal text-foreground",
                aviso.tipo === "error" ? "border-error/30 bg-error-superficie" : "border-naranja/40 bg-naranja-superficie",
              )}
            >
              {aviso.tipo === "error" ? (
                <AlertCircle className="size-5 shrink-0 text-error" aria-hidden />
              ) : (
                <Clock className="size-5 shrink-0 text-naranja" aria-hidden />
              )}
              {aviso.texto}
            </p>
          </div>
        )}

        <section className="mx-auto grid w-full max-w-[1120px] items-center gap-gutter-xl px-page-margin pt-gutter-lg pb-gutter-xl lg:grid-cols-12 lg:px-gutter-lg lg:py-section">
          <div className="flex flex-col items-center gap-gutter-md text-center lg:col-span-7 lg:items-start lg:text-left">
            <div className="flex size-20 items-center justify-center rounded-hoja border border-border bg-card p-3 shadow-elevada lg:hidden">
              <Logo variante="icono" className="size-full" />
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-label-sm text-foreground shadow-reposo">
              <GraduationCap className="size-4 text-primario-texto" aria-hidden />
              Facultad de Derecho — UMSS
            </span>
            <h1 className="text-balance text-headline-lg-mobile tracking-tight text-foreground lg:text-display-lg">
              Practica, Estudia, <span className="text-primary">Aprueba</span>
            </h1>
            <p className="max-w-[38ch] text-pretty text-body-md-mobile text-muted-foreground lg:max-w-[46ch] lg:text-body-md">
              Prepárate para el examen de ingreso con preguntas tipo examen, flashcards y simulacros cronometrados.
            </p>
            <div className="flex w-full flex-col items-center gap-gutter-sm pt-gutter-xs lg:max-w-[420px] lg:items-start lg:pt-gutter-sm">
              <Link
                href="/diagnostico"
                className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-primary px-gutter-lg py-4 text-label-lg tracking-wider text-white uppercase shadow-[0_6px_18px_rgb(0_136_232/0.22)] transition-transform duration-150 ease-entrada hover:opacity-95 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none active:scale-[0.99] lg:min-h-[60px] lg:px-gutter-xl"
              >
                PRUEBA TUS CONOCIMIENTOS
                <ArrowRight className="size-5 shrink-0" aria-hidden />
              </Link>
              <p className="text-label-sm text-muted-foreground lg:pl-2">Diagnóstico gratis de 10 preguntas · Sin registro</p>
              {sesion && (
                <Link href="/inicio" className="py-2 text-label-sm text-primario-texto underline underline-offset-4 lg:pl-2">
                  Ir a mi estudio
                </Link>
              )}
            </div>
          </div>

          <section
            aria-label="Contenido disponible"
            className="hidden lg:col-span-5 lg:flex lg:justify-center"
          >
            <div className="flex w-full max-w-[380px] flex-col items-center gap-gutter-lg rounded-hoja border border-cromo-hover bg-cromo p-gutter-xl text-white shadow-[0_12px_32px_rgb(13_27_62/0.16)]">
              <div className="flex w-full items-center justify-between text-label-xs tracking-wider text-white/70 uppercase">
                <span>UMSS · Cochabamba</span>
                {materias.data && (
                  <span className="inline-flex items-center gap-1 text-white">
                    <CheckCircle2 className="size-3.5 text-primary" aria-hidden />
                    {lista.length === 1 ? "1 materia" : `${lista.length} materias`}
                  </span>
                )}
              </div>
              <div className="flex flex-col items-center gap-gutter-md py-gutter-sm">
                <Logo variante="icono" className="size-28" />
                <Logo sobreOscuro className="h-9" />
              </div>
              <div className="grid w-full grid-cols-2 gap-gutter-sm border-t border-cromo-hover pt-gutter-md text-center">
                <div className="flex flex-col gap-0.5 rounded-chip bg-cromo-hover px-3 py-2.5">
                  <span className="text-headline-md text-white tabular-nums">{materias.data ? formatoEntero(totalPreguntas) : "—"}</span>
                  <span className="text-label-xs text-white/75">Preguntas</span>
                </div>
                <div className="flex flex-col gap-0.5 rounded-chip bg-cromo-hover px-3 py-2.5">
                  <span className="text-headline-md text-white tabular-nums">{materias.data ? formatoEntero(totalFlashcards) : "—"}</span>
                  <span className="text-label-xs text-white/75">Flashcards</span>
                </div>
              </div>
            </div>
          </section>
        </section>
      </div>

      <main className="mx-auto flex w-full max-w-[1120px] flex-1 flex-col gap-gutter-md px-page-margin py-gutter-lg lg:gap-gutter-lg lg:px-gutter-lg lg:py-gutter-xl">
        <div className="flex items-baseline justify-between gap-gutter-sm">
          <h2 className="text-headline-md-mobile text-foreground lg:text-headline-lg">Materias disponibles</h2>
          {materias.data && (
            <span className="text-label-xs text-muted-foreground uppercase lg:text-label-sm lg:normal-case">
              {lista.length === 1 ? "1 área" : `${lista.length} áreas`}
              <span className="hidden lg:inline"> del examen</span>
            </span>
          )}
        </div>
        {materias.isLoading && (
          <div className="grid grid-cols-2 gap-gutter-sm lg:grid-cols-3 lg:gap-gutter-md">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-36 rounded-tarjeta" />
            ))}
          </div>
        )}
        {materias.data && (
          <ul className="grid grid-cols-2 items-stretch gap-gutter-sm lg:grid-cols-3 lg:gap-gutter-md">
            {lista.map((m, i) => {
              const Icono = ICONOS_MATERIA[i % ICONOS_MATERIA.length];
              return (
                <li
                  key={m.id}
                  className="flex flex-col justify-between gap-gutter-md rounded-tarjeta border border-border bg-card p-gutter-md shadow-reposo lg:gap-gutter-lg lg:p-gutter-lg"
                >
                  <div className="flex size-10 items-center justify-center rounded-chip bg-hero text-primario-texto lg:size-11">
                    <Icono className="size-5 lg:size-6" aria-hidden />
                  </div>
                  <div className="flex flex-col gap-gutter-sm">
                    <h3 className="text-title-md-mobile text-foreground lg:text-headline-md">{m.nombre}</h3>
                    <p className="flex flex-col gap-1 border-t border-border pt-gutter-xs text-label-xs text-muted-foreground lg:flex-row lg:flex-wrap lg:gap-gutter-md lg:pt-gutter-sm lg:text-label-sm">
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <BookOpen className="size-3.5 shrink-0 text-primario-texto lg:size-4" aria-hidden />
                        {formatoEntero(m.total_multiple)} preguntas
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Layers className="size-3.5 shrink-0 text-primario-texto lg:size-4" aria-hidden />
                        {formatoEntero(m.total_flashcard)} flashcards
                      </span>
                    </p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {materias.error && <p className="text-muted-foreground">No pudimos cargar las materias ahora.</p>}
      </main>

      <footer className="mx-auto flex w-full max-w-[1120px] items-center justify-center gap-2 border-t border-border px-page-margin py-gutter-lg text-muted-foreground lg:px-gutter-lg">
        <Logo variante="icono" className="size-5" />
        <span className="text-label-sm">© Apprueba</span>
      </footer>
    </div>
  );
}
