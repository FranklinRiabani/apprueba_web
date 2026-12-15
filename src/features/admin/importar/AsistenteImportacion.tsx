"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectNativo } from "@/components/ui/select-nativo";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoEntero } from "@/lib/formato";
import { TablaErrores } from "./TablaErrores";
import { MAX_BYTES_CSV, useImportacion, type Importacion, type TipoImportacion } from "./useImportacion";

const PLANTILLAS: Record<TipoImportacion, { href: string; texto: string }> = {
  opcion_multiple: { href: "/plantillas/multiple_ejemplo.csv", texto: "Descargar plantilla de opción múltiple" },
  flashcard: { href: "/plantillas/flashcards_ejemplo.csv", texto: "Descargar plantilla de flashcards" },
};

/** Tipo → archivo → Validar (dry run) → Importar (confirmado) → resumen. Cambiar tipo o archivo reinicia. */
export function AsistenteImportacion() {
  const { enviar, enviando, variables } = useImportacion();
  const [tipo, setTipo] = useState<TipoImportacion>("opcion_multiple");
  const [archivo, setArchivo] = useState<File | null>(null);
  const [errorArchivo, setErrorArchivo] = useState<string | null>(null);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [validacion, setValidacion] = useState<Importacion | null>(null);
  const [resultado, setResultado] = useState<Importacion | null>(null);
  const [confirmando, setConfirmando] = useState(false);

  function reiniciar() {
    setValidacion(null);
    setResultado(null);
    setErrorServidor(null);
  }

  function elegirArchivo(f: File | null) {
    reiniciar();
    if (f && f.size > MAX_BYTES_CSV) {
      setArchivo(null);
      setErrorArchivo("El archivo supera el límite de 5 MB. Divídelo en partes más pequeñas.");
      return;
    }
    setErrorArchivo(null);
    setArchivo(f);
  }

  function validar() {
    if (!archivo) return;
    reiniciar();
    enviar(
      { archivo, tipo, dryRun: true },
      { onSuccess: setValidacion, onError: (e) => setErrorServidor(mensajeDeError(e)) },
    );
  }

  function importar() {
    setConfirmando(false);
    if (!archivo) return;
    enviar(
      { archivo, tipo, dryRun: false },
      { onSuccess: setResultado, onError: (e) => setErrorServidor(mensajeDeError(e)) },
    );
  }

  const validando = enviando && variables?.dryRun === true;
  const importando = enviando && variables?.dryRun === false;
  const puedeImportar = !!validacion && validacion.errores.length === 0 && !resultado && !enviando;

  return (
    <div className="max-w-3xl space-y-5">
      <div className="space-y-4 rounded-2xl bg-card p-5 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="importar-tipo">Tipo de pregunta</Label>
            <SelectNativo
              id="importar-tipo"
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value as TipoImportacion);
                reiniciar();
              }}
            >
              <option value="opcion_multiple">Opción múltiple</option>
              <option value="flashcard">Flashcard</option>
            </SelectNativo>
            <a href={PLANTILLAS[tipo].href} download className="inline-block text-sm text-primary hover:underline">
              {PLANTILLAS[tipo].texto}
            </a>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="importar-archivo">Archivo CSV</Label>
            <Input
              id="importar-archivo"
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => elegirArchivo(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">UTF-8, máximo 5 MB.</p>
          </div>
        </div>
        {errorArchivo && (
          <p role="alert" className="text-sm text-error">
            {errorArchivo}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={!archivo || enviando} aria-busy={validando} onClick={validar}>
            Validar
          </Button>
          <Button disabled={!puedeImportar} aria-busy={importando} onClick={() => setConfirmando(true)}>
            Importar
          </Button>
        </div>
        {validando && <p className="text-sm text-muted-foreground">Validando el archivo…</p>}
        {importando && <p className="text-sm text-muted-foreground">Importando preguntas…</p>}
      </div>

      {errorServidor && (
        <p role="alert" className="rounded-xl border border-error/30 bg-red-50 p-3 text-sm text-error">
          {errorServidor}
        </p>
      )}

      {validacion && (
        <div className="space-y-3">
          <p className={validacion.errores.length ? "font-medium text-error" : "font-medium text-exito"}>
            {formatoEntero(validacion.validas)} filas válidas de {formatoEntero(validacion.total_filas)}
            {validacion.errores.length > 0 && ` · corrige ${validacion.errores.length === 1 ? "el error" : "los errores"} y vuelve a validar`}
          </p>
          {validacion.errores.length > 0 && <TablaErrores errores={validacion.errores} />}
        </div>
      )}

      {resultado && (
        <div role="status" className="space-y-2 rounded-2xl border border-exito/30 bg-green-50 p-5">
          <p className="font-bold">Importación completada ✅</p>
          <ul className="space-y-0.5 text-sm">
            <li>Insertadas: {formatoEntero(resultado.insertadas)}</li>
            <li>Actualizadas: {formatoEntero(resultado.actualizadas)}</li>
            <li>Gratuitas en total: {formatoEntero(resultado.total_gratuitas_en_bd)}</li>
          </ul>
          {resultado.aviso_gratuitas && (
            <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{resultado.aviso_gratuitas}</p>
          )}
        </div>
      )}

      <AlertDialog open={confirmando} onOpenChange={setConfirmando}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Importar {validacion ? formatoEntero(validacion.validas) : ""} preguntas?</AlertDialogTitle>
            <AlertDialogDescription>
              Las filas con un id existente se actualizarán; las nuevas se agregarán al banco.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Volver</AlertDialogCancel>
            <AlertDialogAction onClick={importar}>Sí, importar</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
