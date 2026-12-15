import type { Metadata } from "next";
import { FormularioOnboarding } from "@/features/perfil/FormularioOnboarding";

export const metadata: Metadata = { title: "Tu plan de estudio · Apprueba" };

export default function PaginaOnboarding() {
  return <FormularioOnboarding />;
}
