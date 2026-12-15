"use client";

import { useEffect, useRef } from "react";

export type ManejadoresTeclado = Record<string, (e: KeyboardEvent) => void>;

function esEditable(el: Element | EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable || el.getAttribute("contenteditable") === "true";
}

function hayDialogoAbierto(): boolean {
  return document.querySelector('[role="dialog"], [role="alertdialog"]') !== null;
}

/**
 * Atajos globales por `event.key` (en minúscula para letras: "a", "1", "ArrowDown", " ").
 * Se ignoran mientras se escribe (input, textarea, contenteditable) o con un diálogo abierto.
 */
export function useAtajosTeclado(manejadores: ManejadoresTeclado) {
  const ref = useRef(manejadores);
  useEffect(() => {
    ref.current = manejadores;
  });

  useEffect(() => {
    function alPresionar(e: KeyboardEvent) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (esEditable(e.target) || esEditable(document.activeElement) || hayDialogoAbierto()) return;
      const clave = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const f = ref.current[clave];
      if (f) {
        e.preventDefault();
        f(e);
      }
    }
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, []);
}
