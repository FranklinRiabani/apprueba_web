import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BarraReproductor } from "@/components/BarraReproductor";
import { BotonOpcion } from "@/components/BotonOpcion";
import { CuentaRegresiva, UMBRAL_URGENTE_SEG } from "@/components/Cronometro";
import { Flashcard, textoProximaRevision } from "@/components/Flashcard";
import { TarjetaPregunta } from "@/components/TarjetaPregunta";

afterEach(() => vi.useRealTimers());

describe("BotonOpcion", () => {
  it("opcion_correcta_conserva_color_y_letra_con_check_a_la_derecha", () => {
    render(<BotonOpcion letra="B" texto="Sucre" estado="correcta" />);
    const boton = screen.getByRole("button", { name: /Sucre/ });
    expect(screen.getByLabelText("Correcta")).toBeInTheDocument();
    expect(boton).toHaveTextContent(/^B/);
    expect(boton).toHaveClass("bg-opcion-b");
    expect(boton).not.toHaveClass("bg-exito");
    // El círculo con el ✓ va al final, después del texto.
    expect(boton.lastElementChild).toHaveAccessibleName("Correcta");
  });

  it("opcion_incorrecta_conserva_color_y_letra_con_x_a_la_derecha", () => {
    render(<BotonOpcion letra="A" texto="La Paz" estado="incorrecta" />);
    const boton = screen.getByRole("button", { name: /La Paz/ });
    expect(screen.getByLabelText("Incorrecta")).toBeInTheDocument();
    expect(boton).toHaveTextContent(/^A/);
    expect(boton).toHaveClass("bg-opcion-a");
    expect(boton).not.toHaveClass("bg-error");
  });

  it("opcion_seleccionada_pasa_la_letra_a_circulo_blanco_sin_anillo_exterior", () => {
    render(<BotonOpcion letra="C" texto="Oruro" estado="seleccionada" onClick={() => {}} />);
    const boton = screen.getByRole("button", { name: /Oruro/ });
    expect(boton).toHaveAttribute("aria-pressed", "true");
    expect(boton).toHaveClass("bg-opcion-c");
    expect(boton.className).not.toMatch(/(^|\s)ring-4(\s|$)/);
    const letra = boton.querySelector("[data-letra-elegida]");
    expect(letra).toHaveTextContent("C");
    expect(letra).toHaveClass("rounded-full", "bg-white", "text-letra-elegida");
    expect(screen.queryByLabelText(/Correcta|Incorrecta/)).not.toBeInTheDocument();
  });

  it("opcion_e_usa_su_token_propio", () => {
    render(<BotonOpcion letra="E" texto="Ninguna" onClick={() => {}} />);
    expect(screen.getByRole("button", { name: /Ninguna/ })).toHaveClass("bg-opcion-e");
  });

  it("opcion_ocupada_no_dispara_clic", () => {
    const onClick = vi.fn();
    render(<BotonOpcion letra="A" texto="La Paz" estado="seleccionada" ocupada onClick={onClick} />);
    const boton = screen.getByRole("button", { name: /La Paz/ });
    fireEvent.click(boton);
    expect(onClick).not.toHaveBeenCalled();
    expect(boton).toHaveAttribute("aria-busy", "true");
  });
});

describe("TarjetaPregunta", () => {
  it("caja_error_usa_tono_naranja_y_copy_alentador", () => {
    render(
      <TarjetaPregunta
        materia="Constitucional"
        enunciado="¿Capital?"
        opciones={["La Paz", "Sucre"]}
        seleccion={0}
        resultado={{ indiceCorrecto: 1, explicacion: "Sucre es la capital.", esCorrecta: false }}
      />,
    );
    const titulo = screen.getByText("Casi. Esta es la clave:");
    expect(titulo).toHaveClass("text-naranja");
    expect(screen.getByRole("status")).toHaveClass("bg-naranja-superficie");
    expect(screen.getByText("Sucre es la capital.")).toBeInTheDocument();
  });

  it("caja_acierto_celebra", () => {
    render(
      <TarjetaPregunta
        materia="Constitucional"
        enunciado="¿Capital?"
        opciones={["La Paz", "Sucre"]}
        seleccion={1}
        resultado={{ indiceCorrecto: 1, explicacion: "Bien.", esCorrecta: true }}
      />,
    );
    expect(screen.getByRole("status")).toHaveClass("bg-exito-superficie");
    expect(screen.getByText("¡Correcto! 🎉")).toBeInTheDocument();
  });
});

describe("Flashcard", () => {
  it("texto_proxima_revision", () => {
    expect(textoProximaRevision(0)).toBe("¡Anotado! La volverás a ver hoy.");
    expect(textoProximaRevision(1)).toBe("¡Anotado! La volverás a ver mañana.");
    expect(textoProximaRevision(3)).toBe("¡Anotado! La volverás a ver en 3 días.");
  });

  it("flashcard_volteada_ofrece_tres_calificaciones", () => {
    const onCalificar = vi.fn();
    render(
      <Flashcard materia="CPE" anverso="¿Qué artículo…?" reverso="Artículo 1" volteada onVoltear={() => {}} onCalificar={onCalificar} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Me costó" }));
    expect(onCalificar).toHaveBeenCalledWith("dificil");
    expect(screen.getByRole("button", { name: "No lo sabía" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Lo domino" })).toBeInTheDocument();
  });

  it("flashcard_calificada_muestra_anotado_y_voltear", () => {
    const onVolverAVoltear = vi.fn();
    render(
      <Flashcard
        materia="CPE"
        anverso="¿Qué artículo…?"
        reverso="Artículo 1"
        volteada
        onVoltear={() => {}}
        onCalificar={() => {}}
        calificada={{ intervaloDias: 3 }}
        onVolverAVoltear={onVolverAVoltear}
      />,
    );
    expect(screen.getByText("¡Anotado! La volverás a ver en 3 días.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Lo domino" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Voltear" }));
    expect(onVolverAVoltear).toHaveBeenCalledOnce();
  });
});

describe("CuentaRegresiva", () => {
  it("cuenta_regresiva_pasa_a_urgente_bajo_2_minutos", () => {
    vi.useFakeTimers();
    render(<CuentaRegresiva finEn={Date.now() + (UMBRAL_URGENTE_SEG + 1) * 1000} onAgotado={() => {}} />);
    const reloj = screen.getByRole("timer", { name: "Tiempo restante" });
    expect(reloj).toHaveTextContent("00:02:01");
    expect(reloj).not.toHaveAttribute("data-urgente");
    act(() => vi.advanceTimersByTime(2000));
    expect(reloj).toHaveAttribute("data-urgente", "true");
    expect(reloj).toHaveClass("text-naranja");
  });

  it("cuenta_regresiva_llama_onAgotado_una_vez", () => {
    vi.useFakeTimers();
    const onAgotado = vi.fn();
    render(<CuentaRegresiva finEn={Date.now() + 2000} onAgotado={onAgotado} />);
    act(() => vi.advanceTimersByTime(6000));
    expect(onAgotado).toHaveBeenCalledOnce();
    expect(screen.getByRole("timer")).toHaveTextContent("00:00:00");
  });

  it("cuenta_regresiva_vencida_al_montar_se_agota_de_inmediato", () => {
    vi.useFakeTimers();
    const onAgotado = vi.fn();
    render(<CuentaRegresiva finEn={Date.now() - 5000} onAgotado={onAgotado} />);
    act(() => vi.advanceTimersByTime(0));
    expect(onAgotado).toHaveBeenCalledOnce();
  });
});

describe("BarraReproductor", () => {
  it("barra_tiene_salir_titulo_y_reloj", () => {
    const onSalir = vi.fn();
    render(<BarraReproductor titulo="Diagnóstico" onSalir={onSalir} reloj={<span>00:11:59</span>} />);
    fireEvent.click(screen.getByRole("button", { name: /Salir/ }));
    expect(onSalir).toHaveBeenCalledOnce();
    expect(screen.getByText("Diagnóstico")).toBeInTheDocument();
    expect(screen.getByText("00:11:59")).toBeInTheDocument();
  });
});
