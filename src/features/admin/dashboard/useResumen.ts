"use client";

import { useQuery } from "@tanstack/react-query";
import { api, desenvolver } from "@/lib/api/cliente";

export function useResumen(habilitado = true) {
  return useQuery({
    queryKey: ["admin", "resumen"],
    queryFn: async () => desenvolver(await api.GET("/v1/admin/resumen")),
    enabled: habilitado,
  });
}

export function useSeries(dias: number) {
  return useQuery({
    queryKey: ["admin", "series", dias],
    queryFn: async () => desenvolver(await api.GET("/v1/admin/series", { params: { query: { dias } } })),
  });
}
