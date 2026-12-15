import { PaginaResultado } from "@/features/diagnostico/PaginaResultado";

export const metadata = { title: "Tu resultado — Apprueba" };

export default function Pagina() {
  return (
    <main className="min-h-dvh bg-background px-4 py-8">
      <PaginaResultado />
    </main>
  );
}
