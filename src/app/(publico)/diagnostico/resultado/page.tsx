import { PaginaResultado } from "@/features/diagnostico/PaginaResultado";

export const metadata = { title: "Tu resultado — Apprueba" };

export default function Pagina() {
  return (
    <div className="min-h-dvh bg-gradient-to-b from-hero via-background to-secondary">
      <PaginaResultado />
    </div>
  );
}
