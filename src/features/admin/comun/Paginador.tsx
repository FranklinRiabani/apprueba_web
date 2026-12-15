import { Button } from "@/components/ui/button";

export function Paginador({
  total,
  limit,
  offset,
  onCambio,
}: {
  total: number;
  limit: number;
  offset: number;
  onCambio: (offset: number) => void;
}) {
  if (total === 0) return null;
  const desde = offset + 1;
  const hasta = Math.min(offset + limit, total);
  return (
    <div className="flex items-center justify-between gap-2 py-3 text-sm text-muted-foreground">
      <span className="tabular-nums">
        {desde}–{hasta} de {total}
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={offset === 0} onClick={() => onCambio(Math.max(0, offset - limit))}>
          Anterior
        </Button>
        <Button variant="outline" size="sm" disabled={hasta >= total} onClick={() => onCambio(offset + limit)}>
          Siguiente
        </Button>
      </div>
    </div>
  );
}
