"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import type { Calificacion } from "@/components/Flashcard";
import { DialogoLimiteFreemium } from "@/components/DialogoLimiteFreemium";
import { Tarjeta as TarjetaBase } from "@/components/base/Tarjeta";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { api, desenvolver } from "@/lib/api/cliente";
import { ErrorApi, esLimiteFreemium, mensajeDeError } from "@/lib/api/errores";
import { FiltrosFeed } from "./FiltrosFeed";
import { PanelComentarios } from "./PanelComentarios";
import { estaRespondida, TarjetaFeed, type EstadoTarjeta } from "./TarjetaFeed";
import { useAtajosTeclado } from "./useAtajosTeclado";
import { FILTROS_FEED, useFeed, type FiltroFeed, type TarjetaFeed as Tarjeta } from "./useFeed";

const TECLAS_OPCION: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, "1": 0, "2": 1, "3": 2, "4": 3 };
export const MENSAJE_BLOQUEO_COMENTARIOS = "Responde primero para ver los comentarios";
export const MENSAJE_FALLO_RESPUESTA = "No pudimos enviar tu respuesta. Revisa tu conexión e inténtalo de nuevo.";

function leerFiltro(valor: string | null): FiltroFeed {
  return FILTROS_FEED.includes(valor as FiltroFeed) ? (valor as FiltroFeed) : "para_ti";
}

export function Feed() {
  const router = useRouter();
  const ruta = usePathname();
  const busqueda = useSearchParams();
  const filtro = leerFiltro(busqueda.get("filtro"));
  const materiasTexto = busqueda.get("materias") ?? "";
  const materiaIds = useMemo(() => materiasTexto.split(",").filter(Boolean), [materiasTexto]);

  const feed = useFeed({ filtro, materiaIds });
  const { tarjetas, alVer, actualizar, quitar, mostrarLimite } = feed;
  const [estados, setEstados] = useState<Record<string, EstadoTarjeta>>({});
  const [actual, setActual] = useState(0);
  const [comentariosDe, setComentariosDe] = useState<string | null>(null);
  const contenedor = useRef<HTMLDivElement>(null);
  const nodos = useRef<Map<number, HTMLElement>>(new Map());
  const pendientesSociales = useRef<Set<string>>(new Set());
  /** Respuestas en camino: bloquea el doble toque antes de que React vuelva a pintar. */
  const enviandoRespuesta = useRef<Set<string>>(new Set());

  // Al cambiar de filtro se vuelve a la primera tarjeta.
  useEffect(() => {
    setActual(0);
    setEstados({});
    contenedor.current?.scrollTo?.({ top: 0 });
  }, [filtro, materiasTexto]);

  useEffect(() => {
    alVer(actual);
  }, [actual, alVer]);

  const fijarEstado = useCallback((id: string, cambios: Partial<EstadoTarjeta>) => {
    setEstados((e) => ({ ...e, [id]: { ...e[id], ...cambios } }));
  }, []);

  function cambiarFiltros(f: FiltroFeed, m: string[]) {
    const p = new URLSearchParams();
    if (f !== "para_ti") p.set("filtro", f);
    if (m.length) p.set("materias", m.join(","));
    const q = p.toString();
    router.replace(q ? `${ruta}?${q}` : ruta);
  }

  const totalDiapositivas = tarjetas.length + (feed.agotado ? 1 : 0);
  function ir(indice: number) {
    const destino = Math.max(0, Math.min(indice, totalDiapositivas - 1));
    setActual(destino);
    // Solo se desplaza el carril del feed: scrollIntoView movería también la página y ocultaría los filtros.
    const el = contenedor.current;
    const nodo = nodos.current.get(destino);
    if (el && nodo) el.scrollTo?.({ top: nodo.offsetTop, behavior: "smooth" });
  }

  function alDesplazar() {
    const el = contenedor.current;
    if (!el || el.clientHeight === 0) return;
    const i = Math.round(el.scrollTop / el.clientHeight);
    if (i !== actual) setActual(i);
  }

  async function responder(t: Tarjeta, opcion: number) {
    const e = estados[t.id];
    if (t.tipo !== "opcion_multiple" || e?.resultado || enviandoRespuesta.current.has(t.id)) return;
    enviandoRespuesta.current.add(t.id);
    fijarEstado(t.id, { seleccion: opcion, enviando: true });
    try {
      const r = desenvolver(await api.POST("/v1/sesiones/responder", { body: { pregunta_id: t.id, opcion_elegida: opcion } }));
      fijarEstado(t.id, {
        enviando: false,
        resultado: { indiceCorrecto: r.indice_correcto, explicacion: r.explicacion, esCorrecta: r.es_correcta },
      });
    } catch (err) {
      fijarEstado(t.id, { enviando: false, seleccion: undefined });
      if (esLimiteFreemium(err)) mostrarLimite();
      else toast.error(err instanceof ErrorApi ? mensajeDeError(err) : MENSAJE_FALLO_RESPUESTA);
    } finally {
      enviandoRespuesta.current.delete(t.id);
    }
  }

  async function voltear(t: Tarjeta) {
    if (t.tipo !== "flashcard") return;
    const e = estados[t.id];
    if (e?.revelado) {
      fijarEstado(t.id, { volteada: !e.volteada });
      return;
    }
    if (e?.enviando) return;
    fijarEstado(t.id, { enviando: true });
    try {
      const r = desenvolver(
        await api.GET("/v1/flashcards/{pregunta_id}/revelar", { params: { path: { pregunta_id: t.id } } }),
      );
      fijarEstado(t.id, { enviando: false, volteada: true, revelado: { reverso: r.reverso, explicacion: r.explicacion } });
    } catch (err) {
      fijarEstado(t.id, { enviando: false });
      if (esLimiteFreemium(err)) mostrarLimite();
      else toast.error(mensajeDeError(err));
    }
  }

  async function calificar(t: Tarjeta, calificacion: Calificacion) {
    const e = estados[t.id];
    if (e?.intervaloDias !== undefined || e?.enviando) return;
    fijarEstado(t.id, { enviando: true });
    try {
      const r = desenvolver(
        await api.POST("/v1/flashcards/{pregunta_id}/calificar", {
          params: { path: { pregunta_id: t.id } },
          body: { calificacion },
        }),
      );
      fijarEstado(t.id, { enviando: false, intervaloDias: r.intervalo_dias });
    } catch (err) {
      fijarEstado(t.id, { enviando: false });
      toast.error(mensajeDeError(err));
    }
  }

  /** Cambio optimista con reversión si falla. */
  async function alternarSocial(t: Tarjeta, tipo: "like" | "favorita") {
    const clave = `${tipo}:${t.id}`;
    if (pendientesSociales.current.has(clave)) return;
    pendientesSociales.current.add(clave);
    const previo = { me_gusta: t.me_gusta, likes_count: t.likes_count, es_favorita: t.es_favorita, favoritas_count: t.favoritas_count };
    try {
      if (tipo === "like") {
        const nuevo = !t.me_gusta;
        actualizar(t.id, { me_gusta: nuevo, likes_count: Math.max(0, t.likes_count + (nuevo ? 1 : -1)) });
        const r = desenvolver(
          await api.PUT("/v1/preguntas/{pregunta_id}/like", { params: { path: { pregunta_id: t.id } }, body: { me_gusta: nuevo } }),
        );
        actualizar(t.id, { me_gusta: r.me_gusta, likes_count: r.likes_count });
      } else {
        const nuevo = !t.es_favorita;
        actualizar(t.id, { es_favorita: nuevo, favoritas_count: Math.max(0, t.favoritas_count + (nuevo ? 1 : -1)) });
        const r = desenvolver(
          await api.PUT("/v1/preguntas/{pregunta_id}/favorita", {
            params: { path: { pregunta_id: t.id } },
            body: { es_favorita: nuevo },
          }),
        );
        actualizar(t.id, { es_favorita: r.es_favorita, favoritas_count: r.favoritas_count });
      }
    } catch (err) {
      actualizar(t.id, previo);
      toast.error(mensajeDeError(err));
    } finally {
      pendientesSociales.current.delete(clave);
    }
  }

  async function compartir(t: Tarjeta) {
    try {
      const r = desenvolver(await api.POST("/v1/preguntas/{pregunta_id}/compartir", { params: { path: { pregunta_id: t.id } } }));
      actualizar(t.id, { compartidos_count: r.compartidos_count });
      if (typeof navigator.share === "function") {
        await navigator.share({ text: r.texto_compartir }).catch(() => undefined);
      } else {
        await navigator.clipboard.writeText(r.texto_compartir);
        toast.success("Copiado");
      }
    } catch (err) {
      toast.error(mensajeDeError(err));
    }
  }

  async function ocultar(t: Tarjeta) {
    try {
      desenvolver(
        await api.PUT("/v1/preguntas/{pregunta_id}/ocultar", { params: { path: { pregunta_id: t.id } }, body: { oculta: true } }),
      );
      quitar(t.id);
      toast("Listo, no volverás a ver esta pregunta.");
    } catch (err) {
      toast.error(mensajeDeError(err));
    }
  }

  function abrirComentarios(t: Tarjeta) {
    if (!estaRespondida(t, estados[t.id])) {
      toast.info(MENSAJE_BLOQUEO_COMENTARIOS);
      return;
    }
    setComentariosDe(t.id);
  }

  const tarjetaActual = tarjetas[actual];
  const atajos: Record<string, () => void> = {
    ArrowDown: () => ir(actual + 1),
    ArrowUp: () => ir(actual - 1),
    " ": () => tarjetaActual && void voltear(tarjetaActual),
  };
  for (const [tecla, opcion] of Object.entries(TECLAS_OPCION)) {
    atajos[tecla] = () => {
      if (tarjetaActual && opcion < (tarjetaActual.opciones?.length ?? 0)) void responder(tarjetaActual, opcion);
    };
  }
  useAtajosTeclado(atajos);

  const cargandoInicial = feed.cargando && tarjetas.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-gutter-sm md:gap-gutter-md">
      <FiltrosFeed filtro={filtro} materiaIds={materiaIds} onCambiar={cambiarFiltros} />

      <div
        ref={contenedor}
        onScroll={alDesplazar}
        className="relative h-[calc(100dvh-14rem)] snap-y snap-mandatory overflow-x-hidden overflow-y-scroll overscroll-contain lg:h-[calc(100dvh-9rem)]"
      >
        {cargandoInicial && <Skeleton aria-label="Cargando preguntas" className="h-full w-full max-w-[600px] rounded-tarjeta" />}
        {feed.error != null && tarjetas.length === 0 && (
          <div className="flex h-full items-center">
            <TarjetaBase role="alert" className="flex w-full max-w-[600px] flex-col items-center gap-gutter-md p-gutter-lg text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-error-superficie text-error">
                <AlertCircle className="size-6" aria-hidden />
              </span>
              <p className="text-headline-md-mobile md:text-headline-md">No pudimos cargar tus preguntas.</p>
              <p className="text-body-md-mobile text-muted-foreground">{mensajeDeError(feed.error)}</p>
              <Button variant="principal" className="w-full" onClick={() => void feed.cargarMas()}>
                Reintentar
              </Button>
            </TarjetaBase>
          </div>
        )}
        {tarjetas.map((t, i) => (
          <TarjetaFeed
            key={t.id}
            ref={(el) => {
              if (el) nodos.current.set(i, el);
              else nodos.current.delete(i);
            }}
            tarjeta={t}
            indice={i}
            estado={estados[t.id]}
            acciones={{
              onResponder: (o) => void responder(t, o),
              onVoltear: () => void voltear(t),
              onCalificar: (c) => void calificar(t, c),
              onLike: () => void alternarSocial(t, "like"),
              onFavorita: () => void alternarSocial(t, "favorita"),
              onComentarios: () => abrirComentarios(t),
              onCompartir: () => void compartir(t),
              onOcultar: () => void ocultar(t),
            }}
          />
        ))}
        {feed.agotado && (
          <section
            ref={(el) => {
              if (el) nodos.current.set(tarjetas.length, el);
            }}
            className="flex h-full snap-start items-center"
          >
            <TarjetaBase className="flex w-full max-w-[600px] flex-col items-center gap-gutter-md p-gutter-lg text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-exito-superficie text-exito">
                <CheckCircle2 className="size-6" aria-hidden />
              </span>
              <h2 className="text-headline-md-mobile md:text-headline-md">¡Completaste todas las preguntas nuevas de esta selección!</h2>
              <div className="flex w-full flex-col gap-gutter-xs">
                <Button asChild variant="principal">
                  <Link href="/para-ti?filtro=errores">Repasar errores</Link>
                </Button>
                <Button asChild variant="secundario">
                  <Link href="/para-ti?filtro=favoritas">Ver favoritas</Link>
                </Button>
              </div>
            </TarjetaBase>
          </section>
        )}
      </div>

      <PanelComentarios
        preguntaId={comentariosDe}
        onCerrar={() => setComentariosDe(null)}
        onPublicado={(id) => {
          const t = tarjetas.find((x) => x.id === id);
          if (t) actualizar(id, { comentarios_count: t.comentarios_count + 1 });
        }}
      />

      <DialogoLimiteFreemium abierto={feed.limiteAlcanzado} onCerrar={feed.cerrarLimite} />
    </div>
  );
}
