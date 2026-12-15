import type { Metadata } from "next";
import { SelectorSimulacro } from "@/features/simulacro/SelectorSimulacro";

export const metadata: Metadata = { title: "Simulacro · Apprueba" };

export default function Pagina() {
  return <SelectorSimulacro />;
}
