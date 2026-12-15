"use client";

import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { api, desenvolver } from "@/lib/api/cliente";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoFechaHora } from "@/lib/formato";

export const MAX_COMENTARIO = 300;
const POR_PAGINA = 20;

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
      <SheetContent side={escritorio ? "right" : "bottom"} className="flex max-h-[85dvh] flex-col gap-0 p-0 sm:max-w-md lg:max-h-none">
        <SheetHeader className="border-b p-4">
          <SheetTitle>Comentarios</SheetTitle>
          <SheetDescription>Comparte tu duda o tu truco para recordarla.</SheetDescription>
        </SheetHeader>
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
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {consulta.isLoading && <Skeleton className="h-24 w-full" />}
        {consulta.error && <p role="alert">{mensajeDeError(consulta.error)}</p>}
        {consulta.data && comentarios.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">Aún no hay comentarios. ¡Sé el primero!</p>
        )}
        <ul className="space-y-4">
          {comentarios.map((c) => (
            <li key={c.id} className="space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-semibold">{c.autor_nombre}</p>
                <span className="text-xs text-muted-foreground">{formatoFechaHora(c.creado_en)}</span>
              </div>
              <p className="whitespace-pre-wrap text-sm">{c.contenido}</p>
              <button
                type="button"
                className="text-xs text-muted-foreground underline-offset-2 hover:underline"
                onClick={() => reportar.mutate(c.id)}
                disabled={reportar.isPending}
              >
                Reportar
              </button>
            </li>
          ))}
        </ul>
        {consulta.hasNextPage && (
          <Button variant="outline" className="w-full" onClick={() => consulta.fetchNextPage()} disabled={consulta.isFetchingNextPage}>
            Ver más comentarios
          </Button>
        )}
      </div>
      <form
        className="space-y-2 border-t p-4"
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
        />
        <div className="flex items-center justify-between">
          <span className="text-xs tabular-nums text-muted-foreground">
            {texto.length}/{MAX_COMENTARIO}
          </span>
          <Button type="submit" disabled={!limpio || publicar.isPending}>
            Publicar
          </Button>
        </div>
      </form>
    </>
  );
}
