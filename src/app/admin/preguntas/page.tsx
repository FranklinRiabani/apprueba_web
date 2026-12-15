import { Suspense } from "react";
import { PaginaPreguntas } from "@/features/admin/preguntas/PaginaPreguntas";

export default function Pagina() {
  return (
    <Suspense>
      <PaginaPreguntas />
    </Suspense>
  );
}
