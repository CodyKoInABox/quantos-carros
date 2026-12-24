/**
 * CSS isolado + formatação/a11y da evolução histórica do município.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FORMAT_VAZIO } from "./format";
import {
  ORDEM_PADRAO_HISTORICO_MUNICIPIO,
  direcaoDeltaMun,
  formatarDeltaAbsMun,
  htmlVariacaoMun,
  linhasHistoricoMunicipioCsv,
  rotuloSrDirecaoMun,
  tabelaHistoricoMunicipioHtml,
} from "./municipio-historico";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const NAO_FINITOS: Array<number | null | undefined> = [
  NaN,
  Infinity,
  -Infinity,
  null,
  undefined,
];

describe("municipio-historico-moderno.css", () => {
  const css = ler("./municipio-historico-moderno.css");
  const modulo = ler("./municipio-historico.ts");
  const main = ler("./main.ts");
  const style = ler("./style.css");

  it("é importado por municipio-historico e não edita style.css/main.ts", () => {
    expect(modulo).toContain('import "./municipio-historico-moderno.css"');
    expect(main).not.toContain("municipio-historico-moderno");
    expect(style).not.toContain("municipio-historico-moderno");
    expect(style).not.toContain("mun-hist-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("escopo, tabular-nums e contraste claro/escuro", () => {
    expect(css).toContain(".mun-hist-moderno");
    expect(css).toContain("[data-mun-hist-secao]");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("--mh-anel");
    expect(css).toContain("var(--cor-positivo)");
    expect(css).toContain("var(--cor-negativo)");
  });

  it("focus-visible nítido, mobile 360px, reduced-motion e print", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain("outline: 2px solid var(--mh-anel)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mun-hist-controles[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.ev-cabecalho-acoes[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*?\.ev-controles[\s\S]*?display:\s*none\s*!important/,
    );
  });

  it("marca a seção com mun-hist-moderno, mun-evolucao-ux e KPIs", () => {
    expect(modulo).toContain("mun-hist-moderno");
    expect(modulo).toContain("CLASSE_EVOLUCAO_UX");
    expect(modulo).toContain('import "./municipio-evolucao-ux-moderno.css"');
    expect(modulo).toContain("mun-hist-kpi");
    expect(modulo).toContain("htmlVariacaoMun");
    expect(modulo).toContain("formatarDeltaAbsMun");
  });
});

describe("formatarDeltaAbsMun / direcao / a11y", () => {
  it("formata absoluto com sinal tipográfico", () => {
    expect(formatarDeltaAbsMun(1234)).toBe("+1.234");
    expect(formatarDeltaAbsMun(-10)).toBe("−10");
    expect(formatarDeltaAbsMun(0)).toBe("0");
    expect(formatarDeltaAbsMun(-0)).toBe("0");
  });

  it("nunca exibe NaN, Infinity nem -0", () => {
    for (const v of NAO_FINITOS) {
      const s = formatarDeltaAbsMun(v);
      expect(s).toBe(FORMAT_VAZIO);
      expect(s).not.toMatch(/NaN|Infinity|-0|∞/i);
    }
  });

  it("direcaoDeltaMun e rotuloSrDirecaoMun cobrem os casos", () => {
    expect(direcaoDeltaMun(5)).toBe("sobe");
    expect(direcaoDeltaMun(-2)).toBe("desce");
    expect(direcaoDeltaMun(0)).toBe("estavel");
    expect(direcaoDeltaMun(-0)).toBe("estavel");
    expect(direcaoDeltaMun(NaN)).toBe("indefinido");
    expect(rotuloSrDirecaoMun("sobe")).toBe(" (alta)");
    expect(rotuloSrDirecaoMun("desce")).toBe(" (baixa)");
    expect(rotuloSrDirecaoMun("estavel")).toBe(" (estável)");
    expect(rotuloSrDirecaoMun("indefinido")).toBe("");
  });

  it("htmlVariacaoMun inclui data-direcao, badge, classe e sr-only", () => {
    const sobe = htmlVariacaoMun(12, "+1,20%");
    expect(sobe).toContain('class="ev-var mun-hist-var meu-var-badge sobe"');
    expect(sobe).toContain('data-direcao="sobe"');
    expect(sobe).toContain("meu-var-simbolo");
    expect(sobe).toContain("+1,20%");
    expect(sobe).toContain('<span class="sr-only"> (alta)</span>');

    const desce = htmlVariacaoMun(-3, "−4");
    expect(desce).toContain("desce");
    expect(desce).toContain('data-direcao="desce"');
    expect(desce).toContain('<span class="sr-only"> (baixa)</span>');

    const estavel = htmlVariacaoMun(0, "0");
    expect(estavel).toContain('data-direcao="estavel"');
    expect(estavel).not.toContain(" sobe");
    expect(estavel).not.toContain(" desce");
    expect(estavel).toContain('<span class="sr-only"> (estável)</span>');

    const vazio = htmlVariacaoMun(null, "–");
    expect(vazio).toContain('data-direcao="indefinido"');
    expect(vazio).not.toContain("sr-only");
  });

  it("escapa HTML no texto da variação", () => {
    expect(htmlVariacaoMun(1, "<img src=x onerror=alert(1)>")).toContain(
      "&lt;img",
    );
    expect(htmlVariacaoMun(1, "<img src=x>")).not.toContain("<img");
  });
});

describe("tabelaHistoricoMunicipioHtml (a11y / deltas)", () => {
  it("marca variações com mun-hist-var e sr-only", () => {
    const linhas = linhasHistoricoMunicipioCsv(
      [
        { mes: "2013-12", valor: 100 },
        { mes: "2014-12", valor: 120 },
        { mes: "2015-12", valor: 90 },
      ],
      (mes) => mes,
    );
    const html = tabelaHistoricoMunicipioHtml(
      linhas,
      ORDEM_PADRAO_HISTORICO_MUNICIPIO,
    );
    expect(html).toContain("mun-hist-ordem");
    expect(html).toContain("mun-hist-controles");
    expect(html).toContain("mun-hist-var");
    expect(html).toContain('data-direcao="sobe"');
    expect(html).toContain('data-direcao="desce"');
    expect(html).toContain('<span class="sr-only"> (alta)</span>');
    expect(html).toContain('<span class="sr-only"> (baixa)</span>');
    expect(html).toContain("+20");
    expect(html).toContain("−30");
  });
});
