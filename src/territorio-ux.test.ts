import { describe, expect, it, vi } from "vitest";
import type { AgregadoLugar } from "./regiao-estado";
import { ordenarTipos } from "./selecao";
import type { Tipo } from "./selecao";
import {
  hashPesquisaBrasil,
  hashPesquisaEstado,
  hashPesquisaRegiao,
  htmlAcoesRapidasBrasil,
  htmlAcoesRapidasEstado,
  htmlAcoesRapidasRegiao,
  htmlBreadcrumbEstado,
  htmlBreadcrumbRegiao,
  htmlCabecalhoBrasil,
  htmlKpisBrasil,
  htmlKpisTerritorio,
  htmlMaisAcoesLugar,
  htmlNavSecoesTerritorio,
  ID_MAIS_ACOES_LUGAR,
  opcoesScrollSecaoTerritorio,
  rolarParaSecaoTerritorio,
  secoesNavTerritorio,
  tipoPredominanteLugar,
} from "./territorio-ux";

const tipos = ordenarTipos([
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "CAMINHAO", rotulo: "Caminhão" },
] as Tipo[]);

const frotaColunas = ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"];

function agregado(
  parcial: Partial<AgregadoLugar> & { colunas: number[] },
): AgregadoLugar {
  return {
    total: parcial.total ?? parcial.colunas[0] ?? 0,
    populacao: parcial.populacao ?? 1000,
    municipios: parcial.municipios ?? 10,
    lista: parcial.lista ?? [],
    colunas: parcial.colunas,
  };
}

describe("hashPesquisa territorial", () => {
  it("Brasil abre #/pesquisa sem local", () => {
    expect(hashPesquisaBrasil()).toBe("#/pesquisa");
  });

  it("região pré-filtra local=regiao:", () => {
    expect(hashPesquisaRegiao("sudeste")).toBe(
      "#/pesquisa?local=regiao%3Asudeste",
    );
  });

  it("estado pré-filtra local=uf: (minúsculo)", () => {
    expect(hashPesquisaEstado("SP")).toBe("#/pesquisa?local=uf%3Asp");
  });
});

describe("breadcrumbs territoriais", () => {
  it("estado: Brasil → Região → Estado (UF)", () => {
    const html = htmlBreadcrumbEstado("SP", "São Paulo");
    expect(html).toContain('aria-label="Você está em"');
    expect(html).toContain('href="#/brasil"');
    expect(html).toContain("Sudeste");
    expect(html).toContain('href="#/regiao/sudeste"');
    expect(html).toContain("São Paulo (SP)");
    expect(html).toContain('aria-current="page"');
    expect(html.indexOf("Brasil")).toBeLessThan(html.indexOf("Sudeste"));
    expect(html.indexOf("Sudeste")).toBeLessThan(html.indexOf("(SP)"));
  });

  it("região: Brasil → Região", () => {
    const html = htmlBreadcrumbRegiao("nordeste", "Nordeste");
    expect(html).toContain('href="#/brasil"');
    expect(html).toContain("Nordeste");
    expect(html).toContain('aria-current="page"');
    expect(html).not.toContain("(SP)");
  });

  it("Brasil: painel nacional com SENATRAN e municípios", () => {
    const html = htmlCabecalhoBrasil("2026-01", 5570);
    expect(html).toContain("Painel nacional");
    expect(html).toContain("SENATRAN");
    expect(html).toContain("Dados de ");
    expect(html).toContain("5.570");
    expect(html).toContain("municípios cobertos");
  });
});

describe("KPIs territoriais", () => {
  it("Brasil: frota, por mil, municípios e tipo predominante", () => {
    const a = agregado({
      colunas: [1000, 600, 300, 100],
      total: 1000,
      populacao: 2000,
      municipios: 5570,
    });
    const html = htmlKpisBrasil(a, frotaColunas, tipos);
    expect(html).toContain("Frota total");
    expect(html).toContain("1.000");
    expect(html).toContain("Veículos por 1.000 hab.");
    expect(html).toContain("Municípios");
    expect(html).toContain("5.570");
    expect(html).toContain("Tipo predominante");
    expect(html).toContain("Automóvel");
  });

  it("região/estado: participação no Brasil e tipo predominante", () => {
    const local = agregado({
      colunas: [200, 50, 120, 30],
      total: 200,
      populacao: 500,
      municipios: 100,
    });
    const br = agregado({
      colunas: [1000, 600, 300, 100],
      total: 1000,
      populacao: 5000,
      municipios: 5570,
    });
    const html = htmlKpisTerritorio(local, br, frotaColunas, tipos);
    expect(html).toContain("Participação no Brasil");
    expect(html).toContain("20,0%");
    expect(html).toContain("Motocicleta");
  });

  it("tipoPredominanteLugar ignora TOTAL", () => {
    expect(
      tipoPredominanteLugar(frotaColunas, [200, 50, 120, 30], tipos),
    ).toEqual({
      coluna: "MOTOCICLETA",
      rotulo: "Motocicleta",
      qtd: 120,
    });
  });
});

describe("ações rápidas territoriais", () => {
  it("Brasil: mapa, pesquisa, comparar, copiar resumo e cartão PNG", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlAcoesRapidasBrasil();
    expect(html).toContain("Ver no mapa");
    expect(html).toContain("Pesquisar neste local");
    expect(html).toContain("#/pesquisa");
    expect(html).not.toContain("local=");
    expect(html).toContain("Comparar");
    expect(html).toContain("#/comparar");
    expect(html).toContain("data-copiar-resumo");
    expect(html).toContain("Copiar resumo");
    expect(html).toContain("data-cartao-imagem");
    expect(html).toContain("Cartão PNG");
    vi.unstubAllGlobals();
  });

  it("estado: Ver no mapa + Rankings + Mais ações (pesquisa/comparar no overflow)", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlAcoesRapidasEstado("SP", "São Paulo", [
      '<button type="button" data-baixar-csv>Baixar CSV</button>',
    ]);
    expect(html).toContain("uf=SP");
    expect(html).toContain("#/pesquisa?local=uf%3Asp");
    expect(html).toContain("Ver no mapa");
    expect(html).toContain(">Rankings</a>");
    expect(html).toContain("#/ranking/municipios?uf=sp");
    expect(html).toContain("Pesquisar neste local");
    expect(html).toContain("Mais ações");
    expect(html).toContain(`popovertarget="${ID_MAIS_ACOES_LUGAR}"`);
    expect(html).toContain("data-lug-mais-acoes");
    expect(html).toContain("#/comparar/estados?itens=SP");
    expect(html).toContain("Carros exclusivos em SP");
    expect(html).toContain("#/exclusivos?uf=sp");
    expect(html).toContain('data-favorito-id="estado:SP"');
    expect(html).toContain("Favoritar");
    expect(html).toContain("data-cartao-imagem");
    expect(html).toContain("data-copiar-resumo");
    expect(html).toContain("data-baixar-csv");
    expect(html).toContain("Baixar cartão PNG");
    expect(html).toContain(
      'aria-label="Baixar cartão PNG 1200×630 de São Paulo"',
    );
    // Primárias: mapa + rankings; pesquisa/comparar ficam no overflow.
    expect(html).toMatch(
      /mun-acao-destaque[^>]*>Ver no mapa<\/a>\s*<a class="mun-acao"[^>]*>Rankings<\/a>/,
    );
    expect(html).not.toMatch(
      /mun-acoes-rapidas[^>]*>[\s\S]*mun-acao[^>]*>Comparar/,
    );
    expect(html).not.toMatch(
      /mun-acoes-rapidas[^>]*>[\s\S]*mun-acao[^>]*>Pesquisar neste local/,
    );
    vi.unstubAllGlobals();
  });

  it("região: Ver no mapa + Rankings + Mais ações (pesquisa/comparar no overflow)", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlAcoesRapidasRegiao("sul", "Sul");
    expect(html).toContain("regiao=sul");
    expect(html).toContain("#/pesquisa?local=regiao%3Asul");
    expect(html).toContain("Ver no mapa");
    expect(html).toContain(">Rankings</a>");
    expect(html).toContain("#/ranking/municipios?regiao=sul");
    expect(html).toContain("Pesquisar neste local");
    expect(html).toContain("Mais ações");
    expect(html).toContain("#/comparar/regioes?itens=sul");
    expect(html).toContain('data-favorito-id="regiao:sul"');
    expect(html).toContain("data-cartao-imagem");
    expect(html).toContain("Baixar cartão PNG");
    expect(html).toContain(
      'aria-label="Baixar cartão PNG 1200×630 da Região Sul"',
    );
    expect(html).toMatch(
      /mun-acao-destaque[^>]*>Ver no mapa<\/a>\s*<a class="mun-acao"[^>]*>Rankings<\/a>/,
    );
    vi.unstubAllGlobals();
  });

  it("htmlMaisAcoesLugar omite menu vazio e empacota itens", () => {
    expect(htmlMaisAcoesLugar([])).toBe("");
    expect(htmlMaisAcoesLugar(["", "  "])).toBe("");
    const html = htmlMaisAcoesLugar([
      '<a href="#/x">Item</a>',
      '<button type="button">Outro</button>',
    ]);
    expect(html).toContain("Mais ações");
    expect(html).toContain('popover="auto"');
    expect(html).toContain("lug-mais-acoes-item");
    expect(html).toContain('href="#/x"');
    expect(html).toContain("Outro");
  });
});

describe("navegação rápida por seções (território)", () => {
  it("lista as seções esperadas para Brasil", () => {
    expect(secoesNavTerritorio("brasil").map((s) => s.rotulo)).toEqual([
      "Visão geral",
      "Tipos de veículo",
      "Cor e combustível",
      "Ano e potência",
      "Marcas e modelos",
      "Municípios / Estados",
      "Evolução",
    ]);
  });

  it("estado usa rótulo Municípios (sem Estados)", () => {
    expect(
      secoesNavTerritorio("estado").find((s) => s.id === "lug-municipios")
        ?.rotulo,
    ).toBe("Municípios");
  });

  it("renderiza botões (não âncoras href=#) para não alterar o hash SPA", () => {
    const html = htmlNavSecoesTerritorio("regiao");
    expect(html).toContain('aria-label="Seções desta página"');
    expect(html).toContain('data-lug-secao="lug-visao"');
    expect(html).toContain('data-lug-secao="lug-tipos"');
    expect(html).toContain('data-lug-secao="lug-cor-combustivel"');
    expect(html).toContain('data-lug-secao="lug-ano-potencia"');
    expect(html).toContain('data-lug-secao="lug-marcas"');
    expect(html).toContain('data-lug-secao="lug-municipios"');
    expect(html).toContain('data-lug-secao="lug-evolucao"');
    expect(html).not.toMatch(/href\s*=\s*["']#lug-/);
    expect(html).toContain('type="button"');
  });

  it("rolarParaSecaoTerritorio usa scrollIntoView e não muda location.hash", () => {
    const hashAntes = "#/estado/sp";
    const loc = { pathname: "/", search: "", hash: hashAntes };
    vi.stubGlobal("window", { location: loc });
    const scrollIntoView = vi.fn();
    const alvo = {
      id: "lug-tipos",
      scrollIntoView,
      parentElement: null,
    } as unknown as HTMLElement;
    const container = {
      querySelector: (sel: string) => (sel === "#lug-tipos" ? alvo : null),
    } as unknown as ParentNode;

    expect(rolarParaSecaoTerritorio(container, "lug-tipos", false)).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith(
      opcoesScrollSecaoTerritorio(false),
    );
    expect(loc.hash).toBe(hashAntes);

    expect(rolarParaSecaoTerritorio(container, "lug-tipos", true)).toBe(true);
    expect(scrollIntoView).toHaveBeenLastCalledWith(
      opcoesScrollSecaoTerritorio(true),
    );
    expect(opcoesScrollSecaoTerritorio(true).behavior).toBe("auto");
    expect(opcoesScrollSecaoTerritorio(false).behavior).toBe("smooth");
    expect(loc.hash).toBe(hashAntes);

    expect(rolarParaSecaoTerritorio(container, "evil", false)).toBe(false);
    vi.unstubAllGlobals();
  });

  it("rolarParaSecaoTerritorio abre <details> ancestrais antes de rolar", () => {
    const scrollIntoView = vi.fn();
    const painel = {
      tagName: "DETAILS",
      open: false,
      parentElement: null,
    };
    const alvo = {
      id: "lug-cor-combustivel",
      tagName: "DIV",
      scrollIntoView,
      parentElement: painel,
    } as unknown as HTMLElement;
    const container = {
      querySelector: (sel: string) =>
        sel === "#lug-cor-combustivel" ? alvo : null,
    } as unknown as ParentNode;

    expect(
      rolarParaSecaoTerritorio(container, "lug-cor-combustivel", true),
    ).toBe(true);
    expect(painel.open).toBe(true);
    expect(scrollIntoView).toHaveBeenCalled();
  });
});
