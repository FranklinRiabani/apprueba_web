import { AsistenteImportacion } from "@/features/admin/importar/AsistenteImportacion";

export default function Pagina() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary-dark">Importar preguntas</h1>
      <p className="max-w-3xl text-sm text-muted-foreground">
        Sube un CSV con el formato de la plantilla. Primero se valida sin guardar nada; si no hay errores, podrás importarlo.
      </p>
      <AsistenteImportacion />
    </div>
  );
}
