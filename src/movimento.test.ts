import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  comportamentoScrollSuave,
  prefereMovimentoReduzido,
} from "./movimento";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("prefereMovimentoReduzido", () => {
  it("devolve false sem window / matchMedia (SSR / jsdom)", () => {
    vi.stubGlobal("window", undefined);
    expect(prefereMovimentoReduzido()).toBe(false);

    vi.stubGlobal("window", {});
    expect(prefereMovimentoReduzido()).toBe(false);
  });

  it("respeita prefers-reduced-motion: reduce", () => {
    vi.stubGlobal("window", {
      matchMedia: (query: string) => ({
        matches: query.includes("prefers-reduced-motion: reduce"),
      }),
    });
    expect(prefereMovimentoReduzido()).toBe(true);

    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false }),
    });
    expect(prefereMovimentoReduzido()).toBe(false);
  });
});

describe("comportamentoScrollSuave", () => {
  it("usa smooth por padrão e auto com movimento reduzido", () => {
    vi.stubGlobal("window", {
      matchMedia: () => ({ matches: false }),
    });
    expect(comportamentoScrollSuave()).toBe("smooth");

    vi.stubGlobal("window", {
      matchMedia: (query: string) => ({
        matches: query.includes("prefers-reduced-motion: reduce"),
      }),
    });
    expect(comportamentoScrollSuave()).toBe("auto");
  });
});

describe("style.css / performance e reduced-motion", () => {
  const css = () => readFileSync(join(raiz, "src/style.css"), "utf8");

  it("não usa transition: all", () => {
    expect(css()).not.toMatch(/transition\s*:\s*all\b/);
  });

  it("tem bloco global @media (prefers-reduced-motion: reduce)", () => {
    const texto = css();
    expect(texto).toMatch(
      /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)/,
    );
    expect(texto).toMatch(
      /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{[\s\S]*?scroll-behavior\s*:\s*auto/,
    );
  });
});
