import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { ContextoMapa } from "./estado-url-mapa";
import { lerEstadoMapa } from "./estado-url-mapa";
import {
  DIMENSOES_CAMADA_MAPA,
  buscaMapaDaPesquisa,
  buscaMapaDoRankingEstados,
  buscaMapaDoRankingMunicipios,
  estadoMapaDaPesquisa,
  focoDaLocalPesquisa,
  hashMapaDaPesquisa,
  htmlVerNoMapa,
  ponteMapaDaPesquisa,
  ponteMapaDoRankingEstados,
  ponteMapaDoRankingMunicipios,
  roundTripPonteMapa,
  selecaoDoCriterioPesquisa,
} from "./ponte-mapa";
import {
  ESTADO_PESQUISA_PADRAO,
  criteriosAtivos,
  type EstadoPesquisa,
} from "./pesquisa";
import type { MetaDim } from "./dim";
import { ESTADO_PADRAO as ESTADO_RANKING_MUN } from "./ranking-municipios-estado";
import { ESTADO_PADRAO as ESTADO_RANKING_EST } from "./ranking-estados";

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
];

const metaDim = {
  mapa: [...DIMENSOES_CAMADA_MAPA],
  dimensoes: {
    cor: {
      nome: "Cor",
      categorias: [{ slug: "vermelha", rotulo: "Vermelha" }],
    },
    combustivel: {
      nome: "Combustível",
      categorias: [{ slug: "eletrico", rotulo: "Elétrico" }],
    },
    potencia: {
      nome: "Potência",
      categorias: [{ slug: "101-125", rotulo: "101 a 125 cv" }],
    },
    especie: {
      nome: "Espécie",
      categorias: [{ slug: "passageiro", rotulo: "Passageiro" }],
    },
    eixos: {
      nome: "Eixos",
      categorias: [{ slug: "2", rotulo: "2 eixos" }],
    },
    restricao: {
      nome: "Restrição",
      categorias: [{ slug: "sem-restricao", rotulo: "Sem restrição" }],
    },
    ano_fabricacao: { nome: "Ano de fabricação", categorias: [] },
    ano_modelo: { nome: "Ano do modelo", categorias: [] },
  },
} as unknown as MetaDim;

const ctx: ContextoMapa = {
  tipos,
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP" },
    "4106902": { nome: "Curitiba", uf: "PR" },
  } as unknown as ContextoMapa["municipios"],
  ufs: { SP: "São Paulo", PR: "Paraná", RJ: "Rio de Janeiro" },
};

function crits(e: EstadoPesquisa) {
  return criteriosAtivos(e, { tipos, metaDim });
}

function lerSrc(nome: string): string {
  return readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");
}

describe("DIMENSOES_CAMADA_MAPA", () => {
  it("bate com as camadas reais do meta (exceto anos)", () => {
    expect(DIMENSOES_CAMADA_MAPA).toEqual([
      "combustivel",
      "cor",
      "potencia",
      "especie",
      "eixos",
      "restricao",
    ]);
    expect(DIMENSOES_CAMADA_MAPA).not.toContain("ano_fabricacao");
    expect(DIMENSOES_CAMADA_MAPA).not.toContain("ano_modelo");
  });
});

describe("focoDaLocalPesquisa", () => {
  it("converte Brasil / Região / UF / Município", () => {
    expect(focoDaLocalPesquisa({ tipo: "brasil" })).toBeNull();
    expect(focoDaLocalPesquisa({ tipo: "regiao", slug: "sul" })).toEqual({
      tipo: "regiao",
      slug: "sul",
    });
    expect(focoDaLocalPesquisa({ tipo: "uf", uf: "SP" })).toEqual({
      tipo: "uf",
      uf: "SP",
    });
    expect(
      focoDaLocalPesquisa({ tipo: "municipio", codigo: "3550308" }),
    ).toEqual({ tipo: "municipio", codigo: "3550308" });
  });
});

describe("ponteMapaDaPesquisa — tipos de veículo", () => {
  it("gera #/?tipo=… com recorte geográfico", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "RJ" },
      tipo: "AUTOMOVEL",
    };
    const ponte = ponteMapaDaPesquisa(e, crits(e), {
      rotuloLocal: "Rio de Janeiro (RJ)",
    });
    expect(ponte.modo).toBe("tipo");
    expect(ponte.busca).toBe("?tipo=automovel&uf=RJ");
    expect(ponte.hash).toBe("#/?tipo=automovel&uf=RJ");
    expect(ponte.rotulo).toBe("Ver no mapa");
    expect(ponte.ariaLabel).toContain("Rio de Janeiro");
  });

  it("motocicleta em região", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "regiao", slug: "nordeste" },
      tipo: "MOTOCICLETA",
    };
    expect(hashMapaDaPesquisa(e, crits(e))).toBe(
      "#/?tipo=motocicleta&regiao=nordeste",
    );
  });
});

describe("ponteMapaDaPesquisa — dimensões dim/", () => {
  it.each([
    ["cor", "vermelha", "dim=cor", "valor=vermelha"],
    ["combustivel", "eletrico", "dim=combustivel", "valor=eletrico"],
    ["potencia", "101-125", "dim=potencia", "valor=101-125"],
    ["especie", "passageiro", "dim=especie", "valor=passageiro"],
    ["eixos", "2", "dim=eixos", "valor=2"],
    ["restricao", "sem-restricao", "dim=restricao", "valor=sem-restricao"],
  ] as const)(
    "%s=%s → mapa com dim/valor e metrica=pct",
    (campo, valor, dimPart, valorPart) => {
      const e: EstadoPesquisa = {
        ...ESTADO_PESQUISA_PADRAO,
        local: { tipo: "municipio", codigo: "3550308" },
        [campo]: valor,
      };
      const q = buscaMapaDaPesquisa(e, crits(e));
      expect(q).toContain(dimPart);
      expect(q).toContain(valorPart);
      expect(q).toContain("metrica=pct");
      expect(q).toContain("municipio=3550308");
      expect(ponteMapaDaPesquisa(e, crits(e)).modo).toBe("dimensao");
    },
  );

  it("aria-label usa 'perfil da frota' em vez de jargão interno", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "municipio", codigo: "3550308" },
      combustivel: "eletrico",
    };
    const ponte = ponteMapaDaPesquisa(e, crits(e), {
      rotuloLocal: "São Paulo (SP)",
    });
    expect(ponte.modo).toBe("dimensao");
    expect(ponte.ariaLabel).toContain("perfil da frota");
    expect(ponte.ariaLabel).not.toMatch(/dimensão SENATRAN/i);
    expect(lerSrc("ponte-mapa.ts")).not.toContain("dimensão SENATRAN");
  });
});

describe("ponteMapaDaPesquisa — recortes geográficos", () => {
  it("Brasil sem query de foco", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      tipo: "AUTOMOVEL",
    };
    expect(buscaMapaDaPesquisa(e, crits(e))).toBe("?tipo=automovel");
    expect(hashMapaDaPesquisa(e, crits(e))).toBe("#/?tipo=automovel");
  });

  it("região, UF e município", () => {
    expect(
      buscaMapaDaPesquisa(
        { ...ESTADO_PESQUISA_PADRAO, local: { tipo: "regiao", slug: "sul" } },
        [],
      ),
    ).toBe("?regiao=sul");
    expect(
      buscaMapaDaPesquisa(
        { ...ESTADO_PESQUISA_PADRAO, local: { tipo: "uf", uf: "SP" } },
        [],
      ),
    ).toBe("?uf=SP");
    expect(
      buscaMapaDaPesquisa(
        {
          ...ESTADO_PESQUISA_PADRAO,
          local: { tipo: "municipio", codigo: "4106902" },
        },
        [],
      ),
    ).toBe("?municipio=4106902");
  });
});

describe("ponteMapaDaPesquisa — marca/modelo e fallbacks", () => {
  it("marca/modelo com camada no mapa + rótulo focado no local", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      marca: "fiat",
      modelo: "argo",
    };
    const ponte = ponteMapaDaPesquisa(e, crits(e), {
      rotuloLocal: "São Paulo (SP)",
    });
    expect(ponte.modo).toBe("marca-modelo");
    expect(ponte.busca).toContain("marca=fiat");
    expect(ponte.busca).toContain("modelo=argo");
    expect(ponte.busca).toContain("uf=SP");
    expect(ponte.rotulo).toBe("Ver São Paulo (SP) no mapa");
    expect(ponte.ariaLabel).toMatch(/marca ou modelo/i);
  });

  it("ano (sem camada) cai no recorte geográfico com rótulo claro", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "PR" },
      anoFab: 2020,
    };
    const ponte = ponteMapaDaPesquisa(e, crits(e), {
      rotuloLocal: "Paraná (PR)",
    });
    expect(ponte.modo).toBe("local");
    expect(ponte.busca).toBe("?uf=PR");
    expect(ponte.rotulo).toBe("Ver Paraná (PR) no mapa");
    expect(selecaoDoCriterioPesquisa(e, crits(e)[0]!)).toBeNull();
  });

  it("múltiplos critérios: só o local (sem inventar interseção)", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "regiao", slug: "sudeste" },
      tipo: "AUTOMOVEL",
      cor: "preta",
    };
    const ponte = ponteMapaDaPesquisa(e, crits(e), { rotuloLocal: "Sudeste" });
    expect(crits(e).length).toBeGreaterThan(1);
    expect(ponte.modo).toBe("local");
    expect(ponte.busca).toBe("?regiao=sudeste");
    expect(ponte.rotulo).toBe("Ver Sudeste no mapa");
  });

  it("sem filtros no Brasil: mapa padrão", () => {
    const ponte = ponteMapaDaPesquisa(ESTADO_PESQUISA_PADRAO, [], {
      rotuloLocal: "Brasil",
    });
    expect(ponte.modo).toBe("local");
    expect(ponte.busca).toBe("");
    expect(ponte.hash).toBe("#/");
    expect(ponte.rotulo).toBe("Ver no mapa");
  });
});

describe("round-trip com parser do mapa (#/)", () => {
  it("tipo + UF", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      tipo: "MOTOCICLETA",
    };
    const { escrito, lido } = roundTripPonteMapa(e, crits(e), ctx);
    expect(lido.selecao.tipo).toBe(escrito.selecao.tipo);
    expect(lido.selecao.metrica).toBe(escrito.selecao.metrica);
    expect(lido.foco).toEqual(escrito.foco);
  });

  it("dimensão + município", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "municipio", codigo: "3550308" },
      combustivel: "eletrico",
    };
    const { escrito, lido } = roundTripPonteMapa(e, crits(e), ctx);
    expect(lido.selecao.dimensao).toEqual(escrito.selecao.dimensao);
    expect(lido.selecao.metrica).toBe("pct");
    expect(lido.foco).toEqual({ tipo: "municipio", codigo: "3550308" });
  });

  it("marca + região", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "regiao", slug: "sul" },
      marca: "volkswagen",
    };
    const busca = buscaMapaDaPesquisa(e, crits(e));
    const lido = lerEstadoMapa(busca, ctx);
    expect(lido.selecao.veiculo).toEqual({
      marca: "volkswagen",
      modelo: null,
    });
    expect(lido.foco).toEqual({ tipo: "regiao", slug: "sul" });
  });

  it("fallback de ano: seleção padrão + foco", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "PR" },
      anoMod: { de: 2018, ate: 2022 },
    };
    const { estado } = estadoMapaDaPesquisa(e, crits(e));
    const lido = lerEstadoMapa(buscaMapaDaPesquisa(e, crits(e)), ctx);
    expect(lido.selecao.tipo).toBe("TOTAL");
    expect(lido.selecao.veiculo).toBeNull();
    expect(lido.selecao.dimensao).toBeNull();
    expect(lido.foco).toEqual(estado.foco);
  });
});

describe("ponte ranking → mapa", () => {
  it("estados preservam indicador e região", () => {
    const e = {
      ...ESTADO_RANKING_EST,
      tipo: "AUTOMOVEL",
      indicador: "por-mil" as const,
      regiao: "sul",
    };
    const ponte = ponteMapaDoRankingEstados(e);
    expect(ponte.busca).toBe(buscaMapaDoRankingEstados(e));
    expect(ponte.busca).toContain("tipo=automovel");
    expect(ponte.busca).toContain("metrica=por-1000-habitantes");
    expect(ponte.busca).toContain("regiao=sul");
    expect(ponte.rotulo).toBe("Ver no mapa");
    expect(ponte.ariaLabel).toMatch(/ranking/i);
  });

  it("municípios preservam indicador e UF", () => {
    const e = {
      ...ESTADO_RANKING_MUN,
      tipo: "MOTOCICLETA",
      indicador: "tipo-pct" as const,
      uf: "SP",
    };
    const ponte = ponteMapaDoRankingMunicipios(e);
    expect(ponte.busca).toBe(buscaMapaDoRankingMunicipios(e));
    expect(ponte.busca).toContain("tipo=motocicleta");
    expect(ponte.busca).toContain("metrica=pct");
    expect(ponte.busca).toContain("uf=SP");
  });
});

describe("htmlVerNoMapa", () => {
  it("emite link acessível com escape", () => {
    const html = htmlVerNoMapa(
      {
        rotulo: 'Ver "Sul" no mapa',
        ariaLabel: "Ver Sul no mapa <interativo>",
      },
      "/app/?regiao=sul",
      "botao-mais pq-ver-mapa",
    );
    expect(html).toContain('class="botao-mais pq-ver-mapa"');
    expect(html).toContain('href="/app/?regiao=sul"');
    expect(html).toContain("aria-label=");
    expect(html).toContain("&lt;interativo&gt;");
    expect(html).toContain("&quot;Sul&quot;");
  });
});

describe("integração nas páginas", () => {
  it("pesquisa e rankings usam ponte-mapa", () => {
    expect(lerSrc("pagina-pesquisa.ts")).toContain("ponteMapaDaPesquisa");
    expect(lerSrc("pagina-pesquisa.ts")).toContain("htmlVerNoMapa");
    expect(lerSrc("pagina-pesquisa.ts")).toContain("pq-ver-mapa");
    expect(lerSrc("pagina-ranking-estados.ts")).toContain(
      "ponteMapaDoRankingEstados",
    );
    expect(lerSrc("pagina-ranking-municipios.ts")).toContain(
      "ponteMapaDoRankingMunicipios",
    );
  });

  it("CSS esconde o atalho na impressão e garante alvo de toque", () => {
    const css = lerSrc("style.css");
    expect(css).toContain(".pq-ver-mapa");
    expect(css).toMatch(/@media print[\s\S]*\.pq-ver-mapa/);
    expect(css).toMatch(/\.pq-ver-mapa[\s\S]*min-height:\s*44px/);
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*\.pq-ver-mapa/);
  });
});
