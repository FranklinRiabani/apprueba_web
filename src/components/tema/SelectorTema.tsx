"use client";

import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useId, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const sinSuscripcion = () => () => {};

const OPCIONES: { valor: "light" | "dark" | "system"; nombre: string; Icono: LucideIcon }[] = [
  { valor: "light", nombre: "Claro", Icono: Sun },
  { valor: "dark", nombre: "Grafito Neutro", Icono: Moon },
  { valor: "system", nombre: "Sistema", Icono: Monitor },
];

/** Elige Claro, Grafito Neutro o Sistema; se aplica al instante y se guarda en `apprueba-tema`. */
export function SelectorTema({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const titulo = useId();
  // El tema guardado solo se conoce en el cliente: sin selección hasta montar.
  const montado = useSyncExternalStore(sinSuscripcion, () => true, () => false);
  const actual = montado ? (theme ?? "system") : null;

  return (
    <div className={cn("flex flex-col gap-gutter-sm", className)}>
      <h2 id={titulo} className="text-headline-md-mobile lg:text-headline-md">
        Tema
      </h2>
      <div role="radiogroup" aria-labelledby={titulo} className="grid grid-cols-3 gap-gutter-xs">
        {OPCIONES.map(({ valor, nombre, Icono }) => {
          const activo = actual === valor;
          return (
            <label
              key={valor}
              className={cn(
                "flex min-h-12 cursor-pointer flex-col items-center justify-center gap-1 rounded-tarjeta border-2 p-gutter-sm text-center text-label-sm transition-colors duration-150 ease-entrada has-focus-visible:ring-2 has-focus-visible:ring-primary",
                activo ? "border-primary bg-hero text-primario-texto" : "border-border bg-card hover:border-primary/50",
              )}
            >
              <input
                type="radio"
                name="tema"
                value={valor}
                aria-label={nombre}
                checked={activo}
                onChange={() => setTheme(valor)}
                className="sr-only"
              />
              <Icono aria-hidden className="size-5" />
              <span aria-hidden>{nombre}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}
