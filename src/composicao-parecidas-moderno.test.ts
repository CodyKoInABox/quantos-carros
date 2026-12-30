/**
 * CSS dedicado composicao-parecidas-moderno + a11y / contraste dos blocos.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  renderizarComposicaoComparativa,
  renderizarComposicaoFrota,
} from "./composicao-frota";
import { renderizarComposicaoMapaCompacta } from "./composicao-mapa-compact";
import {
  CONTRASTE_AA_GRANDE,
  CONTRASTE_AA_NORMAL,
  razaoContraste,
} from "./contraste";
import {
  htmlDeltaPorte,
  htmlMetasSecundariasParecida,
} from "./cidades-parecidas";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("composicao-parecidas-moderno.css");
const frotaMod = ler("composicao-frota.ts");
const mapaMod = ler("composicao-mapa-compact.ts");
const parecidasMod = ler("cidades-parecidas.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("composicao-parecidas-moderno.css (isolamento)", () => {
  it("é importado pelos 3 módulos e não toca style.css / main.ts", () => {
    expect(frotaMod).toContain('import "./composicao-parecidas-moderno.css"');
    expect(mapaMod).toContain('import "./composicao-parecidas-moderno.css"');
    expect(parecidasMod).toContain(
      'import "./composicao-parecidas-moderno.css"',
    );
    expect(parecidasMod).toContain('import "./parecidas-moderno.css"');
    expect(main).not.toContain("composicao-parecidas-moderno");
    expect(style).not.toContain("composicao-parecidas-moderno");
    expect(style).not.toContain("cp-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre barras, tabular-nums, foco, 360px, escuro, print e motion", () => {
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".cp-mais");
    expect(css).toContain(".cp-moderno");
    expect(css).toContain(".info-composicao");
    expect(css).toContain(".pp-secao");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("--cp-barra-altura");
    expect(css).toContain("--cp-trilha");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("print-color-adjust: exact");
    expect(css).toContain("overflow-x: clip");
    expect(css).toMatch(/\.cp-mais\s*>\s*summary[\s\S]*display:\s*none/);
  });
});

describe("contraste AA dos tokens de texto / trilha", () => {
  const claro = { texto: "#1f2328", suave: "#57606a", fundo: "#ffffff" };
  const escuro = { texto: "#e2e8f0", suave: "#c5d0dc", fundo: "#0f172a" };
  const trilhaClaro = "#eaeef2";
  const barraClaro = "#0969da";

  it("texto × fundo ≥ 4,5:1 no claro e no escuro", () => {
    expect(razaoContraste(claro.texto, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(claro.suave, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.texto, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.suave, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });

  it("barra × trilha ≥ 3:1 (gráfico)", () => {
    expect(razaoContraste(barraClaro, trilhaClaro)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_GRANDE,
    );
  });
});

describe("renderização + a11y dos blocos polidos", () => {
  it("composição da frota: barra completa + legenda progressiva", () => {
    const html = renderizarComposicaoFrota(
      {
        AUTOMOVEL: 600,
        MOTOCICLETA: 200,
        CAMINHONETE: 100,
        CAMINHAO: 50,
        REBOQUE: 50,
      },
      1000,
    );
    expect(html).toContain("cp-moderno");
    expect(html).toContain('role="img"');
    expect(html).toMatch(/aria-label="Composição da frota:/);
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).toContain("composicao-seg--caminhonetes");
    expect(html).toContain('<details class="cp-mais">');
    expect(html).toContain("Ver mais 3 grupos");
    expect(html).toContain("Caminhonetes e utilitários");
  });

  it("comparativa e mapa compacto usam cp-moderno e aria", () => {
    const cmp = renderizarComposicaoComparativa([
      {
        rotulo: "A",
        frota: { TOTAL: 10, AUTOMOVEL: 10 },
        cor: "#1f6feb",
      },
    ]);
    expect(cmp).toContain("cp-moderno");
    expect(cmp).toContain('role="img"');

    const mapa = renderizarComposicaoMapaCompacta(
      { AUTOMOVEL: 70, MOTOCICLETA: 20, CAMINHAO: 10 },
      100,
    );
    expect(mapa).toContain("cp-moderno");
    expect(mapa).toContain("info-composicao-legenda");
    expect(mapa).toContain("Pesados/Outros");
  });

  it("cidades parecidas mantêm divulgação progressiva e deltas", () => {
    expect(htmlDeltaPorte(104, 100)).toContain("pp-delta-mais");
    expect(htmlDeltaPorte(104, 100)).toContain("+4%");
    const metas = htmlMetasSecundariasParecida([
      { rotulo: "População", valor: "1.000" },
    ]);
    expect(metas).toContain('<details class="pp-mais">');
    expect(metas).toContain("<summary>Mais números</summary>");
  });
});
