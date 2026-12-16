import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { BotonTema } from "@/components/tema/BotonTema";
import { nav } from "./navegacion";
import { renderizar } from "./utilidades";

const raiz = () => document.documentElement;

beforeEach(() => {
  raiz().className = "";
  raiz().removeAttribute("style");
});

describe("tema claro / Grafito Neutro", () => {
  it("boton_tema_alterna_a_oscuro", async () => {
    const { usuario } = renderizar(<BotonTema />);
    await usuario.click(await screen.findByRole("button", { name: "Cambiar a modo oscuro" }));
    await waitFor(() => expect(raiz()).toHaveClass("dark"));
    expect(screen.getByRole("button", { name: "Cambiar a modo claro" })).toBeInTheDocument();
    expect(localStorage.getItem("apprueba-tema")).toBe("dark");
  });

  it("admin_queda_en_modo_claro", async () => {
    nav.reset("/admin");
    const { usuario } = renderizar(<BotonTema />);
    await usuario.click(await screen.findByRole("button", { name: /Cambiar a modo/ }));
    await waitFor(() => expect(raiz()).toHaveClass("light"));
    expect(raiz()).not.toHaveClass("dark");
  });

  it("tema_guardado_se_aplica_al_montar", async () => {
    localStorage.setItem("apprueba-tema", "dark");
    renderizar(<BotonTema />);
    await waitFor(() => expect(raiz()).toHaveClass("dark"));
    expect(await screen.findByRole("button", { name: "Cambiar a modo claro" })).toBeInTheDocument();
  });
});
