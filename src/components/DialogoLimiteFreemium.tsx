"use client";

import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

/** Diálogo del 402 FREEMIUM_LIMIT (hoja de Stitch S7): invita a ver los planes en `/suscripcion`. */
export function DialogoLimiteFreemium({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const router = useRouter();
  return (
    <AlertDialog open={abierto} onOpenChange={(a) => !a && onCerrar()}>
      <AlertDialogContent className="gap-gutter-md rounded-hoja border-2 border-naranja bg-card p-gutter-lg shadow-elevada ring-0 w-[calc(100%-2rem)] data-[size=default]:max-w-sm">
        <AlertDialogHeader className="place-items-start gap-gutter-xs text-left">
          <AlertDialogTitle className="text-headline-md-mobile">Alcanzaste tus preguntas gratuitas de esta selección</AlertDialogTitle>
          <AlertDialogDescription className="text-body-md-mobile text-muted-foreground">
            Desbloquea el banco completo de +5,000 preguntas y sigue practicando sin límites.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="mx-0 mb-0 flex-col gap-gutter-xs rounded-none border-0 bg-transparent p-0 sm:flex-col sm:justify-start">
          <AlertDialogAction variant="principal" size="cta" className="w-full" onClick={() => router.push("/suscripcion")}>
            Ver planes
          </AlertDialogAction>
          <AlertDialogCancel variant="secundario" size="cta" className="w-full">
            Ahora no
          </AlertDialogCancel>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
