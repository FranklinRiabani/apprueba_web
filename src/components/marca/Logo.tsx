import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Marca APPrueba (archivos locales en /public/marca). `completo` es el wordmark;
 * `icono` es el isotipo verde. Sobre fondos oscuros (o en Grafito) el wordmark se vuelve blanco.
 */
/**
 * El PNG trae trazo negro sobre relleno blanco opaco: invertir lo deja blanco sobre negro y
 * la mezcla "screen" vuelve transparente el negro (con `brightness-0` el relleno quedaba
 * como una mancha blanca).
 */
const INVERTIDO = "invert grayscale mix-blend-screen";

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
      className={cn(
        "h-8 w-auto object-contain",
        sobreOscuro ? INVERTIDO : "dark:invert dark:grayscale dark:mix-blend-screen",
        className,
      )}
    />
  );
}
