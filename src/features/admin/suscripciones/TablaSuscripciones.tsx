"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { components } from "@/lib/api/esquema";
import { formatoBs, formatoFecha, formatoFechaHora } from "@/lib/formato";

export type Suscripcion = components["schemas"]["SuscripcionAdminOut"];

const ESTADOS: Record<Suscripcion["estado_efectivo"], { texto: string; clase: string }> = {
  pendiente: { texto: "Pendiente", clase: "bg-amber-100 text-amber-800" },
  activo: { texto: "Activa", clase: "bg-green-100 text-green-800" },
  vencido: { texto: "Vencida", clase: "bg-slate-200 text-slate-700" },
  vencida: { texto: "Vencida", clase: "bg-slate-200 text-slate-700" },
  rechazado: { texto: "Rechazada", clase: "bg-red-100 text-red-800" },
};

export function EstadoSuscripcion({ estado }: { estado: Suscripcion["estado_efectivo"] }) {
  const e = ESTADOS[estado];
  return <Badge className={e.clase}>{e.texto}</Badge>;
}

export function TablaSuscripciones({
  items,
  soloLectura = false,
  onAprobar,
  onRechazar,
  onCancelar,
}: {
  items: Suscripcion[];
  soloLectura?: boolean;
  onAprobar?: (s: Suscripcion) => void;
  onRechazar?: (s: Suscripcion) => void;
  onCancelar?: (s: Suscripcion) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Estudiante</TableHead>
          <TableHead>Plan</TableHead>
          <TableHead className="text-right">Monto</TableHead>
          <TableHead>Referencia QR</TableHead>
          <TableHead>Creada</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Revisado por</TableHead>
          {!soloLectura && <TableHead className="text-right">Acciones</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {items.length === 0 && (
          <TableRow>
            <TableCell colSpan={soloLectura ? 7 : 8} className="py-8 text-center text-muted-foreground">
              No hay solicitudes en esta vista.
            </TableCell>
          </TableRow>
        )}
        {items.map((s) => (
          <TableRow key={s.id}>
            <TableCell>
              <div className="font-medium">{s.usuario_email}</div>
              {s.usuario_nombre && <div className="text-xs text-muted-foreground">{s.usuario_nombre}</div>}
            </TableCell>
            <TableCell>{s.plan_nombre}</TableCell>
            <TableCell className="text-right tabular-nums">{formatoBs(s.monto_bs)}</TableCell>
            <TableCell className="font-mono text-xs">{s.referencia_qr || "—"}</TableCell>
            <TableCell>{formatoFechaHora(s.creado_en)}</TableCell>
            <TableCell>
              <EstadoSuscripcion estado={s.estado_efectivo} />
              {s.fin && s.estado === "activo" && <div className="text-xs text-muted-foreground">hasta {formatoFecha(s.fin)}</div>}
              {s.nota_admin && <div className="max-w-48 truncate text-xs text-muted-foreground" title={s.nota_admin}>{s.nota_admin}</div>}
            </TableCell>
            <TableCell className="text-xs">{s.revisado_por_email || "—"}</TableCell>
            {!soloLectura && (
              <TableCell className="text-right">
                <div className="flex justify-end gap-2">
                  {s.estado === "pendiente" && (
                    <>
                      <Button size="sm" onClick={() => onAprobar?.(s)}>
                        Aprobar
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => onRechazar?.(s)}>
                        Rechazar
                      </Button>
                    </>
                  )}
                  {s.estado_efectivo === "activo" && (
                    <Button size="sm" variant="outline" onClick={() => onCancelar?.(s)}>
                      Cancelar
                    </Button>
                  )}
                </div>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
