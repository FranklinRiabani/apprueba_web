import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

type VarianteTarjeta = "elevada" | "accion" | "interactiva";

const ESTILOS: Record<VarianteTarjeta, string> = {
  elevada: "bg-card",
  accion: "bg-hero",
  interactiva:
    "bg-card transition-shadow duration-150 ease-entrada hover:shadow-elevada focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none",
};

/** Tarjeta del sistema: radio 16 px, borde sutil y sombra en reposo (sin sombra en Grafito). */
export function Tarjeta({
  variante = "elevada",
  className,
  ...props
}: { variante?: VarianteTarjeta } & ComponentProps<"div">) {
  return (
    <div
      data-variante={variante}
      className={cn("rounded-tarjeta border border-border text-card-foreground shadow-reposo", ESTILOS[variante], className)}
      {...props}
    />
  );
}
