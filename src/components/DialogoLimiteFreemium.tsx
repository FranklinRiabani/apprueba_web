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

/** Diálogo del 402 FREEMIUM_LIMIT: invita a ver los planes en `/suscripcion`. */
export function DialogoLimiteFreemium({ abierto, onCerrar }: { abierto: boolean; onCerrar: () => void }) {
  const router = useRouter();
  return (
    <AlertDialog open={abierto} onOpenChange={(a) => !a && onCerrar()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Alcanzaste tus preguntas gratuitas de esta selección</AlertDialogTitle>
          <AlertDialogDescription>
            Con Pro practicas sin límites todo el banco de preguntas, simulacros incluidos.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Ahora no</AlertDialogCancel>
          <AlertDialogAction onClick={() => router.push("/suscripcion")}>Ver planes</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
