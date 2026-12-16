import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { nav } from "./navegacion";

vi.mock("next/navigation", async () => {
  const { useMemo, useSyncExternalStore } = await import("react");
  const suscribir = (f: () => void) => nav.suscribir(f);
  return {
    useRouter: () => ({ push: nav.push, replace: nav.replace, back: nav.back, refresh: nav.refresh, prefetch: vi.fn() }),
    usePathname: () => useSyncExternalStore(suscribir, () => nav.pathname),
    useSearchParams: () => {
      const search = useSyncExternalStore(suscribir, () => nav.search);
      return useMemo(() => new URLSearchParams(search), [search]);
    },
    redirect: (url: string) => nav.replace(url),
    notFound: () => {
      throw new Error("notFound");
    },
  };
});

class ResizeObserverFalso {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverFalso as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= function () {};
Element.prototype.hasPointerCapture ??= () => false;
Element.prototype.releasePointerCapture ??= () => {};
window.matchMedia ??= (query: string) =>
  ({
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  }) as MediaQueryList;

beforeEach(() => nav.reset("/"));

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
});
