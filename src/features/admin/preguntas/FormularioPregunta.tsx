"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { LETRAS } from "@/components/BotonOpcion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectNativo } from "@/components/ui/select-nativo";
import { Textarea } from "@/components/ui/textarea";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { ErrorApi, mensajeDeError } from "@/lib/api/errores";
import {
  MAX_OPCIONES,
  MIN_OPCIONES,
  aCuerpo,
  aCuerpoEdicion,
  erroresDe,
  esquemaPregunta,
  valoresDesde,
  valoresIniciales,
  type TipoPregunta,
  type ValoresPregunta,
} from "./esquemaPregunta";
import { useMateriasAdmin } from "./useMaterias";
import { VistaPreviaEstudiante } from "./VistaPreviaEstudiante";

type Pregunta = components["schemas"]["PreguntaAdminOut"];

function MensajeCampo({ id, texto }: { id: string; texto?: string }) {
  if (!texto) return null;
  return (
    <p id={id} className="text-sm text-error">
      {texto}
    </p>
  );
}

export function FormularioPregunta({ pregunta }: { pregunta?: Pregunta }) {
  const editando = !!pregunta;
  const router = useRouter();
  const qc = useQueryClient();
  const materias = useMateriasAdmin();
  const [v, setV] = useState<ValoresPregunta>(() => (pregunta ? valoresDesde(pregunta) : valoresIniciales()));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  const cambiar = (cambios: Partial<ValoresPregunta>) => setV((prev) => ({ ...prev, ...cambios }));

  // Al crear, preselecciona la primera materia cuando llegan.
  const primeraMateria = materias.data?.[0]?.id;
  useEffect(() => {
    if (primeraMateria) setV((prev) => (prev.materia_id ? prev : { ...prev, materia_id: primeraMateria }));
  }, [primeraMateria]);

  const guardar = useMutation({
    mutationFn: async (valores: ValoresPregunta) => {
      if (pregunta) {
        return desenvolver(
          await api.PUT("/v1/admin/preguntas/{pregunta_id}", {
            params: { path: { pregunta_id: pregunta.id } },
            body: aCuerpoEdicion(valores),
          }),
        );
      }
      return desenvolver(await api.POST("/v1/admin/preguntas", { body: aCuerpo(valores) }));
    },
    onSuccess: (p) => {
      void qc.invalidateQueries({ queryKey: ["admin", "preguntas"] });
      void qc.invalidateQueries({ queryKey: ["admin", "pregunta", p.id] });
      if (editando) {
        toast.success("Cambios guardados.");
      } else {
        toast.success("Pregunta creada.");
        router.push(`/admin/preguntas/${p.id}`);
      }
    },
    onError: (e) => {
      if (e instanceof ErrorApi && e.status === 409 && e.code === "ID_DUPLICADO") {
        setErrores((prev) => ({ ...prev, id: e.mensaje }));
        return;
      }
      setErrorServidor(mensajeDeError(e));
    },
  });

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErrorServidor(null);
    const encontrados = erroresDe(esquemaPregunta.safeParse(v));
    if (editando) delete encontrados.id; // el id ya existe y no se envía al editar
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    guardar.mutate(v);
  }

  function cambiarOpcion(i: number, texto: string) {
    cambiar({ opciones: v.opciones.map((o, j) => (j === i ? texto : o)) });
  }

  function quitarOpcion(i: number) {
    const c = v.indice_correcto;
    cambiar({
      opciones: v.opciones.filter((_, j) => j !== i),
      indice_correcto: c === null || c === i ? null : c > i ? c - 1 : c,
    });
  }

  const nombreMateria = materias.data?.find((m) => m.id === v.materia_id)?.nombre ?? "Materia";
  const invalido = (campo: string) => (errores[campo] ? { "aria-invalid": true, "aria-describedby": `error-${campo}` } : {});

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <form noValidate onSubmit={enviar} className="space-y-5 rounded-2xl bg-card p-5 shadow-sm">
        {!editando && (
          <div className="space-y-1.5">
            <Label htmlFor="pregunta-id">Id (opcional)</Label>
            <Input
              id="pregunta-id"
              value={v.id}
              placeholder="Se genera solo si lo dejas vacío"
              onChange={(e) => cambiar({ id: e.target.value })}
              {...invalido("id")}
            />
            <MensajeCampo id="error-id" texto={errores.id} />
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="pregunta-materia">Materia</Label>
            <SelectNativo
              id="pregunta-materia"
              value={v.materia_id}
              onChange={(e) => cambiar({ materia_id: e.target.value })}
              {...invalido("materia_id")}
            >
              <option value="">Elige una materia</option>
              {materias.data?.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.nombre}
                </option>
              ))}
            </SelectNativo>
            <MensajeCampo id="error-materia_id" texto={errores.materia_id} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pregunta-tipo">Tipo</Label>
            <SelectNativo
              id="pregunta-tipo"
              value={v.tipo}
              disabled={editando}
              onChange={(e) => {
                const tipo = e.target.value as TipoPregunta;
                cambiar(tipo === "flashcard" ? { tipo, es_diagnostico: false } : { tipo });
              }}
            >
              <option value="opcion_multiple">Opción múltiple</option>
              <option value="flashcard">Flashcard</option>
            </SelectNativo>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="pregunta-enunciado">Enunciado</Label>
          <Textarea
            id="pregunta-enunciado"
            value={v.enunciado}
            onChange={(e) => cambiar({ enunciado: e.target.value })}
            {...invalido("enunciado")}
          />
          <MensajeCampo id="error-enunciado" texto={errores.enunciado} />
        </div>

        {v.tipo === "opcion_multiple" ? (
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">Opciones (marca la correcta)</legend>
            {v.opciones.map((o, i) => {
              const letra = LETRAS[i];
              return (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correcta"
                    className="size-4 accent-primary"
                    aria-label={`Marcar ${letra} como correcta`}
                    checked={v.indice_correcto === i}
                    onChange={() => cambiar({ indice_correcto: i })}
                  />
                  <Label htmlFor={`opcion-${i}`} className="w-20 shrink-0">
                    Opción {letra}
                  </Label>
                  <Input id={`opcion-${i}`} value={o} onChange={(e) => cambiarOpcion(i, e.target.value)} />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Quitar opción ${letra}`}
                    disabled={v.opciones.length <= MIN_OPCIONES}
                    onClick={() => quitarOpcion(i)}
                  >
                    ✕
                  </Button>
                </div>
              );
            })}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={v.opciones.length >= MAX_OPCIONES}
              onClick={() => cambiar({ opciones: [...v.opciones, ""] })}
            >
              Agregar opción
            </Button>
            <MensajeCampo id="error-opciones" texto={errores.opciones} />
            <MensajeCampo id="error-indice_correcto" texto={errores.indice_correcto} />
          </fieldset>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="pregunta-reverso">Reverso</Label>
            <Textarea
              id="pregunta-reverso"
              value={v.reverso}
              onChange={(e) => cambiar({ reverso: e.target.value })}
              {...invalido("reverso")}
            />
            <MensajeCampo id="error-reverso" texto={errores.reverso} />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="pregunta-explicacion">Explicación</Label>
          <Textarea
            id="pregunta-explicacion"
            value={v.explicacion}
            onChange={(e) => cambiar({ explicacion: e.target.value })}
            {...invalido("explicacion")}
          />
          <MensajeCampo id="error-explicacion" texto={errores.explicacion} />
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={v.es_gratuita}
              onChange={(e) => cambiar({ es_gratuita: e.target.checked })}
            />
            Gratuita
          </label>
          {v.tipo === "opcion_multiple" && (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                checked={v.es_diagnostico}
                onChange={(e) => cambiar({ es_diagnostico: e.target.checked })}
              />
              De diagnóstico
            </label>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              checked={v.activa}
              onChange={(e) => cambiar({ activa: e.target.checked })}
            />
            Activa
          </label>
          <div className="flex items-center gap-2">
            <Label htmlFor="pregunta-orden">Orden</Label>
            <Input
              id="pregunta-orden"
              inputMode="numeric"
              className="w-24"
              value={v.orden}
              onChange={(e) => cambiar({ orden: e.target.value })}
              {...invalido("orden")}
            />
          </div>
        </div>
        <MensajeCampo id="error-es_diagnostico" texto={errores.es_diagnostico} />
        <MensajeCampo id="error-orden" texto={errores.orden} />

        {errorServidor && (
          <p role="alert" className="rounded-xl border border-error/30 bg-red-50 p-3 text-sm text-error">
            {errorServidor}
          </p>
        )}
        <Button type="submit" disabled={guardar.isPending}>
          {editando ? "Guardar cambios" : "Crear pregunta"}
        </Button>
      </form>
      <div className="lg:sticky lg:top-6 lg:self-start">
        <VistaPreviaEstudiante valores={v} materia={nombreMateria} />
      </div>
    </div>
  );
}
