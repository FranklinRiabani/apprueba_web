const numero = new Intl.NumberFormat("es-BO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const entero = new Intl.NumberFormat("es-BO");

export function formatoBs(monto: number): string {
  return `${numero.format(monto)} Bs`;
}

export function formatoEntero(n: number): string {
  return entero.format(n);
}

/** `2026-12-15T…` → `15/12/2026` (hora La Paz). */
export function formatoFecha(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return d.toLocaleDateString("es-BO", { timeZone: "America/La_Paz", day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatoFechaHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("es-BO", {
    timeZone: "America/La_Paz",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const porcentaje = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 1 });

/** `71.5` → `71,5 %`; nulo → `—`. */
export function formatoPorcentaje(n: number | null | undefined): string {
  return n == null ? "—" : `${porcentaje.format(n)} %`;
}
