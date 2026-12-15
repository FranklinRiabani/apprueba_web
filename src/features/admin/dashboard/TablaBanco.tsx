import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { components } from "@/lib/api/esquema";

type Fila = components["schemas"]["BancoMateriaTipoOut"];

export function TablaBanco({ banco }: { banco: Fila[] }) {
  return (
    <div className="rounded-2xl bg-card p-4 shadow-sm">
      <h3 className="mb-2 text-sm font-semibold">Banco de preguntas</h3>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Materia</TableHead>
            <TableHead>Tipo</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Gratuitas</TableHead>
            <TableHead className="text-right">Activas</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {banco.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center text-muted-foreground">
                Aún no hay preguntas cargadas.
              </TableCell>
            </TableRow>
          )}
          {banco.map((f) => (
            <TableRow key={`${f.materia_id}-${f.tipo}`}>
              <TableCell>{f.materia_nombre}</TableCell>
              <TableCell>{f.tipo === "flashcard" ? "Flashcard" : "Opción múltiple"}</TableCell>
              <TableCell className="text-right tabular-nums">{f.total}</TableCell>
              <TableCell className="text-right tabular-nums">{f.gratuitas}</TableCell>
              <TableCell className="text-right tabular-nums">{f.activas}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
