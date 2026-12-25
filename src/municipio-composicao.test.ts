import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Frota, Meta } from "./dados";
import { valoresPorTipoDeLinha } from "./composicao-frota";
import {
  calcularComposicaoMapaCompacta,
  calcularComposicaoMunicipio,
  fatiasVisiveisComposicao,
  fraseResumoComposicaoMunicipio,
  hashPesquisaGrupoMunicipio,
  LIMITE_TIPOS_TABELA_MUNICIPIO,
  partirTiposTabelaMunicipio,
  renderizarComposicaoMapaCompacta,
  renderizarComposicaoMunicipio,
  ROTULO_RECOLHER_TIPOS,
  rotuloMostrarTodosTipos,
  rotuloVerMaisGrupos,
  TIPO_PESQUISA_POR_GRUPO,
} from "./municipio-composicao";

const lerCss = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const frota = ler<Frota>(`frota/${meta.mes_referencia}.json`);

describe("calcularComposicaoMunicipio", () => {
  it("devolve [] quando a frota é 0", () => {
    expect(calcularComposicaoMunicipio({ AUTOMOVEL: 10 }, 0)).toEqual([]);
    expect(calcularComposicaoMunicipio({}, 0)).toEqual([]);
  });

  it("soma das fatias fecha exatamente no total e percentuais em 100%", () => {
    const valores = {
      AUTOMOVEL: 564,
      MOTOCICLETA: 200,
      MOTONETA: 31,
      CAMINHONETE: 80,
      CAMIONETA: 10,
      UTILITARIO: 10,
      CAMINHAO: 40,
      ONIBUS: 15,
      REBOQUE: 30,
      OUTROS: 20,
    };
    const total = 1000;
    const fatias = calcularComposicaoMunicipio(valores, total);
    expect(fatias).toHaveLength(5);
    expect(fatias.reduce((s, f) => s + f.quantidade, 0)).toBe(total);
    expect(fatias.reduce((s, f) => s + f.percentual, 0)).toBeCloseTo(100, 10);
    expect(fatias.find((f) => f.id === "automoveis")!.quantidade).toBe(564);
    expect(fatias.find((f) => f.id === "motos")!.quantidade).toBe(231);
    expect(fatias.find((f) => f.id === "automoveis")!.percentual).toBeCloseTo(
      56.4,
      5,
    );
    expect(fatias.find((f) => f.id === "motos")!.percentual).toBeCloseTo(
      23.1,
      5,
    );
  });

  it("fecha 100% com frota real de município", () => {
    const codigo = "3550308";
    const linha = frota.municipios[codigo]!;
    const valores = valoresPorTipoDeLinha(frota.colunas, linha);
    const total = linha[frota.colunas.indexOf("TOTAL")]!;
    const fatias = calcularComposicaoMunicipio(valores, total);
    expect(fatias.reduce((s, f) => s + f.quantidade, 0)).toBe(total);
    expect(fatias.reduce((s, f) => s + f.percentual, 0)).toBeCloseTo(100, 10);
  });

  it("município dominado por motos vs automóveis", () => {
    const motos = calcularComposicaoMunicipio(
      { MOTOCICLETA: 700, MOTONETA: 100, AUTOMOVEL: 150, CAMINHAO: 50 },
      1000,
    );
    const autos = calcularComposicaoMunicipio(
      { AUTOMOVEL: 700, MOTOCICLETA: 150, CAMINHONETE: 100, CAMINHAO: 50 },
      1000,
    );
    const topMotos = fatiasVisiveisComposicao(motos)[0]!;
    const topAutos = fatiasVisiveisComposicao(autos)[0]!;
    expect(topMotos.id).toBe("motos");
    expect(topMotos.percentual).toBe(80);
    expect(topAutos.id).toBe("automoveis");
    expect(topAutos.percentual).toBe(70);
  });
});

describe("fraseResumoComposicaoMunicipio", () => {
  it("devolve string vazia com frota 0", () => {
    expect(fraseResumoComposicaoMunicipio([])).toBe("");
    expect(
      fraseResumoComposicaoMunicipio(
        calcularComposicaoMunicipio({ AUTOMOVEL: 0 }, 0),
      ),
    ).toBe("");
  });

  it("gera frase com dominante e segundo em pt-BR", () => {
    const fatias = calcularComposicaoMunicipio(
      {
        AUTOMOVEL: 564,
        MOTOCICLETA: 200,
        MOTONETA: 31,
        CAMINHONETE: 100,
        CAMINHAO: 55,
        REBOQUE: 50,
      },
      1000,
    );
    expect(fraseResumoComposicaoMunicipio(fatias)).toBe(
      "Automóveis respondem por 56,4% da frota local, seguidos por motocicletas (23,1%).",
    );
  });

  it("omite o segundo quando só um grupo tem frota", () => {
    const fatias = calcularComposicaoMunicipio({ AUTOMOVEL: 100 }, 100);
    expect(fraseResumoComposicaoMunicipio(fatias)).toBe(
      "Automóveis respondem por 100,0% da frota local.",
    );
  });

  it("participação positiva < 0,1% vira < 0,1% (valores normais ok)", () => {
    const valores = { AUTOMOVEL: 999_960, MOTOCICLETA: 40 };
    const fatias = calcularComposicaoMunicipio(valores, 1_000_000);
    const html = renderizarComposicaoMunicipio(valores, 1_000_000, "3550308");
    expect(html).toContain("&lt; 0,1%");
    expect(html).not.toMatch(/>0,0%</);
    expect(html).not.toContain("%%");
    expect(fraseResumoComposicaoMunicipio(fatias)).toContain("< 0,1%");

    const htmlNormal = renderizarComposicaoMunicipio(
      { AUTOMOVEL: 100 },
      100,
      "3550308",
    );
    expect(htmlNormal).toContain("100,0%");
    expect(htmlNormal).not.toContain("&lt; 0,1%");
  });

  it("usa motocicletas como dominante quando a frota é de motos", () => {
    const fatias = calcularComposicaoMunicipio(
      { MOTOCICLETA: 600, AUTOMOVEL: 250, CAMINHONETE: 150 },
      1000,
    );
    expect(fraseResumoComposicaoMunicipio(fatias)).toBe(
      "Motocicletas respondem por 60,0% da frota local, seguidos por automóveis (25,0%).",
    );
  });
});

describe("hashPesquisaGrupoMunicipio", () => {
  it("monta #/pesquisa com local do município e tipo do grupo", () => {
    expect(hashPesquisaGrupoMunicipio("3550308", "automoveis")).toBe(
      "#/pesquisa?local=municipio%3A3550308&tipo=automovel",
    );
    expect(hashPesquisaGrupoMunicipio("2211001", "motos")).toBe(
      "#/pesquisa?local=municipio%3A2211001&tipo=motocicleta",
    );
    expect(TIPO_PESQUISA_POR_GRUPO.caminhoes).toBe("CAMINHAO");
  });
});

describe("rótulo Ver mais N grupos", () => {
  it("singular e plural via rotuloVerMaisGrupos", () => {
    expect(rotuloVerMaisGrupos(1)).toBe("Ver mais 1 grupo");
    expect(rotuloVerMaisGrupos(3)).toBe("Ver mais 3 grupos");
  });

  it("renderizarComposicaoMunicipio usa 'grupos' no summary", () => {
    const html = renderizarComposicaoMunicipio(
      {
        AUTOMOVEL: 564,
        MOTOCICLETA: 231,
        CAMINHONETE: 100,
        CAMINHAO: 55,
        REBOQUE: 50,
      },
      1000,
      "3550308",
    );
    expect(html).toContain("<summary>Ver mais 3 grupos</summary>");
    expect(html).not.toContain("Ver mais 3 tipos");
  });
});

describe("divulgação progressiva da tabela de tipos", () => {
  it("LIMITE_TIPOS_TABELA_MUNICIPIO é 8", () => {
    expect(LIMITE_TIPOS_TABELA_MUNICIPIO).toBe(8);
  });

  it("partirTiposTabelaMunicipio separa topo e cauda", () => {
    const itens = Array.from({ length: 21 }, (_, i) => i + 1);
    const { visiveis, resto } = partirTiposTabelaMunicipio(itens);
    expect(visiveis).toHaveLength(8);
    expect(resto).toHaveLength(13);
    expect(visiveis[0]).toBe(1);
    expect(resto[0]).toBe(9);
  });

  it("partirTiposTabelaMunicipio sem cauda quando cabe no limite", () => {
    const { visiveis, resto } = partirTiposTabelaMunicipio([1, 2, 3]);
    expect(visiveis).toEqual([1, 2, 3]);
    expect(resto).toEqual([]);
  });

  it("rótulos Mostrar todos / Recolher", () => {
    expect(rotuloMostrarTodosTipos(21)).toBe("Mostrar todos os 21 tipos");
    expect(rotuloMostrarTodosTipos(1)).toBe("Mostrar todos os 1 tipos");
    expect(ROTULO_RECOLHER_TIPOS).toBe("Recolher tipos");
  });
});

describe("renderizarComposicaoMunicipio", () => {
  it("omite HTML quando não há frota", () => {
    expect(renderizarComposicaoMunicipio({}, 0, "3550308")).toBe("");
  });

  it("gera barra, frase, legenda clicável e aria-label descritivo", () => {
    const html = renderizarComposicaoMunicipio(
      {
        AUTOMOVEL: 564,
        MOTOCICLETA: 231,
        CAMINHONETE: 100,
        CAMINHAO: 55,
        REBOQUE: 50,
      },
      1000,
      "3550308",
    );
    expect(html).toContain(
      'class="composicao-frota mun-comp mun-blocos-moderno mun-detalhes-ux"',
    );
    expect(html).toContain("Composição da frota");
    expect(html).toContain("mun-comp-resumo");
    expect(html).toContain(
      "Automóveis respondem por 56,4% da frota local, seguidos por motocicletas (23,1%).",
    );
    expect(html).toContain('role="group"');
    expect(html).toMatch(/aria-label="Composição da frota:/);
    expect(html).toContain("mun-comp-barra");
    expect(html).toContain("mun-comp-legenda");
    expect(html).toContain("mun-comp-link");
    expect(html).toContain("mun-comp-mais");
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).toContain(
      'href="#/pesquisa?local=municipio%3A3550308&amp;tipo=automovel"',
    );
    expect(html).toContain(
      'href="#/pesquisa?local=municipio%3A3550308&amp;tipo=motocicleta"',
    );
    expect(html).toContain("Explorar Automóveis:");
    expect(html).toContain("564");
    expect(html).toContain("56,4%");
    expect(html.match(/mun-comp-item/g)?.length).toBe(5);
  });

  it("esconde grupos com quantidade 0", () => {
    const html = renderizarComposicaoMunicipio(
      { AUTOMOVEL: 100, MOTOCICLETA: 0 },
      100,
      "4106902",
    );
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).not.toContain("composicao-seg--motos");
    expect(html).not.toContain("Motos e motonetas");
    expect(html.match(/mun-comp-item/g)?.length).toBe(1);
  });
});

describe("calcularComposicaoMapaCompacta", () => {
  it("devolve [] quando a frota é 0", () => {
    expect(calcularComposicaoMapaCompacta({ AUTOMOVEL: 10 }, 0)).toEqual([]);
  });

  it("agrupa em Automóveis, Motos e Pesados/Outros fechando 100%", () => {
    const valores = {
      AUTOMOVEL: 564,
      MOTOCICLETA: 200,
      MOTONETA: 31,
      CAMINHONETE: 100,
      CAMINHAO: 55,
      REBOQUE: 50,
    };
    const fatias = calcularComposicaoMapaCompacta(valores, 1000);
    expect(fatias).toHaveLength(3);
    expect(fatias.map((f) => f.id)).toEqual(["automoveis", "motos", "pesados"]);
    expect(fatias.reduce((s, f) => s + f.quantidade, 0)).toBe(1000);
    expect(fatias.reduce((s, f) => s + f.percentual, 0)).toBeCloseTo(100, 10);
    expect(fatias.find((f) => f.id === "automoveis")!.percentual).toBeCloseTo(
      56.4,
      5,
    );
    expect(fatias.find((f) => f.id === "motos")!.percentual).toBeCloseTo(
      23.1,
      5,
    );
    expect(fatias.find((f) => f.id === "pesados")!.rotulo).toBe(
      "Pesados/Outros",
    );
    expect(fatias.find((f) => f.id === "pesados")!.quantidade).toBe(205);
  });
});

describe("renderizarComposicaoMapaCompacta", () => {
  it("omite HTML quando não há frota", () => {
    expect(renderizarComposicaoMapaCompacta({}, 0)).toBe("");
  });

  it("gera barra fina, legenda em 1 linha e aria-label", () => {
    const html = renderizarComposicaoMapaCompacta(
      {
        AUTOMOVEL: 564,
        MOTOCICLETA: 231,
        CAMINHONETE: 100,
        CAMINHAO: 55,
        REBOQUE: 50,
      },
      1000,
    );
    expect(html).toContain("info-composicao");
    expect(html).toContain("composicao-frota--mapa");
    expect(html).toContain("info-composicao-barra");
    expect(html).toContain("info-composicao-legenda");
    expect(html).toContain('role="img"');
    expect(html).toMatch(/aria-label="Composição da frota:/);
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).toContain("composicao-seg--motos");
    expect(html).toContain("composicao-seg--pesados");
    expect(html).toContain("Automóveis");
    expect(html).toContain("Motos");
    expect(html).toContain("Pesados/Outros");
    expect(html).toContain("56,4%");
    expect(html).toContain("23,1%");
    expect(html).toContain("20,5%");
    expect(html).toContain("info-composicao-sep");
    expect(html).not.toContain("mun-comp-link");
    expect(html).not.toContain("Composição da frota</h4>");
  });

  it("esconde grupos com quantidade 0 na legenda e na barra", () => {
    const html = renderizarComposicaoMapaCompacta({ AUTOMOVEL: 100 }, 100);
    expect(html).toContain("composicao-seg--automoveis");
    expect(html).toContain("100,0%");
    expect(html).not.toContain("composicao-seg--motos");
    expect(html).not.toContain("composicao-seg--pesados");
    expect(html).not.toContain("Motos");
    expect(html).not.toContain("Pesados/Outros");
  });
});

describe("municipio-tipos-tabela-moderno.css", () => {
  const css = lerCss("municipio-tipos-tabela-moderno.css");
  const mod = lerCss("municipio-composicao.ts");
  const style = lerCss("style.css");
  const main = lerCss("main.ts");

  it("é importado por municipio-composicao e não toca style.css / main.ts", () => {
    expect(mod).toContain('import "./municipio-tipos-tabela-moderno.css"');
    expect(main).not.toContain("municipio-tipos-tabela-moderno");
    expect(style).not.toContain("municipio-tipos-tabela-moderno");
    expect(style).not.toContain("mun-tipos-mais");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("esconde cauda, preserva print e tabular-nums", () => {
    expect(css).toContain("mun-tipo-extra");
    expect(css).toContain('data-mun-tipos-expandido="false"');
    expect(css).toContain("display: none");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*mun-tipo-extra[\s\S]*display:\s*table-row\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.mun-tipos-mais[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
  });
});
