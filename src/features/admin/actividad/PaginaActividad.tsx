"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Label } from "@/components/ui/label";
import { SelectNativo } from "@/components/ui/select-nativo";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoFechaHora } from "@/lib/formato";
import { Paginador } from "../comun/Paginador";
import { useFiltrosUrl } from "../comun/useFiltrosUrl";

type Accion = components["schemas"]["AccionAdminOut"];
const LIMITE = 30;

/** Acciones que registra `auditar(...)` en el backend. */
export const ACCIONES: Record<string, string> = {
  "suscripcion.aprobar": "Aprobó una suscripción",
  "suscripcion.rechazar": "Rechazó una suscripción",
  "suscripcion.cancelar": "Canceló una suscripción",
  "suscripcion.manual": "Activó una suscripción manual",
  "codigos.generar": "Generó códigos",
  "plan.editar": "Editó un plan",
  "pregunta.crear": "Creó una pregunta",
  "pregunta.editar": "Editó una pregunta",
  "pregunta.activar": "Activó una pregunta",
  "pregunta.desactivar": "Desactivó una pregunta",
  "preguntas.importar": "Importó preguntas",
  "comentario.ocultar": "Ocultó un comentario",
  "comentario.restaurar": "Restauró un comentario",
};

const RUTAS_OBJETO: Record<string, (id: string) => string> = {
  pregunta: (id) => `/admin/preguntas/${encodeURIComponent(id)}`,
  usuario: (id) => `/admin/usuarios/${encodeURIComponent(id)}`,
};

function Objeto({ a }: { a: Accion }) {
  if (!a.objeto_id) return <span className="text-muted-foreground">{a.objeto_tipo}</span>;
  const ruta = RUTAS_OBJETO[a.objeto_tipo]?.(a.objeto_id);
  return (
    <span>
      <span className="text-muted-foreground">{a.objeto_tipo} · </span>
      {ruta ? (
        <Link href={ruta} className="font-mono text-primary hover:underline">
          {a.objeto_id}
        </Link>
      ) : (
        <span className="font-mono">{a.objeto_id}</span>
      )}
    </span>
  );
}

export function PaginaActividad() {
  const [f, setF] = useFiltrosUrl({ accion: "", offset: 0 });
  const lista = useQuery({
    queryKey: ["admin", "acciones", f],
    queryFn: async () =>
      desenvolver(
        await api.GET("/v1/admin/acciones", {
          params: { query: { accion: f.accion || undefined, limit: LIMITE, offset: f.offset } },
        }),
      ),
  });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary-dark">Actividad</h1>
      <div className="w-72 space-y-1">
        <Label htmlFor="filtro-accion">Acción</Label>
        <SelectNativo id="filtro-accion" value={f.accion} onChange={(e) => setF({ accion: e.target.value })}>
          <option value="">Todas</option>
          {Object.entries(ACCIONES).map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </SelectNativo>
      </div>
      {lista.isLoading && <Skeleton className="h-40 w-full" />}
      {lista.error && <p className="text-error">{mensajeDeError(lista.error)}</p>}
      {lista.data && (
        <>
          {lista.data.items.length === 0 ? (
            <p className="rounded-2xl bg-card p-8 text-center text-muted-foreground shadow-sm">Sin actividad registrada.</p>
          ) : (
            <div className="rounded-2xl bg-card shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Administrador</TableHead>
                    <TableHead>Acción</TableHead>
                    <TableHead>Objeto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lista.data.items.map((a) => (
                    <TableRow key={a.id}>
                      <TableCell>{formatoFechaHora(a.creado_en)}</TableCell>
                      <TableCell>{a.admin_email ?? "Clave de servicio"}</TableCell>
                      <TableCell>{ACCIONES[a.accion] ?? a.accion}</TableCell>
                      <TableCell>
                        <Objeto a={a} />
                      </TableCell>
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
