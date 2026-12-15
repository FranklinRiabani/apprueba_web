"use client";

import { useQuery } from "@tanstack/react-query";
import type { Session } from "@supabase/supabase-js";
import { useEffect, useState } from "react";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { obtenerSupabase } from "@/lib/supabase/navegador";

export type Perfil = components["schemas"]["PerfilOut"];

export function usePerfil(habilitado = true) {
  return useQuery({
    queryKey: ["perfil"],
    queryFn: async () => desenvolver(await api.GET("/v1/perfil")),
    enabled: habilitado,
  });
}

export function useSesion() {
  const [sesion, setSesion] = useState<Session | null>(null);
  const [cargando, setCargando] = useState(true);
  useEffect(() => {
    const supabase = obtenerSupabase();
    supabase.auth.getSession().then(({ data }) => {
      setSesion(data.session);
      setCargando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      setSesion(s);
      setCargando(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return { sesion, cargando };
}

export async function cerrarSesion() {
  await obtenerSupabase().auth.signOut();
  window.location.assign("/");
}
