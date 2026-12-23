import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  acharCategoria,
  dimensoesDoMapa,
  htmlChipsDimensaoMapa,
  totaisDaDimensao,
  valoresDaCategoria,
} from "./dim-mapa";
import type { MapaDim } from "./dim-mapa";
import type { MetaDim } from "./dim";
import { escreverSelecao, lerSelecao } from "./selecao";

const ler = <T>(p: string) =>
  JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8")) as T;
const meta = ler<MetaDim>("../public/data/dim/meta.json");
const tipos = [{ coluna: "TOTAL", rotulo: "Total" }];

describe("URL do filtro de dimensão", () => {
  it("lê dim, valor e métrica", () => {
    expect(
      lerSelecao(
        "?dim=combustivel&valor=eletrico&metrica=percentual-da-frota",
        tipos,
      ),
    ).toEqual({
      tipo: "TOTAL",
      metrica: "pct",
      veiculo: null,
      dimensao: { dim: "combustivel", valor: "eletrico" },
    });
  });

  it("ignora dimensão desconhecida ou valor inválido", () => {
    expect(lerSelecao("?dim=nada&valor=x", tipos).dimensao).toBeNull();
    expect(lerSelecao("?dim=cor", tipos).dimensao).toBeNull();
    expect(lerSelecao("?dim=cor&valor=<x>", tipos).dimensao).toBeNull();
    expect(lerSelecao("?dim=cor&valor=vermelha", tipos).dimensao).toEqual({
      dim: "cor",
      valor: "vermelha",
    });
  });

  it("% da frota sem filtro volta ao total", () => {
    expect(
      lerSelecao("?dim=nada&metrica=percentual-da-frota", tipos).metrica,
    ).toBe("total");
    expect(lerSelecao("?dim=nada&metrica=pct", tipos).metrica).toBe("total");
  });

  it("marca/modelo tem prioridade sobre dimensão", () => {
    const s = lerSelecao("?marca=fiat&dim=cor&valor=vermelha", tipos);
    expect(s.veiculo).toEqual({ marca: "fiat", modelo: null });
    expect(s.dimensao).toBeNull();
  });

  it("escreve a query e limpa tipo, marca e modelo", () => {
    expect(
      escreverSelecao(
        {
          tipo: "TOTAL",
          metrica: "por1000",
          veiculo: null,
          dimensao: { dim: "cor", valor: "vermelha" },
        },
        "?tipo=automovel&marca=fiat",
      ),
    ).toBe("?metrica=por-1000-habitantes&dim=cor&valor=vermelha");
    expect(
      escreverSelecao(
        { tipo: "TOTAL", metrica: "total", veiculo: null, dimensao: null },
        "?dim=cor&valor=vermelha",
      ),
    ).toBe("");
  });
});

describe("camada dim/mapa", () => {
  it("acha a categoria pelo slug", () => {
    const c = acharCategoria(meta, { dim: "cor", valor: "vermelha" });
    expect(c?.categoria.rotulo).toBe("Vermelha");
    expect(c?.nomeDim).toBe("Cor");
    expect(meta.dimensoes.cor!.categorias![c!.indice]!.slug).toBe("vermelha");
    expect(acharCategoria(meta, { dim: "cor", valor: "x" })).toBeNull();
    expect(
      acharCategoria(meta, { dim: "ano_fabricacao", valor: "2020" }),
    ).toBeNull();
  });

  it("decodifica o arquivo real de cor", () => {
    const arq = ler<MapaDim>("../public/data/dim/mapa/cor.json");
    const idx = acharCategoria(meta, { dim: "cor", valor: "vermelha" })!.indice;
    const v = valoresDaCategoria(arq, idx);
    const tot = totaisDaDimensao(arq);
    expect(v.size).toBe(5571);
    expect(v.get("3550308")).toBe(1124368);
    expect(tot.get("3550308")).toBe(10174434);
    let soma = 0;
    for (const x of tot.values()) soma += x;
    expect(soma).toBe(133664617);
  });

  it("usa 0 quando falta a posição", () => {
    const arq: MapaDim = { dimensao: "cor", municipios: [1, 2], v: [[3]] };
    expect([...valoresDaCategoria(arq, 1)]).toEqual([
      ["1", 0],
      ["2", 0],
    ]);
  });

  it("cacheia o Map IBGE ao repetir a mesma categoria", () => {
    const arq: MapaDim = {
      dimensao: "combustivel",
      municipios: [10, 20],
      v: [
        [1, 2],
        [3, 4],
      ],
    };
    const a = valoresDaCategoria(arq, 0);
    const b = valoresDaCategoria(arq, 0);
    expect(b).toBe(a);
    expect(a.get("10")).toBe(1);
    const outra = valoresDaCategoria(arq, 1);
    expect(outra).not.toBe(a);
    expect(outra.get("20")).toBe(4);
  });

  it("chips do mapa cobrem só dimensões de meta.mapa", () => {
    const dims = dimensoesDoMapa(meta);
    expect(dims.map((d) => d.dim)).toEqual(meta.mapa);
    const html = htmlChipsDimensaoMapa(meta, "cor");
    for (const d of dims) {
      expect(html).toContain(`data-dim="${d.dim}"`);
      expect(html).toContain(d.nome);
    }
  });
});
