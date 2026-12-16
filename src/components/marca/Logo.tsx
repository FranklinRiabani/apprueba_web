import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Marca APPrueba (archivos locales en /public/marca). `completo` es el wordmark;
 * `icono` es el isotipo verde. Sobre fondos oscuros el wordmark se vuelve blanco.
 */
export function Logo({
  variante = "completo",
  sobreOscuro = false,
  className,
}: {
  variante?: "completo" | "icono";
  sobreOscuro?: boolean;
  className?: string;
}) {
  if (variante === "icono") {
    return (
      <Image
        src="/marca/apprueba-icono.png"
        alt="APPrueba"
        width={500}
        height={500}
        className={cn("size-8 object-contain", className)}
      />
    );
  }
  return (
    <Image
      src="/marca/apprueba-titulo.png"
      alt="APPrueba"
      width={1004}
      height={300}
      priority
      className={cn("h-8 w-auto object-contain", sobreOscuro && "brightness-0 invert", className)}
    />
  );
}
