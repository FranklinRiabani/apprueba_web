import { screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { describe, expect, test, vi } from "vitest";
import { API, server } from "../msw";
import { nav } from "../navegacion";
import { mockSupabase, renderizar } from "../utilidades";

vi.mock("@/lib/supabase/navegador", () => mockSupabase());

import { PaginaSuscripciones } from "@/features/admin/suscripciones/PaginaSuscripciones";
import { PaginaCodigos } from "@/features/admin/codigos/PaginaCodigos";
import { PaginaPlanes } from "@/features/admin/planes/PaginaPlanes";

const planes = [
  { id: "mensual", nombre: "Mensual", descripcion: null, duracion_dias: 30, monto_bs: 35, activo: true },
  { id: "trimestral", nombre: "Trimestral", descripcion: null, duracion_dias: 90, monto_bs: 90, activo: true },
];

function sus(estado: "pendiente" | "activo" = "pendiente") {
  return {
    id: "s1",
    usuario_id: "u1",
    plan_id: "mensual",
    estado,
    monto_bs: 35,
    referencia_qr: "REF-123",
    inicio: null,
    fin: null,
    creado_en: "2026-12-14T10:00:00Z",
    usuario_email: "ana@correo.test",
    usuario_nombre: "Ana",
    plan_nombre: "Mensual",
    nota_admin: null,
    revisado_por_email: null,
    revisado_en: null,
    estado_efectivo: estado,
  };
}

function servidorSuscripciones(filtros: (string | null)[] = []) {
  server.use(
    http.get(`${API}/v1/admin/suscripciones`, ({ request }) => {
      filtros.push(new URL(request.url).searchParams.get("filtro"));
      return HttpResponse.json({ items: [sus()], total: 1 });
    }),
    http.get(`${API}/v1/admin/planes`, () => HttpResponse.json(planes)),
  );
  return filtros;
}

describe("suscripciones", () => {
  test("aprobar_pide_confirmacion_y_refresca", async () => {
    nav.reset("/admin/suscripciones");
    const filtros = servidorSuscripciones();
    const aprobar = vi.fn();
    server.use(
      http.post(`${API}/v1/admin/suscripciones/s1/aprobar`, () => {
        aprobar();
        return HttpResponse.json({ ...sus("activo") });
      }),
    );
    const { usuario } = renderizar(<PaginaSuscripciones />);
    await usuario.click(await screen.findByRole("button", { name: "Aprobar" }));
    expect(aprobar).not.toHaveBeenCalled();
    const dialogo = await screen.findByRole("alertdialog");
    expect(within(dialogo).getByText(/ana@correo.test/)).toBeInTheDocument();
    await usuario.click(within(dialogo).getByRole("button", { name: "Sí, aprobar" }));
    await waitFor(() => expect(aprobar).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(filtros.length).toBeGreaterThanOrEqual(2));
  });

  test("rechazar_sin_nota_no_envia", async () => {
    nav.reset("/admin/suscripciones");
    servidorSuscripciones();
    const rechazar = vi.fn();
    server.use(
      http.post(`${API}/v1/admin/suscripciones/s1/rechazar`, async ({ request }) => {
        rechazar(await request.json());
        return HttpResponse.json(sus());
      }),
    );
    const { usuario } = renderizar(<PaginaSuscripciones />);
    await usuario.click(await screen.findByRole("button", { name: "Rechazar" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.click(within(dialogo).getByRole("button", { name: "Rechazar solicitud" }));
    expect(await within(dialogo).findByText("Escribe una nota para el estudiante.")).toBeInTheDocument();
    expect(rechazar).not.toHaveBeenCalled();
    await usuario.type(within(dialogo).getByLabelText("Nota"), "El comprobante no es legible");
    await usuario.click(within(dialogo).getByRole("button", { name: "Rechazar solicitud" }));
    await waitFor(() => expect(rechazar).toHaveBeenCalledWith({ nota_admin: "El comprobante no es legible" }));
  });

  test("409_muestra_aviso_y_recarga", async () => {
    nav.reset("/admin/suscripciones");
    const filtros = servidorSuscripciones();
    server.use(
      http.post(`${API}/v1/admin/suscripciones/s1/aprobar`, () =>
        HttpResponse.json({ detail: { code: "ESTADO_INVALIDO", mensaje: "ya no está pendiente" } }, { status: 409 }),
      ),
    );
    const { usuario } = renderizar(<PaginaSuscripciones />);
    await usuario.click(await screen.findByRole("button", { name: "Aprobar" }));
    await usuario.click(await screen.findByRole("button", { name: "Sí, aprobar" }));
    expect(await screen.findByText("Otro administrador ya procesó esta solicitud.")).toBeInTheDocument();
    await waitFor(() => expect(filtros.length).toBeGreaterThanOrEqual(2));
  });

  test("activar_manual_email_inexistente_muestra_error", async () => {
    nav.reset("/admin/suscripciones");
    servidorSuscripciones();
    const cuerpos: unknown[] = [];
    server.use(
      http.post(`${API}/v1/admin/suscripciones/manual`, async ({ request }) => {
        cuerpos.push(await request.json());
        return HttpResponse.json(
          { detail: "No existe un usuario con ese correo. Debe iniciar sesión en Apprueba al menos una vez." },
          { status: 404 },
        );
      }),
    );
    const { usuario } = renderizar(<PaginaSuscripciones />);
    await usuario.click(await screen.findByRole("button", { name: "Activar manualmente" }));
    const dialogo = await screen.findByRole("dialog");
    await usuario.type(within(dialogo).getByLabelText("Correo del estudiante"), "nadie@correo.test");
    await usuario.selectOptions(within(dialogo).getByLabelText("Plan"), "trimestral");
    await usuario.click(within(dialogo).getByRole("button", { name: "Activar suscripción" }));
    expect(await within(dialogo).findByText(/No existe un usuario con ese correo/)).toBeInTheDocument();
    expect(cuerpos).toEqual([{ email: "nadie@correo.test", plan_id: "trimestral", nota_admin: null }]);
  });

  test("filtros_persisten_en_url", async () => {
    nav.reset("/admin/suscripciones?filtro=vencida");
    const filtros = servidorSuscripciones();
    const { usuario } = renderizar(<PaginaSuscripciones />);
    await waitFor(() => expect(filtros).toEqual(["vencida"]));
    expect(screen.getByRole("tab", { name: "Vencidas" })).toHaveAttribute("aria-selected", "true");
    await usuario.click(screen.getByRole("tab", { name: "Activas" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/admin/suscripciones?filtro=activa");
    await waitFor(() => expect(filtros).toContain("activa"));
    await usuario.click(screen.getByRole("tab", { name: "Todas" }));
    await waitFor(() => expect(filtros[filtros.length - 1]).toBeNull());
    await usuario.click(screen.getByRole("tab", { name: "Pendientes" }));
    expect(nav.replace).toHaveBeenLastCalledWith("/admin/suscripciones");
  });
});

describe("códigos y planes", () => {
  test("copiar_codigos_al_portapapeles", async () => {
    nav.reset("/admin/codigos");
    const cuerpos: unknown[] = [];
    server.use(
      http.get(`${API}/v1/admin/planes`, () => HttpResponse.json(planes)),
      http.get(`${API}/v1/admin/codigos`, () => HttpResponse.json({ items: [], total: 0 })),
      http.post(`${API}/v1/admin/codigos`, async ({ request }) => {
        cuerpos.push(await request.json());
        return HttpResponse.json({ plan_id: "mensual", codigos: ["AAA-111", "BBB-222"] }, { status: 201 });
      }),
    );
    const { usuario } = renderizar(<PaginaCodigos />);
    const cantidad = await screen.findByLabelText("Cantidad");
    await usuario.clear(cantidad);
    await usuario.type(cantidad, "2");
    await usuario.click(screen.getByRole("button", { name: "Generar códigos" }));
    expect(await screen.findByText("AAA-111")).toBeInTheDocument();
    expect(cuerpos).toEqual([{ plan_id: "mensual", cantidad: 2, dias_expiracion: 30 }]);
    await usuario.click(screen.getByRole("button", { name: "Copiar todos" }));
    expect(await navigator.clipboard.readText()).toBe("AAA-111\nBBB-222");
  });

  test("cantidad_fuera_de_rango_no_envia", async () => {
    nav.reset("/admin/codigos");
    const post = vi.fn();
    server.use(
      http.get(`${API}/v1/admin/planes`, () => HttpResponse.json(planes)),
      http.get(`${API}/v1/admin/codigos`, () => HttpResponse.json({ items: [], total: 0 })),
      http.post(`${API}/v1/admin/codigos`, () => {
        post();
        return HttpResponse.json({ plan_id: "mensual", codigos: [] }, { status: 201 });
      }),
    );
    const { usuario } = renderizar(<PaginaCodigos />);
    const cantidad = await screen.findByLabelText("Cantidad");
    await usuario.clear(cantidad);
    await usuario.type(cantidad, "101");
    await usuario.click(screen.getByRole("button", { name: "Generar códigos" }));
    expect(await screen.findByText("Entre 1 y 100 códigos.")).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
  });

  test("editar_monto_envia_patch_solo_con_cambios", async () => {
    nav.reset("/admin/planes");
    const cuerpos: unknown[] = [];
    server.use(
      http.get(`${API}/v1/admin/planes`, () => HttpResponse.json(planes)),
      http.patch(`${API}/v1/admin/planes/mensual`, async ({ request }) => {
        cuerpos.push(await request.json());
        return HttpResponse.json({ ...planes[0], monto_bs: 40 });
      }),
    );
    const { usuario } = renderizar(<PaginaPlanes />);
    const monto = await screen.findByLabelText("Monto Mensual");
    await usuario.clear(monto);
    await usuario.type(monto, "40");
    await usuario.click(screen.getByRole("button", { name: "Guardar Mensual" }));
    await waitFor(() => expect(cuerpos).toEqual([{ monto_bs: 40 }]));
    expect(screen.getByRole("button", { name: "Guardar Trimestral" })).toBeDisabled();
  });
});
