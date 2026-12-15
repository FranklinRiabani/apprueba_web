import { vi } from "vitest";

/** Estado mutable del router simulado (next/navigation). */
export const nav = {
  pathname: "/",
  search: "",
  push: vi.fn((url: string) => nav.ir(url)),
  replace: vi.fn((url: string) => nav.ir(url)),
  back: vi.fn(),
  refresh: vi.fn(),
  ir(url: string) {
    const u = new URL(url, "http://localhost");
    nav.pathname = u.pathname;
    nav.search = u.search;
  },
  reset(url = "/") {
    nav.ir(url);
    nav.push.mockClear();
    nav.replace.mockClear();
    nav.back.mockClear();
  },
};
