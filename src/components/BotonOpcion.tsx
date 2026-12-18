import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type EstadoOpcion = "normal" | "seleccionada" | "correcta" | "incorrecta" | "deshabilitada";
export const LETRAS = ["A", "B", "C", "D", "E"] as const;

const COLOR: Record<string, string> = {
  A: "bg-opcion-a",
  B: "bg-opcion-b",
  C: "bg-opcion-c",
  D: "bg-opcion-d",
  E: "bg-opcion-e",
};

/**
 * Opción de respuesta (hoja OptionButton de Stitch). Siempre conserva su color A–E y su letra.
 * - `seleccionada` (diagnóstico y simulacro, antes de calificar): la letra pasa a un círculo blanco sólido.
 * - `correcta` / `incorrecta` (práctica, ya calificada): círculo blanco a la derecha con ✓ verde o ✕ roja.
 * - `deshabilitada`: el resto de opciones tras calificar, atenuadas.
 * `ocupada` = la respuesta va en camino: bloquea clics y lo anuncia con aria-busy.
 */
export function BotonOpcion({
  letra,
  texto,
  estado = "normal",
  ocupada = false,
  onClick,
}: {
  letra: string;
  texto: string;
  estado?: EstadoOpcion;
  ocupada?: boolean;
  onClick?: () => void;
}) {
  const respondida = estado === "correcta" || estado === "incorrecta" || estado === "deshabilitada";
  const elegida = estado === "seleccionada";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={respondida || ocupada || !onClick}
      aria-pressed={elegida}
      aria-busy={ocupada || undefined}
      data-estado={estado}
      className={cn(
        "flex min-h-14 w-full items-center gap-3 rounded-tarjeta p-3.5 text-left text-white transition-[transform,opacity,filter] duration-150 ease-entrada",
        COLOR[letra] ?? "bg-opcion-e",
        "enabled:hover:brightness-110 enabled:active:scale-[0.99]",
        "focus-visible:ring-4 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none",
        estado === "deshabilitada" && "opacity-60",
        !onClick && estado === "normal" && "cursor-default",
      )}
    >
      <span
        data-letra-elegida={elegida || undefined}
        className={cn(
          "flex size-8 shrink-0 items-center justify-center text-label-lg transition-[background-color,color,border-radius] duration-150 ease-entrada",
          elegida
            ? "rounded-full bg-white text-letra-elegida ring-2 ring-white/60"
            : "rounded-chip bg-white/20",
        )}
      >
        {letra}
      </span>
      <span className="flex-1 text-title-md-mobile md:text-title-md">{texto}</span>
      {(estado === "correcta" || estado === "incorrecta") && (
        <span
          role="img"
          aria-label={estado === "correcta" ? "Correcta" : "Incorrecta"}
          className="ml-auto flex size-9 shrink-0 items-center justify-center rounded-full bg-white shadow-reposo"
        >
          {estado === "correcta" ? (
            <Check aria-hidden strokeWidth={3} className="size-5 text-exito" />
          ) : (
            <X aria-hidden strokeWidth={3} className="size-5 text-error" />
          )}
        </span>
      )}
    </button>
  );
}
