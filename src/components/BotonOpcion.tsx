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
 * Opción de respuesta (hoja OptionButton de Stitch). Tras responder, la letra se
 * reemplaza por ✓ (correcta, verde) o ✗ (elegida errada, rojo); el resto se atenúa.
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
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={respondida || ocupada || !onClick}
      aria-pressed={estado === "seleccionada"}
      aria-busy={ocupada || undefined}
      data-estado={estado}
      className={cn(
        "flex min-h-14 w-full items-center gap-3 rounded-tarjeta p-3.5 text-left text-white transition-[transform,opacity,background-color] duration-150 ease-entrada",
        estado === "correcta" ? "bg-exito" : estado === "incorrecta" ? "bg-error" : (COLOR[letra] ?? "bg-opcion-e"),
        "enabled:hover:brightness-110 enabled:active:scale-[0.99]",
        estado === "seleccionada" && "ring-4 ring-foreground/30",
        estado === "deshabilitada" && "opacity-45",
        !onClick && estado === "normal" && "cursor-default",
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-chip bg-white/20 text-label-lg">
        {estado === "correcta" ? (
          <Check className="size-5" aria-label="Correcta" />
        ) : estado === "incorrecta" ? (
          <X className="size-5" aria-label="Incorrecta" />
        ) : (
          letra
        )}
      </span>
      <span className="flex-1 text-title-md-mobile md:text-title-md">{texto}</span>
    </button>
  );
}
