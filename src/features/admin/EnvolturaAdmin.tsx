"use client";

import { Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { usePerfil } from "@/features/perfil/usePerfil";
import { NavAdmin } from "./NavAdmin";

function Marca() {
  return (
    <p className="px-3 text-xl font-extrabold text-white">
      APP<span className="text-primary">rueba</span> <span className="text-xs font-medium text-white/60">admin</span>
    </p>
  );
}

export function EnvolturaAdmin({ children }: { children: React.ReactNode }) {
  const { data: perfil, isLoading, error } = usePerfil();
  const [abierto, setAbierto] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-4 p-8">
        <Skeleton className="h-8 w-60" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }
  if (error || !perfil) {
    return <p className="p-8 text-center">No pudimos cargar tu perfil. Recarga la página.</p>;
  }
  if (!perfil.es_admin) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg font-semibold">No tienes acceso a esta sección.</p>
        <Button asChild>
          <Link href="/inicio">Volver a mi estudio</Link>
        </Button>
      </main>
    );
  }
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[240px_1fr]">
      <aside className="hidden bg-sidebar p-4 lg:block">
        <div className="sticky top-4 space-y-6">
          <Marca />
          <NavAdmin />
        </div>
      </aside>
      <header className="flex items-center justify-between bg-sidebar px-4 py-3 lg:hidden">
        <Marca />
        <Sheet open={abierto} onOpenChange={setAbierto}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="text-white" aria-label="Abrir menú">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="bg-sidebar p-4">
            <SheetHeader>
              <SheetTitle className="text-white">Menú</SheetTitle>
            </SheetHeader>
            <NavAdmin onNavegar={() => setAbierto(false)} />
          </SheetContent>
        </Sheet>
      </header>
      <main className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}
