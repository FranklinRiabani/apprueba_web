"use client";

import { Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Logo } from "@/components/marca/Logo";
import { BotonTema } from "@/components/tema/BotonTema";
import { Skeleton } from "@/components/ui/skeleton";
import { usePerfil } from "@/features/perfil/usePerfil";
import { resolverAcceso } from "@/lib/acceso";
import { mensajeDeError } from "@/lib/api/errores";
import { EnlaceAdminLateral, NavInferior, NavLateral } from "./NavEstudiante";

const ICONO_CROMO =
  "flex size-12 items-center justify-center rounded-full text-white hover:bg-cromo-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none";
const ICONO_CLARO =
  "flex size-12 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-reposo hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none";

function Marca({ className }: { className?: string }) {
  return (
    <Link href="/inicio" aria-label="Ir al inicio" className="inline-flex items-center">
      <Logo sobreOscuro className={className} />
    </Link>
  );
}

function Esqueleto() {
  return (
    <div className="space-y-4 p-8" aria-busy="true">
      <Skeleton className="h-8 w-60" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export function EnvolturaEstudiante({ children }: { children: React.ReactNode }) {
  const ruta = usePathname();
  const router = useRouter();
  const { data: perfil, isLoading, error } = usePerfil();
  const destino = perfil
    ? resolverAcceso(ruta, { haySesion: true, onboardingCompletado: perfil.onboarding_completado, esAdmin: perfil.es_admin })
    : null;

  useEffect(() => {
    if (destino) router.replace(destino);
    // El router simulado/real puede cambiar de identidad por render; solo importa el destino.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destino]);

  if (isLoading || destino) return <Esqueleto />;
  if (error || !perfil) {
    return <p className="p-8 text-center">{error ? mensajeDeError(error) : "No pudimos cargar tu perfil."} Recarga la página.</p>;
  }

  // El onboarding y el simulacro en curso van a pantalla completa, sin navegación (S5 y S9 de Stitch).
  if (ruta.startsWith("/onboarding") || ruta.startsWith("/simulacro/sesion")) {
    return <main className="min-h-dvh bg-gradient-to-b from-hero via-background to-secondary">{children}</main>;
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden bg-cromo p-gutter-md text-white lg:block">
        <div className="sticky top-gutter-md flex min-h-[calc(100dvh-2rem)] flex-col justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-lg">
            <div className="px-2 py-2">
              <Marca />
            </div>
            <NavLateral />
          </div>
          {perfil.es_admin && <EnlaceAdminLateral />}
        </div>
      </aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-cromo-borde bg-cromo px-page-margin text-white lg:hidden">
        <Marca className="h-7" />
        <div className="-mr-2 flex items-center">
          <BotonTema className="hover:bg-cromo-hover" />
          {perfil.es_admin && (
            <Link href="/admin" className={ICONO_CROMO} aria-label="Panel admin">
              <ShieldCheck className="size-5" aria-hidden />
            </Link>
          )}
          <Link href="/ajustes" className={ICONO_CROMO} aria-label="Ajustes">
            <Settings className="size-5" aria-hidden />
          </Link>
        </div>
      </header>
      <div className="min-w-0">
        <header className="hidden h-16 items-center justify-end gap-3 px-gutter-xl lg:flex">
          <BotonTema className="border border-border bg-card shadow-reposo hover:bg-muted [&_svg.text-primary]:text-cromo dark:[&_svg.text-primary]:text-primario-texto" />
          <Link href="/ajustes" className={ICONO_CLARO} aria-label="Ajustes">
            <Settings className="size-5" aria-hidden />
          </Link>
        </header>
        <main className="min-w-0 p-page-margin pb-24 md:p-gutter-xl lg:pt-0 lg:pb-gutter-xl">{children}</main>
      </div>
      <NavInferior />
    </div>
  );
}
