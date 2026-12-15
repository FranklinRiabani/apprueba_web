import { Suspense } from "react";
import { PaginaPlanes } from "@/features/admin/planes/PaginaPlanes";

export default function Pagina() {
  return (
    <Suspense>
      <PaginaPlanes />
    </Suspense>
  );
}
