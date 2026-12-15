import { describe, expect, test } from "vitest";
import { esRutaPrivada, resolverAcceso, siguienteSeguro } from "@/lib/acceso";

describe("resolverAcceso", () => {
  test.each([
    ["/inicio", { haySesion: false }, "/"],
    ["/para-ti", { haySesion: false }, "/"],
    ["/admin/preguntas", { haySesion: false }, "/"],
    ["/onboarding", { haySesion: false }, "/"],
    ["/inicio", { haySesion: true, onboardingCompletado: false }, "/onboarding"],
    ["/simulacro", { haySesion: true, onboardingCompletado: false }, "/onboarding"],
    ["/onboarding", { haySesion: true, onboardingCompletado: false }, null],
    ["/onboarding", { haySesion: true, onboardingCompletado: true }, "/inicio"],
    ["/inicio", { haySesion: true, onboardingCompletado: true }, null],
    ["/inicio", { haySesion: true }, null],
    ["/admin", { haySesion: true, esAdmin: false, onboardingCompletado: false }, null],
    ["/admin", { haySesion: true, esAdmin: true }, null],
    ["/", { haySesion: false }, null],
    ["/diagnostico", { haySesion: false }, null],
  ] as const)("%s con %o → %s", (ruta, estado, esperado) => {
    expect(resolverAcceso(ruta, estado)).toBe(esperado);
  });

  test("tras login va a siguiente si es ruta interna", () => {
    expect(resolverAcceso("/auth/vincular", { haySesion: true, siguiente: "/onboarding" })).toBe("/onboarding");
    expect(resolverAcceso("/auth/vincular", { haySesion: true, siguiente: "/admin/preguntas?x=1" })).toBe("/admin/preguntas?x=1");
  });

  test.each(["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/\n/evil.com", " //evil.com", "/ /evil.com", "/.//evil.com", "/a/..//evil.com", "/%2e//evil.com", "javascript:alert(1)", "", undefined])(
    "siguiente externo o vacío (%s) → /inicio",
    (siguiente) => {
      expect(resolverAcceso("/auth/vincular", { haySesion: true, siguiente })).toBe("/inicio");
      expect(siguienteSeguro(siguiente)).toBe("/inicio");
    },
  );

  test("esRutaPrivada", () => {
    expect(esRutaPrivada("/admin/usuarios/1")).toBe(true);
    expect(esRutaPrivada("/estadisticas")).toBe(true);
    expect(esRutaPrivada("/inicio-falso")).toBe(false);
    expect(esRutaPrivada("/")).toBe(false);
    expect(esRutaPrivada("/diagnostico/resultado")).toBe(false);
  });
});
