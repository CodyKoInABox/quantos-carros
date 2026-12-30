import { describe, expect, it } from "vitest";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import {
  calcularPosicoesMunicipio,
  candidatosMotorizacao,
  compararCandidatosRankingMunicipio,
  HASH_RANKING_MUNICIPIOS,
  htmlBlocoPosicoesMunicipio,
  larguraBarraPosicao,
  ordenarCandidatosRanking,
  percentilTop,
  posicaoNaListaOrdenada,
  type CandidatoRankingMunicipio,
} from "./municipio-rankings";

function dadosFake(
  municipios: Municipios,
  frotaPorCodigo: Record<string, number[]>,
  colunas: string[] = ["TOTAL", "AUTOMOVEL"],
  ufs: Record<string, string> = {
    SP: "São Paulo",
    RJ: "Rio de Janeiro",
  },
): Dados {
  const frota: Frota = {
    mes: "2026-01",
    colunas,
    municipios: frotaPorCodigo,
  };
  const meta = {
    mes_referencia: "2026-01",
    ufs,
    populacao: { ano: 2024, fonte: "", url: "" },
    senatran: {
      fonte: "",
      pagina: "",
      arquivo: "",
      url: "",
      modificado_em: null,
      total_nacional: null,
      municipio_nao_informado: { por_uf: {}, total: 0 },
    },
    malha: { fonte: "", url: "" },
    nomes: { fonte: "", url: "" },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
    ],
  } as Meta;
  return {
    meta,
    municipios,
    frota,
    topo: {
      type: "Topology",
      objects: { municipios: { type: "GeometryCollection", geometries: [] } },
      arcs: [],
    },
  };
}

/** 4 municípios: 3 em SP (dois empatados em frota) + 1 em RJ; um sem população. */
function dadosRankings(): Dados {
  return dadosFake(
    {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
      "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
      "3518800": { nome: "Guarulhos", uf: "SP", populacao: 400 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 800 },
      "3500105": { nome: "Adamantina", uf: "SP", populacao: 0 },
    },
    {
      // TOTAL, AUTOMOVEL — Campinas e Guarulhos empatam em 200
      "3550308": [800, 600],
      "3509502": [200, 100],
      "3518800": [200, 90],
      "3304557": [400, 250],
      "3500105": [50, 20],
    },
  );
}

describe("percentilTop", () => {
  it('formata "Top X%" com ceil e limites 1…100', () => {
    expect(percentilTop(1, 5570)).toEqual({ texto: "Top 1%", numero: 1 });
    expect(percentilTop(1, 100)).toEqual({ texto: "Top 1%", numero: 1 });
    expect(percentilTop(50, 100)).toEqual({ texto: "Top 50%", numero: 50 });
    expect(percentilTop(100, 100)).toEqual({ texto: "Top 100%", numero: 100 });
    expect(percentilTop(557, 5570)).toEqual({ texto: "Top 10%", numero: 10 });
  });

  it("trata entradas inválidas", () => {
    expect(percentilTop(0, 10).texto).toBe("Top —");
    expect(percentilTop(1, 0).texto).toBe("Top —");
  });
});

describe("larguraBarraPosicao", () => {
  it("preenche 100% no 1º e ~mínimo no último", () => {
    expect(larguraBarraPosicao(1, 10)).toBe(100);
    expect(larguraBarraPosicao(10, 10)).toBe(10);
    expect(larguraBarraPosicao(5, 10)).toBe(60);
  });

  it("zera com dados inválidos", () => {
    expect(larguraBarraPosicao(0, 10)).toBe(0);
    expect(larguraBarraPosicao(1, 0)).toBe(0);
  });
});

describe("ordenarCandidatosRanking — empates determinísticos", () => {
  it("desempata por nome A–Z e depois código IBGE", () => {
    const empatados: CandidatoRankingMunicipio[] = [
      { codigo: "3518800", nome: "Guarulhos", uf: "SP", valor: 200 },
      { codigo: "3509502", nome: "Campinas", uf: "SP", valor: 200 },
      { codigo: "3550308", nome: "São Paulo", uf: "SP", valor: 800 },
    ];
    const ord = ordenarCandidatosRanking(empatados);
    expect(ord.map((c) => c.codigo)).toEqual([
      "3550308", // 800
      "3509502", // 200 Campinas antes de Guarulhos
      "3518800",
    ]);
  });

  it("com mesmo nome e valor, desempata por código", () => {
    const a: CandidatoRankingMunicipio = {
      codigo: "3500002",
      nome: "Mesmo",
      uf: "SP",
      valor: 10,
    };
    const b: CandidatoRankingMunicipio = {
      codigo: "3500001",
      nome: "Mesmo",
      uf: "SP",
      valor: 10,
    };
    expect(compararCandidatosRankingMunicipio(a, b)).toBeGreaterThan(0);
    expect(ordenarCandidatosRanking([a, b]).map((c) => c.codigo)).toEqual([
      "3500001",
      "3500002",
    ]);
  });
});

describe("posicaoNaListaOrdenada", () => {
  it("devolve posição 1-based com percentil e barra", () => {
    const lista = ordenarCandidatosRanking([
      { codigo: "a", nome: "A", uf: "SP", valor: 3 },
      { codigo: "b", nome: "B", uf: "SP", valor: 2 },
      { codigo: "c", nome: "C", uf: "SP", valor: 1 },
    ]);
    const p = posicaoNaListaOrdenada(lista, "b");
    expect(p).toEqual({
      posicao: 2,
      de: 3,
      topPct: "Top 67%",
      topPctNumero: 67,
      barraPct: (2 / 3) * 100,
    });
    expect(posicaoNaListaOrdenada(lista, "z")).toBeNull();
  });
});

describe("candidatosMotorizacao", () => {
  it("ignora municípios sem população válida", () => {
    const dados = dadosRankings();
    const cands = candidatosMotorizacao(dados);
    expect(cands.some((c) => c.codigo === "3500105")).toBe(false);
    expect(cands.length).toBe(4);
    const sp = cands.find((c) => c.codigo === "3550308")!;
    expect(sp.valor).toBeCloseTo(800, 10);
  });
});

describe("calcularPosicoesMunicipio", () => {
  const dados = dadosRankings();

  it("frota total: Brasil e UF com empate Campinas antes de Guarulhos", () => {
    const campinas = calcularPosicoesMunicipio(dados, "3509502")!;
    // Brasil: SP 800, RJ 400, Campinas 200, Guarulhos 200, Adamantina 50
    expect(campinas.frotaTotal.brasil).toMatchObject({
      posicao: 3,
      de: 5,
      topPct: "Top 60%",
    });
    // UF SP: SP, Campinas, Guarulhos, Adamantina
    expect(campinas.frotaTotal.uf).toMatchObject({
      posicao: 2,
      de: 4,
      topPct: "Top 50%",
    });

    const guarulhos = calcularPosicoesMunicipio(dados, "3518800")!;
    expect(guarulhos.frotaTotal.brasil?.posicao).toBe(4);
    expect(guarulhos.frotaTotal.uf?.posicao).toBe(3);
  });

  it("motorização: só com pop. válida; Adamantina fica de fora do universo", () => {
    const sp = calcularPosicoesMunicipio(dados, "3550308")!;
    // taxas: SP 800, RJ 400/800=500, Campinas 200/500=400, Guarulhos 200/400=500
    // ordem: SP 800, Guarulhos 500, RJ 500 (Guarulhos antes de Rio por nome), Campinas 400
    expect(sp.motorizacao.brasil).toMatchObject({
      posicao: 1,
      de: 4,
      topPct: "Top 25%",
    });
    expect(sp.motorizacao.uf).toMatchObject({
      posicao: 1,
      de: 3,
      topPct: "Top 34%",
    });

    const adam = calcularPosicoesMunicipio(dados, "3500105")!;
    expect(adam.frotaTotal.brasil?.posicao).toBe(5);
    expect(adam.motorizacao.brasil).toBeNull();
    expect(adam.motorizacao.uf).toBeNull();
  });

  it("retorna null para código inexistente", () => {
    expect(calcularPosicoesMunicipio(dados, "9999999")).toBeNull();
  });
});

describe("htmlBlocoPosicoesMunicipio", () => {
  it("renderiza 2 cards, percentil, link do ranking e posições #N", () => {
    const html = htmlBlocoPosicoesMunicipio(dadosRankings(), "3550308");
    expect(html).toContain('id="mun-rk-titulo"');
    expect(html).toContain("Posição nos rankings");
    expect(html).toContain("mun-blocos-moderno");
    expect(html).toContain("Frota total");
    expect(html).toContain("Veículos por 1.000 hab.");
    expect(html).toContain("mun-rk-card");
    expect(html).toContain("mun-rk-barra-preenchida");
    expect(html).toContain("Top ");
    expect(html).toContain("#1 de ");
    expect(html).toContain(`href="${HASH_RANKING_MUNICIPIOS}"`);
    expect(html).toContain("Ver ranking completo →");
    expect(html).toContain('class="mun-rk-link"');
    expect(html).toContain('class="mun-rk-acoes"');
    expect(html).toContain("Como a posição é calculada");
    expect(html).toContain("mun-rk-metodologia");
  });

  it("omite o bloco sem município", () => {
    expect(htmlBlocoPosicoesMunicipio(dadosRankings(), "0000000")).toBe("");
  });

  it("mostra – na motorização quando a cidade não tem população", () => {
    const html = htmlBlocoPosicoesMunicipio(dadosRankings(), "3500105");
    expect(html).toContain("Frota total");
    expect(html).toContain("mun-rk-linha-vazia");
    expect(html).toContain("Veículos por 1.000 hab.");
  });
});
