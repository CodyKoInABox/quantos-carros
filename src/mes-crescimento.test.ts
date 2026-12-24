/**
 * Formatação e rótulos do mês base de crescimento (mapa / rankings).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ANO_BASE_CRESCIMENTO,
  CRESCIMENTO_VAZIO,
  MES_COMPARAR_CRESCIMENTO,
  MES_CRESCIMENTO_PRESET,
  SLUG_ELETRICO_PRESET,
  direcaoCrescimento,
  formatarCrescimentoPct,
  htmlBadgeCrescimento,
  numeroCrescimentoFinito,
  rotuloCrescimentoDesde,
  rotuloPeriodoCrescimento,
  rotuloSrDirecaoCrescimento,
  simboloDirecaoCrescimento,
} from "./mes-crescimento";

const NAO_FINITOS: Array<number | null | undefined> = [
  NaN,
  Infinity,
  -Infinity,
  null,
  undefined,
];

describe("constantes de crescimento", () => {
  it("mantém o mês base e aliases", () => {
    expect(MES_COMPARAR_CRESCIMENTO).toBe("2013-12");
    expect(MES_CRESCIMENTO_PRESET).toBe(MES_COMPARAR_CRESCIMENTO);
    expect(SLUG_ELETRICO_PRESET).toBe("eletrico");
    expect(ANO_BASE_CRESCIMENTO).toBe(2013);
  });
});

describe("numeroCrescimentoFinito", () => {
  it("preserva finitos e normaliza -0", () => {
    expect(numeroCrescimentoFinito(0)).toBe(0);
    expect(numeroCrescimentoFinito(-0)).toBe(0);
    expect(Object.is(numeroCrescimentoFinito(-0), -0)).toBe(false);
    expect(numeroCrescimentoFinito(42.5)).toBe(42.5);
    expect(numeroCrescimentoFinito(-1.2)).toBe(-1.2);
  });

  it("rejeita nulos e não-finitos", () => {
    for (const v of NAO_FINITOS) {
      expect(numeroCrescimentoFinito(v)).toBeNull();
    }
  });
});

describe("formatarCrescimentoPct", () => {
  it("sinal tipográfico e uma casa decimal", () => {
    expect(formatarCrescimentoPct(12.34)).toBe("+12,3%");
    expect(formatarCrescimentoPct(-4)).toBe("−4,0%");
    expect(formatarCrescimentoPct(0)).toBe("0,0%");
    expect(formatarCrescimentoPct(-0)).toBe("0,0%");
  });

  it("nunca exibe NaN, Infinity nem -0", () => {
    for (const v of NAO_FINITOS) {
      const s = formatarCrescimentoPct(v);
      expect(s).toBe(CRESCIMENTO_VAZIO);
      expect(s).not.toMatch(/NaN|Infinity|-0|∞/i);
    }
  });
});

describe("direcaoCrescimento / simbolo", () => {
  it("classifica direção e símbolo além da cor", () => {
    expect(direcaoCrescimento(1)).toBe("sobe");
    expect(direcaoCrescimento(-0.1)).toBe("desce");
    expect(direcaoCrescimento(0)).toBe("estavel");
    expect(direcaoCrescimento(NaN)).toBe("indefinido");
    expect(simboloDirecaoCrescimento("sobe")).toBe("▲");
    expect(simboloDirecaoCrescimento("desce")).toBe("▼");
    expect(simboloDirecaoCrescimento("estavel")).toBe("=");
    expect(simboloDirecaoCrescimento("indefinido")).toBe("");
    expect(rotuloSrDirecaoCrescimento("sobe")).toBe(" (alta)");
    expect(rotuloSrDirecaoCrescimento("desce")).toBe(" (baixa)");
  });
});

describe("htmlBadgeCrescimento", () => {
  it("monta badge com símbolo e texto além da cor", () => {
    expect(htmlBadgeCrescimento(1.5)).toContain("meu-var-badge sobe");
    expect(htmlBadgeCrescimento(1.5)).toContain("▲");
    expect(htmlBadgeCrescimento(-2)).toContain("desce");
    expect(htmlBadgeCrescimento(null)).toContain('data-direcao="indefinido"');
  });

  it("importa CSS de evolução sem imports de valor", () => {
    const fonte = readFileSync(
      new URL("./mes-crescimento.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./municipio-evolucao-ux-moderno.css"');
    const re = /^import\s+(type\s+)?[\s\S]*?from\s+"(\.[^"]+)";/gm;
    expect([...fonte.matchAll(re)].filter((m) => !m[1])).toEqual([]);
  });
});

describe("rótulos pt-BR", () => {
  it("rotuloCrescimentoDesde usa mês curto", () => {
    expect(rotuloCrescimentoDesde()).toBe("Crescimento desde dez/2013");
    expect(rotuloCrescimentoDesde("2024-03")).toBe(
      "Crescimento desde mar/2024",
    );
    expect(rotuloCrescimentoDesde("lixo")).toBe("Crescimento");
    expect(rotuloCrescimentoDesde("2024-99")).toBe("Crescimento");
  });

  it("rotuloPeriodoCrescimento monta intervalo", () => {
    expect(rotuloPeriodoCrescimento()).toBe("dez/2013");
    expect(rotuloPeriodoCrescimento("2013-12", "2026-10")).toBe(
      "dez/2013 → out/2026",
    );
    expect(rotuloPeriodoCrescimento("x", "2026-10")).toBe(CRESCIMENTO_VAZIO);
    expect(rotuloPeriodoCrescimento("2013-12", "x")).toBe("dez/2013");
  });
});
