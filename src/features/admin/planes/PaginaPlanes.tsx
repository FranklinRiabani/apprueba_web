"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { mensajeDeError } from "@/lib/api/errores";
import { usePlanesAdmin } from "../comun/usePlanesAdmin";

type Plan = components["schemas"]["PlanAdminOut"];
type Cambios = components["schemas"]["PlanPatch"];

function FilaPlan({ plan }: { plan: Plan }) {
  const qc = useQueryClient();
  const [nombre, setNombre] = useState(plan.nombre);
  const [monto, setMonto] = useState(String(plan.monto_bs));
  const [duracion, setDuracion] = useState(String(plan.duracion_dias));
  const [activo, setActivo] = useState(plan.activo);

  const cambios: Cambios = {};
  if (nombre.trim() !== plan.nombre) cambios.nombre = nombre.trim();
  if (Number(monto) !== plan.monto_bs) cambios.monto_bs = Number(monto);
  if (Number(duracion) !== plan.duracion_dias) cambios.duracion_dias = Number(duracion);
  if (activo !== plan.activo) cambios.activo = activo;
  const hayCambios = Object.keys(cambios).length > 0;
  const valido = nombre.trim() !== "" && Number(monto) > 0 && Number.isInteger(Number(duracion)) && Number(duracion) > 0;

  const guardar = useMutation({
    mutationFn: async () =>
      desenvolver(await api.PATCH("/v1/admin/planes/{plan_id}", { params: { path: { plan_id: plan.id } }, body: cambios })),
    onSuccess: () => {
      toast.success(`Plan ${plan.nombre} actualizado.`);
      void qc.invalidateQueries({ queryKey: ["admin", "planes"] });
    },
    onError: (e) => toast.error(mensajeDeError(e)),
  });

  return (
    <TableRow>
      <TableCell className="font-mono text-xs">{plan.id}</TableCell>
      <TableCell>
        <Input aria-label={`Nombre ${plan.nombre}`} value={nombre} onChange={(e) => setNombre(e.target.value)} />
      </TableCell>
      <TableCell>
        <Input aria-label={`Monto ${plan.nombre}`} type="number" min={1} step="0.5" className="w-28" value={monto} onChange={(e) => setMonto(e.target.value)} />
      </TableCell>
      <TableCell>
        <Input aria-label={`Duración ${plan.nombre}`} type="number" min={1} className="w-24" value={duracion} onChange={(e) => setDuracion(e.target.value)} />
      </TableCell>
      <TableCell>
        <Switch aria-label={`Activo ${plan.nombre}`} checked={activo} onCheckedChange={setActivo} />
      </TableCell>
      <TableCell className="text-right">
        <Button size="sm" aria-label={`Guardar ${plan.nombre}`} disabled={!hayCambios || !valido || guardar.isPending} onClick={() => guardar.mutate()}>
          Guardar
        </Button>
      </TableCell>
    </TableRow>
  );
}

export function PaginaPlanes() {
  const planes = usePlanesAdmin();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary-dark">Planes</h1>
      <p className="text-sm text-muted-foreground">Los cambios de monto aplican a las solicitudes nuevas; las ya registradas conservan su monto.</p>
      <div className="rounded-2xl bg-card p-2 shadow-sm">
        {planes.isLoading && <Skeleton className="h-32 w-full" />}
        {planes.error && <p className="p-4 text-error">{mensajeDeError(planes.error)}</p>}
        {planes.data && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Id</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Monto (Bs)</TableHead>
                <TableHead>Duración (días)</TableHead>
                <TableHead>Activo</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {planes.data.map((p) => (
                <FilaPlan key={`${p.id}-${p.monto_bs}-${p.nombre}-${p.duracion_dias}-${p.activo}`} plan={p} />
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
}
