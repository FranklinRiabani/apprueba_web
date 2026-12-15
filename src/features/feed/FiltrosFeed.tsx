"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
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
    <div className="flex flex-wrap items-center gap-2">
      <div role="group" aria-label="Tipo de feed" className="flex flex-wrap gap-1.5">
        {(Object.keys(ETIQUETAS_FILTRO) as FiltroFeed[]).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filtro === f}
            onClick={() => onCambiar(f, materiaIds)}
            className={cn(
              "min-h-9 rounded-full border px-3 text-sm font-semibold",
              filtro === f ? "border-primary bg-primary text-primary-foreground" : "bg-card",
            )}
          >
            {ETIQUETAS_FILTRO[f]}
          </button>
        ))}
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="min-h-9 rounded-full">
            {etiquetaMaterias} <ChevronDown className="size-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuItem onSelect={() => onCambiar(filtro, [])}>Todas las materias</DropdownMenuItem>
          <DropdownMenuSeparator />
          {lista.map((m) => (
            <DropdownMenuCheckboxItem
              key={m.id}
              checked={materiaIds.includes(m.id)}
              onSelect={(e) => e.preventDefault()}
              onCheckedChange={(v) =>
                onCambiar(filtro, v ? [...materiaIds, m.id] : materiaIds.filter((x) => x !== m.id))
              }
            >
              {m.nombre}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
