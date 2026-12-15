import { Suspense } from "react";
import { PaginaSuscripciones } from "@/features/admin/suscripciones/PaginaSuscripciones";

export default function Pagina() {
  return (
    <Suspense>
      <PaginaSuscripciones />
    </Suspense>
  );
}
