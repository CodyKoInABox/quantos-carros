import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import type { Dados } from "./dados";
import {
  botaoExportarCsvRanking,
  campoCsvRanking,
  csvRankingEstados,
  csvRankingMM,
  csvRankingMunicipios,
  gerarCsvRanking,
  nomeArquivoCsv,
  nomeArquivoCsvEstados,
  nomeArquivoCsvMM,
  protegerFormulaCsv,
} from "./ranking-csv";
import {
  ESTADO_PADRAO as ESTADO_ESTADOS_PADRAO,
  filtrarLinhasRankingEstados,
  montarRankingEstados,
} from "./ranking-estados";
import type { EstadoRankingEstados } from "./ranking-estados";
import {
  ESTADO_PADRAO as ESTADO_MUN_PADRAO,
  filtrarLinhasRanking,
  montarRankingMunicipios,
} from "./ranking-municipios";
import type { EstadoRankingMunicipios } from "./ranking-municipios";
import {
  ESTADO_MM_PADRAO,
  filtrarLinhasRankingMM,
  montarRankingMM,
} from "./ranking-mm";
import type { EstadoRankingMM, ItemRankingMM } from "./ranking-mm";

const MES = "2026-10";

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      RJ: "Rio de Janeiro",
      PR: "Paraná",
      AC: "Acre",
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
    "1200401": { nome: "Rio Branco", uf: "AC", populacao: 200 },
  },
  frota: {
    mes: MES,
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
    municipios: {
      "3550308": [600, 400, 150],
      "3509502": [200, 100, 80],
      "3304557": [300, 200, 90],
      "4106902": [250, 180, 40],
      "1200401": [50, 20, 25],
    },
  },
} as unknown as Dados;

const linhasDe = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

const estadoEstados = (
  p: Partial<EstadoRankingEstados> = {},
): EstadoRankingEstados => ({
  ...ESTADO_ESTADOS_PADRAO,
  ...p,
});

const estadoMun = (
  p: Partial<EstadoRankingMunicipios> = {},
): EstadoRankingMunicipios => ({
  ...ESTADO_MUN_PADRAO,
  ...p,
});

const estadoMM = (p: Partial<EstadoRankingMM> = {}): EstadoRankingMM => ({
  ...ESTADO_MM_PADRAO,
  tipo: "marcas",
  ...p,
});

describe("protegerFormulaCsv / campoCsvRanking", () => {
  it("protege strings que começam com = + - @ e não altera números", () => {
    expect(protegerFormulaCsv("=1+1")).toBe("'=1+1");
    expect(protegerFormulaCsv("+cmd")).toBe("'+cmd");
    expect(protegerFormulaCsv("-2+2")).toBe("'-2+2");
    expect(protegerFormulaCsv("@SUM")).toBe("'@SUM");
    expect(protegerFormulaCsv("São Paulo")).toBe("São Paulo");
    expect(protegerFormulaCsv(42)).toBe(42);
    expect(protegerFormulaCsv(-7)).toBe(-7);
    expect(protegerFormulaCsv("-12,3")).toBe("-12,3");
    expect(protegerFormulaCsv(null)).toBe(null);
    expect(protegerFormulaCsv(undefined)).toBe(undefined);
  });

  it("escapa vírgulas/aspas/quebras e aplica sanitização", () => {
    expect(campoCsvRanking("a;b")).toBe('"a;b"');
    expect(campoCsvRanking('diz "oi"')).toBe('"diz ""oi"""');
    expect(campoCsvRanking("x\ny")).toBe('"x\ny"');
    // Aspas simples não exigem aspas RFC; o prefixo `'` já neutraliza a fórmula.
    expect(campoCsvRanking("=CMD|' '/C calc")).toBe("'=CMD|' '/C calc");
    expect(campoCsvRanking('=diz "oi"')).toBe('"\'=diz ""oi"""');
    expect(campoCsvRanking(12)).toBe("12");
    expect(campoCsvRanking(-3)).toBe("-3");
  });
});

describe("gerarCsvRanking", () => {
  it("gera BOM UTF-8, separador ; e CRLF", () => {
    const csv = gerarCsvRanking(
      ["Posicao", "Estado"],
      [
        [1, "São Paulo"],
        [2, "a;b"],
      ],
    );
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toBe(BOM_UTF8 + 'Posicao;Estado\r\n1;São Paulo\r\n2;"a;b"\r\n');
  });
});

describe("botaoExportarCsvRanking", () => {
  it("rótulo Exportar CSV, aria-label, data-baixar-csv e disabled", () => {
    const html = botaoExportarCsvRanking({
      dataAttr: "data-re-csv",
      desabilitado: true,
      contagem: " (3 estados)",
      ariaLabel: "Exportar CSV da lista de estados",
    });
    expect(html).toContain("Exportar CSV");
    expect(html).toContain("data-re-csv");
    expect(html).toContain("data-baixar-csv");
    expect(html).toContain('aria-label="Exportar CSV da lista de estados"');
    expect(html).toContain("disabled");
    expect(html).toContain("baixar-csv");
    expect(html).toContain("(3 estados)");
  });
});

describe("csvRankingEstados", () => {
  it("cabeçalhos, Mes_Referencia, BOM e ordem filtrada", () => {
    const e = estadoEstados({ indicador: "por-mil", regiao: "sudeste" });
    const r = montarRankingEstados(dados, e);
    const csv = csvRankingEstados(r, e, [], MES);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(
      "Posicao;UF;Estado;Regiao;Municipios;Populacao;Frota;Participacao_Pct;Por_1000_Hab;Mes_Referencia",
    );
    expect(l.length).toBe(r.linhas.length + 1);
    expect(l[1]!.endsWith(";" + MES)).toBe(true);
    expect(l[1]!.startsWith(String(r.linhas[0]!.posicao) + ";")).toBe(true);

    const filtradas = filtrarLinhasRankingEstados(r.linhas, "paulo");
    expect(filtradas.length).toBeGreaterThan(0);
    const csvFiltro = csvRankingEstados(
      { linhas: filtradas, semValor: [] },
      { ...e, q: "paulo" },
      [],
      MES,
    );
    const lf = linhasDe(csvFiltro);
    expect(lf.length).toBe(filtradas.length + 1);
    expect(lf.some((x) => x.includes("São Paulo"))).toBe(true);
  });

  it("sanitiza nome de estado perigoso", () => {
    const e = estadoEstados();
    const r = montarRankingEstados(dados, e);
    const linhas = r.linhas.map((x, i) =>
      i === 0 ? { ...x, nome: "=1+2" } : x,
    );
    const csv = csvRankingEstados({ linhas, semValor: [] }, e, [], MES);
    expect(linhasDe(csv)[1]).toContain("'=1+2");
  });

  it("nome do arquivo com mês e filtros", () => {
    expect(nomeArquivoCsvEstados(estadoEstados(), MES)).toBe(
      "quantos-carros-ranking-estados-2026-10.csv",
    );
    expect(
      nomeArquivoCsvEstados(
        estadoEstados({ indicador: "por-mil", regiao: "sul" }),
        MES,
      ),
    ).toBe("quantos-carros-ranking-estados-2026-10-por-mil-sul.csv");
    expect(
      nomeArquivoCsvEstados(estadoEstados({ q: "  São Paulo  " }), MES),
    ).toBe("quantos-carros-ranking-estados-2026-10-sao-paulo.csv");
  });
});

describe("csvRankingMunicipios", () => {
  it("cabeçalhos, filtro e ordenação ativos", () => {
    const e = estadoMun({ uf: "SP", indicador: "por-mil" });
    const r = montarRankingMunicipios(dados, e);
    const csv = csvRankingMunicipios(r, e, [], MES);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(
      "Posicao;Codigo_IBGE;Municipio;UF;Populacao;Frota;Por_1000_Hab;Mes_Referencia",
    );
    for (const linha of l.slice(1)) expect(linha).toContain(";SP;");

    const filtradas = filtrarLinhasRanking(r.linhas, { consulta: "campinas" });
    const csvF = csvRankingMunicipios(
      { linhas: filtradas, semValor: [] },
      { ...e, q: "campinas" },
      [],
      MES,
    );
    expect(linhasDe(csvF)).toHaveLength(2);
    expect(linhasDe(csvF)[1]).toContain("Campinas");
  });

  it("nome do arquivo descritivo", () => {
    expect(nomeArquivoCsv(estadoMun(), MES)).toBe(
      "quantos-carros-ranking-municipios-2026-10.csv",
    );
    expect(nomeArquivoCsv(estadoMun({ uf: "AC", q: "Rio Branco" }), MES)).toBe(
      "quantos-carros-ranking-municipios-2026-10-ac-rio-branco.csv",
    );
  });
});

describe("csvRankingMM (marcas e modelos)", () => {
  const itens: ItemRankingMM[] = [
    { id: 0, nome: "Volkswagen", chave: "volkswagen", qtd: 500 },
    { id: 1, nome: '=HYPERLINK("x")', chave: "evil", qtd: 200 },
    { id: 2, nome: "Fiat", chave: "fiat", qtd: 300 },
  ];

  it("marcas: colunas, participação, sanitização e nome de arquivo", () => {
    const e = estadoMM({ tipo: "marcas" });
    const { linhas } = montarRankingMM(itens, e, null, "marcas");
    const csv = csvRankingMM(linhas, "marcas", false, {
      mes: MES,
      totalFrota: 1000,
    });
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe("Posicao;Marca;Frota;Participacao_Pct;Mes_Referencia");
    expect(l[1]).toBe("1;Volkswagen;500;50,00;2026-10");
    expect(l.some((x) => x.includes("'=HYPERLINK"))).toBe(true);

    const filtradas = filtrarLinhasRankingMM(linhas, "fiat");
    expect(
      linhasDe(
        csvRankingMM(filtradas, "marcas", false, {
          mes: MES,
          totalFrota: 1000,
        }),
      ),
    ).toHaveLength(2);

    expect(nomeArquivoCsvMM(null, "marcas", e, MES)).toBe(
      "quantos-carros-ranking-marcas-2026-10-mais-comuns.csv",
    );
    expect(nomeArquivoCsvMM("SP", "marcas", e, MES)).toBe(
      "quantos-carros-ranking-marcas-2026-10-sp-mais-comuns.csv",
    );
  });

  it("modelos: cabeçalho Modelo e detalhes opcionais", () => {
    const modelos: ItemRankingMM[] = [
      { id: 0, nome: "VW Gol", chave: "volkswagen/gol", qtd: 100 },
      { id: 1, nome: "Fiat Uno", chave: "fiat/uno", qtd: 80 },
    ];
    const e = estadoMM({ tipo: "modelos" });
    const detalhes = {
      marcas: [],
      modelos: [
        { idade: 12.5, importados: 5, municipios: 100 },
        { idade: 20, importados: 0, municipios: 50 },
      ],
    };
    const { linhas } = montarRankingMM(modelos, e, detalhes, "modelos");
    const l = linhasDe(
      csvRankingMM(linhas, "modelos", true, { mes: MES, totalFrota: 200 }),
    );
    expect(l[0]).toBe(
      "Posicao;Modelo;Frota;Participacao_Pct;Idade_Media_Anos;Importados;Importados_Pct;Municipios;Mes_Referencia",
    );
    expect(l[1]).toContain("VW Gol");
    expect(nomeArquivoCsvMM(null, "modelos", e, MES)).toBe(
      "quantos-carros-ranking-modelos-2026-10-mais-comuns.csv",
    );
  });
});

describe("UI das páginas de ranking usa Exportar CSV", () => {
  it("estados, municípios e marcas/modelos", () => {
    const est = readFileSync(
      new URL("./pagina-ranking-estados.ts", import.meta.url),
      "utf8",
    );
    const mun = readFileSync(
      new URL("./pagina-ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    const vista = readFileSync(
      new URL("./ranking-mm-vista.ts", import.meta.url),
      "utf8",
    );
    for (const src of [est, mun, vista]) {
      expect(src).toContain("botaoExportarCsvRanking");
      expect(src).toContain('from "./ranking-csv"');
    }
    expect(est).toContain("data-re-csv");
    expect(mun).toContain("data-rm-csv");
    expect(vista).toContain("data-rmm-csv");
  });
});
