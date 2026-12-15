"use client";

import { useQuery } from "@tanstack/react-query";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";

export type Estadisticas = components["schemas"]["EstadisticasOut"];

export function useEstadisticas() {
  return useQuery({
    queryKey: ["estadisticas"],
    queryFn: async () => desenvolver(await api.GET("/v1/estadisticas")),
  });
}
