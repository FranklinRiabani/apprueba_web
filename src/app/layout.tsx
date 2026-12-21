import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Proveedores } from "./proveedores";

// Plus Jakarta Sans variable (subconjunto latino, OFL: ver fuentes/OFL.txt), incluida en el
// proyecto para que el build no dependa de Google Fonts.
const jakarta = localFont({
  src: "./fuentes/PlusJakartaSans-latin.woff2",
  variable: "--font-sans",
  weight: "200 800",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Apprueba — Derecho UMSS",
  description: "Practica, estudia y aprueba el examen de ingreso a Derecho UMSS.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={jakarta.variable} suppressHydrationWarning>
      <body className="antialiased">
        <Proveedores>{children}</Proveedores>
      </body>
    </html>
  );
}
