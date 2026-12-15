import { vi } from "vitest";

const oyentes = new Set<() => void>();

/** Estado mutable del router simulado (next/navigation), observable por los componentes. */
export const nav = {
  pathname: "/",
  search: "",
  push: vi.fn((url: string) => nav.ir(url)),
  replace: vi.fn((url: string) => nav.ir(url)),
  back: vi.fn(),
  refresh: vi.fn(),
  suscribir(f: () => void) {
    oyentes.add(f);
    return () => oyentes.delete(f);
  },
  ir(url: string) {
    const u = new URL(url, `http://localhost${nav.pathname}`);
    nav.pathname = u.pathname;
    nav.search = u.search;
    oyentes.forEach((f) => f());
  },
  reset(url = "/") {
    nav.ir(url);
    nav.push.mockClear();
    nav.replace.mockClear();
    nav.back.mockClear();
  },
};
