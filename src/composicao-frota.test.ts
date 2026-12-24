import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Frota, Meta } from "./dados";
import {
  COLUNAS_FROTA_SEM_TOTAL,
  GRUPOS_COMPOSICAO,
  GRUPOS_LEGENDA_PRINCIPAIS,
  calcularComposicaoFrota,
  partirLegendaComposicao,
  renderizarComposicaoComparativa,
  renderizarComposicaoFrota,
  rotuloVerMaisGrupos,
  totalDaFrota,
  valoresPorTipoDeLinha,
  type FatiaComposicao,
} from "./composicao-frota";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const frota = ler<Frota>(`frota/${meta.mes_referencia}.json`);

const COLUNAS_META = meta.tipos
  .map((t) => t.coluna)
  .filter((c) => c !== "TOTAL");

describe("chaves da frota", () => {
  it("bate com meta.tipos e com frota.colunas (21 tipos sem TOTAL)", () => {
    expect(frota.colunas.filter((c) => c !== "TOTAL")).toEqual(
      expect.arrayContaining([...COLUNAS_FROTA_SEM_TOTAL]),
    );
    expect(COLUNAS_FROTA_SEM_TOTAL).toHaveLength(21);
    expect(new Set(COLUNAS_META)).toEqual(new Set(COLUNAS_FROTA_SEM_TOTAL));
    expect(new Set(frota.colunas.filter((c) => c !== "TOTAL"))).toEqual(
      new Set(COLUNAS_FROTA_SEM_TOTAL),
    );
  });

  it("agrupa todas as colunas sem TOTAL exatamente uma vez", () => {
    const vistas = GRUPOS_COMPOSICAO.flatMap((g) => [...g.colunas]);
    expect(vistas).toHaveLength(21);
    expect(new Set(vistas).size).toBe(21);
    expect(new Set(vistas)).toEqual(new Set(COLUNAS_FROTA_SEM_TOTAL));
  });

  it("usa as chaves reais com espaço/hífen (não underscore)", () => {
    expect(COLUNAS_FROTA_SEM_TOTAL).toContain("CAMINHAO TRATOR");
    expect(COLUNAS_FROTA_SEM_TOTAL).toContain("MICRO-ONIBUS");
    expect(COLUNAS_FROTA_SEM_TOTAL).toContain("SEMI-REBOQUE");
    expect(COLUNAS_FROTA_SEM_TOTAL).toContain("SIDE-CAR");
    expect(COLUNAS_FROTA_SEM_TOTAL).toContain("CHASSI PLATAF");
    expect(COLUNAS_FROTA_SEM_TOTAL).toContain("TRATOR ESTEI");
    expect(COLUNAS_FROTA_SEM_TOTAL).toContain("TRATOR RODAS");
    expect(COLUNAS_FROTA_SEM_TOTAL).not.toContain("CAMINHAO_TRATOR");
  });
});

describe("calcularComposicaoFrota", () => {
  it("devolve [] quando total <= 0", () => {
    expect(calcularComposicaoFrota({ AUTOMOVEL: 10 }, 0)).toEqual([]);
    expect(calcularComposicaoFrota({ AUTOMOVEL: 10 }, -1)).toEqual([]);
  });

  it("agrupa nas 5 faixas na ordem fixa e soma 100% do total", () => {
    const valores = {
      AUTOMOVEL: 650,
      MOTOCICLETA: 100,
      MOTONETA: 50,
      CICLOMOTOR: 10,
      TRICICLO: 5,
      QUADRICICLO: 5,
      CAMINHONETE: 80,
      CAMIONETA: 10,
      UTILITARIO: 10,
      CAMINHAO: 40,
      "CAMINHAO TRATOR": 5,
      ONIBUS: 10,
      "MICRO-ONIBUS": 5,
      REBOQUE: 10,
      "SEMI-REBOQUE": 5,
      OUTROS: 3,
      BONDE: 0,
      "CHASSI PLATAF": 1,
      "SIDE-CAR": 1,
      "TRATOR ESTEI": 0,
      "TRATOR RODAS": 0,
    };
    const total = 1000;
    const fatias = calcularComposicaoFrota(valores, total);
    expect(fatias.map((f) => f.id)).toEqual([
      "automoveis",
      "motos",
      "caminhonetes",
      "caminhoes",
      "outros",
    ]);
    expect(fatias[0]).toMatchObject({
      rotulo: "Automóveis",
      quantidade: 650,
      percentual: 65,
    });
    expect(fatias[1]!.quantidade).toBe(170);
    expect(fatias[2]!.quantidade).toBe(100);
    expect(fatias[3]!.quantidade).toBe(60);
    expect(fatias[4]!.quantidade).toBe(20);
    const soma = fatias.reduce((s, f) => s + f.quantidade, 0);
    expect(soma).toBe(total);
    const somaPct = fatias.reduce((s, f) => s + f.percentual, 0);
    expect(somaPct).toBeCloseTo(100, 10);
  });

  it("Outros = total − soma dos 4 grupos, mesmo com coluna extra no mapa", () => {
    const valores = {
      AUTOMOVEL: 70,
      MOTOCICLETA: 10,
      CAMINHONETE: 10,
      CAMINHAO: 5,
      REBOQUE: 3,
      FANTASMA: 100,
    };
    const fatias = calcularComposicaoFrota(valores, 100);
    expect(fatias.find((f) => f.id === "outros")!.quantidade).toBe(5);
    expect(fatias.reduce((s, f) => s + f.quantidade, 0)).toBe(100);
  });

  it("fecha 100% com a frota real de um município", () => {
    const codigo = "3550308";
    const linha = frota.municipios[codigo]!;
    const valores = valoresPorTipoDeLinha(frota.colunas, linha);
    const iTotal = frota.colunas.indexOf("TOTAL");
    const total = linha[iTotal]!;
    const fatias = calcularComposicaoFrota(valores, total);
    expect(fatias).toHaveLength(5);
    expect(fatias.reduce((s, f) => s + f.quantidade, 0)).toBe(total);

    const explicitos = GRUPOS_COMPOSICAO[4]!.colunas.reduce(
      (s, c) => s + (valores[c] ?? 0),
      0,
    );
    expect(fatias.find((f) => f.id === "outros")!.quantidade).toBe(explicitos);
  });
});

describe("rotuloVerMaisGrupos", () => {
  it("usa singular e plural em pt-BR", () => {
    expect(rotuloVerMaisGrupos(1)).toBe("Ver mais 1 grupo");
    expect(rotuloVerMaisGrupos(3)).toBe("Ver mais 3 grupos");
  });
});

describe("partirLegendaComposicao", () => {
  const fatia = (
    id: FatiaComposicao["id"],
    rotulo: string,
    quantidade: number,
  ): FatiaComposicao => ({
    id,
    rotulo,
    quantidade,
    percentual: quantidade,
  });

  it("mantém automóveis/motos visíveis e recolhe o resto", () => {
    expect([...GRUPOS_LEGENDA_PRINCIPAIS]).toEqual(["automoveis", "motos"]);
    const { visiveis, resto } = partirLegendaComposicao([
      fatia("automoveis", "Automóveis", 60),
      fatia("motos", "Motos", 20),
      fatia("caminhonetes", "Caminhonetes", 10),
      fatia("caminhoes", "Caminhões", 5),
      fatia("outros", "Outros", 5),
    ]);
    expect(visiveis.map((f) => f.id)).toEqual(["automoveis", "motos"]);
    expect(resto.map((f) => f.id)).toEqual([
      "caminhonetes",
      "caminhoes",
      "outros",
    ]);
  });

  it("não cria cauda se só houver principais ou só secundários", () => {
    expect(
      partirLegendaComposicao([fatia("automoveis", "Automóveis", 100)]).resto,
    ).toEqual([]);
    expect(
      partirLegendaComposicao([fatia("caminhoes", "Caminhões", 100)]).resto,
    ).toEqual([]);
  });
});

describe("renderizarComposicaoFrota", () => {
  it("omite HTML quando não há frota", () => {
    expect(renderizarComposicaoFrota({}, 0)).toBe("");
  });

  it("gera barra acessível, tooltips e legenda sem faixas zeradas", () => {
    const valores = {
      AUTOMOVEL: 6_123_456,
      MOTOCICLETA: 1_000_000,
      CAMINHONETE: 500_000,
      CAMINHAO: 200_000,
      REBOQUE: 100_000,
      BONDE: 0,
      "TRATOR ESTEI": 0,
    };
    // 6.123.456 / 9.363.083 ≈ 65,4%
    const total = 9_363_083;
    const html = renderizarComposicaoFrota(valores, total);

    expect(html).toContain('class="composicao-frota cp-moderno"');
    expect(html).toContain("Composição da frota");
    expect(html).toContain('role="img"');
    expect(html).toMatch(/aria-label="Composição da frota:/);
    expect(html).toContain("composicao-barra");
    expect(html).toContain("composicao-legenda");
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).toContain("Automóveis: 6.123.456 (65,4%)");
    expect(html).not.toContain("BONDE");
    // Cinco grupos com quantidade > 0; colunas zeradas não viram itens próprios.
    expect(html.match(/composicao-item/g)?.length).toBe(5);
    expect(html).not.toContain("Trator");
    // Divulgação progressiva: secundários sob details.
    expect(html).toContain('<details class="cp-mais">');
    expect(html).toContain("<summary>Ver mais 3 grupos</summary>");
    expect(html).toContain('class="cp-mais-corpo"');
  });

  it("esconde grupos com quantidade 0", () => {
    const html = renderizarComposicaoFrota(
      { AUTOMOVEL: 100, MOTOCICLETA: 0, CAMINHAO: 0 },
      100,
    );
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).not.toContain("composicao-seg--motos");
    expect(html).not.toContain("composicao-seg--caminhoes");
    expect(html).not.toContain("Motos e motonetas");
    expect(html.match(/composicao-item/g)?.length).toBe(1);
    expect(html).not.toContain("cp-mais");
  });

  it("escapa caracteres especiais no aria-label e no title", () => {
    // Rótulos são fixos; garante que aspas do atributo não quebrem o HTML.
    const html = renderizarComposicaoFrota({ AUTOMOVEL: 1 }, 1);
    expect(html).toContain(
      'aria-label="Composição da frota: Automóveis 100,0%"',
    );
    expect(html).toContain('title="Automóveis: 1 (100,0%)"');
  });
});

describe("totalDaFrota", () => {
  it("prefere TOTAL quando presente", () => {
    expect(totalDaFrota({ TOTAL: 10, AUTOMOVEL: 7 })).toBe(10);
    expect(totalDaFrota({ TOTAL: 0, AUTOMOVEL: 7 })).toBe(0);
  });

  it("soma as colunas quando TOTAL está ausente", () => {
    expect(totalDaFrota({ AUTOMOVEL: 7, MOTOCICLETA: 3 })).toBe(10);
  });
});

describe("renderizarComposicaoComparativa", () => {
  const sp = {
    rotulo: "São Paulo – SP",
    frota: {
      TOTAL: 1000,
      AUTOMOVEL: 600,
      MOTOCICLETA: 200,
      CAMINHONETE: 100,
      CAMINHAO: 50,
      REBOQUE: 50,
    },
    cor: "#1f6feb",
  };
  const the = {
    rotulo: "Teresina – PI",
    frota: {
      TOTAL: 500,
      AUTOMOVEL: 200,
      MOTOCICLETA: 200,
      CAMINHONETE: 50,
      CAMINHAO: 25,
      REBOQUE: 25,
    },
    cor: "#d9480f",
  };

  it("devolve string vazia para lista vazia ou frota zerada", () => {
    expect(renderizarComposicaoComparativa([])).toBe("");
    expect(
      renderizarComposicaoComparativa([
        { rotulo: "Vazio", frota: { TOTAL: 0 } },
        { rotulo: "Também", frota: {} },
      ]),
    ).toBe("");
  });

  it("renderiza uma barra por item e uma única legenda compartilhada", () => {
    const html = renderizarComposicaoComparativa([sp, the]);
    expect(html).toContain("composicao-frota--comparativa");
    expect(html).toContain("cp-moderno");
    expect(html).toContain("Composição da frota");
    expect(html).toContain("Participação dos grupos de tipos");
    expect(html.match(/composicao-cmp-linha/g)?.length).toBe(2);
    expect(html.match(/role="img"/g)?.length).toBe(2);
    expect(html.match(/composicao-legenda/g)?.length).toBe(1);
    expect(html).toContain("São Paulo – SP");
    expect(html).toContain("Teresina – PI");
    expect(html).toContain("1.000");
    expect(html).toContain("500");
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).toContain("composicao-seg--motos");
    // Legenda compartilhada: grupos presentes, sem percentuais por item.
    expect(html).toContain("Automóveis");
    expect(html).toContain("Motos e motonetas");
    expect(html.match(/composicao-pct/g)).toBeNull();
  });

  it("omite item sem frota e mantém os demais", () => {
    const html = renderizarComposicaoComparativa([
      sp,
      { rotulo: "Zerada", frota: { TOTAL: 0, AUTOMOVEL: 0 } },
      the,
    ]);
    expect(html.match(/composicao-cmp-linha/g)?.length).toBe(2);
    expect(html).not.toContain("Zerada");
  });

  it("inclui role=img, aria-label descritivo e title nos segmentos", () => {
    const html = renderizarComposicaoComparativa([sp]);
    expect(html).toMatch(/aria-label="Composição da frota de São Paulo – SP:/);
    expect(html).toContain('title="Automóveis: 600 (60,0%)"');
    expect(html).toContain('style="--cmp-cor:#1f6feb"');
  });

  it("escapa HTML perigoso no rótulo e no aria-label", () => {
    const html = renderizarComposicaoComparativa([
      {
        rotulo: `A <b>X</b> & "Y"`,
        frota: { TOTAL: 10, AUTOMOVEL: 10 },
      },
    ]);
    expect(html).toContain("A &lt;b&gt;X&lt;/b&gt; &amp; &quot;Y&quot;");
    expect(html).not.toContain("<b>X</b>");
    expect(html).toMatch(/aria-label="Composição da frota de A &lt;b&gt;/);
  });

  it("funciona com frota real de dois municípios", () => {
    const a = "3550308"; // São Paulo
    const b = "2211001"; // Teresina
    const frotaDe = (codigo: string) => {
      const linha = frota.municipios[codigo]!;
      const valores = valoresPorTipoDeLinha(frota.colunas, linha);
      valores.TOTAL = linha[frota.colunas.indexOf("TOTAL")]!;
      return valores;
    };
    const html = renderizarComposicaoComparativa([
      { rotulo: "São Paulo", frota: frotaDe(a), cor: "#1f6feb" },
      { rotulo: "Teresina", frota: frotaDe(b), cor: "#d9480f" },
    ]);
    expect(html).toContain("composicao-frota--comparativa");
    expect(html.match(/composicao-cmp-linha/g)?.length).toBe(2);
    expect(html.match(/composicao-legenda/g)?.length).toBe(1);
  });
});
