"use client";

import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Buscador({ valor, onBuscar, placeholder }: { valor: string; onBuscar: (q: string) => void; placeholder: string }) {
  const [texto, setTexto] = useState(valor);
  useEffect(() => setTexto(valor), [valor]);
  return (
    <form
      role="search"
      className="flex max-w-md gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onBuscar(texto.trim());
      }}
    >
      <Input aria-label="Buscar" placeholder={placeholder} value={texto} onChange={(e) => setTexto(e.target.value)} />
      <Button type="submit" variant="outline" aria-label="Buscar ahora">
        <Search />
      </Button>
    </form>
  );
}
