import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/** Cliente Supabase para Route Handlers / Server Components (solo Auth). */
export async function crearSupabaseServidor() {
  const almacenCookies = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => almacenCookies.getAll(),
      setAll: (lista) => {
        try {
          lista.forEach(({ name, value, options }) => almacenCookies.set(name, value, options));
        } catch {
          // Llamado desde un Server Component: el middleware refresca las cookies.
        }
      },
    },
  });
}
