import { Check } from "lucide-react";
import { Tarjeta } from "@/components/base/Tarjeta";
import { cn } from "@/lib/utils";

export type Calificacion = "no_se" | "dificil" | "domino";

/** Mensaje tras calificar, con el intervalo que devuelve el servidor (nunca fijo). */
export function textoProximaRevision(dias: number): string {
  if (dias <= 0) return "¡Anotado! La volverás a ver hoy.";
  if (dias === 1) return "¡Anotado! La volverás a ver mañana.";
  return `¡Anotado! La volverás a ver en ${dias} días.`;
}

const CALIFICACIONES: { valor: Calificacion; texto: string; clase: string }[] = [
  { valor: "no_se", texto: "No lo sabía", clase: "border-error/40 bg-error-superficie" },
  { valor: "dificil", texto: "Me costó", clase: "border-naranja/40 bg-naranja-superficie" },
  { valor: "domino", texto: "Lo domino", clase: "border-exito/40 bg-exito-superficie" },
];

/**
 * Flashcard "Memorizar" de 3 estados (hoja Flashcard de Stitch):
 * frente → volteada (tocar o Espacio) → calificada.
 */
export function Flashcard({
  materia,
  anverso,
  reverso,
  explicacion,
  volteada,
  calificada = null,
  onVoltear,
  onCalificar,
  onVolverAVoltear,
}: {
  materia: string;
  anverso: string;
  reverso?: string | null;
  explicacion?: string | null;
  volteada: boolean;
  calificada?: { intervaloDias: number } | null;
  onVoltear: () => void;
  onCalificar?: (c: Calificacion) => void;
  onVolverAVoltear?: () => void;
}) {
  return (
    <Tarjeta className="flex flex-col gap-gutter-md p-gutter-md md:p-gutter-lg">
      <span className="mx-auto w-fit rounded-full bg-hero px-3 py-1 text-center text-label-xs text-cromo uppercase dark:text-primario-texto">
        {materia} · Memorizar
      </span>
      <button
        type="button"
        onClick={onVoltear}
        aria-label={volteada ? "Ver la pregunta" : "Voltear tarjeta"}
        className="rounded-chip focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      >
        <div
          key={volteada ? "reverso" : "anverso"}
          className={cn(
            "flex animate-voltear flex-col gap-gutter-sm",
            volteada ? "text-left" : "min-h-48 items-center justify-center gap-gutter-md text-center",
          )}
        >
          {volteada ? (
            <>
              <p className="text-headline-lg-mobile text-foreground">{reverso ?? "…"}</p>
              {explicacion && (
                <p className="max-w-[65ch] text-body-md-mobile text-muted-foreground">{explicacion}</p>
              )}
            </>
          ) : (
            <>
              <p className="max-w-[65ch] text-title-lg-mobile text-pretty text-foreground md:text-title-lg">{anverso}</p>
              <p className="text-label-sm text-muted-foreground">Toca o pulsa Espacio para ver la respuesta</p>
            </>
          )}
        </div>
      </button>
      {volteada && calificada && (
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-label-sm text-exito">
            <Check aria-hidden className="size-4" />
            {textoProximaRevision(calificada.intervaloDias)}
          </p>
          {onVolverAVoltear && (
            <button
              type="button"
              onClick={onVolverAVoltear}
              className="min-h-12 px-3 text-label-sm text-primario-texto underline"
            >
              Voltear
            </button>
          )}
        </div>
      )}
      {volteada && !calificada && onCalificar && (
        <div className="grid grid-cols-3 gap-gutter-sm">
          {CALIFICACIONES.map((c) => (
            <button
              key={c.valor}
              type="button"
              onClick={() => onCalificar(c.valor)}
              className={cn(
                "min-h-12 rounded-full border px-2 text-label-sm font-semibold text-foreground transition-transform duration-150 ease-entrada active:scale-[0.98]",
                c.clase,
              )}
            >
              {c.texto}
            </button>
          ))}
        </div>
      )}
    </Tarjeta>
  );
}
