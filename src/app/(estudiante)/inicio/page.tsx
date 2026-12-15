import type { Metadata } from "next";
import { PaginaInicio } from "@/features/estudiante/PaginaInicio";

export const metadata: Metadata = { title: "Inicio · Apprueba" };

export default function Inicio() {
  return <PaginaInicio />;
}
