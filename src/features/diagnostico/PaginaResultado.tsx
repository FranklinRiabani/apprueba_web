"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { VistaRevision } from "@/components/VistaRevision";
import { Button } from "@/components/ui/button";
import { BotonGoogle } from "@/features/perfil/BotonGoogle";
import { almacen } from "@/lib/almacen";
import { cn } from "@/lib/utils";
import { CLAVE_RESULTADO, type ResultadoDiagnostico } from "./useDiagnostico";

type Color = "verde" | "azul" | "naranja";

export function colorVeredicto(porcentaje: number): Color {
  if (porcentaje >= 70) return "verde";
  if (porcentaje >= 50) return "azul";
  return "naranja";
}

const ESTILO: Record<Color, { tarjeta: string; barra: string; acento: string }> = {
  verde: { tarjeta: "border-exito/40 bg-green-50", barra: "bg-exito", acento: "text-exito" },
  azul: { tarjeta: "border-primary/40 bg-blue-50", barra: "bg-primary", acento: "text-primary" },
  naranja: { tarjeta: "border-naranja/40 bg-orange-50", barra: "bg-naranja", acento: "text-naranja" },
};

export function PaginaResultado() {
  const router = useRouter();
  const [r, setR] = useState<ResultadoDiagnostico | null | undefined>(undefined);
  useEffect(() => {
    const guardado = almacen.leerSesion<ResultadoDiagnostico>(CLAVE_RESULTADO);
    // Conserva el previo: un objeto recién parseado en cada efecto provocaría re-renders sin fin.
    setR((previo) => previo ?? guardado);
    if (!guardado) router.replace("/");
  }, [router]);

  if (!r) return null;
  const color = colorVeredicto(r.porcentaje);
  const estilo = ESTILO[color];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <section
        role="region"
        aria-label="Veredicto"
        data-color={color}
        className={cn("space-y-3 rounded-tarjeta border-2 p-6 text-center shadow-md", estilo.tarjeta)}
      >
        <p className={cn("text-sm font-bold uppercase tracking-wide", estilo.acento)}>{r.veredicto.titulo}</p>
        <p className="text-5xl font-extrabold tabular-nums text-primary-dark">
          {r.aciertos} / {r.total}
        </p>
        <p className="leading-relaxed text-foreground">{r.veredicto.mensaje}</p>
        {r.veredicto.materias_reforzar.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Te sugerimos reforzar: <strong className="text-foreground">{r.veredicto.materias_reforzar.join(" y ")}</strong>
          </p>
        )}
      </section>

      <section className="space-y-3 rounded-2xl bg-card p-5 shadow-sm">
        <h2 className="font-bold text-primary-dark">Resultado por materia</h2>
        <ul className="space-y-3">
          {r.por_materia.map((m) => (
            <li key={m.materia_id} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{m.materia_nombre}</span>
                <span className="tabular-nums text-muted-foreground">
                  {m.aciertos} / {m.total}
                </span>
              </div>
              <div
                className="h-2.5 overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-label={m.materia_nombre}
                aria-valuenow={Math.round(m.porcentaje)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className={cn("h-full rounded-full", ESTILO[colorVeredicto(m.porcentaje)].barra)} style={{ width: `${m.porcentaje}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-tarjeta bg-primary-dark p-6 text-center text-white shadow-md">
        <h2 className="text-xl font-bold">Guarda tu diagnóstico y arma tu plan UMSS</h2>
        <p className="text-sm text-white/80">
          Inicia sesión para guardar este resultado, practicar con preguntas a tu medida y seguir tu progreso.
        </p>
        <BotonGoogle siguiente="/onboarding" className="w-full text-primary-dark sm:w-auto" />
      </section>

      <section className="space-y-3">
        <h2 className="font-bold text-primary-dark">Revisa tus respuestas</h2>
        <VistaRevision detalle={r.detalle} />
      </section>

      <Button asChild variant="outline" className="w-full">
        <Link href="/">Terminar</Link>
      </Button>
    </div>
  );
}
