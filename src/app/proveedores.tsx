"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { usePathname } from "next/navigation";
import { ThemeProvider } from "next-themes";
import { useState } from "react";
import { Toaster } from "@/components/ui/sonner";
import { ErrorTiempoAgotado } from "@/lib/api/errores";

export function crearQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Tras un tiempo agotado no se reintenta solo: duplicaría la espera; el usuario ve "Reintentar".
        retry: (fallos, error) => fallos < 1 && !(error instanceof ErrorTiempoAgotado),
        refetchOnWindowFocus: false,
      },
    },
  });
}

export function Proveedores({
  children,
  cliente,
}: {
  children: React.ReactNode;
  cliente?: QueryClient;
}) {
  const [queryClient] = useState(() => cliente ?? crearQueryClient());
  const ruta = usePathname() ?? "";
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      storageKey="apprueba-tema"
      disableTransitionOnChange
      forcedTheme={ruta.startsWith("/admin") ? "light" : undefined}
    >
      <QueryClientProvider client={queryClient}>
        {children}
        <Toaster richColors position="top-center" />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
