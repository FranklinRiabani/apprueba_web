import type { Metadata } from "next";
import { PaginaEstadisticas } from "@/features/estadisticas/PaginaEstadisticas";

export const metadata: Metadata = { title: "Estadísticas · Apprueba" };

export default function Pagina() {
  return <PaginaEstadisticas />;
}
