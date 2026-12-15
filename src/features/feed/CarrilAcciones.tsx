"use client";

import { Bookmark, Heart, Lock, MessageCircle, MoreVertical, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatoEntero } from "@/lib/formato";
import { cn } from "@/lib/utils";
import type { TarjetaFeed } from "./useFeed";

function Accion({
  etiqueta,
  cuenta,
  activo,
  onClick,
  children,
}: {
  etiqueta: string;
  cuenta?: number;
  activo?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      aria-pressed={activo}
      className="flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-full text-xs font-semibold text-foreground"
    >
      <span className={cn("flex size-11 items-center justify-center rounded-full bg-card shadow-sm", activo && "text-primary")}>
        {children}
      </span>
      {cuenta !== undefined && <span className="tabular-nums">{formatoEntero(cuenta)}</span>}
    </button>
  );
}

export function CarrilAcciones({
  tarjeta,
  desbloqueado,
  onLike,
  onFavorita,
  onComentarios,
  onCompartir,
  onOcultar,
}: {
  tarjeta: TarjetaFeed;
  desbloqueado: boolean;
  onLike: () => void;
  onFavorita: () => void;
  onComentarios: () => void;
  onCompartir: () => void;
  onOcultar: () => void;
}) {
  return (
    <div className="flex flex-row items-center justify-around gap-2 md:flex-col md:justify-end md:gap-4">
      <Accion etiqueta="Me gusta" cuenta={tarjeta.likes_count} activo={tarjeta.me_gusta} onClick={onLike}>
        <Heart className={cn("size-5", tarjeta.me_gusta && "fill-current text-error")} aria-hidden />
      </Accion>
      <Accion
        etiqueta={desbloqueado ? "Comentarios" : "Comentarios (bloqueados hasta responder)"}
        cuenta={tarjeta.comentarios_count}
        onClick={onComentarios}
      >
        {desbloqueado ? <MessageCircle className="size-5" aria-hidden /> : <Lock className="size-5" aria-hidden />}
      </Accion>
      <Accion etiqueta="Guardar en favoritas" cuenta={tarjeta.favoritas_count} activo={tarjeta.es_favorita} onClick={onFavorita}>
        <Bookmark className={cn("size-5", tarjeta.es_favorita && "fill-current")} aria-hidden />
      </Accion>
      <Accion etiqueta="Compartir" cuenta={tarjeta.compartidos_count} onClick={onCompartir}>
        <Share2 className="size-5" aria-hidden />
      </Accion>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="size-11 rounded-full" aria-label="Más opciones">
            <MoreVertical className="size-5" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onOcultar}>Ocultar esta pregunta</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
