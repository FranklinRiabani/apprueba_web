import { screen } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "./msw";
import { nav } from "./navegacion";
import { renderizar } from "./utilidades";

let resolverOAuth: () => void = () => {};
const signInWithOAuth = vi.fn(
  () =>
    new Promise<{ error: null }>((resolver) => {
      resolverOAuth = () => resolver({ error: null });
    }),
);

vi.mock("@/lib/supabase/navegador", () => ({
  obtenerSupabase: () => ({
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: { access_token: "tok" } } }),
      refreshSession: vi.fn().mockResolvedValue({ data: { session: null } }),
      onAuthStateChange: vi.fn(() => ({ data: { subscription: { unsubscribe: vi.fn() } } })),
      signInWithOAuth,
    },
  }),
}));

import PaginaVincular from "@/app/auth/vincular/page";
import { BotonGoogle } from "@/features/perfil/BotonGoogle";

describe("inicio de sesión con Google", () => {
  test("boton_google_muestra_estado_cargando", async () => {
    const { usuario } = renderizar(<BotonGoogle siguiente="/onboarding" />);
    const boton = screen.getByRole("button", { name: "Continuar con Google" });
    expect(boton).toHaveClass("rounded-full");
    await usuario.click(boton);
    const cargando = screen.getByRole("button", { name: "Abriendo Google…" });
    expect(cargando).toBeDisabled();
    expect(cargando).toHaveAttribute("aria-busy", "true");
    expect(signInWithOAuth).toHaveBeenCalledOnce();
    resolverOAuth();
    expect(await screen.findByRole("button", { name: "Continuar con Google" })).toBeEnabled();
  });

  test("vincular_con_error_ofrece_reintentar", async () => {
    let fallar = true;
    server.use(
      http.get(`${API}/v1/perfil`, () =>
        fallar ? HttpResponse.json({ detail: "boom" }, { status: 500 }) : HttpResponse.json({ onboarding_completado: true }),
      ),
    );
    nav.reset("/auth/vincular");
    const { usuario } = renderizar(<PaginaVincular />);
    expect(screen.getByRole("heading", { name: "Preparando tu espacio de estudio…" })).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos preparar tu espacio de estudio.");
    fallar = false;
    await usuario.click(screen.getByRole("button", { name: "Reintentar" }));
    await vi.waitFor(() => expect(nav.replace).toHaveBeenCalledWith("/inicio"));
  });
});
