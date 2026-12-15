"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectNativo } from "@/components/ui/select-nativo";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, desenvolver } from "@/lib/api/cliente";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoFecha } from "@/lib/formato";
import { Paginador } from "../comun/Paginador";
import { useFiltrosUrl } from "../comun/useFiltrosUrl";
import { usePlanesAdmin } from "../comun/usePlanesAdmin";

const LIMITE = 20;
const ESTADOS = { libre: "Libre", usado: "Usado", expirado: "Expirado" } as const;

function FormularioGenerar() {
  const planes = usePlanesAdmin();
  const qc = useQueryClient();
  const [planId, setPlanId] = useState("");
  const [cantidad, setCantidad] = useState("10");
  const [dias, setDias] = useState("30");
  const [error, setError] = useState<string | null>(null);
  const [generados, setGenerados] = useState<string[]>([]);
  const plan = planId || planes.data?.[0]?.id || "";

  const generar = useMutation({
    mutationFn: async (body: { plan_id: string; cantidad: number; dias_expiracion: number }) =>
      desenvolver(await api.POST("/v1/admin/codigos", { body })),
    onSuccess: (r) => {
      setGenerados(r.codigos);
      toast.success(`${r.codigos.length} códigos generados.`);
      void qc.invalidateQueries({ queryKey: ["admin", "codigos"] });
    },
    onError: (e) => setError(mensajeDeError(e)),
  });

  return (
    <div className="space-y-4 rounded-2xl bg-card p-4 shadow-sm">
      <h2 className="font-semibold">Generar códigos de activación</h2>
      <form
        noValidate
        className="grid gap-3 sm:grid-cols-4 sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          const c = Number(cantidad);
          const d = Number(dias);
          if (!Number.isInteger(c) || c < 1 || c > 100) return setError("Entre 1 y 100 códigos.");
          if (!Number.isInteger(d) || d < 1 || d > 365) return setError("Entre 1 y 365 días.");
          if (!plan) return setError("Elige un plan.");
          generar.mutate({ plan_id: plan, cantidad: c, dias_expiracion: d });
        }}
      >
        <div className="space-y-1">
          <Label htmlFor="codigo-plan">Plan</Label>
          <SelectNativo id="codigo-plan" value={plan} onChange={(e) => setPlanId(e.target.value)}>
            {(planes.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </SelectNativo>
        </div>
        <div className="space-y-1">
          <Label htmlFor="codigo-cantidad">Cantidad</Label>
          <Input id="codigo-cantidad" type="number" min={1} max={100} value={cantidad} onChange={(e) => setCantidad(e.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="codigo-dias">Días de expiración</Label>
          <Input id="codigo-dias" type="number" min={1} max={365} value={dias} onChange={(e) => setDias(e.target.value)} />
        </div>
        <Button type="submit" disabled={generar.isPending}>
          Generar códigos
        </Button>
      </form>
      {error && <p className="text-sm text-error">{error}</p>}
      {generados.length > 0 && (
        <div className="space-y-2 rounded-xl border border-dashed p-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Códigos nuevos</p>
            <Button
              size="sm"
              variant="outline"
              onClick={async () => {
                await navigator.clipboard.writeText(generados.join("\n"));
                toast.success("Copiado");
              }}
            >
              <Copy /> Copiar todos
            </Button>
          </div>
          <ul className="grid grid-cols-2 gap-1 font-mono text-sm sm:grid-cols-4">
            {generados.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function PaginaCodigos() {
  const planes = usePlanesAdmin();
  const [f, setF] = useFiltrosUrl({ plan_id: "", estado: "", offset: 0 });
  const lista = useQuery({
    queryKey: ["admin", "codigos", f],
    queryFn: async () =>
      desenvolver(
        await api.GET("/v1/admin/codigos", {
          params: {
            query: {
              plan_id: f.plan_id || undefined,
              estado: (f.estado || undefined) as keyof typeof ESTADOS | undefined,
              limit: LIMITE,
              offset: f.offset,
            },
          },
        }),
      ),
  });
  const nombrePlan = (id: string) => planes.data?.find((p) => p.id === id)?.nombre ?? id;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary-dark">Códigos</h1>
      <FormularioGenerar />
      <div className="flex flex-wrap gap-3">
        <div className="w-48 space-y-1">
          <Label htmlFor="filtro-plan">Filtrar por plan</Label>
          <SelectNativo id="filtro-plan" value={f.plan_id} onChange={(e) => setF({ plan_id: e.target.value })}>
            <option value="">Todos</option>
            {(planes.data ?? []).map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </SelectNativo>
        </div>
        <div className="w-48 space-y-1">
          <Label htmlFor="filtro-estado">Estado</Label>
          <SelectNativo id="filtro-estado" value={f.estado} onChange={(e) => setF({ estado: e.target.value })}>
            <option value="">Todos</option>
            {Object.entries(ESTADOS).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </SelectNativo>
        </div>
      </div>
      <div className="rounded-2xl bg-card p-2 shadow-sm">
        {lista.isLoading && <Skeleton className="h-40 w-full" />}
        {lista.error && <p className="p-4 text-error">{mensajeDeError(lista.error)}</p>}
        {lista.data && (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead>Usado por</TableHead>
                  <TableHead>Expira</TableHead>
                  <TableHead>Creado</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lista.data.items.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">
                      No hay códigos con estos filtros.
                    </TableCell>
                  </TableRow>
                )}
                {lista.data.items.map((c) => (
                  <TableRow key={c.codigo}>
                    <TableCell className="font-mono">{c.codigo}</TableCell>
                    <TableCell>{nombrePlan(c.plan_id)}</TableCell>
                    <TableCell>
                      <Badge variant={c.estado === "libre" ? "default" : "secondary"}>{ESTADOS[c.estado]}</Badge>
                    </TableCell>
                    <TableCell className="text-xs">{c.usado_por_email || "—"}</TableCell>
                    <TableCell>{formatoFecha(c.expira_en)}</TableCell>
                    <TableCell>{formatoFecha(c.creado_en)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <Paginador total={lista.data.total} limit={LIMITE} offset={f.offset} onCambio={(offset) => setF({ offset })} />
          </>
        )}
      </div>
    </div>
  );
}
