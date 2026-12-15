"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { api, desenvolver } from "@/lib/api/cliente";
import { ErrorApi, mensajeDeError } from "@/lib/api/errores";
import { resolverAcceso } from "@/lib/acceso";
import { almacen } from "@/lib/almacen";

function Vincular() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const iniciado = useRef(false);

  async function continuar() {
    setError(null);
    try {
      const pendiente = almacen.diagnosticoPendiente();
      if (pendiente) {
        try {
          desenvolver(await api.POST("/v1/auth/vincular-diagnostico", { body: { intento_id: pendiente } }));
        } catch (e) {
          if (!(e instanceof ErrorApi && e.status === 404)) throw e;
        }
        almacen.borrarDiagnosticoPendiente();
      }
      const perfil = desenvolver(await api.GET("/v1/perfil"));
      let destino = resolverAcceso("/auth/vincular", { haySesion: true, siguiente: params.get("siguiente") }) ?? "/inicio";
      if (!perfil.onboarding_completado && !destino.startsWith("/admin")) destino = "/onboarding";
      router.replace(destino);
    } catch (e) {
      setError(mensajeDeError(e));
    }
  }

  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;
    void continuar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
      {error ? (
        <>
          <p className="text-lg font-semibold">{error}</p>
          <Button onClick={continuar}>Reintentar</Button>
        </>
      ) : (
        <p className="text-lg font-semibold text-primary-dark">Preparando tu espacio de estudio…</p>
      )}
    </main>
  );
}

export default function PaginaVincular() {
  return (
    <Suspense>
      <Vincular />
    </Suspense>
  );
}
