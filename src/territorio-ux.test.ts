import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import type { AgregadoLugar } from "./regiao-estado";
import { ordenarTipos } from "./selecao";
import type { Tipo } from "./selecao";
import {
  ARIA_BREADCRUMB_LUGAR,
  ARIA_DESCOBERTA_ESTADO,
  ARIA_DESCOBERTA_REGIAO,
  atalhosDescobertaEstado,
  atalhosDescobertaRegiao,
  CLASSE_ORIENTACAO_LUGAR,
  HASH_COMPARAR_ESTADOS_DESCOBERTA,
  HASH_COMPARAR_REGIOES_DESCOBERTA,
  HASH_INICIO_TERRITORIO,
  HASH_RANKING_ESTADOS_DESCOBERTA,
  HASH_RANKING_MUNICIPIOS_DESCOBERTA,
  hashExclusivosRegiaoLugar,
  hashExclusivosUfLugar,
  hashPesquisaBrasil,
  hashPesquisaEstado,
  hashPesquisaRegiao,
  htmlAcoesRapidasBrasil,
  htmlAcoesRapidasEstado,
  htmlAcoesRapidasRegiao,
  htmlBreadcrumbEstado,
  htmlBreadcrumbRegiao,
  htmlCabecalhoBrasil,
  htmlDescobertaEstado,
  htmlDescobertaRegiao,
  htmlKpisBrasil,
  htmlKpisTerritorio,
  htmlMaisAcoesLugar,
  htmlNavSecoesTerritorio,
  htmlOrientacaoEstado,
  htmlOrientacaoRegiao,
  ID_LUG_DESCOBERTA,
  ID_MAIS_ACOES_LUGAR,
  ligarNavSecoesTerritorio,
  marcarPillSecaoTerritorio,
  opcoesScrollSecaoTerritorio,
  rolarParaSecaoTerritorio,
  secoesNavTerritorio,
  tipoPredominanteLugar,
} from "./territorio-ux";

const cssModerno = () =>
  readFileSync(
    new URL("./territorio-nav-pills-moderno.css", import.meta.url),
    "utf8",
  );
const cssUxModerno = () =>
  readFileSync(new URL("./territorio-ux-moderno.css", import.meta.url), "utf8");
const moduloUx = () =>
  readFileSync(new URL("./territorio-ux.ts", import.meta.url), "utf8");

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
  it("estado: Início › Brasil › Região › Estado (UF) com links reais", () => {
    const html = htmlBreadcrumbEstado("SP", "São Paulo");
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_LUGAR}"`);
    expect(html).toContain(`href="${HASH_INICIO_TERRITORIO}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain('href="#/brasil"');
    expect(html).toContain(">Brasil</a>");
    expect(html).toContain("Sudeste");
    expect(html).toContain('href="#/regiao/sudeste"');
    expect(html).toContain("São Paulo (SP)");
    expect(html).toContain('href="#/estado/SP"');
    expect(html).toContain('aria-current="page"');
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Brasil"));
    expect(html.indexOf("Brasil")).toBeLessThan(html.indexOf("Sudeste"));
    expect(html.indexOf("Sudeste")).toBeLessThan(html.indexOf("(SP)"));
    // Início / Brasil / Região sem aria-current (volta com 1 clique).
    expect(html).toMatch(
      new RegExp(`href="${HASH_INICIO_TERRITORIO}"(?![^>]*aria-current)`),
    );
    expect(html).toMatch(/href="#\/brasil"(?![^>]*aria-current)/);
    expect(html).toMatch(/href="#\/regiao\/sudeste"(?![^>]*aria-current)/);
    // Sem tema: estado é a página atual (sem segmento temático).
    expect(html).toMatch(
      /href="#\/estado\/SP"[^>]*aria-current="page"[^>]*>São Paulo \(SP\)<\/a>/,
    );
    expect(html).not.toContain(">Marcas</a>");
    expect(html).not.toContain(">Combustível</a>");
  });

  it("estado com tema: Estado vira link e tema fecha com aria-current", () => {
    const html = htmlBreadcrumbEstado("SP", "São Paulo", "marcas");
    expect(html).toContain('href="#/estado/SP"');
    expect(html).toContain(">São Paulo (SP)</a>");
    expect(html).toMatch(/href="#\/estado\/SP"(?![^>]*aria-current)/);
    expect(html).toContain('href="#/estado/SP/marcas"');
    expect(html).toContain(">Marcas</a>");
    expect(html).toMatch(
      /href="#\/estado\/SP\/marcas"[^>]*aria-current="page"[^>]*>Marcas<\/a>/,
    );
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html.indexOf("(SP)")).toBeLessThan(html.indexOf(">Marcas</a>"));
  });

  it("estado com tema: rótulos pt-BR alinhados ao SEO para todos os temas", () => {
    const casos = [
      ["combustivel", "Combustível"],
      ["cores", "Cores"],
      ["ano-fabricacao", "Ano de fabricação"],
      ["tipos-de-veiculos", "Tipos de veículo"],
      ["marcas", "Marcas"],
      ["modelos", "Modelos"],
      ["exclusivos", "Exclusivos"],
      ["historico", "Histórico"],
    ] as const;
    for (const [tema, rotulo] of casos) {
      const html = htmlBreadcrumbEstado("RJ", "Rio de Janeiro", tema);
      expect(html).toContain(`href="#/estado/RJ/${tema}"`);
      expect(html).toContain(`>${rotulo}</a>`);
      expect(html).toMatch(
        new RegExp(
          `href="#/estado/RJ/${tema}"[^>]*aria-current="page"[^>]*>${rotulo}</a>`,
        ),
      );
      expect(html).toMatch(/href="#\/estado\/RJ"(?![^>]*aria-current)/);
      expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    }
  });

  it("região: Início › Brasil › Região", () => {
    const html = htmlBreadcrumbRegiao("nordeste", "Nordeste");
    expect(html).toContain(`href="${HASH_INICIO_TERRITORIO}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain('href="#/brasil"');
    expect(html).toContain(">Brasil</a>");
    expect(html).toContain("Nordeste");
    expect(html).toContain('href="#/regiao/nordeste"');
    expect(html).toContain('aria-current="page"');
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).not.toContain("(SP)");
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Brasil"));
    expect(html.indexOf("Brasil")).toBeLessThan(html.indexOf("Nordeste"));
    expect(html).toMatch(
      /href="#\/regiao\/nordeste"[^>]*aria-current="page"[^>]*>Nordeste<\/a>/,
    );
    expect(html).not.toContain(">Modelos</a>");
  });

  it("região com tema: Região vira link e tema fecha com aria-current", () => {
    const html = htmlBreadcrumbRegiao("sudeste", "Sudeste", "combustivel");
    expect(html).toContain('href="#/regiao/sudeste"');
    expect(html).toContain(">Sudeste</a>");
    expect(html).toMatch(/href="#\/regiao\/sudeste"(?![^>]*aria-current)/);
    expect(html).toContain('href="#/regiao/sudeste/combustivel"');
    expect(html).toContain(">Combustível</a>");
    expect(html).toMatch(
      /href="#\/regiao\/sudeste\/combustivel"[^>]*aria-current="page"[^>]*>Combustível<\/a>/,
    );
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html.indexOf(">Sudeste</a>")).toBeLessThan(
      html.indexOf(">Combustível</a>"),
    );
  });

  it("região com tema: rótulos pt-BR alinhados ao SEO para todos os temas", () => {
    const casos = [
      ["combustivel", "Combustível"],
      ["cores", "Cores"],
      ["ano-fabricacao", "Ano de fabricação"],
      ["tipos-de-veiculos", "Tipos de veículo"],
      ["marcas", "Marcas"],
      ["modelos", "Modelos"],
      ["exclusivos", "Exclusivos"],
      ["historico", "Histórico"],
    ] as const;
    for (const [tema, rotulo] of casos) {
      const html = htmlBreadcrumbRegiao("sul", "Sul", tema);
      expect(html).toContain(`href="#/regiao/sul/${tema}"`);
      expect(html).toContain(`>${rotulo}</a>`);
      expect(html).toMatch(
        new RegExp(
          `href="#/regiao/sul/${tema}"[^>]*aria-current="page"[^>]*>${rotulo}</a>`,
        ),
      );
      expect(html).toMatch(/href="#\/regiao\/sul"(?![^>]*aria-current)/);
      expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    }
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

describe("descoberta Explorar (estado / região)", () => {
  it("hashes de exclusivos separam carros × motos por UF e região", () => {
    expect(hashExclusivosUfLugar("SP", "carros")).toBe("#/exclusivos?uf=sp");
    expect(hashExclusivosUfLugar("SP", "motos")).toBe(
      "#/exclusivos?cat=motos-exclusivas&uf=sp",
    );
    expect(hashExclusivosRegiaoLugar("sul", "carros")).toBe(
      "#/exclusivos?regiao=sul",
    );
    expect(hashExclusivosRegiaoLugar("sul", "motos")).toBe(
      "#/exclusivos?cat=motos-exclusivas&regiao=sul",
    );
    expect(hashExclusivosUfLugar("SP", "carros")).not.toContain(
      "motos-exclusivas",
    );
    expect(hashExclusivosUfLugar("SP", "motos")).toContain("motos-exclusivas");
    expect(hashExclusivosRegiaoLugar("sul", "carros")).not.toContain(
      "motos-exclusivas",
    );
    expect(hashExclusivosRegiaoLugar("sul", "motos")).toContain(
      "motos-exclusivas",
    );
  });

  it("estado: atalhos com comparar, rankings e exclusivos separados", () => {
    const atalhos = atalhosDescobertaEstado("SP");
    expect(atalhos.map((a) => a.rotulo)).toEqual([
      "Comparar este estado",
      "Ranking de cidades",
      "Ranking de estados",
      "Carros exclusivos",
      "Motos exclusivas",
    ]);
    expect(atalhos.map((a) => a.href)).toEqual([
      HASH_COMPARAR_ESTADOS_DESCOBERTA,
      HASH_RANKING_MUNICIPIOS_DESCOBERTA,
      HASH_RANKING_ESTADOS_DESCOBERTA,
      "#/exclusivos?uf=sp",
      "#/exclusivos?cat=motos-exclusivas&uf=sp",
    ]);
    const html = htmlDescobertaEstado("SP");
    expect(html).toContain(`id="${ID_LUG_DESCOBERTA}"`);
    expect(html).toContain(`aria-label="${ARIA_DESCOBERTA_ESTADO}"`);
    expect(html).toContain(">Explorar</span>");
    expect(html).toContain('href="#/comparar/estados"');
    expect(html).toContain('href="#/ranking/municipios"');
    expect(html).toContain('href="#/ranking/estados"');
    expect(html).toContain('href="#/exclusivos?uf=sp"');
    expect(html).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;uf=sp"',
    );
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    const iCarros = html.indexOf('href="#/exclusivos?uf=sp"');
    const iMotos = html.indexOf(
      'href="#/exclusivos?cat=motos-exclusivas&amp;uf=sp"',
    );
    expect(iCarros).toBeGreaterThan(-1);
    expect(iMotos).toBeGreaterThan(iCarros);
    // Strict: link de carros nunca carrega cat=motos-exclusivas.
    expect(html).toMatch(
      /href="#\/exclusivos\?uf=sp"(?![^>]*motos-exclusivas)/,
    );
  });

  it("região: atalhos com comparar, rankings e exclusivos separados", () => {
    const atalhos = atalhosDescobertaRegiao("nordeste");
    expect(atalhos.map((a) => a.rotulo)).toEqual([
      "Comparar esta região",
      "Ranking de cidades",
      "Ranking de estados",
      "Carros exclusivos",
      "Motos exclusivas",
    ]);
    expect(atalhos.map((a) => a.href)).toEqual([
      HASH_COMPARAR_REGIOES_DESCOBERTA,
      HASH_RANKING_MUNICIPIOS_DESCOBERTA,
      HASH_RANKING_ESTADOS_DESCOBERTA,
      "#/exclusivos?regiao=nordeste",
      "#/exclusivos?cat=motos-exclusivas&regiao=nordeste",
    ]);
    const html = htmlDescobertaRegiao("nordeste");
    expect(html).toContain(`aria-label="${ARIA_DESCOBERTA_REGIAO}"`);
    expect(html).toContain(">Explorar</span>");
    expect(html).toContain('href="#/comparar/regioes"');
    expect(html).toContain('href="#/ranking/municipios"');
    expect(html).toContain('href="#/ranking/estados"');
    expect(html).toContain('href="#/exclusivos?regiao=nordeste"');
    expect(html).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;regiao=nordeste"',
    );
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).not.toContain("?uf=");
  });

  it("orientação junta breadcrumb + descoberta sem misturar carros/motos", () => {
    const est = htmlOrientacaoEstado("PR", "Paraná");
    expect(est).toContain(`class="${CLASSE_ORIENTACAO_LUGAR}"`);
    expect(est).toContain(htmlBreadcrumbEstado("PR", "Paraná"));
    expect(est).toContain(htmlDescobertaEstado("PR"));
    expect(est).toContain(">Início</a>");
    expect(est).toContain('href="#/regiao/sul"');
    expect(est).toContain("Carros exclusivos");
    expect(est).toContain("Motos exclusivas");
    expect(est).toContain("#/exclusivos?uf=pr");
    expect(est).toContain("motos-exclusivas&amp;uf=pr");

    const reg = htmlOrientacaoRegiao("sul", "Sul");
    expect(reg).toContain(`class="${CLASSE_ORIENTACAO_LUGAR}"`);
    expect(reg).toContain(htmlBreadcrumbRegiao("sul", "Sul"));
    expect(reg).toContain(htmlDescobertaRegiao("sul"));
    expect(reg).toContain(">Início</a>");
    expect(reg).toContain("#/exclusivos?regiao=sul");
    expect(reg).toContain("motos-exclusivas&amp;regiao=sul");
  });

  it("orientação com tema propaga o segmento temático no breadcrumb", () => {
    const est = htmlOrientacaoEstado("PR", "Paraná", "cores");
    expect(est).toContain(htmlBreadcrumbEstado("PR", "Paraná", "cores"));
    expect(est).toContain('href="#/estado/PR/cores"');
    expect(est).toContain(">Cores</a>");

    const reg = htmlOrientacaoRegiao("sul", "Sul", "modelos");
    expect(reg).toContain(htmlBreadcrumbRegiao("sul", "Sul", "modelos"));
    expect(reg).toContain('href="#/regiao/sul/modelos"');
    expect(reg).toContain(">Modelos</a>");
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
    expect(html).toContain('class="mun-kpi mun-kpi--frota"');
    expect(html).toContain('class="mun-kpi mun-kpi--participacao"');
    expect(html).toContain('class="mun-kpi-valor"');
    expect(html).toContain('class="mun-kpi-contexto"');
    expect(html).toContain("da frota nacional");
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
    expect(html).toContain('class="lug-mais-acoes lug-ux-moderno"');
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

  it("estado usa rótulo Municípios (sem Estados) e atalho Exclusivos", () => {
    expect(secoesNavTerritorio("estado").map((s) => s.rotulo)).toEqual([
      "Visão geral",
      "Tipos de veículo",
      "Cor e combustível",
      "Ano e potência",
      "Marcas e modelos",
      "Exclusivos",
      "Municípios",
      "Evolução",
    ]);
    expect(
      secoesNavTerritorio("estado").find((s) => s.id === "lug-municipios")
        ?.rotulo,
    ).toBe("Municípios");
    expect(
      secoesNavTerritorio("estado").find((s) => s.id === "exclusivos-estado")
        ?.rotulo,
    ).toBe("Exclusivos");
  });

  it("região inclui atalho Exclusivos (não Brasil)", () => {
    expect(secoesNavTerritorio("regiao").map((s) => s.rotulo)).toContain(
      "Exclusivos",
    );
    expect(
      secoesNavTerritorio("regiao").find((s) => s.id === "exclusivos-regiao")
        ?.rotulo,
    ).toBe("Exclusivos");
    expect(
      secoesNavTerritorio("brasil").some((s) => s.rotulo === "Exclusivos"),
    ).toBe(false);
  });

  it("renderiza botões com aria-pressed (não âncoras href=#) para o hash SPA", () => {
    const html = htmlNavSecoesTerritorio("regiao");
    expect(html).toContain('aria-label="Seções desta página"');
    expect(html).toContain(
      'class="mun-nav-secoes lug-nav-secoes lug-ux-moderno"',
    );
    expect(html).toContain('data-lug-secao="lug-visao"');
    expect(html).toContain('data-lug-secao="lug-tipos"');
    expect(html).toContain('data-lug-secao="lug-cor-combustivel"');
    expect(html).toContain('data-lug-secao="lug-ano-potencia"');
    expect(html).toContain('data-lug-secao="lug-marcas"');
    expect(html).toContain('data-lug-secao="exclusivos-regiao"');
    expect(html).toContain('data-lug-secao="lug-municipios"');
    expect(html).toContain('data-lug-secao="lug-evolucao"');
    expect(html).not.toMatch(/href\s*=\s*["']#lug-/);
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-pressed="false"');
    expect(html.match(/aria-pressed="false"/g)?.length).toBe(
      secoesNavTerritorio("regiao").length,
    );
    expect(html).not.toContain('aria-current="page"');
  });

  it("marcarPillSecaoTerritorio liga só a seção pedida com aria-pressed", () => {
    const attrs = new Map<string, Map<string, string>>();
    const mk = (id: string) => {
      const m = new Map<string, string>([["aria-pressed", "false"]]);
      attrs.set(id, m);
      return {
        getAttribute: (n: string) =>
          n === "data-lug-secao" ? id : (m.get(n) ?? null),
        setAttribute: (n: string, v: string) => void m.set(n, v),
      };
    };
    const pills = [mk("lug-visao"), mk("lug-tipos"), mk("lug-marcas")];
    const nav = {
      querySelectorAll: () => pills,
    } as unknown as ParentNode;

    marcarPillSecaoTerritorio(nav, "lug-tipos");
    expect(attrs.get("lug-visao")!.get("aria-pressed")).toBe("false");
    expect(attrs.get("lug-tipos")!.get("aria-pressed")).toBe("true");
    expect(attrs.get("lug-marcas")!.get("aria-pressed")).toBe("false");
  });

  it("ligarNavSecoesTerritorio atualiza aria-pressed e rola até a seção", () => {
    const hashAntes = "#/estado/sp";
    const loc = { pathname: "/", search: "", hash: hashAntes };
    vi.stubGlobal("window", { location: loc });

    const scrollIntoView = vi.fn();
    const alvo = {
      id: "lug-tipos",
      tagName: "DIV",
      scrollIntoView,
      parentElement: null,
    } as unknown as HTMLElement;

    const pressed = new Map<string, string>();
    const btnTipos = {
      getAttribute: (n: string) =>
        n === "data-lug-secao"
          ? "lug-tipos"
          : (pressed.get("lug-tipos") ?? "false"),
      setAttribute: (n: string, v: string) => {
        if (n === "aria-pressed") pressed.set("lug-tipos", v);
      },
      closest: (sel: string) => (sel === "[data-lug-secao]" ? btnTipos : null),
    };
    const btnVisao = {
      getAttribute: (n: string) =>
        n === "data-lug-secao"
          ? "lug-visao"
          : (pressed.get("lug-visao") ?? "false"),
      setAttribute: (n: string, v: string) => {
        if (n === "aria-pressed") pressed.set("lug-visao", v);
      },
    };
    pressed.set("lug-tipos", "false");
    pressed.set("lug-visao", "false");

    let handler: ((ev: { target: unknown }) => void) | null = null;
    const nav = {
      addEventListener: (
        _ev: string,
        fn: (ev: { target: unknown }) => void,
      ) => {
        handler = fn;
      },
      querySelectorAll: () => [btnVisao, btnTipos],
    };
    const container = {
      querySelector: (sel: string) => {
        if (sel === ".mun-nav-secoes") return nav;
        if (sel === "#lug-tipos") return alvo;
        return null;
      },
    } as unknown as HTMLElement;

    ligarNavSecoesTerritorio(container);
    expect(handler).toBeTruthy();
    handler!({ target: btnTipos });

    expect(pressed.get("lug-tipos")).toBe("true");
    expect(pressed.get("lug-visao")).toBe("false");
    expect(scrollIntoView).toHaveBeenCalled();
    expect(loc.hash).toBe(hashAntes);
    vi.unstubAllGlobals();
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

  it("atalho Exclusivos abre o painel pai e rola até #exclusivos-estado", () => {
    const scrollIntoView = vi.fn();
    const painel = {
      tagName: "DETAILS",
      open: false,
      parentElement: null,
    };
    const alvo = {
      id: "exclusivos-estado",
      tagName: "SECTION",
      scrollIntoView,
      parentElement: painel,
    } as unknown as HTMLElement;
    const container = {
      querySelector: (sel: string) =>
        sel === "#exclusivos-estado" ? alvo : null,
    } as unknown as ParentNode;

    expect(
      rolarParaSecaoTerritorio(container, "exclusivos-estado", false),
    ).toBe(true);
    expect(painel.open).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith(
      opcoesScrollSecaoTerritorio(false),
    );
  });

  it("atalho Exclusivos abre o painel pai e rola até #exclusivos-regiao", () => {
    const scrollIntoView = vi.fn();
    const painel = {
      tagName: "DETAILS",
      open: false,
      parentElement: null,
    };
    const alvo = {
      id: "exclusivos-regiao",
      tagName: "SECTION",
      scrollIntoView,
      parentElement: painel,
    } as unknown as HTMLElement;
    const container = {
      querySelector: (sel: string) =>
        sel === "#exclusivos-regiao" ? alvo : null,
    } as unknown as ParentNode;

    expect(rolarParaSecaoTerritorio(container, "exclusivos-regiao", true)).toBe(
      true,
    );
    expect(painel.open).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith(
      opcoesScrollSecaoTerritorio(true),
    );
  });
});

describe("CSS moderno das pills de seção (territorio-ux)", () => {
  it("territorio-ux importa o CSS dedicado das pills e o UX moderno", () => {
    expect(moduloUx()).toContain('import "./territorio-nav-pills-moderno.css"');
    expect(moduloUx()).toContain('import "./territorio-ux-moderno.css"');
  });

  it("cobre aria-pressed, dark, sticky blur, mobile 360–768, focus-visible, motion e print", () => {
    const texto = cssModerno();
    expect(texto).toMatch(
      /\.lug-nav-secoes \.mun-nav-pill\[aria-pressed="true"\]/,
    );
    expect(texto).toMatch(/data-tema="escuro"/);
    expect(texto).toMatch(
      /html\[data-tema="escuro"\][\s\S]*?\.mun-nav-pill\[aria-pressed="true"\]/,
    );
    expect(texto).toMatch(
      /\.lug-nav-secoes \{[\s\S]*?position:\s*sticky[\s\S]*?backdrop-filter:\s*blur/,
    );
    expect(texto).toMatch(/@media \(max-width: 768px\)/);
    expect(texto).toMatch(
      /@media \(max-width: 768px\)[\s\S]*?\.lug-nav-secoes[\s\S]*?overflow-x:\s*hidden/,
    );
    expect(texto).toMatch(/@media \(max-width: 360px\)/);
    expect(texto).toMatch(
      /@media \(max-width: 360px\)[\s\S]*?\.lug-nav-secoes[\s\S]*?overflow-x:\s*hidden/,
    );
    expect(texto).toMatch(
      /\.lug-nav-secoes \.mun-nav-pill:focus-visible \{[\s\S]*?outline:\s*2px solid/,
    );
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.lug-nav-secoes \.mun-nav-pill[\s\S]*?transition:\s*none/,
    );
    expect(texto).toMatch(
      /@media print[\s\S]*?\.lug-nav-secoes[\s\S]*?display:\s*none !important/,
    );
  });

  it("territorio-ux-moderno reforça tabular-nums, 44px, escuro e print", () => {
    const texto = cssUxModerno();
    expect(texto).toContain(".lug-bench.lug-ux-moderno");
    expect(texto).toContain("font-variant-numeric: tabular-nums");
    expect(texto).toContain("min-height: 44px");
    expect(texto).toContain('data-tema="escuro"');
    expect(texto).toContain("@media (max-width: 360px)");
    expect(texto).toContain("@media (prefers-reduced-motion: reduce)");
    expect(texto).toMatch(
      /@media print[\s\S]*\.lug-mais-acoes\.lug-ux-moderno[\s\S]*display:\s*none !important/s,
    );
  });
});
