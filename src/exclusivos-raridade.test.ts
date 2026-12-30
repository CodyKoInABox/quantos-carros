import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CHIPS_RARIDADE_EXCLUSIVOS,
  badgeRaridadeExclusivos,
  badgesPegadaGeografica,
  classeBadgeRaridadeExclusivos,
  ehChipRaridadeExclusivos,
  ehFaixaRaridadeExclusivos,
  formatarPctConcentracao,
  htmlBadgeRaridadeExclusivos,
  htmlLegendaRaridadeExclusivos,
  nivelRaridadeExclusivos,
  passaFaixaRaridadeExclusivos,
  rotuloNivelRaridadeExclusivos,
} from "./exclusivos-raridade";

const fonte = readFileSync(
  new URL("./exclusivos-raridade.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("./exclusivos-detalhe-moderno.css", import.meta.url),
  "utf8",
);

describe("nivelRaridadeExclusivos", () => {
  it("classifica faixas sem inventar totais", () => {
    expect(nivelRaridadeExclusivos(1)).toBe("unico");
    expect(nivelRaridadeExclusivos(2)).toBe("ultrararo");
    expect(nivelRaridadeExclusivos(5)).toBe("ultrararo");
    expect(nivelRaridadeExclusivos(6)).toBe("raro");
    expect(nivelRaridadeExclusivos(20)).toBe("raro");
    expect(nivelRaridadeExclusivos(21)).toBeNull();
    expect(nivelRaridadeExclusivos(0)).toBeNull();
  });

  it("rotula badges em pt-BR", () => {
    expect(rotuloNivelRaridadeExclusivos("unico")).toBe("Único no Brasil");
    expect(rotuloNivelRaridadeExclusivos("ultrararo")).toBe("Ultrarraro");
    expect(rotuloNivelRaridadeExclusivos("raro")).toBe("Raro");
    expect(badgeRaridadeExclusivos(1)?.rotulo).toBe("Único no Brasil");
    expect(badgeRaridadeExclusivos(100)).toBeNull();
  });

  it("gera HTML de selo sem inventar totais e sem misturar categorias", () => {
    expect(classeBadgeRaridadeExclusivos("unico")).toBe(
      "exc-badge-raridade exc-badge-raridade--unico",
    );
    expect(htmlBadgeRaridadeExclusivos(1)).toContain(
      "exc-badge-raridade--unico",
    );
    expect(htmlBadgeRaridadeExclusivos(1)).toContain("Único no Brasil");
    expect(htmlBadgeRaridadeExclusivos(3)).toContain(
      "exc-badge-raridade--ultrararo",
    );
    expect(htmlBadgeRaridadeExclusivos(10)).toContain(
      "exc-badge-raridade--raro",
    );
    expect(htmlBadgeRaridadeExclusivos(21)).toBe("");
    expect(htmlBadgeRaridadeExclusivos(0)).toBe("");
    // Helpers de raridade não falam em carro/moto — a separação é do chamador.
    expect(htmlBadgeRaridadeExclusivos(1)).not.toMatch(/carro|moto/i);
  });

  it("legenda de raridade fica recolhida sob demanda", () => {
    const html = htmlLegendaRaridadeExclusivos();
    expect(html).toContain('class="exc-raridade-legenda"');
    expect(html).toContain("<details");
    expect(html).toContain("O que significam os selos de raridade");
    expect(html).toContain("exc-badge-raridade--unico");
    expect(html).toContain("exc-badge-raridade--ultrararo");
    expect(html).toContain("exc-badge-raridade--raro");
    expect(html).toContain("1 unidade no Brasil");
    expect(html).toContain("2 a 5 unidades");
    expect(html).toContain("6 a 20 unidades");
    expect(html).not.toMatch(/carro|moto/i);
  });
});

describe("CSS isolado de raridade (detalhe-moderno)", () => {
  it("importa exclusivos-detalhe-moderno.css e cobre badges/legenda/a11y", () => {
    expect(fonte).toContain('import "./exclusivos-detalhe-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
    expect(css).toContain(".exc-badge-raridade");
    expect(css).toContain(".exc-badge-raridade--unico");
    expect(css).toContain(".exc-raridade-legenda");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
  });
});

describe("passaFaixaRaridadeExclusivos", () => {
  it("filtra chips rápidos (1 · 2–5 · 6–10) de forma exclusiva", () => {
    expect(passaFaixaRaridadeExclusivos(1, "todos")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(1, "unico")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(2, "unico")).toBe(false);

    expect(passaFaixaRaridadeExclusivos(1, "de2a5")).toBe(false);
    expect(passaFaixaRaridadeExclusivos(2, "de2a5")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(5, "de2a5")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(6, "de2a5")).toBe(false);

    expect(passaFaixaRaridadeExclusivos(5, "de6a10")).toBe(false);
    expect(passaFaixaRaridadeExclusivos(6, "de6a10")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(10, "de6a10")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(11, "de6a10")).toBe(false);
  });

  it("mantém faixas legadas cumulativas", () => {
    expect(passaFaixaRaridadeExclusivos(5, "ate5")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(6, "ate5")).toBe(false);
    expect(passaFaixaRaridadeExclusivos(20, "ate20")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(21, "ate20")).toBe(false);
    expect(passaFaixaRaridadeExclusivos(21, "acima20")).toBe(true);
    expect(passaFaixaRaridadeExclusivos(20, "acima20")).toBe(false);
  });

  it("valida valores de URL e chips", () => {
    expect(ehFaixaRaridadeExclusivos("unico")).toBe(true);
    expect(ehFaixaRaridadeExclusivos("de2a5")).toBe(true);
    expect(ehFaixaRaridadeExclusivos("de6a10")).toBe(true);
    expect(ehFaixaRaridadeExclusivos("ate5")).toBe(true);
    expect(ehFaixaRaridadeExclusivos("xyz")).toBe(false);
    expect(ehChipRaridadeExclusivos("de2a5")).toBe(true);
    expect(ehChipRaridadeExclusivos("ate20")).toBe(false);
    expect(CHIPS_RARIDADE_EXCLUSIVOS.map((c) => c.valor)).toEqual([
      "todos",
      "unico",
      "de2a5",
      "de6a10",
    ]);
  });
});

describe("formatarPctConcentracao (percentuais minúsculos)", () => {
  it("zero real permanece 0,0%", () => {
    expect(formatarPctConcentracao(0)).toBe("0,0%");
    expect(formatarPctConcentracao(-0)).toBe("0,0%");
  });

  it("frações positivas < 0,1% viram < 0,1%", () => {
    expect(formatarPctConcentracao(0.000001)).toBe("< 0,1%");
    expect(formatarPctConcentracao(0.0004)).toBe("< 0,1%");
    expect(formatarPctConcentracao(0.000999)).toBe("< 0,1%");
  });

  it("limiar 0,1% e valores normais usam 1 casa pt-BR", () => {
    expect(formatarPctConcentracao(0.001)).toBe("0,1%");
    expect(formatarPctConcentracao(0.01)).toBe("1,0%");
    expect(formatarPctConcentracao(0.425)).toBe("42,5%");
    expect(formatarPctConcentracao(0.7)).toBe("70,0%");
  });

  it("não duplica o símbolo % e rejeita entradas inválidas", () => {
    expect(formatarPctConcentracao(0.0004)).toBe("< 0,1%");
    expect(formatarPctConcentracao(0.0004)).not.toContain("%%");
    expect(formatarPctConcentracao(0.425)).not.toContain("%%");
    expect(formatarPctConcentracao(-1)).toBe("");
    expect(formatarPctConcentracao(Number.NaN)).toBe("");
  });
});

describe("badgesPegadaGeografica", () => {
  it("monta textos a partir de contagens reais", () => {
    expect(
      badgesPegadaGeografica({
        qtdCidades: 3,
        qtdUfs: 2,
        liderNome: "São Paulo",
        liderUf: "SP",
      }),
    ).toEqual(["Em 3 cidades · 2 UFs", "Líder: São Paulo (SP)"]);
    expect(
      badgesPegadaGeografica({
        qtdCidades: 1,
        qtdUfs: 1,
        liderNome: "X",
        liderUf: "SC",
      }),
    ).toEqual(["Em 1 cidade · 1 UF", "Líder: X (SC)"]);
    expect(badgesPegadaGeografica({ qtdCidades: 0, qtdUfs: 0 })).toEqual([]);
  });

  it("acrescenta % de concentração quando informado", () => {
    expect(
      badgesPegadaGeografica({
        qtdCidades: 2,
        qtdUfs: 1,
        liderNome: "São Paulo",
        liderUf: "SP",
        liderPct: 0.7,
      })[1],
    ).toMatch(/Líder: São Paulo \(SP\) — 70/);
  });
});
