"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef } from "react";

type Valor = string | number;

/**
 * Sincroniza filtros con la query string. Los valores iguales al default no se escriben.
 * Cualquier cambio que no sea de `offset` reinicia `offset` a 0 (si existe).
 */
export function useFiltrosUrl<T extends Record<string, Valor>>(defaults: T): [T, (cambios: Partial<T>) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const ruta = usePathname();
  const base = useRef(defaults).current;

  const valores = useMemo(() => {
    const r: Record<string, Valor> = { ...base };
    for (const k of Object.keys(base)) {
      const v = params.get(k);
      if (v === null) continue;
      if (typeof base[k] === "number") {
        const n = Number(v);
        if (Number.isFinite(n) && n >= 0) r[k] = n;
      } else {
        r[k] = v;
      }
    }
    return r as T;
  }, [params, base]);

  const cambiar = useCallback(
    (cambios: Partial<T>) => {
      const nuevo: Record<string, Valor> = { ...valores, ...cambios };
      if ("offset" in base && !("offset" in cambios)) nuevo.offset = 0;
      const qs = new URLSearchParams();
      for (const k of Object.keys(base)) {
        if (nuevo[k] !== base[k] && nuevo[k] !== "") qs.set(k, String(nuevo[k]));
      }
      const s = qs.toString();
      router.replace(s ? `${ruta}?${s}` : ruta);
    },
    [valores, base, router, ruta],
  );

  return [valores, cambiar];
}
