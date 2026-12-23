import { describe, expect, it, vi } from "vitest";
import {
  eModeloSemInformacao,
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  CARTOES_DESTAQUES,
  ROTULOS_TEMA_DESTAQUES,
  TEMAS_DESTAQUES,
  cartaoPertenceAoTema,
  contagemCartoesPorTema,
  filtrarCartoesPorBusca,
  filtrarCartoesPorTema,
  lerTemaDestaques,
  type DestaquesCalculados,
} from "./destaques";
import {
  ALIASES_TEMA_DESTAQUES,
  resolverTemaDestaques,
} from "./destaques-temas";
import {
  CRITERIO_PESQUISA_CARTAO,
  filtrarModelosInformados,
  hashPesquisaDestaques,
  hashPesquisaDoCartaoDestaque,
  idsExclusivosSeparados,
  linkExplorarNaPesquisa,
  localPesquisaDestaques,
  primeiroModeloInformado,
  temaDoCartao,
  textoContextoComparacao,
} from "./destaques-ux";

/** Stub só para busca estática (título/sinônimos/tema) — sem montar frota. */
function destaquesVazios(): DestaquesCalculados {
  return new Proxy({} as DestaquesCalculados, {
    get: (_t, prop) => {
      if (prop === "corPredominante" || prop === "combustivelPredominante")
        return null;
      return [];
    },
  });
}

describe("classificação dos destaques por tema", () => {
  it("lista os 7 temas com rótulos pt-BR pedidos", () => {
    expect([...TEMAS_DESTAQUES]).toEqual([
      "todos",
      "frota-tipos",
      "cores",
      "combustiveis",
      "anos-potencia",
      "especie-restricoes",
      "exclusivos",
    ]);
    expect(ROTULOS_TEMA_DESTAQUES["frota-tipos"]).toBe("Frota e tipos");
    expect(ROTULOS_TEMA_DESTAQUES.cores).toBe("Cores");
    expect(ROTULOS_TEMA_DESTAQUES.combustiveis).toBe("Combustíveis");
    expect(ROTULOS_TEMA_DESTAQUES["anos-potencia"]).toBe("Anos e potência");
    expect(ROTULOS_TEMA_DESTAQUES["especie-restricoes"]).toBe(
      "Espécie e restrições",
    );
    expect(ROTULOS_TEMA_DESTAQUES.exclusivos).toBe("Exclusivos");
  });

  it("cobre o catálogo sem lacunas nem órfãos", () => {
    const porTema = contagemCartoesPorTema();
    expect(porTema.todos).toBe(CARTOES_DESTAQUES.length);
    expect(porTema["frota-tipos"]).toBe(19);
    expect(porTema.cores).toBe(17);
    expect(porTema.combustiveis).toBe(27);
    expect(porTema["anos-potencia"]).toBe(17);
    expect(porTema["especie-restricoes"]).toBe(23);
    expect(porTema.exclusivos).toBe(2);
    expect(
      porTema["frota-tipos"] +
        porTema.cores +
        porTema.combustiveis +
        porTema["anos-potencia"] +
        porTema["especie-restricoes"] +
        porTema.exclusivos,
    ).toBe(porTema.todos);
  });

  it("classifica exemplos canônicos", () => {
    expect(temaDoCartao("eletricos")).toBe("combustiveis");
    expect(temaDoCartao("vermelhos")).toBe("cores");
    expect(temaDoCartao("potencia-acima-500")).toBe("anos-potencia");
    expect(temaDoCartao("colecao")).toBe("especie-restricoes");
    expect(temaDoCartao("maior-frota")).toBe("frota-tipos");
    expect(temaDoCartao("carros-exclusivos")).toBe("exclusivos");
    expect(temaDoCartao("motos-exclusivas")).toBe("exclusivos");
  });

  it("resolve aliases legados de ?tema=", () => {
    expect(resolverTemaDestaques("combustivel")).toBe("combustiveis");
    expect(resolverTemaDestaques("frota-motorizacao")).toBe("frota-tipos");
    expect(resolverTemaDestaques("tipos-veiculo")).toBe("frota-tipos");
    expect(resolverTemaDestaques("perfil-restricoes")).toBe(
      "especie-restricoes",
    );
    expect(resolverTemaDestaques("marcas-modelos")).toBe("frota-tipos");
    expect(Object.keys(ALIASES_TEMA_DESTAQUES).length).toBeGreaterThan(0);
    expect(lerTemaDestaques("#/destaques?tema=combustivel")).toBe(
      "combustiveis",
    );
    expect(lerTemaDestaques("#/destaques?tema=frota-motorizacao")).toBe(
      "frota-tipos",
    );
  });
});

describe("filtro por tema e texto (NFD)", () => {
  it("filtra por tema sem misturar categorias", () => {
    const cores = filtrarCartoesPorTema("cores").map((c) => c.id);
    expect(cores).toContain("vermelhos");
    expect(cores).not.toContain("diesel");
    expect(cores).not.toContain("carros-exclusivos");
    expect(
      filtrarCartoesPorTema("exclusivos")
        .map((c) => c.id)
        .sort(),
    ).toEqual(["carros-exclusivos", "motos-exclusivas"]);
  });

  it("busca com normalização de acentos", () => {
    const d = destaquesVazios();
    expect(filtrarCartoesPorBusca("todos", "eletrico", d)).toContain(
      "eletricos",
    );
    expect(filtrarCartoesPorBusca("todos", "elétrico", d)).toContain(
      "eletricos",
    );
    expect(filtrarCartoesPorBusca("cores", "vermelha", d)).toContain(
      "vermelhos",
    );
    expect(filtrarCartoesPorBusca("anos-potencia", "500 cv", d)).toContain(
      "potencia-acima-500",
    );
    expect(
      filtrarCartoesPorBusca("todos", "sao paulo", d).every((id) =>
        cartaoPertenceAoTema(id, "todos"),
      ),
    ).toBe(true);
  });
});

describe("links para #/pesquisa", () => {
  it("monta local a partir do recorte", () => {
    expect(localPesquisaDestaques({ regiao: null, uf: null })).toEqual({
      tipo: "brasil",
    });
    expect(localPesquisaDestaques({ regiao: null, uf: "SP" })).toEqual({
      tipo: "uf",
      uf: "SP",
    });
    expect(localPesquisaDestaques({ regiao: "sul", uf: null })).toEqual({
      tipo: "regiao",
      slug: "sul",
    });
  });

  it("gera hashes pré-filtrados oficiais", () => {
    expect(hashPesquisaDestaques({ regiao: null, uf: null })).toBe(
      "#/pesquisa",
    );
    expect(hashPesquisaDestaques({ regiao: null, uf: "SP" })).toBe(
      "#/pesquisa?local=uf%3Asp",
    );
    expect(
      hashPesquisaDoCartaoDestaque("vermelhos", { regiao: null, uf: null }),
    ).toBe("#/pesquisa?cor=vermelha");
    expect(
      hashPesquisaDoCartaoDestaque("eletricos", {
        regiao: null,
        uf: "PR",
      }),
    ).toBe("#/pesquisa?local=uf%3Apr&combustivel=eletrico");
    expect(
      hashPesquisaDoCartaoDestaque("potencia-acima-500", {
        regiao: null,
        uf: null,
      }),
    ).toBe("#/pesquisa?potencia=acima-500");
    expect(
      hashPesquisaDoCartaoDestaque("colecao", { regiao: "sul", uf: null }),
    ).toBe("#/pesquisa?local=regiao%3Asul&especie=colecao");
  });

  it("âncora Explorar na Pesquisa usa o hash do cartão", () => {
    const html = linkExplorarNaPesquisa("diesel", {
      regiao: null,
      uf: null,
    });
    expect(html).toContain("Explorar na Pesquisa");
    expect(html).toContain('href="#/pesquisa?combustivel=diesel"');
  });

  it("critérios de combustível/cor/restrição usam slugs oficiais", () => {
    expect(CRITERIO_PESQUISA_CARTAO.flex?.combustivel).toBe("alcool-gasolina");
    expect(CRITERIO_PESQUISA_CARTAO["restricao-judicial"]?.restricao).toBe(
      "restricao-judical",
    );
    expect(CRITERIO_PESQUISA_CARTAO.brancos?.cor).toBe("branca");
  });
});

describe("separação carros × motos exclusivos e Sem modelo informado", () => {
  it("mantém cartões e temas de exclusivos separados", () => {
    const { carros, motos } = idsExclusivosSeparados();
    expect(carros).toBe("carros-exclusivos");
    expect(motos).toBe("motos-exclusivas");
    expect(carros).not.toBe(motos);
    expect(temaDoCartao(carros)).toBe("exclusivos");
    expect(temaDoCartao(motos)).toBe("exclusivos");
    const ids = filtrarCartoesPorTema("exclusivos").map((c) => c.id);
    expect(ids).toContain(carros);
    expect(ids).toContain(motos);
    expect(ids).toHaveLength(2);
  });

  it("nunca devolve Sem modelo informado", () => {
    const misturado = [
      {
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: SLUG_SEM_MODELO_INFORMADO,
        total: 999,
      },
      { nome: "Gol", slug: "gol", total: 10 },
    ];
    expect(eModeloSemInformacao(misturado[0]!)).toBe(true);
    expect(filtrarModelosInformados(misturado)).toEqual([
      { nome: "Gol", slug: "gol", total: 10 },
    ]);
    expect(primeiroModeloInformado(misturado)?.slug).toBe("gol");
    expect(primeiroModeloInformado([misturado[0]!])).toBeNull();
  });

  it("cartões de modelos pedem comModelo na Pesquisa", () => {
    expect(CRITERIO_PESQUISA_CARTAO["modelos-lideres"]?.comModelo).toBe(true);
    expect(CRITERIO_PESQUISA_CARTAO["carros-exclusivos"]?.comModelo).toBe(true);
    expect(CRITERIO_PESQUISA_CARTAO["motos-exclusivas"]?.comModelo).toBe(true);
    expect(
      hashPesquisaDoCartaoDestaque("modelos-lideres", {
        regiao: null,
        uf: null,
      }),
    ).toContain("com_modelo=1");
  });
});

describe("contexto de comparação", () => {
  it("formata líder e razão vs média oficial sem inventar números", () => {
    expect(
      textoContextoComparacao({
        liderNome: "São Paulo",
        liderUf: "SP",
        valorLider: 20,
        mediaBrasil: 10,
        formato: "pct",
      }),
    ).toMatch(/Líder: São Paulo \(SP\)/);
    expect(
      textoContextoComparacao({
        liderNome: "Curitiba",
        liderUf: "PR",
        valorLider: 12,
        mediaBrasil: 10,
        formato: "pct",
      }),
    ).toContain("média do Brasil");
    expect(textoContextoComparacao({})).toBe("");
  });
});

describe("mapa do recorte", () => {
  it("hrefMapaRecorte respeita UF e região", async () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const { hrefMapaRecorteDestaques } = await import("./destaques-ux");
    expect(hrefMapaRecorteDestaques({ regiao: null, uf: "SP" })).toContain(
      "uf=SP",
    );
    expect(hrefMapaRecorteDestaques({ regiao: "sudeste", uf: null })).toContain(
      "regiao=sudeste",
    );
    vi.unstubAllGlobals();
  });
});
