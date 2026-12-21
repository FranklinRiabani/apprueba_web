/**
 * Cabeceras de seguridad HTTP que `next.config.ts` aplica a todas las rutas.
 *
 * - `frame-ancestors 'none'` + `X-Frame-Options: DENY`: nadie puede incrustar la app
 *   (en especial `/admin`) en un iframe para hacer clickjacking.
 * - `script-src 'unsafe-inline'`: Next 15 inyecta scripts inline sin nonce; migrar a
 *   nonces queda pendiente. `'unsafe-eval'` solo en desarrollo (HMR).
 * - `img-src https:`: el QR de pago es una URL externa configurable en el backend.
 */

export interface OpcionesCabeceras {
  apiBaseUrl: string;
  supabaseUrl: string;
  desarrollo: boolean;
}

export interface Cabecera {
  key: string;
  value: string;
}

function origen(url: string): URL | null {
  try {
    const u = new URL(url);
    return u.protocol === "http:" || u.protocol === "https:" ? u : null;
  } catch {
    return null;
  }
}

export function construirCabecerasSeguridad({ apiBaseUrl, supabaseUrl, desarrollo }: OpcionesCabeceras): Cabecera[] {
  const conexiones = ["'self'"];
  const api = origen(apiBaseUrl);
  if (api) conexiones.push(api.origin);
  const supabase = origen(supabaseUrl);
  if (supabase) conexiones.push(supabase.origin, `wss://${supabase.host}`);

  const scripts = ["'self'", "'unsafe-inline'", ...(desarrollo ? ["'unsafe-eval'"] : [])];

  const csp = [
    "default-src 'self'",
    `script-src ${scripts.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src ${conexiones.join(" ")}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join("; ");

  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  ];
}
