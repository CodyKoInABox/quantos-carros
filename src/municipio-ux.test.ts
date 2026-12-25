import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { lerComModeloDoHash } from "./dados-mm";
import type { Dados } from "./dados";
import {
  ARIA_BREADCRUMB_MUNICIPIO,
  ARIA_DESCOBERTA_MUNICIPIO,
  atalhoCompararComMinhaCidade,
  atalhosDescobertaMunicipio,
  CHAVE_MINHA_CIDADE_MUNICIPIO,
  CLASSE_ORIENTACAO_MUNICIPIO,
  HASH_COMPARAR_CIDADE_DESCOBERTA,
  HASH_INICIO_MUNICIPIO,
  hashPesquisaMunicipio,
  htmlAcoesRapidasMunicipio,
  htmlBlocoRecolhivelMunicipio,
  htmlBreadcrumbMunicipio,
  htmlCompararComMinhaCidade,
  htmlDescobertaMunicipio,
  htmlKpisMunicipio,
  htmlMaisAcoesMunicipio,
  htmlNavSecoesMunicipio,
  htmlOrientacaoMunicipio,
  ID_MUN_DESCOBERTA,
  idSecaoTemaMunicipio,
  opcoesScrollSecaoMunicipio,
  rolarParaSecaoMunicipio,
  rolarParaTemaMunicipioSeHouver,
  rolarTemaMunicipioAposPreenchimento,
  SECOES_NAV_MUNICIPIO,
  temaMunicipioAguardaDimensoes,
  temaRotaMunicipio,
  tipoPredominanteMunicipio,
} from "./municipio";
import { lerRota } from "./rotas";
import { hashExclusivosMunicipio } from "./municipio-exclusivos";
import { CHAVE_MINHA_CIDADE } from "./minha-cidade";

function armazem(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k: string) => (k in dados ? dados[k]! : null),
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
    removeItem: (k: string) => {
      delete dados[k];
    },
  };
}
import { ehRotaMunicipioMm, hashMmMun } from "./municipio-mm";
import {
  secaoDimensoesPlaceholder,
  secaoAnosPlaceholder,
} from "./municipio-dim";
import { secaoEvolucaoPlaceholder } from "./municipio-historico";
import { secaoMarcasModelosPlaceholder } from "./municipio-mm";
import { ordenarTipos } from "./selecao";

const dados = {
  meta: {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo" },
    populacao: { ano: 2024 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
      { coluna: "CAMINHAO", rotulo: "Caminhão" },
    ],
    senatran: { url: "", modificado_em: null },
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
  },
  frota: {
    mes: "2026-01",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"],
    municipios: {
      "3550308": [500, 300, 150, 50],
      "3509502": [200, 80, 100, 20],
    },
  },
} as unknown as Dados;

const tipos = ordenarTipos(dados.meta.tipos);

describe("hashPesquisaMunicipio", () => {
  it("gera #/pesquisa pré-filtrada para o município", () => {
    expect(hashPesquisaMunicipio("3550308")).toBe(
      "#/pesquisa?local=municipio%3A3550308",
    );
  });

  it("ignora código inválido", () => {
    expect(hashPesquisaMunicipio("abc")).toBe("#/pesquisa");
  });
});

describe("hero: breadcrumbs, KPIs e ações rápidas", () => {
  it("breadcrumb Início › Brasil › Região › Estado › Cidade com links reais", () => {
    const html = htmlBreadcrumbMunicipio(dados, "3550308");
    expect(html).toContain(`aria-label="${ARIA_BREADCRUMB_MUNICIPIO}"`);
    expect(html).toContain("data-mun-breadcrumb");
    expect(html).toContain(`href="${HASH_INICIO_MUNICIPIO}"`);
    expect(html).toContain(">Início</a>");
    expect(html).toContain('href="#/brasil"');
    expect(html).toContain(">Brasil</a>");
    expect(html).toContain("Sudeste");
    expect(html).toContain('href="#/regiao/sudeste"');
    expect(html).toContain("São Paulo (SP)");
    expect(html).toContain('href="#/estado/SP"');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(">São Paulo</a>");
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).not.toContain("Combustível");
    expect(html).not.toContain("Exclusivos");
    expect(html.indexOf("Início")).toBeLessThan(html.indexOf("Brasil"));
    expect(html.indexOf("Brasil")).toBeLessThan(html.indexOf("Sudeste"));
    expect(html.indexOf("Sudeste")).toBeLessThan(html.indexOf("(SP)"));
    expect(html.indexOf("(SP)")).toBeLessThan(
      html.indexOf('aria-current="page"'),
    );
    // Início / Brasil / Região / Estado sem aria-current (volta com 1 clique).
    expect(html).toMatch(
      new RegExp(`href="${HASH_INICIO_MUNICIPIO}"(?![^>]*aria-current)`),
    );
    expect(html).toMatch(/href="#\/brasil"(?![^>]*aria-current)/);
    expect(html).toMatch(/href="#\/regiao\/sudeste"(?![^>]*aria-current)/);
    expect(html).toMatch(/href="#\/estado\/SP"(?![^>]*aria-current)/);
  });

  it("breadcrumb com tema: cidade vira link e folha é o tema", () => {
    const html = htmlBreadcrumbMunicipio(dados, "3550308", "combustivel");
    expect(html).toContain(">São Paulo</a>");
    expect(html).toContain('href="#/municipio/3550308-sao-paulo"');
    expect(html).toContain('href="#/municipio/3550308/combustivel"');
    expect(html).toContain(">Combustível</a>");
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    // Cidade sem aria-current (volta ao hub com 1 clique).
    expect(html).toMatch(
      /href="#\/municipio\/3550308-sao-paulo"(?![^>]*aria-current)/,
    );
    expect(html).toMatch(
      /href="#\/municipio\/3550308\/combustivel"[^>]*aria-current="page"/,
    );
    expect(html.indexOf("São Paulo")).toBeLessThan(html.indexOf("Combustível"));
  });

  it("todos os temas municipais têm rótulo e aria-current", () => {
    const casos = [
      ["exclusivos", "Exclusivos"],
      ["marcas", "Marcas"],
      ["modelos", "Modelos"],
      ["combustivel", "Combustível"],
      ["cores", "Cores"],
      ["ano-fabricacao", "Ano de fabricação"],
      ["tipos-de-veiculos", "Tipos de veículo"],
      ["historico", "Histórico"],
    ] as const;
    for (const [tema, rotulo] of casos) {
      const html = htmlBreadcrumbMunicipio(dados, "3550308", tema);
      expect(html).toContain(`href="#/municipio/3550308/${tema}"`);
      expect(html).toContain(`>${rotulo}</a>`);
      expect(html).toMatch(
        new RegExp(
          `href="#/municipio/3550308/${tema}"[^>]*aria-current="page"`,
        ),
      );
      expect(html).toMatch(
        /href="#\/municipio\/3550308-sao-paulo"(?![^>]*aria-current)/,
      );
    }
  });

  it("orientação com tema inclui migalha temática", () => {
    const html = htmlOrientacaoMunicipio(dados, "3550308", "historico");
    expect(html).toContain(
      htmlBreadcrumbMunicipio(dados, "3550308", "historico"),
    );
    expect(html).toContain(">Histórico</a>");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain(htmlDescobertaMunicipio("3550308"));
  });

  it("descoberta Explorar: comparar, mapa e exclusivos (carros ≠ motos)", () => {
    const atalhos = atalhosDescobertaMunicipio("3550308");
    expect(atalhos.map((a) => a.rotulo)).toEqual([
      "Comparar esta cidade",
      "Ver no mapa",
      "Carros exclusivos",
      "Motos exclusivas",
    ]);
    expect(atalhos.map((a) => a.href)).toEqual([
      HASH_COMPARAR_CIDADE_DESCOBERTA,
      HASH_INICIO_MUNICIPIO,
      "#/exclusivos?cidade=3550308",
      "#/exclusivos?cat=motos-exclusivas&cidade=3550308",
    ]);
    expect(hashExclusivosMunicipio("3550308", "carros")).toBe(
      "#/exclusivos?cidade=3550308",
    );
    expect(hashExclusivosMunicipio("3550308", "motos")).toBe(
      "#/exclusivos?cat=motos-exclusivas&cidade=3550308",
    );
    expect(hashExclusivosMunicipio("3550308", "carros")).not.toContain(
      "motos-exclusivas",
    );
    expect(hashExclusivosMunicipio("3550308", "motos")).toContain(
      "motos-exclusivas",
    );

    const html = htmlDescobertaMunicipio("3550308");
    expect(html).toContain(`id="${ID_MUN_DESCOBERTA}"`);
    expect(html).toContain(`aria-label="${ARIA_DESCOBERTA_MUNICIPIO}"`);
    expect(html).toContain(">Explorar</span>");
    expect(html).toContain('href="#/comparar"');
    expect(html).toContain(`href="${HASH_INICIO_MUNICIPIO}"`);
    expect(html).toContain(">Comparar esta cidade</a>");
    expect(html).toContain(">Ver no mapa</a>");
    expect(html).toContain('href="#/exclusivos?cidade=3550308"');
    expect(html).toContain(
      'href="#/exclusivos?cat=motos-exclusivas&amp;cidade=3550308"',
    );
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    const iCarros = html.indexOf('href="#/exclusivos?cidade=3550308"');
    const iMotos = html.indexOf(
      'href="#/exclusivos?cat=motos-exclusivas&amp;cidade=3550308"',
    );
    expect(iCarros).toBeGreaterThan(-1);
    expect(iMotos).toBeGreaterThan(iCarros);
    // Strict: link de carros nunca carrega cat=motos-exclusivas.
    expect(html).toMatch(
      /href="#\/exclusivos\?cidade=3550308"(?![^>]*motos-exclusivas)/,
    );
  });

  it("orientação junta breadcrumb + descoberta sem misturar carros/motos", () => {
    const html = htmlOrientacaoMunicipio(dados, "3550308");
    expect(html).toContain(`class="${CLASSE_ORIENTACAO_MUNICIPIO}"`);
    expect(html).toContain(htmlBreadcrumbMunicipio(dados, "3550308"));
    expect(html).toContain(htmlDescobertaMunicipio("3550308"));
    expect(html).toContain(">Início</a>");
    expect(html).toContain('href="#/regiao/sudeste"');
    expect(html).toContain('href="#/estado/SP"');
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain("#/exclusivos?cidade=3550308");
    expect(html).toContain("motos-exclusivas&amp;cidade=3550308");
    expect(html.indexOf("mun-breadcrumb")).toBeLessThan(
      html.indexOf("mun-descoberta"),
    );
  });

  it("KPIs: frota, por mil, posição Brasil/UF e principal tipo", () => {
    const html = htmlKpisMunicipio(dados, "3550308", tipos);
    expect(html).toContain("Frota total");
    expect(html).toContain("500");
    expect(html).toContain("Veículos/1.000 hab.");
    expect(html).toContain("Posição Brasil / UF");
    expect(html).toContain("Brasil");
    expect(html).toContain("Principal tipo");
    expect(html).toContain("Automóvel");
    expect(html).not.toContain("Tipo predominante:");
    // Posições lado a lado: mini-colunas (valor + escopo + "de N"), sem empilhar.
    expect(html).toContain('class="mun-kpi-posicoes"');
    expect(html).toContain('class="mun-kpi-pos"');
    expect(html).toContain('class="mun-kpi-pos-valor"');
    expect(html).toContain('class="mun-kpi-escopo">Brasil</span>');
    expect(html).toContain('class="mun-kpi-escopo">SP</span>');
    expect(html).toMatch(/mun-kpi-de">de \d/);
    expect(html).not.toContain(" · de ");
  });

  it("municipio.ts importa municipio-moderno.css (CSS isolado)", () => {
    const fonte = readFileSync(
      new URL("./municipio.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./municipio-moderno.css"');
    expect(fonte).toContain('import "./municipio-hero-kpis-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
  });

  it("tipo predominante escolhe a maior frota (exceto TOTAL)", () => {
    expect(tipoPredominanteMunicipio(dados, "3509502", tipos)).toEqual({
      coluna: "MOTOCICLETA",
      rotulo: "Motocicleta",
      qtd: 100,
    });
  });

  it("ações principais: favoritar, mapa e comparar + menu Mais ações", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlAcoesRapidasMunicipio("3550308", "São Paulo", "SP");
    expect(html).toContain("Ver no mapa");
    expect(html).toContain("municipio=3550308");
    expect(html).toContain("Comparar");
    expect(html).toContain('class="mun-acao mun-acao-secundaria"');
    expect(html).toContain("#/comparar?cidades=3550308");
    expect(html).toContain('data-favorito="3550308"');
    expect(html).toContain("Favoritar");
    expect(html).toContain("Mais ações");
    expect(html).toContain("mun-acao-secundaria mun-mais-trigger");
    expect(html).toContain("data-mun-mais-acoes");
    expect(html).toContain("Pesquisar nesta cidade");
    expect(html).toContain("#/pesquisa?local=municipio%3A3550308");
    expect(html).toContain("Carros exclusivos aqui");
    expect(html).toContain("#/exclusivos?cidade=3550308");
    expect(html).toContain("data-copiar-resumo");
    expect(html).toContain("Copiar resumo");
    expect(html).toContain("data-cartao-imagem");
    expect(html).toContain("Cartão PNG");
    expect(html).toContain("data-baixar-csv");
    expect(html).toContain("Baixar CSV");
    expect(html).toContain("data-imprimir");
    expect(html).toContain("Imprimir / PDF");
    expect(html).toContain("data-mun-aleatorio");
    expect(html).toContain("Outro município");
    expect(html).toContain("Voltar ao mapa");
    // Primárias não inundam o topo com pesquisa/exclusivos/PNG.
    expect(html.indexOf("Favoritar")).toBeLessThan(html.indexOf("Mais ações"));
    expect(html.indexOf("Ver no mapa")).toBeLessThan(
      html.indexOf("Mais ações"),
    );
    vi.unstubAllGlobals();
  });

  it("menu Mais ações usa popover acessível", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlMaisAcoesMunicipio("3550308");
    expect(html).toContain('popover="auto"');
    expect(html).toContain('aria-haspopup="menu"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('role="menu"');
    expect(html).toContain('role="menuitem"');
    expect(html).toContain('popovertarget="mun-mais-menu"');
    vi.unstubAllGlobals();
  });

  it("mun-mais-item só no botão Imprimir, não no SVG interno", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlMaisAcoesMunicipio("3550308");
    expect(html).toMatch(
      /<button\b[^>]*\bclass="[^"]*\bbtn-imprimir\b[^"]*\bmun-mais-item\b/,
    );
    expect(html).toContain('<svg class="imprimir-icone"');
    expect(html).not.toContain('class="imprimir-icone mun-mais-item"');
    expect(html).not.toContain('class="imprimir-rotulo mun-mais-item"');
    vi.unstubAllGlobals();
  });
});

describe("atalhos contextuais: Comparar com Minha cidade", () => {
  const municipios = dados.municipios;

  it("usa a mesma chave de storage que minha-cidade.ts", () => {
    expect(CHAVE_MINHA_CIDADE_MUNICIPIO).toBe(CHAVE_MINHA_CIDADE);
  });

  it("com Minha cidade diferente: monta hash #/comparar com os dois", () => {
    const a = armazem({ [CHAVE_MINHA_CIDADE_MUNICIPIO]: "3509502" });
    const atalho = atalhoCompararComMinhaCidade("3550308", municipios, a);
    expect(atalho).toEqual({
      codigo: "3509502",
      nome: "Campinas",
      uf: "SP",
      hash: "#/comparar?cidades=3550308,3509502",
    });
    const link = htmlCompararComMinhaCidade(atalho!);
    expect(link).toContain("Comparar com Campinas");
    expect(link).toContain('href="#/comparar?cidades=3550308,3509502"');
    expect(link).toContain('data-mun-comparar-minha-cidade="3509502"');
  });

  it("na barra de ações: link discreto quando Minha cidade é outra", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const atalho = atalhoCompararComMinhaCidade(
      "3550308",
      municipios,
      armazem({ [CHAVE_MINHA_CIDADE_MUNICIPIO]: "3509502" }),
    );
    const html = htmlAcoesRapidasMunicipio("3550308", "São Paulo", "SP", {
      compararMinhaCidade: atalho,
    });
    expect(html).toContain("Comparar com Campinas");
    expect(html).toContain("#/comparar?cidades=3550308,3509502");
    // Continua sem fileira extra de botões soltos — só um mun-acao a mais.
    expect(html).toContain("mun-acao-minha-cidade");
    expect(html.indexOf("Comparar</a>")).toBeLessThan(
      html.indexOf("Comparar com Campinas"),
    );
    expect(html.indexOf("Comparar com Campinas")).toBeLessThan(
      html.indexOf("Mais ações"),
    );
    vi.unstubAllGlobals();
  });

  it("com Minha cidade igual ao município atual: não oferece atalho", () => {
    const a = armazem({ [CHAVE_MINHA_CIDADE_MUNICIPIO]: "3550308" });
    expect(atalhoCompararComMinhaCidade("3550308", municipios, a)).toBeNull();
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlAcoesRapidasMunicipio("3550308", "São Paulo", "SP", {
      compararMinhaCidade: null,
    });
    expect(html).not.toContain("Comparar com");
    expect(html).not.toContain("mun-acao-minha-cidade");
    vi.unstubAllGlobals();
  });

  it("sem Minha cidade salva: não oferece atalho", () => {
    expect(
      atalhoCompararComMinhaCidade("3550308", municipios, armazem()),
    ).toBeNull();
    expect(
      atalhoCompararComMinhaCidade("3550308", municipios, null),
    ).toBeNull();
  });

  it("ignora Minha cidade inexistente nos dados", () => {
    const a = armazem({ [CHAVE_MINHA_CIDADE_MUNICIPIO]: "9999999" });
    expect(atalhoCompararComMinhaCidade("3550308", municipios, a)).toBeNull();
  });

  it("Mais ações já aponta #/pesquisa filtrada ao município", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "", hash: "" },
    });
    const html = htmlMaisAcoesMunicipio("3509502");
    expect(html).toContain("Pesquisar nesta cidade");
    expect(html).toContain(hashPesquisaMunicipio("3509502"));
    expect(hashPesquisaMunicipio("3509502")).toBe(
      "#/pesquisa?local=municipio%3A3509502",
    );
    vi.unstubAllGlobals();
  });
});

describe("navegação rápida por seções", () => {
  it("lista as seções esperadas em português", () => {
    expect(SECOES_NAV_MUNICIPIO.map((s) => s.rotulo)).toEqual([
      "Tipos",
      "Evolução",
      "Rankings",
      "Cor e combustível",
      "Ano e potência",
      "Marcas e modelos",
      "Exclusivos",
      "Parecidas",
    ]);
  });

  it("renderiza botões (não âncoras href=#) para não alterar o hash SPA", () => {
    const html = htmlNavSecoesMunicipio();
    expect(html).toContain('aria-label="Seções desta página"');
    expect(html).toContain('data-mun-secao="mun-visao"');
    expect(html).toContain('data-mun-secao="mun-tipos"');
    expect(html).toContain('data-mun-secao="mun-cor-combustivel"');
    expect(html).toContain('data-mun-secao="mun-ano-potencia"');
    expect(html).toContain('data-mun-secao="mun-marcas"');
    expect(html).toContain('data-mun-secao="exclusivos-cidade"');
    expect(html).toContain('data-mun-secao="mun-evolucao"');
    expect(html).toContain('data-mun-secao="mun-parecidas"');
    expect(html).not.toMatch(/href\s*=\s*["']#mun-/);
    expect(html).toContain('type="button"');
  });

  it("rolarParaSecaoMunicipio usa scrollIntoView e não muda location.hash", () => {
    const hashAntes = "#/municipio/3550308-sao-paulo";
    const loc = { pathname: "/", search: "", hash: hashAntes };
    vi.stubGlobal("window", { location: loc });
    const scrollIntoView = vi.fn();
    const alvo = {
      id: "mun-tipos",
      scrollIntoView,
    } as unknown as HTMLElement;
    const container = {
      querySelector: (sel: string) => (sel === "#mun-tipos" ? alvo : null),
    } as unknown as ParentNode;

    expect(rolarParaSecaoMunicipio(container, "mun-tipos", false)).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith(
      opcoesScrollSecaoMunicipio(false),
    );
    expect(loc.hash).toBe(hashAntes);

    expect(rolarParaSecaoMunicipio(container, "mun-tipos", true)).toBe(true);
    expect(scrollIntoView).toHaveBeenLastCalledWith(
      opcoesScrollSecaoMunicipio(true),
    );
    expect(opcoesScrollSecaoMunicipio(true).behavior).toBe("auto");
    expect(opcoesScrollSecaoMunicipio(false).behavior).toBe("smooth");
    expect(loc.hash).toBe(hashAntes);
    vi.unstubAllGlobals();
  });

  it("rolarParaSecaoMunicipio abre details.mun-bloco ancestral", () => {
    const scrollIntoView = vi.fn();
    const details = { open: false } as HTMLDetailsElement;
    const alvo = {
      id: "mun-marcas",
      scrollIntoView,
      closest: (sel: string) => (sel === "details.mun-bloco" ? details : null),
    } as unknown as HTMLElement;
    const container = {
      querySelector: (sel: string) => (sel === "#mun-marcas" ? alvo : null),
    } as unknown as ParentNode;

    expect(rolarParaSecaoMunicipio(container, "mun-marcas", true)).toBe(true);
    expect(details.open).toBe(true);
    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("atalho Exclusivos abre o bloco pai e rola até #exclusivos-cidade", () => {
    const scrollIntoView = vi.fn();
    const details = { open: false } as HTMLDetailsElement;
    const alvo = {
      id: "exclusivos-cidade",
      scrollIntoView,
      closest: (sel: string) => (sel === "details.mun-bloco" ? details : null),
    } as unknown as HTMLElement;
    const container = {
      querySelector: (sel: string) =>
        sel === "#exclusivos-cidade" ? alvo : null,
    } as unknown as ParentNode;

    expect(rolarParaSecaoMunicipio(container, "exclusivos-cidade", false)).toBe(
      true,
    );
    expect(details.open).toBe(true);
    expect(scrollIntoView).toHaveBeenCalledWith(
      opcoesScrollSecaoMunicipio(false),
    );
  });
});

describe("temas de #/municipio/<cod>/<tema>", () => {
  const TEMAS = [
    "exclusivos",
    "marcas",
    "modelos",
    "combustivel",
    "cores",
    "ano-fabricacao",
    "tipos-de-veiculos",
    "historico",
  ] as const;

  it("mapeia os 8 slugs para o tema e a seção", () => {
    expect(temaRotaMunicipio("#/municipio/3550308/exclusivos")).toBe(
      "exclusivos",
    );
    expect(temaRotaMunicipio("#/municipio/3550308/marcas")).toBe("marcas");
    expect(temaRotaMunicipio("#/municipio/3550308/modelos")).toBe("modelos");
    expect(temaRotaMunicipio("#/municipio/3550308/combustivel")).toBe(
      "combustivel",
    );
    expect(temaRotaMunicipio("#/municipio/3550308/cores")).toBe("cores");
    expect(temaRotaMunicipio("#/municipio/3550308/ano-fabricacao")).toBe(
      "ano-fabricacao",
    );
    expect(temaRotaMunicipio("#/municipio/3550308/tipos-de-veiculos")).toBe(
      "tipos-de-veiculos",
    );
    expect(temaRotaMunicipio("#/municipio/3550308/historico")).toBe(
      "historico",
    );
    expect(idSecaoTemaMunicipio("exclusivos")).toBe("exclusivos-cidade");
    expect(idSecaoTemaMunicipio("marcas")).toBe("mun-marcas");
    expect(idSecaoTemaMunicipio("modelos")).toBe("mun-marcas");
    expect(idSecaoTemaMunicipio("combustivel")).toBe("mun-cor-combustivel");
    expect(idSecaoTemaMunicipio("cores")).toBe("mun-cores");
    expect(idSecaoTemaMunicipio("ano-fabricacao")).toBe("mun-ano-potencia");
    expect(idSecaoTemaMunicipio("tipos-de-veiculos")).toBe("mun-tipos");
    expect(idSecaoTemaMunicipio("historico")).toBe("mun-evolucao");
  });

  it("é case-insensitive e ignora barra final nos 8 slugs", () => {
    for (const tema of TEMAS) {
      expect(
        temaRotaMunicipio(`#/Municipio/3550308/${tema.toUpperCase()}/`),
      ).toBe(tema);
      expect(
        temaRotaMunicipio(
          `#/municipio/3550308-sao-paulo/${tema.toUpperCase()}`,
        ),
      ).toBe(tema);
    }
  });

  it("preserva query params e devolve null sem tema", () => {
    for (const tema of TEMAS) {
      expect(temaRotaMunicipio(`#/municipio/3550308/${tema}?q_marcas=vw`)).toBe(
        tema,
      );
      expect(
        temaRotaMunicipio(`#/municipio/3550308-sao-paulo/${tema}?com_modelo=1`),
      ).toBe(tema);
    }
    expect(temaRotaMunicipio("#/municipio/3550308")).toBeNull();
    expect(temaRotaMunicipio("#/municipio/3550308/")).toBeNull();
    expect(temaRotaMunicipio("#/municipio/3550308-sao-paulo")).toBeNull();
    expect(temaRotaMunicipio("#/municipio/3550308?q_marcas=vw")).toBeNull();
    expect(temaRotaMunicipio("#/municipio/3550308/inexistente")).toBeNull();
    expect(temaRotaMunicipio("#/brasil/combustivel")).toBeNull();
    expect(temaRotaMunicipio("#/estado/SP/cores")).toBeNull();
  });

  it("municipio.ts rola para a seção do tema após montar o DOM", () => {
    const pagina = readFileSync(
      new URL("./municipio.ts", import.meta.url),
      "utf8",
    );
    const dim = readFileSync(
      new URL("./municipio-dim.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("temaRotaMunicipio");
    expect(pagina).toContain("idSecaoTemaMunicipio");
    expect(pagina).toContain("rolarParaTemaMunicipioSeHouver");
    expect(pagina).toContain("ENTRADA_TEMA_SCROLL_INSTANTANEO");
    expect(pagina).toMatch(
      /rolarParaSecaoMunicipio\(\s*container,\s*secaoId,\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    // /cores → #mun-cores; fallback para a seção pai se o sub-bloco ainda não existir.
    expect(dim).toContain('id="mun-cores"');
    expect(pagina).toMatch(
      /rolarParaSecaoMunicipio\(\s*container,\s*"mun-cor-combustivel",\s*ENTRADA_TEMA_SCROLL_INSTANTANEO/,
    );
    // Re-scroll após preencherDimensoes (mesmo padrão de /exclusivos).
    expect(pagina).toContain("temaMunicipioAguardaDimensoes");
    expect(pagina).toContain("rolarTemaMunicipioAposPreenchimento");
    expect(pagina).toContain("preencherDimensoes(container, dados, codigo)");
  });

  it("só cores aguarda âncora criada por preencherDimensoes", () => {
    expect(temaMunicipioAguardaDimensoes("cores")).toBe(true);
    expect(temaMunicipioAguardaDimensoes("combustivel")).toBe(false);
    expect(temaMunicipioAguardaDimensoes("ano-fabricacao")).toBe(false);
    expect(temaMunicipioAguardaDimensoes("exclusivos")).toBe(false);
    expect(temaMunicipioAguardaDimensoes("historico")).toBe(false);
    expect(temaMunicipioAguardaDimensoes(null)).toBe(false);
  });

  it("re-rola para #mun-cores depois do carregamento assíncrono das dimensões", async () => {
    const loc = {
      pathname: "/",
      search: "",
      hash: "#/municipio/3550308/cores",
    };
    // matchMedia sem reduce: entrada temática ainda deve ser instantânea.
    vi.stubGlobal("window", {
      location: loc,
      matchMedia: () => ({ matches: false }),
    });

    const scrollFallback = vi.fn();
    const scrollCores = vi.fn();
    const pai = {
      id: "mun-cor-combustivel",
      scrollIntoView: scrollFallback,
      closest: () => null,
    } as unknown as HTMLElement;
    const cores = {
      id: "mun-cores",
      scrollIntoView: scrollCores,
      closest: () => null,
    } as unknown as HTMLElement;
    let temCores = false;
    const container = {
      get isConnected() {
        return true;
      },
      querySelector: (sel: string) => {
        if (sel === "#mun-cores") return temCores ? cores : null;
        if (sel === "#mun-cor-combustivel") return pai;
        return null;
      },
    } as unknown as HTMLElement;

    // 1ª tentativa: #mun-cores ainda não existe → fallback na seção pai.
    rolarParaTemaMunicipioSeHouver(container, loc.hash);
    expect(scrollFallback).toHaveBeenCalledWith(
      opcoesScrollSecaoMunicipio(true),
    );
    expect(scrollCores).not.toHaveBeenCalled();

    // 2ª tentativa após preencherDimensoes popular o DOM.
    temCores = true;
    await rolarTemaMunicipioAposPreenchimento(Promise.resolve(), container);
    expect(scrollCores).toHaveBeenCalledWith(opcoesScrollSecaoMunicipio(true));
    expect(opcoesScrollSecaoMunicipio(true).behavior).toBe("auto");

    vi.unstubAllGlobals();
  });

  it("não re-rola se o container já saiu da rota (abort/navegação)", async () => {
    vi.stubGlobal("window", {
      location: {
        pathname: "/",
        search: "",
        hash: "#/municipio/3550308/cores",
      },
    });
    const scrollIntoView = vi.fn();
    const cores = {
      id: "mun-cores",
      scrollIntoView,
      closest: () => null,
    } as unknown as HTMLElement;
    const container = {
      get isConnected() {
        return false;
      },
      querySelector: (sel: string) => (sel === "#mun-cores" ? cores : null),
    } as unknown as HTMLElement;

    await rolarTemaMunicipioAposPreenchimento(Promise.resolve(), container);
    expect(scrollIntoView).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("lerRota aceita os 8 slugs sem mudar a chave da página", () => {
    for (const tema of TEMAS) {
      expect(lerRota(`#/municipio/3550308/${tema}`)).toEqual({
        pagina: "municipio",
        codigo: "3550308",
      });
    }
    expect(lerRota("#/municipio/3550308")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
  });
});

describe("blocos recolhíveis", () => {
  it("htmlBlocoRecolhivelMunicipio monta details com resumo e corpo", () => {
    const html = htmlBlocoRecolhivelMunicipio({
      id: "mun-parecidas",
      titulo: "Cidades parecidas",
      resumo: "Vizinhos de frota",
      corpo: "<p>conteúdo</p>",
    });
    expect(html).toContain("<details");
    expect(html).toContain('id="mun-parecidas"');
    expect(html).toContain("Cidades parecidas");
    expect(html).toContain("Vizinhos de frota");
    expect(html).toContain("<p>conteúdo</p>");
    expect(html).not.toContain(" open");
  });
});

describe("placeholders assíncronos e ?com_modelo=1", () => {
  it("placeholders usam skeleton; ids ficam no wrapper da página", () => {
    expect(secaoDimensoesPlaceholder("3550308")).toContain("esqueleto");
    expect(secaoDimensoesPlaceholder("3550308")).toContain("data-dim-codigo");
    expect(secaoDimensoesPlaceholder("3550308")).not.toContain(
      'id="mun-cor-combustivel"',
    );
    expect(secaoAnosPlaceholder("3550308")).toContain("esqueleto");
    expect(secaoAnosPlaceholder("3550308")).toContain("data-dim-anos");
    expect(secaoMarcasModelosPlaceholder("3550308")).toContain("esqueleto");
    expect(secaoMarcasModelosPlaceholder("3550308")).toContain(
      "data-mm-codigo",
    );
    expect(secaoEvolucaoPlaceholder("3550308")).toContain('id="mun-evolucao"');
    expect(secaoEvolucaoPlaceholder("3550308")).toContain("esqueleto");
  });

  it("preserva ?com_modelo=1 na rota e no hash de marcas/modelos", () => {
    const hash = "#/municipio/3550308-sao-paulo?com_modelo=1";
    expect(ehRotaMunicipioMm(hash)).toBe(true);
    expect(lerComModeloDoHash(hash)).toBe(true);
    expect(
      hashMmMun(
        { qMarcas: "vw", qModelos: "" },
        hash,
        "#/municipio/3550308-sao-paulo",
      ),
    ).toBe("#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=vw");
  });
});
