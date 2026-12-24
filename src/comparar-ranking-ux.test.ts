import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ATALHOS_RANKING_POPULARES,
  atalhoRankingAtivo,
  botaoLimparFiltroRanking,
  calcularLinhaPlacar,
  calcularPlacarMM,
  calcularPlacarTerritorial,
  chipsEstadosPopulares,
  chipsMarcasPopulares,
  chipsModelosPopulares,
  chipsModelosPopularesCarros,
  chipsModelosPopularesMotos,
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
  htmlAcoesRapidasDuelo,
  htmlAcoesRapidasRanking,
  htmlAcoesRapidasRankingResumo,
  htmlCabecalhoDiff,
  htmlCelulaDiffComparacao,
  htmlCelulaValorComBarra,
  htmlChipsComparar,
  htmlChipsRankingPopulares,
  htmlPlacarComparacao,
  htmlPosicaoOficialRanking,
  larguraBarraRanking,
  largurasBarrasPlacar,
  PARES_COMPARAR_ESTADOS,
  PARES_COMPARAR_MARCAS,
  PARES_COMPARAR_MODELOS,
  PARES_COMPARAR_MUNICIPIOS,
  PARES_COMPARAR_REGIOES,
  qtdColunaFrota,
  textoDiffPlacar,
  textoPosicaoOficialRanking,
  validarParDueloModelo,
} from "./comparar-ranking-ux";
import {
  filtrarLinhasRanking,
  textoContagemRankingMunicipios,
} from "./ranking-municipios";
import { filtrarLinhasRankingEstados } from "./ranking-estados";
import type { LinhaRankingEstado } from "./ranking-estados";
import type { LinhaRankingMunicipio } from "./ranking-municipios";
import { abasComparar } from "./pagina-comparar-mm";
import { abasRanking } from "./ranking-municipios";

const ler = (arquivo: string) =>
  readFileSync(new URL(arquivo, import.meta.url), "utf8");

const raizRepo = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("pares populares de comparação (códigos/slugs reais)", () => {
  it("municípios usam códigos IBGE verificados em municipios.json", () => {
    const municipios = JSON.parse(
      readFileSync(join(raizRepo, "public/data/municipios.json"), "utf8"),
    ) as Record<string, { nome: string; uf: string }>;
    for (const p of PARES_COMPARAR_MUNICIPIOS) {
      expect(municipios[p.codigos[0]]).toBeTruthy();
      expect(municipios[p.codigos[1]]).toBeTruthy();
      expect(p.rotulo).toContain(municipios[p.codigos[0]]!.nome);
      expect(p.rotulo).toContain(municipios[p.codigos[1]]!.nome);
    }
  });

  it("municípios usam códigos IBGE verificados", () => {
    expect(PARES_COMPARAR_MUNICIPIOS).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          codigos: ["3550308", "3304557"],
          rotulo: "São Paulo × Rio de Janeiro",
        }),
        expect.objectContaining({
          codigos: ["4106902", "4314902"],
          rotulo: "Curitiba × Porto Alegre",
        }),
        expect.objectContaining({
          codigos: ["3509502", "3518800"],
          rotulo: "Campinas × Guarulhos",
        }),
        expect.objectContaining({
          codigos: ["5300108", "5208707"],
          rotulo: "Brasília × Goiânia",
        }),
      ]),
    );
    expect(PARES_COMPARAR_MUNICIPIOS.length).toBeLessThanOrEqual(4);
    for (const p of PARES_COMPARAR_MUNICIPIOS) {
      expect(p.codigos[0]).toMatch(/^\d{7}$/);
      expect(p.codigos[1]).toMatch(/^\d{7}$/);
      expect(p.codigos[0]).not.toBe(p.codigos[1]);
    }
    const chips = chipsMunicipiosPopulares();
    expect(chips[0]!.href).toBe("#/comparar?cidades=3550308,3304557");
    const html = htmlChipsComparar("Sugestões rápidas", chips);
    expect(html).toContain("São Paulo × Rio de Janeiro");
    expect(html).toContain("Curitiba × Porto Alegre");
    expect(html).toContain("Campinas × Guarulhos");
    expect(html).toContain("cmp-sugestoes-vazias");
  });

  it("estados usam siglas reais", () => {
    expect(PARES_COMPARAR_ESTADOS.map((p) => p.rotulo)).toEqual([
      "SP × MG",
      "RJ × BA",
      "PR × RS",
      "SC × CE",
    ]);
    for (const p of PARES_COMPARAR_ESTADOS) {
      expect(p.itens[0]).toMatch(/^[A-Z]{2}$/);
      expect(p.itens[1]).toMatch(/^[A-Z]{2}$/);
      expect(p.itens[0]).not.toBe(p.itens[1]);
    }
    expect(chipsEstadosPopulares()[0]!.href).toBe(
      "#/comparar/estados?itens=SP,MG",
    );
  });

  it("regiões usam slugs oficiais", () => {
    expect(PARES_COMPARAR_REGIOES.map((p) => p.itens.join(","))).toEqual([
      "sudeste,nordeste",
      "sul,centro-oeste",
      "norte,nordeste",
    ]);
    for (const p of PARES_COMPARAR_REGIOES) {
      expect(p.itens[0]).toMatch(/^[a-z-]+$/);
      expect(p.itens[1]).toMatch(/^[a-z-]+$/);
      expect(p.itens[0]).not.toBe(p.itens[1]);
    }
    expect(chipsRegioesPopulares()[0]!.href).toBe(
      "#/comparar/regioes?itens=sudeste,nordeste",
    );
    expect(chipsRegioesPopulares()[0]!.rotulo).toBe("Sudeste × Nordeste");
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
      expect(p.grupo === "carros" || p.grupo === "motos").toBe(true);
    }
    expect(chipsModelosPopulares()[0]!.href).toContain("volkswagen/gol");
  });

  it("separa duelos populares de carros e motos e valida slugs", () => {
    const carros = chipsModelosPopularesCarros();
    const motos = chipsModelosPopularesMotos();
    expect(carros.length).toBeGreaterThanOrEqual(3);
    expect(motos.length).toBeGreaterThanOrEqual(2);
    expect(carros.some((c) => /CG|Biz|Bros|Factor|Fazer/i.test(c.rotulo))).toBe(
      false,
    );
    expect(motos.every((c) => /Honda|Yamaha/.test(c.rotulo))).toBe(true);
    for (const c of [...carros, ...motos]) {
      expect(c.href).toMatch(/^#\/comparar\/modelos\?itens=/);
      expect(c.href + c.rotulo).not.toMatch(/sem-modelo|Sem modelo informado/i);
    }
    const existe = (chave: string) =>
      PARES_COMPARAR_MODELOS.some(
        (p) => p.itens[0] === chave || p.itens[1] === chave,
      );
    expect(
      validarParDueloModelo(["volkswagen/gol", "fiat/uno"], "carros", existe),
    ).toBe(true);
    expect(
      validarParDueloModelo(["honda/cg", "yamaha/factor"], "motos", existe),
    ).toBe(true);
    expect(
      validarParDueloModelo(["volkswagen/gol", "fiat/uno"], "motos", existe),
    ).toBe(false);
    expect(
      validarParDueloModelo(
        ["fiat/sem-modelo-informado", "fiat/uno"],
        "carros",
        () => true,
      ),
    ).toBe(false);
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

    const duelo = calcularPlacarMM(
      {
        nome: "Gol",
        total: 100,
        municipios: 50,
        ufLider: "SP",
        ufLiderQtd: 40,
        ufsPresentes: 27,
        ufsLideradas: 18,
      },
      {
        nome: "Uno",
        total: 80,
        municipios: 40,
        ufLider: "RJ",
        ufLiderQtd: 30,
        ufsPresentes: 25,
        ufsLideradas: 9,
      },
    );
    expect(duelo.map((l) => l.id)).toEqual([
      "frota",
      "cidades",
      "ufs-presentes",
      "ufs-lideradas",
      "uf-lider",
    ]);
    expect(duelo.find((l) => l.id === "ufs-lideradas")!.lider).toBe("a");
    expect(duelo.find((l) => l.id === "cidades")!.rotulo).toContain(
      "Municípios",
    );
  });

  it("barras proporcionais e html do placar com Trocar A ↔ B", () => {
    expect(largurasBarrasPlacar(75, 25)).toEqual({ a: 75, b: 25 });
    expect(largurasBarrasPlacar(0, 0)).toEqual({ a: 50, b: 50 });
    expect(largurasBarrasPlacar(null, 10)).toBeNull();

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
    expect(html).toContain('class="cmp-placar cmp-ux-placar cmp-hierarquia"');
    expect(html).toContain("Trocar A ↔ B");
    expect(html).toContain("data-cmp-inverter-ordem-mun");
    expect(html).toContain("Abrir na Pesquisa");
    expect(html).toContain("#/pesquisa?local=municipio%3A3550308");
    expect(html).toContain("cmp-placar-barra");
    expect(html).toContain("cmp-placar-barra-a");
    expect(html).toContain("cmp-diff-abs");
    expect(html).toContain("cmp-placar-mais");
  });

  it("célula Diferença A×B: líder, empate, zero e menorMelhor", () => {
    expect(htmlCabecalhoDiff(2)).toContain("Diferença");
    expect(htmlCabecalhoDiff(1)).toBe("");
    expect(htmlCabecalhoDiff(3)).toBe("");

    const lider = htmlCelulaDiffComparacao(200, 100);
    expect(lider).toContain("cmp-diff-celula");
    expect(lider).toContain("cmp-diff-abs");
    expect(lider).toContain(">+100<");
    expect(lider).toContain(">(+100,00%)<");
    expect(lider).toContain('aria-label="A lidera por +100 (+100,00%)"');

    const empate = htmlCelulaDiffComparacao(50, 50);
    expect(empate).toContain(">Empate<");
    expect(empate).toContain('aria-label="Empate"');

    const zero = htmlCelulaDiffComparacao(10, 0);
    expect(zero).toContain("+10");
    expect(zero).not.toContain("%");

    const nulo = htmlCelulaDiffComparacao(null, 5);
    expect(nulo).toContain("cmp-diff-vazia");
    expect(nulo).toContain("–");

    const posicao = htmlCelulaDiffComparacao(3, 10, { menorMelhor: true });
    expect(posicao).toContain("+7");
    expect(posicao).toContain("A lidera");

    const pp = htmlCelulaDiffComparacao(40, 25, {
      formatar: (v) => `${v.toFixed(1).replace(".", ",")} p.p.`,
    });
    expect(pp).toContain("p.p.");
  });

  it("ações rápidas do duelo: primárias no hero; secundárias opcionais", () => {
    const html = htmlAcoesRapidasDuelo({
      podeTrocar: true,
      podeSortear: true,
      hrefPesquisa: "#/pesquisa?marca=volkswagen&modelo=gol",
      botaoCompartilhar:
        '<button type="button" class="copiar-link" data-copiar-link>Compartilhar</button>',
    });
    expect(html).toContain("Duelo aleatório");
    expect(html).toContain("duelo-aleatorio");
    expect(html).toContain("data-mm-sortear-duelo");
    expect(html).toContain("mun-acao");
    expect(html).toContain("#/pesquisa?marca=volkswagen&amp;modelo=gol");
    expect(html).toContain("Abrir na Pesquisa");
    // Trocar / Compartilhar saem do hero (vão para "Mais ações").
    expect(html).not.toContain("Trocar A ↔ B");
    expect(html).not.toContain("data-copiar-link");

    const completo = htmlAcoesRapidasDuelo({
      podeTrocar: true,
      podeSortear: true,
      hrefPesquisa: "#/pesquisa",
      botaoCompartilhar:
        '<button type="button" class="copiar-link" data-copiar-link>Compartilhar</button>',
      secundarias: true,
    });
    expect(completo).toContain("Trocar A ↔ B");
    expect(completo).toContain("data-mm-inverter-ordem");
    expect(completo).toContain("data-copiar-link");

    expect(
      htmlAcoesRapidasDuelo({
        podeTrocar: false,
        podeSortear: false,
        hrefPesquisa: "#/pesquisa",
        botaoCompartilhar:
          '<button class="copiar-link" data-copiar-link>x</button>',
      }),
    ).not.toContain("Trocar A ↔ B");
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
    expect(html).toContain("cmp-ux-rank-atalhos");
    expect(html).toContain("rm-populares-mais");
    expect(html).toContain("Mais rankings");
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

  it("ranking usa Estados | Municípios | Marcas | Modelos", () => {
    const html = abasRanking("marcas", null);
    expect(html).toContain(">Estados</a>");
    expect(html).toContain(">Municípios</a>");
    expect(html).toContain(">Marcas</a>");
    expect(html).toContain(">Modelos</a>");
    expect(html).not.toContain(">Resumo</a>");
    expect(html).toContain('href="#/ranking?tipo=marcas"');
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
    expect(resumo).toContain("htmlItensSecundariosCatalogoMM");
    expect(resumo).toContain("rm-acoes-overflow");
    expect(resumo).toContain("textoSubtituloCatalogoMM");
    expect(resumo).toContain('import "./ranking-moderno.css"');
    expect(resumo).toContain('import "./rankings-acoes-mobile-moderno.css"');
    expect(resumo).toContain("Catálogo de Marcas e Modelos");
    expect(resumo).not.toContain("htmlAcaoPrimariaCatalogoMM");
    expect(resumo).not.toContain("htmlAcoesRapidasRankingResumo");
    expect(resumo).not.toContain("htmlKpisCatalogoMM");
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
    const mm = ler("./pagina-comparar-mm.ts");
    expect(mm).toContain("placarMM");
    expect(mm).toContain("chipsMarcasPopulares");
    expect(mm).toContain("htmlExemplosDueloVazio");
    expect(mm).toContain("botaoInverterSelecao");
    expect(mm).toContain("sortearDueloAleatorio");
    expect(mm).toContain("htmlAcoesRapidasDuelo");
    expect(mm).toContain("contarEstadosLiderados");
    expect(mm).toContain("Duelo de Modelos");
  });
});

describe("barra proporcional e posição oficial do ranking territorial", () => {
  it("calcula largura 0 / empate / único item / parcial", () => {
    expect(larguraBarraRanking(0, 100)).toBe(0);
    expect(larguraBarraRanking(null, 100)).toBe(0);
    expect(larguraBarraRanking(50, 0)).toBe(0);
    expect(larguraBarraRanking(NaN, 100)).toBe(0);
    expect(larguraBarraRanking(-10, 100)).toBe(0);
    // Empate com o líder.
    expect(larguraBarraRanking(100, 100)).toBe(100);
    // Único item (ele próprio é o líder).
    expect(larguraBarraRanking(42, 42)).toBe(100);
    expect(larguraBarraRanking(50, 100)).toBe(50);
    expect(larguraBarraRanking(25, 100)).toBe(25);
    expect(larguraBarraRanking(200, 100)).toBe(100);
  });

  it("formata posição oficial #N sem renumerar (inclui milhares)", () => {
    expect(textoPosicaoOficialRanking(1)).toBe("#1");
    expect(textoPosicaoOficialRanking(42)).toBe("#42");
    expect(textoPosicaoOficialRanking(1203)).toBe("#1.203");
    const html = htmlPosicaoOficialRanking(1);
    expect(html).toContain("rm-pos-podio-1");
    expect(html).toContain("#1");
    expect(htmlPosicaoOficialRanking(2)).toContain("rm-pos-podio-2");
    expect(htmlPosicaoOficialRanking(3)).toContain("rm-pos-podio-3");
    expect(htmlPosicaoOficialRanking(4)).not.toMatch(/rm-pos-podio/);
    expect(htmlPosicaoOficialRanking(4)).toContain("#4");
  });

  it("célula de valor embute mini-barra e botão Limpar é seguro", () => {
    const cel = htmlCelulaValorComBarra("1.234", 42.5);
    expect(cel).toContain('class="num rm-valor-celula"');
    expect(cel).toContain("rm-barra-inline");
    expect(cel).toContain('style="width:42.5%"');
    expect(cel).toContain("1.234");
    const comOpts = htmlCelulaValorComBarra("9", 100, {
      classExtra: "rmm-destaque",
      dataRotulo: "Quantidade",
    });
    expect(comOpts).toContain("rmm-destaque");
    expect(comOpts).toContain('data-rotulo="Quantidade"');
    expect(botaoLimparFiltroRanking("data-re-limpar")).toContain(
      "data-re-limpar",
    );
    expect(botaoLimparFiltroRanking("data-re-limpar")).toContain(">Limpar<");
    expect(botaoLimparFiltroRanking("onclick=alert(1)")).toBe("");
  });

  it("filtro sem acento preserva a posição oficial (municípios e estados)", () => {
    // Cobertura leve via helpers já usados nas páginas; casos pesados ficam
    // em ranking-municipios.test / ranking-estados.test.
    const linhasMun: LinhaRankingMunicipio[] = [
      {
        codigo: "4106902",
        nome: "Curitiba",
        uf: "PR",
        populacao: 1,
        total: 100,
        valor: 100,
        posicao: 7,
      },
      {
        codigo: "3550308",
        nome: "São Paulo",
        uf: "SP",
        populacao: 1,
        total: 200,
        valor: 200,
        posicao: 1,
      },
    ];
    const curitiba = filtrarLinhasRanking(linhasMun, { consulta: "curitiba" });
    expect(curitiba).toHaveLength(1);
    expect(curitiba[0]!.posicao).toBe(7);
    expect(textoPosicaoOficialRanking(curitiba[0]!.posicao)).toBe("#7");
    expect(textoContagemRankingMunicipios(0, 0, 2, true)).toBe(
      "Nenhum município corresponde a este filtro",
    );
    expect(
      filtrarLinhasRanking(linhasMun, { consulta: "xyzzy-cidade" }),
    ).toEqual([]);

    const linhasEst: LinhaRankingEstado[] = [
      {
        uf: "PR",
        nome: "Paraná",
        regiao: "Sul",
        regiaoSlug: "sul",
        valor: 50,
        pctBrasil: 10,
        populacao: 1,
        municipios: 1,
        total: 50,
        posicao: 5,
      },
      {
        uf: "SP",
        nome: "São Paulo",
        regiao: "Sudeste",
        regiaoSlug: "sudeste",
        valor: 100,
        pctBrasil: 20,
        populacao: 1,
        municipios: 1,
        total: 100,
        posicao: 1,
      },
    ];
    const pr = filtrarLinhasRankingEstados(linhasEst, "parana");
    expect(pr).toHaveLength(1);
    expect(pr[0]!.posicao).toBe(5);
    expect(pr[0]!.uf).toBe("PR");
    expect(
      filtrarLinhasRankingEstados(linhasEst, "sao paulo")[0]!.posicao,
    ).toBe(1);
  });

  it("páginas de ranking territorial usam barra inline, pódio e Limpar", () => {
    const est = ler("./pagina-ranking-estados.ts");
    expect(est).toContain("larguraBarraRanking");
    expect(est).toContain("htmlCelulaValorComBarra");
    expect(est).toContain("htmlPosicaoOficialRanking");
    expect(est).toContain("botaoLimparFiltroRanking");
    expect(est).not.toContain("barra-celula");

    const mun = ler("./pagina-ranking-municipios.ts");
    expect(mun).toContain("larguraBarraRanking");
    expect(mun).toContain("htmlCelulaValorComBarra");
    expect(mun).toContain("htmlLimparFiltrosRankingSeAtivo");
    expect(mun).toContain("limparFiltrosRankingMunicipiosPreservandoTipo");
    expect(mun).not.toContain("barra-celula");

    const css = ler("./style.css");
    expect(css).toContain("--rm-podio-1-bg");
    expect(css).toContain(".rm-barra-inline");
    expect(css).toContain(".rm-pos-podio-1");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.rm-barra-inline \.barra/,
    );
  });
});
