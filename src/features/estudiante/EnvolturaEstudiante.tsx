"use client";

import { Settings, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePerfil } from "@/features/perfil/usePerfil";
import { resolverAcceso } from "@/lib/acceso";
import { mensajeDeError } from "@/lib/api/errores";
import { NavInferior, NavLateral } from "./NavEstudiante";

function Marca() {
  return (
    <Link href="/inicio" className="text-xl font-extrabold text-white">
      APP<span className="text-primary">rueba</span>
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

  // El onboarding va a pantalla completa, sin navegación.
  if (ruta.startsWith("/onboarding")) return <main className="min-h-dvh p-4 md:p-10">{children}</main>;

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden bg-sidebar p-4 lg:block">
        <div className="sticky top-4 space-y-6">
          <div className="px-3">
            <Marca />
          </div>
          <NavLateral esAdmin={perfil.es_admin} />
          <Link
            href="/ajustes"
            className="flex min-h-11 items-center gap-3 rounded-boton px-3 text-sm font-medium text-white/80 hover:bg-sidebar-accent hover:text-white"
          >
            <Settings className="size-4" aria-hidden />
            Ajustes
          </Link>
        </div>
      </aside>
      <header className="flex items-center justify-between bg-sidebar px-4 py-3 lg:hidden">
        <Marca />
        <div className="flex items-center gap-1">
          {perfil.es_admin && (
            <Link href="/admin" className="flex size-11 items-center justify-center text-white" aria-label="Panel admin">
              <ShieldCheck className="size-5" aria-hidden />
            </Link>
          )}
          <Link href="/ajustes" className="flex size-11 items-center justify-center text-white" aria-label="Ajustes">
            <Settings className="size-5" aria-hidden />
          </Link>
        </div>
      </header>
      <main className="min-w-0 p-4 pb-24 md:p-8 lg:pb-8">{children}</main>
      <NavInferior />
    </div>
  );
}
