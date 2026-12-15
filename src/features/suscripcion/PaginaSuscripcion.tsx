"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Minus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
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
  if (valor === true) return <Check className="mx-auto size-4 text-exito" aria-label="Incluido" />;
  if (valor === false) return <Minus className="mx-auto size-4 text-muted-foreground" aria-label="No incluido" />;
  return <>{valor}</>;
}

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
      <div className="mx-auto max-w-xl space-y-4 rounded-tarjeta bg-card p-6 text-center shadow-md">
        <h1 className="text-2xl font-extrabold">Tu plan Pro está activo</h1>
        <p>
          Plan <strong>{estado.data.plan_nombre ?? "Pro"}</strong>
          {estado.data.fin && <> · vence el {formatoFecha(estado.data.fin)}</>}
        </p>
        <Button asChild>
          <Link href="/para-ti">Seguir practicando</Link>
        </Button>
      </div>
    );
  }

  const lista = planes.data.planes;
  const recomendado = planRecomendado(lista);
  const elegido = lista.find((p) => p.id === planId);
  const codigoLimpio = codigo.trim().toUpperCase();

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-2 text-center">
        <h1 className="text-2xl font-extrabold md:text-3xl">Desbloquea las +5,000 preguntas de Derecho UMSS</h1>
        <p className="text-muted-foreground">Paga con QR, envíanos tu comprobante y activamos tu plan.</p>
      </header>

      <table className="w-full overflow-hidden rounded-xl border bg-card text-sm">
        <caption className="sr-only">Comparativa de planes</caption>
        <thead className="bg-muted">
          <tr>
            <th scope="col" className="p-3 text-left font-semibold" />
            <th scope="col" className="p-3 font-semibold">Gratis</th>
            <th scope="col" className="p-3 font-semibold text-primary">Completo</th>
          </tr>
        </thead>
        <tbody>
          {COMPARATIVA.map(([fila, gratis, completo]) => (
            <tr key={fila} className="border-t">
              <th scope="row" className="p-3 text-left font-medium">{fila}</th>
              <td className="p-3 text-center"><Celda valor={gratis} /></td>
              <td className="p-3 text-center font-semibold"><Celda valor={completo} /></td>
            </tr>
          ))}
        </tbody>
      </table>

      <fieldset className="space-y-3">
        <legend className="mb-2 font-bold">1. Elige tu plan</legend>
        <div className="grid gap-3 md:grid-cols-3">
          {lista.map((p) => (
            <label
              key={p.id}
              className={cn(
                "relative flex cursor-pointer flex-col gap-1 rounded-xl border-2 bg-card p-4",
                planId === p.id ? "border-primary" : "border-border",
              )}
            >
              {recomendado?.id === p.id && (
                <span className="absolute -top-3 right-3 rounded-full bg-naranja px-2 py-0.5 text-xs font-bold text-white">Recomendado</span>
              )}
              <span className="flex items-center gap-2">
                <input type="radio" name="plan" value={p.id} checked={planId === p.id} onChange={() => setPlanId(p.id)} />
                <span className="font-bold">{p.nombre}</span>
              </span>
              <span className="text-2xl font-extrabold">{formatoBs(p.monto_bs)}</span>
              <span className="text-sm text-muted-foreground">{p.duracion_dias} días de acceso</span>
              {p.descripcion && <span className="text-sm">{p.descripcion}</span>}
            </label>
          ))}
        </div>
      </fieldset>

      <section className="space-y-3">
        <h2 className="font-bold">2. Paga con QR</h2>
        <div className="flex flex-col items-center gap-3 rounded-xl border bg-card p-5">
          {/* eslint-disable-next-line @next/next/no-img-element -- URL externa configurable por el admin */}
          <img src={planes.data.qr_image_url} alt="Código QR de pago" className="size-56 object-contain" />
          <a href={planes.data.qr_image_url} download target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-primary underline-offset-2 hover:underline">
            Descargar QR
          </a>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-bold">3. Envía tu comprobante</h2>
        <Button
          size="lg"
          className="w-full bg-exito text-white hover:bg-exito/90"
          disabled={!elegido || !perfil.data || solicitar.isPending}
          onClick={() => elegido && solicitar.mutate(elegido)}
        >
          {solicitar.isPending ? "Registrando…" : "Registrar solicitud y enviar por WhatsApp"}
        </Button>
        {solicitar.error && <p role="alert" className="text-destructive">{mensajeDeError(solicitar.error)}</p>}
        {urlEnviada && (
          <p role="status" className="text-sm">
            Registramos tu solicitud. Si WhatsApp no se abrió,{" "}
            <a href={urlEnviada} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">
              ábrelo aquí
            </a>
            . Activaremos tu plan al verificar el pago.
          </p>
        )}
      </section>

      <form
        className="space-y-2 border-t pt-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (codigoLimpio && !canjear.isPending) canjear.mutate(codigoLimpio);
        }}
      >
        <Label htmlFor="codigo">¿Ya tienes código de activación?</Label>
        <div className="flex gap-2">
          <Input
            id="codigo"
            value={codigo}
            onChange={(e) => setCodigo(e.target.value)}
            autoComplete="off"
            placeholder="APP-XXXXXXXX"
            className="max-w-xs uppercase"
          />
          <Button type="submit" disabled={!codigoLimpio || canjear.isPending}>
            {canjear.isPending ? "Activando…" : "Activar"}
          </Button>
        </div>
        {canjear.error && <p role="alert" className="text-destructive">{mensajeDeError(canjear.error)}</p>}
      </form>
    </div>
  );
}
