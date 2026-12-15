import Link from "next/link";
import { FormularioPregunta } from "@/features/admin/preguntas/FormularioPregunta";

export default function Pagina() {
  return (
    <div className="space-y-4">
      <Link href="/admin/preguntas" className="text-sm text-primary hover:underline">
        ← Volver a preguntas
      </Link>
      <h1 className="text-2xl font-bold text-primary-dark">Nueva pregunta</h1>
      <FormularioPregunta />
    </div>
  );
}
