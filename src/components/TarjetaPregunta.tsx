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

export function TarjetaPregunta({
  materia,
  enunciado,
  opciones,
  seleccion,
  resultado,
  onResponder,
}: {
  materia: string;
  enunciado: string;
  opciones: string[];
  seleccion?: number;
  resultado?: ResultadoPregunta;
  onResponder?: (i: number) => void;
}) {
  return (
    <article className="flex flex-col gap-4 rounded-tarjeta bg-card p-5 shadow-md">
      <span className="w-fit rounded-full bg-secondary px-3 py-1 text-xs font-bold uppercase tracking-wide text-secondary-foreground">
        {materia}
      </span>
      <h2 className="text-lg font-bold leading-snug text-foreground">{enunciado}</h2>
      <div className="flex flex-col gap-2.5">
        {opciones.map((o, i) => (
          <BotonOpcion
            key={i}
            letra={LETRAS[i] ?? String(i + 1)}
            texto={o}
            estado={estadoDe(i, seleccion, resultado)}
            onClick={onResponder && !resultado ? () => onResponder(i) : undefined}
          />
        ))}
      </div>
      {resultado && (
        <div
          role="status"
          className={
            resultado.esCorrecta
              ? "rounded-2xl border border-exito/30 bg-green-50 p-4"
              : "rounded-2xl border border-naranja/30 bg-orange-50 p-4"
          }
        >
          <p className="font-bold">{resultado.esCorrecta ? "¡Correcto! 🎉" : "Casi. Esta es la clave:"}</p>
          <p className="mt-1 text-sm leading-relaxed">{resultado.explicacion}</p>
        </div>
      )}
    </article>
  );
}
