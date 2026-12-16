import type { LucideIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type PropsChip = {
  variante: "materia" | "accion" | "seleccionable";
  seleccionado?: boolean;
  icono?: LucideIcon;
} & ComponentProps<"button">;

/**
 * Chips del sistema. `materia` es una etiqueta (no interactiva) en mayúsculas;
 * `accion` y `seleccionable` son botones de 36 px de alto (el área táctil la completa su contenedor).
 */
export function Chip({ variante, seleccionado = false, icono: Icono, className, children, ...props }: PropsChip) {
  if (variante === "materia") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-chip text-label-xs text-primario-texto uppercase",
          className,
        )}
      >
        <span aria-hidden className="size-1.5 rounded-full bg-primary" />
        {children}
      </span>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={variante === "seleccionable" ? seleccionado : undefined}
      className={cn(
        "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-4 text-label-sm whitespace-nowrap transition-colors duration-150 ease-entrada focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-50",
        seleccionado
          ? "border-primary bg-primary text-white"
          : "border-border bg-card text-foreground hover:bg-muted",
        className,
      )}
      {...props}
    >
      {Icono && <Icono aria-hidden className="size-4" />}
      {children}
    </button>
  );
}
