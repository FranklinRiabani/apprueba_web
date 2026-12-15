import type { components } from "@/lib/api/esquema";
import { formatoBs, formatoEntero } from "@/lib/formato";

type Resumen = components["schemas"]["ResumenAdminOut"];

export function TarjetasKpi({ resumen }: { resumen: Resumen }) {
  const kpis = [
    { titulo: "Usuarios", valor: formatoEntero(resumen.usuarios_total), detalle: `+${resumen.usuarios_nuevos_7d} en 7 días` },
    { titulo: "Activos hoy", valor: formatoEntero(resumen.usuarios_activos_hoy), detalle: `${resumen.usuarios_activos_7d} en 7 días` },
    { titulo: "Suscripciones activas", valor: formatoEntero(resumen.suscripciones_activas), detalle: `${resumen.suscripciones_pendientes} pendientes` },
    { titulo: "Ingresos del mes", valor: formatoBs(resumen.ingresos_mes_bs), detalle: "Pagos aprobados" },
    { titulo: "Diagnósticos", valor: formatoEntero(resumen.diagnosticos_total), detalle: `${resumen.diagnosticos_vinculados} vinculados a una cuenta` },
    { titulo: "Comentarios reportados", valor: formatoEntero(resumen.comentarios_reportados_pendientes), detalle: "Por revisar" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <div key={k.titulo} className="rounded-2xl bg-card p-4 shadow-sm">
          <p className="text-xs font-medium text-muted-foreground">{k.titulo}</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-primary-dark">{k.valor}</p>
          <p className="mt-1 text-xs text-muted-foreground">{k.detalle}</p>
        </div>
      ))}
    </div>
  );
}
