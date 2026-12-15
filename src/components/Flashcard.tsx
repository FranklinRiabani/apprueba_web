import { Button } from "@/components/ui/button";

export type Calificacion = "no_se" | "dificil" | "domino";

export function Flashcard({
  materia,
  anverso,
  reverso,
  explicacion,
  volteada,
  onVoltear,
  onCalificar,
}: {
  materia: string;
  anverso: string;
  reverso?: string | null;
  explicacion?: string | null;
  volteada: boolean;
  onVoltear: () => void;
  onCalificar?: (c: Calificacion) => void;
}) {
  return (
    <article className="flex flex-col gap-4 rounded-tarjeta bg-card p-5 shadow-md">
      <span className="w-fit rounded-full bg-accent px-3 py-1 text-xs font-bold uppercase tracking-wide text-naranja">
        {materia} · Memorizar
      </span>
      <button
        type="button"
        onClick={onVoltear}
        aria-label={volteada ? "Ver la pregunta" : "Voltear tarjeta"}
        className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-border bg-background p-5 text-center"
      >
        {volteada ? (
          <>
            <p className="text-lg font-bold">{reverso ?? "…"}</p>
            {explicacion && <p className="text-sm text-muted-foreground">{explicacion}</p>}
          </>
        ) : (
          <>
            <p className="text-lg font-bold">{anverso}</p>
            <p className="text-xs text-muted-foreground">Toca o pulsa Espacio para ver la respuesta</p>
          </>
        )}
      </button>
      {volteada && onCalificar && (
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" className="h-12 border-error text-error" onClick={() => onCalificar("no_se")}>
            No lo sabía
          </Button>
          <Button variant="outline" className="h-12 border-naranja text-naranja" onClick={() => onCalificar("dificil")}>
            Me costó
          </Button>
          <Button variant="outline" className="h-12 border-exito text-exito" onClick={() => onCalificar("domino")}>
            Lo domino
          </Button>
        </div>
      )}
    </article>
  );
}
