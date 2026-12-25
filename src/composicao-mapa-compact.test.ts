import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  calcularComposicaoMapaCompacta,
  renderizarComposicaoMapaCompacta,
  valoresPorTipoDeLinha,
} from "./composicao-mapa-compact";
import {
  calcularComposicaoMapaCompacta as viaMunicipio,
  renderizarComposicaoMapaCompacta as viaMunicipioHtml,
} from "./municipio-composicao";

describe("composicao-mapa-compact", () => {
  it("agrupa em 3 faixas e reexporta via municipio-composicao", () => {
    const valores = {
      AUTOMOVEL: 500,
      MOTOCICLETA: 200,
      CAMINHAO: 100,
      OUTROS: 50,
    };
    const fatias = calcularComposicaoMapaCompacta(valores, 850);
    expect(fatias).toHaveLength(3);
    expect(fatias.find((f) => f.id === "automoveis")!.quantidade).toBe(500);
    expect(fatias.find((f) => f.id === "motos")!.quantidade).toBe(200);
    expect(fatias.find((f) => f.id === "pesados")!.quantidade).toBe(150);
    expect(viaMunicipio(valores, 850)).toEqual(fatias);
  });

  it("renderiza HTML compacto idêntico ao reexport", () => {
    const html = renderizarComposicaoMapaCompacta({ AUTOMOVEL: 100 }, 100);
    expect(html).toContain("composicao-frota--mapa");
    expect(html).toContain("cp-moderno");
    expect(html).toContain("info-composicao");
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Automóveis");
    expect(html).toContain("info-composicao-pct");
    expect(viaMunicipioHtml({ AUTOMOVEL: 100 }, 100)).toBe(html);
  });

  it("participação positiva < 0,1% vira < 0,1% (valores normais ok)", () => {
    const html = renderizarComposicaoMapaCompacta(
      { AUTOMOVEL: 999_960, MOTOCICLETA: 40 },
      1_000_000,
    );
    expect(html).toContain("&lt; 0,1%");
    expect(html).toContain("Automóveis");
    expect(html).toContain("Motos");
    // 999960/1000000 = 99,996% → 100,0% com 1 casa
    expect(html).toContain("100,0%");
    expect(html).not.toMatch(/>0,0%</);
    expect(html).not.toContain("%%");

    const soAutos = renderizarComposicaoMapaCompacta({ AUTOMOVEL: 100 }, 100);
    expect(soAutos).toContain("100,0%");
    expect(soAutos).not.toContain("&lt; 0,1%");

    const normal = renderizarComposicaoMapaCompacta(
      { AUTOMOVEL: 600, MOTOCICLETA: 250, CAMINHAO: 150 },
      1000,
    );
    expect(normal).toContain("60,0%");
    expect(normal).toContain("25,0%");
    expect(normal).toContain("15,0%");
  });

  it("importa o CSS moderno isolado", () => {
    const fonte = readFileSync(
      new URL("./composicao-mapa-compact.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./composicao-parecidas-moderno.css"');
    expect(fonte).toContain('import "./mapa-leitura-ux-moderno.css"');
  });

  it("valoresPorTipoDeLinha monta o mapa de colunas", () => {
    expect(valoresPorTipoDeLinha(["TOTAL", "AUTOMOVEL"], [10, 7])).toEqual({
      AUTOMOVEL: 7,
    });
  });
});
