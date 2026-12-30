import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import {
  ORDEM_MM_MUN_PADRAO,
  PARAM_ORD_MARCAS,
  PARAM_ORD_MODELOS,
  TOP_MARCAS_MUN,
  TOP_MODELOS_MUN,
  csvMmMun,
  direcaoPadraoColunaMmMun,
  ehColunaOrdemMmMun,
  ehRotaMunicipioMm,
  filtrarMmMun,
  formatarOrdMmMun,
  hashMmMun,
  htmlNotaMmMunRecolhida,
  lerBuscasMmMun,
  lerOrdensMmMun,
  linhasMarcas,
  linhasMmMun,
  linhasModelos,
  nomeArquivoCsvMmMun,
  notaVeiculosSemAnoIdade,
  ordenarMmMun,
  pct,
  proximaOrdemMmMun,
  secaoMarcasModelosPlaceholder,
  sincronizarUrlMmMun,
  slugBuscaMmMun,
  textoContagemMmMun,
  topsMmMunicipio,
} from "./municipio-mm";
import type { EstadoOrdemMmMun, LinhaMmMun } from "./municipio-mm";
import type { FrotaLugarMM, IndiceMM, Marca, Modelo } from "./mm";
import { hashMunicipio, lerRota } from "./rotas";

const marca = (id: number, slug: string, total = 1000): Marca =>
  ({
    id,
    nome: slug,
    slug,
    grupo: "veiculo",
    total,
    arquivo: -1,
  }) as Marca;

const modelo = (
  id: number,
  marcaId: number,
  slug: string,
  total = 100,
  nome = slug,
): Modelo =>
  ({
    id,
    marca: marcaId,
    nome,
    slug,
    grupo: "veiculo",
    total,
  }) as Modelo;

const indice: IndiceMM = {
  mes: "2026-01",
  marcas: [
    marca(0, "volkswagen", 5_000_000),
    marca(1, "ferrari", 800),
    marca(2, "porsche", 12_000),
    marca(3, "fiat", 4_000_000),
  ],
  modelos: [
    modelo(0, 0, "gol", 2_000_000),
    modelo(1, 1, "488", 50),
    modelo(2, 2, "911", 3000),
    modelo(3, 3, "uno", 500_000),
    modelo(4, 1, "roma", 20),
  ],
  anos: null,
  semAno: 0,
  pedacos: {},
  idadeMinima: 10,
  fonte: {
    fonte: "test",
    pagina: "",
    arquivo: "",
    url: "",
    modificado_utc: null,
    total_arquivo: 10_000_000,
    sem_municipio: 0,
    total_municipios: 10_000_000,
    total_por_tipo: 10_000_000,
    diferenca_por_tipo: 0,
    marca_modelo_sem_informacao: 0,
  },
};

const cidade: FrotaLugarMM = {
  modelos: [
    { modelo: 0, qtd: 500, idade: 12 },
    { modelo: 1, qtd: 2, idade: null },
    { modelo: 2, qtd: 5, idade: 8 },
    { modelo: 3, qtd: 300, idade: 15 },
    { modelo: 4, qtd: 1, idade: null },
  ],
  anos: null,
  semAno: 0,
};

function linhasCsv(csv: string): string[] {
  return csv
    .replace(/^\uFEFF/, "")
    .trimEnd()
    .split("\r\n");
}

describe("linhasMarcas", () => {
  it("marca exclusivas com destaque/grupo e comuns sem (sem misturar carros e motos)", () => {
    const porMarca = new Map([
      [0, 500],
      [1, 3],
      [2, 5],
      [3, 300],
    ]);
    const linhas = linhasMarcas(indice, 808, porMarca);
    const porNome = Object.fromEntries(
      linhas.map((l) => [
        l.ordem.nome,
        { destaque: l.destaque, grupo: l.grupo },
      ]),
    );
    expect(porNome).toEqual({
      volkswagen: { destaque: false, grupo: undefined },
      ferrari: { destaque: true, grupo: "Carros exclusivos" },
      porsche: { destaque: true, grupo: "Carros exclusivos" },
      fiat: { destaque: false, grupo: undefined },
    });
  });
});

describe("linhasModelos", () => {
  it("marca modelos de marcas exclusivas com destaque/grupo", () => {
    const linhas = linhasModelos(indice, cidade, 808);
    const porNome = Object.fromEntries(
      linhas.map((l) => [
        l.ordem.nome,
        { destaque: l.destaque, grupo: l.grupo },
      ]),
    );
    expect(porNome).toEqual({
      "volkswagen gol": { destaque: false, grupo: undefined },
      "ferrari 488": { destaque: true, grupo: "Carros exclusivos" },
      "porsche 911": { destaque: true, grupo: "Carros exclusivos" },
      "fiat uno": { destaque: false, grupo: undefined },
      "ferrari roma": { destaque: true, grupo: "Carros exclusivos" },
    });
  });
});

describe("ordenarMmMun / proximaOrdemMmMun", () => {
  const linhas: LinhaMmMun[] = [
    {
      id: 2,
      nome: "Volkswagen",
      qtd: 100,
      pct: 50,
      porMil: 20,
      idade: 10,
      vsUf: 1.2,
      vsBr: 1.2,
    },
    {
      id: 1,
      nome: "Fiat",
      qtd: 80,
      pct: 40,
      porMil: 16,
      idade: 12,
      vsUf: 0.8,
      vsBr: 0.8,
    },
    {
      id: 0,
      nome: "Chevrolet",
      qtd: 100,
      pct: 50,
      porMil: 20,
      idade: 8,
      vsUf: 1.2,
      vsBr: 1.2,
    },
    {
      id: 3,
      nome: "Sem pct",
      qtd: 10,
      pct: null,
      porMil: null,
      idade: null,
      vsUf: null,
      vsBr: null,
    },
  ];
  const ids = (ordem: Parameters<typeof ordenarMmMun>[1]) =>
    ordenarMmMun(linhas, ordem).map((l) => l.id);

  it("reconhece colunas e direção padrão", () => {
    expect(ehColunaOrdemMmMun("qtd")).toBe(true);
    expect(ehColunaOrdemMmMun("pct")).toBe(true);
    expect(ehColunaOrdemMmMun("porMil")).toBe(true);
    expect(ehColunaOrdemMmMun("idade")).toBe(true);
    expect(ehColunaOrdemMmMun("vsUf")).toBe(true);
    expect(ehColunaOrdemMmMun("vsBr")).toBe(true);
    expect(ehColunaOrdemMmMun("nome")).toBe(true);
    expect(ehColunaOrdemMmMun("total")).toBe(false);
    expect(direcaoPadraoColunaMmMun("nome")).toBe("asc");
    expect(direcaoPadraoColunaMmMun("qtd")).toBe("desc");
    expect(direcaoPadraoColunaMmMun("pct")).toBe("desc");
    expect(direcaoPadraoColunaMmMun("porMil")).toBe("desc");
    expect(direcaoPadraoColunaMmMun("idade")).toBe("desc");
    expect(direcaoPadraoColunaMmMun("vsUf")).toBe("desc");
    expect(direcaoPadraoColunaMmMun("vsBr")).toBe("desc");
    expect(ORDEM_MM_MUN_PADRAO).toEqual({ coluna: "qtd", direcao: "desc" });
  });

  it("primeiro clique usa padrão; segundo inverte; trocar coluna reinicia", () => {
    const a = proximaOrdemMmMun(ORDEM_MM_MUN_PADRAO, "pct");
    expect(a).toEqual({ coluna: "pct", direcao: "desc" });
    expect(proximaOrdemMmMun(a, "pct")).toEqual({
      coluna: "pct",
      direcao: "asc",
    });
    expect(proximaOrdemMmMun(a, "nome")).toEqual({
      coluna: "nome",
      direcao: "asc",
    });
    const n = proximaOrdemMmMun(ORDEM_MM_MUN_PADRAO, "nome");
    expect(n).toEqual({ coluna: "nome", direcao: "asc" });
    expect(proximaOrdemMmMun(n, "nome")).toEqual({
      coluna: "nome",
      direcao: "desc",
    });
    const v = proximaOrdemMmMun(ORDEM_MM_MUN_PADRAO, "vsBr");
    expect(v).toEqual({ coluna: "vsBr", direcao: "desc" });
    expect(proximaOrdemMmMun(v, "vsBr")).toEqual({
      coluna: "vsBr",
      direcao: "asc",
    });
    const i = proximaOrdemMmMun(ORDEM_MM_MUN_PADRAO, "idade");
    expect(i).toEqual({ coluna: "idade", direcao: "desc" });
    expect(proximaOrdemMmMun(i, "idade")).toEqual({
      coluna: "idade",
      direcao: "asc",
    });
    const p = proximaOrdemMmMun(ORDEM_MM_MUN_PADRAO, "porMil");
    expect(p).toEqual({ coluna: "porMil", direcao: "desc" });
    expect(proximaOrdemMmMun(p, "vsUf")).toEqual({
      coluna: "vsUf",
      direcao: "desc",
    });
  });

  it("qtd desc/asc com desempate por id", () => {
    expect(ids({ coluna: "qtd", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "qtd", direcao: "asc" })).toEqual([3, 1, 0, 2]);
  });

  it("pct desc/asc; nulls no fim", () => {
    expect(ids({ coluna: "pct", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "pct", direcao: "asc" })).toEqual([1, 0, 2, 3]);
  });

  it("porMil, idade, vsUf e vsBr desc/asc; nulls no fim", () => {
    expect(ids({ coluna: "porMil", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "porMil", direcao: "asc" })).toEqual([1, 0, 2, 3]);
    expect(ids({ coluna: "idade", direcao: "desc" })).toEqual([1, 2, 0, 3]);
    expect(ids({ coluna: "idade", direcao: "asc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "vsUf", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "vsUf", direcao: "asc" })).toEqual([1, 0, 2, 3]);
    expect(ids({ coluna: "vsBr", direcao: "desc" })).toEqual([0, 2, 1, 3]);
    expect(ids({ coluna: "vsBr", direcao: "asc" })).toEqual([1, 0, 2, 3]);
  });

  it("nome A–Z / Z–A; empate por qtd desc e id", () => {
    expect(ids({ coluna: "nome", direcao: "asc" })).toEqual([0, 1, 3, 2]);
    expect(ids({ coluna: "nome", direcao: "desc" })).toEqual([2, 3, 1, 0]);
    const empate: LinhaMmMun[] = [
      {
        id: 2,
        nome: "X",
        qtd: 1,
        pct: 0,
        porMil: 0,
        idade: 0,
        vsUf: 0,
        vsBr: 0,
      },
      {
        id: 1,
        nome: "X",
        qtd: 9,
        pct: 0,
        porMil: 0,
        idade: 0,
        vsUf: 0,
        vsBr: 0,
      },
    ];
    expect(
      ordenarMmMun(empate, { coluna: "nome", direcao: "asc" }).map((l) => l.id),
    ).toEqual([1, 2]);
  });

  it("não muta a lista original", () => {
    const orig = linhas.map((l) => l.id);
    ordenarMmMun(linhas, { coluna: "nome", direcao: "asc" });
    expect(linhas.map((l) => l.id)).toEqual(orig);
  });
});

describe("csvMmMun / nomeArquivoCsvMmMun / topsMmMunicipio", () => {
  it("CSV de marcas e modelos; nomes de arquivo com slug, UF e com-modelo", () => {
    const csvM = csvMmMun("marca", [
      {
        id: 0,
        nome: "Fiat",
        qtd: 80,
        pct: 40,
        porMil: 12.5,
        idade: null,
        vsUf: 1.1,
        vsBr: 1.25,
      },
    ]);
    expect(csvM.startsWith(BOM_UTF8)).toBe(true);
    expect(linhasCsv(csvM)[0]).toBe(
      "Marca;Quantidade;% da frota;Por 1.000 hab.;vs. estado;vs. Brasil",
    );
    expect(linhasCsv(csvM)[1]).toBe("Fiat;80;40,0;12,5;1,10;1,25");
    const csvMo = csvMmMun("modelo", [
      {
        id: 0,
        nome: "Fiat Uno",
        qtd: 8,
        pct: 61.5,
        porMil: 2.5,
        idade: 11.5,
        vsUf: 1.5,
        vsBr: 2,
      },
    ]);
    expect(linhasCsv(csvMo)[0]).toBe(
      "Modelo;Quantidade;% da frota;Por 1.000 hab.;Idade média;vs. estado;vs. Brasil",
    );
    expect(linhasCsv(csvMo)[1]).toBe("Fiat Uno;8;61,5;2,5;11,5;1,50;2,00");
    expect(nomeArquivoCsvMmMun("sao-paulo", "SP", "marca")).toBe(
      "quantos-carros-sao-paulo-sp-marcas.csv",
    );
    expect(
      nomeArquivoCsvMmMun("sao-paulo", "SP", "modelo", { comModelo: true }),
    ).toBe("quantos-carros-sao-paulo-sp-modelos-com-modelo.csv");
  });

  it("inclui slug da busca ?q_marcas=/?q_modelos= e combina com com_modelo", () => {
    expect(nomeArquivoCsvMmMun("sao-paulo", "SP", "marca", { busca: "" })).toBe(
      "quantos-carros-sao-paulo-sp-marcas.csv",
    );
    expect(
      nomeArquivoCsvMmMun("sao-paulo", "SP", "marca", { busca: "   " }),
    ).toBe("quantos-carros-sao-paulo-sp-marcas.csv");
    expect(
      nomeArquivoCsvMmMun("sao-paulo", "SP", "marca", {
        busca: "  São José  ",
      }),
    ).toBe("quantos-carros-sao-paulo-sp-marcas-sao-jose.csv");
    expect(
      nomeArquivoCsvMmMun("sao-paulo", "SP", "marca", {
        busca: "Fiat!",
      }),
    ).toBe("quantos-carros-sao-paulo-sp-marcas-fiat.csv");
    expect(
      nomeArquivoCsvMmMun("sao-paulo", "SP", "modelo", {
        comModelo: true,
        busca: "Uno",
      }),
    ).toBe("quantos-carros-sao-paulo-sp-modelos-com-modelo-uno.csv");
    expect(
      nomeArquivoCsvMmMun("curitiba", "PR", "modelo", {
        busca: "  Honda CG  ",
      }),
    ).toBe("quantos-carros-curitiba-pr-modelos-honda-cg.csv");
  });

  it("marcas e modelos: CSV acompanha a ordem ativa (nome A–Z)", () => {
    const linhas: LinhaMmMun[] = [
      {
        id: 2,
        nome: "Volkswagen",
        qtd: 100,
        pct: 50,
        porMil: 10,
        idade: null,
        vsUf: 1,
        vsBr: 1,
      },
      {
        id: 1,
        nome: "Fiat",
        qtd: 80,
        pct: 40,
        porMil: 8,
        idade: null,
        vsUf: 0.8,
        vsBr: 0.8,
      },
      {
        id: 0,
        nome: "Chevrolet",
        qtd: 20,
        pct: 10,
        porMil: 2,
        idade: null,
        vsUf: 0.5,
        vsBr: 0.5,
      },
    ];
    const ordenadas = ordenarMmMun(linhas, {
      coluna: "nome",
      direcao: "asc",
    });
    const l = linhasCsv(csvMmMun("marca", ordenadas));
    expect(l[1]).toBe("Chevrolet;20;10,0;2,0;0,50;0,50");
    expect(l[2]).toBe("Fiat;80;40,0;8,0;0,80;0,80");
    expect(l[3]).toBe("Volkswagen;100;50,0;10,0;1,00;1,00");
  });

  it("topsMmMunicipio + comModelo: CSV na ordem ativa sem Sem modelo informado", () => {
    const ind = {
      marcas: [
        {
          id: 0,
          nome: "Fiat",
          slug: "fiat",
          grupo: "veiculo" as const,
          total: 20,
          arquivo: -1,
        },
      ],
      modelos: [
        {
          id: 0,
          marca: 0,
          nome: "Uno",
          slug: "uno",
          grupo: "veiculo" as const,
          total: 8,
        },
        {
          id: 1,
          marca: 0,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          grupo: "veiculo" as const,
          total: 100,
        },
        {
          id: 2,
          marca: 0,
          nome: "Palio",
          slug: "palio",
          grupo: "veiculo" as const,
          total: 5,
        },
      ],
    };
    const somados = [
      { modelo: 0, qtd: 8, idade: 10 },
      { modelo: 1, qtd: 100, idade: null },
      { modelo: 2, qtd: 5, idade: 8 },
    ];
    const semFiltro = topsMmMunicipio(ind, somados);
    expect(semFiltro.modelos.map((m) => m.id)).toEqual([1, 0, 2]);
    expect(semFiltro.totalModelos).toBe(113);
    expect(semFiltro.marcas.map((m) => m.id)).toEqual([0]);
    expect(semFiltro.totalMarcas).toBe(113);

    const comModelo = topsMmMunicipio(ind, somados, { comModelo: true });
    expect(comModelo.modelos.map((m) => m.id)).toEqual([0, 2]);
    expect(comModelo.totalModelos).toBe(13);
    expect(comModelo.marcas.map((m) => m.id)).toEqual([0]);
    expect(comModelo.totalMarcas).toBe(113);

    const totalBr = 1000;
    const base = linhasMmMun(
      ind,
      "modelo",
      comModelo.modelos,
      comModelo.totalModelos,
      totalBr,
      1000,
      new Map([
        [0, 80],
        [2, 50],
      ]),
      200,
    );
    const ordenadas = ordenarMmMun(base, {
      coluna: "nome",
      direcao: "asc",
    });
    expect(ordenadas.map((l) => l.nome)).toEqual(["Fiat Palio", "Fiat Uno"]);
    const l = linhasCsv(csvMmMun("modelo", ordenadas));
    expect(l[1]).toBe("Fiat Palio;5;38,5;5,0;8,0;1,54;76,92");
    expect(l[2]).toBe("Fiat Uno;8;61,5;8,0;10,0;1,54;76,92");
  });

  it("rota do município aceita ?com_modelo=1", () => {
    expect(lerRota("#/municipio/3550308-sao-paulo?com_modelo=1")).toEqual({
      pagina: "municipio",
      codigo: "3550308",
    });
  });

  it("topsMmMunicipio expõe listas completas além do top N", () => {
    const tops = topsMmMunicipio(indice, cidade.modelos);
    expect(tops.marcas.length).toBeLessThanOrEqual(TOP_MARCAS_MUN);
    expect(tops.modelos.length).toBeLessThanOrEqual(TOP_MODELOS_MUN);
    expect(tops.todasMarcas.length).toBe(tops.nMarcas);
    expect(tops.todosModelos.length).toBe(tops.nModelos);
    expect(tops.todasMarcas.slice(0, tops.marcas.length)).toEqual(tops.marcas);
    expect(tops.todosModelos.slice(0, tops.modelos.length)).toEqual(
      tops.modelos,
    );
  });
});

describe("filtrarMmMun / textoContagemMmMun", () => {
  const base: LinhaMmMun[] = [
    {
      id: 0,
      nome: "Toyota Corolla",
      qtd: 500,
      pct: 25,
      porMil: 10,
      idade: 8,
      vsUf: 1.1,
      vsBr: 1.2,
    },
    {
      id: 1,
      nome: "Toyota Hilux",
      qtd: 400,
      pct: 20,
      porMil: 8,
      idade: 6,
      vsUf: 1,
      vsBr: 1,
    },
    {
      id: 2,
      nome: "Honda CG 160",
      qtd: 300,
      pct: 15,
      porMil: 6,
      idade: 5,
      vsUf: 0.9,
      vsBr: 0.9,
    },
    {
      id: 3,
      nome: "Honda Civic",
      qtd: 200,
      pct: 10,
      porMil: 4,
      idade: 7,
      vsUf: 0.8,
      vsBr: 0.8,
    },
    {
      id: 4,
      nome: "Fiat Strada",
      qtd: 150,
      pct: 7.5,
      porMil: 3,
      idade: 4,
      vsUf: 1.3,
      vsBr: 1.4,
    },
    {
      id: 5,
      nome: "Citroën C3",
      qtd: 100,
      pct: 5,
      porMil: 2,
      idade: 9,
      vsUf: 0.7,
      vsBr: 0.7,
    },
  ];

  it("busca sem acento nem caixa", () => {
    expect(filtrarMmMun(base, "citroen").map((l) => l.id)).toEqual([5]);
    expect(filtrarMmMun(base, "CITROËN").map((l) => l.id)).toEqual([5]);
    expect(filtrarMmMun(base, "Citroën").map((l) => l.id)).toEqual([5]);
  });

  it("aceita múltiplos termos (toyota / honda cg / fiat strada)", () => {
    expect(filtrarMmMun(base, "toyota").map((l) => l.id)).toEqual([0, 1]);
    expect(filtrarMmMun(base, "honda cg").map((l) => l.id)).toEqual([2]);
    expect(filtrarMmMun(base, "fiat strada").map((l) => l.id)).toEqual([4]);
    expect(filtrarMmMun(base, "toyota hatch")).toEqual([]);
  });

  it("consulta vazia devolve cópia; sem match devolve lista vazia", () => {
    const todas = filtrarMmMun(base, "  ");
    expect(todas).toEqual(base);
    expect(todas).not.toBe(base);
    expect(filtrarMmMun(base, "xyzzy-modelo")).toEqual([]);
  });

  it("slugBuscaMmMun: seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaMmMun("")).toBe("");
    expect(slugBuscaMmMun("   ")).toBe("");
    expect(slugBuscaMmMun("fiat")).toBe("fiat");
    expect(slugBuscaMmMun("São José!")).toBe("sao-jose");
    expect(slugBuscaMmMun("  Honda CG  ")).toBe("honda-cg");
    const longo = "a".repeat(80);
    expect(slugBuscaMmMun(longo).length).toBeLessThanOrEqual(40);
  });

  it("0 linhas: desabilita [data-mun-*-csv] e passa busca ao nome", () => {
    expect(filtrarMmMun(base, "xyzzy-modelo")).toEqual([]);
    const src = readFileSync(
      new URL("./municipio-mm.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain("data-mun-marcas-csv");
    expect(src).toContain("data-mun-modelos-csv");
    expect(src).toContain("csvBtn.disabled = corpo.ordenadas.length === 0");
    expect(src).toContain("busca");
    expect(src).toContain(
      "nomeArquivoCsvMmMun(slug, uf, tipo, { comModelo, busca })",
    );
    expect(src).toContain("botaoCsvTabela(attrCsv, csvDisabled)");
  });

  it("não muta a lista original", () => {
    const orig = base.map((l) => l.id);
    filtrarMmMun(base, "toyota");
    expect(base.map((l) => l.id)).toEqual(orig);
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemMmMun(0, base.length, true, "modelo")).toBe(
      "Nenhum modelo corresponde a este filtro",
    );
    expect(textoContagemMmMun(0, 4, true, "marca")).toBe(
      "Nenhuma marca corresponde a este filtro",
    );
    expect(textoContagemMmMun(6, 6, false, "modelo")).toBe("6 modelos");
    expect(textoContagemMmMun(1, 1, false, "marca")).toBe("1 marca");
    expect(textoContagemMmMun(2, 6, true, "modelo")).toBe(
      "Mostrando 2 de 6 modelos",
    );
    expect(textoContagemMmMun(1, 1, true, "marca")).toBe(
      "Mostrando 1 de 1 marca",
    );
  });

  it("sincroniza filtro + ordenação + CSV", () => {
    const filtradas = filtrarMmMun(base, "toyota");
    const ordenadas = ordenarMmMun(filtradas, {
      coluna: "nome",
      direcao: "asc",
    });
    expect(ordenadas.map((l) => l.nome)).toEqual([
      "Toyota Corolla",
      "Toyota Hilux",
    ]);
    const l = linhasCsv(csvMmMun("modelo", ordenadas));
    expect(l[1]).toContain("Toyota Corolla");
    expect(l[2]).toContain("Toyota Hilux");
    expect(l).toHaveLength(3);
  });

  it("respeita ?com_modelo=1 na base antes do filtro de texto", () => {
    const ind = {
      marcas: [
        {
          id: 0,
          nome: "Fiat",
          slug: "fiat",
          grupo: "veiculo" as const,
          total: 200,
          arquivo: -1,
        },
        {
          id: 1,
          nome: "Toyota",
          slug: "toyota",
          grupo: "veiculo" as const,
          total: 100,
          arquivo: -1,
        },
      ],
      modelos: [
        {
          id: 0,
          marca: 0,
          nome: "Uno",
          slug: "uno",
          grupo: "veiculo" as const,
          total: 50,
        },
        {
          id: 1,
          marca: 0,
          nome: "Sem modelo informado",
          slug: "sem-modelo-informado",
          grupo: "veiculo" as const,
          total: 100,
        },
        {
          id: 2,
          marca: 1,
          nome: "Corolla",
          slug: "corolla",
          grupo: "veiculo" as const,
          total: 40,
        },
      ],
    };
    const somados = [
      { modelo: 0, qtd: 50, idade: 10 },
      { modelo: 1, qtd: 100, idade: null },
      { modelo: 2, qtd: 40, idade: 8 },
    ];
    const comModelo = topsMmMunicipio(ind, somados, { comModelo: true });
    const linhas = linhasMmMun(
      ind,
      "modelo",
      comModelo.todosModelos,
      comModelo.totalModelos,
      1000,
      1000,
      new Map([
        [0, 80],
        [2, 50],
      ]),
      200,
    );
    expect(linhas.every((l) => !l.nome.includes("Sem modelo"))).toBe(true);
    const filtradas = filtrarMmMun(linhas, "fiat");
    expect(filtradas.map((l) => l.nome)).toEqual(["Fiat Uno"]);
    const csv = csvMmMun(
      "modelo",
      ordenarMmMun(filtradas, { coluna: "qtd", direcao: "desc" }),
    );
    expect(csv).toContain("Fiat Uno");
    expect(csv).not.toContain("Sem modelo informado");
    expect(csv).not.toContain("Corolla");
  });

  it("sem filtro o CSV do top N mantém o recorte; com filtro exporta o recorte filtrado", () => {
    const ordenadas = ordenarMmMun(base, ORDEM_MM_MUN_PADRAO);
    const top = ordenadas.slice(0, 3);
    expect(linhasCsv(csvMmMun("modelo", top))).toHaveLength(4);

    const filtradas = filtrarMmMun(base, "honda");
    const csvFiltro = csvMmMun(
      "modelo",
      ordenarMmMun(filtradas, { coluna: "nome", direcao: "asc" }),
    );
    const l = linhasCsv(csvFiltro);
    expect(l).toHaveLength(3);
    expect(l[1]).toContain("Honda CG 160");
    expect(l[2]).toContain("Honda Civic");
  });
});

describe("busca textual na URL (#/municipio ?q_marcas= / ?q_modelos=)", () => {
  const marcas: LinhaMmMun[] = [
    {
      id: 0,
      nome: "Volkswagen",
      qtd: 500,
      pct: 0.5,
      porMil: 50,
      idade: null,
      vsUf: 1,
      vsBr: 1,
    },
    {
      id: 1,
      nome: "Fiat",
      qtd: 300,
      pct: 0.3,
      porMil: 30,
      idade: null,
      vsUf: 1,
      vsBr: 1,
    },
    {
      id: 2,
      nome: "Toyota",
      qtd: 100,
      pct: 0.1,
      porMil: 10,
      idade: null,
      vsUf: 1,
      vsBr: 1,
    },
  ];
  const modelos: LinhaMmMun[] = [
    {
      id: 0,
      nome: "Volkswagen Gol",
      qtd: 200,
      pct: 0.2,
      porMil: 20,
      idade: 12,
      vsUf: 1,
      vsBr: 1,
    },
    {
      id: 1,
      nome: "Fiat Uno",
      qtd: 150,
      pct: 0.15,
      porMil: 15,
      idade: 15,
      vsUf: 1,
      vsBr: 1,
    },
    {
      id: 2,
      nome: "Toyota Corolla",
      qtd: 80,
      pct: 0.08,
      porMil: 8,
      idade: 5,
      vsUf: 1,
      vsBr: 1,
    },
  ];

  it("lê ?q_marcas= / ?q_modelos= isolados, com trim e combinados com ?com_modelo=1", () => {
    expect(lerBuscasMmMun("#/municipio/3550308")).toEqual({
      qMarcas: "",
      qModelos: "",
    });
    expect(lerBuscasMmMun("#/municipio/3550308-sao-paulo?q_marcas=vw")).toEqual(
      {
        qMarcas: "vw",
        qModelos: "",
      },
    );
    expect(lerBuscasMmMun("#/municipio/3550308?q_modelos=%20gol%20")).toEqual({
      qMarcas: "",
      qModelos: "gol",
    });
    expect(
      lerBuscasMmMun(
        "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=fiat&q_modelos=uno",
      ),
    ).toEqual({ qMarcas: "fiat", qModelos: "uno" });
    expect(lerBuscasMmMun("#/municipio/3550308?q_marcas=")).toEqual({
      qMarcas: "",
      qModelos: "",
    });
    expect(lerBuscasMmMun("#/municipio/3550308?q_modelos=+++")).toEqual({
      qMarcas: "",
      qModelos: "",
    });
    expect(lerBuscasMmMun("#/brasil?q_marcas=vw")).toEqual({
      qMarcas: "",
      qModelos: "",
    });
    expect(lerBuscasMmMun("#/marca/volkswagen?q=sp")).toEqual({
      qMarcas: "",
      qModelos: "",
    });
    expect(ehRotaMunicipioMm("#/municipio/3550308?q_marcas=x")).toBe(true);
    expect(ehRotaMunicipioMm("#/municipio/3550308-sao-paulo?q_modelos=x")).toBe(
      true,
    );
    expect(ehRotaMunicipioMm("#/brasil?q_marcas=x")).toBe(false);
  });

  it("hash omite params vazios e preserva ?com_modelo=1 e o slug", () => {
    expect(
      hashMmMun({ qMarcas: "", qModelos: "" }, "#/municipio/3550308-sao-paulo"),
    ).toBe("#/municipio/3550308-sao-paulo");
    expect(
      hashMmMun({ qMarcas: "   ", qModelos: "" }, "#/municipio/3550308"),
    ).toBe("#/municipio/3550308");
    expect(
      hashMmMun({ qMarcas: "vw", qModelos: "" }, "#/municipio/3550308"),
    ).toBe("#/municipio/3550308?q_marcas=vw");
    expect(
      hashMmMun(
        { qMarcas: "", qModelos: "gol" },
        "#/municipio/3550308-sao-paulo",
      ),
    ).toBe("#/municipio/3550308-sao-paulo?q_modelos=gol");
    expect(
      hashMmMun(
        { qMarcas: "fiat", qModelos: "uno" },
        "#/municipio/3550308-sao-paulo",
      ),
    ).toBe("#/municipio/3550308-sao-paulo?q_marcas=fiat&q_modelos=uno");
    expect(
      hashMmMun(
        { qMarcas: "vw", qModelos: "gol" },
        "#/municipio/3550308?com_modelo=1",
      ),
    ).toBe("#/municipio/3550308?com_modelo=1&q_marcas=vw&q_modelos=gol");
    expect(
      hashMmMun(
        { qMarcas: "", qModelos: "" },
        "#/municipio/3550308?com_modelo=1&q_marcas=vw",
      ),
    ).toBe("#/municipio/3550308?com_modelo=1");
    expect(
      hashMmMun({ qMarcas: "sao jose", qModelos: "" }, "#/municipio/3550308"),
    ).toBe("#/municipio/3550308?q_marcas=sao%20jose");
    expect(
      hashMmMun(
        { qMarcas: "x", qModelos: "" },
        "#/brasil?com_modelo=1",
        hashMunicipio("3550308", "São Paulo"),
      ),
    ).toBe("#/municipio/3550308-sao-paulo?q_marcas=x");
  });

  it("ida e volta: lerBuscas + hash com ?q_marcas= / ?q_modelos=", () => {
    for (const qMarcas of ["", "vw", "fiat"] as const) {
      for (const qModelos of ["", "gol", "uno"] as const) {
        const hash = hashMmMun(
          { qMarcas, qModelos },
          "#/municipio/3550308-sao-paulo",
        );
        expect(lerBuscasMmMun(hash)).toEqual({ qMarcas, qModelos });
        expect(lerRota(hash)).toEqual({
          pagina: "municipio",
          codigo: "3550308",
        });
      }
    }
  });

  it("carregamento inicial: params preenchem e filtram Marcas e Modelos", () => {
    const buscas = lerBuscasMmMun(
      "#/municipio/3550308?q_marcas=fiat&q_modelos=gol",
    );
    expect(buscas).toEqual({ qMarcas: "fiat", qModelos: "gol" });
    expect(filtrarMmMun(marcas, buscas.qMarcas).map((l) => l.nome)).toEqual([
      "Fiat",
    ]);
    expect(filtrarMmMun(modelos, buscas.qModelos).map((l) => l.nome)).toEqual([
      "Volkswagen Gol",
    ]);
    expect(
      textoContagemMmMun(
        filtrarMmMun(marcas, buscas.qMarcas).length,
        marcas.length,
        true,
        "marca",
      ),
    ).toBe("Mostrando 1 de 3 marcas");
    expect(
      textoContagemMmMun(
        filtrarMmMun(modelos, buscas.qModelos).length,
        modelos.length,
        true,
        "modelo",
      ),
    ).toBe("Mostrando 1 de 3 modelos");

    const soMarcas = lerBuscasMmMun("#/municipio/3550308?q_marcas=toyota");
    expect(filtrarMmMun(marcas, soMarcas.qMarcas).map((l) => l.nome)).toEqual([
      "Toyota",
    ]);
    expect(filtrarMmMun(modelos, soMarcas.qModelos)).toHaveLength(
      modelos.length,
    );

    const vazio = lerBuscasMmMun("#/municipio/3550308");
    expect(filtrarMmMun(marcas, vazio.qMarcas)).toHaveLength(marcas.length);
    expect(filtrarMmMun(modelos, vazio.qModelos)).toHaveLength(modelos.length);
  });

  it("sincronizarUrlMmMun usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlMmMun(
      { qMarcas: "vw", qModelos: "gol" },
      {
        hashAtual: "#/municipio/3550308-sao-paulo?com_modelo=1",
        replaceState,
      },
    );
    expect(hash).toBe(
      "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=vw&q_modelos=gol",
    );
    expect(calls).toEqual([
      "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=vw&q_modelos=gol",
    ]);

    calls.length = 0;
    sincronizarUrlMmMun(
      { qMarcas: "vw", qModelos: "gol" },
      {
        hashAtual:
          "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=vw&q_modelos=gol",
        replaceState,
      },
    );
    expect(calls).toEqual([]);

    sincronizarUrlMmMun(
      { qMarcas: "", qModelos: "gol" },
      {
        hashAtual:
          "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=vw&q_modelos=gol",
        replaceState,
      },
    );
    expect(calls).toEqual([
      "#/municipio/3550308-sao-paulo?com_modelo=1&q_modelos=gol",
    ]);

    calls.length = 0;
    sincronizarUrlMmMun(
      { qMarcas: "", qModelos: "" },
      {
        hashAtual: "#/municipio/3550308?com_modelo=1&q_modelos=gol",
        replaceState,
      },
    );
    expect(calls).toEqual(["#/municipio/3550308?com_modelo=1"]);
  });
});

describe("ordenação na URL (#/municipio ?ord_marcas= / ?ord_modelos=)", () => {
  const marcas: LinhaMmMun[] = [
    {
      id: 0,
      nome: "Volkswagen",
      qtd: 500,
      pct: 50,
      porMil: 50,
      idade: null,
      vsUf: 1.2,
      vsBr: 0.8,
    },
    {
      id: 1,
      nome: "Fiat",
      qtd: 300,
      pct: 30,
      porMil: 30,
      idade: null,
      vsUf: 1,
      vsBr: 1,
    },
    {
      id: 2,
      nome: "Toyota",
      qtd: 100,
      pct: 10,
      porMil: 10,
      idade: null,
      vsUf: 0.5,
      vsBr: 1.5,
    },
  ];
  const modelos: LinhaMmMun[] = [
    {
      id: 0,
      nome: "Volkswagen Gol",
      qtd: 200,
      pct: 20,
      porMil: 20,
      idade: 12,
      vsUf: 1,
      vsBr: 1,
    },
    {
      id: 1,
      nome: "Fiat Uno",
      qtd: 150,
      pct: 15,
      porMil: 15,
      idade: 15,
      vsUf: 1.1,
      vsBr: 0.9,
    },
    {
      id: 2,
      nome: "Toyota Corolla",
      qtd: 80,
      pct: 8,
      porMil: 8,
      idade: 5,
      vsUf: 0.7,
      vsBr: 1.3,
    },
  ];

  it("lê ?ord_marcas= / ?ord_modelos= válidos, inválidos e combinados", () => {
    expect(ehRotaMunicipioMm("#/municipio/3550308?ord_marcas=nome")).toBe(true);
    expect(
      ehRotaMunicipioMm("#/municipio/3550308-sao-paulo?ord_modelos=idade"),
    ).toBe(true);

    expect(lerOrdensMmMun("#/municipio/3550308")).toEqual({
      marcas: ORDEM_MM_MUN_PADRAO,
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    expect(lerOrdensMmMun("#/municipio/3550308?ord_marcas=nome")).toEqual({
      marcas: { coluna: "nome", direcao: "asc" },
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    expect(lerOrdensMmMun("#/municipio/3550308?ord_marcas=nome-desc")).toEqual({
      marcas: { coluna: "nome", direcao: "desc" },
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    expect(lerOrdensMmMun("#/municipio/3550308?ord_modelos=idade")).toEqual({
      marcas: ORDEM_MM_MUN_PADRAO,
      modelos: { coluna: "idade", direcao: "desc" },
    });
    expect(lerOrdensMmMun("#/municipio/3550308?ord_modelos=idade-asc")).toEqual(
      {
        marcas: ORDEM_MM_MUN_PADRAO,
        modelos: { coluna: "idade", direcao: "asc" },
      },
    );
    expect(
      lerOrdensMmMun(
        "#/municipio/3550308?ord_marcas=pct&ord_modelos=porMil-asc",
      ),
    ).toEqual({
      marcas: { coluna: "pct", direcao: "desc" },
      modelos: { coluna: "porMil", direcao: "asc" },
    });

    // idade não é coluna válida de marcas → fallback.
    expect(lerOrdensMmMun("#/municipio/3550308?ord_marcas=idade")).toEqual({
      marcas: ORDEM_MM_MUN_PADRAO,
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    expect(lerOrdensMmMun("#/municipio/3550308?ord_marcas=xyz")).toEqual({
      marcas: ORDEM_MM_MUN_PADRAO,
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    expect(lerOrdensMmMun("#/municipio/3550308?ord_modelos=")).toEqual({
      marcas: ORDEM_MM_MUN_PADRAO,
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    expect(lerOrdensMmMun("#/municipio/3550308?ord_modelos=xyz-desc")).toEqual({
      marcas: ORDEM_MM_MUN_PADRAO,
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    // ?ord= genérico não afeta as tabelas do município.
    expect(lerOrdensMmMun("#/municipio/3550308?ord=nome")).toEqual({
      marcas: ORDEM_MM_MUN_PADRAO,
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    expect(lerOrdensMmMun("#/brasil?ord_marcas=nome")).toEqual({
      marcas: ORDEM_MM_MUN_PADRAO,
      modelos: ORDEM_MM_MUN_PADRAO,
    });
    expect(
      lerOrdensMmMun(
        "#/municipio/3550308?com_modelo=1&q_marcas=vw&ord_marcas=nome&q_modelos=gol&ord_modelos=idade",
      ),
    ).toEqual({
      marcas: { coluna: "nome", direcao: "asc" },
      modelos: { coluna: "idade", direcao: "desc" },
    });
  });

  it("hash omite ?ord_*= no padrão e preserva ?q_*= / ?com_modelo=1", () => {
    expect(
      hashMmMun(
        { qMarcas: "", qModelos: "" },
        "#/municipio/3550308-sao-paulo",
        "",
        {
          marcas: formatarOrdMmMun(ORDEM_MM_MUN_PADRAO),
          modelos: formatarOrdMmMun(ORDEM_MM_MUN_PADRAO),
        },
      ),
    ).toBe("#/municipio/3550308-sao-paulo");
    expect(
      hashMmMun({ qMarcas: "", qModelos: "" }, "#/municipio/3550308", "", {
        marcas: formatarOrdMmMun({ coluna: "nome", direcao: "asc" }),
      }),
    ).toBe("#/municipio/3550308?ord_marcas=nome");
    expect(
      hashMmMun({ qMarcas: "vw", qModelos: "" }, "#/municipio/3550308", "", {
        marcas: formatarOrdMmMun({ coluna: "nome", direcao: "desc" }),
      }),
    ).toBe("#/municipio/3550308?q_marcas=vw&ord_marcas=nome-desc");
    expect(
      hashMmMun(
        { qMarcas: "vw", qModelos: "gol" },
        "#/municipio/3550308?com_modelo=1",
        "",
        {
          marcas: formatarOrdMmMun({ coluna: "pct", direcao: "desc" }),
          modelos: formatarOrdMmMun({ coluna: "idade", direcao: "asc" }),
        },
      ),
    ).toBe(
      "#/municipio/3550308?com_modelo=1&q_marcas=vw&q_modelos=gol&ord_marcas=pct&ord_modelos=idade-asc",
    );
    // Sem ord no 4º arg: editar ?q_*= preserva ?ord_*=.
    expect(
      hashMmMun(
        { qMarcas: "fiat", qModelos: "uno" },
        "#/municipio/3550308?ord_marcas=nome&ord_modelos=idade",
      ),
    ).toBe(
      "#/municipio/3550308?ord_marcas=nome&ord_modelos=idade&q_marcas=fiat&q_modelos=uno",
    );
    // Voltar ao padrão remove só o param correspondente.
    expect(
      hashMmMun(
        { qMarcas: "vw", qModelos: "gol" },
        "#/municipio/3550308?q_marcas=vw&q_modelos=gol&ord_marcas=nome&ord_modelos=idade",
        "",
        { marcas: formatarOrdMmMun(ORDEM_MM_MUN_PADRAO) },
      ),
    ).toBe("#/municipio/3550308?q_marcas=vw&q_modelos=gol&ord_modelos=idade");
    expect(
      hashMmMun(
        { qMarcas: "", qModelos: "" },
        "#/municipio/3550308?com_modelo=1&ord_marcas=nome&ord_modelos=idade",
        "",
        {
          marcas: formatarOrdMmMun(ORDEM_MM_MUN_PADRAO),
          modelos: formatarOrdMmMun(ORDEM_MM_MUN_PADRAO),
        },
      ),
    ).toBe("#/municipio/3550308?com_modelo=1");
    // Atualizar um ord preserva o outro.
    expect(
      hashMmMun(
        { qMarcas: "", qModelos: "" },
        "#/municipio/3550308?ord_marcas=nome&ord_modelos=idade",
        "",
        { marcas: formatarOrdMmMun({ coluna: "vsBr", direcao: "desc" }) },
      ),
    ).toBe("#/municipio/3550308?ord_marcas=vsBr&ord_modelos=idade");
  });

  it("ida e volta: lerOrdens + hash com ?ord_*= e ?q_*=", () => {
    const casos: EstadoOrdemMmMun[] = [
      { coluna: "nome", direcao: "asc" },
      { coluna: "nome", direcao: "desc" },
      { coluna: "pct", direcao: "desc" },
      { coluna: "porMil", direcao: "asc" },
      { coluna: "vsUf", direcao: "desc" },
      { coluna: "vsBr", direcao: "asc" },
      { coluna: "idade", direcao: "desc" },
      { coluna: "idade", direcao: "asc" },
      { coluna: "qtd", direcao: "asc" },
    ];
    for (const e of casos) {
      const raw = formatarOrdMmMun(e);
      expect(raw).not.toBeNull();
      const param = e.coluna === "idade" ? PARAM_ORD_MODELOS : PARAM_ORD_MARCAS;
      const hash = hashMmMun(
        { qMarcas: "vw", qModelos: "gol" },
        "#/municipio/3550308-sao-paulo",
        "",
        e.coluna === "idade" ? { modelos: raw } : { marcas: raw },
      );
      expect(hash).toContain(`${param}=${raw}`);
      expect(hash).toContain("q_marcas=vw");
      expect(hash).toContain("q_modelos=gol");
      const lido = lerOrdensMmMun(hash);
      if (e.coluna === "idade") {
        expect(lido.modelos).toEqual(e);
        expect(lido.marcas).toEqual(ORDEM_MM_MUN_PADRAO);
      } else {
        expect(lido.marcas).toEqual(e);
        expect(lido.modelos).toEqual(ORDEM_MM_MUN_PADRAO);
      }
      expect(lerRota(hash)).toEqual({
        pagina: "municipio",
        codigo: "3550308",
      });
    }
    expect(formatarOrdMmMun(ORDEM_MM_MUN_PADRAO)).toBeNull();
  });

  it("carregamento inicial: ?ord_*= ordena Marcas e Modelos (aria-sort)", () => {
    const ordMarcas = lerOrdensMmMun(
      "#/municipio/3550308?ord_marcas=nome",
    ).marcas;
    expect(ordenarMmMun(marcas, ordMarcas).map((l) => l.nome)).toEqual([
      "Fiat",
      "Toyota",
      "Volkswagen",
    ]);

    const ordVsBr = lerOrdensMmMun(
      "#/municipio/3550308?ord_marcas=vsBr",
    ).marcas;
    expect(ordenarMmMun(marcas, ordVsBr).map((l) => l.nome)).toEqual([
      "Toyota",
      "Fiat",
      "Volkswagen",
    ]);

    const ordIdade = lerOrdensMmMun(
      "#/municipio/3550308?ord_modelos=idade-asc",
    ).modelos;
    expect(ordenarMmMun(modelos, ordIdade).map((l) => l.nome)).toEqual([
      "Toyota Corolla",
      "Volkswagen Gol",
      "Fiat Uno",
    ]);

    // Fallback inválido → padrão (qtd desc).
    expect(
      ordenarMmMun(
        marcas,
        lerOrdensMmMun("#/municipio/3550308?ord_marcas=xyz").marcas,
      ).map((l) => l.nome),
    ).toEqual(["Volkswagen", "Fiat", "Toyota"]);
  });

  it("sincronizarUrlMmMun atualiza ?ord_*= e preserva ?q_*= / ?com_modelo=1", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };

    const hashMarcas = sincronizarUrlMmMun(
      { qMarcas: "vw", qModelos: "gol" },
      {
        hashAtual:
          "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=vw&q_modelos=gol",
        replaceState,
        ordMarcas: formatarOrdMmMun({ coluna: "nome", direcao: "asc" }),
      },
    );
    expect(hashMarcas).toBe(
      "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=vw&q_modelos=gol&ord_marcas=nome",
    );
    expect(calls).toEqual([hashMarcas]);

    calls.length = 0;
    const hashModelos = sincronizarUrlMmMun(
      { qMarcas: "vw", qModelos: "gol" },
      {
        hashAtual: hashMarcas,
        replaceState,
        ordModelos: formatarOrdMmMun({ coluna: "idade", direcao: "asc" }),
      },
    );
    expect(hashModelos).toBe(
      "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=vw&q_modelos=gol&ord_marcas=nome&ord_modelos=idade-asc",
    );
    expect(calls).toEqual([hashModelos]);

    // Editar busca preserva ambos os ord.
    calls.length = 0;
    const hashBusca = sincronizarUrlMmMun(
      { qMarcas: "fiat", qModelos: "uno" },
      { hashAtual: hashModelos, replaceState },
    );
    expect(hashBusca).toBe(
      "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=fiat&q_modelos=uno&ord_marcas=nome&ord_modelos=idade-asc",
    );
    expect(calls).toEqual([hashBusca]);

    // Voltar marcas ao padrão remove só ord_marcas.
    calls.length = 0;
    sincronizarUrlMmMun(
      { qMarcas: "fiat", qModelos: "uno" },
      {
        hashAtual: hashBusca,
        replaceState,
        ordMarcas: formatarOrdMmMun(ORDEM_MM_MUN_PADRAO),
      },
    );
    expect(calls).toEqual([
      "#/municipio/3550308-sao-paulo?com_modelo=1&q_marcas=fiat&q_modelos=uno&ord_modelos=idade-asc",
    ]);
  });

  it("sincronizarUrlMmMun: padrão omite ord e coexistência completa", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const base =
      "#/municipio/3550308?com_modelo=1&q_marcas=vw&q_modelos=gol&ord_marcas=nome&ord_modelos=idade";

    sincronizarUrlMmMun(
      { qMarcas: "vw", qModelos: "gol" },
      {
        hashAtual: base,
        replaceState,
        ordMarcas: formatarOrdMmMun(ORDEM_MM_MUN_PADRAO),
      },
    );
    expect(calls).toEqual([
      "#/municipio/3550308?com_modelo=1&q_marcas=vw&q_modelos=gol&ord_modelos=idade",
    ]);

    calls.length = 0;
    sincronizarUrlMmMun(
      { qMarcas: "vw", qModelos: "gol" },
      {
        hashAtual:
          "#/municipio/3550308?com_modelo=1&q_marcas=vw&q_modelos=gol&ord_modelos=idade",
        replaceState,
        ordModelos: formatarOrdMmMun(ORDEM_MM_MUN_PADRAO),
      },
    );
    expect(calls).toEqual([
      "#/municipio/3550308?com_modelo=1&q_marcas=vw&q_modelos=gol",
    ]);

    // Sem mudança: não chama replaceState.
    calls.length = 0;
    sincronizarUrlMmMun(
      { qMarcas: "vw", qModelos: "gol" },
      {
        hashAtual: "#/municipio/3550308?com_modelo=1&q_marcas=vw&q_modelos=gol",
        replaceState,
      },
    );
    expect(calls).toEqual([]);

    // Toggle mental de ?com_modelo=1: hashMmMun preserva ord ao só mexer em q.
    expect(
      hashMmMun(
        { qMarcas: "vw", qModelos: "gol" },
        "#/municipio/3550308?com_modelo=1&ord_marcas=nome&ord_modelos=idade",
      ),
    ).toBe(
      "#/municipio/3550308?com_modelo=1&ord_marcas=nome&ord_modelos=idade&q_marcas=vw&q_modelos=gol",
    );
    expect(
      hashMmMun(
        { qMarcas: "vw", qModelos: "gol" },
        "#/municipio/3550308?ord_marcas=nome&ord_modelos=idade&q_marcas=vw&q_modelos=gol",
      ),
    ).toBe(
      "#/municipio/3550308?ord_marcas=nome&ord_modelos=idade&q_marcas=vw&q_modelos=gol",
    );
  });
});

describe("polimento visual / divulgação progressiva (municipio-mm-moderno)", () => {
  it("placeholder e nota recolhida usam classes do CSS dedicado", () => {
    const ph = secaoMarcasModelosPlaceholder("3550308");
    expect(ph).toContain("mm-cidade-moderno");
    const nota = htmlNotaMmMunRecolhida(
      "Sobre a ordenação e o CSV",
      "O CSV acompanha o filtro.",
    );
    expect(nota).toContain("mun-mm-nota-recolhida");
    expect(nota).toContain("Sobre a ordenação e o CSV");
    expect(nota).toContain("O CSV acompanha o filtro.");
  });

  it("módulo importa CSS isolado (não style.css/main.ts)", () => {
    const src = readFileSync(
      new URL("./municipio-mm.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain('import "./municipio-mm-moderno.css"');
    expect(src).toContain("htmlNotaMmMunRecolhida");
    expect(
      readFileSync(new URL("./style.css", import.meta.url), "utf8"),
    ).not.toContain("municipio-mm-moderno");
    expect(
      readFileSync(new URL("./main.ts", import.meta.url), "utf8"),
    ).not.toContain("municipio-mm-moderno");
  });
});

describe("pct (participação parte/total)", () => {
  it("zero real permanece 0,0%", () => {
    expect(pct(0, 100_000_000)).toBe("0,0%");
    expect(pct(0, 1)).toBe("0,0%");
  });

  it("1 veículo em 100.000.000 vira < 0,1% (não 0,0%)", () => {
    expect(pct(1, 100_000_000)).toBe("< 0,1%");
    expect(pct(1, 100_000_000)).not.toBe("0,0%");
    expect(pct(1, 100_000_000)).not.toBe("<0,01%");
  });

  it("limiar 0,1% e valores normais", () => {
    expect(pct(99, 100_000_000)).toBe("< 0,1%");
    expect(pct(100_000, 100_000_000)).toBe("0,1%");
    expect(pct(25, 100)).toBe("25,0%");
    expect(pct(1, 1)).toBe("100,0%");
  });

  it("total ≤ 0 → travessão", () => {
    expect(pct(10, 0)).toBe("–");
    expect(pct(10, -1)).toBe("–");
  });
});

describe("notaVeiculosSemAnoIdade (concordância singular/plural)", () => {
  it("usa singular e fica com 1 veículo", () => {
    expect(notaVeiculosSemAnoIdade(1)).toBe(
      "1 veículo sem ano informado fica de fora.",
    );
  });

  it("usa plural e ficam com mais de um veículo", () => {
    expect(notaVeiculosSemAnoIdade(4)).toBe(
      "4 veículos sem ano informado ficam de fora.",
    );
    expect(notaVeiculosSemAnoIdade(0)).toBe(
      "0 veículos sem ano informado ficam de fora.",
    );
  });

  it("fonte não usa abreviatura veículo(s)", () => {
    const fonte = readFileSync(
      new URL("./municipio-mm.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain("notaVeiculosSemAnoIdade");
    expect(fonte).not.toContain("veículo(s)");
  });
});
