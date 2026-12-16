import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { BotonTema } from "@/components/tema/BotonTema";

/**
 * Barra oscura del reproductor de evaluación (S2/S9 de Stitch): cabecera fija de borde a borde con
 * ← Salir, título, reloj y cambio de tema; el contenido interior se alinea a 720 px.
 */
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
    <header className="sticky top-0 z-20 flex h-16 items-center justify-center bg-cromo px-page-margin text-white shadow-sm lg:px-gutter-lg">
      <div className="flex w-full max-w-[720px] items-center justify-between gap-gutter-sm lg:gap-gutter-md">
        <button
          type="button"
          onClick={onSalir}
          className="-ml-2 inline-flex min-h-12 items-center gap-1.5 rounded-chip px-2 text-label-sm hover:bg-cromo-hover focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-cromo focus-visible:outline-none lg:-ml-3 lg:gap-2 lg:px-3"
        >
          <ArrowLeft aria-hidden className="size-5" />
          Salir
        </button>
        <h1 className="truncate text-headline-md-mobile lg:text-headline-md">{titulo}</h1>
        <div className="flex items-center gap-2 lg:gap-3">
          <div className="text-label-sm text-white/90 lg:text-label-lg [&_svg]:text-primary">{reloj}</div>
          <BotonTema className="border border-white/15 bg-cromo-hover/80 hover:bg-cromo-hover" />
        </div>
      </div>
    </header>
  );
}
