"use client";

import { AlertCircle } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/marca/Logo";
import { BotonTema } from "@/components/tema/BotonTema";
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
    <div className="flex min-h-dvh flex-col items-center justify-center gap-gutter-xl bg-gradient-to-b from-hero via-background to-secondary px-page-margin py-gutter-xl lg:px-gutter-lg">
      <div className="flex w-full max-w-3xl justify-end">
        <BotonTema className="border border-border bg-card shadow-reposo hover:bg-muted" />
      </div>
      <main className="flex w-full max-w-md flex-col items-center gap-gutter-md rounded-hoja border border-border bg-card p-gutter-xl text-center shadow-elevada">
        {error ? (
          <>
            <span className="flex size-12 items-center justify-center rounded-full bg-error-superficie text-error">
              <AlertCircle className="size-6" aria-hidden />
            </span>
            <div role="alert" className="flex flex-col gap-gutter-xs">
              <h1 className="text-body-md-mobile text-foreground lg:text-body-md">No pudimos preparar tu espacio de estudio.</h1>
              <p className="text-label-sm font-normal text-muted-foreground">{error}</p>
            </div>
            <Button variant="principal" className="w-full lg:w-auto lg:px-gutter-xl" onClick={continuar}>
              Reintentar
            </Button>
          </>
        ) : (
          <>
            <span className="flex size-20 items-center justify-center rounded-full bg-hero lg:size-24">
              <Logo variante="icono" className="size-14 lg:size-16" />
            </span>
            <h1 className="text-title-md-mobile text-foreground lg:text-headline-md">Preparando tu espacio de estudio…</h1>
            <div className="h-2.5 w-48 animate-pulse rounded-full bg-muted motion-reduce:animate-none lg:h-3 lg:w-56" aria-hidden />
          </>
        )}
      </main>
    </div>
  );
}

export default function PaginaVincular() {
  return (
    <Suspense>
      <Vincular />
    </Suspense>
  );
}
