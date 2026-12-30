/**
 * CSS dedicado barras-sparklines-moderno + helpers compartilhados.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLASSE_BARRAS_SPARKLINES,
  htmlBarraProporcionalSparklines,
  larguraBarraSparklines,
  marcarSvgSparkline,
} from "./barras-sparklines";
import { htmlBarraDim } from "./dim-visual";
import {
  htmlCelulaValorComBarra,
  htmlPlacarComparacao,
} from "./comparar-ranking-ux";
import { aprimorarSvgEvolucao } from "./grafico-interativo";
import {
  CONTRASTE_AA_GRANDE,
  CONTRASTE_AA_NORMAL,
  razaoContraste,
} from "./contraste";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("barras-sparklines-moderno.css");
const modulo = ler("barras-sparklines.ts");
const comparar = ler("comparar-ranking-ux.ts");
const grafico = ler("grafico-interativo.ts");
const dim = ler("dim-visual.ts");
const style = ler("style.css");
const main = ler("main.ts");
const dimFrota = ler("dimensoes-frota-moderno.css");

describe("barras-sparklines-moderno.css (isolamento)", () => {
  it("é importado pelo módulo compartilhado e não toca arquivos proibidos", () => {
    expect(modulo).toContain('import "./barras-sparklines-moderno.css"');
    expect(comparar).toContain('from "./barras-sparklines"');
    expect(grafico).toContain('from "./barras-sparklines"');
    expect(dim).toContain('from "./barras-sparklines"');
    expect(style).not.toContain("barras-sparklines-moderno");
    expect(style).not.toContain("--bs-trilha");
    expect(main).not.toContain("barras-sparklines");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(dimFrota).not.toContain("barras-sparklines");
    expect(dimFrota).not.toContain("--bs-trilha");
  });

  it("cobre trilhas, sparklines, tabular-nums, escuro, 360/1440, motion e print", () => {
    expect(css).toContain(".barra-trilha.bs-moderno");
    expect(css).toContain(".rm-barra-inline.bs-moderno");
    expect(css).toContain(".cmp-placar-barra.bs-moderno");
    expect(css).toContain(".ev-svg.bs-moderno");
    expect(css).toContain(".ev-linha");
    expect(css).toContain(".ev-area");
    expect(css).toContain(".ev-ponto");
    expect(css).toContain("--bs-trilha");
    expect(css).toContain("--bs-fill");
    expect(css).toContain("--bs-linha");
    expect(css).toContain("--bs-area");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1440px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("@media print");
    expect(css).toContain("print-color-adjust: exact");
    expect(css).toContain("overflow-wrap: anywhere");
  });
});

describe("contraste AA dos tokens de barra/sparkline", () => {
  const claro = { fill: "#0969da", trilha: "#eaeef2", texto: "#1f2328" };
  const escuro = { fill: "#60a5fa", trilha: "#334155", texto: "#e2e8f0" };

  it("fill × trilha ≥ 3:1 (gráfico) no claro e no escuro", () => {
    expect(razaoContraste(claro.fill, claro.trilha)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
    expect(razaoContraste(escuro.fill, escuro.trilha)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
  });

  it("texto × fundo branco / escuro ≥ 4,5:1", () => {
    expect(razaoContraste(claro.texto, "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.texto, "#0f172a")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("helpers barras-sparklines", () => {
  it("CLASSE_BARRAS_SPARKLINES é a âncora CSS", () => {
    expect(CLASSE_BARRAS_SPARKLINES).toBe("bs-moderno");
  });

  it("larguraBarraSparklines: líder=100, inválidos=0, clamp", () => {
    expect(larguraBarraSparklines(0, 100)).toBe(0);
    expect(larguraBarraSparklines(null, 100)).toBe(0);
    expect(larguraBarraSparklines(50, 0)).toBe(0);
    expect(larguraBarraSparklines(Number.NaN, 100)).toBe(0);
    expect(larguraBarraSparklines(-10, 100)).toBe(0);
    expect(larguraBarraSparklines(100, 100)).toBe(100);
    expect(larguraBarraSparklines(50, 100)).toBe(50);
    expect(larguraBarraSparklines(200, 100)).toBe(100);
  });

  it("htmlBarraProporcionalSparklines usa trilha bs-moderno", () => {
    const html = htmlBarraProporcionalSparklines(42.5);
    expect(html).toContain(`class="barra-trilha ${CLASSE_BARRAS_SPARKLINES}"`);
    expect(html).toContain('style="width:42.5%"');
    expect(html).toContain('aria-hidden="true"');
    expect(htmlBarraProporcionalSparklines(-5)).toContain('style="width:0.0%"');
    expect(htmlBarraProporcionalSparklines(150)).toContain(
      'style="width:100.0%"',
    );
  });

  it("marcarSvgSparkline adiciona a classe (idempotente; sem jsdom)", () => {
    const classes = new Set<string>();
    const svg = {
      classList: {
        add(c: string) {
          classes.add(c);
        },
        contains(c: string) {
          return classes.has(c);
        },
      },
    } as unknown as SVGElement;
    marcarSvgSparkline(svg);
    expect(classes.has(CLASSE_BARRAS_SPARKLINES)).toBe(true);
    marcarSvgSparkline(svg);
    expect(classes.has(CLASSE_BARRAS_SPARKLINES)).toBe(true);
    expect(() => marcarSvgSparkline(null)).not.toThrow();
    expect(() => marcarSvgSparkline({} as unknown as SVGElement)).not.toThrow();
  });
});

describe("integração com helpers existentes", () => {
  it("htmlBarraDim delega à trilha compartilhada", () => {
    const html = htmlBarraDim(33.3);
    expect(html).toContain("barra-celula");
    expect(html).toContain(`barra-trilha ${CLASSE_BARRAS_SPARKLINES}`);
    expect(html).toContain('style="width:33.3%"');
  });

  it("htmlCelulaValorComBarra marca rm-barra-inline com bs-moderno", () => {
    const cel = htmlCelulaValorComBarra("1.234", 42.5);
    expect(cel).toContain(
      `class="rm-barra-inline ${CLASSE_BARRAS_SPARKLINES}"`,
    );
    expect(cel).toContain("rm-valor-num");
    expect(cel).toContain('style="width:42.5%"');
  });

  it("htmlPlacarComparacao marca cmp-placar-barra com bs-moderno", () => {
    const html = htmlPlacarComparacao(
      "São Paulo",
      "Rio de Janeiro",
      [
        {
          id: "frota",
          rotulo: "Frota",
          valorA: 100,
          valorB: 50,
          textoA: "100",
          textoB: "50",
          lider: "a",
          diffAbs: 50,
          diffPct: 100,
        },
      ],
      "data-cmp-inverter",
      "#/pesquisa",
    );
    expect(html).toContain(
      `class="cmp-placar-barra ${CLASSE_BARRAS_SPARKLINES}"`,
    );
    expect(html).toContain("cmp-placar-barra-a");
    expect(html).toContain("cmp-placar-barra-b");
  });

  it("aprimorarSvgEvolucao marca o SVG com bs-moderno (sem jsdom)", () => {
    const classes = new Set<string>();
    const attrs = new Map<string, string>();
    const area = {
      classList: { add() {} },
      setAttribute(k: string, v: string) {
        attrs.set(`area:${k}`, v);
      },
      getAttribute() {
        return null;
      },
    };
    const svg = {
      ownerDocument: {
        createElementNS(_ns: string, tag: string) {
          const a = new Map<string, string>();
          return {
            tag,
            classList: { add() {} },
            children: [] as unknown[],
            setAttribute(k: string, v: string) {
              a.set(k, v);
            },
            getAttribute(k: string) {
              return a.get(k) ?? null;
            },
            append(...nodes: unknown[]) {
              this.children.push(...nodes);
            },
            appendChild(n: unknown) {
              this.children.push(n);
              return n;
            },
            querySelector() {
              return null;
            },
          };
        },
      },
      firstChild: null,
      classList: {
        add(c: string) {
          classes.add(c);
        },
      },
      getAttribute(k: string) {
        return attrs.get(k) ?? null;
      },
      setAttribute(k: string, v: string) {
        attrs.set(k, v);
      },
      insertBefore(node: unknown) {
        return node;
      },
      querySelector() {
        return null;
      },
      querySelectorAll(sel: string) {
        if (sel === ".ev-area") return [area];
        if (sel === ".ev-rotulo-x") return [];
        return [];
      },
    } as unknown as SVGElement;
    aprimorarSvgEvolucao(svg);
    expect(classes.has(CLASSE_BARRAS_SPARKLINES)).toBe(true);
    expect(attrs.get("data-ev-polido")).toBe("1");
  });
});
