// Genera src/lib/api/esquema.d.ts desde el OpenAPI de FastAPI.
// Uso: NEXT_PUBLIC_API_BASE_URL=https://... npm run api:tipos (por defecto http://localhost:8000)
import { execFileSync } from "node:child_process";

const base = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";
execFileSync(
  process.execPath,
  ["node_modules/openapi-typescript/bin/cli.js", `${base}/openapi.json`, "-o", "src/lib/api/esquema.d.ts"],
  { stdio: "inherit" },
);
