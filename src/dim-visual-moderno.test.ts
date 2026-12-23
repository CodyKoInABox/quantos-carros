/**
 * CSS dedicado dim-visual-moderno + renderização / estados dos componentes.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { MetaDim } from "./dim";
import {
  classesLinhaDim,
  htmlBarraDim,
  htmlCategoriaDim,
  htmlComDimMais,
  htmlAmostraCor,
  LIMITE_DIM_VISIVEL,
  partirDimVisivel,
} from "./dim-visual";
import {
  CONTRASTE_AA_GRANDE,
  CONTRASTE_AA_NORMAL,
  razaoContraste,
} from "./contraste";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("dim-visual-moderno.css");
const visual = ler("dim-visual.ts");
const munDim = ler("municipio-dim.ts");
const style = ler("style.css");
const main = ler("main.ts");

const meta = JSON.parse(
  readFileSync(
    new URL("../public/data/dim/meta.json", import.meta.url),
    "utf8",
  ),
) as MetaDim;

describe("dim-visual-moderno.css (import isolado)", () => {
  it("é importado por dim-visual.ts e não toca style.css / main.ts", () => {
    expect(visual).toContain('import "./dim-visual-moderno.css"');
    expect(visual).toContain('import "./dimensoes-moderno.css"');
    expect(munDim).not.toContain('import "./style.css"');
    expect(main).not.toContain("dim-visual-moderno");
    expect(style).not.toContain("dim-visual-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre barras, truncamento, foco, 360px, escuro, print e motion", () => {
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".dim-rotulo");
    expect(css).toContain("text-overflow: ellipsis");
    expect(css).toContain(".dim-cat");
    expect(css).toContain(".dim-topo");
    expect(css).toContain(".dim-legenda-mais");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("--dv-barra");
    expect(css).toContain("--dv-trilha");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("print-color-adjust: exact");
  });
});

describe("contraste AA dos tokens de barra", () => {
  const claro = { barra: "#0969da", trilha: "#eaeef2", texto: "#1f2328" };
  const escuro = { barra: "#60a5fa", trilha: "#334155", texto: "#e2e8f0" };

  it("barra × trilha ≥ 3:1 (gráfico) no claro e no escuro", () => {
    expect(razaoContraste(claro.barra, claro.trilha)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
    expect(razaoContraste(escuro.barra, escuro.trilha)).toBeGreaterThanOrEqual(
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

describe("htmlCategoriaDim e classesLinhaDim", () => {
  it("envolve o rótulo com dim-cat / dim-rotulo e title", () => {
    const html = htmlCategoriaDim("Álcool / Gasolina (flex)");
    expect(html).toContain('class="dim-cat"');
    expect(html).toContain('class="dim-rotulo"');
    expect(html).toContain('title="Álcool / Gasolina (flex)"');
    expect(html).toContain("Álcool / Gasolina (flex)");
    expect(html).not.toContain("amostra-cor");
  });

  it("inclui amostra só com slug real de cor do meta.json", () => {
    const slugs = (meta.dimensoes.cor?.categorias ?? []).map((c) => c.slug);
    expect(slugs).toContain("prata");
    const com = htmlCategoriaDim("Prata", { amostraSlug: "prata" });
    expect(com).toContain("amostra-cor");
    expect(com).toContain("amostra-clara");
    expect(com).toContain(htmlAmostraCor("prata"));
    expect(htmlCategoriaDim("Diesel")).not.toContain("amostra-cor");
  });

  it("escapa HTML no rótulo", () => {
    const html = htmlCategoriaDim("<img src=x onerror=alert(1)>");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("monta classes de destaque e topo", () => {
    expect(classesLinhaDim({})).toBe("");
    expect(classesLinhaDim({ destaque: true })).toBe(' class="destaque"');
    expect(classesLinhaDim({ topo: true })).toBe(' class="dim-topo"');
    expect(classesLinhaDim({ destaque: true, topo: true })).toBe(
      ' class="destaque dim-topo"',
    );
  });
});

describe("divulgação progressiva (renderização)", () => {
  it("parte no limite e htmlComDimMais aceita classe extra", () => {
    expect(LIMITE_DIM_VISIVEL).toBe(8);
    const itens = Array.from({ length: 10 }, (_, i) => `c${i}`);
    const { visiveis, resto } = partirDimVisivel(itens);
    expect(visiveis).toHaveLength(8);
    expect(resto).toHaveLength(2);

    expect(htmlComDimMais("<p>a</p>", null, "Ver todos")).toBe("<p>a</p>");
    const com = htmlComDimMais(
      "",
      "<ul></ul>",
      "Ver faixas de potência (10)",
      "dim-legenda-mais",
    );
    expect(com).toContain('class="dim-mais dim-legenda-mais"');
    expect(com).toContain("<summary>Ver faixas de potência (10)</summary>");
    expect(com).toContain('class="dim-mais-corpo"');
  });

  it("municipio-dim usa categoria truncável, topo e legenda sob demanda", () => {
    expect(munDim).toContain("htmlCategoriaDim");
    expect(munDim).toContain("classesLinhaDim");
    expect(munDim).toContain("dim-legenda-mais");
    expect(munDim).toContain("Ver faixas de potência");
    expect(munDim).toContain("partirDimVisivel");
    expect(munDim).toContain("op.ordenar === false");
  });

  it("barra proporcional continua com trilha interna", () => {
    expect(htmlBarraDim(33.3)).toContain('style="width:33.3%"');
    expect(htmlBarraDim(33.3)).toContain("barra-trilha");
  });
});

describe("slugs reais do meta.json (sem cruzamentos inventados)", () => {
  it("DIM_PESQUISA do município cobre só dimensões densas oficiais", () => {
    for (const dim of [
      "cor",
      "combustivel",
      "potencia",
      "especie",
      "eixos",
      "restricao",
    ]) {
      expect(meta.dimensoes[dim]?.categorias?.length).toBeGreaterThan(0);
      expect(munDim).toContain(`"${dim}"`);
    }
    // Não inventar junção entre planilhas distintas.
    expect(munDim).not.toMatch(/cruzamento|intersect|join.*cor.*combustivel/i);
  });

  it("grupos de combustível só usam slugs presentes no meta", () => {
    const oficiais = new Set(
      (meta.dimensoes.combustivel?.categorias ?? []).map((c) => c.slug),
    );
    const blocos = munDim.match(/slugs:\s*\[([^\]]+)\]/g) ?? [];
    expect(blocos.length).toBeGreaterThan(3);
    for (const bloco of blocos) {
      const slugs = [...bloco.matchAll(/"([a-z0-9-]+)"/g)].map((m) => m[1]!);
      for (const s of slugs) expect(oficiais.has(s)).toBe(true);
    }
  });
});
