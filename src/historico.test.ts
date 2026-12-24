import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLASSE_EVOLUCAO_UX,
  decodificarDiferencas,
  indicesDaVisao,
  mesCurto,
  primeiroComDados,
  seriesDoMunicipio,
  variacao,
} from "./historico";
import type { UfHistorico } from "./historico";
import {
  csvHistoricoMunicipio,
  direcaoInicialOrdemHistoricoMun,
  ehColunaOrdemHistoricoMun,
  formatarVariacaoPct,
  linhasHistoricoMunicipioCsv,
  marcasEixo,
  nomeArquivoCsvHistoricoMunicipio,
  ORDEM_PADRAO_HISTORICO_MUNICIPIO,
  ordenarLinhasHistoricoMunicipio,
  proximaOrdemHistoricoMunicipio,
  type LinhaHistoricoMunCsv,
} from "./municipio-historico";
import { BOM_UTF8 } from "./csv";

const MESES = [
  "2013-12",
  "2014-12",
  "2015-12",
  "2016-12",
  "2017-12",
  "2018-12",
  "2019-12",
  "2020-12",
  "2021-12",
  "2022-12",
  "2023-12",
  "2024-12",
  "2025-11",
  "2025-12",
  "2026-01",
  "2026-02",
  "2026-03",
  "2026-04",
  "2026-05",
  "2026-06",
  "2026-07",
  "2026-08",
  "2026-09",
  "2026-10",
];
const RECORTES = MESES.map((mes) => ({
  mes,
  tipos:
    mes === "2025-12"
      ? ["anual", "mensal"]
      : mes.endsWith("-12") && mes < "2025"
        ? ["anual"]
        : ["mensal"],
}));

describe("CLASSE_EVOLUCAO_UX", () => {
  it("exporta o marcador e importa o CSS dedicado", () => {
    expect(CLASSE_EVOLUCAO_UX).toBe("mun-evolucao-ux");
    const fonte = readFileSync(
      new URL("./historico.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./municipio-evolucao-ux-moderno.css"');
  });
});

describe("decodificarDiferencas", () => {
  it("acumula as diferenças a partir do primeiro valor", () => {
    expect(decodificarDiferencas([100, 10, -5, 0, 3])).toEqual([
      100, 110, 105, 105, 108,
    ]);
  });

  it("mantém null enquanto o município não existia e começa do primeiro valor", () => {
    expect(decodificarDiferencas([null, null, 198, 41, -1])).toEqual([
      null,
      null,
      198,
      239,
      238,
    ]);
  });

  it("aceita série vazia", () => {
    expect(decodificarDiferencas([])).toEqual([]);
  });
});

describe("seriesDoMunicipio", () => {
  const arq: UfHistorico = {
    uf: "MT",
    meses: MESES,
    colunas: ["TOTAL", "AUTOMOVEL"],
    codificacao: "diferencas",
    municipios: [5100102, 5101837],
    v: [
      [
        MESES.map((_, i) => (i === 0 ? 50 : 1)),
        MESES.map((_, i) => (i === 0 ? 20 : 0)),
      ],
      [
        MESES.map((_, i) => (i < 12 ? null : i === 12 ? 198 : 10)),
        MESES.map((_, i) => (i < 12 ? null : i === 12 ? 57 : 2)),
      ],
    ],
  };

  it("decodifica cada coluna do município", () => {
    const s = seriesDoMunicipio(arq, "5100102")!;
    expect(s.TOTAL![0]).toBe(50);
    expect(s.TOTAL![23]).toBe(73);
    expect(s.AUTOMOVEL![23]).toBe(20);
  });

  it("devolve null para Boa Esperança do Norte antes de nov/2025", () => {
    const s = seriesDoMunicipio(arq, 5101837)!;
    expect(s.TOTAL!.slice(0, 12).every((v) => v === null)).toBe(true);
    expect(s.TOTAL![12]).toBe(198);
    expect(s.TOTAL![13]).toBe(208);
    expect(primeiroComDados(s.TOTAL!)).toBe(12);
  });

  it("devolve null se o município não está no arquivo", () => {
    expect(seriesDoMunicipio(arq, "3550308")).toBeNull();
  });
});

describe("variacao", () => {
  it("calcula a diferença absoluta e o crescimento em %", () => {
    expect(variacao(200, 250)).toEqual({
      de: 200,
      para: 250,
      absoluta: 50,
      percentual: 25,
    });
    expect(variacao(250, 200)!.percentual).toBeCloseTo(-20);
  });

  it("devolve null quando falta algum valor", () => {
    expect(variacao(null, 10)).toBeNull();
    expect(variacao(10, null)).toBeNull();
    expect(variacao(undefined, 10)).toBeNull();
  });

  it("não divide por zero", () => {
    expect(variacao(0, 5)!.percentual).toBeNull();
  });

  it("formata com sinal", () => {
    expect(formatarVariacaoPct(12.345)).toBe("+12,35%");
    expect(formatarVariacaoPct(-4)).toBe("−4,00%");
    expect(formatarVariacaoPct(null)).toBe("–");
  });
});

describe("indicesDaVisao", () => {
  it("anual: dezembro de cada ano e o mês mais recente", () => {
    const idx = indicesDaVisao(MESES, "anual", RECORTES);
    expect(idx.map((i) => MESES[i])).toEqual([
      "2013-12",
      "2014-12",
      "2015-12",
      "2016-12",
      "2017-12",
      "2018-12",
      "2019-12",
      "2020-12",
      "2021-12",
      "2022-12",
      "2023-12",
      "2024-12",
      "2025-12",
      "2026-10",
    ]);
  });

  it("mensal: os recortes mensais a partir de nov/2025", () => {
    const idx = indicesDaVisao(MESES, "mensal", RECORTES);
    expect(idx).toHaveLength(12);
    expect(MESES[idx[0]!]).toBe("2025-11");
    expect(MESES[idx[idx.length - 1]!]).toBe("2026-10");
  });

  it("mensal sem metadados: os 12 últimos recortes", () => {
    expect(indicesDaVisao(MESES, "mensal")).toEqual(
      MESES.map((_, i) => i).slice(12),
    );
  });
});

describe("auxiliares", () => {
  it("mesCurto", () => {
    expect(mesCurto("2026-10")).toBe("out/2026");
  });

  it("marcasEixo usa passos redondos e cobre o máximo", () => {
    expect(marcasEixo(9_500_000)).toEqual([
      0, 2_500_000, 5_000_000, 7_500_000, 10_000_000,
    ]);
    expect(marcasEixo(0)).toEqual([0, 1]);
    const m = marcasEixo(37);
    expect(m[m.length - 1]).toBeGreaterThanOrEqual(37);
  });
});

const linhasCsv = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

const baseHistorico = (): LinhaHistoricoMunCsv[] =>
  linhasHistoricoMunicipioCsv(
    [
      { mes: "2013-12", valor: 100 },
      { mes: "2014-12", valor: 120 },
      { mes: "2015-12", valor: 90 },
      { mes: "2016-12", valor: null },
    ],
    (mes) => mes,
  );

const meses = (linhas: readonly LinhaHistoricoMunCsv[]) =>
  linhas.map((l) => l.mes);

describe("CSV da evolução de #/municipio", () => {
  it("cabeçalho, ordem padrão cronológica, variação e nome do arquivo", () => {
    const linhas = ordenarLinhasHistoricoMunicipio(
      baseHistorico(),
      ORDEM_PADRAO_HISTORICO_MUNICIPIO,
    );
    const csv = csvHistoricoMunicipio(linhas);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasCsv(csv);
    expect(l[0]).toBe("Período;Veículos;Variação absoluta;Variação (%)");
    expect(l[1]).toBe("2013-12;100;;");
    expect(l[2]).toBe("2014-12;120;20;20,0");
    expect(l[3]).toBe("2015-12;90;-30;-25,0");
    expect(l[4]).toBe("2016-12;;;");
    expect(nomeArquivoCsvHistoricoMunicipio("campinas", "SP")).toBe(
      "quantos-carros-campinas-sp-historico.csv",
    );
  });

  it("escapa período com separador", () => {
    const csv = csvHistoricoMunicipio([
      {
        mes: "2013-12",
        periodo: 'dez;2013 "a"',
        veiculos: 1,
        variacaoAbsoluta: null,
        variacaoPercentual: null,
      },
    ]);
    expect(linhasCsv(csv)[1]).toBe('"dez;2013 ""a""";1;;');
  });

  it("CSV respeita a ordem ativa (Veículos desc)", () => {
    const linhas = ordenarLinhasHistoricoMunicipio(baseHistorico(), {
      coluna: "veiculos",
      crescente: false,
    });
    const l = linhasCsv(csvHistoricoMunicipio(linhas));
    expect(l.slice(1)).toEqual([
      "2014-12;120;20;20,0",
      "2013-12;100;;",
      "2015-12;90;-30;-25,0",
      "2016-12;;;",
    ]);
  });
});

describe("ordenarLinhasHistoricoMunicipio", () => {
  it("período cronológico asc (padrão) e desc", () => {
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(baseHistorico(), {
          coluna: "periodo",
          crescente: true,
        }),
      ),
    ).toEqual(["2013-12", "2014-12", "2015-12", "2016-12"]);
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(baseHistorico(), {
          coluna: "periodo",
          crescente: false,
        }),
      ),
    ).toEqual(["2016-12", "2015-12", "2014-12", "2013-12"]);
  });

  it("veículos desc e asc (nulls no fim)", () => {
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(baseHistorico(), {
          coluna: "veiculos",
          crescente: false,
        }),
      ),
    ).toEqual(["2014-12", "2013-12", "2015-12", "2016-12"]);
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(baseHistorico(), {
          coluna: "veiculos",
          crescente: true,
        }),
      ),
    ).toEqual(["2015-12", "2013-12", "2014-12", "2016-12"]);
  });

  it("variação absoluta desc e asc (primeira linha sem anterior no fim)", () => {
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(baseHistorico(), {
          coluna: "variacaoAbsoluta",
          crescente: false,
        }),
      ),
    ).toEqual(["2014-12", "2015-12", "2013-12", "2016-12"]);
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(baseHistorico(), {
          coluna: "variacaoAbsoluta",
          crescente: true,
        }),
      ),
    ).toEqual(["2015-12", "2014-12", "2013-12", "2016-12"]);
  });

  it("variação % desc e asc (nulls no fim)", () => {
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(baseHistorico(), {
          coluna: "variacaoPercentual",
          crescente: false,
        }),
      ),
    ).toEqual(["2014-12", "2015-12", "2013-12", "2016-12"]);
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(baseHistorico(), {
          coluna: "variacaoPercentual",
          crescente: true,
        }),
      ),
    ).toEqual(["2015-12", "2014-12", "2013-12", "2016-12"]);
  });

  it("desempate determinístico por mês (empate em veículos)", () => {
    const empate: LinhaHistoricoMunCsv[] = [
      {
        mes: "2015-12",
        periodo: "2015",
        veiculos: 50,
        variacaoAbsoluta: 5,
        variacaoPercentual: 10,
      },
      {
        mes: "2013-12",
        periodo: "2013",
        veiculos: 50,
        variacaoAbsoluta: null,
        variacaoPercentual: null,
      },
      {
        mes: "2014-12",
        periodo: "2014",
        veiculos: 50,
        variacaoAbsoluta: 0,
        variacaoPercentual: 0,
      },
    ];
    expect(
      meses(
        ordenarLinhasHistoricoMunicipio(empate, {
          coluna: "veiculos",
          crescente: false,
        }),
      ),
    ).toEqual(["2013-12", "2014-12", "2015-12"]);
  });

  it("não altera a lista original", () => {
    const lista = baseHistorico();
    const copia = lista.map((l) => l.mes);
    ordenarLinhasHistoricoMunicipio(lista, {
      coluna: "veiculos",
      crescente: false,
    });
    expect(lista.map((l) => l.mes)).toEqual(copia);
  });
});

describe("proximaOrdemHistoricoMunicipio", () => {
  it("1º clique numérico: desc; novo clique inverte", () => {
    const a = proximaOrdemHistoricoMunicipio(
      ORDEM_PADRAO_HISTORICO_MUNICIPIO,
      "veiculos",
    );
    expect(a).toEqual({ coluna: "veiculos", crescente: false });
    expect(proximaOrdemHistoricoMunicipio(a, "veiculos")).toEqual({
      coluna: "veiculos",
      crescente: true,
    });
  });

  it("1º clique em Período: cronológico; novo clique inverte", () => {
    const deVeiculos = { coluna: "veiculos" as const, crescente: false };
    const a = proximaOrdemHistoricoMunicipio(deVeiculos, "periodo");
    expect(a).toEqual({ coluna: "periodo", crescente: true });
    expect(proximaOrdemHistoricoMunicipio(a, "periodo")).toEqual({
      coluna: "periodo",
      crescente: false,
    });
  });

  it("trocar de coluna reinicia a direção padrão", () => {
    const pctAsc = { coluna: "variacaoPercentual" as const, crescente: true };
    expect(proximaOrdemHistoricoMunicipio(pctAsc, "variacaoAbsoluta")).toEqual({
      coluna: "variacaoAbsoluta",
      crescente: false,
    });
  });
});

describe("ehColunaOrdemHistoricoMun / direcaoInicialOrdemHistoricoMun", () => {
  it("reconhece colunas válidas", () => {
    expect(ehColunaOrdemHistoricoMun("periodo")).toBe(true);
    expect(ehColunaOrdemHistoricoMun("veiculos")).toBe(true);
    expect(ehColunaOrdemHistoricoMun("variacaoAbsoluta")).toBe(true);
    expect(ehColunaOrdemHistoricoMun("variacaoPercentual")).toBe(true);
    expect(ehColunaOrdemHistoricoMun("xyz")).toBe(false);
  });

  it("direção inicial: período asc, numérico desc", () => {
    expect(direcaoInicialOrdemHistoricoMun("periodo")).toBe(true);
    expect(direcaoInicialOrdemHistoricoMun("veiculos")).toBe(false);
    expect(direcaoInicialOrdemHistoricoMun("variacaoAbsoluta")).toBe(false);
    expect(direcaoInicialOrdemHistoricoMun("variacaoPercentual")).toBe(false);
  });
});
