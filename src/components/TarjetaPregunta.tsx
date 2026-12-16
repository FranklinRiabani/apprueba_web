import { Chip } from "@/components/base/Chip";
import { Tarjeta } from "@/components/base/Tarjeta";
import { cn } from "@/lib/utils";
import { BotonOpcion, LETRAS, type EstadoOpcion } from "./BotonOpcion";

export type ResultadoPregunta = { indiceCorrecto: number; explicacion: string; esCorrecta: boolean };

function estadoDe(i: number, seleccion: number | undefined, resultado: ResultadoPregunta | undefined): EstadoOpcion {
  if (resultado) {
    if (i === resultado.indiceCorrecto) return "correcta";
    if (i === seleccion) return "incorrecta";
    return "deshabilitada";
  }
  return i === seleccion ? "seleccionada" : "normal";
}

/** Tarjeta de pregunta de selección múltiple (hoja QuestionCard de Stitch). */
export function TarjetaPregunta({
  materia,
  enunciado,
  opciones,
  seleccion,
  resultado,
  ocupada = false,
  modo = "examen",
  aviso,
  onResponder,
}: {
  materia: string;
  enunciado: string;
  opciones: string[];
  seleccion?: number;
  resultado?: ResultadoPregunta;
  ocupada?: boolean;
  modo?: "examen" | "feed";
  /** Texto discreto a la derecha de la materia (p. ej. "Sin pistas" en el simulacro). */
  aviso?: string;
  onResponder?: (i: number) => void;
}) {
  const enFeed = modo === "feed";
  const contenido = (
    <>
      <header
        className={cn(
          "flex flex-wrap items-center gap-2",
          enFeed && "justify-between gap-1.5 border-b border-border pb-gutter-xs md:pb-gutter-sm",
          aviso && "justify-between",
        )}
      >
        <Chip variante="materia">{materia}</Chip>
        {aviso && <span className="text-label-xs tracking-wider text-muted-foreground uppercase">{aviso}</span>}
        {enFeed && (
          <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-0.5 text-label-xs text-foreground shadow-reposo md:px-3 md:py-1">
            Selección
          </span>
        )}
      </header>
      <h2 className={cn("max-w-[65ch] text-title-lg-mobile text-pretty text-foreground md:text-title-lg", enFeed && "py-gutter-xs md:py-0")}>
        {enunciado}
      </h2>
      <div className="flex flex-col gap-gutter-sm" role="group" aria-label="Opciones de respuesta">
        {opciones.map((o, i) => (
          <BotonOpcion
            key={i}
            letra={LETRAS[i] ?? String(i + 1)}
            texto={o}
            estado={estadoDe(i, seleccion, resultado)}
            ocupada={ocupada}
            onClick={onResponder && !resultado ? () => onResponder(i) : undefined}
          />
        ))}
      </div>
      {resultado && (
        <div
          role="status"
          className={cn(
            "rounded-tarjeta border p-gutter-md",
            resultado.esCorrecta ? "border-exito/30 bg-exito-superficie" : "border-naranja/40 bg-naranja-superficie",
          )}
        >
          <p className={cn("text-title-md", resultado.esCorrecta ? "text-exito" : "text-naranja")}>
            {resultado.esCorrecta ? "¡Correcto! 🎉" : "Casi. Esta es la clave:"}
          </p>
          <p className="mt-1 max-w-[65ch] text-body-md-mobile text-foreground md:text-body-md">{resultado.explicacion}</p>
        </div>
      )}
    </>
  );
  // En el feed la pregunta va sobre el fondo de la pantalla (S7), sin tarjeta.
  if (enFeed) return <div className="flex flex-col gap-gutter-sm md:gap-gutter-md">{contenido}</div>;
  return <Tarjeta className="flex flex-col gap-gutter-md p-gutter-md md:p-gutter-lg">{contenido}</Tarjeta>;
}
