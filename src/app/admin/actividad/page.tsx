import { Suspense } from "react";
import { PaginaActividad } from "@/features/admin/actividad/PaginaActividad";

export default function Pagina() {
  return (
    <Suspense>
      <PaginaActividad />
    </Suspense>
  );
}
