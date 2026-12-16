"use client";

import { useId } from "react";
import { Bookmark, Heart, Lock, MessageCircle, MoreVertical, Share2 } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { formatoEntero } from "@/lib/formato";
import { cn } from "@/lib/utils";
import type { TarjetaFeed } from "./useFeed";

/** Botón redondo de 48 px del carril (S7). */
const CIRCULO =
  "relative flex size-12 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-reposo transition-colors duration-150 ease-entrada hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none";

function Accion({
  etiqueta,
  cuenta,
  activo,
  onClick,
  children,
}: {
  etiqueta: string;
  cuenta: number;
  activo?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  const idCuenta = useId();
  return (
    <div className="flex flex-col items-center gap-0.5">
      <button
        type="button"
        onClick={onClick}
        aria-label={etiqueta}
        aria-describedby={idCuenta}
        aria-pressed={activo}
        className={cn(CIRCULO, activo && "text-primario-texto")}
      >
        {children}
      </button>
      <span id={idCuenta} className="text-label-xs text-muted-foreground tabular-nums">
        {formatoEntero(cuenta)}
      </span>
    </div>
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
    <aside aria-label="Acciones de la pregunta" className="col-span-2 flex shrink-0 flex-col items-center gap-gutter-sm pb-1">
      <Accion etiqueta="Me gusta" cuenta={tarjeta.likes_count} activo={tarjeta.me_gusta} onClick={onLike}>
        <Heart className={cn("size-5", tarjeta.me_gusta && "fill-current text-error")} aria-hidden />
      </Accion>
      <Accion
        etiqueta={desbloqueado ? "Comentarios" : "Comentarios (responde primero)"}
        cuenta={tarjeta.comentarios_count}
        onClick={onComentarios}
      >
        <MessageCircle className="size-5" aria-hidden />
        {!desbloqueado && (
          <span aria-hidden className="absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full bg-cromo text-white">
            <Lock className="size-3" />
          </span>
        )}
      </Accion>
      <Accion etiqueta="Guardar en favoritas" cuenta={tarjeta.favoritas_count} activo={tarjeta.es_favorita} onClick={onFavorita}>
        <Bookmark className={cn("size-5", tarjeta.es_favorita && "fill-current")} aria-hidden />
      </Accion>
      <Accion etiqueta="Compartir" cuenta={tarjeta.compartidos_count} onClick={onCompartir}>
        <Share2 className="size-5" aria-hidden />
      </Accion>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" aria-label="Más opciones" className={CIRCULO}>
            <MoreVertical className="size-5" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" side="left" className="w-48 rounded-tarjeta p-1.5 shadow-elevada">
          <DropdownMenuItem onSelect={onOcultar} className="rounded-chip px-3 py-2.5 text-label-sm">
            Ocultar esta pregunta
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </aside>
  );
}
