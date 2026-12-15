import { PaginaDiagnostico } from "@/features/diagnostico/PaginaDiagnostico";

export const metadata = { title: "Diagnóstico — Apprueba" };

export default function Pagina() {
  return (
    <main className="min-h-dvh bg-background px-4 py-6">
      <PaginaDiagnostico />
    </main>
  );
}
