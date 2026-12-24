import { describe, expect, it } from "vitest";
import {
  APELIDOS_CIDADE_BUSCA,
  buscar,
  CATEGORIAS_EXCLUSIVAS,
  criarIndice,
  criarIndiceExclusivos,
  criarIndiceLugares,
  criarIndiceVeiculos,
  limparConsultaBusca,
  limitarPorTipo,
  moverAtivo,
  normalizar,
  normalizarConsultaBusca,
  PAISES_EXCLUSIVOS,
} from "./busca";
import { CATALOGO_EXCLUSIVOS, slugPaisOrigem } from "./exclusivos";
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
    ],
  });
  const tudo = [...indice, ...veiculos];

  it("cria links e ignora sem informação", () => {
    expect(veiculos.map((v) => v.hash)).toEqual([
      "#/marca/chevrolet",
      "#/marca/volkswagen",
      "#/modelo/volkswagen/gol",
      "#/modelo/chevrolet/onix",
      "#/modelo/chevrolet/onix-plus",
    ]);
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
    expect(buscar(tudo, "exclusivos")[0]).toMatchObject({
      nome: "Marcas exclusivas",
      hash: HASH_EXCLUSIVOS,
    });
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
