import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Importacion } from "./useImportacion";

export function TablaErrores({ errores }: { errores: Importacion["errores"] }) {
  return (
    <div className="rounded-2xl border border-error/30 bg-card">
      <Table aria-label="Errores de validación">
        <TableHeader>
          <TableRow>
            <TableHead className="w-20">Fila</TableHead>
            <TableHead>Mensaje</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {errores.map((e, i) => (
            <TableRow key={i}>
              <TableCell className="font-mono">{e.fila ?? "—"}</TableCell>
              <TableCell className="whitespace-normal">{e.mensaje}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
