import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { MetaDim } from "./dim";
import {
  AMOSTRAS_COR,
  CORES_CLARAS,
  CORES_SEM_AMOSTRA,
  estiloAmostraCor,
  formatarPctIdade,
  formatarPctParticipacao,
  hashPesquisaDimensao,
  htmlAmostraCor,
  htmlBarraDim,
  htmlResumoIdadePilulas,
  localPesquisaTerritorio,
  resumirIdadeFrota,
  SLUG_COR_FANTASIA,
} from "./dim-visual";
import { lerEstadoPesquisa } from "./pesquisa";

const meta = JSON.parse(
  readFileSync(
    new URL("../public/data/dim/meta.json", import.meta.url),
    "utf8",
  ),
) as MetaDim;

const ctxPesquisa = {
  tipos: [{ coluna: "AUTOMOVEL", rotulo: "Automóvel" }],
  ufs: { SP: "São Paulo", RJ: "Rio de Janeiro" },
};

describe("amostras de cor (c_cor / meta.json)", () => {
  const slugsCor = (meta.dimensoes.cor?.categorias ?? []).map((c) => c.slug);

  it("cobre todos os slugs reais de cor do meta.json", () => {
    expect(slugsCor.length).toBeGreaterThan(10);
    for (const slug of slugsCor) {
      const estilo = estiloAmostraCor(slug);
      if (slug === SLUG_COR_FANTASIA) {
        expect(estilo).toEqual({ tipo: "fantasia" });
        expect(htmlAmostraCor(slug)).toContain("amostra-fantasia");
        expect(htmlAmostraCor(slug)).toContain('aria-hidden="true"');
      } else if (CORES_SEM_AMOSTRA.has(slug)) {
        expect(estilo).toEqual({ tipo: "vazia" });
        expect(htmlAmostraCor(slug)).toContain("amostra-vazia");
      } else {
        expect(estilo.tipo).toBe("solida");
        expect(AMOSTRAS_COR[slug]).toMatch(/^#[0-9a-f]{6}$/i);
        const html = htmlAmostraCor(slug);
        expect(html).toContain(`background:${AMOSTRAS_COR[slug]}`);
        expect(html).toContain('aria-hidden="true"');
        if (CORES_CLARAS.has(slug)) expect(html).toContain("amostra-clara");
        else expect(html).not.toContain("amostra-clara");
      }
    }
  });

  it("mapeia as cores pedidas no escopo (prata, branca, preta, fantasia…)", () => {
    for (const slug of [
      "prata",
      "branca",
      "preta",
      "cinza",
      "vermelha",
      "azul",
      "verde",
      "amarela",
      "bege",
      "marrom",
      "dourada",
      "laranja",
      "roxa",
      "rosa",
      "grena",
      "fantasia",
    ]) {
      expect(slugsCor).toContain(slug);
      expect(estiloAmostraCor(slug).tipo).not.toBe("vazia");
    }
  });
});

describe("resumo de idade da frota (f_ano_fab_mod)", () => {
  const anoRef = Number(meta.mes.slice(0, 4));

  it("usa o ano do mês de referência oficial do meta.json", () => {
    expect(meta.mes).toMatch(/^\d{4}-\d{2}$/);
    expect(anoRef).toBeGreaterThanOrEqual(2020);
  });

  it("calcula recente / intermediária / antiga só com anos reais", () => {
    // anoRef=2026 → 2026–2021 ≤5; 2020–2012 = 6–14; ≤2011 = 15+.
    const anos = new Map<number, number>([
      [2026, 10], // idade 0
      [2021, 20], // idade 5 → recente
      [2020, 30], // idade 6 → intermediária
      [2012, 40], // idade 14 → intermediária
      [2011, 50], // idade 15 → antiga
      [2000, 60], // idade 26 → antiga
      [0, 999], // sem informação — ignorado
      [-1, 5], // inválido — ignorado
    ]);
    const r = resumirIdadeFrota(anos, 2026);
    expect(r.total).toBe(10 + 20 + 30 + 40 + 50 + 60);
    expect(r.recente.qtd).toBe(30);
    expect(r.intermediaria.qtd).toBe(70);
    expect(r.antiga.qtd).toBe(110);
    expect(r.recente.pct).toBeCloseTo((30 / 210) * 100, 10);
    expect(r.intermediaria.pct).toBeCloseTo((70 / 210) * 100, 10);
    expect(r.antiga.pct).toBeCloseTo((110 / 210) * 100, 10);
    expect(
      (r.recente.pct ?? 0) + (r.intermediaria.pct ?? 0) + (r.antiga.pct ?? 0),
    ).toBeCloseTo(100, 10);
  });

  it("respeita o anoRef do meta sobre dados reais de décadas", () => {
    const anos = new Map<number, number>([
      [anoRef, 100],
      [anoRef - 5, 200],
      [anoRef - 6, 50],
      [anoRef - 14, 50],
      [anoRef - 15, 300],
      [0, 1000],
    ]);
    const r = resumirIdadeFrota(anos, anoRef);
    expect(r.total).toBe(700);
    expect(r.recente.qtd).toBe(300);
    expect(r.intermediaria.qtd).toBe(100);
    expect(r.antiga.qtd).toBe(300);
    expect(formatarPctIdade(r.recente.pct)).toBe("42,9%");
    expect(htmlResumoIdadePilulas(r)).toContain("Recente (até 5 anos)");
    expect(htmlResumoIdadePilulas(r)).toContain("Intermediária (6–14 anos)");
    expect(htmlResumoIdadePilulas(r)).toContain("Mais antiga (15+ anos)");
    expect(htmlResumoIdadePilulas(r)).toContain("42,9%");
  });

  it("devolve nulls com mapa vazio ou só anos inválidos", () => {
    expect(resumirIdadeFrota(undefined, anoRef).total).toBe(0);
    expect(
      resumirIdadeFrota(new Map([[0, 10]]), anoRef).recente.pct,
    ).toBeNull();
  });
});

describe("formatarPctParticipacao / formatarPctIdade (percentuais minúsculos)", () => {
  it("1 casa: zero real, limiar < 0,1% e valores normais", () => {
    expect(formatarPctParticipacao(0, 1)).toBe("0,0%");
    expect(formatarPctParticipacao(-0, 1)).toBe("0,0%");
    expect(formatarPctIdade(0)).toBe("0,0%");

    expect(formatarPctParticipacao(0.004, 1)).toBe("< 0,1%");
    expect(formatarPctParticipacao(0.05, 1)).toBe("< 0,1%");
    expect(formatarPctIdade(0.05)).toBe("< 0,1%");

    expect(formatarPctParticipacao(0.1, 1)).toBe("0,1%");
    expect(formatarPctParticipacao(12.34, 1)).toBe("12,3%");
    expect(formatarPctIdade(12.34)).toBe("12,3%");
  });

  it("2 casas: zero real, limiar < 0,01% e valores normais", () => {
    expect(formatarPctParticipacao(0, 2)).toBe("0,00%");
    expect(formatarPctParticipacao(-0, 2)).toBe("0,00%");

    expect(formatarPctParticipacao(0.004, 2)).toBe("< 0,01%");
    expect(formatarPctParticipacao(0.05, 2)).toBe("0,05%");
    expect(formatarPctParticipacao(0.1, 2)).toBe("0,10%");
    expect(formatarPctParticipacao(12.34, 2)).toBe("12,34%");
  });

  it("não duplica o símbolo % e null continua como travessão", () => {
    expect(formatarPctParticipacao(0.004, 1)).toBe("< 0,1%");
    expect(formatarPctParticipacao(0.004, 1)).not.toContain("%%");
    expect(formatarPctParticipacao(0.004, 2)).toBe("< 0,01%");
    expect(formatarPctParticipacao(0.004, 2)).not.toContain("%%");
    expect(formatarPctParticipacao(null, 1)).toBe("–");
    expect(formatarPctIdade(null)).toBe("–");
  });

  it("barra CSS usa o número real, não o texto formatado", () => {
    const pct = 0.05;
    expect(formatarPctIdade(pct)).toBe("< 0,1%");
    expect(htmlBarraDim(pct)).toContain('style="width:0.1%"');
    expect(htmlBarraDim(pct)).not.toContain("< 0,1");
    expect(htmlBarraDim(12.34)).toContain('style="width:12.3%"');
  });
});

describe("links #/pesquisa por local e dimensão", () => {
  it("Brasil: dimensão sem ?local=", () => {
    const href = hashPesquisaDimensao(
      localPesquisaTerritorio({ tipo: "brasil" }),
      "cor",
      "vermelha",
    );
    expect(href).toBe("#/pesquisa?cor=vermelha");
    const e = lerEstadoPesquisa(href, ctxPesquisa);
    expect(e.local).toEqual({ tipo: "brasil" });
    expect(e.cor).toBe("vermelha");
  });

  it("Município: local=municipio:ibge + categoria", () => {
    const href = hashPesquisaDimensao(
      localPesquisaTerritorio({ tipo: "municipio", codigo: "3550308" }),
      "combustivel",
      "eletrico",
    );
    expect(href).toBe(
      "#/pesquisa?local=municipio%3A3550308&combustivel=eletrico",
    );
    const e = lerEstadoPesquisa(href, ctxPesquisa);
    expect(e.local).toEqual({ tipo: "municipio", codigo: "3550308" });
    expect(e.combustivel).toBe("eletrico");
  });

  it("Estado: local=uf:xx + categoria", () => {
    const href = hashPesquisaDimensao(
      localPesquisaTerritorio({ tipo: "estado", uf: "SP" }),
      "potencia",
      "151-200",
    );
    expect(href).toBe("#/pesquisa?local=uf%3Asp&potencia=151-200");
    const e = lerEstadoPesquisa(href, ctxPesquisa);
    expect(e.local).toEqual({ tipo: "uf", uf: "SP" });
    expect(e.potencia).toBe("151-200");
  });

  it("Região: local=regiao:slug + categoria", () => {
    const href = hashPesquisaDimensao(
      localPesquisaTerritorio({ tipo: "regiao", slug: "sudeste" }),
      "especie",
      "carga",
    );
    expect(href).toBe("#/pesquisa?local=regiao%3Asudeste&especie=carga");
    const e = lerEstadoPesquisa(href, ctxPesquisa);
    expect(e.local).toEqual({ tipo: "regiao", slug: "sudeste" });
    expect(e.especie).toBe("carga");
  });

  it("gera links para eixos e restrição", () => {
    expect(
      hashPesquisaDimensao(
        localPesquisaTerritorio({ tipo: "uf", uf: "rj" }),
        "eixos",
        "3",
      ),
    ).toBe("#/pesquisa?local=uf%3Arj&eixos=3");
    expect(
      hashPesquisaDimensao(
        localPesquisaTerritorio({ tipo: "brasil" }),
        "restricao",
        "alienacao-fiduciaria",
      ),
    ).toBe("#/pesquisa?restricao=alienacao-fiduciaria");
  });
});
