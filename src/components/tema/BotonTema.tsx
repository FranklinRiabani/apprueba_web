"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const sinSuscripcion = () => () => {};

/** Alterna entre modo claro y Grafito Neutro. Área táctil de 48 px. */
export function BotonTema({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  // Evita el desajuste de hidratación: el tema real solo se conoce en el cliente.
  const montado = useSyncExternalStore(sinSuscripcion, () => true, () => false);

  if (!montado) return <span aria-hidden className={cn("inline-block size-12", className)} />;

  const oscuro = resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(oscuro ? "light" : "dark")}
      aria-label={oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      className={cn(
        "inline-flex size-12 items-center justify-center rounded-full transition-colors duration-150 ease-entrada hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
        className,
      )}
    >
      {oscuro ? <Sun className="size-5 text-naranja" /> : <Moon className="size-5 text-primary" />}
    </button>
  );
}
