import { Suspense } from "react";
import { PaginaUsuarios } from "@/features/admin/usuarios/PaginaUsuarios";

export default function Pagina() {
  return (
    <Suspense>
      <PaginaUsuarios />
    </Suspense>
  );
}
