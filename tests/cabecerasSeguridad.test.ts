import { describe, expect, it } from "vitest";
import { construirCabecerasSeguridad } from "@/lib/cabecerasSeguridad";

const base = {
  apiBaseUrl: "https://api.apprueba.example",
  supabaseUrl: "https://abc123.supabase.co",
};

function cabeceras(desarrollo: boolean): Record<string, string> {
  return Object.fromEntries(
    construirCabecerasSeguridad({ ...base, desarrollo }).map((c) => [c.key, c.value]),
  );
}

function directiva(csp: string, nombre: string): string {
  return csp.split(";").map((d) => d.trim()).find((d) => d.startsWith(`${nombre} `)) ?? "";
}

describe("construirCabecerasSeguridad", () => {
  it("la CSP bloquea iframes, plugins, base y formularios externos", () => {
    const csp = cabeceras(false)["Content-Security-Policy"];
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
  });

  it("connect-src permite la API y Supabase (https y wss)", () => {
    const connect = directiva(cabeceras(false)["Content-Security-Policy"], "connect-src");
    expect(connect).toContain("https://api.apprueba.example");
    expect(connect).toContain("https://abc123.supabase.co");
    expect(connect).toContain("wss://abc123.supabase.co");
  });

  it("'unsafe-eval' solo en desarrollo", () => {
    expect(cabeceras(false)["Content-Security-Policy"]).not.toContain("'unsafe-eval'");
    expect(directiva(cabeceras(true)["Content-Security-Policy"], "script-src")).toContain("'unsafe-eval'");
  });

  it("incluye las cabeceras de endurecimiento", () => {
    const c = cabeceras(false);
    expect(c["X-Frame-Options"]).toBe("DENY");
    expect(c["X-Content-Type-Options"]).toBe("nosniff");
    expect(c["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
    expect(c["Permissions-Policy"]).toBe("camera=(), microphone=(), geolocation=()");
  });

  it("tolera URLs vacías o mal formadas sin romper la CSP", () => {
    const csp = construirCabecerasSeguridad({ apiBaseUrl: "", supabaseUrl: "no-es-url", desarrollo: false })
      .find((c) => c.key === "Content-Security-Policy")!.value;
    expect(directiva(csp, "connect-src")).toBe("connect-src 'self'");
  });
});
