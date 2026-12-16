import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Sun } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { Chip } from "@/components/base/Chip";
import { Tarjeta } from "@/components/base/Tarjeta";
import { Logo } from "@/components/marca/Logo";
import { Button } from "@/components/ui/button";

describe("componentes base", () => {
  it("chip_seleccionable_expone_aria_pressed", async () => {
    const onClick = vi.fn();
    const { rerender } = render(
      <Chip variante="seleccionable" seleccionado={false} onClick={onClick}>
        Constitucional
      </Chip>,
    );
    const chip = screen.getByRole("button", { name: "Constitucional" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
    rerender(
      <Chip variante="seleccionable" seleccionado onClick={onClick}>
        Constitucional
      </Chip>,
    );
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(chip).toHaveClass("bg-primary");
  });

  it("chip_materia_es_etiqueta_no_boton", () => {
    render(<Chip variante="materia">Penal</Chip>);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Penal")).toHaveClass("uppercase");
  });

  it("logo_sobre_oscuro_invierte_wordmark", () => {
    const { rerender } = render(<Logo />);
    expect(screen.getByAltText("APPrueba")).not.toHaveClass("invert");
    rerender(<Logo sobreOscuro />);
    expect(screen.getByAltText("APPrueba")).toHaveClass("invert");
  });

  it("boton_icono_mide_48px", () => {
    render(
      <Button variant="secundario" size="icono" aria-label="Tema">
        <Sun />
      </Button>,
    );
    expect(screen.getByRole("button", { name: "Tema" })).toHaveClass("size-12", "rounded-full");
  });

  it("boton_principal_es_pildora_de_48px", () => {
    render(<Button variant="principal">Empezar</Button>);
    expect(screen.getByRole("button", { name: "Empezar" })).toHaveClass("min-h-12", "rounded-full", "bg-primary");
  });

  it("tarjeta_accion_usa_fondo_hero", () => {
    render(<Tarjeta variante="accion">Hola</Tarjeta>);
    expect(screen.getByText("Hola")).toHaveClass("bg-hero", "rounded-tarjeta");
  });
});
