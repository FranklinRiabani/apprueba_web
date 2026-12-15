"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";

export type CambiosPerfil = components["schemas"]["PerfilUpdateRequest"];

/** PATCH /v1/perfil; deja el perfil devuelto en la caché `["perfil"]`. */
export function useActualizarPerfil() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: async (cambios: CambiosPerfil) => desenvolver(await api.PATCH("/v1/perfil", { body: cambios })),
    onSuccess: (perfil) => {
      cliente.setQueryData(["perfil"], perfil);
      cliente.invalidateQueries({ queryKey: ["estadisticas"] });
    },
  });
}

/** Opciones de consulta de GET /v1/materias (misma clave que la landing). */
export function consultaMaterias() {
  return {
    queryKey: ["materias"] as const,
    queryFn: async () => desenvolver(await api.GET("/v1/materias")),
  };
}
