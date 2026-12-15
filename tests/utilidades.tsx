import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient } from "@tanstack/react-query";
import { vi } from "vitest";
import { Proveedores } from "@/app/proveedores";

export function renderizar(ui: React.ReactElement) {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity }, mutations: { retry: false } },
  });
  const usuario = userEvent.setup();
  return { usuario, cliente, ...render(<Proveedores cliente={cliente}>{ui}</Proveedores>) };
}

/** Mock del cliente Supabase del navegador con sesión activa. */
export function mockSupabase() {
  return {
    obtenerSupabase: () => ({
      auth: {
        getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: "tok" } } }),
        refreshSession: vi.fn().mockResolvedValue({ data: { session: null } }),
        signOut: vi.fn().mockResolvedValue({ error: null }),
        onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
        signInWithOAuth: vi.fn().mockResolvedValue({ error: null }),
      },
    }),
  };
}

export const perfilBase = {
  id: "u1",
  email: "estudiante@correo.test",
  nombre: "Ana",
  programa_id: "umss-derecho",
  materias_objetivo: [],
  onboarding_completado: true,
  fecha_examen: null,
  meta_diaria: 15,
  hora_notificacion: "19:00",
  notificaciones_activas: false,
  suscripcion: { plan_estado: "free" as "free" | "activo", plan_id: null as string | null, plan_nombre: null as string | null, fin: null as string | null },
  cuota_gratis_usadas: 0,
  cuota_gratis_total: 500,
  es_admin: false,
};
