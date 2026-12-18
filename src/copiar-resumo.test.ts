import { afterEach, describe, expect, it, vi } from "vitest";
import {
  botaoCopiarResumo,
  conectarCopiarResumo,
  resumoTextoBrasil,
  resumoTextoTerritorio,
  TEXTO_RESUMO_COPIADO,
} from "./copiar-resumo";
import { TEXTO_FALHOU } from "./copiar-link";

describe("botaoCopiarResumo", () => {
  it("gera botão com aviso aria-live", () => {
    const h = botaoCopiarResumo();
    expect(h).toContain("data-copiar-resumo");
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain("Copiar resumo");
    expect(h).toContain("copiar-link");
    expect(h).toContain("data-copiar-status");
    expect(TEXTO_RESUMO_COPIADO).toBe("Resumo copiado!");
  });
});

describe("resumoTextoBrasil", () => {
  it("monta resumo completo com população, taxas e URL", () => {
    const texto = resumoTextoBrasil({
      mes: "2026-10",
      total: 1234567,
      populacao: 203080756,
      municipios: 5570,
      porMil: 567.8,
      autosPorMil: 312.1,
      motosPorMil: 98.4,
      url: "https://exemplo.test/#/brasil",
    });
    expect(texto).toContain("Brasil — Frota de veículos (outubro de 2026)");
    expect(texto).toContain("1.234.567 veículos");
    // formatarPorMil: ≥ 100 → inteiro; < 100 → uma casa.
    expect(texto).toContain("568 por 1.000 hab.");
    expect(texto).toContain("312 carros");
    expect(texto).toContain("98,4 motos");
    expect(texto).toContain("População IBGE: 203.080.756");
    expect(texto).toContain("5.570 municípios");
    expect(texto.endsWith("https://exemplo.test/#/brasil")).toBe(true);
    const linhas = texto.split("\n");
    expect(linhas.length).toBeGreaterThanOrEqual(4);
    expect(linhas.length).toBeLessThanOrEqual(6);
  });

  it("omite taxas e população quando não há dados", () => {
    const texto = resumoTextoBrasil({
      mes: "2026-01",
      total: 1000,
      populacao: 0,
      municipios: 10,
      porMil: null,
      url: "https://exemplo.test/#/brasil",
    });
    expect(texto).toContain("Brasil — Frota de veículos (janeiro de 2026)");
    expect(texto).toContain("1.000 veículos");
    expect(texto).not.toContain("por 1.000");
    expect(texto).not.toContain("População IBGE");
    expect(texto).toContain("10 municípios");
    expect(texto).toContain("https://exemplo.test/#/brasil");
  });

  it("inclui só carros quando motos não vêm", () => {
    const texto = resumoTextoBrasil({
      mes: "2026-10",
      total: 500,
      populacao: 1000,
      municipios: 2,
      porMil: 50.5,
      autosPorMil: 30.2,
      url: "https://x/#/brasil",
    });
    expect(texto).toContain("50,5 por 1.000 hab.");
    expect(texto).toContain("30,2 carros");
    expect(texto).not.toContain("motos");
  });
});

describe("resumoTextoTerritorio", () => {
  it("monta resumo de estado com UF, % do Brasil e ranking", () => {
    const texto = resumoTextoTerritorio({
      tipo: "estado",
      nome: "São Paulo",
      uf: "SP",
      mes: "2026-10",
      total: 31234567,
      pctBrasil: 27.1,
      porMil: 812.3,
      posicaoRanking: { posicao: 1, de: 27 },
      populacao: 46000000,
      municipios: 645,
      url: "https://exemplo.test/#/estado/SP",
    });
    expect(texto).toContain(
      "São Paulo (SP) — Frota de veículos (outubro de 2026)",
    );
    expect(texto).toContain("31.234.567 veículos");
    expect(texto).toContain("27,1% do Brasil");
    expect(texto).toContain("1º de 27 estados");
    expect(texto).toContain("812 veículos por 1.000 hab.");
    expect(texto).toContain("População: 46.000.000");
    expect(texto).toContain("645 municípios");
    expect(texto.endsWith("https://exemplo.test/#/estado/SP")).toBe(true);
  });

  it("monta resumo de região sem ranking nem população", () => {
    const texto = resumoTextoTerritorio({
      tipo: "regiao",
      nome: "Sudeste",
      mes: "2026-10",
      total: 50000000,
      pctBrasil: 43.5,
      porMil: null,
      posicaoRanking: null,
      populacao: 0,
      municipios: 1668,
      url: "https://exemplo.test/#/regiao/sudeste",
    });
    expect(texto).toContain(
      "Região Sudeste — Frota de veículos (outubro de 2026)",
    );
    expect(texto).toContain("50.000.000 veículos");
    expect(texto).toContain("43,5% do Brasil");
    expect(texto).not.toContain("º de");
    expect(texto).not.toContain("por 1.000");
    expect(texto).not.toContain("População:");
    expect(texto).toContain("1.668 municípios");
    expect(texto).toContain("https://exemplo.test/#/regiao/sudeste");
  });

  it("usa 'regiões' no ranking de região", () => {
    const texto = resumoTextoTerritorio({
      tipo: "regiao",
      nome: "Sul",
      mes: "2026-05",
      total: 100,
      pctBrasil: 10,
      porMil: 40.5,
      posicaoRanking: { posicao: 3, de: 5 },
      populacao: 250,
      municipios: 1,
      url: "https://x/#/regiao/sul",
    });
    expect(texto).toContain("3º de 5 regiões");
    expect(texto).toContain("40,5 veículos por 1.000 hab.");
  });
});

/** Container mínimo com botão + status (sem jsdom). */
function areaCopiarResumoFake(): {
  container: ParentNode;
  clicar: () => void;
  status: { textContent: string };
} {
  const status = { textContent: "" };
  const ouvintes: EventListener[] = [];
  const botao = {
    addEventListener(_tipo: string, fn: EventListener) {
      ouvintes.push(fn);
    },
    parentElement: {
      querySelector(sel: string) {
        return sel === "[data-copiar-status]" ? status : null;
      },
    },
  };
  const container = {
    querySelector(sel: string) {
      return sel === "[data-copiar-resumo]" ? botao : null;
    },
  } as unknown as ParentNode;
  return {
    container,
    status,
    clicar: () => {
      for (const fn of ouvintes) fn({} as Event);
    },
  };
}

describe("conectarCopiarResumo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("copia o texto montado e mostra o aviso", async () => {
    const writeText = vi.fn(async () => undefined);
    vi.stubGlobal("navigator", { clipboard: { writeText } });
    const { container, clicar, status } = areaCopiarResumoFake();

    conectarCopiarResumo(
      container,
      () => "resumo de teste\nhttps://x/#/brasil",
    );
    clicar();

    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(
        "resumo de teste\nhttps://x/#/brasil",
      );
      expect(status.textContent).toBe(TEXTO_RESUMO_COPIADO);
    });
  });

  it("mostra falha quando não há como copiar", async () => {
    vi.stubGlobal("navigator", { clipboard: undefined });
    const { container, clicar, status } = areaCopiarResumoFake();
    conectarCopiarResumo(container, () => "x");
    clicar();

    await vi.waitFor(() => {
      expect(status.textContent).toBe(TEXTO_FALHOU);
    });
  });

  it("não quebra se o botão não estiver no container", () => {
    const vazio = {
      querySelector: () => null,
    } as unknown as ParentNode;
    expect(() => conectarCopiarResumo(vazio, () => "x")).not.toThrow();
  });
});
