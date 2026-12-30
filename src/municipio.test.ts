import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import type { Dados } from "./dados";
import {
  LIMITE_TIPOS_TABELA_MUNICIPIO,
  ROTULO_RECOLHER_TIPOS,
  rotuloMostrarTodosTipos,
} from "./municipio-composicao";
import {
  csvTiposMunicipio,
  direcaoInicialOrdemTiposMun,
  ehColunaOrdemTiposMun,
  hrefPosicaoRankingMunicipio,
  linhasTiposMunicipio,
  nomeArquivoCsvTiposMunicipio,
  ORDEM_PADRAO_TIPOS_MUNICIPIO,
  ordenarLinhasTiposMunicipio,
  proximaOrdemTiposMunicipio,
  tabelaTiposMunicipioHtml,
  type LinhaTipoMunCsv,
} from "./municipio";
import { lerEstadoRankingMunicipios } from "./ranking-municipios";
import { ordenarTipos } from "./selecao";

describe("hrefPosicaoRankingMunicipio", () => {
  const indicadores = ["total", "por-mil", "automoveis-por-mil"] as const;

  it("round-trip com UF e no Brasil, com pop: 0", () => {
    for (const indicador of indicadores) {
      for (const uf of ["SP", null] as const) {
        const href = hrefPosicaoRankingMunicipio(indicador, uf);
        const estado = lerEstadoRankingMunicipios(href);
        expect(estado).toEqual({
          indicador,
          tipo: "TOTAL",
          regiao: null,
          uf,
          pop: 0,
          porte: "",
          ordem: { coluna: "valor", crescente: false },
          q: "",
        });
      }
    }
  });

  it("normaliza UF para maiúsculas no round-trip", () => {
    const href = hrefPosicaoRankingMunicipio("por-mil", "pr");
    expect(lerEstadoRankingMunicipios(href).uf).toBe("PR");
  });
});

const dadosTipos = {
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
  },
  frota: {
    mes: "2026-01",
    colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"],
    municipios: {
      "3550308": [500, 300, 150, 50],
    },
  },
} as unknown as Dados;

const linhasCsv = (csv: string) => csv.slice(1).trimEnd().split("\r\n");

const baseTipos = (): LinhaTipoMunCsv[] =>
  linhasTiposMunicipio(
    dadosTipos,
    "3550308",
    ordenarTipos(dadosTipos.meta.tipos),
  );

const nomes = (linhas: readonly LinhaTipoMunCsv[]) =>
  linhas.map((l) => l.rotulo);

describe("CSV das tabelas de #/municipio", () => {
  it("tipos: cabeçalho, ordem padrão, valores formatados e nome do arquivo", () => {
    const linhas = ordenarLinhasTiposMunicipio(
      baseTipos(),
      ORDEM_PADRAO_TIPOS_MUNICIPIO,
    );
    const csv = csvTiposMunicipio(linhas);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasCsv(csv);
    expect(l[0]).toBe("Tipo;Quantidade;% do total;Por 1.000 hab.");
    expect(l[1]).toBe("Automóvel;300;60,0;300,0");
    expect(l[2]).toBe("Motocicleta;150;30,0;150,0");
    expect(l[3]).toBe("Caminhão;50;10,0;50,0");
    expect(l).toHaveLength(4);
    expect(nomeArquivoCsvTiposMunicipio("sao-paulo", "SP")).toBe(
      "quantos-carros-sao-paulo-sp-tipos.csv",
    );
  });

  it("tipos: escapa células com aspas e ponto e vírgula", () => {
    const csv = csvTiposMunicipio([
      {
        coluna: "X",
        rotulo: 'Tipo "especial";raro',
        qtd: 10,
        pct: 12.5,
        porMil: null,
      },
    ]);
    expect(linhasCsv(csv)[1]).toBe('"Tipo ""especial"";raro";10;12,5;');
  });

  it("tipos: CSV respeita a ordem ativa (Tipo A–Z)", () => {
    const linhas = ordenarLinhasTiposMunicipio(baseTipos(), {
      coluna: "tipo",
      crescente: true,
    });
    const l = linhasCsv(csvTiposMunicipio(linhas));
    expect(l.slice(1)).toEqual([
      "Automóvel;300;60,0;300,0",
      "Caminhão;50;10,0;50,0",
      "Motocicleta;150;30,0;150,0",
    ]);
  });
});

describe("ordenarLinhasTiposMunicipio", () => {
  it("quantidade desc (padrão) e asc", () => {
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(baseTipos(), {
          coluna: "qtd",
          crescente: false,
        }),
      ),
    ).toEqual(["Automóvel", "Motocicleta", "Caminhão"]);
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(baseTipos(), {
          coluna: "qtd",
          crescente: true,
        }),
      ),
    ).toEqual(["Caminhão", "Motocicleta", "Automóvel"]);
  });

  it("% do total desc e asc", () => {
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(baseTipos(), {
          coluna: "pct",
          crescente: false,
        }),
      ),
    ).toEqual(["Automóvel", "Motocicleta", "Caminhão"]);
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(baseTipos(), {
          coluna: "pct",
          crescente: true,
        }),
      ),
    ).toEqual(["Caminhão", "Motocicleta", "Automóvel"]);
  });

  it("por 1.000 hab. desc e asc", () => {
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(baseTipos(), {
          coluna: "porMil",
          crescente: false,
        }),
      ),
    ).toEqual(["Automóvel", "Motocicleta", "Caminhão"]);
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(baseTipos(), {
          coluna: "porMil",
          crescente: true,
        }),
      ),
    ).toEqual(["Caminhão", "Motocicleta", "Automóvel"]);
  });

  it("Tipo A–Z e Z–A", () => {
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(baseTipos(), {
          coluna: "tipo",
          crescente: true,
        }),
      ),
    ).toEqual(["Automóvel", "Caminhão", "Motocicleta"]);
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(baseTipos(), {
          coluna: "tipo",
          crescente: false,
        }),
      ),
    ).toEqual(["Motocicleta", "Caminhão", "Automóvel"]);
  });

  it("desempate determinístico por rótulo A–Z (empate em qtd)", () => {
    const empate: LinhaTipoMunCsv[] = [
      { coluna: "B", rotulo: "Beta", qtd: 10, pct: 50, porMil: 10 },
      { coluna: "A", rotulo: "Alfa", qtd: 10, pct: 50, porMil: 10 },
      { coluna: "C", rotulo: "Gama", qtd: 10, pct: 50, porMil: 10 },
    ];
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(empate, {
          coluna: "qtd",
          crescente: false,
        }),
      ),
    ).toEqual(["Alfa", "Beta", "Gama"]);
  });

  it("nulls de pct / porMil ficam no fim em qualquer direção", () => {
    const comNull: LinhaTipoMunCsv[] = [
      { coluna: "A", rotulo: "Com", qtd: 1, pct: 10, porMil: 5 },
      { coluna: "B", rotulo: "Sem", qtd: 2, pct: null, porMil: null },
      { coluna: "C", rotulo: "Meio", qtd: 3, pct: 20, porMil: 8 },
    ];
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(comNull, {
          coluna: "pct",
          crescente: false,
        }),
      ),
    ).toEqual(["Meio", "Com", "Sem"]);
    expect(
      nomes(
        ordenarLinhasTiposMunicipio(comNull, {
          coluna: "porMil",
          crescente: true,
        }),
      ),
    ).toEqual(["Com", "Meio", "Sem"]);
  });

  it("não altera a lista original", () => {
    const lista = baseTipos();
    const copia = lista.map((l) => l.coluna);
    ordenarLinhasTiposMunicipio(lista, { coluna: "tipo", crescente: true });
    expect(lista.map((l) => l.coluna)).toEqual(copia);
  });
});

describe("proximaOrdemTiposMunicipio", () => {
  it("1º clique numérico: desc; novo clique inverte", () => {
    const a = proximaOrdemTiposMunicipio(ORDEM_PADRAO_TIPOS_MUNICIPIO, "pct");
    expect(a).toEqual({ coluna: "pct", crescente: false });
    expect(proximaOrdemTiposMunicipio(a, "pct")).toEqual({
      coluna: "pct",
      crescente: true,
    });
  });

  it("1º clique em Tipo: A–Z; novo clique inverte", () => {
    const a = proximaOrdemTiposMunicipio(ORDEM_PADRAO_TIPOS_MUNICIPIO, "tipo");
    expect(a).toEqual({ coluna: "tipo", crescente: true });
    expect(proximaOrdemTiposMunicipio(a, "tipo")).toEqual({
      coluna: "tipo",
      crescente: false,
    });
  });

  it("trocar de coluna reinicia a direção padrão", () => {
    const tipoAsc = { coluna: "tipo" as const, crescente: true };
    expect(proximaOrdemTiposMunicipio(tipoAsc, "qtd")).toEqual({
      coluna: "qtd",
      crescente: false,
    });
  });
});

describe("ehColunaOrdemTiposMun / direcaoInicialOrdemTiposMun", () => {
  it("reconhece colunas válidas", () => {
    expect(ehColunaOrdemTiposMun("qtd")).toBe(true);
    expect(ehColunaOrdemTiposMun("tipo")).toBe(true);
    expect(ehColunaOrdemTiposMun("xyz")).toBe(false);
  });

  it("direção inicial: numérico desc, tipo asc", () => {
    expect(direcaoInicialOrdemTiposMun("qtd")).toBe(false);
    expect(direcaoInicialOrdemTiposMun("pct")).toBe(false);
    expect(direcaoInicialOrdemTiposMun("porMil")).toBe(false);
    expect(direcaoInicialOrdemTiposMun("tipo")).toBe(true);
  });
});

describe("tabelaTiposMunicipioHtml (divulgação progressiva)", () => {
  const muitosTipos = (): LinhaTipoMunCsv[] =>
    Array.from({ length: 21 }, (_, i) => ({
      coluna: `T${i}`,
      rotulo: `Tipo ${i + 1}`,
      qtd: 21 - i,
      pct: ((21 - i) / 231) * 100,
      porMil: 21 - i,
    }));

  it("recolhida: marca cauda, botão Mostrar todos e aria-expanded=false", () => {
    const html = tabelaTiposMunicipioHtml(
      muitosTipos(),
      ORDEM_PADRAO_TIPOS_MUNICIPIO,
      231,
      1000,
      "SP",
    );
    expect(html).toContain('data-mun-tipos-expandido="false"');
    expect(html).toContain("mun-tabela-tipos");
    expect(html).toContain('class="mun-tipo-extra"');
    expect(html.match(/mun-tipo-extra/g)?.length).toBe(
      21 - LIMITE_TIPOS_TABELA_MUNICIPIO,
    );
    expect(html).toContain(rotuloMostrarTodosTipos(21));
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("data-mun-tipos-mais");
    expect(html).toContain('data-mun-tipos-total="21"');
    expect(html).not.toContain(ROTULO_RECOLHER_TIPOS);
    // Todas as 21 linhas estão no HTML (print / expand via CSS).
    expect(html.match(/<tr(?:\s[^>]*)?>/g)?.length).toBe(23); // thead + 21 + tfoot
  });

  it("expandida: botão Recolher e aria-expanded=true", () => {
    const html = tabelaTiposMunicipioHtml(
      muitosTipos(),
      ORDEM_PADRAO_TIPOS_MUNICIPIO,
      231,
      1000,
      "SP",
      true,
    );
    expect(html).toContain('data-mun-tipos-expandido="true"');
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain(ROTULO_RECOLHER_TIPOS);
    expect(html).not.toContain(rotuloMostrarTodosTipos(21));
    expect(html.match(/mun-tipo-extra/g)?.length).toBe(
      21 - LIMITE_TIPOS_TABELA_MUNICIPIO,
    );
  });

  it("sem botão quando a lista cabe no limite", () => {
    const html = tabelaTiposMunicipioHtml(
      baseTipos(),
      ORDEM_PADRAO_TIPOS_MUNICIPIO,
      500,
      1000,
      "SP",
    );
    expect(html).toContain("mun-tabela-tipos");
    expect(html).not.toContain("data-mun-tipos-mais");
    expect(html).not.toContain("mun-tipo-extra");
    expect(html).toContain('data-mun-tipos-expandido="false"');
  });
});
