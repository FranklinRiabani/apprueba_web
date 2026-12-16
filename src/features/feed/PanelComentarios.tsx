"use client";

import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { BotonTema } from "@/components/tema/BotonTema";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api, desenvolver } from "@/lib/api/cliente";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoFechaHora } from "@/lib/formato";
import { cn } from "@/lib/utils";

export const MAX_COMENTARIO = 300;
const POR_PAGINA = 20;

/** Colores de avatar: rotan según el nombre para distinguir autores sin depender de fotos. */
const COLORES_AVATAR = ["bg-primary", "bg-opcion-d", "bg-opcion-b", "bg-opcion-c", "bg-opcion-a"] as const;

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  return partes
    .slice(0, 2)
    .map((p) => p[0]!.toLocaleUpperCase("es-BO"))
    .join("");
}

function colorAvatar(nombre: string): string {
  let suma = 0;
  for (const caracter of nombre) suma = (suma + caracter.codePointAt(0)!) % 997;
  return COLORES_AVATAR[suma % COLORES_AVATAR.length]!;
}

function useEsEscritorio() {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  return window.matchMedia("(min-width: 1024px)").matches;
}

export function PanelComentarios({
  preguntaId,
  onCerrar,
  onPublicado,
}: {
  preguntaId: string | null;
  onCerrar: () => void;
  onPublicado: (preguntaId: string) => void;
}) {
  const escritorio = useEsEscritorio();
  return (
    <Sheet open={preguntaId !== null} onOpenChange={(abierto) => !abierto && onCerrar()}>
      <SheetContent
        side={escritorio ? "right" : "bottom"}
        showCloseButton={false}
        className="flex max-h-[85dvh] flex-col gap-0 bg-card p-0 data-[side=bottom]:rounded-t-hoja data-[side=right]:w-[420px] data-[side=right]:max-w-full data-[side=right]:sm:max-w-[420px] lg:max-h-none"
      >
        {!escritorio && (
          <div className="flex justify-center pt-gutter-sm" aria-hidden>
            <span className="h-1 w-10 rounded-full bg-border" />
          </div>
        )}
        <header className="flex items-center justify-between gap-gutter-sm border-b px-page-margin py-gutter-sm">
          <div className="min-w-0">
            <SheetTitle className="text-headline-md-mobile text-foreground">Comentarios</SheetTitle>
            <SheetDescription className="text-label-sm text-muted-foreground">
              Comparte tu duda o tu truco para recordarla.
            </SheetDescription>
          </div>
          <div className="flex shrink-0 items-center">
            <BotonTema className="hover:bg-secondary" />
            <SheetClose
              aria-label="Cerrar comentarios"
              className="inline-flex size-12 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 ease-entrada hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              <X className="size-6" aria-hidden />
            </SheetClose>
          </div>
        </header>
        {preguntaId && <ContenidoComentarios key={preguntaId} preguntaId={preguntaId} onPublicado={onPublicado} />}
      </SheetContent>
    </Sheet>
  );
}

function ContenidoComentarios({ preguntaId, onPublicado }: { preguntaId: string; onPublicado: (id: string) => void }) {
  const [texto, setTexto] = useState("");
  const consulta = useInfiniteQuery({
    queryKey: ["comentarios", preguntaId],
    initialPageParam: 0,
    queryFn: async ({ pageParam }) =>
      desenvolver(
        await api.GET("/v1/preguntas/{pregunta_id}/comentarios", {
          params: { path: { pregunta_id: preguntaId }, query: { limit: POR_PAGINA, offset: pageParam } },
        }),
      ),
    getNextPageParam: (ultima, paginas) => {
      const cargados = paginas.reduce((n, p) => n + p.comentarios.length, 0);
      return cargados < ultima.total && ultima.comentarios.length > 0 ? cargados : undefined;
    },
  });

  const publicar = useMutation({
    mutationFn: async (contenido: string) =>
      desenvolver(
        await api.POST("/v1/preguntas/{pregunta_id}/comentarios", {
          params: { path: { pregunta_id: preguntaId } },
          body: { contenido },
        }),
      ),
    onSuccess: () => {
      setTexto("");
      onPublicado(preguntaId);
      void consulta.refetch();
    },
    onError: (e) => toast.error(mensajeDeError(e)),
  });

  const reportar = useMutation({
    mutationFn: async (comentarioId: string) =>
      desenvolver(await api.POST("/v1/comentarios/{comentario_id}/reportar", { params: { path: { comentario_id: comentarioId } }, body: {} })),
    onSuccess: () => toast.success("Gracias, lo revisaremos."),
    onError: (e) => toast.error(mensajeDeError(e)),
  });

  const comentarios = consulta.data?.pages.flatMap((p) => p.comentarios) ?? [];
  const limpio = texto.trim();

  return (
    <>
      <div className="flex flex-1 flex-col gap-gutter-md overflow-y-auto p-page-margin">
        {consulta.isLoading && <Skeleton className="h-24 w-full rounded-tarjeta" aria-label="Cargando comentarios" />}
        {consulta.error && (
          <p role="alert" className="text-body-md-mobile text-error">
            {mensajeDeError(consulta.error)}
          </p>
        )}
        {consulta.data && comentarios.length === 0 && (
          <p className="py-gutter-lg text-center text-body-md-mobile text-muted-foreground">Aún no hay comentarios. ¡Sé el primero!</p>
        )}
        <ul className="flex flex-col gap-gutter-md">
          {comentarios.map((c) => (
            <li key={c.id}>
              <article className="flex gap-gutter-sm" aria-label={`Comentario de ${c.autor_nombre}`}>
                <span
                  aria-hidden
                  className={cn(
                    "flex size-9 shrink-0 items-center justify-center rounded-full text-label-sm text-white lg:size-10",
                    colorAvatar(c.autor_nombre),
                  )}
                >
                  {iniciales(c.autor_nombre)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-gutter-sm">
                    <p className="truncate text-title-md-mobile text-foreground">{c.autor_nombre}</p>
                    <time dateTime={c.creado_en} className="text-label-xs font-medium tracking-normal text-muted-foreground tabular-nums">
                      {formatoFechaHora(c.creado_en)}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-body-md-mobile text-foreground">{c.contenido}</p>
                  <button
                    type="button"
                    className="mt-1 -ml-2 inline-flex min-h-10 items-center rounded-chip px-2 text-label-xs font-medium tracking-normal text-muted-foreground transition-colors duration-150 ease-entrada hover:text-error focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                    onClick={() => reportar.mutate(c.id)}
                    disabled={reportar.isPending}
                  >
                    Reportar
                  </button>
                </div>
              </article>
            </li>
          ))}
        </ul>
        {consulta.hasNextPage && (
          <Button
            variant="secundario"
            className="min-h-12 w-full"
            onClick={() => consulta.fetchNextPage()}
            disabled={consulta.isFetchingNextPage}
          >
            Ver más comentarios
          </Button>
        )}
      </div>
      <form
        className="flex flex-col gap-gutter-sm border-t bg-card p-gutter-lg"
        onSubmit={(e) => {
          e.preventDefault();
          if (limpio && !publicar.isPending) publicar.mutate(limpio);
        }}
      >
        <Textarea
          aria-label="Escribe un comentario"
          placeholder="Escribe un comentario…"
          value={texto}
          maxLength={MAX_COMENTARIO}
          onChange={(e) => setTexto(e.target.value)}
          rows={3}
          className="resize-none rounded-chip bg-background p-3 text-body-md-mobile"
        />
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="text-label-xs font-medium tracking-normal text-muted-foreground tabular-nums">
            {texto.length}/{MAX_COMENTARIO}
          </span>
          <Button type="submit" variant="principal" className="min-h-12 px-gutter-lg" disabled={!limpio || publicar.isPending}>
            Publicar
          </Button>
        </div>
      </form>
    </>
  );
}
