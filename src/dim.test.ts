import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import {
  COLUNAS_CSV_PERFIL_FROTA,
  csvPerfilFrota,
  decodificarDimensoes,
  idadeMediaAnos,
  lerDensa,
  lerSequencias,
  linhasPerfilFrotaCsv,
  nomeArquivoCsvPerfilFrota,
  participacao,
  razaoParticipacao,
  resumirAnosDim,
  soma,
  textoRazao,
} from "./dim";
import type { DimensoesMunicipio, MetaDim, NacionalDim, UfDim } from "./dim";

const ler = <T>(p: string) =>
  JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8")) as T;

describe("lerSequencias", () => {
  it("expande sequências de anos consecutivos", () => {
    const m = lerSequencias([0, 1, 5, 1990, 3, 1, 2, 3, 2000, 1, 7]);
    expect([...m]).toEqual([
      [0, 5],
      [1990, 1],
      [1991, 2],
      [1992, 3],
      [2000, 7],
    ]);
  });

  it("aceita lista vazia", () => {
    expect(lerSequencias([]).size).toBe(0);
  });

  it("rejeita sequência truncada", () => {
    expect(() => lerSequencias([1990, 3, 1])).toThrow();
    expect(() => lerSequencias([1990])).toThrow();
    expect(() => lerSequencias([1990, 0])).toThrow();
  });
});

describe("lerDensa", () => {
  const cats = [
    { slug: "a", rotulo: "A" },
    { slug: "b", rotulo: "B" },
  ];
  it("associa cada valor ao slug na mesma ordem", () => {
    expect([...lerDensa([3, 4], cats)]).toEqual([
      ["a", 3],
      ["b", 4],
    ]);
  });
  it("rejeita tamanho diferente", () => {
    expect(() => lerDensa([1], cats)).toThrow();
  });
});

describe("arquivos reais de dim/uf", () => {
  const meta = ler<MetaDim>("../public/data/dim/meta.json");

  it("decodifica São Paulo com totais iguais entre as dimensões", () => {
    const sp = ler<UfDim>("../public/data/dim/uf/SP.json");
    const d = decodificarDimensoes(meta, sp.municipios["3550308"]);
    expect(d).not.toBeNull();
    const total = soma(d!.categorias.cor!.values());
    expect(total).toBeGreaterThan(10_000_000);
    for (const dim of ["combustivel", "potencia", "especie", "eixos"])
      expect(soma(d!.categorias[dim]!.values())).toBe(total);
    expect(soma(d!.anos.ano_fabricacao!.values())).toBe(total);
    expect(soma(d!.anos.ano_modelo!.values())).toBe(total);
    expect(d!.categorias.cor!.size).toBe(
      meta.dimensoes.cor!.categorias!.length,
    );
  });

  it("decodifica todos os municípios do DF", () => {
    const df = ler<UfDim>("../public/data/dim/uf/DF.json");
    for (const bruto of Object.values(df.municipios)) {
      const d = decodificarDimensoes(meta, bruto)!;
      expect(soma(d.anos.ano_fabricacao!.values())).toBe(
        soma(d.categorias.combustivel!.values()),
      );
    }
  });

  it("devolve null para município ausente", () => {
    expect(decodificarDimensoes(meta, undefined)).toBeNull();
  });
});

describe("participação e comparação", () => {
  it("calcula participação", () => {
    expect(participacao(1, 4)).toBe(0.25);
    expect(participacao(1, 0)).toBeNull();
  });

  it("calcula a razão entre participações", () => {
    expect(razaoParticipacao(20, 100, 10, 100)).toBe(2);
    expect(razaoParticipacao(5, 100, 10, 100)).toBe(0.5);
    expect(razaoParticipacao(5, 100, 0, 100)).toBeNull();
    expect(razaoParticipacao(5, 0, 1, 100)).toBeNull();
  });

  it("descreve a razão em português", () => {
    expect(textoRazao(null)).toBe("–");
    expect(textoRazao(1)).toBe("parecido");
    expect(textoRazao(2)).toBe("2,0× mais comum");
    expect(textoRazao(0.5)).toBe("2,0× menos comum");
    expect(textoRazao(0)).toBe("nenhum aqui");
  });

  it("soma valores", () => {
    expect(soma([1, 2, 3])).toBe(6);
  });
});

describe("resumirAnosDim", () => {
  it("acha ano mais comum, mediana e sem ano", () => {
    const r = resumirAnosDim(
      new Map([
        [0, 4],
        [2000, 1],
        [2010, 5],
        [2020, 2],
      ]),
    );
    expect(r).toEqual({
      total: 8,
      semAno: 4,
      anoMaisComum: 2010,
      mediana: 2010,
    });
  });

  it("lida com mapa vazio", () => {
    expect(resumirAnosDim(undefined)).toEqual({
      total: 0,
      semAno: 0,
      anoMaisComum: null,
      mediana: null,
    });
  });
});

describe("idadeMediaAnos", () => {
  it("calcula idade média ignorando ano 0", () => {
    expect(
      idadeMediaAnos(
        new Map([
          [0, 10],
          [2010, 2],
          [2020, 2],
        ]),
        2026,
      ),
    ).toBe(11);
  });

  it("devolve null sem anos informados", () => {
    expect(idadeMediaAnos(new Map([[0, 5]]), 2026)).toBeNull();
    expect(idadeMediaAnos(undefined, 2026)).toBeNull();
  });
});

describe("CSV do perfil da frota", () => {
  const metaMini: MetaDim = {
    mes: "2026-10",
    fonte: "teste",
    fontes: {},
    dimensoes: {
      combustivel: {
        nome: "Combustível",
        fonte: "t",
        codificacao: "densa",
        categorias: [
          { slug: "alcool-gasolina", rotulo: "Álcool/Gasolina" },
          { slug: "gasolina", rotulo: "Gasolina" },
          { slug: "diesel", rotulo: "Diesel" },
          { slug: "eletrico", rotulo: "Elétrico" },
        ],
      },
      cor: {
        nome: "Cor",
        fonte: "t",
        codificacao: "densa",
        categorias: [
          { slug: "branca", rotulo: "Branca" },
          { slug: "preta", rotulo: "Preta" },
          { slug: "prata", rotulo: "Prata" },
          { slug: "vermelha", rotulo: "Vermelha" },
          { slug: "cinza", rotulo: "Cinza" },
          { slug: "azul", rotulo: "Azul" },
          { slug: "verde", rotulo: "Verde" },
          { slug: "sem-informacao", rotulo: "Sem informação" },
          { slug: "nao-identificado", rotulo: "Não identificado" },
        ],
      },
    },
    regioes: [],
    mapa: [],
    notas: {},
  };

  const dimsCompleto: DimensoesMunicipio = {
    categorias: {
      combustivel: new Map([
        ["alcool-gasolina", 50],
        ["gasolina", 30],
        ["diesel", 15],
        ["eletrico", 5],
      ]),
      cor: new Map([
        ["branca", 40],
        ["preta", 25],
        ["prata", 15],
        ["vermelha", 8],
        ["cinza", 5],
        ["azul", 4],
        ["verde", 2],
        ["sem-informacao", 1],
        ["nao-identificado", 0],
      ]),
    },
    anos: {
      ano_fabricacao: new Map([
        [0, 2],
        [2000, 10],
        [2018, 20],
        [2022, 30],
        [2024, 40],
      ]),
    },
  };

  const linhasCsv = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

  it("gera BOM UTF-8, cabeçalho e dimensões combustível/cor/idade", () => {
    const linhas = linhasPerfilFrotaCsv(metaMini, dimsCompleto);
    const csv = csvPerfilFrota(linhas);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const l = linhasCsv(csv);
    expect(l[0]).toBe(COLUNAS_CSV_PERFIL_FROTA.join(";"));
    expect(l).toContain("Combustível;Flex (álcool/gasolina);50;50,0");
    expect(l).toContain("Combustível;Gasolina;30;30,0");
    expect(l).toContain("Combustível;Diesel;15;15,0");
    expect(l).toContain("Combustível;Elétrico / híbrido;5;5,0");
    expect(l).toContain("Combustível;Álcool;0;0,0");
    expect(l.some((x) => x.startsWith("Cor;Branca;40;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Cor;Verde;2;"))).toBe(true);
    expect(l.some((x) => x.includes("Sem informação"))).toBe(false);
    expect(l.some((x) => x.includes("Não identificado"))).toBe(false);
    // Todas as cores com veículos (não só top truncado da UI).
    expect(l.filter((x) => x.startsWith("Cor;")).length).toBe(7);
    expect(l.some((x) => x.startsWith("Idade;Idade média (anos);"))).toBe(true);
    expect(l).toContain("Idade;Ano mediano de fabricação;2022;");
    expect(l.some((x) => x.startsWith("Idade;Com até 5 anos;"))).toBe(true);
    expect(l.some((x) => x.startsWith("Idade;Com mais de 20 anos;"))).toBe(
      true,
    );
  });

  it("percentuais e idade média com vírgula decimal", () => {
    const linhas = linhasPerfilFrotaCsv(metaMini, dimsCompleto);
    const flex = linhas.find(
      (x) =>
        x.dimensao === "Combustível" &&
        x.categoria === "Flex (álcool/gasolina)",
    );
    expect(flex?.pct).toBe(50);
    const idade = linhas.find(
      (x) => x.dimensao === "Idade" && x.categoria === "Idade média (anos)",
    );
    expect(idade?.veiculos).not.toBeNull();
    expect(idade?.casasVeiculos).toBe(1);
    const csv = csvPerfilFrota(linhas);
    const linhaIdade = linhasCsv(csv).find((x) =>
      x.startsWith("Idade;Idade média (anos);"),
    );
    expect(linhaIdade).toMatch(/^Idade;Idade média \(anos\);\d+,\d;$/);
  });

  it("nomes de arquivo por escopo territorial", () => {
    expect(nomeArquivoCsvPerfilFrota({ tipo: "brasil" })).toBe(
      "perfil-frota-brasil.csv",
    );
    expect(nomeArquivoCsvPerfilFrota({ tipo: "estado", uf: "SP" })).toBe(
      "perfil-frota-sp.csv",
    );
    expect(nomeArquivoCsvPerfilFrota({ tipo: "estado", uf: "sp" })).toBe(
      "perfil-frota-sp.csv",
    );
    expect(nomeArquivoCsvPerfilFrota({ tipo: "regiao", slug: "sudeste" })).toBe(
      "perfil-frota-sudeste.csv",
    );
    expect(
      nomeArquivoCsvPerfilFrota({
        tipo: "municipio",
        slug: "sao-paulo",
        uf: "SP",
      }),
    ).toBe("perfil-frota-sao-paulo-sp.csv");
  });

  it("caso vazio: sem dimensões devolve só o cabeçalho", () => {
    const csv = csvPerfilFrota(linhasPerfilFrotaCsv(metaMini, null));
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(linhasCsv(csv)).toEqual([COLUNAS_CSV_PERFIL_FROTA.join(";")]);
  });

  it("caso parcial: só combustível, sem cor nem anos", () => {
    const parcial: DimensoesMunicipio = {
      categorias: {
        combustivel: new Map([
          ["alcool-gasolina", 10],
          ["gasolina", 0],
          ["diesel", 0],
          ["eletrico", 0],
        ]),
      },
      anos: {},
    };
    const linhas = linhasPerfilFrotaCsv(metaMini, parcial);
    expect(linhas.every((l) => l.dimensao === "Combustível")).toBe(true);
    expect(linhas.some((l) => l.dimensao === "Cor")).toBe(false);
    expect(linhas.some((l) => l.dimensao === "Idade")).toBe(false);
    const csv = csvPerfilFrota(linhas);
    expect(linhasCsv(csv)[0]).toBe(COLUNAS_CSV_PERFIL_FROTA.join(";"));
    expect(linhasCsv(csv)).toContain(
      "Combustível;Flex (álcool/gasolina);10;100,0",
    );
  });

  it("escapa células com aspas e ponto e vírgula", () => {
    const csv = csvPerfilFrota([
      {
        dimensao: 'Cor; "rara"',
        categoria: 'Verde; "limão"',
        veiculos: 3,
        pct: 1.5,
      },
    ]);
    expect(linhasCsv(csv)[1]).toBe('"Cor; ""rara""";"Verde; ""limão""";3;1,5');
  });

  it("perfil real de São Paulo (UF) a partir de dim/nacional", () => {
    const meta = ler<MetaDim>("../public/data/dim/meta.json");
    const nac = ler<NacionalDim>("../public/data/dim/nacional.json");
    const dims = decodificarDimensoes(meta, nac.ufs.SP);
    expect(dims).not.toBeNull();
    const linhas = linhasPerfilFrotaCsv(meta, dims);
    expect(linhas.some((l) => l.dimensao === "Combustível")).toBe(true);
    expect(linhas.some((l) => l.dimensao === "Cor")).toBe(true);
    expect(linhas.some((l) => l.dimensao === "Idade")).toBe(true);
    const cores = linhas.filter((l) => l.dimensao === "Cor");
    expect(cores.length).toBeGreaterThan(6);
    const csv = csvPerfilFrota(linhas);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(nomeArquivoCsvPerfilFrota({ tipo: "estado", uf: "SP" })).toBe(
      "perfil-frota-sp.csv",
    );
  });
});
