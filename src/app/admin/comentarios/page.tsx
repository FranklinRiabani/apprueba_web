import { Suspense } from "react";
import { PaginaComentarios } from "@/features/admin/comentarios/PaginaComentarios";

export default function Pagina() {
  return (
    <Suspense>
      <PaginaComentarios />
    </Suspense>
  );
}
