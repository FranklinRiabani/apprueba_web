import type { Metadata } from "next";
import { SesionSimulacro } from "@/features/simulacro/SesionSimulacro";

export const metadata: Metadata = { title: "Simulacro en curso · Apprueba" };

export default function Pagina() {
  return <SesionSimulacro />;
}
