"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectNativo } from "@/components/ui/select-nativo";
import { Textarea } from "@/components/ui/textarea";
import { mensajeDeError } from "@/lib/api/errores";
import { formatoBs } from "@/lib/formato";
import { usePlanesAdmin } from "../comun/usePlanesAdmin";
import { useActivarManual } from "./useSuscripciones";

export function DialogoActivarManual({
  abierto,
  onCerrar,
  emailInicial = "",
}: {
  abierto: boolean;
  onCerrar: () => void;
  emailInicial?: string;
}) {
  const planes = usePlanesAdmin();
  const activos = (planes.data ?? []).filter((p) => p.activo);
  const [email, setEmail] = useState(emailInicial);
  const [planId, setPlanId] = useState("");
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const activar = useActivarManual();

  useEffect(() => {
    if (abierto) {
      setEmail(emailInicial);
      setNota("");
      setError(null);
    }
  }, [abierto, emailInicial]);

  const plan = planId || activos[0]?.id || "";

  return (
    <Dialog open={abierto} onOpenChange={(a) => !a && onCerrar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Activar suscripción manualmente</DialogTitle>
          <DialogDescription>Úsalo cuando el pago llegó por otro medio. El estudiante debe haber iniciado sesión al menos una vez.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setError(null);
            if (!email.trim() || !plan) {
              setError("Completa el correo y el plan.");
              return;
            }
            try {
              await activar.mutateAsync({ email: email.trim(), plan_id: plan, nota_admin: nota.trim() || null });
              onCerrar();
            } catch (err) {
              setError(mensajeDeError(err));
            }
          }}
        >
          <div className="space-y-1">
            <Label htmlFor="activar-email">Correo del estudiante</Label>
            <Input id="activar-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="activar-plan">Plan</Label>
            <SelectNativo id="activar-plan" value={plan} onChange={(e) => setPlanId(e.target.value)}>
              {activos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre} — {p.duracion_dias} días — {formatoBs(p.monto_bs)}
                </option>
              ))}
            </SelectNativo>
          </div>
          <div className="space-y-1">
            <Label htmlFor="activar-nota">Nota (opcional)</Label>
            <Textarea id="activar-nota" value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} />
          </div>
          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onCerrar}>
              Cancelar
            </Button>
            <Button type="submit" disabled={activar.isPending}>
              Activar suscripción
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
