"use client";

import { useQuery } from "@tanstack/react-query";
import { BookOpen, Layers, Scale } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { BotonGoogle } from "@/features/perfil/BotonGoogle";
import { useSesion } from "@/features/perfil/usePerfil";
import { api, desenvolver } from "@/lib/api/cliente";
import { formatoEntero } from "@/lib/formato";

const AVISOS: Record<string, string> = {
  expirada: "Tu sesión expiró, vuelve a ingresar con Google",
};

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`text-2xl font-extrabold tracking-tight ${className}`}>
      <span className="text-naranja">APP</span>rueba
    </span>
  );
}

export function Landing() {
  const params = useSearchParams();
  const { sesion } = useSesion();
  const aviso =
    AVISOS[params.get("sesion") ?? ""] ?? (params.get("error") === "login" ? "No pudimos iniciar sesión. Intenta de nuevo." : null);
  const materias = useQuery({
    queryKey: ["materias"],
    queryFn: async () => desenvolver(await api.GET("/v1/materias")),
    staleTime: 10 * 60_000,
  });

  return (
    <div className="min-h-dvh bg-background">
      <section className="relative overflow-hidden bg-primary-dark text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <Wordmark />
          {!sesion && <BotonGoogle siguiente="/inicio" texto="Iniciar sesión" className="h-10 text-sm text-primary-dark" />}
        </div>
        {aviso && (
          <div className="mx-auto max-w-5xl px-5">
            <p role="status" className="rounded-xl bg-white/10 px-4 py-3 text-sm">
              {aviso}
            </p>
          </div>
        )}
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-6 px-5 pb-16 pt-10 text-center">
          <span className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-widest">
            Facultad de Derecho — UMSS
          </span>
          <h1 className="max-w-2xl text-4xl font-extrabold leading-tight sm:text-5xl">
            Practica, Estudia, <span className="text-naranja">Aprueba</span>
          </h1>
          <p className="max-w-xl text-white/80">
            Prepárate para el examen de ingreso con preguntas tipo examen, flashcards y simulacros cronometrados.
          </p>
          <div className="flex w-full max-w-sm flex-col items-center gap-2">
            <Link
              href="/diagnostico"
              className="flex h-14 w-full items-center justify-center rounded-boton bg-naranja px-6 text-base font-extrabold tracking-wide text-white shadow-lg transition hover:brightness-110"
            >
              PRUEBA TUS CONOCIMIENTOS
            </Link>
            <p className="text-sm text-white/70">Diagnóstico gratis de 10 preguntas · Sin registro</p>
            {sesion && (
              <Link href="/inicio" className="mt-2 text-sm font-semibold text-white underline-offset-4 hover:underline">
                Ir a mi estudio
              </Link>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl space-y-4 px-5 py-12">
        <h2 className="text-2xl font-bold text-primary-dark">Materias disponibles</h2>
        {materias.isLoading && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        )}
        {materias.data && (
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {materias.data.materias.map((m) => (
              <li key={m.id} className="flex items-start gap-3 rounded-2xl bg-primary p-5 text-white shadow-md">
                <Scale className="mt-0.5 size-6 shrink-0 opacity-80" aria-hidden />
                <div className="space-y-1">
                  <p className="font-bold leading-snug">{m.nombre}</p>
                  <p className="flex flex-wrap gap-x-3 text-xs text-white/80">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="size-3.5" aria-hidden /> {formatoEntero(m.total_multiple)} preguntas
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Layers className="size-3.5" aria-hidden /> {formatoEntero(m.total_flashcard)} flashcards
                    </span>
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
        {materias.error && <p className="text-muted-foreground">No pudimos cargar las materias ahora.</p>}
      </section>
    </div>
  );
}
