"use client";

import { BarChart3, Home, ShieldCheck, Sparkles, Timer } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export const ENLACES_ESTUDIANTE = [
  { href: "/inicio", texto: "Inicio", icono: Home },
  { href: "/para-ti", texto: "Para ti", icono: Sparkles },
  { href: "/simulacro", texto: "Simulacro", icono: Timer },
  { href: "/estadisticas", texto: "Estadísticas", icono: BarChart3 },
] as const;

function activo(ruta: string, href: string) {
  return ruta === href || ruta.startsWith(`${href}/`);
}

/** Barra lateral (≥1024 px). */
export function NavLateral({ esAdmin }: { esAdmin: boolean }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Navegación principal" className="flex flex-col gap-1">
      {ENLACES_ESTUDIANTE.map((e) => (
        <Link
          key={e.href}
          href={e.href}
          aria-current={activo(ruta, e.href) ? "page" : undefined}
          className={cn(
            "flex min-h-11 items-center gap-3 rounded-boton px-3 text-sm font-medium text-white/80 hover:bg-sidebar-accent hover:text-white",
            activo(ruta, e.href) && "bg-sidebar-accent text-white",
          )}
        >
          <e.icono className="size-4" aria-hidden />
          {e.texto}
        </Link>
      ))}
      {esAdmin && (
        <Link
          href="/admin"
          className="mt-4 flex min-h-11 items-center gap-3 rounded-boton px-3 text-sm font-medium text-white/80 hover:bg-sidebar-accent hover:text-white"
        >
          <ShieldCheck className="size-4" aria-hidden />
          Panel admin
        </Link>
      )}
    </nav>
  );
}

/** Barra inferior fija en móvil. */
export function NavInferior() {
  const ruta = usePathname();
  return (
    <nav
      aria-label="Navegación inferior"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 bg-[#0D1B3E] pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {ENLACES_ESTUDIANTE.map((e) => (
        <Link
          key={e.href}
          href={e.href}
          aria-current={activo(ruta, e.href) ? "page" : undefined}
          className={cn(
            "flex min-h-14 flex-col items-center justify-center gap-1 text-xs text-white/70",
            activo(ruta, e.href) && "font-semibold text-white",
          )}
        >
          <e.icono className="size-5" aria-hidden />
          {e.texto}
        </Link>
      ))}
    </nav>
  );
}
