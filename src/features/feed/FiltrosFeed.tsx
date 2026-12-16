"use client";

import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { consultaMaterias } from "@/features/perfil/useActualizarPerfil";
import { cn } from "@/lib/utils";
import type { FiltroFeed } from "./useFeed";

export const ETIQUETAS_FILTRO: Record<FiltroFeed, string> = {
  para_ti: "Para ti",
  multiple: "Múltiple",
  flashcard: "Memorizar",
  errores: "Errores",
  favoritas: "Favoritas",
};

export function FiltrosFeed({
  filtro,
  materiaIds,
  onCambiar,
}: {
  filtro: FiltroFeed;
  materiaIds: string[];
  onCambiar: (filtro: FiltroFeed, materiaIds: string[]) => void;
}) {
  const materias = useQuery(consultaMaterias());
  const lista = materias.data?.materias ?? [];
  const etiquetaMaterias =
    materiaIds.length === 0
      ? "Todas las materias"
      : materiaIds.length === 1
        ? (lista.find((m) => m.id === materiaIds[0])?.nombre ?? "1 materia")
        : `${materiaIds.length} materias`;

  return (
    <div className="flex flex-col gap-gutter-sm md:flex-row md:flex-wrap md:items-center md:justify-between">
      <div
        role="group"
        aria-label="Tipo de feed"
        className="no-scrollbar flex items-center gap-0.5 overflow-x-auto rounded-full border border-border/70 bg-card p-1 md:flex-wrap md:gap-1 md:overflow-visible"
      >
        {(Object.keys(ETIQUETAS_FILTRO) as FiltroFeed[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filtro === f}
            onClick={() => onCambiar(f, materiaIds)}
            className={cn(
              "inline-flex min-h-9 shrink-0 items-center rounded-full px-3 text-label-sm transition-colors duration-150 ease-entrada focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none md:min-h-10 md:px-3.5",
              filtro === f ? "bg-primary text-white" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {ETIQUETAS_FILTRO[f]}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-gutter-sm">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-label-sm text-foreground shadow-reposo hover:bg-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none md:min-h-10 md:px-3.5"
            >
              {etiquetaMaterias}
              <ChevronDown className="size-4 text-muted-foreground" aria-hidden />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-72 rounded-tarjeta p-gutter-sm shadow-elevada">
            <DropdownMenuItem
              onSelect={() => onCambiar(filtro, [])}
              className={cn(
                "justify-between rounded-chip px-3 py-2 text-label-sm",
                materiaIds.length === 0 && "bg-hero text-cromo dark:text-primario-texto",
              )}
            >
              Todas las materias
              {materiaIds.length === 0 && <Check className="size-4 text-primary" aria-hidden />}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {lista.map((m) => (
              <DropdownMenuCheckboxItem
                key={m.id}
                checked={materiaIds.includes(m.id)}
                onSelect={(e) => e.preventDefault()}
                onCheckedChange={(v) =>
                  onCambiar(filtro, v ? [...materiaIds, m.id] : materiaIds.filter((x) => x !== m.id))
                }
                className="rounded-chip py-2 text-label-sm font-normal"
              >
                {m.nombre}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span className="text-label-xs text-muted-foreground md:hidden">Desliza para la siguiente</span>
      </div>
    </div>
  );
}
