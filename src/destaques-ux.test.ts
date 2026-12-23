import { readFileSync } from "node:fs";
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
  badgeTemaCartao,
  CRITERIO_PESQUISA_CARTAO,
  filtrarModelosInformados,
  hashPesquisaDestaques,
  hashPesquisaDoCartaoDestaque,
  htmlContextoComparacao,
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
  it("lista os 5 temas enxutos com rótulos pt-BR", () => {
    expect([...TEMAS_DESTAQUES]).toEqual([
      "todos",
      "recordes",
      "curiosidades",
      "carros-exclusivos",
      "motos-exclusivas",
    ]);
    expect(ROTULOS_TEMA_DESTAQUES.recordes).toBe("Recordes");
    expect(ROTULOS_TEMA_DESTAQUES.curiosidades).toBe("Curiosidades");
    expect(ROTULOS_TEMA_DESTAQUES["carros-exclusivos"]).toBe(
      "Carros exclusivos",
    );
    expect(ROTULOS_TEMA_DESTAQUES["motos-exclusivas"]).toBe("Motos exclusivas");
  });

  it("cobre o catálogo sem lacunas nem órfãos", () => {
    const porTema = contagemCartoesPorTema();
    expect(porTema.todos).toBe(CARTOES_DESTAQUES.length);
    expect(porTema.recordes).toBe(13);
    expect(porTema["carros-exclusivos"]).toBe(1);
    expect(porTema["motos-exclusivas"]).toBe(1);
    expect(porTema.curiosidades).toBe(porTema.todos - 15);
    expect(
      porTema.recordes +
        porTema.curiosidades +
        porTema["carros-exclusivos"] +
        porTema["motos-exclusivas"],
    ).toBe(porTema.todos);
  });

  it("classifica exemplos canônicos", () => {
    expect(temaDoCartao("eletricos")).toBe("curiosidades");
    expect(temaDoCartao("vermelhos")).toBe("curiosidades");
    expect(temaDoCartao("potencia-acima-500")).toBe("curiosidades");
    expect(temaDoCartao("colecao")).toBe("curiosidades");
    expect(temaDoCartao("maior-frota")).toBe("recordes");
    expect(temaDoCartao("carros-exclusivos")).toBe("carros-exclusivos");
    expect(temaDoCartao("motos-exclusivas")).toBe("motos-exclusivas");
  });

  it("resolve aliases legados de ?tema=", () => {
    expect(resolverTemaDestaques("combustivel")).toBe("curiosidades");
    expect(resolverTemaDestaques("frota-motorizacao")).toBe("recordes");
    expect(resolverTemaDestaques("tipos-veiculo")).toBe("recordes");
    expect(resolverTemaDestaques("perfil-restricoes")).toBe("curiosidades");
    expect(resolverTemaDestaques("marcas-modelos")).toBe("curiosidades");
    expect(resolverTemaDestaques("exclusivos")).toBe("carros-exclusivos");
    expect(Object.keys(ALIASES_TEMA_DESTAQUES).length).toBeGreaterThan(0);
    expect(lerTemaDestaques("#/destaques?tema=combustivel")).toBe(
      "curiosidades",
    );
    expect(lerTemaDestaques("#/destaques?tema=frota-motorizacao")).toBe(
      "recordes",
    );
  });
});

describe("filtro por tema e texto (NFD)", () => {
  it("filtra por tema sem misturar categorias", () => {
    const curiosidades = filtrarCartoesPorTema("curiosidades").map((c) => c.id);
    expect(curiosidades).toContain("vermelhos");
    expect(curiosidades).toContain("diesel");
    expect(curiosidades).not.toContain("maior-frota");
    expect(curiosidades).not.toContain("carros-exclusivos");
    expect(curiosidades).not.toContain("motos-exclusivas");
    expect(filtrarCartoesPorTema("carros-exclusivos").map((c) => c.id)).toEqual(
      ["carros-exclusivos"],
    );
    expect(filtrarCartoesPorTema("motos-exclusivas").map((c) => c.id)).toEqual([
      "motos-exclusivas",
    ]);
  });

  it("busca com normalização de acentos", () => {
    const d = destaquesVazios();
    expect(filtrarCartoesPorBusca("todos", "eletrico", d)).toContain(
      "eletricos",
    );
    expect(filtrarCartoesPorBusca("todos", "elétrico", d)).toContain(
      "eletricos",
    );
    expect(filtrarCartoesPorBusca("curiosidades", "vermelha", d)).toContain(
      "vermelhos",
    );
    expect(filtrarCartoesPorBusca("curiosidades", "500 cv", d)).toContain(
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
    expect(temaDoCartao(carros)).toBe("carros-exclusivos");
    expect(temaDoCartao(motos)).toBe("motos-exclusivas");
    expect(filtrarCartoesPorTema("carros-exclusivos").map((c) => c.id)).toEqual(
      [carros],
    );
    expect(filtrarCartoesPorTema("motos-exclusivas").map((c) => c.id)).toEqual([
      motos,
    ]);
    expect(cartaoPertenceAoTema(carros, "motos-exclusivas")).toBe(false);
    expect(cartaoPertenceAoTema(motos, "carros-exclusivos")).toBe(false);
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

  it("htmlContextoComparacao marca o bloco para CSS tabular-nums", () => {
    expect(htmlContextoComparacao("")).toBe("");
    expect(htmlContextoComparacao("Líder: Recife (PE)")).toContain(
      "data-dst-contexto",
    );
  });
});

describe("badge e CSS moderno de UX", () => {
  it("badgeTemaCartao usa data-dst-tema-badge e rótulo pt-BR", () => {
    expect(badgeTemaCartao("eletricos")).toContain(
      'data-dst-tema-badge="curiosidades"',
    );
    expect(badgeTemaCartao("eletricos")).toContain("Curiosidades");
    expect(badgeTemaCartao("carros-exclusivos")).toContain("Carros exclusivos");
    expect(badgeTemaCartao("motos-exclusivas")).toContain("Motos exclusivas");
  });

  it("módulos importam destaques-ux-moderno.css com regras a11y", () => {
    const css = readFileSync(
      new URL("./destaques-ux-moderno.css", import.meta.url),
      "utf8",
    );
    const fonteUx = readFileSync(
      new URL("./destaques-ux.ts", import.meta.url),
      "utf8",
    );
    const fonteTemas = readFileSync(
      new URL("./destaques-temas.ts", import.meta.url),
      "utf8",
    );
    expect(fonteUx).toContain('import "./destaques-ux-moderno.css"');
    expect(fonteTemas).toContain('import "./destaques-ux-moderno.css"');
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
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
