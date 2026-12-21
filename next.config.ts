import type { NextConfig } from "next";
import { construirCabecerasSeguridad } from "./src/lib/cabecerasSeguridad";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: construirCabecerasSeguridad({
          apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? "",
          supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
          desarrollo: process.env.NODE_ENV !== "production",
        }),
      },
    ];
  },
};

export default nextConfig;
