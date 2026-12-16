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
  onResponder,
}: {
  materia: string;
  enunciado: string;
  opciones: string[];
  seleccion?: number;
  resultado?: ResultadoPregunta;
  ocupada?: boolean;
  modo?: "examen" | "feed";
  onResponder?: (i: number) => void;
}) {
  return (
    <Tarjeta className={cn("flex flex-col gap-gutter-md p-gutter-md md:p-gutter-lg", modo === "feed" && "dark:shadow-none")}>
      <header className="flex flex-wrap items-center gap-2">
        <Chip variante="materia">{materia}</Chip>
        {modo === "feed" && (
          <span className="inline-flex items-center rounded-full border border-border bg-card px-2.5 py-0.5 text-label-xs text-foreground">
            Selección
          </span>
        )}
      </header>
      <h2 className="max-w-[65ch] text-title-lg-mobile text-pretty text-foreground md:text-title-lg">{enunciado}</h2>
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
    </Tarjeta>
  );
}
