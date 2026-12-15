"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, desenvolver } from "@/lib/api/cliente";
import { ErrorApi, mensajeDeError } from "@/lib/api/errores";

export const LIMITE = 20;
export type FiltroSuscripcion = "pendiente" | "activa" | "vencida" | "rechazado" | "todas";

export function useSuscripciones(f: { filtro: string; q: string; offset: number }, usuarioQ?: string) {
  const filtro = f.filtro === "todas" ? undefined : (f.filtro as Exclude<FiltroSuscripcion, "todas">);
  const q = usuarioQ ?? (f.q || undefined);
  return useQuery({
    queryKey: ["admin", "suscripciones", { filtro, q, offset: f.offset }],
    queryFn: async () =>
      desenvolver(
        await api.GET("/v1/admin/suscripciones", { params: { query: { filtro, q, limit: LIMITE, offset: f.offset } } }),
      ),
  });
}

type Accion = { tipo: "aprobar" } | { tipo: "rechazar" | "cancelar"; nota: string };

export function useAccionSuscripcion() {
  const qc = useQueryClient();
  const refrescar = () => {
    void qc.invalidateQueries({ queryKey: ["admin", "suscripciones"] });
    void qc.invalidateQueries({ queryKey: ["admin", "resumen"] });
    void qc.invalidateQueries({ queryKey: ["admin", "usuarios"] });
  };
  return useMutation({
    mutationFn: async ({ id, accion }: { id: string; accion: Accion }) => {
      const path = { suscripcion_id: id };
      if (accion.tipo === "aprobar") {
        return desenvolver(await api.POST("/v1/admin/suscripciones/{suscripcion_id}/aprobar", { params: { path }, body: {} }));
      }
      const url =
        accion.tipo === "rechazar"
          ? ("/v1/admin/suscripciones/{suscripcion_id}/rechazar" as const)
          : ("/v1/admin/suscripciones/{suscripcion_id}/cancelar" as const);
      return desenvolver(await api.POST(url, { params: { path }, body: { nota_admin: accion.nota } }));
    },
    onSuccess: (_d, { accion }) => {
      const textos = { aprobar: "Pago aprobado. El plan Pro ya está activo.", rechazar: "Solicitud rechazada.", cancelar: "Suscripción cancelada." };
      toast.success(textos[accion.tipo]);
      refrescar();
    },
    onError: (e) => {
      if (e instanceof ErrorApi && e.status === 409) {
        toast.warning("Otro administrador ya procesó esta solicitud.");
        refrescar();
      } else {
        toast.error(mensajeDeError(e));
      }
    },
  });
}

export function useActivarManual() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: { email: string; plan_id: string; nota_admin: string | null }) =>
      desenvolver(await api.POST("/v1/admin/suscripciones/manual", { body })),
    onSuccess: () => {
      toast.success("Suscripción activada.");
      void qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}
