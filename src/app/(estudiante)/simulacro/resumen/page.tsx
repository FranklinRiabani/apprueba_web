import type { Metadata } from "next";
import { ResumenSimulacro } from "@/features/simulacro/ResumenSimulacro";

export const metadata: Metadata = { title: "Resultado del simulacro · Apprueba" };

export default function Pagina() {
  return <ResumenSimulacro />;
}
