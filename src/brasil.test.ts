import { describe, expect, it } from "vitest";
import {
  crescimentoDesdeInicio,
  crescimentoUltimos12,
  crescimentosDoHistorico,
  csvEstadosBrasil,
  csvMmBrasil,
  csvRegioesBrasil,
  csvTiposBrasil,
  ehOrdemEstados,
  linkCompararTopEstadosBrasil,
  linkCompararTopRegioesBrasil,
  linhasEstados,
  linhasRegioes,
  nomeArquivoCsvEstadosBrasil,
  nomeArquivoCsvMmBrasil,
  nomeArquivoCsvRegioesBrasil,
  nomeArquivoCsvTiposBrasil,
  ordenarEstados,
} from "./brasil";
import { BOM_UTF8 } from "./csv";
import { lerRota } from "./rotas";
import { buscar, criarIndice, criarIndiceLugares } from "./busca";
import {
  frasesBrasil,
  tabelaEstadosBrasil,
  topsNacionais,
} from "./pagina-brasil";
import type { Dados } from "./dados";
import { agregarLugar, distribuicaoTipos } from "./regiao-estado";
import { ordenarTipos } from "./selecao";

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
      PR: "Paraná",
      SC: "Santa Catarina",
      BA: "Bahia",
      AM: "Amazonas",
    },
    populacao: { ano: 2026 },
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
    ],
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 800 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 400 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 100 },
    "2927408": { nome: "Salvador", uf: "BA", populacao: 600 },
    "1302603": { nome: "Manaus", uf: "AM", populacao: 700 },
  },
  frota: {
    mes: "2026-10",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
    municipios: {
      "3550308": [800, 500, 200],
      "3509502": [300, 200, 50],
      "3304557": [400, 250, 60],
      "4106902": [500, 300, 100],
      "4205407": [150, 80, 40],
      "2927408": [300, 100, 150],
      "1302603": [200, 60, 120],
    },
  },
} as unknown as Dados;

const cresc = crescimentosDoHistorico({
  BR: { TOTAL: [100, 150] },
  sudeste: { TOTAL: [100, 120] },
  SP: { TOTAL: [100, 110] },
  PR: { TOTAL: [100, 200] },
  BA: { TOTAL: [null, 50] },
});

describe("rota #/brasil", () => {
  it("reconhece a página do Brasil", () => {
    expect(lerRota("#/brasil")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasil/")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/BRASIL")).toEqual({ pagina: "brasil" });
    expect(lerRota("#/brasilx")).toEqual({ pagina: "mapa" });
  });
  it("não muda as outras rotas", () => {
    expect(lerRota("#/estado/SP")).toEqual({ pagina: "estado", uf: "SP" });
    expect(lerRota("#/regiao/nordeste")).toEqual({
      pagina: "regiao",
      slug: "nordeste",
    });
  });
});

describe("busca por Brasil", () => {
  const indice = criarIndice(dados.municipios).concat(
    criarIndiceLugares(dados.meta.ufs),
    [
      {
        tipo: "modelo" as const,
        nome: "Brasil",
        detalhe: "modelo · Sul",
        hash: "#/modelo/sul/brasil",
        chave: "brasil",
        peso: 5000,
      },
    ],
  );
  it("Brasil exato vem primeiro e leva a #/brasil", () => {
    const r = buscar(indice, "Brasil");
    expect(r[0]).toMatchObject({ tipo: "brasil", hash: "#/brasil" });
  });
  it("sigla de estado continua vindo primeiro", () => {
    expect(buscar(indice, "sp")[0]).toMatchObject({ tipo: "estado" });
  });
});

describe("agregados nacionais", () => {
  it("regiões somam o Brasil", () => {
    const regs = linhasRegioes(dados, cresc);
    expect(regs).toHaveLength(5);
    expect(regs.reduce((s, r) => s + r.total, 0)).toBe(2650);
    const se = regs.find((r) => r.slug === "sudeste")!;
    expect(se.total).toBe(1500);
    expect(se.estados).toBe(4);
    expect(se.municipios).toBe(3);
    expect(se.pct).toBeCloseTo((1500 / 2650) * 100);
    expect(se.crescimento).toBeCloseTo(20);
    expect(regs.find((r) => r.slug === "norte")!.crescimento).toBeNull();
  });
  it("estados com região, taxa e crescimento", () => {
    const es = linhasEstados(dados, null);
    expect(es).toHaveLength(6);
    const pr = es.find((e) => e.uf === "PR")!;
    expect(pr.regiao).toBe("Sul");
    expect(pr.porMil).toBeCloseTo(1250);
    expect(pr.crescimento).toBeNull();
  });
});

describe("ordenação dos estados", () => {
  const es = linhasEstados(dados, cresc);
  const ufs = (o: Parameters<typeof ordenarEstados>[1]) =>
    ordenarEstados(es, o).map((e) => e.uf);
  it("por total, por 1.000 hab. e por população", () => {
    expect(ufs("total")).toEqual(["SP", "PR", "RJ", "BA", "AM", "SC"]);
    expect(ufs("porMil")[0]).toBe("SC");
    expect(ufs("populacao")).toEqual(["SP", "RJ", "AM", "BA", "PR", "SC"]);
  });
  it("por crescimento, com valores ausentes no fim", () => {
    expect(ufs("crescimento").slice(0, 2)).toEqual(["PR", "SP"]);
    expect(ufs("crescimento").slice(2).sort()).toEqual([
      "AM",
      "BA",
      "RJ",
      "SC",
    ]);
  });
  it("reconhece as ordens válidas", () => {
    expect(ehOrdemEstados("porMil")).toBe(true);
    expect(ehOrdemEstados("nome")).toBe(false);
  });
  it("a tabela marca a coluna ordenada e numera as linhas", () => {
    const html = tabelaEstadosBrasil(dados, cresc, "crescimento");
    expect(html).toContain('aria-sort="descending"');
    expect(html.indexOf("Paraná")).toBeLessThan(html.indexOf("São Paulo"));
    expect(html).toContain("1. <a");
    expect(html).toContain('href="#/estado/PR"');
  });
});

describe("linkCompararTopRegioesBrasil", () => {
  it("null com menos de 2 slugs", () => {
    expect(linkCompararTopRegioesBrasil([])).toBeNull();
    expect(linkCompararTopRegioesBrasil([{ slug: "sudeste" }])).toBeNull();
    expect(
      linkCompararTopRegioesBrasil([{ slug: "" }, { slug: "sudeste" }]),
    ).toBeNull();
  });
  it("2 regiões: n = 2", () => {
    expect(
      linkCompararTopRegioesBrasil([{ slug: "sudeste" }, { slug: "sul" }]),
    ).toEqual({
      href: "#/comparar/regioes?itens=sudeste,sul",
      n: 2,
    });
  });
  it("3+: n = 3 com os primeiros slugs", () => {
    expect(
      linkCompararTopRegioesBrasil([
        { slug: "sudeste" },
        { slug: "sul" },
        { slug: "nordeste" },
        { slug: "norte" },
      ]),
    ).toEqual({
      href: "#/comparar/regioes?itens=sudeste,sul,nordeste",
      n: 3,
    });
  });
});

describe("linkCompararTopEstadosBrasil", () => {
  const es = linhasEstados(dados, cresc);
  it("null com menos de 2 estados", () => {
    expect(linkCompararTopEstadosBrasil([])).toBeNull();
    expect(linkCompararTopEstadosBrasil([{ uf: "SP" }])).toBeNull();
  });
  it("2 estados: n = 2", () => {
    expect(linkCompararTopEstadosBrasil([{ uf: "SP" }, { uf: "PR" }])).toEqual({
      href: "#/comparar/estados?itens=SP,PR",
      n: 2,
    });
  });
  it("3+: n = 3 e acompanha ordenarEstados", () => {
    const total = linkCompararTopEstadosBrasil(ordenarEstados(es, "total"));
    expect(total).toEqual({
      href: "#/comparar/estados?itens=SP,PR,RJ",
      n: 3,
    });

    const porMil = linkCompararTopEstadosBrasil(ordenarEstados(es, "porMil"));
    expect(porMil?.n).toBe(3);
    expect(porMil!.href).toMatch(/^#\/comparar\/estados\?itens=/);
    expect(porMil!.href.split("=")[1]!.split(",")[0]).toBe("SC");

    const crescimento = linkCompararTopEstadosBrasil(
      ordenarEstados(es, "crescimento"),
    );
    expect(crescimento).toEqual({
      href: "#/comparar/estados?itens=PR,SP,BA",
      n: 3,
    });

    expect(total!.href).not.toBe(porMil!.href);
    expect(total!.href).not.toBe(crescimento!.href);
  });
});

describe("crescimento da série", () => {
  const meses = ["2013-12", "2025-11", "2026-10"];
  it("do início ao fim e nos últimos 12 meses", () => {
    expect(crescimentoDesdeInicio(meses, [100, 180, 200])).toMatchObject({
      de: 100,
      para: 200,
      mesDe: "2013-12",
      mesPara: "2026-10",
      pct: 100,
    });
    expect(
      crescimentoUltimos12(meses, [100, 180, 200], [1, 2])?.pct,
    ).toBeCloseTo((20 / 180) * 100);
    expect(crescimentoDesdeInicio(meses, undefined)).toBeNull();
  });
});

describe("textos e marcas", () => {
  it("Em resumo cita a maior região e o maior estado", () => {
    const f = frasesBrasil(dados, null, null).join(" ");
    expect(f).toContain("Sudeste");
    expect(f).toContain("São Paulo");
    expect(f).toContain("2.650");
  });
  it("top marcas e modelos nacionais só com veículos", () => {
    const t = topsNacionais({
      marcas: [
        {
          id: 0,
          nome: "A",
          slug: "a",
          grupo: "veiculo",
          total: 5,
          arquivo: -1,
        },
        {
          id: 1,
          nome: "R",
          slug: "r",
          grupo: "reboque",
          total: 50,
          arquivo: -1,
        },
        {
          id: 2,
          nome: "B",
          slug: "b",
          grupo: "veiculo",
          total: 9,
          arquivo: -1,
        },
      ],
      modelos: [
        {
          id: 0,
          marca: 0,
          nome: "X",
          slug: "x",
          grupo: "veiculo",
          total: 3,
        },
      ],
    });
    expect(t.marcas.map((m) => m.id)).toEqual([2, 0]);
    expect(t.modelos).toHaveLength(1);
  });
});

const linhasCsv = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

describe("CSV das tabelas de #/brasil", () => {
  it("regiões: cabeçalho, valores formatados e nome do arquivo", () => {
    const regs = [...linhasRegioes(dados, cresc)].sort(
      (a, b) => b.total - a.total,
    );
    const csv = csvRegioesBrasil(regs);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasCsv(csv);
    expect(l[0]).toBe(
      "Região;Veículos;% do Brasil;Por 1.000 hab.;População;Estados;Crescimento 2013–2026 (%)",
    );
    expect(l[1]).toBe("Sudeste;1500;56,6;652,2;2300;4;20,0");
    expect(l.some((x) => x.startsWith("Norte;") && x.endsWith(";"))).toBe(true);
    expect(l).toHaveLength(6);
    expect(nomeArquivoCsvRegioesBrasil()).toBe(
      "quantos-carros-brasil-regioes.csv",
    );
  });

  it("estados: acompanha a ordenação e escapa células", () => {
    const es = ordenarEstados(linhasEstados(dados, cresc), "total");
    const csv = csvEstadosBrasil(es);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const l = linhasCsv(csv);
    expect(l[0]).toBe(
      "Posição;UF;Estado;Região;Veículos;% do Brasil;Por 1.000 hab.;População;Municípios;Crescimento 2013–2026 (%)",
    );
    expect(l[1]).toBe("1;SP;São Paulo;Sudeste;1100;41,5;733,3;1500;2;10,0");
    expect(l[2]!.startsWith("2;PR;")).toBe(true);
    expect(l).toHaveLength(es.length + 1);
    const comAspas = csvEstadosBrasil([
      {
        ...es[0]!,
        nome: 'São "Paulo"',
        regiao: "Sudeste;Leste",
      },
    ]);
    expect(linhasCsv(comAspas)[1]).toContain('"São ""Paulo"""');
    expect(linhasCsv(comAspas)[1]).toContain('"Sudeste;Leste"');
    expect(nomeArquivoCsvEstadosBrasil()).toBe(
      "quantos-carros-brasil-estados.csv",
    );
  });

  it("tipos: ordem por quantidade e porcentagens com vírgula", () => {
    const br = agregarLugar(dados, null);
    const tipos = distribuicaoTipos(
      dados.frota,
      ordenarTipos(dados.meta.tipos),
      br,
      br,
    );
    const csv = csvTiposBrasil(tipos);
    const l = linhasCsv(csv);
    expect(l[0]).toBe("Tipo;Quantidade;% da frota");
    expect(l[1]).toBe("Automóvel;1490;56,2");
    expect(l[2]).toBe("Motocicleta;720;27,2");
    expect(nomeArquivoCsvTiposBrasil()).toBe("quantos-carros-brasil-tipos.csv");
  });

  it("marcas e modelos: colunas e nomes de arquivo", () => {
    const csvM = csvMmBrasil("marca", [
      { nome: "Volkswagen", qtd: 100, pct: 10 },
      { nome: "Fiat", qtd: 50, pct: 5 },
    ]);
    expect(linhasCsv(csvM)[0]).toBe("Marca;Quantidade;% do Brasil");
    expect(linhasCsv(csvM)[1]).toBe("Volkswagen;100;10,0");
    const csvMo = csvMmBrasil("modelo", [
      { nome: "VW Gol", qtd: 40, pct: null },
    ]);
    expect(linhasCsv(csvMo)[0]).toBe("Modelo;Quantidade;% do Brasil");
    expect(linhasCsv(csvMo)[1]).toBe("VW Gol;40;");
    expect(nomeArquivoCsvMmBrasil("marca")).toBe(
      "quantos-carros-brasil-marcas.csv",
    );
    expect(nomeArquivoCsvMmBrasil("modelo")).toBe(
      "quantos-carros-brasil-modelos.csv",
    );
  });
});
