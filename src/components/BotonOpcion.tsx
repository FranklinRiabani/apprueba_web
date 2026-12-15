import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type EstadoOpcion = "normal" | "seleccionada" | "correcta" | "incorrecta" | "deshabilitada";
export const LETRAS = ["A", "B", "C", "D", "E"] as const;

const COLOR: Record<string, string> = {
  A: "bg-opcion-a",
  B: "bg-opcion-b",
  C: "bg-opcion-c",
  D: "bg-opcion-d",
  E: "bg-primary-dark",
};

export function BotonOpcion({
  letra,
  texto,
  estado = "normal",
  onClick,
}: {
  letra: string;
  texto: string;
  estado?: EstadoOpcion;
  onClick?: () => void;
}) {
  const respondida = estado === "correcta" || estado === "incorrecta" || estado === "deshabilitada";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={respondida || !onClick}
      aria-pressed={estado === "seleccionada"}
      data-estado={estado}
      className={cn(
        "flex min-h-14 w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-[15px] font-semibold text-white shadow-sm transition",
        COLOR[letra] ?? "bg-primary-dark",
        "enabled:hover:brightness-110 enabled:active:scale-[0.99]",
        estado === "seleccionada" && "ring-4 ring-primary-dark/40",
        estado === "correcta" && "bg-exito ring-4 ring-exito/30",
        estado === "incorrecta" && "bg-error ring-4 ring-error/30",
        estado === "deshabilitada" && "opacity-45",
        !onClick && estado === "normal" && "cursor-default",
      )}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/25 text-sm font-extrabold">
        {estado === "correcta" ? <Check className="size-4" aria-label="Correcta" /> : estado === "incorrecta" ? <X className="size-4" aria-label="Incorrecta" /> : letra}
      </span>
      <span className="flex-1">{texto}</span>
    </button>
  );
}
