import { PaginaDiagnostico } from "@/features/diagnostico/PaginaDiagnostico";

export const metadata = { title: "Diagnóstico — Apprueba" };

export default function Pagina() {
  return (
    <div className="min-h-dvh bg-gradient-to-b from-hero via-background to-secondary">
      <PaginaDiagnostico />
    </div>
  );
}
