"use client";

import { Heart, RotateCcw, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePerfil, type Perfil } from "@/features/perfil/usePerfil";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoFecha } from "@/lib/formato";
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

const ACCESOS = [
  { href: "/para-ti", texto: "Feed", icono: Sparkles },
  { href: "/para-ti?filtro=errores", texto: "Repasar errores", icono: RotateCcw },
  { href: "/para-ti?filtro=favoritas", texto: "Mis favoritas", icono: Heart },
  { href: "/simulacro", texto: "Simulacro", icono: Timer },
] as const;

export function PaginaInicio() {
  const perfil = usePerfil();
  const est = useEstadisticas();

  if (perfil.isLoading) return <Skeleton className="h-60 w-full" />;
  if (perfil.error || !perfil.data) return <p role="alert">{mensajeDeError(perfil.error)}</p>;
  const p = perfil.data;
  const esFree = p.suscripcion.plan_estado !== "activo";
  const primerNombre = p.nombre?.split(" ")[0];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold">¡Hola{primerNombre ? `, ${primerNombre}` : ""}!</h1>
        <div className="flex items-center gap-2 text-sm">
          {est.data && (
            <span className="rounded-full bg-naranja/10 px-3 py-1 font-semibold text-naranja">🔥 {est.data.racha_dias} días</span>
          )}
          <span className="rounded-full bg-muted px-3 py-1 font-medium">{textoPlan(p)}</span>
        </div>
      </header>

      <section aria-labelledby="sesion-hoy" className="space-y-4 rounded-xl bg-sidebar p-6 text-white">
        <h2 id="sesion-hoy" className="text-lg font-bold">
          Tu sesión recomendada de hoy
        </h2>
        {est.isLoading && <Skeleton className="h-16 w-full bg-white/10" />}
        {est.error && <p role="alert">{mensajeDeError(est.error)}</p>}
        {est.data && (
          <div className="space-y-3">
            <p className="text-sm text-white/70">Respondidas hoy</p>
            <p className="text-3xl font-extrabold tabular-nums">
              {est.data.respondidas_hoy} / {est.data.meta_diaria}
            </p>
            <div
              role="progressbar"
              aria-label="Meta diaria"
              aria-valuemin={0}
              aria-valuemax={est.data.meta_diaria}
              aria-valuenow={Math.min(est.data.respondidas_hoy, est.data.meta_diaria)}
              className="h-2 overflow-hidden rounded-full bg-white/15"
            >
              <div
                className="h-full bg-primary"
                style={{ width: `${Math.min(100, (est.data.respondidas_hoy / Math.max(1, est.data.meta_diaria)) * 100)}%` }}
              />
            </div>
            {est.data.materia_recomendada_nombre && (
              <p className="text-sm">
                Te recomendamos reforzar <strong>{est.data.materia_recomendada_nombre}</strong>.
              </p>
            )}
            {est.data.dias_para_examen != null && (
              <p className="text-sm text-white/70">Faltan {est.data.dias_para_examen} días para tu examen.</p>
            )}
          </div>
        )}
        <Button asChild size="lg">
          <Link href="/para-ti">Abrir feed de hoy</Link>
        </Button>
      </section>

      <nav aria-label="Accesos rápidos" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {ACCESOS.map((a) => (
          <Link
            key={a.href}
            href={a.href}
            className="flex min-h-20 flex-col items-center justify-center gap-2 rounded-xl border bg-card p-3 text-center text-sm font-semibold hover:border-primary"
          >
            <a.icono className="size-5 text-primary" aria-hidden />
            {a.texto}
          </Link>
        ))}
      </nav>

      {esFree && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/30 bg-primary/5 p-5">
          <p className="font-medium">Practica sin límites con todas las preguntas del banco.</p>
          <Button asChild>
            <Link href="/suscripcion">Hazte Pro</Link>
          </Button>
        </section>
      )}
    </div>
  );
}
