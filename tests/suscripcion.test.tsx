import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, test, vi } from "vitest";
import { API, server } from "./msw";
import { nav } from "./navegacion";
import { mockSupabase, perfilBase, renderizar } from "./utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { DialogoLimiteFreemium } from "@/components/DialogoLimiteFreemium";
import { PaginaSuscripcion } from "@/features/suscripcion/PaginaSuscripcion";

const planes = {
  planes: [
    { id: "mensual", nombre: "Mensual", descripcion: null, duracion_dias: 30, monto_bs: 35 },
    { id: "trimestral", nombre: "Trimestral", descripcion: null, duracion_dias: 90, monto_bs: 90 },
  ],
  qr_image_url: "https://cdn.test/qr.png",
  whatsapp_soporte: "+59170000000",
};

const free = { plan_estado: "free", plan_id: null, plan_nombre: null, fin: null };

function prepararApi(estado: object = free) {
  server.use(
    http.get(`${API}/v1/perfil`, () => HttpResponse.json(perfilBase)),
    http.get(`${API}/v1/suscripcion/planes`, () => HttpResponse.json(planes)),
    http.get(`${API}/v1/suscripcion/estado`, () => HttpResponse.json(estado)),
  );
}

afterEach(() => vi.restoreAllMocks());

describe("suscripción", () => {
  test("whatsapp_url_con_correo_y_plan", async () => {
    prepararApi();
    const solicitudes: unknown[] = [];
    server.use(
      http.post(`${API}/v1/suscripcion/solicitar`, async ({ request }) => {
        solicitudes.push(await request.json());
        return HttpResponse.json({
          id: "s1", usuario_id: "u1", plan_id: "mensual", estado: "pendiente", monto_bs: 35, creado_en: "2026-12-15T10:00:00Z",
        });
      }),
    );
    const abrir = vi.spyOn(window, "open").mockImplementation(() => null);
    const { usuario } = renderizar(<PaginaSuscripcion />);
    expect(await screen.findByRole("heading", { name: "Desbloquea las +5,000 preguntas de Derecho UMSS" })).toBeInTheDocument();
    // La de mayor duración viene recomendada y elegida.
    expect(screen.getByText("Recomendado")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /Trimestral/ })).toBeChecked();
    expect(screen.getByRole("img", { name: "Código QR de pago" })).toHaveAttribute("src", "https://cdn.test/qr.png");
    expect(screen.getByRole("link", { name: "Descargar QR" })).toHaveAttribute("href", "https://cdn.test/qr.png");

    await usuario.click(screen.getByRole("radio", { name: /Mensual/ }));
    await usuario.click(screen.getByRole("button", { name: "Registrar solicitud y enviar por WhatsApp" }));
    await waitFor(() => expect(abrir).toHaveBeenCalled());
    expect(solicitudes).toEqual([{ plan_id: "mensual" }]);
    const url = new URL(abrir.mock.calls[0][0] as string);
    expect(url.origin + url.pathname).toBe("https://wa.me/59170000000");
    expect(url.searchParams.get("text")).toBe(
      "Hola, realicé el pago QR para Apprueba (plan Mensual). Mi correo es estudiante@correo.test.",
    );
  });

  test("canje_exitoso_invalida_perfil", async () => {
    prepararApi();
    const codigos: unknown[] = [];
    server.use(
      http.post(`${API}/v1/suscripcion/canjear`, async ({ request }) => {
        codigos.push(await request.json());
        return HttpResponse.json({
          id: "s2", usuario_id: "u1", plan_id: "mensual", estado: "activo", monto_bs: 35, creado_en: "2026-12-15T10:00:00Z",
          inicio: "2026-12-15T10:00:00Z", fin: "2027-01-14T10:00:00Z",
        });
      }),
    );
    const { usuario, cliente } = renderizar(<PaginaSuscripcion />);
    const invalidar = vi.spyOn(cliente, "invalidateQueries");
    await usuario.type(await screen.findByLabelText("¿Ya tienes código de activación?"), "  apr-1234  ");
    await usuario.click(screen.getByRole("button", { name: "Activar" }));
    expect(await screen.findByText("¡Plan Pro activado! Ya tienes acceso a las +5,000 preguntas")).toBeInTheDocument();
    expect(codigos).toEqual([{ codigo: "APR-1234" }]);
    expect(invalidar).toHaveBeenCalledWith({ queryKey: ["perfil"] });
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/inicio"));
  });

  test("codigo_invalido_muestra_mensaje_del_servidor", async () => {
    prepararApi();
    server.use(
      http.post(`${API}/v1/suscripcion/canjear`, () =>
        HttpResponse.json({ detail: { code: "CODIGO_INVALIDO", mensaje: "El código no existe o ya fue usado." } }, { status: 400 }),
      ),
    );
    const { usuario } = renderizar(<PaginaSuscripcion />);
    await usuario.type(await screen.findByLabelText("¿Ya tienes código de activación?"), "MALO");
    await usuario.click(screen.getByRole("button", { name: "Activar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("El código no existe o ya fue usado.");
    expect(nav.push).not.toHaveBeenCalled();
  });

  test("usuario_pro_ve_su_plan", async () => {
    prepararApi({ plan_estado: "activo", plan_id: "trimestral", plan_nombre: "Trimestral", fin: "2027-03-15T23:59:00-04:00" });
    renderizar(<PaginaSuscripcion />);
    expect(await screen.findByRole("heading", { name: "Tu plan Pro está activo" })).toBeInTheDocument();
    expect(screen.getByText(/Trimestral/)).toBeInTheDocument();
    expect(screen.getByText(/15\/03\/2027/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Registrar solicitud y enviar por WhatsApp" })).not.toBeInTheDocument();
  });
test("pasos_y_qr_sobre_blanco_segun_stitch", async () => {
    prepararApi();
    renderizar(<PaginaSuscripcion />);
    expect(await screen.findByRole("heading", { level: 2, name: "Comparativa de planes" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Beneficio" })).toBeInTheDocument();
    for (const paso of ["1. Elige tu plan", "2. Paga con QR", "3. Envía tu comprobante"]) {
      expect(screen.getByRole("heading", { level: 2, name: paso })).toBeInTheDocument();
    }
    const grupo = screen.getByRole("radiogroup", { name: "1. Elige tu plan" });
    expect(within(grupo).getAllByRole("radio")).toHaveLength(2);
    const marco = screen.getByRole("img", { name: "Código QR de pago" }).closest("[data-marco-qr]");
    expect(marco).toHaveClass("bg-white");
  });

  test("dialogo_limite_segun_stitch", async () => {
    renderizar(<DialogoLimiteFreemium abierto onCerrar={() => {}} />);
    const dialogo = await screen.findByRole("alertdialog");
    expect(within(dialogo).getByText("Desbloquea el banco completo de +5,000 preguntas y sigue practicando sin límites.")).toBeInTheDocument();
    const botones = within(dialogo).getAllByRole("button").map((b) => b.textContent);
    expect(botones).toEqual(["Ver planes", "Ahora no"]);
  });
});

