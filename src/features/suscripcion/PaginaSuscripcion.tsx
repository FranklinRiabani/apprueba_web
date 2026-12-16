"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Download, MessageCircle, Minus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Tarjeta } from "@/components/base/Tarjeta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { usePerfil } from "@/features/perfil/usePerfil";
import { api, desenvolver } from "@/lib/api/cliente";
import type { components } from "@/lib/api/esquema";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoBs, formatoFecha } from "@/lib/formato";
import { cn } from "@/lib/utils";

type Plan = components["schemas"]["PlanOut"];

export const MENSAJE_ACTIVADO = "¡Plan Pro activado! Ya tienes acceso a las +5,000 preguntas";

/** `https://wa.me/<solo dígitos>?text=…` con el plan y el correo del estudiante. */
export function urlWhatsapp(telefono: string, plan: string, email: string): string {
  const texto = `Hola, realicé el pago QR para Apprueba (plan ${plan}). Mi correo es ${email}.`;
  return `https://wa.me/${telefono.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`;
}

export function planRecomendado(planes: Plan[]): Plan | undefined {
  return planes.reduce<Plan | undefined>((mejor, p) => (!mejor || p.duracion_dias > mejor.duracion_dias ? p : mejor), undefined);
}

const COMPARATIVA: [string, string | boolean, string | boolean][] = [
  ["Preguntas", "500", "+5,000"],
  ["Feed Para ti y flashcards", true, true],
  ["Repasar errores y favoritas", true, true],
  ["Simulacros cronometrados", "Con preguntas gratuitas", "Con todo el banco"],
  ["Estadísticas por materia", true, true],
];

function Celda({ valor }: { valor: string | boolean }) {
  if (valor === true) return <Check className="mx-auto size-5 text-exito" aria-label="Incluido" />;
  if (valor === false) return <Minus className="mx-auto size-5 text-muted-foreground" aria-label="No incluido" />;
  return <>{valor}</>;
}

/** S11 — Suscripción por QR: comparativa, pasos (plan, QR, comprobante) y canje de código. */
export function PaginaSuscripcion() {
  const cliente = useQueryClient();
  const router = useRouter();
  const perfil = usePerfil();
  const estado = useQuery({
    queryKey: ["suscripcion", "estado"],
    queryFn: async () => desenvolver(await api.GET("/v1/suscripcion/estado")),
  });
  const planes = useQuery({
    queryKey: ["suscripcion", "planes"],
    queryFn: async () => desenvolver(await api.GET("/v1/suscripcion/planes")),
    staleTime: 5 * 60_000,
  });
  const [planId, setPlanId] = useState<string | null>(null);
  const [codigo, setCodigo] = useState("");
  const [urlEnviada, setUrlEnviada] = useState<string | null>(null);

  useEffect(() => {
    if (planes.data) setPlanId((previo) => previo ?? planRecomendado(planes.data.planes)?.id ?? null);
  }, [planes.data]);

  const solicitar = useMutation({
    mutationFn: async (plan: Plan) => {
      desenvolver(await api.POST("/v1/suscripcion/solicitar", { body: { plan_id: plan.id } }));
      return plan;
    },
    onSuccess: (plan) => {
      if (!planes.data || !perfil.data) return;
      const url = urlWhatsapp(planes.data.whatsapp_soporte, plan.nombre, perfil.data.email);
      setUrlEnviada(url);
      window.open(url, "_blank", "noopener");
    },
  });

  const canjear = useMutation({
    mutationFn: async (c: string) => desenvolver(await api.POST("/v1/suscripcion/canjear", { body: { codigo: c } })),
    onSuccess: () => {
      toast.success(MENSAJE_ACTIVADO);
      void cliente.invalidateQueries({ queryKey: ["perfil"] });
      void cliente.invalidateQueries({ queryKey: ["suscripcion", "estado"] });
      void cliente.invalidateQueries({ queryKey: ["estadisticas"] });
      if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) router.back();
      else router.push("/inicio");
    },
  });

  if (estado.isLoading || planes.isLoading) return <Skeleton className="h-96 w-full" />;
  const errorCarga = estado.error ?? planes.error;
  if (errorCarga || !estado.data || !planes.data) {
    return <p role="alert" className="text-center">{mensajeDeError(errorCarga)}</p>;
  }

  if (estado.data.plan_estado === "activo") {
    return (
      <section
        aria-labelledby="plan-activo"
        className="mx-auto flex w-full max-w-[768px] flex-col gap-gutter-md rounded-tarjeta border-2 border-exito bg-exito-superficie p-gutter-lg md:flex-row md:items-center md:justify-between"
      >
        <div className="flex flex-col gap-0.5">
          <h1 id="plan-activo" className="text-headline-md-mobile md:text-headline-md">
            Tu plan Pro está activo
          </h1>
          <p className="text-body-md-mobile text-muted-foreground md:text-body-md">
            Plan {estado.data.plan_nombre ?? "Pro"}
            {estado.data.fin && <> · vence el {formatoFecha(estado.data.fin)}</>}
          </p>
        </div>
        <Button asChild variant="principal" className="shrink-0">
          <Link href="/para-ti">Seguir practicando</Link>
        </Button>
      </section>
    );
  }

  const lista = planes.data.planes;
  const recomendado = planRecomendado(lista);
  const elegido = lista.find((p) => p.id === planId);
  const codigoLimpio = codigo.trim().toUpperCase();

  return (
    <div className="mx-auto flex w-full max-w-[768px] flex-col gap-gutter-lg">
      <header className="flex flex-col gap-gutter-xs">
        <h1 className="text-headline-lg-mobile tracking-tight md:text-headline-lg">Desbloquea las +5,000 preguntas de Derecho UMSS</h1>
        <p className="text-body-md-mobile text-muted-foreground md:text-body-md">Paga con QR, envíanos tu comprobante y activamos tu plan.</p>
      </header>

      <Tarjeta className="overflow-hidden">
        <h2 id="comparativa" className="border-b border-border p-gutter-md text-headline-md-mobile md:text-headline-md">
          Comparativa de planes
        </h2>
        <table aria-labelledby="comparativa" className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-border text-label-sm text-muted-foreground">
              <th scope="col" className="p-gutter-sm md:p-gutter-md">Beneficio</th>
              <th scope="col" className="p-gutter-sm text-center md:p-gutter-md">Gratis</th>
              <th scope="col" className="border-x border-primary/30 bg-hero p-gutter-sm text-center text-primario-texto md:p-gutter-md">
                Completo
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-body-md-mobile md:text-body-md">
            {COMPARATIVA.map(([fila, gratis, completo]) => (
              <tr key={fila}>
                <th scope="row" className="p-gutter-sm font-normal md:p-gutter-md">{fila}</th>
                <td className="p-gutter-sm text-center text-label-sm text-muted-foreground md:p-gutter-md"><Celda valor={gratis} /></td>
                <td className="border-x border-primary/30 bg-hero/50 p-gutter-sm text-center text-label-sm font-semibold text-primario-texto md:p-gutter-md">
                  <Celda valor={completo} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Tarjeta>

      <Tarjeta className="flex flex-col gap-gutter-sm p-gutter-md shadow-elevada md:p-gutter-lg">
        <h2 id="paso-plan" className="text-headline-md-mobile md:text-headline-md">1. Elige tu plan</h2>
        <div role="radiogroup" aria-labelledby="paso-plan" className="flex flex-col gap-gutter-sm">
          {lista.map((p) => {
            const activo = planId === p.id;
            return (
              <label
                key={p.id}
                className={cn(
                  "relative flex cursor-pointer items-center justify-between gap-gutter-md rounded-tarjeta border-2 p-gutter-md transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary",
                  activo ? "border-primary bg-hero" : "border-border bg-card hover:border-primary/50",
                )}
              >
                {recomendado?.id === p.id && (
                  <span className="absolute -top-3 right-gutter-md rounded-chip bg-naranja px-2 py-0.5 text-label-xs text-white">Recomendado</span>
                )}
                <span className="flex items-center gap-gutter-sm">
                  <input
                    type="radio"
                    name="plan"
                    value={p.id}
                    checked={activo}
                    onChange={() => setPlanId(p.id)}
                    className="size-5 accent-primary"
                  />
                  <span className="flex flex-col">
                    <span className="text-title-md-mobile md:text-title-md">Plan {p.nombre}</span>
                    <span className="text-label-sm text-muted-foreground">{p.duracion_dias} días de acceso</span>
                    {p.descripcion && <span className="text-label-sm">{p.descripcion}</span>}
                  </span>
                </span>
                <span className="shrink-0 text-headline-md-mobile text-primario-texto tabular-nums md:text-headline-lg">{formatoBs(p.monto_bs)}</span>
              </label>
            );
          })}
        </div>
      </Tarjeta>

      <Tarjeta className="flex flex-col items-center gap-gutter-md p-gutter-md shadow-elevada md:p-gutter-lg">
        <h2 className="w-full text-headline-md-mobile md:text-headline-md">2. Paga con QR</h2>
        {/* Siempre blanco, también en Grafito: los escáneres leen mejor el QR sobre fondo claro. */}
        <div data-marco-qr className="flex size-60 items-center justify-center rounded-tarjeta border-2 border-primary bg-white p-4 shadow-elevada">
          {/* eslint-disable-next-line @next/next/no-img-element -- URL externa configurable por el admin */}
          <img src={planes.data.qr_image_url} alt="Código QR de pago" className="size-full object-contain" />
        </div>
        <Button asChild variant="secundario">
          <a href={planes.data.qr_image_url} download target="_blank" rel="noopener noreferrer">
            <Download aria-hidden />
            Descargar QR
          </a>
        </Button>
      </Tarjeta>

      <Tarjeta className="flex flex-col gap-gutter-sm p-gutter-md shadow-elevada md:p-gutter-lg">
        <h2 className="text-headline-md-mobile md:text-headline-md">3. Envía tu comprobante</h2>
        <Button
          size="cta"
          className="whitespace-normal bg-exito px-gutter-md text-center text-white hover:bg-exito/90"
          disabled={!elegido || !perfil.data || solicitar.isPending}
          onClick={() => elegido && solicitar.mutate(elegido)}
        >
          <MessageCircle aria-hidden />
          <span>{solicitar.isPending ? "Registrando…" : "Registrar solicitud y enviar por WhatsApp"}</span>
        </Button>
        {solicitar.error && <p role="alert" className="text-label-sm text-error">{mensajeDeError(solicitar.error)}</p>}
        {urlEnviada && (
          <p role="status" className="text-label-sm">
            Registramos tu solicitud. Si WhatsApp no se abrió,{" "}
            <a href={urlEnviada} target="_blank" rel="noopener noreferrer" className="font-semibold text-primario-texto underline">
              ábrelo aquí
            </a>
            . Activaremos tu plan al verificar el pago.
          </p>
        )}
      </Tarjeta>

      <Tarjeta className="p-gutter-md md:p-gutter-lg">
        <form
          className="flex flex-col gap-gutter-sm"
          onSubmit={(e) => {
            e.preventDefault();
            if (codigoLimpio && !canjear.isPending) canjear.mutate(codigoLimpio);
          }}
        >
          <Label htmlFor="codigo" className="text-headline-md-mobile md:text-headline-md">
            ¿Ya tienes código de activación?
          </Label>
          <div className="flex gap-gutter-sm">
            <Input
              id="codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              autoComplete="off"
              placeholder="APP-XXXXXXXX"
              className="min-h-12 flex-1 font-mono uppercase"
            />
            <Button type="submit" variant="principal" disabled={!codigoLimpio || canjear.isPending}>
              {canjear.isPending ? "Activando…" : "Activar"}
            </Button>
          </div>
          {canjear.error && <p role="alert" className="text-label-sm text-error">{mensajeDeError(canjear.error)}</p>}
        </form>
      </Tarjeta>
    </div>
  );
}
