"use client";

import { useQuery } from "@tanstack/react-query";
import { api, desenvolver } from "@/lib/api/cliente";

export function usePlanesAdmin() {
  return useQuery({
    queryKey: ["admin", "planes"],
    queryFn: async () => desenvolver(await api.GET("/v1/admin/planes")),
  });
}
