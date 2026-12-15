"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  CreditCard,
  FileUp,
  KeyRound,
  LayoutDashboard,
  MessageSquareWarning,
  Tags,
  Users,
  GraduationCap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useResumen } from "./dashboard/useResumen";

const ENLACES = [
  { href: "/admin", texto: "Dashboard", icono: LayoutDashboard },
  { href: "/admin/suscripciones", texto: "Suscripciones", icono: CreditCard, badge: "suscripciones" },
  { href: "/admin/codigos", texto: "Códigos", icono: KeyRound },
  { href: "/admin/planes", texto: "Planes", icono: Tags },
  { href: "/admin/comentarios", texto: "Comentarios", icono: MessageSquareWarning, badge: "comentarios" },
  { href: "/admin/preguntas", texto: "Preguntas", icono: BookOpen },
  { href: "/admin/importar", texto: "Importar", icono: FileUp },
  { href: "/admin/usuarios", texto: "Usuarios", icono: Users },
  { href: "/admin/actividad", texto: "Actividad", icono: ClipboardList },
] as const;

export function NavAdmin({ onNavegar }: { onNavegar?: () => void }) {
  const ruta = usePathname();
  const { data: resumen } = useResumen();
  const badges: Record<string, number> = {
    suscripciones: resumen?.suscripciones_pendientes ?? 0,
    comentarios: resumen?.comentarios_reportados_pendientes ?? 0,
  };
  return (
    <nav aria-label="Panel admin" className="flex flex-col gap-1">
      {ENLACES.map((e) => {
        const activo = e.href === "/admin" ? ruta === "/admin" : ruta.startsWith(e.href);
        const cuenta = "badge" in e ? badges[e.badge] : 0;
        const Icono = e.icono;
        return (
          <Link
            key={e.href}
            href={e.href}
            onClick={onNavegar}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-boton px-3 text-sm font-medium text-white/80 hover:bg-sidebar-accent hover:text-white",
              activo && "bg-sidebar-accent text-white",
            )}
          >
            <Icono className="size-4" aria-hidden />
            <span className="flex-1">{e.texto}</span>
            {cuenta > 0 && (
              <span className="rounded-full bg-naranja px-2 py-0.5 text-xs font-bold text-white">{cuenta}</span>
            )}
          </Link>
        );
      })}
      <Link
        href="/inicio"
        onClick={onNavegar}
        className="mt-4 flex min-h-11 items-center gap-3 rounded-boton px-3 text-sm font-medium text-white/80 hover:bg-sidebar-accent hover:text-white"
      >
        <GraduationCap className="size-4" aria-hidden />
        Ir a mi estudio
      </Link>
    </nav>
  );
}
