import { Suspense } from "react";
import { PaginaCodigos } from "@/features/admin/codigos/PaginaCodigos";

export default function Pagina() {
  return (
    <Suspense>
      <PaginaCodigos />
    </Suspense>
  );
}
