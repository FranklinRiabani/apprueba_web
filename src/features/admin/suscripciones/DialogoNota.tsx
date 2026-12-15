"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function DialogoNota({
  abierto,
  titulo,
  descripcion,
  textoBoton,
  onConfirmar,
  onCerrar,
}: {
  abierto: boolean;
  titulo: string;
  descripcion: string;
  textoBoton: string;
  onConfirmar: (nota: string) => Promise<unknown>;
  onCerrar: () => void;
}) {
  const [nota, setNota] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function cerrar() {
    setNota("");
    setError(null);
    onCerrar();
  }

  return (
    <Dialog open={abierto} onOpenChange={(a) => !a && cerrar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={async (e) => {
            e.preventDefault();
            if (!nota.trim()) {
              setError("Escribe una nota para el estudiante.");
              return;
            }
            setEnviando(true);
            try {
              await onConfirmar(nota.trim());
              cerrar();
            } catch {
              // el aviso lo muestra la mutación
            } finally {
              setEnviando(false);
            }
          }}
        >
          <Label htmlFor="nota-admin">Nota</Label>
          <Textarea id="nota-admin" value={nota} maxLength={500} onChange={(e) => setNota(e.target.value)} />
          {error && <p className="text-sm text-error">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={cerrar}>
              Volver
            </Button>
            <Button type="submit" variant="destructive" disabled={enviando}>
              {textoBoton}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
