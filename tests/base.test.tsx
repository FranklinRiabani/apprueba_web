import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Sun } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import { Chip } from "@/components/base/Chip";
import { Tarjeta } from "@/components/base/Tarjeta";
import { Logo } from "@/components/marca/Logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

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
    // En Grafito toda superficie es oscura: el wordmark se aclara también sin sobreOscuro.
    expect(screen.getByAltText("APPrueba")).toHaveClass("dark:invert", "dark:grayscale", "dark:mix-blend-screen");
    rerender(<Logo sobreOscuro />);
    expect(screen.getByAltText("APPrueba")).toHaveClass("invert");
    // El PNG trae relleno blanco opaco: invertir y mezclar en "screen" deja el relleno transparente.
    expect(screen.getByAltText("APPrueba")).toHaveClass("invert", "grayscale", "mix-blend-screen");
    expect(screen.getByAltText("APPrueba")).not.toHaveClass("brightness-0");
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

describe("cn con la escala de Stitch", () => {
  it("tamaño_de_texto_del_sistema_no_borra_el_color", () => {
    expect(cn("text-primary-foreground", "text-label-lg")).toBe("text-primary-foreground text-label-lg");
    expect(cn("text-sm", "text-label-lg")).toBe("text-label-lg");
    render(<Button variant="principal">Siguiente</Button>);
    expect(screen.getByRole("button", { name: "Siguiente" })).toHaveClass("text-primary-foreground", "text-label-lg");
  });

  it("radios_y_sombras_del_sistema_se_reemplazan_entre_si", () => {
    expect(cn("rounded-tarjeta", "rounded-hoja")).toBe("rounded-hoja");
    expect(cn("shadow-reposo", "shadow-elevada")).toBe("shadow-elevada");
    expect(cn("shadow-reposo", "shadow-none")).toBe("shadow-none");
  });
});
