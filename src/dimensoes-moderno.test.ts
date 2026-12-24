/**
 * CSS isolado + divulgação progressiva das 6 dimensões SENATRAN.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CORES_CLARAS,
  htmlAmostraCor,
  htmlBarraDim,
  htmlComDimMais,
  LIMITE_DIM_VISIVEL,
  partirDimVisivel,
} from "./dim-visual";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("dimensoes-moderno.css");
const visual = ler("dim-visual.ts");
const munDim = ler("municipio-dim.ts");
const brasil = ler("pagina-brasil.ts");
const lugar = ler("pagina-regiao-estado.ts");

describe("CSS dedicado dimensoes-moderno", () => {
  it("dim-visual importa dimensoes-moderno.css e não edita style.css", () => {
    expect(visual).toContain('import "./dimensoes-moderno.css"');
    expect(visual).not.toContain('import "./style.css"');
    expect(munDim).not.toContain('import "./style.css"');
    expect(brasil).not.toContain('import "./style.css"');
    expect(lugar).not.toContain('import "./style.css"');
  });

  it("cobre barras, swatches, details e breakpoints pedidos", () => {
    expect(css).toContain(".dim-cidade");
    expect(css).toContain(".lug-perfil");
    expect(css).toContain("#br-cor-combustivel");
    expect(css).toContain("#br-ano-potencia");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".amostra-clara");
    expect(css).toContain(".barra-trilha");
    expect(css).toContain(".dim-mais");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
  });

  it("compacta tabela-dim no desktop para caber ~950px sem scroll", () => {
    expect(css).toMatch(
      /\.tabela-dim th[\s\S]*?\.tabela-dim td[\s\S]*?padding:\s*0\.28rem/,
    );
    expect(css).toMatch(/\.barra-celula[\s\S]*?max-width:\s*5rem/);
    expect(css).toMatch(
      /@media \(min-width: 900px\)[\s\S]*\.barra-celula[\s\S]*min-width:\s*2\.75rem/,
    );
    expect(css).toContain("a.dim-explorar");
    expect(css).toContain("white-space: nowrap");
  });
});

describe("divulgação progressiva e swatches", () => {
  it("parte a cauda longa a partir do limite compartilhado", () => {
    expect(LIMITE_DIM_VISIVEL).toBe(8);
    const itens = Array.from({ length: 11 }, (_, i) => i);
    expect(partirDimVisivel(itens)).toEqual({
      visiveis: [0, 1, 2, 3, 4, 5, 6, 7],
      resto: [8, 9, 10],
    });
    expect(partirDimVisivel([1, 2, 3])).toEqual({
      visiveis: [1, 2, 3],
      resto: [],
    });
  });

  it("htmlComDimMais só envolve quando há resto", () => {
    expect(htmlComDimMais("<p>a</p>", null, "Ver todos (9)")).toBe("<p>a</p>");
    const com = htmlComDimMais("<p>a</p>", "<p>b</p>", "Ver todos (9)");
    expect(com).toContain('class="dim-mais"');
    expect(com).toContain("<summary>Ver todos (9)</summary>");
    expect(com).toContain('class="dim-mais-corpo"');
    expect(com).toContain("<p>b</p>");
  });

  it("cores claras (branco/prata/bege…) ganham amostra-clara", () => {
    for (const slug of CORES_CLARAS) {
      expect(htmlAmostraCor(slug)).toContain("amostra-clara");
    }
    expect(htmlAmostraCor("preta")).not.toContain("amostra-clara");
    expect(htmlAmostraCor("vermelha")).not.toContain("amostra-clara");
  });

  it("htmlBarraDim usa trilha interna (não pílula no td)", () => {
    const html = htmlBarraDim(42.5);
    expect(html).toContain('class="barra-celula"');
    expect(html).toContain("barra-trilha");
    expect(html).toContain("bs-moderno");
    expect(html).toContain('style="width:42.5%"');
    expect(htmlBarraDim(-10)).toContain('style="width:0.0%"');
    expect(htmlBarraDim(150)).toContain('style="width:100.0%"');
  });

  it("município/brasil/lugar usam Ver todos e protegem potência/eixos", () => {
    expect(munDim).toContain("htmlComDimMais");
    expect(munDim).toContain("partirDimVisivel");
    expect(munDim).toContain("Ver todos");
    expect(munDim).toContain("op.ordenar === false");
    expect(brasil).toContain("htmlComDimMais");
    expect(brasil).toContain("progressiva: false");
    expect(lugar).toContain("htmlComDimMais");
    expect(lugar).toContain("progressiva: false");
  });
});
