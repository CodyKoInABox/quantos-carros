import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import type { Frota, Meta, Municipios } from "./dados";
import type { MetaDim, NacionalDim } from "./dim";
import {
  ESTADO_PESQUISA_PADRAO,
  NOTA_PLANILHAS_SEPARADAS,
  calcularComparativoPesquisa,
  calcularResultadoPesquisa,
  type DadosPesquisaExtras,
  type EstadoPesquisa,
} from "./pesquisa";
import {
  ATTR_CSV_PESQUISA,
  FONTE_CSV_PESQUISA,
  botaoExportarCsvPesquisa,
  campoCsvRanking,
  contagemLinhasCsvPesquisa,
  csvResultadoPesquisa,
  nomeArquivoCsvPesquisa,
  podeExportarCsvPesquisa,
  protegerFormulaCsv,
} from "./pesquisa-csv";

const MES = "2026-10";

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
];

const ufs = { SP: "São Paulo", MG: "Minas Gerais", PR: "Paraná" };

const meta = {
  ufs,
  populacao: { ano: 2026 },
  tipos,
} as unknown as Meta;

const municipios = {
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
  "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
  "4106902": { nome: "Curitiba", uf: "PR", populacao: 400 },
} as unknown as Municipios;

const frota = {
  mes: MES,
  colunas: ["TOTAL", "AUTOMOVEL"],
  municipios: {
    "3550308": [600, 400],
    "3509502": [200, 100],
    "4106902": [250, 180],
  },
} as unknown as Frota;

const metaDim = {
  dimensoes: {
    cor: {
      categorias: [
        { slug: "preta", rotulo: "Preta", indices: [0] },
        { slug: "vermelha", rotulo: "Vermelha", indices: [1] },
      ],
    },
  },
} as unknown as MetaDim;

const nacional = {
  ufs: {
    SP: { cor: [10, 15], total: 1000 },
    MG: { cor: [5, 8], total: 400 },
    PR: { cor: [3, 4], total: 300 },
  },
  brasil: { cor: [18, 27], total: 1700 },
} as unknown as NacionalDim;

const extrasDim: DadosPesquisaExtras = {
  metaDim,
  nacional,
  ufDim: null,
  ufDimComparar: null,
  mapas: {},
  indice: null,
  arquivoMarca: null,
  geo: null,
};

const extrasVazio: DadosPesquisaExtras = {
  metaDim: null,
  nacional: null,
  ufDim: null,
  ufDimComparar: null,
  mapas: {},
  indice: null,
  arquivoMarca: null,
  geo: null,
};

const linhasDe = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

describe("protegerFormulaCsv / campoCsvRanking (reexportados)", () => {
  it("protege = + - @ e escapa no estilo RFC 4180", () => {
    expect(protegerFormulaCsv("=1+1")).toBe("'=1+1");
    expect(protegerFormulaCsv("+cmd")).toBe("'+cmd");
    expect(protegerFormulaCsv("-2+2")).toBe("'-2+2");
    expect(protegerFormulaCsv("@SUM")).toBe("'@SUM");
    expect(protegerFormulaCsv("São Paulo")).toBe("São Paulo");
    expect(protegerFormulaCsv("-12,5")).toBe("-12,5");
    expect(protegerFormulaCsv(-3)).toBe(-3);
    expect(campoCsvRanking("a;b")).toBe('"a;b"');
    expect(campoCsvRanking('=diz "oi"')).toBe('"\'=diz ""oi"""');
    expect(campoCsvRanking(12)).toBe("12");
    expect(campoCsvRanking(-3)).toBe("-3");
  });
});

describe("csvResultadoPesquisa", () => {
  it("gera BOM UTF-8, separador ; e CRLF", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      tipo: "AUTOMOVEL",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    const csv = csvResultadoPesquisa(e, r, "São Paulo (SP)", { mes: MES });
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("\r\n");
    expect(csv).toContain(";");
    expect(csv).not.toMatch(/(?<!\r)\n/);
  });

  it("exporta ranking com colunas claras e fonte SENATRAN/IBGE", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "brasil" },
      tipo: "AUTOMOVEL",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(r.modo).toBe("unico");
    if (r.modo !== "unico") return;
    expect(r.ranking.length).toBeGreaterThan(0);
    const csv = csvResultadoPesquisa(e, r, "Brasil", { mes: MES });
    const cab = linhasDe(csv)[0];
    expect(cab).toBe(
      "Posicao;Item;Localidade;Quantidade;Participacao_Pct;Por_1000_Hab;Criterio;Valor;Fonte;Mes_Referencia",
    );
    expect(csv).toContain(FONTE_CSV_PESQUISA);
    expect(csv).toContain(MES);
    expect(csv).toContain("São Paulo");
  });

  it("protege nomes que começam com fórmula no ranking", () => {
    const csv = csvResultadoPesquisa(
      ESTADO_PESQUISA_PADRAO,
      {
        modo: "unico",
        kpi: {
          criterio: { id: "cor", rotulo: "Cor: Preta", valor: "preta" },
          total: 10,
          frotaLocal: 100,
          pct: 10,
          porMil: 1,
          populacao: 1000,
        },
        ranking: [
          {
            chave: "x",
            nome: "=CMD|'/C calc",
            uf: "SP",
            qtd: 10,
            pct: 10,
            porMil: 1,
            hash: "#/estado/SP",
          },
        ],
        tipoRanking: "municipio",
      },
      "Brasil",
      { mes: MES },
    );
    expect(csv).toContain("'=CMD|'/C calc");
    expect(linhasDe(csv)[1]).toMatch(/^1;'/);
  });

  it("exporta KPIs múltiplos com nota de bases separadas", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      tipo: "AUTOMOVEL",
      cor: "preta",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasDim,
    );
    expect(r.modo).toBe("multiplo");
    const csv = csvResultadoPesquisa(e, r, "São Paulo (SP)", { mes: MES });
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    expect(csv).toContain("Posicao;Item;Localidade;Quantidade");
    expect(csv).toContain(FONTE_CSV_PESQUISA);
    expect(csv).toContain(NOTA_PLANILHAS_SEPARADAS);
    expect(csv).toContain("bases separadas");
    expect(csv).not.toContain("planilhas separadas");
  });

  it("exporta placar A↔B com proteção e fonte", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "uf", uf: "MG" },
      tipo: "AUTOMOVEL",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    const cmp = calcularComparativoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    const csv = csvResultadoPesquisa(e, r, "São Paulo (SP)", {
      comparativo: cmp,
      rotuloComparar: "Minas Gerais (MG)",
      mes: MES,
    });
    expect(linhasDe(csv)[0]).toContain("Localidade_A");
    expect(csv).toContain(FONTE_CSV_PESQUISA);
    expect(csv).toContain("São Paulo (SP)");
    expect(csv).toContain("Minas Gerais (MG)");
  });
});

describe("nomeArquivoCsvPesquisa", () => {
  it("gera slug amigável quantos-carros-pesquisa-cor-preta-sp.csv", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      cor: "preta",
    };
    expect(nomeArquivoCsvPesquisa(e)).toBe(
      "quantos-carros-pesquisa-cor-preta-sp.csv",
    );
  });

  it("inclui mês e comparação quando presentes", () => {
    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "uf", uf: "SP" },
      comparar: { tipo: "uf", uf: "MG" },
      tipo: "AUTOMOVEL",
    };
    expect(nomeArquivoCsvPesquisa(e, MES)).toBe(
      "quantos-carros-pesquisa-2026-10-tipo-automovel-sp-vs-mg.csv",
    );
  });
});

describe("botão Exportar CSV na #/pesquisa", () => {
  it("rótulo, data-pq-csv, data-baixar-csv e classes rm-csv", () => {
    const html = botaoExportarCsvPesquisa({
      ariaLabel: "Exportar CSV do resultado da pesquisa",
    });
    expect(html).toContain("Exportar CSV");
    expect(html).toContain(ATTR_CSV_PESQUISA);
    expect(html).toContain("data-baixar-csv");
    expect(html).toContain("rm-csv");
    expect(html).toContain("baixar-csv");
    expect(html).toContain('class="cmp-link-cidade rm-csv baixar-csv"');
    expect(html).toContain(
      'aria-label="Exportar CSV do resultado da pesquisa"',
    );
  });

  it("importa CSS de descoberta moderno dedicado", () => {
    const fonte = readFileSync(
      new URL("./pesquisa-csv.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./pesquisa-descoberta-moderno.css"');
  });

  it("podeExportarCsvPesquisa e contagem", () => {
    expect(podeExportarCsvPesquisa({ modo: "vazio" })).toBe(false);
    expect(contagemLinhasCsvPesquisa({ modo: "vazio" })).toBe(0);

    const e: EstadoPesquisa = {
      ...ESTADO_PESQUISA_PADRAO,
      local: { tipo: "brasil" },
      tipo: "AUTOMOVEL",
    };
    const r = calcularResultadoPesquisa(
      e,
      { meta, municipios, frota },
      extrasVazio,
    );
    expect(podeExportarCsvPesquisa(r)).toBe(true);
    expect(contagemLinhasCsvPesquisa(r)).toBeGreaterThan(0);
  });

  it("pagina-pesquisa usa o módulo e não duplica Copiar link / Compartilhar", () => {
    const src = readFileSync(
      new URL("./pagina-pesquisa.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain('from "./pesquisa-csv"');
    expect(src).toContain("botaoExportarCsvPesquisa");
    expect(src).toContain("baixarCsvPesquisa");
    expect(src).toContain("podeExportarCsvPesquisa");
    expect(src).toContain("data-pq-copiar-consulta");
    // Um único botão de compartilhar/copiar link da consulta (sem duplicar).
    expect(src.match(/data-pq-copiar-consulta/g)?.length).toBe(2); // HTML + listener
    expect(src).not.toMatch(/botaoCopiarLink\(\).*botaoCopiarLink\(\)/s);
  });

  it("CSS: .rm-csv ≥44px, contraste via variáveis e oculto em @media print", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toMatch(/button\.rm-csv\s*\{[^}]*min-height:\s*44px/s);
    expect(css).toMatch(/button\.rm-csv\s*\{[^}]*color:\s*var\(--cor-link\)/s);
    expect(css).toMatch(
      /button\.rm-csv\s*\{[^}]*background:\s*var\(--cor-fundo\)/s,
    );
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toMatch(/button\.rm-csv/);
    expect(print).toMatch(/\.pq-acoes/);
    expect(print).toMatch(/\.baixar-csv/);
  });
});
