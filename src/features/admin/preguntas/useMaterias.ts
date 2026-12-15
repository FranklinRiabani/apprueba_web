"use client";

import { useQuery } from "@tanstack/react-query";
import { api, desenvolver } from "@/lib/api/cliente";

export function useMateriasAdmin() {
  return useQuery({
    queryKey: ["admin", "materias"],
    queryFn: async () => desenvolver(await api.GET("/v1/admin/materias")),
    staleTime: 5 * 60_000,
  });
}
