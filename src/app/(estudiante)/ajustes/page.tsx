"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { FormularioAjustes } from "@/features/perfil/FormularioAjustes";
import { usePerfil } from "@/features/perfil/usePerfil";

export default function PaginaAjustes() {
  const { data: perfil } = usePerfil();
  if (!perfil) return <Skeleton className="h-60 w-full" />;
  return <FormularioAjustes perfil={perfil} />;
}
