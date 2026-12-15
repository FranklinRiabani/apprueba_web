import { defineConfig, devices } from "@playwright/test";

/** Valores públicos ficticios: la API se intercepta con `page.route("**\/v1/**")` y sin sesión Supabase no sale a la red. */
const ENTORNO_E2E = {
  NEXT_PUBLIC_API_BASE_URL: "http://api.e2e.test",
  NEXT_PUBLIC_SUPABASE_URL: "http://supabase.e2e.test",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-e2e",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3100",
};

export default defineConfig({
  testDir: "./e2e",
  use: { baseURL: "http://localhost:3100" },
  webServer: {
    command: "npm run build && npx next start -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    timeout: 240_000,
    env: ENTORNO_E2E,
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
