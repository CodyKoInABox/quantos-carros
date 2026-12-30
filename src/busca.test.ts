import { describe, expect, it } from "vitest";
import {
  APELIDOS_CIDADE_BUSCA,
  baseExclusivosDaBusca,
  buscar,
  CATEGORIAS_EXCLUSIVAS,
  criarIndice,
  criarIndiceExclusivos,
  criarIndiceLugares,
  criarIndiceVeiculos,
  detectarExclusivosBusca,
  exclusivosComRecorteLocalBusca,
  hashExclusivosDaBusca,
  hashPesquisaMarcaLocalDaBusca,
  itemExclusivosDaBusca,
  itemMarcaLocalDaBusca,
  itemModeloSoDaBusca,
  limparConsultaBusca,
  limitarPorTipo,
  marcaOuModeloValidoParaBusca,
  moverAtivo,
  normalizar,
  normalizarConsultaBusca,
  PAISES_EXCLUSIVOS,
  singularizarTokenMarcaBusca,
} from "./busca";
import { CATALOGO_EXCLUSIVOS, slugPaisOrigem } from "./exclusivos";
import {
  catalogoPadraoParser,
  hrefExclusivosDoParser,
  parsearBuscaRapida,
} from "./pesquisa-parser";
import { HASH_EXCLUSIVOS } from "./rotas";

const indice = criarIndice({
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
  "4314902": { nome: "Porto Alegre", uf: "RS", populacao: 1 },
  "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 1 },
  "1100015": { nome: "Alta Floresta D'Oeste", uf: "RO", populacao: 1 },
  "3168705": { nome: "Timóteo", uf: "MG", populacao: 1 },
  "3557105": { nome: "Votuporanga", uf: "SP", populacao: 1 },
  "3500000": { nome: "Paulo Afonso", uf: "BA", populacao: 1 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 1 },
  "4205407": { nome: "Florianópolis", uf: "SC", populacao: 1 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 1 },
  "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 1 },
  "4202008": { nome: "Balneário Camboriú", uf: "SC", populacao: 1 },
});

describe("normalizar", () => {
  it("remove acentos e maiúsculas", () => {
    expect(normalizar("São Paulo")).toBe("sao paulo");
    expect(normalizar("TIMÓTEO")).toBe("timoteo");
  });

  it("trata apóstrofos, hífens e espaços", () => {
    expect(normalizar("  Alta   Floresta D'Oeste ")).toBe(
      "alta floresta d oeste",
    );
    expect(normalizar("Embu-Guaçu")).toBe("embu guacu");
  });
});

describe("limparConsultaBusca", () => {
  it("remove interrogação e normaliza acentos", () => {
    expect(normalizarConsultaBusca("Quantos carros em Curitiba??")).toBe(
      "quantos carros em curitiba",
    );
    expect(limparConsultaBusca("Quantos carros em Curitiba??")).toBe(
      "curitiba",
    );
  });

  it.each([
    ["quantos carros em curitiba", "curitiba"],
    ["quantos carros tem em florianopolis", "florianopolis"],
    ["Quantos carros tem em Florianópolis?", "florianopolis"],
    ["frota de campinas", "campinas"],
    ["quantos veiculos em bh", "bh"],
    ["quantos veículos em BH?", "bh"],
    ["existem carros em porto alegre", "porto alegre"],
    ["frota do rio de janeiro", "rio de janeiro"],
    ["total de veiculos na campinas", "campinas"],
  ])("limpa “%s” → “%s”", (entrada, saida) => {
    expect(limparConsultaBusca(entrada)).toBe(saida);
  });

  it("preserva busca normal sem ruído de pergunta", () => {
    expect(limparConsultaBusca("sao paulo")).toBe("sao paulo");
    expect(limparConsultaBusca("bh")).toBe("bh");
    expect(limparConsultaBusca("sp")).toBe("sp");
    expect(limparConsultaBusca("3550308")).toBe("3550308");
    expect(limparConsultaBusca("rio de janeiro")).toBe("rio de janeiro");
  });
});

describe("buscar", () => {
  it("acha sem acento", () => {
    expect(buscar(indice, "sao paulo").map((r) => r.codigo)).toEqual([
      "3550308",
    ]);
    expect(buscar(indice, "timoteo")[0]?.uf).toBe("MG");
  });

  it("põe primeiro o nome igual, depois prefixo, depois palavra", () => {
    const r = buscar(indice, "paulo").map((x) => x.nome);
    expect(r).toEqual(["Paulo Afonso", "São Paulo"]);
    expect(buscar(indice, "porto")[0]?.nome).toBe("Porto Alegre");
  });

  it("acha pelo apóstrofo escrito como espaço", () => {
    expect(buscar(indice, "d oeste")[0]?.nome).toBe("Alta Floresta D'Oeste");
  });

  it("consulta vazia ou sem resultado", () => {
    expect(buscar(indice, "   ")).toEqual([]);
    expect(buscar(indice, "xyz")).toEqual([]);
  });

  it("respeita o limite", () => {
    expect(buscar(indice, "a", 2)).toHaveLength(2);
  });

  it("acha por código IBGE, apelido e Cidade UF", () => {
    expect(buscar(indice, "3550308")[0]?.nome).toBe("São Paulo");
    expect(buscar(indice, "bh")[0]?.nome).toBe("Belo Horizonte");
    expect(buscar(indice, "poa")[0]?.nome).toBe("Porto Alegre");
    expect(buscar(indice, "bc")[0]?.nome).toBe("Balneário Camboriú");
    expect(buscar(indice, "floripa")[0]?.nome).toBe("Florianópolis");
    expect(buscar(indice, "curitiba pr")[0]?.nome).toBe("Curitiba");
    expect(APELIDOS_CIDADE_BUSCA.bh).toBe("belo horizonte");
  });

  it("entende perguntas naturais em pt-BR", () => {
    expect(buscar(indice, "quantos carros em curitiba")[0]?.nome).toBe(
      "Curitiba",
    );
    expect(buscar(indice, "quantos carros tem em florianopolis")[0]?.nome).toBe(
      "Florianópolis",
    );
    expect(
      buscar(indice, "Quantos carros tem em Florianópolis?")[0]?.nome,
    ).toBe("Florianópolis");
    expect(buscar(indice, "frota de campinas")[0]?.nome).toBe("Campinas");
    expect(buscar(indice, "quantos veiculos em bh")[0]?.nome).toBe(
      "Belo Horizonte",
    );
    expect(buscar(indice, "quantos veículos em BH?")[0]?.nome).toBe(
      "Belo Horizonte",
    );
    expect(buscar(indice, "frota do rio de janeiro")[0]?.nome).toBe(
      "Rio de Janeiro",
    );
  });

  it("rótulo de município deixa a UF explícita (município · UF)", () => {
    expect(buscar(indice, "sao paulo")[0]?.detalhe).toBe("município · SP");
    expect(buscar(indice, "rio de janeiro")[0]?.detalhe).toBe("município · RJ");
    expect(buscar(indice, "curitiba")[0]?.detalhe).toBe("município · PR");
  });
});

describe("homônimos estado vs município na Home", () => {
  const lugares = criarIndiceLugares({
    SP: "São Paulo",
    RJ: "Rio de Janeiro",
    PR: "Paraná",
  });
  const tudo = [...indice, ...lugares];

  it("diferencia São Paulo e Rio de Janeiro estado vs município", () => {
    for (const [q, codigo, uf, nome] of [
      ["sao paulo", "3550308", "SP", "São Paulo"],
      ["rio de janeiro", "3304557", "RJ", "Rio de Janeiro"],
    ] as const) {
      const r = buscar(tudo, q);
      const mun = r.find((i) => i.tipo === "cidade" && i.codigo === codigo);
      const est = r.find(
        (i) => i.tipo === "estado" && i.hash === `#/estado/${uf}`,
      );
      expect(mun?.nome, q).toBe(nome);
      expect(mun?.detalhe, q).toBe(`município · ${uf}`);
      expect(est?.nome, q).toBe(nome);
      expect(est?.detalhe, q).toBe(`estado · ${uf}`);
      expect(mun?.detalhe, q).not.toBe(est?.detalhe);
    }
  });
});

describe("moverAtivo", () => {
  it("navega de forma circular", () => {
    expect(moverAtivo(-1, 1, 3)).toBe(0);
    expect(moverAtivo(-1, -1, 3)).toBe(2);
    expect(moverAtivo(2, 1, 3)).toBe(0);
    expect(moverAtivo(0, -1, 3)).toBe(2);
    expect(moverAtivo(1, 1, 3)).toBe(2);
  });

  it("sem resultados fica -1", () => {
    expect(moverAtivo(-1, 1, 0)).toBe(-1);
  });
});

describe("marcas e modelos", () => {
  const veiculos = criarIndiceVeiculos({
    marcas: [
      {
        id: 0,
        nome: "Chevrolet",
        slug: "chevrolet",
        grupo: "veiculo",
        total: 100,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Volkswagen",
        slug: "volkswagen",
        grupo: "veiculo",
        total: 90,
        arquivo: -1,
      },
      {
        id: 2,
        nome: "Sem Informação",
        slug: "sem-informacao",
        grupo: "sem_informacao",
        total: 5,
        arquivo: -1,
      },
      {
        id: 3,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo",
        total: 200,
        arquivo: -1,
      },
    ],
    modelos: [
      {
        id: 0,
        marca: 1,
        nome: "Gol",
        slug: "gol",
        grupo: "veiculo",
        total: 50,
      },
      {
        id: 1,
        marca: 0,
        nome: "Onix",
        slug: "onix",
        grupo: "veiculo",
        total: 40,
      },
      {
        id: 2,
        marca: 0,
        nome: "Onix Plus",
        slug: "onix-plus",
        grupo: "veiculo",
        total: 10,
      },
      // Placeholder RENAVAM com grupo veiculo (como nos dados reais).
      {
        id: 3,
        marca: 3,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        grupo: "veiculo",
        total: 999_999,
      },
      {
        id: 4,
        marca: 1,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        grupo: "veiculo",
        total: 80_000,
      },
    ],
  });
  const tudo = [...indice, ...veiculos];

  it("cria links e ignora sem informação / Sem modelo informado", () => {
    expect(veiculos.map((v) => v.hash)).toEqual([
      "#/marca/chevrolet",
      "#/marca/volkswagen",
      "#/marca/ferrari",
      "#/modelo/volkswagen/gol",
      "#/modelo/chevrolet/onix",
      "#/modelo/chevrolet/onix-plus",
    ]);
    expect(
      veiculos.every(
        (v) =>
          !/sem modelo informado/i.test(v.nome) &&
          !v.hash.includes("sem-modelo-informado"),
      ),
    ).toBe(true);
  });

  it('nunca sugere "Sem modelo informado" na Home (mesmo contaminado)', () => {
    const contaminado = [
      ...tudo,
      {
        tipo: "modelo" as const,
        nome: "Sem modelo informado",
        detalhe: "modelo · Ferrari",
        hash: "#/modelo/ferrari/sem-modelo-informado",
        chave: "sem modelo informado",
        chave2: "ferrari sem modelo informado",
        peso: 9_999_999,
      },
    ];
    expect(
      marcaOuModeloValidoParaBusca(
        contaminado.find((m) => m.nome === "Sem modelo informado")!,
      ),
    ).toBe(false);
    for (const q of [
      "sem",
      "ferrari",
      "quantas ferraris em sao paulo",
      "gol",
    ]) {
      const r = buscar(contaminado, q);
      expect(
        r.every(
          (i) =>
            !/sem modelo informado/i.test(i.nome) &&
            !i.hash.includes("sem-modelo-informado"),
        ),
        q,
      ).toBe(true);
    }
  });

  it("acha modelo pelo nome ou por marca + nome, mais comum primeiro", () => {
    expect(buscar(tudo, "onix").map((r) => r.hash)).toEqual([
      "#/modelo/chevrolet/onix",
      "#/modelo/chevrolet/onix-plus",
    ]);
    expect(buscar(tudo, "chevrolet onix")[0]?.hash).toBe(
      "#/modelo/chevrolet/onix",
    );
    expect(buscar(tudo, "chev")[0]?.tipo).toBe("marca");
    expect(buscar(tudo, "let onix")).toEqual([]);
  });

  it("limita por tipo mantendo a ordem", () => {
    const r = limitarPorTipo(buscar(tudo, "o", 50), 1, 10);
    expect(r.map((x) => x.tipo)).toEqual(["modelo", "marca", "cidade"]);
  });
});

describe("marcas exclusivas na busca", () => {
  const exclusivos = criarIndiceExclusivos();
  const veiculos = criarIndiceVeiculos({
    marcas: [
      {
        id: 0,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo",
        total: 200,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Porsche",
        slug: "porsche",
        grupo: "veiculo",
        total: 500,
        arquivo: -1,
      },
      {
        id: 2,
        nome: "Chevrolet",
        slug: "chevrolet",
        grupo: "veiculo",
        total: 1000,
        arquivo: -1,
      },
    ],
    modelos: [],
  });
  const lugares = criarIndiceLugares({
    SP: "São Paulo",
    RJ: "Rio de Janeiro",
  });
  const tudo = [...indice, ...lugares, ...exclusivos, ...veiculos];

  it("cria a seção, as 5 categorias e os países com hashes canônicos", () => {
    expect(CATEGORIAS_EXCLUSIVAS).toHaveLength(5);
    expect(PAISES_EXCLUSIVOS).toHaveLength(11);
    expect(exclusivos).toHaveLength(1 + 5 + 11);
    expect(exclusivos[0]).toMatchObject({
      tipo: "exclusivos",
      nome: "Marcas exclusivas",
      detalhe: "seção · marcas exclusivas",
      hash: HASH_EXCLUSIVOS,
    });
    const cats = exclusivos.slice(1, 6);
    expect(cats.map((c) => c.hash)).toEqual(
      CATEGORIAS_EXCLUSIVAS.map((c) => `${HASH_EXCLUSIVOS}?cat=${c.id}`),
    );
    expect(cats.map((c) => c.nome)).toEqual([
      "Superesportivos",
      "Alto luxo",
      "Esportivos icônicos",
      "Elétricos exclusivos",
      "Motos exclusivas",
    ]);
    expect(cats.every((c) => c.detalhe === "categoria · exclusivos")).toBe(
      true,
    );
    const paises = exclusivos.slice(6);
    expect(paises.map((p) => p.hash)).toEqual(
      PAISES_EXCLUSIVOS.map((p) => `${HASH_EXCLUSIVOS}?pais=${p.slug}`),
    );
    expect(paises.map((p) => p.nome)).toEqual(
      PAISES_EXCLUSIVOS.map((p) => "Exclusivos · " + p.nome),
    );
    expect(paises.every((p) => p.detalhe === "marcas exclusivas · país")).toBe(
      true,
    );
  });

  it("slugs de PAISES_EXCLUSIVOS batem com o catálogo de exclusivos", () => {
    const doCatalogo = new Set<string>();
    for (const cat of CATALOGO_EXCLUSIVOS) {
      for (const e of cat.marcas) {
        const slug = slugPaisOrigem(e.origem);
        if (slug) doCatalogo.add(slug);
      }
    }
    expect([...doCatalogo].sort()).toEqual(
      [...PAISES_EXCLUSIVOS.map((p) => p.slug)].sort(),
    );
  });

  it("exclusivos, raridades e luxo levam a seção ao topo", () => {
    // Atalho NL da Home usa o rótulo “Carros exclusivos” (Ctrl+K / #/pesquisa).
    expect(buscar(tudo, "exclusivos")[0]).toMatchObject({
      tipo: "exclusivos",
      hash: HASH_EXCLUSIVOS,
    });
    expect(buscar(tudo, "exclusivos")[0]?.nome).toMatch(
      /carros exclusivos|marcas exclusivas/i,
    );
    expect(buscar(tudo, "raridades")[0]?.hash).toBe(HASH_EXCLUSIVOS);
    expect(buscar(tudo, "luxo")[0]?.hash).toBe(HASH_EXCLUSIVOS);
    expect(buscar(tudo, "marcas exclusivas")[0]?.hash).toBe(HASH_EXCLUSIVOS);
    expect(buscar(tudo, "carros de luxo")[0]?.hash).toBe(HASH_EXCLUSIVOS);
  });

  it("categorias sobem com busca explícita", () => {
    expect(buscar(tudo, "superesportivos")[0]).toMatchObject({
      nome: "Superesportivos",
      hash: "#/exclusivos?cat=superesportivos",
    });
    expect(buscar(tudo, "alto luxo")[0]).toMatchObject({
      nome: "Alto luxo",
      hash: "#/exclusivos?cat=alto-luxo",
    });
    expect(buscar(tudo, "esportivos iconicos")[0]?.hash).toBe(
      "#/exclusivos?cat=esportivos-iconicos",
    );
    expect(buscar(tudo, "eletricos exclusivos")[0]?.hash).toBe(
      "#/exclusivos?cat=eletricos-exclusivos",
    );
    expect(buscar(tudo, "motos exclusivas")[0]?.hash).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
  });

  it("países de origem levam a #/exclusivos?pais=", () => {
    expect(buscar(tudo, "italia")[0]?.hash).toBe("#/exclusivos?pais=italia");
    expect(buscar(tudo, "carros italianos")[0]?.hash).toBe(
      "#/exclusivos?pais=italia",
    );
    expect(buscar(tudo, "reino unido")[0]?.hash).toBe(
      "#/exclusivos?pais=reino-unido",
    );
    expect(buscar(tudo, "britanicos")[0]?.hash).toBe(
      "#/exclusivos?pais=reino-unido",
    );
    expect(buscar(tudo, "alemanha")[0]?.hash).toBe(
      "#/exclusivos?pais=alemanha",
    );
    expect(buscar(tudo, "eua")[0]?.hash).toBe("#/exclusivos?pais=eua");
    expect(buscar(tudo, "holanda")[0]?.hash).toBe(
      "#/exclusivos?pais=paises-baixos",
    );
    expect(buscar(tudo, "japoneses")[0]?.hash).toBe("#/exclusivos?pais=japao");
    expect(buscar(tudo, "coreanos")[0]?.hash).toBe(
      "#/exclusivos?pais=coreia-do-sul",
    );
    expect(buscar(tudo, "brasileiros")[0]?.hash).toBe(
      "#/exclusivos?pais=brasil",
    );
    expect(buscar(tudo, "nacionais")[0]?.hash).toBe("#/exclusivos?pais=brasil");
    expect(buscar(tudo, "fora de serie")[0]?.hash).toBe(
      "#/exclusivos?pais=brasil",
    );
  });

  it("não atrapalha município, marca, estado nem Brasil", () => {
    const saoPaulo = buscar(tudo, "sao paulo");
    expect(saoPaulo[0]?.tipo).not.toBe("exclusivos");
    expect(
      saoPaulo.some((r) => r.tipo === "cidade" && r.codigo === "3550308"),
    ).toBe(true);
    expect(
      saoPaulo.some((r) => r.tipo === "estado" && r.hash === "#/estado/SP"),
    ).toBe(true);

    expect(buscar(tudo, "ferrari")[0]).toMatchObject({
      tipo: "marca",
      hash: "#/marca/ferrari",
    });
    expect(buscar(tudo, "porsche")[0]).toMatchObject({
      tipo: "marca",
      hash: "#/marca/porsche",
    });
    expect(buscar(tudo, "brasil")[0]).toMatchObject({
      tipo: "brasil",
      hash: "#/brasil",
    });
    expect(buscar(tudo, "sp")[0]).toMatchObject({
      tipo: "estado",
      hash: "#/estado/SP",
    });
    expect(buscar(tudo, "ferrari").every((r) => r.tipo !== "exclusivos")).toBe(
      true,
    );
  });
});

describe("perguntas naturais — exclusivos na busca da Home", () => {
  const exclusivos = criarIndiceExclusivos();
  const lugares = criarIndiceLugares({
    SP: "São Paulo",
    PR: "Paraná",
    SC: "Santa Catarina",
    RS: "Rio Grande do Sul",
    RJ: "Rio de Janeiro",
  });
  const veiculos = criarIndiceVeiculos({
    marcas: [
      {
        id: 0,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo",
        total: 200,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Chevrolet",
        slug: "chevrolet",
        grupo: "veiculo",
        total: 1000,
        arquivo: -1,
      },
    ],
    modelos: [],
  });
  const tudo = [...indice, ...lugares, ...exclusivos, ...veiculos];

  const catParser = (() => {
    const base = catalogoPadraoParser();
    const municipios = new Map(base.municipios);
    for (const it of indice) {
      if (it.tipo !== "cidade" || !it.codigo) continue;
      const sins = [it.chave, ...(it.chave2 ? [it.chave2] : [])];
      municipios.set(it.codigo, sins);
    }
    return { ...base, municipios };
  })();

  it("detectarExclusivosBusca separa carros ≠ motos", () => {
    expect(detectarExclusivosBusca(["carros", "exclusivos"])).toBe("carros");
    expect(detectarExclusivosBusca(["motos", "exclusivas"])).toBe("motos");
    expect(detectarExclusivosBusca(["exclusivos"])).toBe("carros");
    expect(detectarExclusivosBusca(["raridades"])).toBe("carros");
    expect(detectarExclusivosBusca(["carros", "curitiba"])).toBeNull();
  });

  it("hashExclusivosDaBusca alinha a hrefExclusivosDoParser", () => {
    expect(hashExclusivosDaBusca("carros")).toBe(HASH_EXCLUSIVOS);
    expect(hashExclusivosDaBusca("motos")).toBe(
      HASH_EXCLUSIVOS + "?cat=motos-exclusivas",
    );
    expect(
      hashExclusivosDaBusca("carros", {
        tipo: "municipio",
        valor: "4106902",
        rotulo: "Curitiba (PR)",
      }),
    ).toBe("#/exclusivos?cidade=4106902");
    expect(
      hashExclusivosDaBusca("motos", {
        tipo: "uf",
        valor: "sp",
        rotulo: "SP",
      }),
    ).toBe("#/exclusivos?cat=motos-exclusivas&uf=sp");
    expect(
      hashExclusivosDaBusca("carros", {
        tipo: "regiao",
        valor: "sul",
        rotulo: "Sul",
      }),
    ).toBe("#/exclusivos?regiao=sul");
    expect(exclusivosComRecorteLocalBusca("#/exclusivos?cidade=4106902")).toBe(
      true,
    );
    expect(baseExclusivosDaBusca("#/exclusivos?cidade=4106902")).toBe(
      HASH_EXCLUSIVOS,
    );
    expect(
      baseExclusivosDaBusca("#/exclusivos?cat=motos-exclusivas&uf=sp"),
    ).toBe(HASH_EXCLUSIVOS + "?cat=motos-exclusivas");
  });

  it.each([
    ["carros exclusivos em curitiba", "#/exclusivos?cidade=4106902"],
    ["carros exclusivos em cúritiba", "#/exclusivos?cidade=4106902"],
    ["exclusivos em curitiba", "#/exclusivos?cidade=4106902"],
    [
      "motos exclusivas em curitiba",
      "#/exclusivos?cat=motos-exclusivas&cidade=4106902",
    ],
    ["motos exclusivas em sp", "#/exclusivos?cat=motos-exclusivas&uf=sp"],
    ["carros exclusivos em sp", "#/exclusivos?uf=sp"],
    ["carros exclusivos no sul", "#/exclusivos?regiao=sul"],
    ["carros exclusivos na região sul", "#/exclusivos?regiao=sul"],
    ["motos exclusivas no sul", "#/exclusivos?cat=motos-exclusivas&regiao=sul"],
    ["carros exclusivos no brasil", "#/exclusivos"],
    ["motos exclusivas no brasil", "#/exclusivos?cat=motos-exclusivas"],
    ["carros exclusivos no país", "#/exclusivos"],
    ["ranking de carros exclusivos", "#/exclusivos"],
    ["ranking de motos exclusivas", "#/exclusivos?cat=motos-exclusivas"],
  ])("1º resultado: “%s” → %s", (q, href) => {
    const r = buscar(tudo, q);
    expect(r[0]?.tipo).toBe("exclusivos");
    expect(r[0]?.hash).toBe(href);
    // Mesmo contrato do parser de `#/pesquisa`.
    expect(hrefExclusivosDoParser(parsearBuscaRapida(q, catParser))).toBe(href);
  });

  it("rótulos claros em pt-BR (cidade / UF / região / Brasil)", () => {
    const curitiba = itemExclusivosDaBusca(
      "carros exclusivos em curitiba",
      tudo,
    );
    expect(curitiba).toMatchObject({
      tipo: "exclusivos",
      hash: "#/exclusivos?cidade=4106902",
      nome: "Carros exclusivos em Curitiba (PR)",
    });
    expect(curitiba?.detalhe).toMatch(/cidade/i);

    const motosSp = itemExclusivosDaBusca("motos exclusivas em sp", tudo);
    expect(motosSp).toMatchObject({
      hash: "#/exclusivos?cat=motos-exclusivas&uf=sp",
      nome: expect.stringMatching(/motos exclusivas em/i),
    });
    expect(motosSp?.nome).toMatch(/SP|São Paulo/i);
    expect(motosSp?.detalhe).toMatch(/estado/i);

    const sul = itemExclusivosDaBusca("carros exclusivos no sul", tudo);
    expect(sul).toMatchObject({
      hash: "#/exclusivos?regiao=sul",
      nome: "Carros exclusivos no Sul",
    });
    expect(sul?.detalhe).toMatch(/região/i);

    const br = itemExclusivosDaBusca("carros exclusivos no brasil", tudo);
    expect(br).toMatchObject({
      hash: HASH_EXCLUSIVOS,
      nome: "Carros exclusivos",
    });
    expect(br?.detalhe).toMatch(/brasil/i);

    const motosBr = itemExclusivosDaBusca("motos exclusivas no brasil", tudo);
    expect(motosBr).toMatchObject({
      hash: HASH_EXCLUSIVOS + "?cat=motos-exclusivas",
      nome: "Motos exclusivas",
    });
    expect(motosBr?.detalhe).toMatch(/motos exclusivas/i);
    expect(motosBr?.detalhe).not.toMatch(/carros/);
  });

  it("omite a página nacional genérica quando há recorte local", () => {
    const curitiba = buscar(tudo, "carros exclusivos em curitiba");
    expect(curitiba[0]?.hash).toBe("#/exclusivos?cidade=4106902");
    expect(curitiba.some((r) => r.hash === HASH_EXCLUSIVOS)).toBe(false);
    expect(curitiba.some((r) => r.hash.includes("cat=motos-exclusivas"))).toBe(
      false,
    );

    const motosSp = buscar(tudo, "motos exclusivas em sp");
    expect(motosSp[0]?.hash).toBe("#/exclusivos?cat=motos-exclusivas&uf=sp");
    expect(
      motosSp.some((r) => r.hash === HASH_EXCLUSIVOS + "?cat=motos-exclusivas"),
    ).toBe(false);
    expect(motosSp.some((r) => r.hash === HASH_EXCLUSIVOS)).toBe(false);
  });

  it("nunca mistura hrefs de carros e motos exclusivos", () => {
    const pares: [string, string][] = [
      ["carros exclusivos em curitiba", "motos exclusivas em curitiba"],
      ["carros exclusivos em sp", "motos exclusivas em sp"],
      ["carros exclusivos no sul", "motos exclusivas no sul"],
      ["carros exclusivos no brasil", "motos exclusivas no brasil"],
      ["ranking de carros exclusivos", "ranking de motos exclusivas"],
    ];
    for (const [qCarros, qMotos] of pares) {
      const c = buscar(tudo, qCarros)[0]!;
      const m = buscar(tudo, qMotos)[0]!;
      expect(c.hash).not.toBe(m.hash);
      expect(c.hash).not.toContain("motos-exclusivas");
      expect(m.hash).toContain("motos-exclusivas");
    }
  });

  it("preserva buscas existentes (cidade, frota, marca, estado, Brasil)", () => {
    expect(buscar(tudo, "quantos carros em curitiba")[0]?.nome).toBe(
      "Curitiba",
    );
    expect(buscar(tudo, "quantos carros em curitiba")[0]?.tipo).toBe("cidade");
    expect(buscar(tudo, "frota de campinas")[0]?.nome).toBe("Campinas");
    expect(buscar(tudo, "curitiba")[0]?.codigo).toBe("4106902");
    expect(buscar(tudo, "bh")[0]?.nome).toBe("Belo Horizonte");
    expect(buscar(tudo, "ferrari")[0]).toMatchObject({
      tipo: "marca",
      hash: "#/marca/ferrari",
    });
    expect(buscar(tudo, "sp")[0]).toMatchObject({
      tipo: "estado",
      hash: "#/estado/SP",
    });
    expect(buscar(tudo, "brasil")[0]).toMatchObject({
      tipo: "brasil",
      hash: "#/brasil",
    });
    expect(buscar(tudo, "sao paulo")[0]?.tipo).not.toBe("exclusivos");
  });

  it("limparConsultaBusca deixa o local residual com exclusivos", () => {
    expect(limparConsultaBusca("carros exclusivos em curitiba")).toBe(
      "curitiba",
    );
    expect(limparConsultaBusca("motos exclusivas em sp")).toBe("sp");
    expect(limparConsultaBusca("carros exclusivos no sul")).toBe("sul");
    // Sem local, preserva a consulta (categoria / seção).
    expect(limparConsultaBusca("motos exclusivas")).toBe("motos exclusivas");
    expect(limparConsultaBusca("carros de luxo")).toBe("carros de luxo");
  });

  it("UF homônima (são paulo) segue o parser → ?uf=sp", () => {
    expect(buscar(tudo, "exclusivos em sao paulo")[0]?.hash).toBe(
      "#/exclusivos?uf=sp",
    );
    expect(
      hrefExclusivosDoParser(
        parsearBuscaRapida("exclusivos em sao paulo", catParser),
      ),
    ).toBe("#/exclusivos?uf=sp");
  });

  it("rio grande do sul é UF, não região sul", () => {
    expect(
      buscar(tudo, "carros exclusivos no rio grande do sul")[0]?.hash,
    ).toBe("#/exclusivos?uf=rs");
    expect(
      buscar(tudo, "carros exclusivos no rio grande do sul")[0]?.hash,
    ).not.toContain("regiao=sul");
  });
});

describe("perguntas naturais — marca + local na busca da Home", () => {
  const exclusivos = criarIndiceExclusivos();
  const lugares = criarIndiceLugares({
    SP: "São Paulo",
    PR: "Paraná",
    SC: "Santa Catarina",
    RS: "Rio Grande do Sul",
    RJ: "Rio de Janeiro",
  });
  const veiculos = criarIndiceVeiculos({
    marcas: [
      {
        id: 0,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo",
        total: 200,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Porsche",
        slug: "porsche",
        grupo: "veiculo",
        total: 300,
        arquivo: -1,
      },
      {
        id: 2,
        nome: "Honda",
        slug: "honda",
        grupo: "veiculo",
        total: 400,
        arquivo: -1,
      },
      {
        id: 3,
        nome: "Fiat",
        slug: "fiat",
        grupo: "veiculo",
        total: 500,
        arquivo: -1,
      },
    ],
    modelos: [
      {
        id: 0,
        marca: 1,
        nome: "911",
        slug: "911",
        grupo: "veiculo",
        total: 120,
      },
      {
        id: 1,
        marca: 0,
        nome: "488 GTB",
        slug: "488-gtb",
        grupo: "veiculo",
        total: 40,
      },
      {
        id: 2,
        marca: 2,
        nome: "Civic",
        slug: "civic",
        grupo: "veiculo",
        total: 800,
      },
      {
        id: 3,
        marca: 3,
        nome: "Strada",
        slug: "strada",
        grupo: "veiculo",
        total: 900,
      },
      {
        id: 4,
        marca: 0,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        grupo: "veiculo",
        total: 999_999,
      },
    ],
  });
  const tudo = [...indice, ...lugares, ...exclusivos, ...veiculos];

  it("singularizarTokenMarcaBusca cobre plurais comuns", () => {
    expect(singularizarTokenMarcaBusca("ferraris")).toBe("ferrari");
    expect(singularizarTokenMarcaBusca("porsches")).toBe("porsche");
    expect(singularizarTokenMarcaBusca("bmws")).toBe("bmw");
    expect(singularizarTokenMarcaBusca("ferrari")).toBe("ferrari");
  });

  it.each([
    [
      "quantas ferraris em sao paulo",
      "#/pesquisa?local=uf%3Asp&marca=ferrari&q=quantas%20ferraris%20em%20sao%20paulo",
    ],
    [
      "quantos porsches em curitiba",
      "#/pesquisa?local=municipio%3A4106902&marca=porsche&q=quantos%20porsches%20em%20curitiba",
    ],
    [
      "ferrari em sp",
      "#/pesquisa?local=uf%3Asp&marca=ferrari&q=ferrari%20em%20sp",
    ],
    [
      "porsche no sul",
      "#/pesquisa?local=regiao%3Asul&marca=porsche&q=porsche%20no%20sul",
    ],
  ])("1º resultado composto: “%s”", (q, href) => {
    const r = buscar(tudo, q);
    expect(r[0]?.tipo).toBe("pesquisa");
    expect(r[0]?.hash).toBe(href);
    expect(r[0]?.nome.toLowerCase()).toMatch(/ferrari|porsche/);
    expect(r[0]?.detalhe).toMatch(/pesquisa/i);
    expect(r[0]?.hash).not.toContain("modelo=");
    expect(
      r.every((i) => !/sem modelo informado/i.test(i.nome)),
      q,
    ).toBe(true);
  });

  it("rótulos claros: Ferrari em São Paulo / Porsche em Curitiba", () => {
    const sp = itemMarcaLocalDaBusca("quantas ferraris em sao paulo", tudo);
    expect(sp).toMatchObject({
      tipo: "pesquisa",
      nome: expect.stringMatching(/ferrari em/i),
    });
    expect(sp?.nome).toMatch(/SP|São Paulo/i);

    const cwb = itemMarcaLocalDaBusca("quantos porsches em curitiba", tudo);
    expect(cwb?.nome).toMatch(/porsche em curitiba/i);
    expect(cwb?.hash).toContain("municipio%3A4106902");
  });

  it("ferrari sozinha → #/marca/ferrari em 1º (sem composto)", () => {
    expect(itemMarcaLocalDaBusca("ferrari", tudo)).toBeNull();
    expect(itemModeloSoDaBusca("ferrari", tudo)).toBeNull();
    expect(buscar(tudo, "ferrari")[0]).toMatchObject({
      tipo: "marca",
      hash: "#/marca/ferrari",
    });
  });

  it("carros exclusivos em curitiba continua exclusivos em 1º", () => {
    expect(buscar(tudo, "carros exclusivos em curitiba")[0]).toMatchObject({
      tipo: "exclusivos",
      hash: "#/exclusivos?cidade=4106902",
    });
    expect(
      itemMarcaLocalDaBusca("carros exclusivos em curitiba", tudo),
    ).toBeNull();
  });

  it("cidade / UF simples não viram pesquisa composta", () => {
    expect(itemMarcaLocalDaBusca("sao paulo", tudo)).toBeNull();
    expect(itemMarcaLocalDaBusca("sp", tudo)).toBeNull();
    expect(itemMarcaLocalDaBusca("curitiba", tudo)).toBeNull();
    expect(buscar(tudo, "sao paulo")[0]?.tipo).not.toBe("pesquisa");
    expect(buscar(tudo, "sp")[0]).toMatchObject({
      tipo: "estado",
      hash: "#/estado/SP",
    });
  });

  it("hashPesquisaMarcaLocalDaBusca alinha marca + local (+ modelo)", () => {
    expect(
      hashPesquisaMarcaLocalDaBusca(
        "ferrari",
        { tipo: "uf", valor: "sp", rotulo: "SP" },
        "ferrari em sp",
      ),
    ).toBe("#/pesquisa?local=uf%3Asp&marca=ferrari&q=ferrari%20em%20sp");
    expect(
      hashPesquisaMarcaLocalDaBusca("porsche", {
        tipo: "municipio",
        valor: "4106902",
        rotulo: "Curitiba (PR)",
      }),
    ).toBe("#/pesquisa?local=municipio%3A4106902&marca=porsche");
    expect(
      hashPesquisaMarcaLocalDaBusca(
        "porsche",
        { tipo: "uf", valor: "sp", rotulo: "SP" },
        "porsche 911 em sp",
        "911",
      ),
    ).toBe(
      "#/pesquisa?local=uf%3Asp&marca=porsche&modelo=911&q=porsche%20911%20em%20sp",
    );
  });
});

describe("perguntas naturais — modelo + local na busca da Home", () => {
  const exclusivos = criarIndiceExclusivos();
  const lugares = criarIndiceLugares({
    SP: "São Paulo",
    PR: "Paraná",
    SC: "Santa Catarina",
    RS: "Rio Grande do Sul",
    RJ: "Rio de Janeiro",
  });
  const veiculos = criarIndiceVeiculos({
    marcas: [
      {
        id: 0,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo",
        total: 200,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Porsche",
        slug: "porsche",
        grupo: "veiculo",
        total: 300,
        arquivo: -1,
      },
      {
        id: 2,
        nome: "Honda",
        slug: "honda",
        grupo: "veiculo",
        total: 400,
        arquivo: -1,
      },
      {
        id: 3,
        nome: "Fiat",
        slug: "fiat",
        grupo: "veiculo",
        total: 500,
        arquivo: -1,
      },
    ],
    modelos: [
      {
        id: 0,
        marca: 1,
        nome: "911",
        slug: "911",
        grupo: "veiculo",
        total: 120,
      },
      {
        id: 1,
        marca: 0,
        nome: "488 GTB",
        slug: "488-gtb",
        grupo: "veiculo",
        total: 40,
      },
      {
        id: 2,
        marca: 2,
        nome: "Civic",
        slug: "civic",
        grupo: "veiculo",
        total: 800,
      },
      {
        id: 3,
        marca: 3,
        nome: "Strada",
        slug: "strada",
        grupo: "veiculo",
        total: 900,
      },
      {
        id: 4,
        marca: 0,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        grupo: "veiculo",
        total: 999_999,
      },
    ],
  });
  const tudo = [...indice, ...lugares, ...exclusivos, ...veiculos];

  it.each([
    [
      "quantos porsche 911 em sp",
      "marca=porsche",
      "modelo=911",
      /local=uf%3Asp/,
    ],
    [
      "quantos porsche 911 em sao paulo",
      "marca=porsche",
      "modelo=911",
      /local=uf%3Asp/,
    ],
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
  ])("1º modelo+local: “%s”", (q, marca, modelo, local) => {
    const r = buscar(tudo, q);
    expect(r[0]?.tipo, q).toBe("pesquisa");
    expect(r[0]?.hash, q).toContain("#/pesquisa?");
    expect(r[0]?.hash, q).toContain(marca);
    expect(r[0]?.hash, q).toContain(modelo);
    expect(r[0]?.hash, q).toMatch(local);
    expect(
      r.every((i) => !/sem modelo informado/i.test(i.nome)),
      q,
    ).toBe(true);
  });

  it("modelo + Brasil / só modelo → #/modelo/<marca>/<modelo> em 1º", () => {
    const brasil = buscar(tudo, "quantas ferrari 488 no brasil");
    expect(brasil[0]?.hash).toBe("#/modelo/ferrari/488-gtb");
    expect(brasil[0]?.tipo).toBe("modelo");
    expect(brasil.every((i) => !/sem modelo informado/i.test(i.nome))).toBe(
      true,
    );

    const soModelo = buscar(tudo, "porsche 911");
    expect(soModelo[0]?.hash).toBe("#/modelo/porsche/911");

    const civic = buscar(tudo, "civic");
    expect(civic[0]?.hash).toBe("#/modelo/honda/civic");
  });

  it("marca + local sem modelo não inventa modelo=", () => {
    const r = buscar(tudo, "quantas ferraris em sao paulo");
    expect(r[0]?.hash).toContain("marca=ferrari");
    expect(r[0]?.hash).not.toContain("modelo=");
    expect(r.every((i) => !/sem modelo informado/i.test(i.nome))).toBe(true);
  });

  it("motos exclusivas ≠ carros exclusivos", () => {
    expect(buscar(tudo, "motos exclusivas em sp")[0]?.hash).toContain(
      "cat=motos-exclusivas",
    );
    expect(buscar(tudo, "carros exclusivos em sp")[0]?.hash).not.toContain(
      "motos",
    );
  });
});
