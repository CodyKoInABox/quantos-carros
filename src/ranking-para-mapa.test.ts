import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MES_CRESCIMENTO_PRESET, SLUG_ELETRICO_PRESET } from "./presets-mapa";
import { ESTADO_PADRAO as ESTADO_ESTADOS } from "./ranking-estados";
import type { EstadoRankingEstados } from "./ranking-estados";
import { ESTADO_PADRAO as ESTADO_MUNICIPIOS } from "./ranking-municipios";
import type { EstadoRankingMunicipios } from "./ranking-municipios";
import {
  buscaMapaDoRankingEstados,
  buscaMapaDoRankingMunicipios,
  hashMapaDoRankingEstados,
  hashMapaDoRankingMunicipios,
} from "./ranking-para-mapa";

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

  it("Brasil, Região/Estado e Município usam thTipoRankingMunicipios", () => {
    expect(lerSrc("pagina-brasil.ts")).toContain("thTipoRankingMunicipios");
    expect(lerSrc("pagina-regiao-estado.ts")).toContain(
      "thTipoRankingMunicipios",
    );
    expect(lerSrc("municipio.ts")).toContain("thTipoRankingMunicipios");
  });

  it("Rankings usam buscaMapaDoRanking*", () => {
    expect(lerSrc("pagina-ranking-municipios.ts")).toContain(
      "buscaMapaDoRankingMunicipios",
    );
    expect(lerSrc("pagina-ranking-municipios.ts")).toContain("Ver no mapa");
    expect(lerSrc("pagina-ranking-estados.ts")).toContain(
      "buscaMapaDoRankingEstados",
    );
    expect(lerSrc("pagina-ranking-estados.ts")).toContain("Ver no mapa");
  });
});
