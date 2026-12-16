# Apprueba — web (Next.js)

Versión web de Apprueba: espacio del **estudiante** (landing, diagnóstico anónimo, feed "Para ti", simulacro, estadísticas, suscripción por QR) y **panel admin** (`/admin`: dashboard, suscripciones, códigos, planes, comentarios, banco de preguntas, importación CSV, usuarios y bitácora).

Next.js 15 (App Router) · React 19 · TypeScript estricto · Tailwind v4 + shadcn/ui · TanStack Query · openapi-fetch · Supabase Auth (Google).

## Reglas
- La web **solo** usa Supabase para Auth; todo dato pasa por la API FastAPI (`NEXT_PUBLIC_API_BASE_URL`).
- Nunca `service_role` ni `ADMIN_API_KEY` aquí: todas las variables son `NEXT_PUBLIC_*` y llegan al navegador.
- `.env.local` no se commitea. Plantilla: [.env.example](.env.example).

## Variables de entorno
| Variable | Ejemplo | Uso |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | `https://appruebabackend.vercel.app` | API FastAPI (`/v1/...`) |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<proyecto>.supabase.co` | Auth |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | clave anon pública | Auth |
| `NEXT_PUBLIC_SITE_URL` | `https://<dominio-web>` | `redirectTo` del login con Google (`/auth/callback`) |

## Comandos
```bash
npm install
cp .env.example .env.local   # y completar
npm run dev                  # http://localhost:3000
npm run lint
npm run typecheck
npm test                     # Vitest + Testing Library + MSW
npm run e2e                  # Playwright (construye y levanta en :3100 con API simulada)
npm run build
npm run api:tipos            # regenera src/lib/api/esquema.d.ts desde el OpenAPI de la API
```
`npm run e2e` usa valores ficticios de entorno (ver `playwright.config.ts`) e intercepta `/v1/**` con fixtures (`e2e/fixtures/api.ts`); no toca la red ni la BD. La primera vez puede pedir `npx playwright install chromium`.

## Estructura
```
src/app/(publico)/       landing y diagnóstico anónimo (+ resultado)
src/app/(estudiante)/    onboarding, inicio, para-ti, simulacro, estadisticas, suscripcion, ajustes
src/app/admin/           panel admin (mismo permiso para todo admin: perfiles.es_admin)
src/app/auth/            callback OAuth y vinculación del diagnóstico anónimo
src/features/<área>/     componentes y hooks por pantalla
src/components/          piezas compartidas (TarjetaPregunta, Flashcard, Cronometro, VistaRevision…) y ui/ (shadcn)
src/lib/                 cliente API, errores, acceso (redirecciones), almacen (session/localStorage), formato
src/middleware.ts        sin sesión → "/" en rutas privadas
tests/                   Vitest; e2e/ Playwright
```

## Diseño y tema
- Referencia visual vigente: [docs/stitch_apprueba_student_web_ui/](../docs/stitch_apprueba_student_web_ui/) (pantallas `s1…s12`, claro/oscuro, móvil/escritorio). `docs/DESIGN_BRIEF.md` y los bocetos de la raíz son históricos.
- Tokens en `src/app/globals.css` (variables CSS que cambian con `.dark`): colores semánticos (`bg-hero`, `text-primario-texto`, `text-naranja`, `text-exito`, `bg-error-superficie`…), radios (`rounded-tarjeta`, `rounded-chip`, `rounded-hoja`), sombras (`shadow-reposo`, `shadow-elevada`), espaciado `gutter-*` y escala tipográfica (`text-headline-lg`, `text-title-md-mobile`, `text-label-sm`…). No usar colores fijos en pantallas.
- Plus Jakarta Sans con `tabular-nums` en cifras, contadores y relojes.
- Tema claro y **Grafito Neutro** con `next-themes` (clave `apprueba-tema`, por defecto el del sistema): botón en la cabecera y selector Claro/Grafito Neutro/Sistema en Ajustes. El panel `/admin` se fuerza a claro.

## Despliegue (Vercel)
1. Proyecto Vercel con **Root Directory** `web/` y las 4 variables `NEXT_PUBLIC_*`.
2. Backend (Vercel): `CORS_ORIGINS=["https://<dominio-web>","http://localhost:3000"]` y redeploy (hoy el valor por defecto es `["*"]`).
3. Supabase Auth → URL Configuration: Site URL `https://<dominio-web>` y Redirect URL `https://<dominio-web>/auth/callback` (más `http://localhost:3000/auth/callback` para desarrollo).
4. Google Cloud → cliente OAuth web: origen autorizado `https://<dominio-web>`.
5. Prueba manual: landing → diagnóstico → Google → onboarding → feed → simulacro → paywall; y como admin: aprobar una solicitud de prueba, ocultar/restaurar un comentario, validar e importar `public/plantillas/multiple_ejemplo.csv`.
