import { NextResponse } from "next/server";
import { siguienteSeguro } from "@/lib/acceso";
import { crearSupabaseServidor } from "@/lib/supabase/servidor";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const siguiente = siguienteSeguro(url.searchParams.get("siguiente"));
  if (code) {
    const supabase = await crearSupabaseServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(new URL(`/auth/vincular?siguiente=${encodeURIComponent(siguiente)}`, url.origin));
    }
  }
  return NextResponse.redirect(new URL("/?error=login", url.origin));
}
