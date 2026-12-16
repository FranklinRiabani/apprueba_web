"use client";

import { BarChart2, ClipboardCheck, Home, PlayCircle, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const ENLACES_ESTUDIANTE = [
  { href: "/inicio", texto: "Inicio", icono: Home },
  { href: "/para-ti", texto: "Para ti", icono: PlayCircle },
  { href: "/simulacro", texto: "Simulacro", icono: ClipboardCheck },
  { href: "/estadisticas", texto: "Estadísticas", icono: BarChart2 },
] as const;

function activo(ruta: string, href: string) {
  return ruta === href || ruta.startsWith(`${href}/`);
}

const ENLACE_LATERAL =
  "flex min-h-12 items-center gap-3 rounded-chip px-3.5 text-label-sm transition-colors duration-150 ease-entrada focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none";

/** Barra lateral (≥1024 px): enlaces principales; el admin va al pie, separado. */
export function NavLateral() {
  const ruta = usePathname();
  return (
    <nav aria-label="Navegación principal" className="flex flex-col gap-1.5">
      {ENLACES_ESTUDIANTE.map((e) => {
        const esActivo = activo(ruta, e.href);
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={esActivo ? "page" : undefined}
            className={cn(
              ENLACE_LATERAL,
              esActivo ? "justify-between bg-primary text-white" : "text-white/80 hover:bg-cromo-hover hover:text-white",
            )}
          >
            <span className="inline-flex items-center gap-3">
              <e.icono className="size-5" aria-hidden />
              {e.texto}
            </span>
            {esActivo && <span aria-hidden className="size-1.5 rounded-full bg-white" />}
          </Link>
        );
      })}
    </nav>
  );
}

/** Enlace al panel admin, al pie de la barra lateral. */
export function EnlaceAdminLateral() {
  return (
    <div className="border-t border-cromo-borde pt-gutter-md">
      <Link href="/admin" className={cn(ENLACE_LATERAL, "text-white/75 hover:bg-cromo-hover hover:text-white")}>
        <ShieldCheck className="size-5" aria-hidden />
        Panel admin
      </Link>
    </div>
  );
}

/** Barra inferior fija en móvil. */
export function NavInferior() {
  const ruta = usePathname();
  return (
    <nav
      aria-label="Navegación inferior"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-cromo-borde bg-cromo pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {ENLACES_ESTUDIANTE.map((e) => {
        const esActivo = activo(ruta, e.href);
        return (
          <Link
            key={e.href}
            href={e.href}
            aria-current={esActivo ? "page" : undefined}
            className={cn(
              "relative flex h-16 flex-col items-center justify-center gap-1 text-label-xs focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset",
              esActivo ? "text-white" : "text-white/70 hover:text-white",
            )}
          >
            {esActivo && <span aria-hidden className="absolute inset-x-4 top-0 h-0.5 rounded-full bg-primary" />}
            <e.icono className={cn("size-5", esActivo && "text-primary")} aria-hidden />
            {e.texto}
          </Link>
        );
      })}
    </nav>
  );
}
