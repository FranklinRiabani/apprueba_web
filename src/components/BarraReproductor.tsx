import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

/** Barra oscura del reproductor de evaluación (hoja Timer de Stitch): ← Salir, título y reloj. */
export function BarraReproductor({
  titulo,
  onSalir,
  reloj,
}: {
  titulo: string;
  onSalir: () => void;
  reloj: ReactNode;
}) {
  return (
    <div className="grid h-16 grid-cols-[1fr_auto_1fr] items-center rounded-tarjeta bg-cromo px-2 text-white">
      <button
        type="button"
        onClick={onSalir}
        className="inline-flex min-h-12 w-fit items-center gap-1 rounded-full px-3 text-label-sm font-semibold hover:bg-cromo-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      >
        <ArrowLeft aria-hidden className="size-4" />
        Salir
      </button>
      <p className="truncate text-center text-title-md">{titulo}</p>
      <div className="flex justify-end pr-2">{reloj}</div>
    </div>
  );
}
