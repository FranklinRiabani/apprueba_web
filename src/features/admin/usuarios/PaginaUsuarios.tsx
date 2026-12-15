"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { SelectNativo } from "@/components/ui/select-nativo";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, desenvolver } from "@/lib/api/cliente";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoEntero, formatoFecha, formatoFechaHora } from "@/lib/formato";
import { Buscador } from "../comun/Buscador";
import { Paginador } from "../comun/Paginador";
import { useFiltrosUrl } from "../comun/useFiltrosUrl";

const LIMITE = 20;

export function PlanUsuario({ estado, fin }: { estado: "free" | "activo"; fin: string | null }) {
  return estado === "activo" ? (
    <Badge className="bg-green-100 text-green-800">Pro hasta {formatoFecha(fin)}</Badge>
  ) : (
    <Badge variant="secondary">Free</Badge>
  );
}

export function PaginaUsuarios() {
  const [f, setF] = useFiltrosUrl({ plan: "", q: "", offset: 0 });
  const lista = useQuery({
    queryKey: ["admin", "usuarios", f],
    queryFn: async () =>
      desenvolver(
        await api.GET("/v1/admin/usuarios", {
          params: {
            query: {
              plan: (f.plan || undefined) as "free" | "pro" | undefined,
              q: f.q || undefined,
              limit: LIMITE,
              offset: f.offset,
            },
          },
        }),
      ),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary-dark">Usuarios</h1>
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-40 space-y-1">
          <Label htmlFor="filtro-plan">Plan</Label>
          <SelectNativo id="filtro-plan" value={f.plan} onChange={(e) => setF({ plan: e.target.value })}>
            <option value="">Todos</option>
            <option value="free">Free</option>
            <option value="pro">Pro</option>
          </SelectNativo>
        </div>
        <div className="min-w-64 flex-1">
          <Buscador valor={f.q} onBuscar={(q) => setF({ q })} placeholder="Buscar por correo o nombre" />
        </div>
      </div>
      {lista.isLoading && <Skeleton className="h-40 w-full" />}
      {lista.error && <p className="text-error">{mensajeDeError(lista.error)}</p>}
      {lista.data && (
        <>
          {lista.data.items.length === 0 ? (
            <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground shadow-sm">No hay usuarios con estos filtros.</p>
          ) : (
            <div className="rounded-2xl bg-card shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Correo</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead className="text-right">Respondidas</TableHead>
                    <TableHead>Última actividad</TableHead>
                    <TableHead>Registro</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lista.data.items.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell>
                        <Link href={`/admin/usuarios/${u.id}`} className="font-medium text-primary hover:underline">
                          {u.email}
                        </Link>
                      </TableCell>
                      <TableCell>{u.nombre ?? "—"}</TableCell>
                      <TableCell>
                        <PlanUsuario estado={u.plan_estado} fin={u.plan_fin} />
                      </TableCell>
                      <TableCell className="text-right">{formatoEntero(u.respondidas)}</TableCell>
                      <TableCell>{formatoFechaHora(u.ultima_actividad)}</TableCell>
                      <TableCell>{formatoFecha(u.creado_en)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <Paginador total={lista.data.total} limit={LIMITE} offset={f.offset} onCambio={(offset) => setF({ offset })} />
        </>
      )}
    </div>
  );
}
