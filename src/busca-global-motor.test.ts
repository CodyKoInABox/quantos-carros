import { describe, expect, it } from "vitest";
import {
  criarIndice,
  criarIndiceLugares,
  criarIndiceVeiculos,
  normalizar,
} from "./busca";
import {
  ACOES_RAPIDAS_BUSCA_GLOBAL,
  APELIDOS_CIDADE_BUSCA_GLOBAL,
  adicionarRecenteGlobal,
  buscarGlobal,
  catalogoParaBuscaGlobal,
  consultaProntaDeTexto,
  DICA_VAZIO_BUSCA_GLOBAL,
  ehCorrespondenciaInstantaneaLugar,
  enriquecerIndiceMunicipios,
  favoritosParaBuscaGlobal,
  filtrarAcoesRapidas,
  hashPesquisaDeFiltros,
  HREF_ACAO_ALTERNAR_TEMA,
  hrefsFavoritos,
  interpretarTeclaBuscaGlobal,
  limparRecentesGlobal,
  lerRecentesGlobal,
  marcaOuModeloValidoParaBuscaGlobal,
  melhorNotaRelevancia,
  moverAtivo,
  notaRelevanciaBusca,
  ATALHOS_PADRAO_PAINEL_VAZIO,
  ehDescricaoAtalhoBuscaGlobal,
  itensPainelVazioLimpo,
  MAX_ATALHOS_PAINEL_VAZIO,
  PAGINAS_BUSCA_GLOBAL,
  painelVazioGlobal,
  PLACEHOLDER_BUSCA_GLOBAL,
  preencherComDestaque,
  resumoFiltrosParser,
  rotuloCategoriaBuscaGlobal,
  rotuloEstadoEletricosPctIntencao,
  rotuloEstadoIdadeMediaIntencao,
  rotuloRankingIdadeMediaEstadosIntencao,
  rotuloRankingTerritorialAscIntencao,
  rotuloRankingTerritorialQueryIntencao,
  SUGESTOES_BUSCA_GLOBAL,
  trechosDestaque,
  type ContextoBuscaGlobal,
  type ItemBuscaGlobal,
} from "./busca-global-motor";
import {
  CHAVE_FAVORITOS,
  alternarFavoritoItem,
  itemFavoritoEstado,
  itemFavoritoMunicipio,
} from "./favoritos";
import { parsearBuscaRapida } from "./pesquisa-parser";

const municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
  "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_800_000 },
  "2927408": { nome: "Salvador", uf: "BA", populacao: 2_400_000 },
  "2304400": { nome: "Fortaleza", uf: "CE", populacao: 2_400_000 },
  "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 2_500_000 },
  "4205407": { nome: "Florianópolis", uf: "SC", populacao: 500_000 },
  "4314902": { nome: "Porto Alegre", uf: "RS", populacao: 1_400_000 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 1_200_000 },
  "2504009": { nome: "Campina Grande", uf: "PB", populacao: 400_000 },
  "5002704": { nome: "Campo Grande", uf: "MS", populacao: 900_000 },
  "5300108": { nome: "Brasília", uf: "DF", populacao: 3_000_000 },
  "3500001": { nome: "Paulo Afonso", uf: "BA", populacao: 100_000 },
  "4202008": { nome: "Balneário Camboriú", uf: "SC", populacao: 150_000 },
  "2611606": { nome: "Recife", uf: "PE", populacao: 1_500_000 },
  "5208707": { nome: "Goiânia", uf: "GO", populacao: 1_400_000 },
  "3548500": { nome: "Santos", uf: "SP", populacao: 430_000 },
  "3543402": { nome: "Ribeirão Preto", uf: "SP", populacao: 700_000 },
  "4209102": { nome: "Joinville", uf: "SC", populacao: 590_000 },
  "2202709": { nome: "Campinas", uf: "PI", populacao: 5_000 },
  // Substring curta (“sp” / prefixo “curitiba”) — ruído se o fuzzy temático vazar.
  "3503950": { nome: "Aspásia", uf: "SP", populacao: 2_000 },
  "3107109": { nome: "Boa Esperança", uf: "MG", populacao: 40_000 },
  "4204806": { nome: "Curitibanos", uf: "SC", populacao: 40_000 },
  "5003207": { nome: "Corumbá", uf: "MS", populacao: 100_000 },
};

const ufs = {
  SP: "São Paulo",
  RJ: "Rio de Janeiro",
  PR: "Paraná",
  BA: "Bahia",
  CE: "Ceará",
  SC: "Santa Catarina",
  MG: "Minas Gerais",
  RS: "Rio Grande do Sul",
  PB: "Paraíba",
  PI: "Piauí",
  PE: "Pernambuco",
  GO: "Goiás",
  DF: "Distrito Federal",
  MT: "Mato Grosso",
  MS: "Mato Grosso do Sul",
  ES: "Espírito Santo",
};

const ctxBase: ContextoBuscaGlobal = {
  municipios,
  ufs,
  tipos: [
    { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
    { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  ],
};

function armazemMemoria(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(k: string) {
      return map.has(k) ? map.get(k)! : null;
    },
    setItem(k: string, v: string) {
      map.set(k, String(v));
    },
    removeItem(k: string) {
      map.delete(k);
    },
    key() {
      return null;
    },
  };
}

describe("normalização e ranqueamento", () => {
  it("normaliza acentos e caixa (sao paulo, brasilia, onibus)", () => {
    expect(normalizar("São Paulo")).toBe("sao paulo");
    expect(normalizar("CURITIBA")).toBe("curitiba");
    expect(normalizar("Brasília")).toBe("brasilia");
    expect(normalizar("ônibus")).toBe("onibus");
    expect(normalizar("ÔNIBUS")).toBe("onibus");
  });

  it("notaRelevanciaBusca: exato > prefixo > início de palavra > substring", () => {
    expect(notaRelevanciaBusca("sao paulo", "sao paulo")).toBe(0);
    expect(notaRelevanciaBusca("sao paulo", "sao")).toBe(1);
    expect(notaRelevanciaBusca("sao paulo", "paulo")).toBe(2);
    expect(notaRelevanciaBusca("campinas", "ampi")).toBe(3);
    expect(notaRelevanciaBusca("curitiba", "xyz")).toBe(9);
    expect(melhorNotaRelevancia(["duelo de modelos", "duelo"], "duelo")).toBe(
      0,
    );
  });

  it("acha município por nome sem acento", () => {
    const r = buscarGlobal("sao paulo", ctxBase);
    expect(r.some((i) => i.href.includes("3550308"))).toBe(true);
    expect(r.find((i) => i.categoria === "municipio")?.titulo).toBe(
      "São Paulo",
    );
  });

  it('acha Brasília e ignora acentos ("brasilia")', () => {
    const r = buscarGlobal("brasilia", ctxBase);
    expect(r.find((i) => i.categoria === "municipio")?.titulo).toBe("Brasília");
    expect(r.some((i) => i.href.includes("5300108"))).toBe(true);
  });

  it("ordena municípios: exato/prefixo/palavra antes de substring", () => {
    const muns = buscarGlobal("paulo", ctxBase).filter(
      (i) => i.categoria === "municipio",
    );
    expect(muns.map((i) => i.titulo)).toEqual(["Paulo Afonso", "São Paulo"]);
  });

  it("acha Curitiba e limita municípios", () => {
    const r = buscarGlobal("curitiba", ctxBase).filter(
      (i) => i.categoria === "municipio",
    );
    expect(r[0]?.titulo).toBe("Curitiba");
    expect(r[0]?.detalhe).toBe("município · PR");
  });

  it("acha UF pela sigla e pelo nome, no topo com rótulo de estado", () => {
    for (const sigla of ["SP", "RJ", "MG"] as const) {
      const r = buscarGlobal(sigla, ctxBase);
      expect(r[0]?.categoria).toBe("lugar");
      expect(r[0]?.href).toBe(`#/estado/${sigla}`);
      expect(r[0]?.detalhe).toBe(`estado · ${sigla}`);
    }
    const porNome = buscarGlobal("paraná", ctxBase);
    expect(porNome[0]?.href).toBe("#/estado/PR");
    expect(porNome[0]?.detalhe).toBe("estado · PR");
  });

  it("acha região Sul, Nordeste e Centro-Oeste no topo", () => {
    const sul = buscarGlobal("sul", ctxBase);
    expect(sul[0]?.href).toBe("#/regiao/sul");
    expect(sul[0]?.detalhe).toBe("região");

    const nordeste = buscarGlobal("Nordeste", ctxBase);
    expect(nordeste[0]?.href).toBe("#/regiao/nordeste");

    for (const q of ["Centro-Oeste", "centro oeste", "centro-oeste"]) {
      const r = buscarGlobal(q, ctxBase);
      expect(r[0]?.href).toBe("#/regiao/centro-oeste");
      expect(r[0]?.titulo).toBe("Centro-Oeste");
      expect(r[0]?.detalhe).toBe("região");
    }
  });

  it("atalhos diretos de páginas e ferramentas", () => {
    const casos: { q: string; href: string; titulo?: string }[] = [
      { q: "ranking", href: "#/ranking", titulo: "Rankings" },
      { q: "exclusivos", href: "#/exclusivos" },
      { q: "pesquisa", href: "#/pesquisa" },
      { q: "comparar", href: "#/comparar", titulo: "Comparar" },
      { q: "duelo", href: "#/comparar/modelos", titulo: "Duelo de modelos" },
      { q: "destaques", href: "#/destaques" },
      { q: "favoritos", href: "#/favoritos", titulo: "Favoritos" },
      { q: "brasil", href: "#/brasil" },
      { q: "sobre", href: "#/sobre", titulo: "Sobre" },
    ];
    for (const { q, href, titulo } of casos) {
      const r = buscarGlobal(q, ctxBase);
      const hit = r.find((i) => i.href === href);
      expect(hit, `atalho para "${q}"`).toBeTruthy();
      if (titulo) expect(hit!.titulo).toBe(titulo);
      // Atalho exato de página/lugar aparece antes de marcas/ações genéricas.
      expect(r.findIndex((i) => i.href === href)).toBeLessThanOrEqual(1);
    }
    expect(PAGINAS_BUSCA_GLOBAL.some((p) => p.href === "#/favoritos")).toBe(
      true,
    );
    const motos = buscarGlobal("motos exclusivas", ctxBase);
    expect(
      motos.some((i) => i.href === "#/exclusivos?cat=motos-exclusivas"),
    ).toBe(true);
  });

  it('busca "Cidade UF", apelidos e tolerância a acentos', () => {
    const campinas = buscarGlobal("Campinas SP", ctxBase);
    expect(campinas[0]?.titulo).toBe("Campinas");
    expect(campinas[0]?.detalhe).toBe("município · SP");
    expect(campinas[0]?.href).toContain("3509502");

    const saoPaulo = buscarGlobal("Sao Paulo", ctxBase);
    expect(saoPaulo.some((i) => i.href.includes("3550308"))).toBe(true);

    const bh = buscarGlobal("BH", ctxBase);
    expect(bh[0]?.titulo).toBe("Belo Horizonte");
    expect(bh[0]?.detalhe).toBe("município · MG");

    const floripa = buscarGlobal("floripa", ctxBase);
    expect(floripa[0]?.titulo).toBe("Florianópolis");

    const poa = buscarGlobal("poa", ctxBase);
    expect(poa[0]?.titulo).toBe("Porto Alegre");

    const cwb = buscarGlobal("curitiba pr", ctxBase);
    expect(cwb[0]?.titulo).toBe("Curitiba");
    expect(cwb[0]?.detalhe).toBe("município · PR");
  });

  it("diferencia São Paulo / Rio de Janeiro estado vs município nos rótulos", () => {
    for (const [q, codigo, uf, nome] of [
      ["sao paulo", "3550308", "SP", "São Paulo"],
      ["rio de janeiro", "3304557", "RJ", "Rio de Janeiro"],
    ] as const) {
      const r = buscarGlobal(q, ctxBase);
      const mun = r.find((i) => i.categoria === "municipio");
      const est = r.find((i) => i.href === `#/estado/${uf}`);
      expect(mun?.titulo, q).toBe(nome);
      expect(mun?.detalhe, q).toBe(`município · ${uf}`);
      expect(mun?.href, q).toContain(codigo);
      expect(est?.titulo, q).toBe(nome);
      expect(est?.detalhe, q).toBe(`estado · ${uf}`);
      expect(mun?.detalhe, q).not.toBe(est?.detalhe);
    }
  });

  it("enriquece índice com chave2 nome+uf e apelidos", () => {
    const idx = enriquecerIndiceMunicipios(criarIndice(municipios));
    const campinas = idx.find((i) => i.codigo === "3509502");
    expect(campinas?.chave2).toBe("campinas sp");
    const bh = idx.find((i) => i.codigo === "3106200");
    expect(bh?.aliases).toContain("bh");
    expect(APELIDOS_CIDADE_BUSCA_GLOBAL.floripa).toBe("florianopolis");
    const lugares = criarIndiceLugares(ufs);
    const sp = lugares.find((i) => i.hash === "#/estado/SP")!;
    expect(ehCorrespondenciaInstantaneaLugar(sp, "sp")).toBe(true);
    expect(ehCorrespondenciaInstantaneaLugar(sp, "sao")).toBe(false);
  });

  it("consulta vazia não devolve resultados de busca", () => {
    expect(buscarGlobal("", ctxBase)).toEqual([]);
    expect(buscarGlobal("   ", ctxBase)).toEqual([]);
  });
});

describe("marcas (sem Sem modelo informado)", () => {
  const mm = {
    marcas: [
      {
        id: 0,
        nome: "Volkswagen",
        slug: "volkswagen",
        grupo: "veiculo" as const,
        total: 1000,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Sem informação",
        slug: "sem-informacao",
        grupo: "sem_informacao" as const,
        total: 99,
        arquivo: -1,
      },
      {
        id: 2,
        nome: "BYD",
        slug: "byd",
        grupo: "veiculo" as const,
        total: 50,
        arquivo: -1,
      },
    ],
    modelos: [
      {
        id: 0,
        nome: "Gol",
        slug: "gol",
        marca: 0,
        grupo: "veiculo" as const,
        total: 500,
      },
      {
        id: 1,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        marca: 0,
        grupo: "sem_informacao" as const,
        total: 10,
      },
    ],
  };

  it("ranqueia marcas e ignora grupo sem_informacao", () => {
    const marcas = criarIndiceVeiculos(mm).filter((m) => m.tipo === "marca");
    expect(marcas.every((m) => m.nome !== "Sem informação")).toBe(true);
    const r = buscarGlobal("volkswagen", { ...ctxBase, marcas });
    expect(r.some((i) => i.href === "#/marca/volkswagen")).toBe(true);
    expect(r.every((i) => !i.titulo.includes("Sem informação"))).toBe(true);
  });

  it('criarIndiceVeiculos omite "Sem modelo informado" mesmo com grupo veiculo', () => {
    const comPlaceholder = {
      marcas: [
        ...mm.marcas,
        {
          id: 3,
          nome: "Ferrari",
          slug: "ferrari",
          grupo: "veiculo" as const,
          total: 200,
          arquivo: -1,
        },
      ],
      modelos: [
        ...mm.modelos,
        {
          id: 2,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          marca: 3,
          grupo: "veiculo" as const,
          total: 999_999,
        },
        {
          id: 3,
          nome: "488 GTB",
          slug: "488-gtb",
          marca: 3,
          grupo: "veiculo" as const,
          total: 40,
        },
      ],
    };
    const itens = criarIndiceVeiculos(comPlaceholder);
    expect(
      itens.every(
        (i) =>
          !/sem modelo informado/i.test(i.nome) &&
          !i.hash.includes("sem-modelo-informado"),
      ),
    ).toBe(true);
    const r = buscarGlobal("ferrari", { ...ctxBase, marcas: itens });
    expect(
      r.every(
        (i) =>
          !/sem modelo informado/i.test(i.titulo) &&
          !i.href.includes("sem-modelo-informado"),
      ),
    ).toBe(true);
    expect(r.some((i) => i.href === "#/marca/ferrari")).toBe(true);
  });

  it('nunca sugere "Sem modelo informado" mesmo se vier no contexto', () => {
    const contaminado = [
      ...criarIndiceVeiculos(mm),
      {
        tipo: "modelo" as const,
        nome: "Sem modelo informado",
        detalhe: "modelo · Volkswagen",
        hash: "#/modelo/volkswagen/sem-modelo-informado",
        chave: "sem modelo informado",
        chave2: "volkswagen sem modelo informado",
        peso: 999,
      },
    ];
    expect(
      marcaOuModeloValidoParaBuscaGlobal(
        contaminado.find((m) => m.nome === "Sem modelo informado")!,
      ),
    ).toBe(false);
    for (const q of ["sem", "volkswagen", "gol"]) {
      const r = buscarGlobal(q, { ...ctxBase, marcas: contaminado });
      expect(
        r.every(
          (i) =>
            !/sem modelo informado/i.test(i.titulo) &&
            !/sem informação/i.test(i.titulo) &&
            !i.href.includes("sem-modelo-informado"),
        ),
        q,
      ).toBe(true);
    }
  });

  it('não deixa "Sem modelo informado" dominar quando há modelos reais', () => {
    const contaminado = [
      {
        tipo: "modelo" as const,
        nome: "Sem modelo informado",
        detalhe: "modelo · X",
        hash: "#/modelo/x/sem-modelo-informado",
        chave: "sem modelo informado",
        peso: 9_999_999,
      },
      {
        tipo: "modelo" as const,
        nome: "Gol",
        detalhe: "modelo · Volkswagen",
        hash: "#/modelo/volkswagen/gol",
        chave: "gol",
        peso: 10,
      },
      {
        tipo: "marca" as const,
        nome: "Volkswagen",
        detalhe: "marca",
        hash: "#/marca/volkswagen",
        chave: "volkswagen",
        peso: 1000,
      },
    ];
    const r = buscarGlobal("gol", { ...ctxBase, marcas: contaminado });
    const modelos = r.filter((i) => i.categoria === "modelo");
    expect(modelos.some((i) => i.titulo === "Gol")).toBe(true);
    expect(modelos.every((i) => !/sem modelo informado/i.test(i.titulo))).toBe(
      true,
    );
    expect(modelos[0]?.titulo).not.toMatch(/sem modelo informado/i);
  });
});

describe("integração com pesquisa-parser", () => {
  it("vermelha Curitiba → consulta pronta no topo", () => {
    const r = buscarGlobal("vermelha Curitiba", ctxBase);
    expect(r[0]?.categoria).toBe("consulta");
    expect(r[0]?.titulo).toMatch(/^Pesquisar:/);
    expect(r[0]?.href).toContain("#/pesquisa?");
    expect(r[0]?.href).toContain("cor=vermelha");
    expect(r[0]?.href).toContain("municipio%3A4106902");
  });

  it("elétrico SP → combustível + UF", () => {
    const c = consultaProntaDeTexto("elétrico SP", ctxBase);
    expect(c).not.toBeNull();
    expect(c!.href).toContain("combustivel=eletrico");
    expect(c!.href).toContain("local=uf%3Asp");
    expect(c!.titulo.toLowerCase()).toContain("elétrico");
  });

  it("2025 RJ → ano + UF", () => {
    const c = consultaProntaDeTexto("2025 RJ", ctxBase);
    expect(c!.href).toContain("ano_fab=2025");
    expect(c!.href).toContain("local=uf%3Arj");
  });

  it("acima de 500 cv → potência", () => {
    const c = consultaProntaDeTexto("acima de 500 cv", ctxBase);
    expect(c!.href).toContain("potencia=acima-500");
    expect(
      resumoFiltrosParser(
        parsearBuscaRapida(
          "acima de 500 cv",
          catalogoParaBuscaGlobal(municipios, ufs),
        ),
        ctxBase,
      ),
    ).toMatch(/500/);
  });

  it("só município não gera consulta pronta", () => {
    expect(consultaProntaDeTexto("Curitiba", ctxBase)).toBeNull();
    expect(
      buscarGlobal("Curitiba", ctxBase).every(
        (i) => i.categoria !== "consulta",
      ),
    ).toBe(true);
  });

  it("hashPesquisaDeFiltros monta URL canônica", () => {
    const f = parsearBuscaRapida(
      "vermelha Curitiba",
      catalogoParaBuscaGlobal(municipios, ufs),
    );
    expect(hashPesquisaDeFiltros(f, "vermelha Curitiba")).toBe(
      "#/pesquisa?local=municipio%3A4106902&cor=vermelha&q=vermelha%20Curitiba",
    );
  });
});

describe("recentes e painel vazio", () => {
  it("persiste até 5 recentes e deduplica por href", () => {
    const store = armazemMemoria();
    limparRecentesGlobal(store);
    for (let i = 0; i < 7; i++) {
      adicionarRecenteGlobal(
        {
          id: "r" + i,
          categoria: "pagina",
          titulo: "Item " + i,
          detalhe: "página",
          href: "#/item-" + i,
        },
        store,
      );
    }
    const lista = lerRecentesGlobal(store);
    expect(lista).toHaveLength(5);
    expect(lista[0]?.titulo).toBe("Item 6");
    adicionarRecenteGlobal(
      {
        id: "r6",
        categoria: "pagina",
        titulo: "Item 6 de novo",
        detalhe: "página",
        href: "#/item-6",
      },
      store,
    );
    expect(lerRecentesGlobal(store)[0]?.titulo).toBe("Item 6 de novo");
    expect(
      lerRecentesGlobal(store).filter((r) => r.href === "#/item-6"),
    ).toHaveLength(1);
  });

  it("fallback seguro quando localStorage falha", () => {
    const quebrado: Storage = {
      length: 0,
      clear() {},
      getItem() {
        throw new Error("bloqueado");
      },
      setItem() {
        throw new Error("quota");
      },
      removeItem() {
        throw new Error("bloqueado");
      },
      key() {
        return null;
      },
    };
    expect(lerRecentesGlobal(quebrado)).toEqual([]);
    expect(
      adicionarRecenteGlobal(
        {
          id: "x",
          categoria: "pagina",
          titulo: "Sobre",
          detalhe: "página",
          href: "#/sobre",
        },
        quebrado,
      ),
    ).toEqual([
      {
        id: "x",
        categoria: "recente",
        titulo: "Sobre",
        detalhe: "página",
        href: "#/sobre",
      },
    ]);
    expect(() => limparRecentesGlobal(quebrado)).not.toThrow();
    expect(lerRecentesGlobal(null)).toEqual([]);
  });

  it("ignora JSON inválido", () => {
    const store = armazemMemoria();
    store.setItem("qc-busca-global-recentes", "{não é json");
    expect(lerRecentesGlobal(store)).toEqual([]);
    store.setItem("qc-busca-global-recentes", JSON.stringify([{ foo: 1 }]));
    expect(lerRecentesGlobal(store)).toEqual([]);
  });

  it("painel vazio devolve favoritos, recentes, ações e sugestões", () => {
    const store = armazemMemoria();
    adicionarRecenteGlobal(
      {
        id: "sp",
        categoria: "municipio",
        titulo: "São Paulo",
        detalhe: "SP",
        href: "#/municipio/3550308-sao-paulo",
      },
      store,
    );
    alternarFavoritoItem(itemFavoritoEstado("PR", "Paraná"), store);
    alternarFavoritoItem(
      itemFavoritoMunicipio("4106902", "Curitiba", "PR")!,
      store,
    );
    const painel = painelVazioGlobal(store, municipios);
    expect(painel.favoritos).toHaveLength(2);
    expect(painel.favoritos[0]?.categoria).toBe("favorito");
    expect(painel.favoritos[0]?.titulo).toBe("Curitiba (PR)");
    expect(painel.recentes).toHaveLength(1);
    expect(painel.acoes).toHaveLength(ACOES_RAPIDAS_BUSCA_GLOBAL.length);
    expect(painel.acoes.every((a) => a.categoria === "acao")).toBe(true);
    expect(painel.sugestoes).toEqual([...SUGESTOES_BUSCA_GLOBAL]);
    expect(
      painel.sugestoes.some((s) => s.titulo === "Elétricos no Brasil"),
    ).toBe(true);
    expect(favoritosParaBuscaGlobal(store).map((f) => f.id)).toEqual(
      painel.favoritos.map((f) => f.id),
    );
    expect(hrefsFavoritos(store).has("#/estado/PR")).toBe(true);
  });

  it("limpar recentes zera o histórico persistido", () => {
    const store = armazemMemoria();
    adicionarRecenteGlobal(
      {
        id: "sp",
        categoria: "municipio",
        titulo: "São Paulo",
        detalhe: "SP",
        href: "#/municipio/3550308-sao-paulo",
      },
      store,
    );
    expect(lerRecentesGlobal(store)).toHaveLength(1);
    limparRecentesGlobal(store);
    expect(lerRecentesGlobal(store)).toEqual([]);
    expect(painelVazioGlobal(store).recentes).toEqual([]);
  });

  it("painel vazio sem favoritos deixa a seção vazia", () => {
    const store = armazemMemoria();
    store.setItem(CHAVE_FAVORITOS, "{corrompido");
    expect(painelVazioGlobal(store).favoritos).toEqual([]);
  });

  it("itensPainelVazioLimpo limita a 4–6 atalhos sem parede de links", () => {
    const store = armazemMemoria();
    expect(MAX_ATALHOS_PAINEL_VAZIO).toBe(6);
    expect(ATALHOS_PADRAO_PAINEL_VAZIO.length).toBeGreaterThanOrEqual(4);
    expect(ATALHOS_PADRAO_PAINEL_VAZIO.length).toBeLessThanOrEqual(6);

    const soPadrao = itensPainelVazioLimpo(store);
    expect(soPadrao.length).toBeGreaterThanOrEqual(4);
    expect(soPadrao.length).toBeLessThanOrEqual(MAX_ATALHOS_PAINEL_VAZIO);
    expect(soPadrao.map((i) => i.titulo)).toEqual(
      ATALHOS_PADRAO_PAINEL_VAZIO.map((i) => i.titulo),
    );

    adicionarRecenteGlobal(
      {
        id: "sp",
        categoria: "municipio",
        titulo: "São Paulo",
        detalhe: "SP",
        href: "#/municipio/3550308-sao-paulo",
      },
      store,
    );
    adicionarRecenteGlobal(
      {
        id: "rj",
        categoria: "municipio",
        titulo: "Rio de Janeiro",
        detalhe: "RJ",
        href: "#/municipio/3304557-rio-de-janeiro",
      },
      store,
    );
    alternarFavoritoItem(
      itemFavoritoMunicipio("4106902", "Curitiba", "PR")!,
      store,
    );

    const limpo = itensPainelVazioLimpo(store, municipios);
    expect(limpo.length).toBeLessThanOrEqual(MAX_ATALHOS_PAINEL_VAZIO);
    expect(limpo.some((i) => i.titulo === "Curitiba (PR)")).toBe(true);
    expect(limpo.some((i) => i.titulo === "São Paulo")).toBe(true);
    // Não despeja todas as ações rápidas + sugestões.
    expect(limpo.filter((i) => i.categoria === "acao")).toHaveLength(0);
    expect(limpo.filter((i) => i.categoria === "sugestao")).toHaveLength(0);
  });

  it("atalhos do painel vazio trazem descrições úteis de wayfinding", () => {
    const porTitulo = Object.fromEntries(
      ATALHOS_PADRAO_PAINEL_VAZIO.map((a) => [a.titulo, a]),
    );
    expect(porTitulo["Pesquisa avançada"]?.detalhe).toBe(
      "filtrar por tipo, cor, combustível e ano",
    );
    expect(porTitulo["Rankings"]?.detalhe).toBe(
      "maiores frotas, marcas e modelos",
    );
    expect(porTitulo["Carros e motos exclusivos"]?.detalhe).toBe(
      "modelos raros no Brasil",
    );
    expect(porTitulo["Carros e motos exclusivos"]?.href).toBe("#/exclusivos");
    expect(porTitulo["Comparar"]?.detalhe).toBe(
      "cidades, estados ou modelos lado a lado",
    );
    expect(porTitulo["Brasil"]?.detalhe).toBe("panorama nacional e por estado");
    expect(porTitulo["Brasil"]?.href).toBe("#/brasil");
    expect(porTitulo["Mapa"]?.detalhe).toBe(
      "visão interativa dos 5.570 municípios",
    );
    expect(porTitulo["Mapa"]?.href).toBe("#/");
    expect(
      ATALHOS_PADRAO_PAINEL_VAZIO.every(ehDescricaoAtalhoBuscaGlobal),
    ).toBe(true);
    expect(
      ehDescricaoAtalhoBuscaGlobal({
        id: "p",
        categoria: "pagina",
        titulo: "Sobre",
        detalhe: "página",
        href: "#/sobre",
      }),
    ).toBe(false);
  });

  it("placeholder da busca global menciona o que se pode digitar", () => {
    expect(PLACEHOLDER_BUSCA_GLOBAL).toMatch(/cidades/i);
    expect(PLACEHOLDER_BUSCA_GLOBAL).toMatch(/estados/i);
    expect(PLACEHOLDER_BUSCA_GLOBAL).toMatch(/marcas/i);
    expect(PLACEHOLDER_BUSCA_GLOBAL).toMatch(/modelos/i);
    expect(PLACEHOLDER_BUSCA_GLOBAL).toMatch(/páginas/i);
  });
});

describe("navegação por índice", () => {
  it("moverAtivo é circular", () => {
    expect(moverAtivo(-1, 1, 3)).toBe(0);
    expect(moverAtivo(0, 1, 3)).toBe(1);
    expect(moverAtivo(2, 1, 3)).toBe(0);
    expect(moverAtivo(0, -1, 3)).toBe(2);
    expect(moverAtivo(-1, -1, 3)).toBe(2);
    expect(moverAtivo(0, 1, 0)).toBe(-1);
  });

  it("interpretarTeclaBuscaGlobal: setas, Enter e Escape", () => {
    expect(interpretarTeclaBuscaGlobal("ArrowDown", -1, 3)).toEqual({
      tipo: "navegar",
      ativo: 0,
    });
    expect(interpretarTeclaBuscaGlobal("ArrowDown", 0, 3)).toEqual({
      tipo: "navegar",
      ativo: 1,
    });
    expect(interpretarTeclaBuscaGlobal("ArrowUp", 0, 3)).toEqual({
      tipo: "navegar",
      ativo: 2,
    });
    expect(interpretarTeclaBuscaGlobal("Enter", -1, 3)).toEqual({
      tipo: "abrir",
      indice: 0,
    });
    expect(interpretarTeclaBuscaGlobal("Enter", 2, 3)).toEqual({
      tipo: "abrir",
      indice: 2,
    });
    expect(interpretarTeclaBuscaGlobal("Enter", 0, 0)).toBeNull();
    expect(interpretarTeclaBuscaGlobal("Escape", 1, 3)).toEqual({
      tipo: "fechar",
    });
    expect(interpretarTeclaBuscaGlobal("a", 0, 3)).toBeNull();
  });

  it("dica do estado vazio menciona normalização sem acentos", () => {
    expect(DICA_VAZIO_BUSCA_GLOBAL).toMatch(/sao paulo/i);
    expect(DICA_VAZIO_BUSCA_GLOBAL).toMatch(/brasilia/i);
    expect(DICA_VAZIO_BUSCA_GLOBAL).toMatch(/onibus/i);
  });
});

describe("rótulos de categoria", () => {
  it("devolve títulos em pt-BR", () => {
    expect(rotuloCategoriaBuscaGlobal("favorito")).toBe("★ Favoritos");
    expect(rotuloCategoriaBuscaGlobal("consulta")).toBe("Consultas prontas");
    expect(rotuloCategoriaBuscaGlobal("municipio")).toBe("Municípios");
    expect(rotuloCategoriaBuscaGlobal("lugar")).toBe("Estados e regiões");
    expect(rotuloCategoriaBuscaGlobal("marca")).toBe("Marcas");
    expect(rotuloCategoriaBuscaGlobal("modelo")).toBe("Modelos");
    expect(rotuloCategoriaBuscaGlobal("pagina")).toBe("Ir direto para");
    expect(rotuloCategoriaBuscaGlobal("recente")).toBe("Recentes");
    expect(rotuloCategoriaBuscaGlobal("sugestao")).toBe("Sugestões rápidas");
    expect(rotuloCategoriaBuscaGlobal("acao")).toBe("Ações rápidas");
  });
});

describe("grupo Modelos vs Marcas (ferrari)", () => {
  const mmFerrari = {
    marcas: [
      {
        id: 0,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo" as const,
        total: 500,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Volkswagen",
        slug: "volkswagen",
        grupo: "veiculo" as const,
        total: 10_000,
        arquivo: -1,
      },
    ],
    modelos: [
      {
        id: 0,
        nome: "296",
        slug: "296",
        marca: 0,
        grupo: "veiculo" as const,
        total: 40,
      },
      {
        id: 1,
        nome: "458",
        slug: "458",
        marca: 0,
        grupo: "veiculo" as const,
        total: 80,
      },
      {
        id: 2,
        nome: "F430",
        slug: "f430",
        marca: 0,
        grupo: "veiculo" as const,
        total: 60,
      },
      {
        id: 3,
        nome: "360",
        slug: "360",
        marca: 0,
        grupo: "veiculo" as const,
        total: 50,
      },
    ],
  };

  it('busca "ferrari": marca em Marcas e modelos em Modelos', () => {
    const marcas = criarIndiceVeiculos(mmFerrari);
    const r = buscarGlobal("ferrari", { ...ctxBase, marcas });
    const grupoMarca = r.filter((i) => i.categoria === "marca");
    const grupoModelo = r.filter((i) => i.categoria === "modelo");
    expect(grupoMarca.some((i) => i.href === "#/marca/ferrari")).toBe(true);
    expect(grupoMarca.every((i) => i.href.startsWith("#/marca/"))).toBe(true);
    expect(grupoModelo.length).toBeGreaterThan(0);
    expect(
      grupoModelo.every(
        (i) =>
          i.categoria === "modelo" && i.href.startsWith("#/modelo/ferrari/"),
      ),
    ).toBe(true);
    expect(grupoModelo.some((i) => i.titulo === "296")).toBe(true);
    expect(grupoModelo.some((i) => i.titulo === "458")).toBe(true);
  });
});

describe("destaque de correspondência (trechosDestaque)", () => {
  it("destaca sem acento preservando acentos originais", () => {
    expect(trechosDestaque("São Paulo", "sao")).toEqual([
      { texto: "São", marcado: true },
      { texto: " Paulo", marcado: false },
    ]);
    expect(trechosDestaque("Curitiba", "CURITI")).toEqual([
      { texto: "Curiti", marcado: true },
      { texto: "ba", marcado: false },
    ]);
    expect(trechosDestaque("Açaí", "acai")).toEqual([
      { texto: "Açaí", marcado: true },
    ]);
  });

  it("trata caracteres especiais do usuário como literais (sem RegExp)", () => {
    expect(trechosDestaque("Preço (promo)", "(promo)")).toEqual([
      { texto: "Preço ", marcado: false },
      { texto: "(promo)", marcado: true },
    ]);
    expect(trechosDestaque("a+b", "a+b")).toEqual([
      { texto: "a+b", marcado: true },
    ]);
    expect(trechosDestaque("100%", "100%")).toEqual([
      { texto: "100%", marcado: true },
    ]);
    expect(trechosDestaque("ok", ".*")).toEqual([
      { texto: "ok", marcado: false },
    ]);
  });

  it("consulta vazia não marca nada", () => {
    expect(trechosDestaque("São Paulo", "")).toEqual([
      { texto: "São Paulo", marcado: false },
    ]);
    expect(trechosDestaque("São Paulo", "   ")).toEqual([
      { texto: "São Paulo", marcado: false },
    ]);
  });

  it("preencherComDestaque usa createElement('mark') e textContent", () => {
    const filhos: { tag?: string; text?: string; textContent?: string }[] = [];
    const el = {
      firstChild: null as unknown,
      removeChild() {
        filhos.pop();
        this.firstChild = filhos[0] ?? null;
      },
      appendChild(n: { tag?: string; text?: string; textContent?: string }) {
        filhos.push(n);
        this.firstChild = filhos[0] ?? null;
        return n;
      },
    };
    const doc = {
      createElement(tag: string) {
        const node: { tag: string; textContent: string } = {
          tag,
          textContent: "",
        };
        return node as unknown as HTMLElement;
      },
      createTextNode(text: string) {
        return { text };
      },
    };
    preencherComDestaque(
      el as unknown as HTMLElement,
      "São Paulo",
      "sao",
      doc as unknown as import("./busca-global-motor").DocDestaque,
    );
    expect(filhos).toEqual([
      { tag: "mark", textContent: "São" },
      { text: " Paulo" },
    ]);
    // Garante que não há caminho de innerHTML no helper.
    expect(preencherComDestaque.toString()).not.toMatch(/innerHTML/);
  });
});

describe("ações rápidas", () => {
  it("lista completa com campo vazio e filtra por texto", () => {
    expect(filtrarAcoesRapidas("")).toHaveLength(
      ACOES_RAPIDAS_BUSCA_GLOBAL.length,
    );
    expect(filtrarAcoesRapidas("").map((a) => a.titulo)).toEqual([
      "Ir para Pesquisa específica",
      "Ir para Carros exclusivos",
      "Ir para Destaques",
      "Ir para Rankings",
      "Ir para Duelo de modelos",
      "Alternar tema claro/escuro",
    ]);
    const duelo = filtrarAcoesRapidas("duelo");
    expect(duelo).toHaveLength(1);
    expect(duelo[0]?.titulo).toBe("Ir para Duelo de modelos");
    expect(duelo[0]?.href).toBe("#/comparar/modelos");
    const tema = filtrarAcoesRapidas("escuro");
    expect(tema.some((a) => a.acao === "alternar-tema")).toBe(true);
    expect(tema[0]?.href).toBe(HREF_ACAO_ALTERNAR_TEMA);
    expect(filtrarAcoesRapidas("xyz-inexistente")).toEqual([]);
  });

  it("buscarGlobal inclui duelo como página e tema como ação", () => {
    const duelo = buscarGlobal("duelo de modelos", ctxBase);
    const hit = duelo.find((i) => i.href === "#/comparar/modelos");
    expect(hit?.categoria).toBe("pagina");
    expect(hit?.titulo).toBe("Duelo de modelos");
    const tema = buscarGlobal("tema", ctxBase);
    expect(tema.some((i) => i.acao === "alternar-tema")).toBe(true);
  });

  it("ação de tema não entra nos recentes", () => {
    const store = armazemMemoria();
    const tema = filtrarAcoesRapidas("tema")[0]!;
    expect(tema.acao).toBe("alternar-tema");
    adicionarRecenteGlobal(tema, store);
    expect(lerRecentesGlobal(store)).toEqual([]);
  });
});

describe("item recente aceita categorias de resultado", () => {
  it("grava consulta como recente", () => {
    const store = armazemMemoria();
    const item: ItemBuscaGlobal = {
      id: "c1",
      categoria: "consulta",
      titulo: "Pesquisar: Elétrico · SP",
      detalhe: "Pesquisa avançada",
      href: "#/pesquisa?combustivel=eletrico&local=uf%3Asp",
    };
    adicionarRecenteGlobal(item, store);
    expect(lerRecentesGlobal(store)[0]?.categoria).toBe("recente");
    expect(lerRecentesGlobal(store)[0]?.href).toBe(item.href);
  });
});

describe("intenção em linguagem natural (pt-BR)", () => {
  const mmNl = {
    marcas: [
      {
        id: 0,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo" as const,
        total: 100,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Porsche",
        slug: "porsche",
        grupo: "veiculo" as const,
        total: 200,
        arquivo: -1,
      },
      {
        id: 2,
        nome: "Volkswagen",
        slug: "volkswagen",
        grupo: "veiculo" as const,
        total: 1000,
        arquivo: -1,
      },
      {
        id: 3,
        nome: "BMW",
        slug: "bmw",
        grupo: "veiculo" as const,
        total: 300,
        arquivo: -1,
      },
      {
        id: 4,
        nome: "Toyota",
        slug: "toyota",
        grupo: "veiculo" as const,
        total: 800,
        arquivo: -1,
      },
      {
        id: 5,
        nome: "Honda",
        slug: "honda",
        grupo: "veiculo" as const,
        total: 700,
        arquivo: -1,
      },
      {
        id: 6,
        nome: "Mercedes-Benz",
        slug: "mercedes-benz",
        grupo: "veiculo" as const,
        total: 280,
        arquivo: -1,
      },
      {
        id: 7,
        nome: "Fiat",
        slug: "fiat",
        grupo: "veiculo" as const,
        total: 900,
        arquivo: -1,
      },
      {
        id: 8,
        nome: "Chevrolet",
        slug: "chevrolet",
        grupo: "veiculo" as const,
        total: 850,
        arquivo: -1,
      },
      {
        id: 9,
        nome: "Hyundai",
        slug: "hyundai",
        grupo: "veiculo" as const,
        total: 600,
        arquivo: -1,
      },
    ],
    modelos: [
      {
        id: 0,
        nome: "Onix",
        slug: "onix",
        marca: 8,
        grupo: "veiculo" as const,
        total: 400,
      },
      {
        id: 1,
        nome: "HB20",
        slug: "hb20",
        marca: 9,
        grupo: "veiculo" as const,
        total: 350,
      },
      {
        id: 2,
        nome: "Gol",
        slug: "gol",
        marca: 2,
        grupo: "veiculo" as const,
        total: 500,
      },
      {
        id: 3,
        nome: "Palio",
        slug: "palio",
        marca: 7,
        grupo: "veiculo" as const,
        total: 300,
      },
      {
        id: 4,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        marca: 2,
        grupo: "veiculo" as const,
        total: 1,
      },
    ],
  };
  const marcasNl = criarIndiceVeiculos(mmNl);
  const ctxNl: ContextoBuscaGlobal = { ...ctxBase, marcas: marcasNl };

  it("quantos carros em curitiba → município no topo", () => {
    for (const q of [
      "quantos carros em curitiba",
      "quantos carros tem em curitiba?",
      "frota de curitiba",
    ]) {
      const r = buscarGlobal(q, ctxNl);
      expect(r[0]?.categoria, q).toBe("municipio");
      expect(r[0]?.titulo, q).toBe("Curitiba");
      expect(r[0]?.href, q).toContain("4106902");
    }
  });

  it("frota de campinas / florianopolis sem acento", () => {
    expect(buscarGlobal("frota de campinas", ctxNl)[0]?.titulo).toBe(
      "Campinas",
    );
    expect(
      buscarGlobal("quantos carros tem em florianopolis", ctxNl)[0]?.titulo,
    ).toBe("Florianópolis");
  });

  it("quantos carros no brasil → #/brasil no topo", () => {
    for (const q of [
      "quantos carros no brasil",
      "frota do brasil",
      "total de veiculos no brasil",
    ]) {
      const r = buscarGlobal(q, ctxNl);
      expect(
        r.some((i) => i.href === "#/brasil"),
        q,
      ).toBe(true);
      expect(r[0]?.href, q).toBe("#/brasil");
    }
  });

  it("quantos carros em sp / minas gerais / paraná → estado", () => {
    expect(buscarGlobal("quantos carros em sp", ctxNl)[0]?.href).toBe(
      "#/estado/SP",
    );
    expect(buscarGlobal("quantos carros em minas gerais", ctxNl)[0]?.href).toBe(
      "#/estado/MG",
    );
    expect(buscarGlobal("frota do parana", ctxNl)[0]?.href).toBe("#/estado/PR");
  });

  it("quantas ferraris / porsches / volkswagen → marca no topo", () => {
    expect(buscarGlobal("quantas ferraris no brasil", ctxNl)[0]?.href).toBe(
      "#/marca/ferrari",
    );
    expect(
      buscarGlobal("quantas ferraris no brasil", ctxNl).some(
        (i) => i.href === "#/brasil",
      ),
    ).toBe(true);
    expect(buscarGlobal("quantas porsches", ctxNl)[0]?.href).toBe(
      "#/marca/porsche",
    );
    expect(buscarGlobal("carros da volkswagen", ctxNl)[0]?.href).toBe(
      "#/marca/volkswagen",
    );
    expect(buscarGlobal("quantas bmws", ctxNl)[0]?.href).toBe("#/marca/bmw");
  });

  it("marca + cidade: ferrari em são paulo / porsche em balneário", () => {
    const a = buscarGlobal("quantas ferraris em sao paulo", ctxNl);
    expect(a[0]?.categoria).toBe("consulta");
    expect(a[0]?.titulo).toMatch(/^Pesquisar:/);
    expect(a[0]?.href).toContain("#/pesquisa?");
    expect(a[0]?.href).toContain("marca=ferrari");
    expect(a[0]?.href).toMatch(/local=uf%3Asp|local=municipio%3A3550308/);
    expect(a.some((i) => i.href === "#/marca/ferrari")).toBe(true);
    // Homônimos na mesma lista: rótulos distintos, ranking da consulta intacto.
    expect(a.find((i) => i.href.includes("3550308"))?.detalhe).toBe(
      "município · SP",
    );
    expect(a.find((i) => i.href === "#/estado/SP")?.detalhe).toBe(
      "estado · SP",
    );

    const b = buscarGlobal("porsche em balneario camboriu", ctxNl);
    expect(b[0]?.categoria).toBe("consulta");
    expect(b[0]?.href).toContain("marca=porsche");
    expect(b[0]?.href).toContain("4202008");
    expect(b.some((i) => i.href === "#/marca/porsche")).toBe(true);
  });

  it("marca + local no topo (Enter): ferraris/porsches/sp/sul", () => {
    const casos: [string, string, RegExp][] = [
      [
        "quantas ferraris em sao paulo",
        "marca=ferrari",
        /local=uf%3Asp|local=municipio%3A3550308/,
      ],
      [
        "quantos porsches em curitiba",
        "marca=porsche",
        /local=municipio%3A4106902/,
      ],
      ["ferrari em sp", "marca=ferrari", /local=uf%3Asp/],
      ["porsche no sul", "marca=porsche", /local=regiao%3Asul/],
    ];
    for (const [q, marca, local] of casos) {
      const r = buscarGlobal(q, ctxNl);
      expect(r[0]?.categoria, q).toBe("consulta");
      expect(r[0]?.titulo, q).toMatch(/^Pesquisar:/);
      expect(r[0]?.href, q).toContain(marca);
      expect(r[0]?.href, q).toMatch(local);
    }
  });

  it("modelo + cidade/UF/região → #/pesquisa com marca+modelo+local em 1º", () => {
    const casos: [string, string, string, RegExp][] = [
      [
        "quantos porsche 911 em sao paulo",
        "marca=porsche",
        "modelo=911",
        /local=uf%3Asp|local=municipio%3A3550308/,
      ],
      ["porsche 911 em sp", "marca=porsche", "modelo=911", /local=uf%3Asp/],
      [
        "quantos civic em curitiba",
        "marca=honda",
        "modelo=civic",
        /local=municipio%3A4106902/,
      ],
      ["honda civic no parana", "marca=honda", "modelo=civic", /local=uf%3Apr/],
      [
        "quantos fiat strada no sul",
        "marca=fiat",
        "modelo=strada",
        /local=regiao%3Asul/,
      ],
    ];
    for (const [q, marca, modelo, local] of casos) {
      const r = buscarGlobal(q, ctxNl);
      expect(r[0]?.categoria, q).toBe("consulta");
      expect(r[0]?.titulo, q).toMatch(/^Pesquisar:/);
      expect(r[0]?.href, q).toContain("#/pesquisa?");
      expect(r[0]?.href, q).toContain(marca);
      expect(r[0]?.href, q).toContain(modelo);
      expect(r[0]?.href, q).toMatch(local);
      expect(
        r.every((i) => !/sem modelo informado/i.test(i.titulo)),
        q,
      ).toBe(true);
    }
  });

  it("modelo + Brasil / só modelo → #/modelo/<marca>/<modelo> em 1º", () => {
    const brasil = buscarGlobal("quantas ferrari 488 no brasil", ctxNl);
    expect(brasil[0]?.href).toBe("#/modelo/ferrari/488-gtb");
    expect(brasil[0]?.titulo.toLowerCase()).not.toMatch(/sem modelo/);

    const soModelo = buscarGlobal("porsche 911", ctxNl);
    expect(soModelo[0]?.href).toBe("#/modelo/porsche/911");

    const civic = buscarGlobal("civic", ctxNl);
    expect(civic[0]?.href).toBe("#/modelo/honda/civic");
  });

  it("ferrari sozinha → #/marca/ferrari em 1º (não Pesquisar)", () => {
    expect(buscarGlobal("ferrari", ctxNl)[0]?.href).toBe("#/marca/ferrari");
  });

  it("exclusivos / raros / motos exclusivas separados", () => {
    const ex = buscarGlobal("exclusivos em curitiba", ctxNl);
    expect(ex[0]?.href).toBe("#/exclusivos?cidade=4106902");
    expect(ex.some((i) => i.href === "#/exclusivos")).toBe(false);

    expect(
      buscarGlobal("carros exclusivos", ctxNl).some(
        (i) => i.href === "#/exclusivos",
      ),
    ).toBe(true);
    expect(
      buscarGlobal("motos exclusivas", ctxNl).some(
        (i) => i.href === "#/exclusivos?cat=motos-exclusivas",
      ),
    ).toBe(true);
    expect(
      buscarGlobal("carros raros", ctxNl).some(
        (i) => i.href === "#/exclusivos",
      ),
    ).toBe(true);
  });

  it("1º resultado Ctrl+K: cidade ?cidade=; UF/região → sub-rota; motos ?cat=", () => {
    const curitiba = buscarGlobal("carros exclusivos em curitiba", ctxNl);
    expect(curitiba[0]?.href).toBe("#/exclusivos?cidade=4106902");
    expect(curitiba[0]?.titulo).toMatch(/curitiba/i);
    expect(curitiba[0]?.detalhe).toMatch(/cidade/);
    expect(curitiba.some((i) => i.href === "#/exclusivos")).toBe(false);
    expect(curitiba.some((i) => i.href.includes("cat=motos-exclusivas"))).toBe(
      false,
    );

    const motosSp = buscarGlobal("motos exclusivas em sp", ctxNl);
    expect(motosSp[0]?.href).toBe("#/exclusivos?cat=motos-exclusivas&uf=sp");
    expect(motosSp[0]?.titulo).toMatch(/motos exclusivas/i);
    expect(motosSp[0]?.detalhe).toMatch(/estado/);
    expect(motosSp.some((i) => i.href === "#/exclusivos")).toBe(false);
    expect(motosSp.some((i) => i.href === "#/estado/SP/exclusivos")).toBe(
      false,
    );
    expect(
      motosSp.some((i) => i.href === "#/exclusivos?cat=motos-exclusivas"),
    ).toBe(false);

    const sul = buscarGlobal("carros exclusivos no sul", ctxNl);
    expect(sul[0]?.href).toBe("#/regiao/sul/exclusivos");
    expect(sul[0]?.titulo).toMatch(/exclusivos no sul/i);
    expect(sul.some((i) => i.href === "#/exclusivos")).toBe(false);
    expect(sul.some((i) => i.href.includes("motos"))).toBe(false);

    const sc = buscarGlobal("carros exclusivos em santa catarina", ctxNl);
    expect(sc[0]?.href).toBe("#/estado/SC/exclusivos");
    expect(sc[0]?.titulo).toMatch(/exclusivos/i);
    expect(sc.some((i) => i.href.includes("cat=motos-exclusivas"))).toBe(false);
  });

  it("exclusivos no brasil: ranking nacional separado carros ≠ motos", () => {
    const carrosBr = buscarGlobal("carros exclusivos no brasil", ctxNl);
    expect(carrosBr[0]?.href).toBe("#/exclusivos");
    expect(carrosBr[0]?.detalhe).toMatch(/brasil/i);
    expect(carrosBr.some((i) => i.href.includes("cat=motos-exclusivas"))).toBe(
      false,
    );

    const motosBr = buscarGlobal("motos exclusivas no brasil", ctxNl);
    expect(motosBr[0]?.href).toBe("#/exclusivos?cat=motos-exclusivas");
    expect(motosBr[0]?.detalhe).toMatch(/motos exclusivas/);
    expect(motosBr[0]?.detalhe).not.toMatch(/carros/);
    expect(motosBr.some((i) => i.href === "#/exclusivos")).toBe(false);
  });

  it("comparar e ranking em frases naturais", () => {
    expect(buscarGlobal("comparar sp e rj", ctxNl)[0]?.href).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
    expect(buscarGlobal("comparar sp e rj", ctxNl)[0]?.titulo).toMatch(
      /Comparar SP e RJ/i,
    );
    expect(buscarGlobal("sp x mg", ctxNl)[0]?.href).toBe(
      "#/comparar/estados?itens=SP,MG",
    );
    expect(buscarGlobal("sao paulo vs parana", ctxNl)[0]?.href).toBe(
      "#/comparar/estados?itens=SP,PR",
    );
    expect(buscarGlobal("comparar bahia e ceara", ctxNl)[0]?.href).toBe(
      "#/comparar/estados?itens=BA,CE",
    );
    expect(buscarGlobal("comparar sudeste e sul", ctxNl)[0]?.href).toBe(
      "#/comparar/regioes?itens=sudeste,sul",
    );
    expect(buscarGlobal("norte vs nordeste", ctxNl)[0]?.href).toBe(
      "#/comparar/regioes?itens=norte,nordeste",
    );
    expect(buscarGlobal("sudeste x centro-oeste", ctxNl)[0]?.href).toBe(
      "#/comparar/regioes?itens=sudeste,centro-oeste",
    );
    expect(buscarGlobal("comparar ferrari e porsche", ctxNl)[0]?.href).toBe(
      "#/comparar/marcas?itens=ferrari,porsche",
    );
    expect(
      buscarGlobal("comparar ferrari e porsche", ctxNl)[0]?.titulo,
    ).toMatch(/Comparar ferrari e porsche/i);
    expect(buscarGlobal("toyota x honda", ctxNl)[0]?.href).toBe(
      "#/comparar/marcas?itens=toyota,honda",
    );
    expect(buscarGlobal("bmw vs mercedes", ctxNl)[0]?.href).toBe(
      "#/comparar/marcas?itens=bmw,mercedes-benz",
    );
    expect(buscarGlobal("volkswagen contra fiat", ctxNl)[0]?.href).toBe(
      "#/comparar/marcas?itens=volkswagen,fiat",
    );
    expect(buscarGlobal("onix vs hb20", ctxNl)[0]?.href).toBe(
      "#/comparar/modelos?itens=chevrolet/onix,hyundai/hb20",
    );
    expect(buscarGlobal("onix vs hb20", ctxNl)[0]?.titulo).toMatch(
      /Comparar onix e hb20/i,
    );
    expect(buscarGlobal("gol x palio", ctxNl)[0]?.href).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,fiat/palio",
    );
    expect(buscarGlobal("comparar campinas e curitiba", ctxNl)[0]?.href).toBe(
      "#/comparar?cidades=3509502,4106902",
    );
    expect(
      buscarGlobal("comparar campinas e curitiba", ctxNl)[0]?.titulo,
    ).toMatch(/Comparar Campinas e Curitiba/i);
    expect(buscarGlobal("curitiba vs porto alegre", ctxNl)[0]?.href).toBe(
      "#/comparar?cidades=4106902,4314902",
    );
    expect(buscarGlobal("santos x ribeirao preto", ctxNl)[0]?.href).toBe(
      "#/comparar?cidades=3548500,3543402",
    );
    expect(buscarGlobal("belo horizonte contra salvador", ctxNl)[0]?.href).toBe(
      "#/comparar?cidades=3106200,2927408",
    );
    expect(
      buscarGlobal("comparar florianopolis e joinville", ctxNl)[0]?.href,
    ).toBe("#/comparar?cidades=4205407,4209102");
    expect(buscarGlobal("sao paulo x curitiba", ctxNl)[0]?.href).toBe(
      "#/comparar?cidades=3550308,4106902",
    );
    expect(buscarGlobal("sao paulo x rio de janeiro", ctxNl)[0]?.href).toBe(
      "#/comparar/estados?itens=SP,RJ",
    );
    expect(buscarGlobal("campinas sp x curitiba pr", ctxNl)[0]?.href).toBe(
      "#/comparar?cidades=3509502,4106902",
    );
    expect(buscarGlobal("comparar cidades", ctxNl)[0]?.href).toBe("#/comparar");
    expect(buscarGlobal("ranking de cidades", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios",
    );
    expect(buscarGlobal("cidades com mais carros", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios",
    );
    // Frota total (indicador padrão) — maior/mais + frota/veículos.
    expect(buscarGlobal("cidades com maior frota", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios",
    );
    expect(
      buscarGlobal("cidades com maior frota de veículos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios");
    expect(
      buscarGlobal("cidades com maior frota de veiculos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios");
    expect(buscarGlobal("cidades com mais veículos", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios",
    );
    expect(buscarGlobal("cidades com mais veiculos", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios",
    );
    expect(
      buscarGlobal("municípios com maior frota de veículos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios");
    expect(
      buscarGlobal("cidades com menor frota de veículos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?ord=valor-asc");
    expect(
      buscarGlobal("cidades com menor frota de veiculos", ctxNl)[0]?.titulo,
    ).toBe("Menos carros");
    expect(buscarGlobal("carros por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=automoveis-por-mil",
    );
    expect(
      buscarGlobal("cidades com mais carros por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=automoveis-por-mil");
    expect(buscarGlobal("cidades com mais motos", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=motocicleta",
    );
    expect(
      buscarGlobal("cidades com maior proporção de motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=motos-pct");
    expect(
      buscarGlobal("cidades com maior percentual de motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=motos-pct");
    expect(
      buscarGlobal("participação de motos por cidade", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=motos-pct");
    expect(
      buscarGlobal("porcentagem de motos por município", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=motos-pct");
    expect(buscarGlobal("onde tem mais moto que carro", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=motos-pct",
    );
    expect(buscarGlobal("motos por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(
      buscarGlobal("cidades com mais motos por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=motocicletas-por-mil");
    expect(
      buscarGlobal("motocicletas por 1000 habitantes", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=motocicletas-por-mil");
    expect(buscarGlobal("motos por mil hab", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(buscarGlobal("ranking motos per capita", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(buscarGlobal("moto por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(buscarGlobal("motocicleta por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(buscarGlobal("ranking de estados", ctxNl)[0]?.href).toBe(
      "#/ranking/estados",
    );
    expect(buscarGlobal("estados com mais carros", ctxNl)[0]?.href).toBe(
      "#/ranking/estados",
    );
    expect(buscarGlobal("estados com mais veiculos", ctxNl)[0]?.href).toBe(
      "#/ranking/estados",
    );
    expect(buscarGlobal("estados com maior frota", ctxNl)[0]?.href).toBe(
      "#/ranking/estados",
    );
    expect(
      buscarGlobal("estados com maior frota de veículos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados");
    expect(
      buscarGlobal("estados com maior frota de veiculos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados");
    expect(buscarGlobal("estados com mais veículos", ctxNl)[0]?.href).toBe(
      "#/ranking/estados",
    );
    expect(
      buscarGlobal("ranking de estados por frota total", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados");
    expect(
      buscarGlobal("estados com menor frota de veículos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?ord=valor-asc");
    expect(
      buscarGlobal("estados com menor frota de veiculos", ctxNl)[0]?.titulo,
    ).toBe("Menos carros");
    // Não regredir indicadores específicos.
    expect(buscarGlobal("estados com mais motos", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?tipo=motocicleta",
    );
    expect(
      buscarGlobal("estados com maior proporção de motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=motos-pct");
    expect(
      buscarGlobal("estados com maior percentual de motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=motos-pct");
    expect(
      buscarGlobal("participação de motos por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=motos-pct");
    expect(
      buscarGlobal("porcentagem de motos por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=motos-pct");
    expect(
      buscarGlobal("ranking de estados por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=automoveis-por-mil");
    expect(
      buscarGlobal("estados com mais carros por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=automoveis-por-mil");
    expect(
      buscarGlobal("estados com mais motos por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=motocicletas-por-mil");
    expect(
      buscarGlobal("ufs com mais motos por mil habitantes", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=motocicletas-por-mil");
    expect(buscarGlobal("estados motos per capita", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=motocicletas-por-mil",
    );
    // Elétricos / híbridos e crescimento (`?indicador=` real).
    expect(
      buscarGlobal("cidades com mais carros elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos");
    expect(
      buscarGlobal("cidades com mais carros elétricos", ctxNl)[0]?.titulo,
    ).toMatch(/elétricos/i);
    expect(
      buscarGlobal("cidades com mais carros eletricos", ctxNl)[0]?.titulo,
    ).toBe("Elétricos e híbridos");
    expect(buscarGlobal("ranking de híbridos", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=eletricos",
    );
    expect(
      buscarGlobal("estados com mais carros elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=eletricos");
    expect(
      buscarGlobal("estados com mais carros elétricos", ctxNl)[0]?.titulo,
    ).toMatch(/elétricos/i);
    expect(
      buscarGlobal("estados com mais carros eletricos", ctxNl)[0]?.titulo,
    ).toBe("Estados · elétricos e híbridos");
    expect(
      buscarGlobal("cidades de sp com mais carros elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos&uf=sp");
    expect(
      buscarGlobal("cidades de sp com mais carros elétricos", ctxNl)[0]?.titulo,
    ).toMatch(/elétricos/i);
    // Elétricos-pct: proporção / % (não volume absoluto).
    expect(
      buscarGlobal("cidades com maior proporção de carros elétricos", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct");
    expect(
      buscarGlobal("cidades com maior % de elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct");
    expect(
      buscarGlobal("proporção de elétricos por cidade", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct");
    expect(
      buscarGlobal("estados com maior proporção de carros elétricos", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?indicador=eletricos-pct");
    expect(
      buscarGlobal("estados com maior % de veículos elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=eletricos-pct");
    expect(
      buscarGlobal("proporção de elétricos por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=eletricos-pct");
    expect(
      buscarGlobal("cidades de sp com maior proporção de elétricos", ctxNl)[0]
        ?.href,
    ).toBe("#/estado/SP?indicador=eletricos-pct");
    expect(
      buscarGlobal("cidades de sp com maior proporção de elétricos", ctxNl)[0]
        ?.titulo,
    ).toBe("Cidades de São Paulo · % de elétricos e híbridos");
    expect(
      buscarGlobal(
        "cidades do sudeste com maior proporção de elétricos",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct&regiao=sudeste");
    expect(
      buscarGlobal(
        "estados do sudeste com maior proporção de elétricos",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/estados?indicador=eletricos-pct&regiao=sudeste");
    expect(
      buscarGlobal("metropoles com maior proporção de elétricos", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct&porte=acima-500k");
    expect(
      buscarGlobal("cidades com menor proporção de elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct&ord=valor-asc");
    expect(
      buscarGlobal("cidades com menor proporção de elétricos", ctxNl)[0]
        ?.titulo,
    ).toBe("Menor proporção de elétricos");
    // Não-regressão: volume absoluto continua em `eletricos` (título explícito).
    expect(
      buscarGlobal("cidades com mais carros eletricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos");
    expect(
      buscarGlobal("cidades com mais carros eletricos", ctxNl)[0]?.titulo,
    ).toMatch(/elétricos/i);
    expect(
      buscarGlobal("estados com mais carros eletricos", ctxNl)[0]?.titulo,
    ).toMatch(/elétricos/i);
    // Idade média da frota por estado (padrão SPA = frota mais nova, sem ord).
    expect(buscarGlobal("estados com a frota mais nova", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=idade-media",
    );
    expect(
      buscarGlobal("estados com a frota mais nova", ctxNl)[0]?.titulo,
    ).toBe("Estados · frota mais nova");
    expect(buscarGlobal("estados com carros mais novos", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=idade-media",
    );
    expect(
      buscarGlobal("idade média da frota por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=idade-media");
    expect(
      buscarGlobal("idade média da frota por estado", ctxNl)[0]?.titulo,
    ).toBe("Estados · idade média da frota");
    expect(
      buscarGlobal("estados com a frota mais antiga", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=idade-media&ord=valor-desc");
    expect(
      buscarGlobal("estados com a frota mais antiga", ctxNl)[0]?.titulo,
    ).toBe("Estados · frota mais antiga");
    expect(buscarGlobal("estados com carros mais velhos", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=idade-media&ord=valor-desc",
    );
    expect(buscarGlobal("estados com frota mais velha", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=idade-media&ord=valor-desc",
    );
    expect(
      buscarGlobal("estados do sul com a frota mais nova", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=idade-media&regiao=sul");
    expect(
      buscarGlobal("estados do sul com a frota mais nova", ctxNl)[0]?.titulo,
    ).toBe("Estados · frota mais nova");
    expect(
      buscarGlobal("estados do sudeste com a frota mais antiga", ctxNl)[0]
        ?.href,
    ).toBe(
      "#/ranking/estados?indicador=idade-media&regiao=sudeste&ord=valor-desc",
    );
    expect(
      buscarGlobal("estados do sudeste com a frota mais antiga", ctxNl)[0]
        ?.titulo,
    ).toBe("Estados · frota mais antiga");
    // Não-regressão: marcas/modelos e páginas temáticas de idade.
    expect(
      buscarGlobal("marcas com frota mais nova", ctxNl)[0]?.href,
    ).not.toMatch(/indicador=idade-media/);
    expect(
      buscarGlobal("modelos com frota mais antiga", ctxNl)[0]?.href,
    ).not.toMatch(/indicador=idade-media/);
    expect(buscarGlobal("idade da frota em SP", ctxNl)[0]?.href).toBe(
      "#/estado/SP/ano-fabricacao",
    );
    expect(buscarGlobal("idade da frota no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/ano-fabricacao",
    );
    // Idade média nas cidades de um estado (padrão municipal = valor desc).
    expect(
      buscarGlobal("cidades de SP com frota mais nova", ctxNl)[0]?.href,
    ).toBe("#/estado/SP?indicador=idade-media&ord=valor-asc");
    expect(
      buscarGlobal("cidades de SP com frota mais nova", ctxNl)[0]?.titulo,
    ).toBe("Cidades de São Paulo · frota mais nova");
    expect(
      buscarGlobal("municípios de MG com carros mais antigos", ctxNl)[0]?.href,
    ).toBe("#/estado/MG?indicador=idade-media");
    expect(
      buscarGlobal("municípios de MG com carros mais antigos", ctxNl)[0]
        ?.titulo,
    ).toBe("Cidades de Minas Gerais · frota mais antiga");
    expect(
      buscarGlobal("cidades com carros mais velhos no paraná", ctxNl)[0]?.href,
    ).toBe("#/estado/PR?indicador=idade-media");
    expect(
      buscarGlobal("cidades com carros mais velhos no paraná", ctxNl)[0]
        ?.titulo,
    ).toBe("Cidades de Paraná · frota mais antiga");
    expect(
      buscarGlobal("idade média da frota das cidades de SC", ctxNl)[0]?.href,
    ).toBe("#/estado/SC?indicador=idade-media");
    expect(
      buscarGlobal("idade média da frota das cidades de SC", ctxNl)[0]?.titulo,
    ).toBe("Cidades de Santa Catarina · idade média da frota");
    expect(buscarGlobal("frota mais velha cidades do RS", ctxNl)[0]?.href).toBe(
      "#/estado/RS?indicador=idade-media",
    );
    // Não-regressão: elétricos (volume) / marcas / modelos / temática.
    expect(
      buscarGlobal("cidades de SP com mais eletricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos&uf=sp");
    // eletricos-pct + cidade + UF → página do estado (não ranking filtrado).
    expect(
      buscarGlobal("cidades de SP com maior proporção de elétricos", ctxNl)[0]
        ?.href,
    ).toBe("#/estado/SP?indicador=eletricos-pct");
    expect(
      buscarGlobal(
        "municípios de MG com mais carros elétricos proporcionalmente",
        ctxNl,
      )[0]?.href,
    ).toBe("#/estado/MG?indicador=eletricos-pct");
    expect(
      buscarGlobal(
        "percentual de carros elétricos nas cidades do Paraná",
        ctxNl,
      )[0]?.href,
    ).toBe("#/estado/PR?indicador=eletricos-pct");
    expect(
      buscarGlobal("cidades de SC com menor proporção de elétricos", ctxNl)[0]
        ?.href,
    ).toBe("#/estado/SC?indicador=eletricos-pct&ord=valor-asc");
    expect(
      buscarGlobal("cidades de SC com menor proporção de elétricos", ctxNl)[0]
        ?.titulo,
    ).toBe("Cidades de Santa Catarina · menor proporção de elétricos");
    expect(
      buscarGlobal("cidades com maior proporção de elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct");
    expect(
      buscarGlobal("estados com maior proporção de elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=eletricos-pct");
    // diesel-pct: % de veículos a diesel por estado.
    expect(
      buscarGlobal("estados com maior proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(
      buscarGlobal("estados com maior proporcao de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(
      buscarGlobal("estados com mais veículos a diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(
      buscarGlobal("estados com mais veiculos a diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(
      buscarGlobal("estados com mais carros a diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(buscarGlobal("ranking de estados por diesel", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=diesel-pct",
    );
    expect(
      buscarGlobal("percentual de diesel por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(
      buscarGlobal("estados com maior proporção de diesel", ctxNl)[0]?.titulo,
    ).toBe("Estados · % de diesel");
    expect(
      buscarGlobal("estados com menor proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct&ord=valor-asc");
    expect(
      buscarGlobal("estados com menos veículos a diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct&ord=valor-asc");
    expect(
      buscarGlobal("estados com menor proporção de diesel", ctxNl)[0]?.titulo,
    ).toBe("Menor proporção de diesel");
    expect(
      buscarGlobal("estados do sul com maior proporção de diesel", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct&regiao=sul");
    // diesel-pct: % de veículos a diesel por município/cidade.
    expect(
      buscarGlobal("cidades com maior proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(
      buscarGlobal("cidades com maior proporcao de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(
      buscarGlobal("cidades com mais carros a diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(
      buscarGlobal("cidades com mais veiculos a diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(
      buscarGlobal("municípios com maior proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(buscarGlobal("cidades mais diesel", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=diesel-pct",
    );
    expect(buscarGlobal("ranking de cidades por diesel", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=diesel-pct",
    );
    expect(
      buscarGlobal("cidades com maior proporção de diesel", ctxNl)[0]?.titulo,
    ).toBe("Maior % de diesel");
    expect(buscarGlobal("cidades menos diesel", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=diesel-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("cidades com menor proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct&ord=valor-asc");
    expect(buscarGlobal("cidades menos diesel", ctxNl)[0]?.titulo).toBe(
      "Menor proporção de diesel",
    );
    expect(
      buscarGlobal("cidades do sudeste com maior proporção de diesel", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct&regiao=sudeste");
    expect(
      buscarGlobal("cidades de SP com maior proporção de diesel", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct&uf=sp");
    // Não-regressão: elétricos / caminhões / estados diesel / frota / idade /
    // combustível / exclusivos.
    expect(
      buscarGlobal("estados com maior proporção de elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=eletricos-pct");
    expect(
      buscarGlobal("cidades com maior proporção de elétricos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct");
    expect(buscarGlobal("estados com mais caminhões", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?tipo=caminhao",
    );
    expect(
      buscarGlobal("estados com maior proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(buscarGlobal("carros a diesel", ctxNl)[0]?.href).toBe(
      "#/brasil/combustivel",
    );
    expect(buscarGlobal("estados com maior frota", ctxNl)[0]?.href).toBe(
      "#/ranking/estados",
    );
    expect(
      buscarGlobal("idade média da frota por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=idade-media");
    expect(buscarGlobal("carros exclusivos", ctxNl)[0]?.href).toBe(
      "#/exclusivos",
    );
    expect(buscarGlobal("motos exclusivas", ctxNl)[0]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    ); // flex-pct: % de veículos flex por estado.
    expect(
      buscarGlobal("estados com maior proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("estados com maior proporcao de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(buscarGlobal("estados com mais carros flex", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=flex-pct",
    );
    expect(buscarGlobal("estados com mais veiculos flex", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=flex-pct",
    );
    expect(
      buscarGlobal("estados com mais carros bicombustível", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("estados com mais carros bicombustivel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("proporção de veículos flex por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("proporcao de veiculos flex por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(buscarGlobal("ranking de estados por flex", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=flex-pct",
    );
    expect(buscarGlobal("ranking flex", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=flex-pct",
    );
    expect(
      buscarGlobal("proporção de álcool e gasolina por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("proporcao de alcool e gasolina por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("estados com maior proporção de flex", ctxNl)[0]?.titulo,
    ).toBe("Estados · % de flex");
    expect(
      buscarGlobal("estados com menor proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct&ord=valor-asc");
    expect(buscarGlobal("estados menos flex", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=flex-pct&ord=valor-asc",
    );
    expect(buscarGlobal("estados com menos carros flex", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=flex-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("estados com menor proporção de flex", ctxNl)[0]?.titulo,
    ).toBe("Menor proporção de flex");
    expect(
      buscarGlobal("estados do sul com maior proporção de flex", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct&regiao=sul");
    // flex-pct: % de veículos flex por município/cidade.
    expect(
      buscarGlobal("cidades com maior proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=flex-pct");
    expect(
      buscarGlobal("cidades com maior proporcao de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=flex-pct");
    expect(buscarGlobal("cidades com mais carros flex", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(buscarGlobal("cidades com mais veiculos flex", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(
      buscarGlobal("municípios com maior proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=flex-pct");
    expect(buscarGlobal("cidades mais flex", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(buscarGlobal("cidades mais bicombustíveis", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(buscarGlobal("cidades mais bicombustiveis", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(buscarGlobal("ranking de cidades por flex", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=flex-pct",
    );
    expect(
      buscarGlobal("cidades com maior proporção de flex", ctxNl)[0]?.titulo,
    ).toBe("Maior % de flex");
    expect(buscarGlobal("cidades menos flex", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=flex-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("cidades com menor proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=flex-pct&ord=valor-asc");
    expect(buscarGlobal("cidades menos flex", ctxNl)[0]?.titulo).toBe(
      "Menor proporção de flex",
    );
    expect(
      buscarGlobal("cidades do sudeste com maior proporção de flex", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=flex-pct&regiao=sudeste");
    expect(
      buscarGlobal("cidades de SP com maior proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=flex-pct&uf=sp");
    // Não-regressão flex: diesel / elétricos / estados flex / combustível /
    // exclusivos.
    expect(
      buscarGlobal("estados com maior proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(
      buscarGlobal("cidades com maior proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(
      buscarGlobal("estados com maior proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(buscarGlobal("carros flex", ctxNl)[0]?.href).toBe(
      "#/brasil/combustivel",
    );
    expect(buscarGlobal("carros exclusivos", ctxNl)[0]?.href).toBe(
      "#/exclusivos",
    );
    expect(buscarGlobal("motos exclusivas", ctxNl)[0]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    // gasolina-pct: % de veículos a gasolina pura por estado.
    expect(
      buscarGlobal("estados com maior proporção de gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(
      buscarGlobal("estados com maior proporcao de gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(
      buscarGlobal("estados com mais carros a gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(
      buscarGlobal("estados com mais veiculos a gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(
      buscarGlobal("proporção de gasolina por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(
      buscarGlobal("proporcao de gasolina por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(
      buscarGlobal("ranking de estados por gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(buscarGlobal("ranking gasolina", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=gasolina-pct",
    );
    expect(buscarGlobal("ranking gasolina estados", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=gasolina-pct",
    );
    expect(
      buscarGlobal("estados com maior proporção de gasolina", ctxNl)[0]?.titulo,
    ).toBe("Estados · % de gasolina");
    expect(
      buscarGlobal("estados com menor proporção de gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct&ord=valor-asc");
    expect(buscarGlobal("estados menos gasolina", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=gasolina-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("estados com menos carros a gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct&ord=valor-asc");
    expect(
      buscarGlobal("estados com menor proporção de gasolina", ctxNl)[0]?.titulo,
    ).toBe("Menor proporção de gasolina");
    expect(
      buscarGlobal("estados do sul com maior proporção de gasolina", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct&regiao=sul");
    // gasolina-pct: % de veículos a gasolina pura por município/cidade.
    expect(
      buscarGlobal("cidades com maior proporção de gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct");
    expect(
      buscarGlobal("cidades com maior proporcao de gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct");
    expect(
      buscarGlobal("cidades com mais carros a gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct");
    expect(
      buscarGlobal("cidades com mais veiculos a gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct");
    expect(
      buscarGlobal("municípios com maior proporção de gasolina", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct");
    expect(buscarGlobal("cidades mais gasolina", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=gasolina-pct",
    );
    expect(
      buscarGlobal("ranking de cidades por gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct");
    expect(
      buscarGlobal("cidades com maior proporção de gasolina", ctxNl)[0]?.titulo,
    ).toBe("Maior % de gasolina");
    expect(buscarGlobal("cidades menos gasolina", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=gasolina-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("cidades com menor proporção de gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct&ord=valor-asc");
    expect(buscarGlobal("cidades menos gasolina", ctxNl)[0]?.titulo).toBe(
      "Menor proporção de gasolina",
    );
    expect(
      buscarGlobal(
        "cidades do sudeste com maior proporção de gasolina",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct&regiao=sudeste");
    expect(
      buscarGlobal("cidades de SP com maior proporção de gasolina", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=gasolina-pct&uf=sp");
    // Não-regressão gasolina: flex / álcool+gasolina / diesel / estados /
    // exclusivos.
    expect(
      buscarGlobal("proporção de álcool e gasolina por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("proporcao de alcool/gasolina por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("estados com maior proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=flex-pct");
    expect(
      buscarGlobal("cidades com maior proporção de flex", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=flex-pct");
    expect(
      buscarGlobal("cidades com mais carros álcool e gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=flex-pct");
    expect(
      buscarGlobal("estados com maior proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=diesel-pct");
    expect(
      buscarGlobal("cidades com maior proporção de diesel", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=diesel-pct");
    expect(
      buscarGlobal("estados com maior proporção de gasolina", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=gasolina-pct");
    expect(buscarGlobal("carros a gasolina", ctxNl)[0]?.href).toBe(
      "#/brasil/combustivel",
    );
    expect(buscarGlobal("carros exclusivos", ctxNl)[0]?.href).toBe(
      "#/exclusivos",
    );
    expect(buscarGlobal("motos exclusivas", ctxNl)[0]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(buscarGlobal("cidades que mais cresceram", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=crescimento",
    );
    expect(
      buscarGlobal("municípios com maior crescimento da frota", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=crescimento");
    expect(buscarGlobal("estados que mais cresceram", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?indicador=crescimento",
    );
    expect(
      buscarGlobal("cidades de sc que mais cresceram", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=crescimento&uf=sc");
    // Ranking territorial + UF/região (query real de hashRanking*).
    expect(buscarGlobal("cidades de sp com mais carros", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?uf=sp",
    );
    expect(buscarGlobal("cidades de mg com mais motos", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=motocicleta&uf=mg",
    );
    expect(
      buscarGlobal("cidades do pr com mais caminhões", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=caminhao&uf=pr");
    expect(
      buscarGlobal("cidades de sc com mais caminhonetes", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=caminhonete&uf=sc");
    expect(buscarGlobal("cidades da ba com mais ônibus", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=onibus&uf=ba",
    );
    expect(
      buscarGlobal("cidades de sp com mais carros por habitante", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=automoveis-por-mil&uf=sp");
    expect(
      buscarGlobal("cidades do ce com mais motos por habitante", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=motocicletas-por-mil&uf=ce");
    expect(
      buscarGlobal("cidades do sudeste com mais carros", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?regiao=sudeste");
    expect(
      buscarGlobal("cidades do nordeste com mais motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=motocicleta&regiao=nordeste");
    expect(
      buscarGlobal("cidades do pi com maior proporção de motos", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=motos-pct&uf=pi");
    expect(
      buscarGlobal(
        "cidades do nordeste com maior percentual de motos",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/municipios?indicador=motos-pct&regiao=nordeste");
    expect(
      buscarGlobal("estados do nordeste com mais motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=motocicleta&regiao=nordeste");
    expect(
      buscarGlobal("estados do nordeste com maior proporção de motos", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?indicador=motos-pct&regiao=nordeste");
    // tipo-pct: proporção/percentual/participação de outros tipos SENATRAN.
    expect(
      buscarGlobal("cidades com maior proporção de caminhões", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=caminhao&indicador=tipo-pct");
    expect(
      buscarGlobal("cidades com maior percentual de ônibus", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct");
    expect(
      buscarGlobal("estados com maior proporção de caminhões", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=caminhao&indicador=tipo-pct");
    expect(
      buscarGlobal("estados com maior participação de caminhonetes", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal("cidades com maior proporção de caminhonetes", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal(
        "cidades com maior proporção de caminhonetes na frota",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal("participação de picapes na frota por cidade", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal("estados com maior proporção de caminhonetes", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal("percentual de caminhonetes por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal("proporção de caminhonetes por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal("proporção de pickups por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal("cidades com maior proporção de picapes", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct");
    expect(
      buscarGlobal("cidades com menor proporção de caminhonetes", ctxNl)[0]
        ?.href,
    ).toBe(
      "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("cidades com menor proporção de caminhonetes", ctxNl)[0]
        ?.titulo,
    ).toBe("Menor proporção de caminhonetes");
    expect(buscarGlobal("estados menor % de picapes", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("estados com menor proporção de picapes", ctxNl)[0]?.titulo,
    ).toBe("Menor proporção de caminhonetes");
    expect(
      buscarGlobal("municípios menor % de picapes na frota", ctxNl)[0]?.href,
    ).toBe(
      "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal(
        "cidades de SP com maior proporção de caminhonetes",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&uf=sp");
    expect(
      buscarGlobal("cidades do sul com menor proporção de picapes", ctxNl)[0]
        ?.href,
    ).toBe(
      "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&regiao=sul&ord=valor-asc",
    );
    expect(
      buscarGlobal(
        "estados do centro-oeste com maior proporção de caminhonetes",
        ctxNl,
      )[0]?.href,
    ).toBe(
      "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct&regiao=centro-oeste",
    );
    expect(
      buscarGlobal("cidades com maior proporção de ônibus", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct");
    expect(
      buscarGlobal("cidades com maior proporção de ônibus na frota", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct");
    expect(
      buscarGlobal("participação de coletivos na frota por cidade", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct");
    expect(
      buscarGlobal("estados com maior proporção de ônibus", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=onibus&indicador=tipo-pct");
    expect(
      buscarGlobal("percentual de ônibus por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=onibus&indicador=tipo-pct");
    expect(buscarGlobal("proporção de ônibus por estado", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?tipo=onibus&indicador=tipo-pct",
    );
    expect(
      buscarGlobal("proporção de coletivos por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=onibus&indicador=tipo-pct");
    expect(
      buscarGlobal("cidades com maior proporção de coletivos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct");
    expect(
      buscarGlobal("cidades com menor proporção de ônibus", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct&ord=valor-asc");
    expect(
      buscarGlobal("cidades com menor proporção de ônibus", ctxNl)[0]?.titulo,
    ).toBe("Menor proporção de ônibus");
    expect(buscarGlobal("estados menor % de onibus", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?tipo=onibus&indicador=tipo-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("estados com menor proporção de coletivos", ctxNl)[0]
        ?.titulo,
    ).toBe("Menor proporção de ônibus");
    expect(
      buscarGlobal("municípios menor % de onibus na frota", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct&ord=valor-asc");
    expect(
      buscarGlobal("cidades de SP com maior proporção de ônibus", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct&uf=sp");
    expect(
      buscarGlobal("cidades do sul com menor proporção de coletivos", ctxNl)[0]
        ?.href,
    ).toBe(
      "#/ranking/municipios?tipo=onibus&indicador=tipo-pct&regiao=sul&ord=valor-asc",
    );
    expect(
      buscarGlobal(
        "estados do nordeste com maior proporção de ônibus",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/estados?tipo=onibus&indicador=tipo-pct&regiao=nordeste");
    expect(
      buscarGlobal("cidades com maior proporção de carros", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=automovel&indicador=tipo-pct");
    expect(
      buscarGlobal("cidades com maior proporção de carros na frota", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=automovel&indicador=tipo-pct");
    expect(
      buscarGlobal("participação de automóveis na frota por cidade", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=automovel&indicador=tipo-pct");
    expect(
      buscarGlobal("estados com maior proporção de carros", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=automovel&indicador=tipo-pct");
    expect(
      buscarGlobal("percentual de carros por estado", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=automovel&indicador=tipo-pct");
    expect(buscarGlobal("proporção de carros por estado", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?tipo=automovel&indicador=tipo-pct",
    );
    expect(
      buscarGlobal("cidades com menor proporção de carros", ctxNl)[0]?.href,
    ).toBe(
      "#/ranking/municipios?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
    );
    expect(
      buscarGlobal("cidades com menor proporção de carros", ctxNl)[0]?.titulo,
    ).toBe("Menor proporção de automóveis");
    expect(
      buscarGlobal("estados com menor proporção de carros", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=automovel&indicador=tipo-pct&ord=valor-asc");
    expect(
      buscarGlobal("estados com menor proporção de carros", ctxNl)[0]?.titulo,
    ).toBe("Menor proporção de automóveis");
    expect(
      buscarGlobal("cidades de SP com maior proporção de carros", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=automovel&indicador=tipo-pct&uf=sp");
    expect(
      buscarGlobal("cidades do sul com menor proporção de carros", ctxNl)[0]
        ?.href,
    ).toBe(
      "#/ranking/municipios?tipo=automovel&indicador=tipo-pct&regiao=sul&ord=valor-asc",
    );
    expect(
      buscarGlobal(
        "estados do nordeste com maior proporção de carros",
        ctxNl,
      )[0]?.href,
    ).toBe(
      "#/ranking/estados?tipo=automovel&indicador=tipo-pct&regiao=nordeste",
    );
    // Sem lexema de %: volume absoluto permanece em ?tipo= (sem indicador).
    expect(buscarGlobal("cidades com mais caminhões", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=caminhao",
    );
    expect(buscarGlobal("cidades com mais caminhonetes", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=caminhonete",
    );
    expect(buscarGlobal("cidades com mais ônibus", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=onibus",
    );
    // Volume absoluto de carros ≠ tipo-pct; per capita / elétricos / motos não regredem.
    expect(buscarGlobal("cidades com mais carros", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios",
    );
    expect(buscarGlobal("estados com mais carros", ctxNl)[0]?.href).toBe(
      "#/ranking/estados",
    );
    expect(buscarGlobal("carros por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=automoveis-por-mil",
    );
    expect(
      buscarGlobal("cidades de mg com maior proporção de caminhões", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=caminhao&indicador=tipo-pct&uf=mg");
    expect(
      buscarGlobal("cidades do sul com maior percentual de ônibus", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=onibus&indicador=tipo-pct&regiao=sul");
    expect(
      buscarGlobal(
        "estados do sul com maior participação de caminhões",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/estados?tipo=caminhao&indicador=tipo-pct&regiao=sul");
    // Motos-pct / elétricos-pct não regredem para tipo-pct de carros.
    expect(
      buscarGlobal("cidades com maior proporção de motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=motos-pct");
    expect(
      buscarGlobal("cidades com maior proporção de carros elétricos", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=eletricos-pct");
    // por-mil: per capita de outros tipos SENATRAN / frota total.
    expect(
      buscarGlobal("cidades com mais caminhões por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=caminhao&indicador=por-mil");
    expect(
      buscarGlobal("estados com mais ônibus por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=onibus&indicador=por-mil");
    expect(buscarGlobal("caminhonetes por 1000 hab", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=caminhonete&indicador=por-mil",
    );
    expect(buscarGlobal("veículos por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=por-mil",
    );
    expect(buscarGlobal("frota por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=por-mil",
    );
    expect(buscarGlobal("taxa de motorização", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=por-mil",
    );
    expect(buscarGlobal("motorização por cidade", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=por-mil",
    );
    expect(
      buscarGlobal("estados com mais veículos por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=por-mil");
    // Carros/motos por habitante não regredem.
    expect(buscarGlobal("carros por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=automoveis-por-mil",
    );
    expect(buscarGlobal("automóveis por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=automoveis-por-mil",
    );
    expect(buscarGlobal("motos por habitante", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    // Volume absoluto sem habitante permanece em ?tipo=.
    expect(buscarGlobal("cidades com mais caminhões", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=caminhao",
    );
    expect(
      buscarGlobal("cidades de mg com mais caminhões por habitante", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?tipo=caminhao&indicador=por-mil&uf=mg");
    expect(
      buscarGlobal("estados do sul com mais ônibus por habitante", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?tipo=onibus&indicador=por-mil&regiao=sul");
    expect(
      buscarGlobal("estados do sul com mais carros por habitante", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?indicador=automoveis-por-mil&regiao=sul");
    expect(
      buscarGlobal("estados do sudeste com mais carros elétricos", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?indicador=eletricos&regiao=sudeste");
    expect(
      buscarGlobal("estados do sudeste com mais carros elétricos", ctxNl)[0]
        ?.titulo,
    ).toMatch(/elétricos/i);
    // Porte populacional (`?porte=` — só municípios; nunca nomes próprios).
    expect(
      buscarGlobal("cidades pequenas com mais carros por habitante", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=automoveis-por-mil&porte=ate-20k");
    expect(
      buscarGlobal("cidades medias de mg com mais motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=motocicleta&uf=mg&porte=20k-100k");
    expect(buscarGlobal("metropoles com mais eletricos", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=eletricos&porte=acima-500k",
    );
    expect(
      buscarGlobal("metropoles com mais eletricos", ctxNl)[0]?.titulo,
    ).toMatch(/elétricos/i);
    expect(
      buscarGlobal(
        "cidades grandes do sul com maior crescimento da frota",
        ctxNl,
      )[0]?.href,
    ).toBe(
      "#/ranking/municipios?indicador=crescimento&regiao=sul&porte=100k-500k",
    );
    expect(
      buscarGlobal("cidades pequenas com mais carros", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?porte=ate-20k");
    expect(
      buscarGlobal(
        "municipios medios com mais veiculos por habitante",
        ctxNl,
      )[0]?.href,
    ).toBe("#/ranking/municipios?indicador=por-mil&porte=20k-100k");
    expect(
      buscarGlobal("cidades grandes com maior proporção de motos", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/municipios?indicador=motos-pct&porte=100k-500k");
    expect(
      buscarGlobal(
        "cidades pequenas com maior proporção de caminhões",
        ctxNl,
      )[0]?.href,
    ).toBe(
      "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct&porte=ate-20k",
    );
    expect(
      buscarGlobal("metropoles com mais caminhões por habitante", ctxNl)[0]
        ?.href,
    ).toBe(
      "#/ranking/municipios?tipo=caminhao&indicador=por-mil&porte=acima-500k",
    );
    expect(
      buscarGlobal("cidades medias com mais caminhonetes", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?tipo=caminhonete&porte=20k-100k");
    // Ordenação crescente (`?ord=valor-asc`) + rótulos naturais.
    expect(buscarGlobal("cidades com menos carros", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?ord=valor-asc",
    );
    expect(buscarGlobal("cidades com menos carros", ctxNl)[0]?.titulo).toBe(
      "Menos carros",
    );
    expect(buscarGlobal("cidades com menor frota", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?ord=valor-asc",
    );
    expect(buscarGlobal("menores frotas do brasil", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?ord=valor-asc",
    );
    expect(buscarGlobal("estados com menos carros", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?ord=valor-asc",
    );
    expect(buscarGlobal("estados com menos motos", ctxNl)[0]?.href).toBe(
      "#/ranking/estados?tipo=motocicleta&ord=valor-asc",
    );
    expect(buscarGlobal("estados com menos motos", ctxNl)[0]?.titulo).toBe(
      "Menos motos",
    );
    expect(
      buscarGlobal("cidades com menos carros por habitante", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=automoveis-por-mil&ord=valor-asc");
    expect(
      buscarGlobal("cidades com menos carros por habitante", ctxNl)[0]?.titulo,
    ).toBe("Menos carros por habitante");
    expect(
      buscarGlobal("estados com menor proporcao de motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?indicador=motos-pct&ord=valor-asc");
    expect(
      buscarGlobal("estados com menor proporcao de motos", ctxNl)[0]?.titulo,
    ).toBe("Menor proporção de motos");
    expect(
      buscarGlobal("cidades com menor crescimento da frota", ctxNl)[0]?.href,
    ).toBe("#/ranking/municipios?indicador=crescimento&ord=valor-asc");
    expect(
      buscarGlobal("cidades com menor crescimento da frota", ctxNl)[0]?.titulo,
    ).toBe("Menor crescimento da frota");
    expect(buscarGlobal("cidades com menos eletricos", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?indicador=eletricos&ord=valor-asc",
    );
    expect(buscarGlobal("cidades com menos eletricos", ctxNl)[0]?.titulo).toBe(
      "Menos elétricos",
    );
    expect(buscarGlobal("cidades com menos caminhoes", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?tipo=caminhao&ord=valor-asc",
    );
    expect(buscarGlobal("cidades com menos caminhoes", ctxNl)[0]?.titulo).toBe(
      "Menos caminhões",
    );
    expect(buscarGlobal("cidades de sp com menos carros", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios?uf=sp&ord=valor-asc",
    );
    expect(
      buscarGlobal("estados do nordeste com menos motos", ctxNl)[0]?.href,
    ).toBe("#/ranking/estados?tipo=motocicleta&regiao=nordeste&ord=valor-asc");
    expect(
      buscarGlobal("cidades grandes com menos carros por habitante", ctxNl)[0]
        ?.href,
    ).toBe(
      "#/ranking/municipios?indicador=automoveis-por-mil&porte=100k-500k&ord=valor-asc",
    );
    expect(
      buscarGlobal("cidades grandes com menos carros por habitante", ctxNl)[0]
        ?.titulo,
    ).toBe("Menos carros por habitante");
    expect(
      rotuloRankingTerritorialAscIntencao("#/ranking/municipios?ord=valor-asc")
        ?.titulo,
    ).toBe("Menos carros");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/municipios?indicador=motos-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de motos");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/municipios?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de automóveis");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/estados?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de automóveis");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de caminhonetes");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de caminhonetes");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/municipios?tipo=onibus&indicador=tipo-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de ônibus");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/estados?tipo=onibus&indicador=tipo-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de ônibus");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/municipios?indicador=eletricos-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de elétricos");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/municipios?indicador=diesel-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de diesel");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/estados?indicador=diesel-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de diesel");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/estados?indicador=flex-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de flex");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/municipios?indicador=flex-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de flex");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/estados?indicador=gasolina-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de gasolina");
    expect(
      rotuloRankingTerritorialAscIntencao(
        "#/ranking/municipios?indicador=gasolina-pct&ord=valor-asc",
      )?.titulo,
    ).toBe("Menor proporção de gasolina");
    expect(
      rotuloRankingTerritorialAscIntencao("#/ranking/municipios"),
    ).toBeNull();
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=diesel-pct",
      )?.titulo,
    ).toBe("Maior % de diesel");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=diesel-pct&regiao=sudeste",
      ),
    ).toEqual({
      titulo: "Maior % de diesel",
      detalhe: "ranking · municípios · sudeste",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=diesel-pct&uf=sp",
      ),
    ).toEqual({
      titulo: "Maior % de diesel",
      detalhe: "ranking · municípios · SP",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=diesel-pct",
      )?.titulo,
    ).toBe("Estados · % de diesel");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=diesel-pct&regiao=sul",
      ),
    ).toEqual({
      titulo: "Estados · % de diesel",
      detalhe: "ranking · estados · sul",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=flex-pct",
      )?.titulo,
    ).toBe("Maior % de flex");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=flex-pct&regiao=sudeste",
      ),
    ).toEqual({
      titulo: "Maior % de flex",
      detalhe: "ranking · municípios · sudeste",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=flex-pct&uf=sp",
      ),
    ).toEqual({
      titulo: "Maior % de flex",
      detalhe: "ranking · municípios · SP",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=flex-pct",
      )?.titulo,
    ).toBe("Estados · % de flex");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=flex-pct&regiao=sul",
      ),
    ).toEqual({
      titulo: "Estados · % de flex",
      detalhe: "ranking · estados · sul",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=gasolina-pct",
      )?.titulo,
    ).toBe("Maior % de gasolina");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=gasolina-pct&regiao=sudeste",
      ),
    ).toEqual({
      titulo: "Maior % de gasolina",
      detalhe: "ranking · municípios · sudeste",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=gasolina-pct&uf=sp",
      ),
    ).toEqual({
      titulo: "Maior % de gasolina",
      detalhe: "ranking · municípios · SP",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=gasolina-pct",
      )?.titulo,
    ).toBe("Estados · % de gasolina");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=gasolina-pct&regiao=sul",
      ),
    ).toEqual({
      titulo: "Estados · % de gasolina",
      detalhe: "ranking · estados · sul",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=eletricos",
      )?.titulo,
    ).toBe("Elétricos e híbridos");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=eletricos",
      )?.titulo,
    ).toBe("Estados · elétricos e híbridos");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=eletricos&uf=sp",
      ),
    ).toEqual({
      titulo: "Elétricos e híbridos",
      detalhe: "ranking · municípios · SP",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=eletricos&regiao=sudeste",
      ),
    ).toEqual({
      titulo: "Estados · elétricos e híbridos",
      detalhe: "ranking · estados · sudeste",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/municipios?indicador=eletricos&porte=acima-500k",
      ),
    ).toEqual({
      titulo: "Elétricos e híbridos",
      detalhe: "ranking · municípios · acima de 500 mil hab.",
    });
    expect(
      rotuloRankingIdadeMediaEstadosIntencao(
        "#/ranking/estados?indicador=idade-media",
        "estados com a frota mais nova",
      )?.titulo,
    ).toBe("Estados · frota mais nova");
    expect(
      rotuloRankingIdadeMediaEstadosIntencao(
        "#/ranking/estados?indicador=idade-media",
        "idade media da frota por estado",
      )?.titulo,
    ).toBe("Estados · idade média da frota");
    expect(
      rotuloRankingIdadeMediaEstadosIntencao(
        "#/ranking/estados?indicador=idade-media&ord=valor-desc",
      )?.titulo,
    ).toBe("Estados · frota mais antiga");
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=idade-media&regiao=sul",
        "estados do sul com a frota mais nova",
      ),
    ).toEqual({
      titulo: "Estados · frota mais nova",
      detalhe: "ranking · estados · sul",
    });
    expect(
      rotuloRankingTerritorialQueryIntencao(
        "#/ranking/estados?indicador=idade-media&regiao=sudeste&ord=valor-desc",
      ),
    ).toEqual({
      titulo: "Estados · frota mais antiga",
      detalhe: "ranking · estados · sudeste",
    });
    expect(
      rotuloEstadoIdadeMediaIntencao(
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
        "cidades de SP com frota mais nova",
        ctxNl,
      ),
    ).toEqual({
      titulo: "Cidades de São Paulo · frota mais nova",
      detalhe: "estado · SP",
    });
    expect(
      rotuloEstadoIdadeMediaIntencao(
        "#/estado/MG?indicador=idade-media",
        "municipios de MG com carros mais antigos",
        ctxNl,
      ),
    ).toEqual({
      titulo: "Cidades de Minas Gerais · frota mais antiga",
      detalhe: "estado · MG",
    });
    expect(
      rotuloEstadoIdadeMediaIntencao(
        "#/estado/SC?indicador=idade-media",
        "idade media da frota das cidades de SC",
        ctxNl,
      ),
    ).toEqual({
      titulo: "Cidades de Santa Catarina · idade média da frota",
      detalhe: "estado · SC",
    });
    expect(
      rotuloEstadoEletricosPctIntencao(
        "#/estado/SP?indicador=eletricos-pct",
        "cidades de SP com maior proporcao de eletricos",
        ctxNl,
      ),
    ).toEqual({
      titulo: "Cidades de São Paulo · % de elétricos e híbridos",
      detalhe: "estado · SP",
    });
    expect(
      rotuloEstadoEletricosPctIntencao(
        "#/estado/SC?indicador=eletricos-pct&ord=valor-asc",
        "cidades de SC com menor proporcao de eletricos",
        ctxNl,
      ),
    ).toEqual({
      titulo: "Cidades de Santa Catarina · menor proporção de elétricos",
      detalhe: "estado · SC",
    });
    expect(
      rotuloEstadoEletricosPctIntencao(
        "#/estado/MG?indicador=idade-media",
        "municipios de MG",
        ctxNl,
      ),
    ).toBeNull();
    // Não-regressão: padrão decrescente sem ord.
    expect(buscarGlobal("cidades com mais carros", ctxNl)[0]?.href).toBe(
      "#/ranking/municipios",
    );
    expect(buscarGlobal("estados com mais carros", ctxNl)[0]?.href).toBe(
      "#/ranking/estados",
    );
    // Estados: porte não entra na query.
    expect(
      buscarGlobal("estados do sul com mais carros por habitante", ctxNl)[0]
        ?.href,
    ).toBe("#/ranking/estados?indicador=automoveis-por-mil&regiao=sul");
    expect(
      buscarGlobal("Campina Grande", ctxNl).some((i) =>
        i.href.includes("porte="),
      ),
    ).toBe(false);
    expect(buscarGlobal("Campina Grande", ctxNl)[0]?.titulo).toMatch(
      /Campina Grande/i,
    );
    expect(
      buscarGlobal("Campo Grande", ctxNl).some((i) =>
        i.href.includes("porte="),
      ),
    ).toBe(false);
    expect(buscarGlobal("Campo Grande", ctxNl)[0]?.titulo).toMatch(
      /Campo Grande/i,
    );
    // Sem ranking: lugar / MM por UF intactos.
    expect(buscarGlobal("quantos carros em sp", ctxNl)[0]?.href).toBe(
      "#/estado/SP",
    );
    expect(buscarGlobal("quantas motos no nordeste", ctxNl)[0]?.href).toMatch(
      /^#\/(regiao\/nordeste|pesquisa)/,
    );
    expect(buscarGlobal("marcas mais registradas em sp", ctxNl)[0]?.href).toBe(
      "#/ranking/sp?tipo=marcas",
    );
    // Sem ranking: elétricos / crescimento seguem temáticos.
    expect(buscarGlobal("carros eletricos no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/combustivel",
    );
    expect(buscarGlobal("crescimento da frota no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/historico",
    );
    expect(buscarGlobal("ranking de marcas", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=marcas",
    );
    expect(buscarGlobal("marcas mais populares", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=marcas",
    );
    expect(
      buscarGlobal("marcas com mais carros no brasil", ctxNl)[0]?.href,
    ).toBe("#/ranking?tipo=marcas");
    expect(
      buscarGlobal("modelos mais populares no brasil", ctxNl)[0]?.href,
    ).toBe("#/ranking?tipo=modelos&com_modelo=1");
    expect(buscarGlobal("carros mais comuns no brasil", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=modelos&com_modelo=1",
    );
    expect(buscarGlobal("motos mais comuns no brasil", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1",
    );
    expect(buscarGlobal("marcas com mais motos", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=marcas&exclusivas=motos",
    );
    // Ranking MM de exclusivas: carros × motos estritos.
    expect(buscarGlobal("marcas de carros exclusivos", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=marcas&exclusivas=carros",
    );
    expect(buscarGlobal("marcas exclusivas de carros", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=marcas&exclusivas=carros",
    );
    expect(buscarGlobal("marcas de supercarros", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=marcas&exclusivas=carros",
    );
    expect(buscarGlobal("modelos de carros exclusivos", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=modelos&exclusivas=carros",
    );
    expect(buscarGlobal("carros mais exclusivos", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=modelos&exclusivas=carros",
    );
    expect(buscarGlobal("marcas de motos exclusivas", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=marcas&exclusivas=motos",
    );
    expect(buscarGlobal("modelos de motos exclusivas", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=modelos&exclusivas=motos",
    );
    expect(buscarGlobal("motos mais exclusivas", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=modelos&exclusivas=motos",
    );
    // Não-regressão: catálogo `#/exclusivos` sem marcas/modelos.
    expect(buscarGlobal("carros exclusivos", ctxNl)[0]?.href).toBe(
      "#/exclusivos",
    );
    expect(buscarGlobal("ranking de carros exclusivos", ctxNl)[0]?.href).toBe(
      "#/exclusivos",
    );
    expect(buscarGlobal("motos exclusivas", ctxNl)[0]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    // Ranking MM por UF (hashRankingMM); município temático preservado.
    expect(buscarGlobal("marcas mais comuns em sp", ctxNl)[0]?.href).toBe(
      "#/ranking/sp?tipo=marcas",
    );
    expect(buscarGlobal("marcas em campinas", ctxNl)[0]?.href).toBe(
      "#/municipio/3509502/marcas",
    );
  });

  it("comparar estados/regiões/cidades/marcas/modelos suprime ruído fuzzy dos pares", () => {
    const spRj = buscarGlobal("comparar sp e rj", ctxNl);
    expect(spRj[0]?.href).toBe("#/comparar/estados?itens=SP,RJ");
    expect(spRj.every((i) => i.categoria === "pagina")).toBe(true);
    expect(spRj.some((i) => i.href === "#/estado/SP")).toBe(false);

    const regioes = buscarGlobal("norte vs nordeste", ctxNl);
    expect(regioes[0]?.href).toBe("#/comparar/regioes?itens=norte,nordeste");
    expect(regioes.every((i) => i.categoria === "pagina")).toBe(true);

    const cidades = buscarGlobal("comparar campinas e curitiba", ctxNl);
    expect(cidades[0]?.href).toBe("#/comparar?cidades=3509502,4106902");
    expect(cidades.every((i) => i.categoria === "pagina")).toBe(true);
    expect(
      cidades.some(
        (i) => i.href.includes("3509502") && !i.href.includes("cidades="),
      ),
    ).toBe(false);

    const marcas = buscarGlobal("comparar ferrari e porsche", ctxNl);
    expect(marcas[0]?.href).toBe("#/comparar/marcas?itens=ferrari,porsche");
    expect(marcas.every((i) => i.categoria === "pagina")).toBe(true);
    expect(marcas.some((i) => i.href === "#/marca/ferrari")).toBe(false);

    const modelos = buscarGlobal("onix vs hb20", ctxNl);
    expect(modelos[0]?.href).toBe(
      "#/comparar/modelos?itens=chevrolet/onix,hyundai/hb20",
    );
    expect(modelos.every((i) => i.categoria === "pagina")).toBe(true);
    expect(modelos.some((i) => i.href.includes("sem-modelo"))).toBe(false);
  });

  it("dimensões temáticas nacionais (combustível / cores / ano / tipos / histórico)", () => {
    expect(buscarGlobal("carros eletricos no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/combustivel",
    );
    expect(
      buscarGlobal("carros eletricos no brasil", ctxNl)[0]?.titulo,
    ).toMatch(/combustível/i);
    expect(buscarGlobal("frota por combustivel", ctxNl)[0]?.href).toBe(
      "#/brasil/combustivel",
    );
    expect(buscarGlobal("carros hibridos no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/combustivel",
    );
    expect(buscarGlobal("cores de carros no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/cores",
    );
    expect(buscarGlobal("cor mais comum de carro", ctxNl)[0]?.href).toBe(
      "#/brasil/cores",
    );
    expect(buscarGlobal("idade da frota", ctxNl)[0]?.href).toBe(
      "#/brasil/ano-fabricacao",
    );
    expect(buscarGlobal("ano de fabricacao no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/ano-fabricacao",
    );
    expect(buscarGlobal("tipos de veiculos no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/tipos-de-veiculos",
    );
    expect(buscarGlobal("quantos caminhoes no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/tipos-de-veiculos",
    );
    expect(buscarGlobal("evolucao da frota no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/historico",
    );
    expect(
      buscarGlobal("evolucao da frota no brasil", ctxNl)[0]?.titulo,
    ).toMatch(/histórico/i);
    expect(buscarGlobal("historico de carros no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/historico",
    );
    expect(
      buscarGlobal("crescimento da frota brasileira", ctxNl)[0]?.href,
    ).toBe("#/brasil/historico");
    expect(buscarGlobal("evolucao de veiculos no brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/historico",
    );
    expect(buscarGlobal("historico da frota brasil", ctxNl)[0]?.href).toBe(
      "#/brasil/historico",
    );
    // Recorte específico + cidade → pesquisa no topo + sub-rota municipal.
    const brancosCwb = buscarGlobal("carros brancos em curitiba", ctxNl);
    expect(brancosCwb[0]?.categoria).toBe("consulta");
    expect(brancosCwb.some((i) => i.href === "#/municipio/4106902/cores")).toBe(
      true,
    );
    // Recorte específico + UF → pesquisa no topo + sub-rota temática.
    const eleSp = buscarGlobal("eletricos em sp", ctxNl);
    expect(eleSp[0]?.categoria).toBe("consulta");
    expect(eleSp.some((i) => i.href === "#/estado/SP/combustivel")).toBe(true);
  });

  it("dimensões temáticas por estado e região", () => {
    expect(buscarGlobal("combustivel em sp", ctxNl)[0]?.href).toBe(
      "#/estado/SP/combustivel",
    );
    expect(buscarGlobal("combustivel em sp", ctxNl)[0]?.titulo).toMatch(
      /combustível/i,
    );
    expect(
      buscarGlobal("carros eletricos em sao paulo", ctxNl).some(
        (i) => i.href === "#/estado/SP/combustivel",
      ),
    ).toBe(true);
    expect(buscarGlobal("cores no nordeste", ctxNl)[0]?.href).toBe(
      "#/regiao/nordeste/cores",
    );
    expect(buscarGlobal("cores no nordeste", ctxNl)[0]?.titulo).toMatch(
      /cores no nordeste/i,
    );
    expect(buscarGlobal("idade da frota no sul", ctxNl)[0]?.href).toBe(
      "#/regiao/sul/ano-fabricacao",
    );
    expect(buscarGlobal("evolucao da frota em sp", ctxNl)[0]?.href).toBe(
      "#/estado/SP/historico",
    );
    expect(buscarGlobal("evolucao da frota em sp", ctxNl)[0]?.titulo).toMatch(
      /histórico/i,
    );
    expect(
      buscarGlobal("historico de carros em minas gerais", ctxNl)[0]?.href,
    ).toBe("#/estado/MG/historico");
    expect(buscarGlobal("evolucao da frota no sudeste", ctxNl)[0]?.href).toBe(
      "#/regiao/sudeste/historico",
    );
    expect(buscarGlobal("historico de veiculos no sul", ctxNl)[0]?.href).toBe(
      "#/regiao/sul/historico",
    );
    expect(
      buscarGlobal("crescimento da frota no nordeste", ctxNl)[0]?.href,
    ).toBe("#/regiao/nordeste/historico");
    expect(buscarGlobal("ano de fabricacao em sc", ctxNl)[0]?.href).toBe(
      "#/estado/SC/ano-fabricacao",
    );
    expect(
      buscarGlobal("tipos de veiculos no rio de janeiro", ctxNl)[0]?.href,
    ).toBe("#/estado/RJ/tipos-de-veiculos");
    expect(
      buscarGlobal("tipos de veiculos no centro-oeste", ctxNl)[0]?.href,
    ).toBe("#/regiao/centro-oeste/tipos-de-veiculos");
    expect(buscarGlobal("marcas em sp", ctxNl)[0]?.href).toBe(
      "#/estado/SP/marcas",
    );
    expect(buscarGlobal("marcas no nordeste", ctxNl)[0]?.href).toBe(
      "#/regiao/nordeste/marcas",
    );
    expect(buscarGlobal("modelos em mg", ctxNl)[0]?.href).toBe(
      "#/estado/MG/modelos",
    );
    expect(buscarGlobal("modelos no sudeste", ctxNl)[0]?.href).toBe(
      "#/regiao/sudeste/modelos",
    );
    // Preposições pt-BR: SP → em, PR → no, BA → na.
    expect(buscarGlobal("cores em minas gerais", ctxNl)[0]?.titulo).toMatch(
      /em minas gerais/i,
    );
    expect(buscarGlobal("combustivel no parana", ctxNl)[0]?.titulo).toMatch(
      /no paran/i,
    );
  });

  it("dimensões temáticas por município", () => {
    expect(buscarGlobal("combustivel em porto alegre", ctxNl)[0]?.href).toBe(
      "#/municipio/4314902/combustivel",
    );
    expect(
      buscarGlobal("combustivel em porto alegre", ctxNl)[0]?.titulo,
    ).toMatch(/combustível em porto alegre/i);
    expect(buscarGlobal("marcas em campinas", ctxNl)[0]?.href).toBe(
      "#/municipio/3509502/marcas",
    );
    expect(
      buscarGlobal("modelos mais comuns em belo horizonte", ctxNl)[0]?.href,
    ).toBe("#/municipio/3106200/modelos");
    expect(buscarGlobal("cores de carros em recife", ctxNl)[0]?.href).toBe(
      "#/municipio/2611606/cores",
    );
    expect(buscarGlobal("ano de fabricacao em fortaleza", ctxNl)[0]?.href).toBe(
      "#/municipio/2304400/ano-fabricacao",
    );
    expect(
      buscarGlobal("idade da frota em florianopolis", ctxNl)[0]?.href,
    ).toBe("#/municipio/4205407/ano-fabricacao");
    expect(buscarGlobal("tipos de veiculos em goiania", ctxNl)[0]?.href).toBe(
      "#/municipio/5208707/tipos-de-veiculos",
    );
    expect(buscarGlobal("historico da frota em campinas", ctxNl)[0]?.href).toBe(
      "#/municipio/3509502/historico",
    );
    expect(buscarGlobal("evolucao da frota em curitiba", ctxNl)[0]?.href).toBe(
      "#/municipio/4106902/historico",
    );
    // Valor específico + cidade: pesquisa no topo + tema municipal.
    const eleCwb = buscarGlobal("carros eletricos em curitiba", ctxNl);
    expect(eleCwb[0]?.categoria).toBe("consulta");
    expect(
      eleCwb.some((i) => i.href === "#/municipio/4106902/combustivel"),
    ).toBe(true);
    // Homônimo cidade+UF continua no estado.
    expect(
      buscarGlobal("combustivel em sao paulo", ctxNl).some(
        (i) => i.href === "#/estado/SP/combustivel",
      ),
    ).toBe(true);
    // Precedência: marca/modelo + cidade e exclusivos intactos.
    expect(buscarGlobal("ferrari em sao paulo", ctxNl)[0]?.categoria).toBe(
      "consulta",
    );
    expect(buscarGlobal("corolla em curitiba", ctxNl)[0]?.categoria).toBe(
      "consulta",
    );
    expect(buscarGlobal("carros exclusivos em curitiba", ctxNl)[0]?.href).toBe(
      "#/exclusivos?cidade=4106902",
    );
    expect(buscarGlobal("motos exclusivas em curitiba", ctxNl)[0]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas&cidade=4106902",
    );
    expect(buscarGlobal("quantos carros em curitiba", ctxNl)[0]?.titulo).toBe(
      "Curitiba",
    );
  });

  it("ranking MM por UF (sigla e nome) — marcas/modelos × carros/motos", () => {
    expect(buscarGlobal("marcas mais registradas em SP", ctxNl)[0]?.href).toBe(
      "#/ranking/sp?tipo=marcas",
    );
    expect(
      buscarGlobal("ranking de marcas em Minas Gerais", ctxNl)[0]?.href,
    ).toBe("#/ranking/mg?tipo=marcas");
    expect(buscarGlobal("marcas mais comuns no PR", ctxNl)[0]?.href).toBe(
      "#/ranking/pr?tipo=marcas",
    );
    expect(buscarGlobal("modelos mais registrados no RJ", ctxNl)[0]?.href).toBe(
      "#/ranking/rj?tipo=modelos&com_modelo=1",
    );
    expect(
      buscarGlobal("carros mais populares em Santa Catarina", ctxNl)[0]?.href,
    ).toBe("#/ranking/sc?tipo=modelos&com_modelo=1");
    expect(buscarGlobal("modelos mais comuns em MG", ctxNl)[0]?.href).toBe(
      "#/ranking/mg?tipo=modelos&com_modelo=1",
    );
    expect(buscarGlobal("marcas de motos em SP", ctxNl)[0]?.href).toBe(
      "#/ranking/sp?tipo=marcas&exclusivas=motos",
    );
    expect(buscarGlobal("motos mais comuns em MG", ctxNl)[0]?.href).toBe(
      "#/ranking/mg?tipo=modelos&exclusivas=motos&com_modelo=1",
    );
    expect(buscarGlobal("modelos de motos na Bahia", ctxNl)[0]?.href).toBe(
      "#/ranking/ba?tipo=modelos&exclusivas=motos&com_modelo=1",
    );
    expect(
      buscarGlobal("ranking de marcas em São Paulo", ctxNl)[0]?.titulo,
    ).toMatch(/em são paulo/i);
    // Não-regressão: marca específica, temática e ranking nacional.
    expect(buscarGlobal("ferrari em SP", ctxNl)[0]?.href).toMatch(
      /marca=ferrari/,
    );
    expect(buscarGlobal("porsche no RJ", ctxNl)[0]?.href).toMatch(
      /marca=porsche/,
    );
    expect(buscarGlobal("combustivel em SP", ctxNl)[0]?.href).toBe(
      "#/estado/SP/combustivel",
    );
    expect(buscarGlobal("cores em MG", ctxNl)[0]?.href).toBe(
      "#/estado/MG/cores",
    );
    expect(buscarGlobal("ranking de marcas", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=marcas",
    );
    expect(buscarGlobal("modelos mais comuns", ctxNl)[0]?.href).toBe(
      "#/ranking?tipo=modelos&com_modelo=1",
    );
  });

  it("não regressa busca exata/prefixo (curitiba, SP, volkswagen)", () => {
    expect(buscarGlobal("curitiba", ctxNl)[0]?.titulo).toBe("Curitiba");
    expect(buscarGlobal("SP", ctxNl)[0]?.href).toBe("#/estado/SP");
    expect(
      buscarGlobal("volkswagen", ctxNl).some(
        (i) => i.href === "#/marca/volkswagen",
      ),
    ).toBe(true);
    expect(buscarGlobal("vermelha Curitiba", ctxNl)[0]?.categoria).toBe(
      "consulta",
    );
  });

  it("tema de frota: sem municípios/lugares de ruído por substring genérica", () => {
    const coresSp = buscarGlobal("cores de carros em sp", ctxNl);
    expect(coresSp[0]?.href).toBe("#/estado/SP/cores");
    expect(coresSp.some((i) => i.href === "#/estado/SP")).toBe(true);
    expect(
      coresSp.every(
        (i) =>
          i.categoria !== "municipio" &&
          i.href !== "#/estado/ES" &&
          !/aspasia|boa-esperanca|corumba|curitibanos/i.test(i.href),
      ),
    ).toBe(true);

    const eletricosBr = buscarGlobal("carros eletricos no brasil", ctxNl);
    expect(eletricosBr[0]?.href).toBe("#/brasil/combustivel");
    expect(eletricosBr.every((i) => i.categoria !== "municipio")).toBe(true);
    expect(
      eletricosBr.every(
        (i) => !/aspasia|boa-esperanca|corumba|curitibanos/i.test(i.href),
      ),
    ).toBe(true);

    const historicoBr = buscarGlobal("evolucao da frota no brasil", ctxNl);
    expect(historicoBr[0]?.href).toBe("#/brasil/historico");
    expect(historicoBr.every((i) => i.categoria !== "municipio")).toBe(true);
    expect(historicoBr.every((i) => i.categoria !== "marca")).toBe(true);
    expect(
      historicoBr.every(
        (i) => !/aspasia|boa-esperanca|corumba|curitibanos/i.test(i.href),
      ),
    ).toBe(true);

    const combustivelCwb = buscarGlobal("combustivel em curitiba", ctxNl);

    expect(combustivelCwb[0]?.href).toBe("#/municipio/4106902/combustivel");
    expect(
      combustivelCwb.some(
        (i) => i.href.includes("4106902") && !i.href.includes("/combustivel"),
      ),
    ).toBe(true);
    expect(combustivelCwb.every((i) => !i.href.includes("4204806"))).toBe(true);
    expect(combustivelCwb.every((i) => i.categoria !== "marca")).toBe(true);

    // Buscas normais continuam com fuzzy (prefixo / substring).
    const soCuritiba = buscarGlobal("curitiba", ctxNl);
    expect(soCuritiba[0]?.titulo).toBe("Curitiba");
    expect(soCuritiba.some((i) => i.href.includes("4204806"))).toBe(true);
    expect(buscarGlobal("SP", ctxNl)[0]?.href).toBe("#/estado/SP");
    expect(buscarGlobal("volkswagen", ctxNl)[0]?.href).toBe(
      "#/marca/volkswagen",
    );
    expect(buscarGlobal("exclusivos em sao paulo", ctxNl)[0]?.href).toBe(
      "#/estado/SP/exclusivos",
    );
    expect(
      buscarGlobal("exclusivos em sao paulo", ctxNl).every(
        (i) =>
          i.categoria !== "municipio" || normalizar(i.titulo) === "sao paulo",
      ),
    ).toBe(true);
    expect(buscarGlobal("evolucao da frota em sp", ctxNl)[0]?.href).toBe(
      "#/estado/SP/historico",
    );
    expect(
      buscarGlobal("evolucao da frota em sp", ctxNl).every(
        (i) =>
          i.categoria !== "municipio" &&
          i.href !== "#/estado/ES" &&
          !/aspasia|boa-esperanca|corumba|curitibanos/i.test(i.href),
      ),
    ).toBe(true);
  });
});
