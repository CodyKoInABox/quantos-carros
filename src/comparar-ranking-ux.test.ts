import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ATALHOS_RANKING_POPULARES,
  atalhoRankingAtivo,
  calcularLinhaPlacar,
  calcularPlacarMM,
  calcularPlacarTerritorial,
  chipsEstadosPopulares,
  chipsMarcasPopulares,
  chipsModelosPopulares,
  chipsMunicipiosPopulares,
  chipsRegioesPopulares,
  hashPesquisaDaComparacaoEstados,
  hashPesquisaDaComparacaoMM,
  hashPesquisaDaComparacaoMunicipios,
  hashPesquisaDaComparacaoRegioes,
  hashPesquisaDoRankingEstados,
  hashPesquisaDoRankingMunicipios,
  hrefAtalhoRanking,
  hrefAtalhoRankingEstadosLeve,
  htmlAcoesRapidasRanking,
  htmlAcoesRapidasRankingResumo,
  htmlChipsComparar,
  htmlChipsRankingPopulares,
  htmlPlacarComparacao,
  PARES_COMPARAR_ESTADOS,
  PARES_COMPARAR_MARCAS,
  PARES_COMPARAR_MODELOS,
  PARES_COMPARAR_MUNICIPIOS,
  PARES_COMPARAR_REGIOES,
  qtdColunaFrota,
  textoDiffPlacar,
} from "./comparar-ranking-ux";
import { abasComparar } from "./pagina-comparar-mm";
import { abasRanking } from "./ranking-municipios";

const ler = (arquivo: string) =>
  readFileSync(new URL(arquivo, import.meta.url), "utf8");

describe("pares populares de comparação (códigos/slugs reais)", () => {
  it("municípios usam códigos IBGE verificados", () => {
    expect(PARES_COMPARAR_MUNICIPIOS).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          codigos: ["3550308", "3304557"],
          rotulo: "São Paulo × Rio de Janeiro",
        }),
        expect.objectContaining({
          codigos: ["5300108", "5208707"],
          rotulo: "Brasília × Goiânia",
        }),
        expect.objectContaining({
          codigos: ["4205407", "3205309"],
          rotulo: "Florianópolis × Vitória",
        }),
      ]),
    );
    const chips = chipsMunicipiosPopulares();
    expect(chips[0]!.href).toBe("#/comparar?cidades=3550308,3304557");
    expect(htmlChipsComparar("Comparações populares", chips)).toContain(
      "São Paulo × Rio de Janeiro",
    );
  });

  it("estados usam siglas reais", () => {
    expect(PARES_COMPARAR_ESTADOS.map((p) => p.rotulo)).toEqual([
      "SP × MG",
      "RJ × BA",
      "PR × RS",
      "SC × CE",
    ]);
    expect(chipsEstadosPopulares()[0]!.href).toBe(
      "#/comparar/estados?itens=SP,MG",
    );
  });

  it("regiões usam slugs oficiais", () => {
    expect(PARES_COMPARAR_REGIOES.map((p) => p.itens.join(","))).toEqual([
      "sudeste,sul",
      "nordeste,centro-oeste",
      "norte,centro-oeste",
    ]);
    expect(chipsRegioesPopulares()[0]!.href).toBe(
      "#/comparar/regioes?itens=sudeste,sul",
    );
  });

  it("marcas separam carros exclusivos e motos; nunca sugerem Sem modelo informado", () => {
    const rotulos = PARES_COMPARAR_MARCAS.map((p) => p.rotulo);
    expect(rotulos).toContain("Volkswagen × Fiat");
    expect(rotulos).toContain("Ferrari × Porsche");
    expect(rotulos).toContain("Honda × Yamaha");
    const ferrari = PARES_COMPARAR_MARCAS.find((p) =>
      p.itens.includes("ferrari"),
    )!;
    expect(ferrari.comModelo).toBe(true);
    expect(
      chipsMarcasPopulares().find((c) => c.rotulo.includes("Ferrari"))!.href,
    ).toContain("com_modelo=1");
    const honda = chipsMarcasPopulares().find((c) =>
      c.rotulo.includes("Honda"),
    )!;
    expect(honda.href).not.toContain("com_modelo");
    for (const p of PARES_COMPARAR_MARCAS) {
      expect(p.itens.join(",")).not.toMatch(/sem-modelo|sem modelo/i);
    }
    for (const p of PARES_COMPARAR_MODELOS) {
      expect(p.itens.join(",")).not.toMatch(/sem-modelo|sem modelo/i);
    }
    expect(chipsModelosPopulares()[0]!.href).toContain("volkswagen/gol");
  });
});

describe("placar da comparação", () => {
  it("calcula líder, diferença absoluta e percentual em pt-BR", () => {
    const linha = calcularLinhaPlacar("frota", "Frota total", 200, 100);
    expect(linha.lider).toBe("a");
    expect(linha.diffAbs).toBe(100);
    expect(linha.diffPct).toBe(100);
    expect(textoDiffPlacar(linha)).toBe("+100 (+100,00%)");
  });

  it("empate e divisão por zero", () => {
    const empate = calcularLinhaPlacar("frota", "Frota total", 50, 50);
    expect(empate.lider).toBe("empate");
    expect(textoDiffPlacar(empate)).toBe("Empate");

    const zero = calcularLinhaPlacar("frota", "Frota total", 10, 0);
    expect(zero.lider).toBe("a");
    expect(zero.diffAbs).toBe(10);
    expect(zero.diffPct).toBeNull();
    expect(textoDiffPlacar(zero)).toBe("+10");

    const nulo = calcularLinhaPlacar("frota", "Frota total", null, 5);
    expect(nulo.lider).toBe("indisponivel");
    expect(textoDiffPlacar(nulo)).toBe("");
  });

  it("placar territorial e de marcas", () => {
    const terr = calcularPlacarTerritorial(
      {
        nome: "A",
        total: 1000,
        porMil: 500,
        automoveis: 600,
        motocicletas: 200,
      },
      {
        nome: "B",
        total: 800,
        porMil: 600,
        automoveis: 600,
        motocicletas: 250,
      },
    );
    expect(terr.map((l) => l.id)).toEqual([
      "frota",
      "por-mil",
      "automoveis",
      "motocicletas",
    ]);
    expect(terr[0]!.lider).toBe("a");
    expect(terr[1]!.lider).toBe("b");
    expect(terr[2]!.lider).toBe("empate");
    expect(terr[3]!.lider).toBe("b");

    const mm = calcularPlacarMM(
      {
        nome: "Fiat",
        total: 100,
        municipios: 50,
        ufLider: "SP",
        ufLiderNome: "São Paulo",
        ufLiderQtd: 40,
      },
      {
        nome: "VW",
        total: 120,
        municipios: 40,
        ufLider: "RJ",
        ufLiderNome: "Rio de Janeiro",
        ufLiderQtd: 30,
      },
    );
    expect(mm.map((l) => l.id)).toEqual(["frota", "cidades", "uf-lider"]);
    expect(mm[2]!.textoA).toContain("São Paulo");
    expect(mm[2]!.lider).toBe("a");
  });

  it("html do placar inclui inverter e atalho pesquisa", () => {
    const linhas = calcularPlacarTerritorial(
      { nome: "A", total: 2, porMil: 1, automoveis: 1, motocicletas: 1 },
      { nome: "B", total: 1, porMil: 1, automoveis: 1, motocicletas: 1 },
    );
    const html = htmlPlacarComparacao(
      "São Paulo (SP)",
      "Rio de Janeiro (RJ)",
      linhas,
      "data-cmp-inverter-ordem-mun",
      "#/pesquisa?local=municipio%3A3550308",
    );
    expect(html).toContain("Placar da comparação");
    expect(html).toContain("Inverter A ↔ B");
    expect(html).toContain("data-cmp-inverter-ordem-mun");
    expect(html).toContain("Abrir na Pesquisa");
    expect(html).toContain("#/pesquisa?local=municipio%3A3550308");
  });

  it("qtdColunaFrota lê a coluna SENATRAN", () => {
    expect(
      qtdColunaFrota(
        ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
        [10, 7, 3],
        "AUTOMOVEL",
      ),
    ).toBe(7);
    expect(qtdColunaFrota(["TOTAL"], undefined, "AUTOMOVEL")).toBeNull();
  });
});

describe("links #/pesquisa da comparação e do ranking", () => {
  it("gera hashes a partir da seleção", () => {
    expect(hashPesquisaDaComparacaoMunicipios(["3550308", "3304557"])).toBe(
      "#/pesquisa?local=municipio%3A3550308",
    );
    expect(hashPesquisaDaComparacaoEstados(["SP", "MG"])).toBe(
      "#/pesquisa?local=uf%3Asp",
    );
    expect(hashPesquisaDaComparacaoRegioes(["sudeste", "sul"])).toBe(
      "#/pesquisa?local=regiao%3Asudeste",
    );
    expect(
      hashPesquisaDaComparacaoMM("marcas", ["ferrari", "porsche"], true),
    ).toBe("#/pesquisa?marca=ferrari&com_modelo=1");
    expect(
      hashPesquisaDaComparacaoMM("modelos", ["volkswagen/gol", "fiat/uno"]),
    ).toBe("#/pesquisa?marca=volkswagen&modelo=gol");
  });

  it("ranking preserva recorte geográfico na pesquisa", () => {
    expect(hashPesquisaDoRankingMunicipios({ uf: "SP", regiao: null })).toBe(
      "#/pesquisa?local=uf%3Asp",
    );
    expect(hashPesquisaDoRankingMunicipios({ uf: null, regiao: "sul" })).toBe(
      "#/pesquisa?local=regiao%3Asul",
    );
    expect(hashPesquisaDoRankingEstados("nordeste")).toBe(
      "#/pesquisa?local=regiao%3Anordeste",
    );
    expect(hashPesquisaDoRankingEstados(null)).toBe("#/pesquisa");
  });
});

describe("atalhos populares de ranking", () => {
  it("lista rótulos pedidos com slugs reais de dim/ranking", () => {
    const rotulos = ATALHOS_RANKING_POPULARES.map((a) => a.rotulo);
    expect(rotulos).toEqual([
      "Maior frota",
      "Mais carros / 1.000 hab.",
      "Mais motocicletas",
      "Mais elétricos",
      "Mais acima de 500 cv",
      "Mais veículos de coleção",
      "Mais carros vermelhos",
    ]);
    const acima = ATALHOS_RANKING_POPULARES.find((a) => a.id === "acima-500")!;
    expect(acima.destino).toBe("pesquisa");
    expect(hrefAtalhoRanking(acima)).toContain("potencia=acima-500");
    const colecao = ATALHOS_RANKING_POPULARES.find((a) => a.id === "colecao")!;
    expect(hrefAtalhoRanking(colecao)).toContain("especie=colecao");
    const vermelhos = ATALHOS_RANKING_POPULARES.find(
      (a) => a.id === "vermelhos",
    )!;
    expect(hrefAtalhoRanking(vermelhos)).toContain("cor=vermelha");
    expect(hrefAtalhoRanking(vermelhos)).toContain("tipo=automovel");
  });

  it("atalhos de ranking de municípios geram hash canônico", () => {
    const frota = ATALHOS_RANKING_POPULARES.find(
      (a) => a.id === "frota-total",
    )!;
    expect(hrefAtalhoRanking(frota)).toBe("#/ranking/municipios");
    const motos = ATALHOS_RANKING_POPULARES.find(
      (a) => a.id === "motocicletas",
    )!;
    expect(hrefAtalhoRanking(motos)).toBe(
      "#/ranking/municipios?tipo=motocicleta",
    );
    const eletricos = ATALHOS_RANKING_POPULARES.find(
      (a) => a.id === "eletricos",
    )!;
    expect(hrefAtalhoRanking(eletricos, { uf: "SP", regiao: null })).toContain(
      "uf=sp",
    );
    expect(hrefAtalhoRanking(eletricos, { uf: "SP", regiao: null })).toContain(
      "indicador=eletricos",
    );
  });

  it("detecta atalho ativo e monta chips/ações", () => {
    expect(
      atalhoRankingAtivo({
        indicador: "total",
        tipo: "MOTOCICLETA",
        regiao: null,
        uf: null,
        pop: 0,
        porte: "",
        ordem: { coluna: "valor", crescente: false },
        q: "",
      }),
    ).toBe("motocicletas");
    const html = htmlChipsRankingPopulares(
      { uf: null, regiao: null },
      "frota-total",
    );
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("Maior frota");
    expect(htmlAcoesRapidasRanking("#/pesquisa", "/?mapa=1")).toContain(
      "Abrir recorte na Pesquisa",
    );
    expect(htmlAcoesRapidasRanking("#/pesquisa", "/?mapa=1")).toContain(
      "Ver no mapa",
    );
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    expect(htmlAcoesRapidasRankingResumo("SP")).toContain("local=uf%3Asp");
    expect(hrefAtalhoRankingEstadosLeve(motosAtalho(), "sul")).toContain(
      "#/ranking/estados",
    );
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function motosAtalho() {
  return ATALHOS_RANKING_POPULARES.find((a) => a.id === "motocicletas")!;
}

describe("abas consistentes", () => {
  it("comparar usa Municípios na primeira aba", () => {
    const html = abasComparar("cidades");
    expect(html).toContain(">Municípios</a>");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Estados");
    expect(html).toContain("Regiões");
    expect(html).toContain("Marcas");
    expect(html).toContain("Modelos");
  });

  it("ranking usa Resumo | Municípios | Estados", () => {
    const html = abasRanking("marcas", null);
    expect(html).toContain(">Resumo</a>");
    expect(html).toContain("Municípios");
    expect(html).toContain("Estados");
    expect(html).not.toContain("Marcas e modelos");
  });
});

describe("preservação de foco e wiring das páginas", () => {
  it("páginas de ranking mantêm restauração de foco e ações rápidas", () => {
    const mun = ler("./pagina-ranking-municipios.ts");
    expect(mun).toContain("htmlChipsRankingPopulares");
    expect(mun).toContain("htmlAcoesRapidasRanking");
    expect(mun).toContain("focoId");
    expect(mun).toMatch(
      /\.querySelector<HTMLElement>\("#" \+ focoId\)\s*\?\.focus\(/,
    );

    const est = ler("./pagina-ranking-estados.ts");
    expect(est).toContain("htmlChipsRankingEstadosPopulares");
    expect(est).toContain("htmlAcoesRapidasRanking");

    const resumo = ler("./pagina-ranking.ts");
    expect(resumo).toContain("htmlAcoesRapidasRankingResumo");
    expect(resumo).toMatch(
      /\.querySelector<HTMLElement>\("#" \+ focoId\)\s*\?\.focus\(/,
    );

    const ux = ler("./comparar-ranking-ux.ts");
    expect(ux).toContain("Abrir recorte na Pesquisa");
    expect(ux).toContain("Ver no mapa");
  });

  it("páginas de comparar montam placar e chips populares", () => {
    expect(ler("./pagina-comparar.ts")).toContain("placarMunicipios");
    expect(ler("./pagina-comparar-estados.ts")).toContain("placarEstados");
    expect(ler("./pagina-comparar-regioes.ts")).toContain("placarRegioes");
    expect(ler("./pagina-comparar-mm.ts")).toContain("placarMM");
    expect(ler("./pagina-comparar-mm.ts")).toContain("chipsMarcasPopulares");
  });
});
