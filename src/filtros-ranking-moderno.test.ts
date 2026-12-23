import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  botaoLimparFiltrosRanking,
  htmlFaixaFiltrosRanking,
  htmlLimparFiltrosRankingSeAtivo,
  limparFiltrosRankingMMPreservandoTipo,
  limparFiltrosRankingMunicipiosPreservandoTipo,
  temFiltrosRankingMMAtivos,
  temFiltrosRankingMunicipiosAtivos,
} from "./filtros-ranking-moderno";
import {
  ESTADO_PADRAO,
  ORDEM_MUNICIPIOS_PADRAO,
  type EstadoRankingMunicipios,
} from "./ranking-municipios-estado";
import { ESTADO_MM_PADRAO, type EstadoRankingMM } from "./ranking-mm";

const css = readFileSync(
  new URL("./filtros-ranking-moderno.css", import.meta.url),
  "utf8",
);
const mod = readFileSync(
  new URL("./filtros-ranking-moderno.ts", import.meta.url),
  "utf8",
);
const paginaMun = readFileSync(
  new URL("./pagina-ranking-municipios.ts", import.meta.url),
  "utf8",
);
const vistaMm = readFileSync(
  new URL("./ranking-mm-vista.ts", import.meta.url),
  "utf8",
);
const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");

function estadoMun(
  parcial: Partial<EstadoRankingMunicipios> = {},
): EstadoRankingMunicipios {
  return {
    ...ESTADO_PADRAO,
    ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
    ...parcial,
  };
}

function estadoMm(parcial: Partial<EstadoRankingMM> = {}): EstadoRankingMM {
  return { ...ESTADO_MM_PADRAO, ...parcial };
}

describe("filtros-ranking-moderno (isolamento)", () => {
  it("importa CSS dedicado e não toca style.css / main.ts", () => {
    expect(mod).toContain('import "./filtros-ranking-moderno.css"');
    expect(mod).not.toContain('import "./style.css"');
    expect(main).not.toContain("filtros-ranking-moderno");
    expect(style).not.toContain("frm-limpar-filtros");
    expect(paginaMun).toContain('from "./filtros-ranking-moderno"');
    expect(vistaMm).toContain('from "./filtros-ranking-moderno"');
  });

  it("CSS cobre faixa, pill limpar, desktop 1280 e mobile 360", () => {
    expect(css).toContain(".frm-faixa-filtros");
    expect(css).toContain(".frm-limpar-filtros");
    expect(css).toContain(".frm-grade-filtros");
    expect(css).toContain("min-width: 44px");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (min-width: 70rem)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
  });
});

describe("detecção de filtro ativo — municípios", () => {
  it("estado padrão e só categoria (tipo) não contam como filtro ativo", () => {
    expect(temFiltrosRankingMunicipiosAtivos(estadoMun())).toBe(false);
    expect(
      temFiltrosRankingMunicipiosAtivos(estadoMun({ tipo: "AUTOMOVEL" })),
    ).toBe(false);
    expect(
      temFiltrosRankingMunicipiosAtivos(estadoMun({ tipo: "MOTOCICLETA" })),
    ).toBe(false);
  });

  it("detecta busca, UF, região, porte, pop, indicador, ordem e favoritas", () => {
    expect(
      temFiltrosRankingMunicipiosAtivos(estadoMun({ q: "campinas" })),
    ).toBe(true);
    expect(temFiltrosRankingMunicipiosAtivos(estadoMun({ uf: "SP" }))).toBe(
      true,
    );
    expect(
      temFiltrosRankingMunicipiosAtivos(estadoMun({ regiao: "sul" })),
    ).toBe(true);
    expect(
      temFiltrosRankingMunicipiosAtivos(estadoMun({ porte: "acima-500k" })),
    ).toBe(true);
    expect(temFiltrosRankingMunicipiosAtivos(estadoMun({ pop: 100_000 }))).toBe(
      true,
    );
    expect(
      temFiltrosRankingMunicipiosAtivos(estadoMun({ indicador: "por-mil" })),
    ).toBe(true);
    expect(
      temFiltrosRankingMunicipiosAtivos(
        estadoMun({ ordem: { coluna: "municipio", crescente: true } }),
      ),
    ).toBe(true);
    expect(
      temFiltrosRankingMunicipiosAtivos(estadoMun(), {
        consulta: "rio",
      }),
    ).toBe(true);
    expect(
      temFiltrosRankingMunicipiosAtivos(estadoMun(), {
        somenteFavoritas: true,
      }),
    ).toBe(true);
  });
});

describe("reset limpo — municípios", () => {
  it("zera filtros e preserva tipo (carros vs motos)", () => {
    const limpoCarros = limparFiltrosRankingMunicipiosPreservandoTipo(
      estadoMun({
        tipo: "AUTOMOVEL",
        uf: "AC",
        porte: "acima-500k",
        pop: 500_000,
        q: "x",
        indicador: "por-mil",
        ordem: { coluna: "uf", crescente: true },
      }),
    );
    expect(limpoCarros).toMatchObject({
      tipo: "AUTOMOVEL",
      uf: null,
      regiao: null,
      porte: "",
      pop: 0,
      q: "",
      indicador: "total",
      ordem: ORDEM_MUNICIPIOS_PADRAO,
    });

    const limpoMotos = limparFiltrosRankingMunicipiosPreservandoTipo(
      estadoMun({
        tipo: "MOTOCICLETA",
        regiao: "nordeste",
        q: "salvador",
      }),
    );
    expect(limpoMotos.tipo).toBe("MOTOCICLETA");
    expect(limpoMotos.regiao).toBeNull();
    expect(limpoMotos.q).toBe("");
  });
});

describe("detecção de filtro ativo — ranking MM", () => {
  it("aba marcas/modelos sozinha não ativa limpar", () => {
    expect(temFiltrosRankingMMAtivos(estadoMm({ tipo: "marcas" }))).toBe(false);
    expect(temFiltrosRankingMMAtivos(estadoMm({ tipo: "modelos" }))).toBe(
      false,
    );
  });

  it("detecta busca, mínimo, exclusivas, com_modelo e ordenação", () => {
    expect(temFiltrosRankingMMAtivos(estadoMm({ q: "fiat" }))).toBe(true);
    expect(temFiltrosRankingMMAtivos(estadoMm({ min: 1000 }))).toBe(true);
    expect(temFiltrosRankingMMAtivos(estadoMm({ exclusivas: "carros" }))).toBe(
      true,
    );
    expect(temFiltrosRankingMMAtivos(estadoMm({ exclusivas: "motos" }))).toBe(
      true,
    );
    expect(temFiltrosRankingMMAtivos(estadoMm({ comModelo: true }))).toBe(true);
    expect(
      temFiltrosRankingMMAtivos(estadoMm({ ordenarPor: "nome", ordem: "asc" })),
    ).toBe(true);
  });
});

describe("reset limpo — ranking MM", () => {
  it("preserva aba e zera com_modelo / exclusivas (carros≠motos no seletor)", () => {
    const limpoModelos = limparFiltrosRankingMMPreservandoTipo(
      estadoMm({
        tipo: "modelos",
        q: "gol",
        min: 10_000,
        exclusivas: "carros",
        comModelo: true,
        ordenarPor: "idade",
        ordem: "asc",
      }),
    );
    expect(limpoModelos).toEqual({
      tipo: "modelos",
      ordenarPor: "qtd",
      ordem: "desc",
      min: null,
      q: "",
      exclusivas: false,
      comModelo: false,
    });

    const limpoMarcas = limparFiltrosRankingMMPreservandoTipo(
      estadoMm({
        tipo: "marcas",
        exclusivas: "motos",
        q: "honda",
      }),
    );
    expect(limpoMarcas.tipo).toBe("marcas");
    expect(limpoMarcas.exclusivas).toBe(false);
    expect(limpoMarcas.q).toBe("");
  });
});

describe("pill Limpar filtros (divulgação progressiva)", () => {
  it("só renderiza quando ativo; rejeita data-attr inválido", () => {
    expect(htmlLimparFiltrosRankingSeAtivo(false, "data-rm-limpar")).toBe("");
    const html = htmlLimparFiltrosRankingSeAtivo(true, "data-rm-limpar");
    expect(html).toContain("frm-limpar-filtros");
    expect(html).toContain("data-rm-limpar");
    expect(html).toContain(">Limpar filtros</button>");
    expect(botaoLimparFiltrosRanking("onclick")).toBe("");
    expect(
      botaoLimparFiltrosRanking("data-rmm-limpar", "Limpar filtro"),
    ).toContain(">Limpar filtro</button>");
  });

  it("faixa de chips aceita limpar opcional", () => {
    const sem = htmlFaixaFiltrosRanking({
      chipsHtml: '<nav class="rf-chips"></nav>',
    });
    expect(sem).toContain("frm-faixa-filtros");
    expect(sem).not.toContain("frm-faixa-limpar");
    const com = htmlFaixaFiltrosRanking({
      chipsHtml: '<nav class="rf-chips"></nav>',
      limparHtml: botaoLimparFiltrosRanking("data-rm-limpar"),
    });
    expect(com).toContain("frm-faixa-limpar");
    expect(com).toContain("data-rm-limpar");
  });
});
