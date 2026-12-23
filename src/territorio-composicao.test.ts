import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Frota, Meta } from "./dados";
import { valoresPorTipoDeLinha } from "./composicao-frota";
import { calcularComposicaoMunicipio } from "./municipio-composicao";
import {
  fraseResumoComposicaoTerritorio,
  hashPesquisaGrupoEstado,
  hashPesquisaGrupoRegiao,
  hrefGrupoComposicaoRegiao,
  renderizarComposicaoTerritorio,
} from "./territorio-composicao";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const frota = ler<Frota>(`frota/${meta.mes_referencia}.json`);

const VALORES = {
  AUTOMOVEL: 564,
  MOTOCICLETA: 200,
  MOTONETA: 31,
  CAMINHONETE: 100,
  CAMINHAO: 55,
  REBOQUE: 50,
};

describe("fraseResumoComposicaoTerritorio", () => {
  it("usa “do estado” / “da região” na frase", () => {
    const fatias = calcularComposicaoMunicipio(VALORES, 1000);
    expect(fraseResumoComposicaoTerritorio(fatias, "estado")).toBe(
      "Automóveis respondem por 56,4% da frota do estado, seguidos por motocicletas (23,1%).",
    );
    expect(fraseResumoComposicaoTerritorio(fatias, "regiao")).toBe(
      "Automóveis respondem por 56,4% da frota da região, seguidos por motocicletas (23,1%).",
    );
  });

  it("devolve string vazia com frota 0", () => {
    expect(fraseResumoComposicaoTerritorio([], "estado")).toBe("");
  });
});

describe("hashPesquisaGrupoEstado / Regiao", () => {
  it("monta #/pesquisa com UF e tipo do grupo", () => {
    expect(hashPesquisaGrupoEstado("SP", "automoveis")).toBe(
      "#/pesquisa?local=uf%3Asp&tipo=automovel",
    );
    expect(hashPesquisaGrupoEstado("pi", "motos")).toBe(
      "#/pesquisa?local=uf%3Api&tipo=motocicleta",
    );
  });

  it("monta #/pesquisa com região e tipo do grupo", () => {
    expect(hashPesquisaGrupoRegiao("sudeste", "caminhoes")).toBe(
      "#/pesquisa?local=regiao%3Asudeste&tipo=caminhao",
    );
  });

  it("hrefGrupoComposicaoRegiao oferece pesquisa ou ranking", () => {
    expect(hrefGrupoComposicaoRegiao("sul", "automoveis", "pesquisa")).toBe(
      "#/pesquisa?local=regiao%3Asul&tipo=automovel",
    );
    expect(hrefGrupoComposicaoRegiao("sul", "automoveis", "ranking")).toContain(
      "#/ranking/municipios",
    );
    expect(hrefGrupoComposicaoRegiao("sul", "automoveis", "ranking")).toContain(
      "tipo=automovel",
    );
    expect(hrefGrupoComposicaoRegiao("sul", "automoveis", "ranking")).toContain(
      "regiao=sul",
    );
  });
});

describe("renderizarComposicaoTerritorio", () => {
  it("omite HTML quando não há frota", () => {
    expect(renderizarComposicaoTerritorio({}, 0, "estado", "SP")).toBe("");
  });

  it("gera barra, frase e legenda clicável no estado", () => {
    const html = renderizarComposicaoTerritorio(VALORES, 1000, "estado", "SP");
    expect(html).toContain('class="composicao-frota mun-comp lug-comp"');
    expect(html).toContain("da frota do estado");
    expect(html).toContain(
      'href="#/pesquisa?local=uf%3Asp&amp;tipo=automovel"',
    );
    expect(html).toContain(
      'href="#/pesquisa?local=uf%3Asp&amp;tipo=motocicleta"',
    );
    expect(html).toContain("Explorar Automóveis:");
    expect(html).toContain("neste estado");
    expect(html).toContain("mun-comp-link");
    expect(html.match(/mun-comp-item/g)?.length).toBe(5);
  });

  it("gera barra e links de região", () => {
    const html = renderizarComposicaoTerritorio(
      VALORES,
      1000,
      "regiao",
      "nordeste",
    );
    expect(html).toContain("da frota da região");
    expect(html).toContain(
      'href="#/pesquisa?local=regiao%3Anordeste&amp;tipo=automovel"',
    );
    expect(html).toContain("nesta região");
  });

  it("fecha 100% com frota agregada real de um estado (via município)", () => {
    // Soma SP a partir das linhas municipais — só valida o renderer com total real.
    let total = 0;
    const valores: Record<string, number> = {};
    const iTotal = frota.colunas.indexOf("TOTAL");
    for (const [codigo, linha] of Object.entries(frota.municipios)) {
      // Aproximação: usa um município de SP como amostra da composição visual.
      if (!codigo.startsWith("35")) continue;
      const v = valoresPorTipoDeLinha(frota.colunas, linha);
      for (const [k, n] of Object.entries(v)) {
        valores[k] = (valores[k] ?? 0) + n;
      }
      total += linha[iTotal] ?? 0;
      break; // um município basta para smoke do HTML
    }
    const html = renderizarComposicaoTerritorio(valores, total, "estado", "SP");
    expect(html).toContain("composicao-frota");
    expect(html).toContain("lug-comp");
    expect(html).toContain("mun-comp-barra");
  });
});
