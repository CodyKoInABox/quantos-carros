import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLASSE_INFO_SELECAO_UX,
  escreverSelecao,
  lerSelecao,
  linkMapaVeiculo,
  metricaOuPadrao,
  metricaPctAplicavel,
  ordenarTipos,
  pctDaFrota,
  porMilHabitantes,
  prepararInfoSelecaoMapa,
  ROTULO_TIPO_TOTAL_MAPA,
  rotuloMetricaSelecao,
  rotuloOpcaoTipoMapa,
  slugTipo,
  valoresDaSelecao,
} from "./selecao";
import { limitesParaValores } from "./escala";
import { formatarPorMil } from "./format";

const fonteSelecao = readFileSync(
  new URL("./selecao.ts", import.meta.url),
  "utf8",
);

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "CAMINHAO TRATOR", rotulo: "Caminhão-trator" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "BONDE", rotulo: "Bonde" },
];

describe("ordenarTipos", () => {
  it("coloca os tipos mais relevantes primeiro e mantém os demais no fim", () => {
    expect(ordenarTipos(tipos).map((t) => t.coluna)).toEqual([
      "TOTAL",
      "AUTOMOVEL",
      "MOTOCICLETA",
      "CAMINHAO TRATOR",
      "BONDE",
    ]);
  });
});

describe("rotuloOpcaoTipoMapa (barra #tipo vs métrica Total)", () => {
  it("desambigua TOTAL como 'Todos os veículos', sem colidir com métrica Total", () => {
    expect(ROTULO_TIPO_TOTAL_MAPA).toBe("Todos os veículos");
    expect(ROTULO_TIPO_TOTAL_MAPA.toLowerCase()).not.toBe("total");
    expect(rotuloOpcaoTipoMapa({ coluna: "TOTAL", rotulo: "Total" })).toBe(
      ROTULO_TIPO_TOTAL_MAPA,
    );
    expect(rotuloOpcaoTipoMapa({ coluna: "TOTAL", rotulo: "TOTAL" })).toBe(
      "Todos os veículos",
    );
  });

  it("preserva o rótulo de meta.json para tipos específicos", () => {
    expect(
      rotuloOpcaoTipoMapa({ coluna: "AUTOMOVEL", rotulo: "Automóvel" }),
    ).toBe("Automóvel");
    expect(
      rotuloOpcaoTipoMapa({
        coluna: "CAMINHAO TRATOR",
        rotulo: "Caminhão-trator",
      }),
    ).toBe("Caminhão-trator");
  });

  it("main.ts monta #tipo com rotuloOpcaoTipoMapa (não t.rotulo cru)", () => {
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(main).toContain("rotuloOpcaoTipoMapa");
    expect(main).toMatch(
      /option value=.*\$\{escapar\(t\.coluna\)\}.*\$\{escapar\(rotuloOpcaoTipoMapa\(t\)\)\}/s,
    );
  });
});

describe("URL da seleção", () => {
  it("gera slugs sem acento e sem espaços", () => {
    expect(slugTipo("CAMINHAO TRATOR")).toBe("caminhao-trator");
    expect(slugTipo("MICRO-ONIBUS")).toBe("micro-onibus");
  });

  it("lê tipo e métrica da query", () => {
    expect(
      lerSelecao("?tipo=caminhao-trator&metrica=por-1000-habitantes", tipos),
    ).toEqual({
      tipo: "CAMINHAO TRATOR",
      metrica: "por1000",
      veiculo: null,
      dimensao: null,
    });
  });

  it("usa o padrão para valores ausentes ou desconhecidos", () => {
    expect(lerSelecao("", tipos)).toEqual({
      tipo: "TOTAL",
      metrica: "total",
      veiculo: null,
      dimensao: null,
    });
    expect(lerSelecao("?tipo=nave&metrica=xyz", tipos)).toEqual({
      tipo: "TOTAL",
      metrica: "total",
      veiculo: null,
      dimensao: null,
    });
  });

  it("escreve a query omitindo os valores padrão", () => {
    expect(
      escreverSelecao({
        tipo: "TOTAL",
        metrica: "total",
        veiculo: null,
        dimensao: null,
      }),
    ).toBe("");
    expect(
      escreverSelecao({
        tipo: "MOTOCICLETA",
        metrica: "total",
        veiculo: null,
        dimensao: null,
      }),
    ).toBe("?tipo=motocicleta");
    expect(
      escreverSelecao({
        tipo: "TOTAL",
        metrica: "por1000",
        veiculo: null,
        dimensao: null,
      }),
    ).toBe("?metrica=por-1000-habitantes");
  });

  it("lê e escreve metrica=pct com tipo específico", () => {
    const s = {
      tipo: "MOTOCICLETA",
      metrica: "pct" as const,
      veiculo: null,
      dimensao: null,
    };
    expect(escreverSelecao(s)).toBe("?tipo=motocicleta&metrica=pct");
    expect(lerSelecao("?tipo=motocicleta&metrica=pct", tipos)).toEqual(s);
    expect(lerSelecao("?tipo=automovel&metrica=pct", tipos)).toEqual({
      tipo: "AUTOMOVEL",
      metrica: "pct",
      veiculo: null,
      dimensao: null,
    });
  });

  it("omite metrica=pct e cai para total quando tipo=TOTAL", () => {
    expect(lerSelecao("?metrica=pct", tipos)).toEqual({
      tipo: "TOTAL",
      metrica: "total",
      veiculo: null,
      dimensao: null,
    });
    expect(lerSelecao("?tipo=total&metrica=pct", tipos).metrica).toBe("total");
    expect(
      escreverSelecao({
        tipo: "TOTAL",
        metrica: "pct",
        veiculo: null,
        dimensao: null,
      }),
    ).toBe("");
  });

  it("mantém outros parâmetros", () => {
    expect(
      escreverSelecao(
        { tipo: "BONDE", metrica: "total", veiculo: null, dimensao: null },
        "?x=1&tipo=bonde",
      ),
    ).toBe("?x=1&tipo=bonde");
  });

  it("ida e volta preserva a seleção", () => {
    for (const t of tipos) {
      for (const metrica of ["total", "por1000"] as const) {
        const s = { tipo: t.coluna, metrica, veiculo: null, dimensao: null };
        expect(lerSelecao(escreverSelecao(s), tipos)).toEqual(s);
      }
      if (t.coluna !== "TOTAL") {
        const s = {
          tipo: t.coluna,
          metrica: "pct" as const,
          veiculo: null,
          dimensao: null,
        };
        expect(lerSelecao(escreverSelecao(s), tipos)).toEqual(s);
      }
    }
  });

  it("lê e escreve o filtro de marca/modelo", () => {
    const s = {
      tipo: "TOTAL",
      metrica: "pct" as const,
      veiculo: { marca: "chevrolet", modelo: "onix" },
      dimensao: null,
    };
    const q = escreverSelecao(s);
    expect(q).toBe("?metrica=pct&marca=chevrolet&modelo=onix");
    expect(lerSelecao(q, tipos)).toEqual(s);
    expect(lerSelecao("?marca=fiat", tipos).veiculo).toEqual({
      marca: "fiat",
      modelo: null,
    });
    // % da frota sem filtro volta ao total; slug inválido é ignorado
    expect(lerSelecao("?metrica=percentual-da-frota", tipos).metrica).toBe(
      "total",
    );
    expect(lerSelecao("?metrica=pct", tipos).metrica).toBe("total");
    expect(lerSelecao("?marca=<x>", tipos).veiculo).toBeNull();
    expect(
      escreverSelecao(
        { ...s, veiculo: null, dimensao: null },
        "?marca=a&modelo=b&x=1",
      ),
    ).toBe("?x=1");
  });

  it("aceita o slug antigo percentual-da-frota com marca", () => {
    expect(
      lerSelecao(
        "?metrica=percentual-da-frota&marca=chevrolet&modelo=onix",
        tipos,
      ),
    ).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: { marca: "chevrolet", modelo: "onix" },
      dimensao: null,
    });
  });

  it("monta o link do mapa filtrado", () => {
    expect(linkMapaVeiculo("/quantos-carros/", "fiat")).toBe(
      "/quantos-carros/?marca=fiat",
    );
    const l = linkMapaVeiculo("/quantos-carros/", "volkswagen", "gol");
    expect(l).toBe("/quantos-carros/?marca=volkswagen&modelo=gol");
    expect(lerSelecao(l.slice(l.indexOf("?")), tipos)).toEqual({
      tipo: "TOTAL",
      metrica: "total",
      veiculo: { marca: "volkswagen", modelo: "gol" },
      dimensao: null,
    });
  });

  it("calcula a participação na frota", () => {
    const r = valoresDaSelecao(
      new Map([
        ["1", 5],
        ["2", 1],
      ]),
      {},
      "pct",
      new Map([
        ["1", 50],
        ["2", 0],
      ]),
    );
    expect([...r]).toEqual([["1", 10]]);
  });
});

describe("pctDaFrota e disponibilidade", () => {
  it("calcula (tipo / total) * 100", () => {
    expect(pctDaFrota(32, 50)).toBeCloseTo(64);
    expect(pctDaFrota(1, 8)).toBeCloseTo(12.5);
  });

  it("devolve null com total ausente ou ≤ 0", () => {
    expect(pctDaFrota(10, 0)).toBeNull();
    expect(pctDaFrota(10, undefined)).toBeNull();
    expect(pctDaFrota(10, -1)).toBeNull();
  });

  it("só aplica % da frota com tipo específico ou filtro", () => {
    expect(
      metricaPctAplicavel({
        tipo: "TOTAL",
        metrica: "pct",
        veiculo: null,
        dimensao: null,
      }),
    ).toBe(false);
    expect(
      metricaPctAplicavel({
        tipo: "MOTOCICLETA",
        metrica: "pct",
        veiculo: null,
        dimensao: null,
      }),
    ).toBe(true);
    expect(
      metricaPctAplicavel({
        tipo: "TOTAL",
        metrica: "pct",
        veiculo: { marca: "fiat", modelo: null },
        dimensao: null,
      }),
    ).toBe(true);
  });

  it("cai de pct para total quando tipo=TOTAL sem filtro", () => {
    expect(
      metricaOuPadrao({
        tipo: "TOTAL",
        metrica: "pct",
        veiculo: null,
        dimensao: null,
      }),
    ).toBe("total");
    expect(
      metricaOuPadrao({
        tipo: "AUTOMOVEL",
        metrica: "pct",
        veiculo: null,
        dimensao: null,
      }),
    ).toBe("pct");
  });
});

describe("por 1.000 habitantes", () => {
  it("calcula a taxa", () => {
    expect(porMilHabitantes(2967, 6857)).toBeCloseTo(432.7, 1);
  });

  it("devolve null sem população", () => {
    expect(porMilHabitantes(10, 0)).toBeNull();
    expect(porMilHabitantes(10, undefined)).toBeNull();
  });

  it("valoresDaSelecao divide pela população só no modo por habitante", () => {
    const valores = new Map([
      ["1", 100],
      ["2", 50],
      ["3", 7],
    ]);
    const municipios = {
      "1": { nome: "A", uf: "SP", populacao: 1000 },
      "2": { nome: "B", uf: "SP", populacao: 0 },
    };
    expect(valoresDaSelecao(valores, municipios, "total")).toBe(valores);
    expect([...valoresDaSelecao(valores, municipios, "por1000")]).toEqual([
      ["1", 100],
    ]);
  });

  it("formata com precisão adequada", () => {
    expect(formatarPorMil(0)).toBe("0");
    expect(formatarPorMil(0.0002)).toBe("< 0,001");
    expect(formatarPorMil(0.0234)).toBe("0,023");
    expect(formatarPorMil(12.34)).toBe("12,3");
    expect(formatarPorMil(1043.2)).toBe("1.043");
  });
});

describe("limitesParaValores", () => {
  it("usa quantis comuns quando há poucos zeros", () => {
    const valores = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(limitesParaValores(valores, 7)).toHaveLength(6);
  });

  it("separa o zero quando ele é comum", () => {
    const valores = [
      ...Array<number>(80).fill(0),
      ...Array.from({ length: 20 }, (_, i) => i + 1),
    ];
    const limites = limitesParaValores(valores, 7);
    expect(limites[0]).toBe(1);
    expect(limites.length).toBeGreaterThan(1);
    expect(limites.length).toBeLessThanOrEqual(6);
  });

  it("não quebra quando todos são zero", () => {
    expect(limitesParaValores([0, 0, 0], 7)).toEqual([]);
  });
});

describe("UX card seleção (pagina-regiao-ux-moderno)", () => {
  it("importa o CSS isolado e exporta marcador do card", () => {
    expect(fonteSelecao).toContain('import "./pagina-regiao-ux-moderno.css"');
    expect(CLASSE_INFO_SELECAO_UX).toBe("info-selecao-ux");
    expect(rotuloMetricaSelecao("pct")).toBe("% da frota");
  });

  it("prepararInfoSelecaoMapa é observável (classe + region)", () => {
    const classes: string[] = [];
    const attrs: Record<string, string> = {};
    prepararInfoSelecaoMapa({
      classList: {
        add(...t: string[]) {
          classes.push(...t);
        },
      },
      setAttribute(n, v) {
        attrs[n] = v;
      },
      getAttribute(n) {
        return attrs[n] ?? null;
      },
    });
    expect(classes).toEqual([CLASSE_INFO_SELECAO_UX]);
    expect(attrs).toEqual({
      role: "region",
      "aria-label": "Município selecionado",
    });
  });
});
