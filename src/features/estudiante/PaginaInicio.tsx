"use client";

import { AlertCircle, ArrowRight, Bookmark, ChevronRight, ClipboardCheck, PlaySquare, RotateCcw } from "lucide-react";
import Link from "next/link";
import { Tarjeta } from "@/components/base/Tarjeta";
import { Button } from "@/components/ui/button";
import { usePerfil, type Perfil } from "@/features/perfil/usePerfil";
import { formatoFecha } from "@/lib/formato";
import { cn } from "@/lib/utils";
import { useEstadisticas } from "./useEstadisticas";

/** `2027-01-31T…` → `31/01` en hora La Paz. */
function diaMes(iso: string): string {
  return formatoFecha(iso).slice(0, 5);
}

export function textoPlan(perfil: Perfil): string {
  const s = perfil.suscripcion;
  if (s.plan_estado === "activo") return s.fin ? `Pro activo hasta ${diaMes(s.fin)}` : "Pro activo";
  return `Free: ${perfil.cuota_gratis_usadas} / ${perfil.cuota_gratis_total} gratis`;
}

/** Accesos rápidos de S6: ícono sobre un fondo tenue según su tono. */
const ACCESOS = [
  { href: "/para-ti", texto: "Feed", icono: PlaySquare, tono: "bg-hero text-primario-texto dark:bg-primary/20" },
  { href: "/para-ti?filtro=errores", texto: "Repasar errores", icono: RotateCcw, tono: "bg-naranja-superficie text-naranja" },
  { href: "/para-ti?filtro=favoritas", texto: "Mis favoritas", icono: Bookmark, tono: "bg-hero text-primario-texto dark:bg-primary/20" },
  { href: "/simulacro", texto: "Simulacro", icono: ClipboardCheck, tono: "bg-secondary text-foreground dark:bg-border dark:text-muted-foreground" },
] as const;

const CHIP = "inline-flex items-center rounded-full px-3 py-1 lg:px-3.5 lg:py-1.5";

function EsqueletoSesion() {
  return (
    <Tarjeta aria-busy="true" aria-label="Cargando sesión recomendada" className="flex flex-col gap-gutter-md p-gutter-lg lg:p-gutter-xl">
      <div className="h-6 w-56 rounded-chip bg-muted" />
      <div className="flex items-center justify-between">
        <div className="h-4 w-28 rounded-chip bg-muted" />
        <div className="h-7 w-16 rounded-chip bg-muted" />
      </div>
      <div className="h-2.5 w-full rounded-full bg-muted" />
      <div className="flex flex-col gap-2">
        <div className="h-4 w-full rounded-chip bg-muted" />
        <div className="h-4 w-40 rounded-chip bg-muted" />
      </div>
      <div className="h-12 w-full rounded-full bg-muted" />
    </Tarjeta>
  );
}

function ErrorCarga({ texto, onReintentar }: { texto: string; onReintentar: () => void }) {
  return (
    <Tarjeta role="alert" className="flex flex-col items-center gap-gutter-md p-gutter-lg text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-error-superficie text-error">
        <AlertCircle className="size-6" aria-hidden />
      </span>
      <p className="text-headline-md-mobile lg:text-headline-md">{texto}</p>
      <Button variant="principal" className="w-full" onClick={onReintentar}>
        Intentar de nuevo
      </Button>
    </Tarjeta>
  );
}

export function PaginaInicio() {
  const perfil = usePerfil();
  const est = useEstadisticas();

  if (perfil.isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-[768px] flex-col gap-gutter-lg">
        <div className="h-8 w-48 rounded-chip bg-muted" />
        <EsqueletoSesion />
      </div>
    );
  }
  if (perfil.error || !perfil.data) {
    return (
      <div className="mx-auto w-full max-w-[768px]">
        <ErrorCarga texto="No pudimos cargar tu perfil." onReintentar={() => void perfil.refetch()} />
      </div>
    );
  }
  const p = perfil.data;
  const esFree = p.suscripcion.plan_estado !== "activo";
  const primerNombre = p.nombre?.split(" ")[0];

  return (
    <div className="mx-auto flex w-full max-w-[768px] flex-col gap-gutter-lg">
      <header className="flex flex-wrap items-center justify-between gap-gutter-sm lg:gap-gutter-md">
        <h1 className="text-headline-lg-mobile tracking-tight lg:text-headline-lg">
          ¡Hola{primerNombre ? `, ${primerNombre}` : ""}!
        </h1>
        <div className="flex flex-wrap items-center gap-gutter-xs lg:gap-gutter-sm">
          {est.data && (
            <span className={cn(CHIP, "border border-border bg-card text-label-sm text-foreground shadow-reposo")}>
              🔥 {est.data.racha_dias} días
            </span>
          )}
          <span className={cn(CHIP, "bg-muted text-label-xs tabular-nums lg:text-label-sm")}>{textoPlan(p)}</span>
        </div>
      </header>

      {est.isLoading && <EsqueletoSesion />}
      {est.error && <ErrorCarga texto="No pudimos cargar tu sesión de hoy." onReintentar={() => void est.refetch()} />}
      {est.data && <SesionDeHoy {...est.data} />}

      <nav aria-labelledby="accesos-rapidos" className="flex flex-col gap-gutter-sm">
        <h2 id="accesos-rapidos" className="text-headline-md-mobile lg:text-headline-md">
          Accesos rápidos
        </h2>
        <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-4 lg:gap-gutter-md">
          {ACCESOS.map((a) => (
            <Link
              key={a.href}
              href={a.href}
              className="flex min-h-16 items-center gap-2.5 rounded-tarjeta border border-border bg-card p-3 shadow-reposo transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none sm:min-h-24 sm:flex-col sm:items-stretch sm:justify-between sm:gap-gutter-sm sm:p-gutter-md"
            >
              <span className="flex items-center justify-between">
                <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-chip", a.tono)}>
                  <a.icono className="size-4" aria-hidden />
                </span>
                <ChevronRight className="hidden size-4 text-muted-foreground sm:block" aria-hidden />
              </span>
              <span className="text-title-md-mobile lg:text-title-md">{a.texto}</span>
            </Link>
          ))}
        </div>
      </nav>

      {esFree && (
        <section className="flex flex-col gap-gutter-sm rounded-tarjeta bg-cromo p-gutter-md text-white dark:border dark:border-naranja/35 dark:bg-card dark:text-foreground dark:shadow-elevada sm:flex-row sm:items-center sm:justify-between sm:gap-gutter-md lg:p-gutter-lg">
          <div className="flex items-center gap-2 sm:gap-3">
            <span className="shrink-0 rounded-full bg-naranja px-2 py-0.5 text-label-xs text-white uppercase lg:px-2.5 lg:py-1">Pro</span>
            <p className="text-body-md-mobile lg:text-body-md">Practica sin límites con todas las preguntas del banco.</p>
          </div>
          <Button asChild variant="naranja" className="w-full shrink-0 sm:w-auto sm:px-8">
            <Link href="/suscripcion">Hazte Pro</Link>
          </Button>
        </section>
      )}
    </div>
  );
}

type DatosSesion = NonNullable<ReturnType<typeof useEstadisticas>["data"]>;

function SesionDeHoy({ respondidas_hoy, meta_diaria, materia_recomendada_nombre, dias_para_examen }: DatosSesion) {
  const porcentaje = Math.min(100, Math.round((respondidas_hoy / Math.max(1, meta_diaria)) * 100));
  const hayDetalle = materia_recomendada_nombre || dias_para_examen != null;
  return (
    <Tarjeta aria-labelledby="sesion-hoy" className="flex flex-col gap-gutter-md p-gutter-lg shadow-elevada lg:p-gutter-xl">
      <div className="flex items-start justify-between gap-gutter-sm lg:gap-gutter-md">
        <div className="flex flex-col gap-1">
          <span className="inline-flex items-center gap-1.5 text-label-xs tracking-wider text-primario-texto uppercase">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden />
            Meta diaria
          </span>
          <h2 id="sesion-hoy" className="text-headline-md-mobile text-balance lg:text-headline-md">
            Tu sesión recomendada de hoy
          </h2>
        </div>
        <span className="shrink-0 text-headline-lg-mobile text-primario-texto tabular-nums lg:text-headline-lg">
          {respondidas_hoy} / {meta_diaria}
        </span>
      </div>
      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="text-label-sm text-muted-foreground lg:text-body-md">Respondidas hoy</span>
          <span className="text-label-xs text-muted-foreground tabular-nums lg:text-label-sm">{porcentaje}%</span>
        </div>
        <div
          role="progressbar"
          aria-label="Meta diaria"
          aria-valuemin={0}
          aria-valuemax={meta_diaria}
          aria-valuenow={Math.min(respondidas_hoy, meta_diaria)}
          className="h-2 w-full overflow-hidden rounded-full bg-secondary lg:h-2.5"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${porcentaje}%` }} />
        </div>
      </div>
      {hayDetalle && (
        <div className="flex flex-col gap-1 rounded-chip border border-border bg-background p-3 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-gutter-sm lg:p-gutter-md">
          {materia_recomendada_nombre && (
            <p className="text-body-md-mobile text-pretty lg:text-body-md">
              Te recomendamos reforzar <strong className="font-semibold">{materia_recomendada_nombre}</strong>.
            </p>
          )}
          {dias_para_examen != null && (
            <p className="text-label-sm text-muted-foreground">Faltan {dias_para_examen} días para tu examen.</p>
          )}
        </div>
      )}
      <Button asChild variant="principal" size="cta">
        <Link href="/para-ti">
          Abrir feed de hoy
          <ArrowRight className="size-5" aria-hidden />
        </Link>
      </Button>
    </Tarjeta>
  );
}
