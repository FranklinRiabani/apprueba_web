import { Skeleton } from "@/components/ui/skeleton";

/**
 * Esqueletos de transición entre rutas (`loading.tsx`): se ven mientras llega el código o los datos
 * de la página siguiente con red lenta. Imitan la forma real de cada pantalla para que nada "salte".
 */

function Contenedor({ etiqueta, className, children }: { etiqueta: string; className: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-busy="true" aria-label={etiqueta} className={className}>
      {children}
    </div>
  );
}

/** Pantallas de lista/tarjetas: inicio, estadísticas, simulacro, suscripción, ajustes. */
export function EsqueletoPagina() {
  return (
    <Contenedor etiqueta="Cargando" className="mx-auto flex w-full max-w-[768px] flex-col gap-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm">
        <Skeleton className="h-8 w-48 rounded-chip" />
        <Skeleton className="h-8 w-24 rounded-full" />
      </div>
      <Skeleton className="h-44 w-full rounded-tarjeta" />
      <div className="grid grid-cols-2 gap-gutter-sm sm:grid-cols-4 lg:gap-gutter-md">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-16 rounded-tarjeta sm:h-24" />
        ))}
      </div>
    </Contenedor>
  );
}

/** Feed "Para ti": fila de filtros y tarjeta de pregunta a pantalla casi completa. */
export function EsqueletoFeed() {
  return (
    <Contenedor etiqueta="Cargando preguntas" className="mx-auto flex w-full max-w-[720px] flex-col gap-gutter-sm md:gap-gutter-md">
      <div className="flex gap-gutter-xs">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-24 rounded-full" />
        ))}
      </div>
      <Skeleton className="h-[calc(100dvh-14rem)] w-full max-w-[600px] rounded-tarjeta lg:h-[calc(100dvh-9rem)]" />
    </Contenedor>
  );
}

/** Simulacro en curso (pantalla completa): barra de progreso, enunciado y opciones. */
export function EsqueletoSesionSimulacro() {
  return (
    <Contenedor etiqueta="Cargando simulacro" className="mx-auto flex w-full max-w-2xl flex-col gap-gutter-md p-page-margin md:p-gutter-xl">
      <Skeleton className="h-3 w-full rounded-full" />
      <Skeleton className="h-28 w-full rounded-tarjeta" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-14 w-full rounded-tarjeta" />
      ))}
    </Contenedor>
  );
}
