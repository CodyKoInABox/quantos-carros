import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Municipios } from "./dados";
import type { Foco } from "./foco-mapa";
import { PERIODO_ATUAL } from "./linha-tempo";
import type { Periodo } from "./linha-tempo";
import {
  MES_CRESCIMENTO_PRESET,
  SLUG_ELETRICO_PRESET,
} from "./mes-crescimento";
import {
  SLUGS_DIESEL,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
} from "./ranking-municipios-estado";
import { ESTADO_PADRAO as ESTADO_ESTADOS } from "./ranking-estados";
import type { EstadoRankingEstados } from "./ranking-estados";
import {
  ESTADO_PADRAO as ESTADO_MUNICIPIOS,
  hashRankingMunicipios,
  lerEstadoRankingMunicipios,
} from "./ranking-municipios";
import type { EstadoRankingMunicipios } from "./ranking-municipios";
import {
  buscaMapaDoRankingEstados,
  buscaMapaDoRankingMunicipios,
  estadoMapaDoRankingMunicipios,
  hashMapaDoRankingEstados,
  hashMapaDoRankingMunicipios,
  hashRankingDoMapa,
} from "./ranking-para-mapa";
import { SELECAO_PADRAO } from "./selecao";
import type { Selecao } from "./selecao";

const mun = (
  p: Partial<EstadoRankingMunicipios> = {},
): EstadoRankingMunicipios => ({ ...ESTADO_MUNICIPIOS, ...p });

const est = (p: Partial<EstadoRankingEstados> = {}): EstadoRankingEstados => ({
  ...ESTADO_ESTADOS,
  ...p,
});

describe("hashMapaDoRankingMunicipios", () => {
  it("mapa padrão sem filtros", () => {
    expect(hashMapaDoRankingMunicipios(mun())).toBe("#/");
    expect(buscaMapaDoRankingMunicipios(mun())).toBe("");
  });

  it("total com tipo específico", () => {
    expect(
      hashMapaDoRankingMunicipios(
        mun({ tipo: "CAMINHAO", indicador: "total" }),
      ),
    ).toBe("#/?tipo=caminhao");
  });

  it("por-mil (frota total e tipo)", () => {
    expect(hashMapaDoRankingMunicipios(mun({ indicador: "por-mil" }))).toBe(
      "#/?metrica=por-1000-habitantes",
    );
    expect(
      hashMapaDoRankingMunicipios(
        mun({ tipo: "ONIBUS", indicador: "por-mil" }),
      ),
    ).toBe("#/?tipo=onibus&metrica=por-1000-habitantes");
  });

  it("automoveis-por-mil e motocicletas-por-mil", () => {
    expect(
      hashMapaDoRankingMunicipios(mun({ indicador: "automoveis-por-mil" })),
    ).toBe("#/?tipo=automovel&metrica=por-1000-habitantes");
    expect(
      hashMapaDoRankingMunicipios(mun({ indicador: "motocicletas-por-mil" })),
    ).toBe("#/?tipo=motocicleta&metrica=por-1000-habitantes");
  });

  it("motos-pct e tipo-pct", () => {
    expect(hashMapaDoRankingMunicipios(mun({ indicador: "motos-pct" }))).toBe(
      "#/?tipo=motocicleta&metrica=pct",
    );
    expect(
      hashMapaDoRankingMunicipios(
        mun({ tipo: "CAMINHONETE", indicador: "tipo-pct" }),
      ),
    ).toBe("#/?tipo=caminhonete&metrica=pct");
  });

  it("crescimento usa ?comparar=", () => {
    expect(hashMapaDoRankingMunicipios(mun({ indicador: "crescimento" }))).toBe(
      `#/?comparar=${MES_CRESCIMENTO_PRESET}`,
    );
  });

  it("eletricos usa dimensão combustível", () => {
    expect(hashMapaDoRankingMunicipios(mun({ indicador: "eletricos" }))).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUG_ELETRICO_PRESET}`,
    );
  });

  it("diesel-pct usa dimensão combustível (slug diesel)", () => {
    expect(hashMapaDoRankingMunicipios(mun({ indicador: "diesel-pct" }))).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUGS_DIESEL[0]}`,
    );
  });

  it("flex-pct usa dimensão combustível (slug alcool-gasolina)", () => {
    expect(hashMapaDoRankingMunicipios(mun({ indicador: "flex-pct" }))).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUGS_FLEX[0]}`,
    );
  });

  it("gasolina-pct usa dimensão combustível (slug gasolina)", () => {
    expect(
      hashMapaDoRankingMunicipios(mun({ indicador: "gasolina-pct" })),
    ).toBe(`#/?metrica=pct&dim=combustivel&valor=${SLUGS_GASOLINA[0]}`);
  });

  it("preserva uf ou região no foco", () => {
    expect(
      hashMapaDoRankingMunicipios(
        mun({ tipo: "CAMINHAO", uf: "PR", indicador: "total" }),
      ),
    ).toBe("#/?tipo=caminhao&uf=PR");
    expect(
      hashMapaDoRankingMunicipios(mun({ indicador: "por-mil", regiao: "sul" })),
    ).toBe("#/?metrica=por-1000-habitantes&regiao=sul");
    // UF prevalece sobre região.
    expect(
      hashMapaDoRankingMunicipios(
        mun({
          tipo: "AUTOMOVEL",
          indicador: "tipo-pct",
          regiao: "sul",
          uf: "PR",
        }),
      ),
    ).toBe("#/?tipo=automovel&metrica=pct&uf=PR");
  });

  it("combinações de indicador + foco geográfico", () => {
    expect(
      hashMapaDoRankingMunicipios(mun({ indicador: "crescimento", uf: "SP" })),
    ).toBe(`#/?comparar=${MES_CRESCIMENTO_PRESET}&uf=SP`);
    expect(
      hashMapaDoRankingMunicipios(
        mun({ indicador: "eletricos", regiao: "nordeste" }),
      ),
    ).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUG_ELETRICO_PRESET}&regiao=nordeste`,
    );
    expect(
      hashMapaDoRankingMunicipios(mun({ indicador: "motos-pct", uf: "AM" })),
    ).toBe("#/?tipo=motocicleta&metrica=pct&uf=AM");
  });
});

describe("hashMapaDoRankingEstados", () => {
  it("mapa padrão sem filtros", () => {
    expect(hashMapaDoRankingEstados(est())).toBe("#/");
    expect(buscaMapaDoRankingEstados(est())).toBe("");
  });

  it("mapeia todos os indicadores", () => {
    expect(
      hashMapaDoRankingEstados(est({ tipo: "CAMINHAO", indicador: "total" })),
    ).toBe("#/?tipo=caminhao");
    expect(hashMapaDoRankingEstados(est({ indicador: "por-mil" }))).toBe(
      "#/?metrica=por-1000-habitantes",
    );
    expect(
      hashMapaDoRankingEstados(est({ tipo: "ONIBUS", indicador: "por-mil" })),
    ).toBe("#/?tipo=onibus&metrica=por-1000-habitantes");
    expect(
      hashMapaDoRankingEstados(est({ indicador: "automoveis-por-mil" })),
    ).toBe("#/?tipo=automovel&metrica=por-1000-habitantes");
    expect(
      hashMapaDoRankingEstados(est({ indicador: "motocicletas-por-mil" })),
    ).toBe("#/?tipo=motocicleta&metrica=por-1000-habitantes");
    expect(hashMapaDoRankingEstados(est({ indicador: "motos-pct" }))).toBe(
      "#/?tipo=motocicleta&metrica=pct",
    );
    expect(
      hashMapaDoRankingEstados(
        est({ tipo: "CAMINHONETE", indicador: "tipo-pct" }),
      ),
    ).toBe("#/?tipo=caminhonete&metrica=pct");
    expect(hashMapaDoRankingEstados(est({ indicador: "crescimento" }))).toBe(
      `#/?comparar=${MES_CRESCIMENTO_PRESET}`,
    );
    expect(hashMapaDoRankingEstados(est({ indicador: "eletricos" }))).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUG_ELETRICO_PRESET}`,
    );
    expect(hashMapaDoRankingEstados(est({ indicador: "eletricos-pct" }))).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUG_ELETRICO_PRESET}`,
    );
    expect(hashMapaDoRankingEstados(est({ indicador: "diesel-pct" }))).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUGS_DIESEL[0]}`,
    );
    expect(hashMapaDoRankingEstados(est({ indicador: "flex-pct" }))).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUGS_FLEX[0]}`,
    );
    expect(hashMapaDoRankingEstados(est({ indicador: "gasolina-pct" }))).toBe(
      `#/?metrica=pct&dim=combustivel&valor=${SLUGS_GASOLINA[0]}`,
    );
  });

  it("preserva região no foco", () => {
    expect(
      hashMapaDoRankingEstados(
        est({ tipo: "CAMINHAO", regiao: "sul", indicador: "total" }),
      ),
    ).toBe("#/?tipo=caminhao&regiao=sul");
    expect(
      hashMapaDoRankingEstados(
        est({ indicador: "crescimento", regiao: "norte" }),
      ),
    ).toBe(`#/?comparar=${MES_CRESCIMENTO_PRESET}&regiao=norte`);
  });
});

describe("páginas geográficas e rankings ligam tipos/mapa", () => {
  const lerSrc = (nome: string) =>
    readFileSync(new URL("./" + nome, import.meta.url), "utf8");

  it("Brasil, Região/Estado e Município usam hrefRankingTipoVeiculo", () => {
    expect(lerSrc("pagina-brasil.ts")).toContain("hrefRankingTipoVeiculo");
    expect(lerSrc("pagina-regiao-estado.ts")).toContain(
      "hrefRankingTipoVeiculo",
    );
    expect(lerSrc("municipio.ts")).toContain("hrefRankingTipoVeiculo");
    expect(lerSrc("pagina-brasil.ts")).toContain("tabela-posicao-link");
    expect(lerSrc("pagina-regiao-estado.ts")).toContain("tabela-posicao-link");
    expect(lerSrc("municipio.ts")).toContain("tabela-posicao-link");
  });

  it("Comparadores usam hrefRankingTipoVeiculo / hrefRankingEstadosTipoVeiculo", () => {
    expect(lerSrc("pagina-comparar.ts")).toContain("hrefRankingTipoVeiculo");
    expect(lerSrc("pagina-comparar.ts")).toContain("tabela-posicao-link");
    expect(lerSrc("pagina-comparar-estados.ts")).toContain(
      "hrefRankingEstadosTipoVeiculo",
    );
    expect(lerSrc("pagina-comparar-estados.ts")).toContain(
      "tabela-posicao-link",
    );
    expect(lerSrc("pagina-comparar-regioes.ts")).toContain(
      "hrefRankingTipoVeiculo",
    );
    expect(lerSrc("pagina-comparar-regioes.ts")).toContain(
      "tabela-posicao-link",
    );
  });

  it("Rankings usam ponte-mapa (buscaMapaDoRanking*)", () => {
    expect(lerSrc("pagina-ranking-municipios.ts")).toContain("ponte-mapa");
    expect(lerSrc("pagina-ranking-municipios.ts")).toContain(
      "buscaMapaDoRankingMunicipios",
    );
    expect(lerSrc("pagina-ranking-municipios.ts")).toContain("htmlVerNoMapa");
    expect(lerSrc("pagina-ranking-municipios.ts")).toContain(
      "CLASSE_VER_NO_MAPA_RANKING",
    );
    expect(lerSrc("ranking-para-mapa.ts")).toContain("rm-ver-mapa");
    expect(lerSrc("ranking-para-mapa.ts")).toContain("rmm-ver-mapa");
    expect(lerSrc("pagina-ranking-estados.ts")).toContain("ponte-mapa");
    expect(lerSrc("pagina-ranking-estados.ts")).toContain(
      "buscaMapaDoRankingEstados",
    );
    expect(lerSrc("pagina-ranking-estados.ts")).toContain("htmlVerNoMapa");
    expect(lerSrc("pagina-ranking-estados.ts")).toContain("rm-ver-mapa");
  });

  it("Mapa usa hashRankingDoMapa no atalho Ver ranking", () => {
    expect(lerSrc("main.ts")).toContain("hashRankingDoMapa");
    expect(lerSrc("main.ts")).toContain("sincronizarVerRanking");
    const html = readFileSync(
      new URL("../index.html", import.meta.url),
      "utf8",
    );
    expect(html).toContain('id="ver-ranking"');
    expect(html).toContain("Ver ranking");
  });
});

const sel = (p: Partial<Selecao> = {}): Selecao => ({
  ...SELECAO_PADRAO,
  ...p,
});

const periodoCrescimento: Periodo = {
  modo: "crescimento",
  de: MES_CRESCIMENTO_PRESET,
};

const municipiosFoco: Municipios = {
  "5103403": { nome: "Cuiabá", uf: "MT", populacao: 618_124 },
  "3550308": { nome: "São Paulo", uf: "SP", populacao: 11_451_999 },
};

const hashDoMapa = (
  selecao: Partial<Selecao> = {},
  periodo: Periodo = PERIODO_ATUAL,
  foco: Foco | null = null,
  municipios: Municipios | undefined = municipiosFoco,
) => hashRankingDoMapa(sel(selecao), periodo, foco, municipios);

describe("hashRankingDoMapa", () => {
  it("mapa padrão → ranking padrão", () => {
    expect(hashDoMapa()).toBe("#/ranking/municipios");
  });

  it("TOTAL: total e por-mil", () => {
    expect(hashDoMapa({ tipo: "TOTAL", metrica: "total" })).toBe(
      "#/ranking/municipios",
    );
    expect(hashDoMapa({ tipo: "TOTAL", metrica: "por1000" })).toBe(
      "#/ranking/municipios?indicador=por-mil",
    );
    // TOTAL + pct (ex.: dimensão sem ranking) cai no total padrão.
    expect(hashDoMapa({ tipo: "TOTAL", metrica: "pct" })).toBe(
      "#/ranking/municipios",
    );
  });

  it("tipo específico: total / por-mil / tipo-pct", () => {
    expect(hashDoMapa({ tipo: "CAMINHAO", metrica: "total" })).toBe(
      "#/ranking/municipios?tipo=caminhao",
    );
    expect(hashDoMapa({ tipo: "ONIBUS", metrica: "por1000" })).toBe(
      "#/ranking/municipios?tipo=onibus&indicador=por-mil",
    );
    expect(hashDoMapa({ tipo: "CAMINHONETE", metrica: "pct" })).toBe(
      "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
    );
    expect(hashDoMapa({ tipo: "UTILITARIO", metrica: "total" })).toBe(
      "#/ranking/municipios?tipo=utilitario",
    );
    expect(hashDoMapa({ tipo: "REBOQUE", metrica: "por1000" })).toBe(
      "#/ranking/municipios?tipo=reboque&indicador=por-mil",
    );
    expect(hashDoMapa({ tipo: "AUTOMOVEL", metrica: "pct" })).toBe(
      "#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
    );
    expect(hashDoMapa({ tipo: "MOTOCICLETA", metrica: "total" })).toBe(
      "#/ranking/municipios?tipo=motocicleta",
    );
  });

  it("presets canônicos: carros-por-mil, motos-pct, caminhonetes-pct", () => {
    expect(hashDoMapa({ tipo: "AUTOMOVEL", metrica: "por1000" })).toBe(
      "#/ranking/municipios?indicador=automoveis-por-mil",
    );
    expect(hashDoMapa({ tipo: "MOTOCICLETA", metrica: "por1000" })).toBe(
      "#/ranking/municipios?indicador=motocicletas-por-mil",
    );
    expect(hashDoMapa({ tipo: "MOTOCICLETA", metrica: "pct" })).toBe(
      "#/ranking/municipios?indicador=motos-pct",
    );
    expect(hashDoMapa({ tipo: "CAMINHONETE", metrica: "pct" })).toBe(
      "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
    );
  });

  it("crescimento (preset) → indicador crescimento, tipo TOTAL", () => {
    expect(
      hashDoMapa({ tipo: "TOTAL", metrica: "total" }, periodoCrescimento),
    ).toBe("#/ranking/municipios?indicador=crescimento");
    // Crescimento prevalece sobre tipo/métrica do mapa.
    expect(
      hashDoMapa({ tipo: "CAMINHAO", metrica: "por1000" }, periodoCrescimento),
    ).toBe("#/ranking/municipios?indicador=crescimento");
  });

  it("elétricos (dimensão combustível em SLUGS_ELETRICOS)", () => {
    expect(
      hashDoMapa({
        tipo: "TOTAL",
        metrica: "pct",
        dimensao: { dim: "combustivel", valor: SLUG_ELETRICO_PRESET },
      }),
    ).toBe("#/ranking/municipios?indicador=eletricos");
    expect(
      hashDoMapa({
        tipo: "TOTAL",
        metrica: "pct",
        dimensao: { dim: "combustivel", valor: "hibrido" },
      }),
    ).toBe("#/ranking/municipios?indicador=eletricos");
    // Outra dimensão não vira elétricos.
    expect(
      hashDoMapa({
        tipo: "TOTAL",
        metrica: "pct",
        dimensao: { dim: "cor", valor: "branco" },
      }),
    ).toBe("#/ranking/municipios");
  });

  it("elétricos prevalece sobre crescimento", () => {
    expect(
      hashDoMapa(
        {
          tipo: "TOTAL",
          metrica: "pct",
          dimensao: { dim: "combustivel", valor: "eletrico" },
        },
        periodoCrescimento,
      ),
    ).toBe("#/ranking/municipios?indicador=eletricos");
  });

  it("marca/modelo → ranking padrão (rótulo Ver ranking previsível) + foco", () => {
    // Documentado: não navega para #/marca/… nem #/modelo/…; só o foco geográfico
    // é preservado, para o atalho continuar dizendo "Ver ranking".
    expect(
      hashDoMapa({
        veiculo: { marca: "volkswagen", modelo: null },
        metrica: "pct",
      }),
    ).toBe("#/ranking/municipios");
    expect(
      hashDoMapa(
        {
          veiculo: { marca: "volkswagen", modelo: "gol" },
          metrica: "pct",
        },
        PERIODO_ATUAL,
        { tipo: "uf", uf: "SP" },
      ),
    ).toBe("#/ranking/municipios?uf=sp");
  });

  it("foco uf, região e município (→ UF da cidade)", () => {
    expect(
      hashDoMapa({ tipo: "CAMINHAO", metrica: "total" }, PERIODO_ATUAL, {
        tipo: "uf",
        uf: "MT",
      }),
    ).toBe("#/ranking/municipios?tipo=caminhao&uf=mt");
    expect(
      hashDoMapa({ tipo: "TOTAL", metrica: "por1000" }, PERIODO_ATUAL, {
        tipo: "regiao",
        slug: "sul",
      }),
    ).toBe("#/ranking/municipios?indicador=por-mil&regiao=sul");
    expect(
      hashDoMapa({ tipo: "CAMINHONETE", metrica: "pct" }, PERIODO_ATUAL, {
        tipo: "municipio",
        codigo: "5103403",
      }),
    ).toBe("#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&uf=mt");
    // Município desconhecido sem tabela → sem UF.
    expect(
      hashRankingDoMapa(
        sel({ tipo: "TOTAL", metrica: "total" }),
        PERIODO_ATUAL,
        { tipo: "municipio", codigo: "9999999" },
        {},
      ),
    ).toBe("#/ranking/municipios");
  });

  it("combinações preset + foco", () => {
    expect(
      hashDoMapa({ tipo: "AUTOMOVEL", metrica: "por1000" }, PERIODO_ATUAL, {
        tipo: "uf",
        uf: "PR",
      }),
    ).toBe("#/ranking/municipios?indicador=automoveis-por-mil&uf=pr");
    expect(
      hashDoMapa({ tipo: "MOTOCICLETA", metrica: "pct" }, PERIODO_ATUAL, {
        tipo: "regiao",
        slug: "norte",
      }),
    ).toBe("#/ranking/municipios?indicador=motos-pct&regiao=norte");
    expect(
      hashDoMapa({ tipo: "TOTAL", metrica: "total" }, periodoCrescimento, {
        tipo: "uf",
        uf: "SP",
      }),
    ).toBe("#/ranking/municipios?indicador=crescimento&uf=sp");
    expect(
      hashDoMapa(
        {
          tipo: "TOTAL",
          metrica: "pct",
          dimensao: { dim: "combustivel", valor: SLUG_ELETRICO_PRESET },
        },
        PERIODO_ATUAL,
        { tipo: "regiao", slug: "nordeste" },
      ),
    ).toBe("#/ranking/municipios?indicador=eletricos&regiao=nordeste");
  });
});

describe("round-trip Mapa ↔ Ranking (municípios)", () => {
  const idaEVolta = (
    selecao: Selecao,
    periodo: Periodo = PERIODO_ATUAL,
    foco: Foco | null = null,
  ) => {
    const hashRanking = hashRankingDoMapa(
      selecao,
      periodo,
      foco,
      municipiosFoco,
    );
    const estado = lerEstadoRankingMunicipios(hashRanking);
    return hashMapaDoRankingMunicipios(estado);
  };

  it("presets e tipos voltam ao mapa canônico", () => {
    expect(idaEVolta(sel({ tipo: "AUTOMOVEL", metrica: "por1000" }))).toBe(
      "#/?tipo=automovel&metrica=por-1000-habitantes",
    );
    expect(idaEVolta(sel({ tipo: "MOTOCICLETA", metrica: "pct" }))).toBe(
      "#/?tipo=motocicleta&metrica=pct",
    );
    expect(idaEVolta(sel({ tipo: "CAMINHONETE", metrica: "pct" }))).toBe(
      "#/?tipo=caminhonete&metrica=pct",
    );
    expect(idaEVolta(sel(), periodoCrescimento)).toBe(
      `#/?comparar=${MES_CRESCIMENTO_PRESET}`,
    );
    expect(
      idaEVolta(
        sel({
          tipo: "TOTAL",
          metrica: "pct",
          dimensao: { dim: "combustivel", valor: SLUG_ELETRICO_PRESET },
        }),
      ),
    ).toBe(`#/?metrica=pct&dim=combustivel&valor=${SLUG_ELETRICO_PRESET}`);
    expect(idaEVolta(sel({ tipo: "CAMINHAO", metrica: "total" }))).toBe(
      "#/?tipo=caminhao",
    );
    expect(idaEVolta(sel({ tipo: "ONIBUS", metrica: "por1000" }))).toBe(
      "#/?tipo=onibus&metrica=por-1000-habitantes",
    );
  });

  it("foco geográfico (uf/região) sobrevive ao round-trip", () => {
    expect(
      idaEVolta(sel({ tipo: "CAMINHAO", metrica: "total" }), PERIODO_ATUAL, {
        tipo: "uf",
        uf: "MT",
      }),
    ).toBe("#/?tipo=caminhao&uf=MT");
    expect(
      idaEVolta(sel({ tipo: "TOTAL", metrica: "por1000" }), PERIODO_ATUAL, {
        tipo: "regiao",
        slug: "sul",
      }),
    ).toBe("#/?metrica=por-1000-habitantes&regiao=sul");
    // Município focado vira UF no ranking; o mapa de volta fica na UF (não no município).
    expect(
      idaEVolta(sel({ tipo: "CAMINHONETE", metrica: "pct" }), PERIODO_ATUAL, {
        tipo: "municipio",
        codigo: "5103403",
      }),
    ).toBe("#/?tipo=caminhonete&metrica=pct&uf=MT");
  });

  it("Ranking → Mapa → Ranking preserva indicador/tipo/foco", () => {
    const casos: EstadoRankingMunicipios[] = [
      mun(),
      mun({ tipo: "CAMINHAO", indicador: "total" }),
      mun({ indicador: "por-mil" }),
      mun({ tipo: "ONIBUS", indicador: "por-mil" }),
      mun({ indicador: "automoveis-por-mil" }),
      mun({ indicador: "motocicletas-por-mil" }),
      mun({ indicador: "motos-pct" }),
      mun({ tipo: "CAMINHONETE", indicador: "tipo-pct" }),
      mun({ indicador: "crescimento" }),
      mun({ indicador: "eletricos" }),
      mun({ tipo: "CAMINHAO", indicador: "total", uf: "PR" }),
      mun({ indicador: "por-mil", regiao: "sul" }),
      mun({ indicador: "crescimento", uf: "SP" }),
      mun({ indicador: "eletricos", regiao: "nordeste" }),
      mun({ indicador: "motos-pct", uf: "AM" }),
    ];
    for (const e of casos) {
      const mapa = estadoMapaDoRankingMunicipios(e);
      const deVolta = hashRankingDoMapa(
        mapa.selecao,
        mapa.periodo,
        mapa.foco,
        municipiosFoco,
      );
      expect(deVolta).toBe(hashRankingMunicipios(e));
    }
  });
});
