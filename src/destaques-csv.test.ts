import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOM_UTF8 } from "./csv";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import {
  FILTRO_DESTAQUES_PADRAO,
  POP_MINIMA_DESTAQUES,
  montarDestaques,
} from "./destaques";
import {
  COLUNAS_DESTAQUES,
  csvDestaques,
  nomeArquivoCsvDestaques,
} from "./destaques-csv";
import type { TipoHistorico } from "./historico";
import { REGIOES } from "./regiao-estado";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const dados = {
  meta: ler<Meta>("meta.json"),
  municipios: ler<Municipios>("municipios.json"),
  frota: ler<Frota>("frota/2026-10.json"),
} as unknown as Dados;

const linhasDe = (csv: string) => csv.slice(1).trimEnd().split("\r\n");
const celulas = (linha: string) => linha.split(";");

describe("csvDestaques — maior e menor crescimento 2013→2026", () => {
  const historico = ler<TipoHistorico>("historico/tipo/total.json");
  const extrasHist = { historico };

  it("Brasil: inclui maior e menor crescimento (top 3, BOM UTF-8)", () => {
    const d = montarDestaques(dados, extrasHist);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const maior = l.filter((x) =>
      x.startsWith("Maior crescimento 2013 → 2026;"),
    );
    const menor = l.filter((x) =>
      x.startsWith("Menor crescimento 2013 → 2026;"),
    );
    expect(maior.length).toBe(3);
    expect(menor.length).toBe(3);
    expect(d.crescimento.length).toBe(3);
    expect(d.menorCrescimento.length).toBe(3);
    for (const r of [...d.crescimento, ...d.menorCrescimento]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    for (let i = 1; i < d.menorCrescimento.length; i++)
      expect(d.menorCrescimento[i - 1]!.valor).toBeLessThanOrEqual(
        d.menorCrescimento[i]!.valor,
      );

    expect(celulas(maior[0]!)[1]).toBe("1");
    expect(celulas(maior[0]!)[4]).toBe("%");
    expect(celulas(menor[0]!)[1]).toBe("1");
    expect(celulas(menor[0]!)[4]).toBe("%");
    expect(celulas(maior[0]!)[2]).toBe(d.crescimento[0]!.nome);
    expect(celulas(menor[0]!)[2]).toBe(d.menorCrescimento[0]!.nome);
  });

  it("recorte UF (SP): só municípios do estado nos cartões de crescimento", () => {
    const filtro = { regiao: null, uf: "SP" as const };
    const d = montarDestaques(dados, extrasHist, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter(
      (x) =>
        x.startsWith("Maior crescimento 2013 → 2026;") ||
        x.startsWith("Menor crescimento 2013 → 2026;"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("SP");
    }
    for (const r of [...d.crescimento, ...d.menorCrescimento]) {
      expect(r.uf).toBe("SP");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-sp.csv",
    );
  });

  it("sem histórico: crescimento não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith("Maior crescimento"))).toBe(false);
    expect(l.some((x) => x.startsWith("Menor crescimento"))).toBe(false);
  });
});

describe("csvDestaques — cartões de caminhões", () => {
  it("Brasil: inclui por 1.000 hab. e fatia de caminhões (top 3, BOM UTF-8)", () => {
    const d = montarDestaques(dados);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const porMil = l.filter((x) =>
      x.startsWith("Mais caminhões por 1.000 hab.;"),
    );
    const fatia = l.filter((x) => x.startsWith("Maior fatia de caminhões;"));
    expect(porMil.length).toBe(3);
    expect(fatia.length).toBe(3);

    expect(d.caminhoesPorMil.length).toBe(3);
    expect(d.caminhoesPct.length).toBe(3);
    for (const r of [...d.caminhoesPorMil, ...d.caminhoesPct]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    // Posições 1..3 e métricas coerentes com o pódio.
    expect(celulas(porMil[0]!)[1]).toBe("1");
    expect(celulas(porMil[0]!)[4]).toBe("por 1.000 hab.");
    expect(celulas(fatia[0]!)[1]).toBe("1");
    expect(celulas(fatia[0]!)[4]).toBe("%");
    expect(celulas(porMil[0]!)[2]).toBe(d.caminhoesPorMil[0]!.nome);
    expect(celulas(fatia[0]!)[2]).toBe(d.caminhoesPct[0]!.nome);
  });

  it("recorte UF (MT): só municípios do estado nos cartões de caminhões", () => {
    const filtro = { regiao: null, uf: "MT" as const };
    const d = montarDestaques(dados, {}, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const caminhoes = l.filter(
      (x) =>
        x.startsWith("Mais caminhões por 1.000 hab.;") ||
        x.startsWith("Maior fatia de caminhões;"),
    );
    expect(caminhoes.length).toBeGreaterThan(0);
    for (const x of caminhoes) {
      expect(celulas(x)[3]).toBe("MT");
    }
    for (const r of [...d.caminhoesPorMil, ...d.caminhoesPct]) {
      expect(r.uf).toBe("MT");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-mt.csv",
    );
  });

  it("recorte Região Centro-Oeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "centro-oeste" as const, uf: null };
    const d = montarDestaques(dados, {}, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsCo = new Set(REGIOES.find((r) => r.slug === "centro-oeste")!.ufs);
    const caminhoes = l.filter(
      (x) =>
        x.startsWith("Mais caminhões por 1.000 hab.;") ||
        x.startsWith("Maior fatia de caminhões;"),
    );
    expect(caminhoes.length).toBeGreaterThan(0);
    for (const x of caminhoes) {
      expect(ufsCo.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [...d.caminhoesPorMil, ...d.caminhoesPct]) {
      expect(ufsCo.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-centro-oeste.csv",
    );
  });

  it("não mistura categorias de exclusivos com caminhões", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith("Mais caminhões por 1.000 hab.;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Maior fatia de caminhões;"))).toBe(true);
    // Sem índice MM, exclusivos ficam de fora — categorias separadas.
    expect(l.some((x) => x.startsWith("Carros exclusivos;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Motos exclusivas;"))).toBe(false);
  });
});

describe("csvDestaques — cartões de ônibus", () => {
  it("Brasil: inclui por 1.000 hab. e fatia de ônibus (top 3, BOM UTF-8)", () => {
    const d = montarDestaques(dados);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const porMil = l.filter((x) => x.startsWith("Mais ônibus por 1.000 hab.;"));
    const fatia = l.filter((x) => x.startsWith("Maior fatia de ônibus;"));
    expect(porMil.length).toBe(3);
    expect(fatia.length).toBe(3);

    expect(d.onibusPorMil.length).toBe(3);
    expect(d.onibusPct.length).toBe(3);
    for (const r of [...d.onibusPorMil, ...d.onibusPct]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    // Posições 1..3 e métricas coerentes com o pódio.
    expect(celulas(porMil[0]!)[1]).toBe("1");
    expect(celulas(porMil[0]!)[4]).toBe("por 1.000 hab.");
    expect(celulas(fatia[0]!)[1]).toBe("1");
    expect(celulas(fatia[0]!)[4]).toBe("%");
    expect(celulas(porMil[0]!)[2]).toBe(d.onibusPorMil[0]!.nome);
    expect(celulas(fatia[0]!)[2]).toBe(d.onibusPct[0]!.nome);
  });

  it("recorte UF (SP): só municípios do estado nos cartões de ônibus", () => {
    const filtro = { regiao: null, uf: "SP" as const };
    const d = montarDestaques(dados, {}, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const onibus = l.filter(
      (x) =>
        x.startsWith("Mais ônibus por 1.000 hab.;") ||
        x.startsWith("Maior fatia de ônibus;"),
    );
    expect(onibus.length).toBeGreaterThan(0);
    for (const x of onibus) {
      expect(celulas(x)[3]).toBe("SP");
    }
    for (const r of [...d.onibusPorMil, ...d.onibusPct]) {
      expect(r.uf).toBe("SP");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-sp.csv",
    );
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, {}, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const onibus = l.filter(
      (x) =>
        x.startsWith("Mais ônibus por 1.000 hab.;") ||
        x.startsWith("Maior fatia de ônibus;"),
    );
    expect(onibus.length).toBeGreaterThan(0);
    for (const x of onibus) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [...d.onibusPorMil, ...d.onibusPct]) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-sudeste.csv",
    );
  });

  it("não mistura categorias de exclusivos com ônibus", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith("Mais ônibus por 1.000 hab.;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Maior fatia de ônibus;"))).toBe(true);
    // Sem índice MM, exclusivos ficam de fora — categorias separadas.
    expect(l.some((x) => x.startsWith("Carros exclusivos;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Motos exclusivas;"))).toBe(false);
  });
});

describe("csvDestaques — cartões de caminhonetes", () => {
  it("Brasil: inclui por 1.000 hab. e fatia de caminhonetes (top 3, BOM UTF-8)", () => {
    const d = montarDestaques(dados);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const porMil = l.filter((x) =>
      x.startsWith("Mais caminhonetes por 1.000 hab.;"),
    );
    const fatia = l.filter((x) => x.startsWith("Maior fatia de caminhonetes;"));
    expect(porMil.length).toBe(3);
    expect(fatia.length).toBe(3);

    expect(d.caminhonetesPorMil.length).toBe(3);
    expect(d.caminhonetesPct.length).toBe(3);
    for (const r of [...d.caminhonetesPorMil, ...d.caminhonetesPct]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    // Posições 1..3 e métricas coerentes com o pódio.
    expect(celulas(porMil[0]!)[1]).toBe("1");
    expect(celulas(porMil[0]!)[4]).toBe("por 1.000 hab.");
    expect(celulas(fatia[0]!)[1]).toBe("1");
    expect(celulas(fatia[0]!)[4]).toBe("%");
    expect(celulas(porMil[0]!)[2]).toBe(d.caminhonetesPorMil[0]!.nome);
    expect(celulas(fatia[0]!)[2]).toBe(d.caminhonetesPct[0]!.nome);
  });

  it("recorte UF (MT): só municípios do estado nos cartões de caminhonetes", () => {
    const filtro = { regiao: null, uf: "MT" as const };
    const d = montarDestaques(dados, {}, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const caminhonetes = l.filter(
      (x) =>
        x.startsWith("Mais caminhonetes por 1.000 hab.;") ||
        x.startsWith("Maior fatia de caminhonetes;"),
    );
    expect(caminhonetes.length).toBeGreaterThan(0);
    for (const x of caminhonetes) {
      expect(celulas(x)[3]).toBe("MT");
    }
    for (const r of [...d.caminhonetesPorMil, ...d.caminhonetesPct]) {
      expect(r.uf).toBe("MT");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-mt.csv",
    );
  });

  it("recorte Região Centro-Oeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "centro-oeste" as const, uf: null };
    const d = montarDestaques(dados, {}, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsCo = new Set(REGIOES.find((r) => r.slug === "centro-oeste")!.ufs);
    const caminhonetes = l.filter(
      (x) =>
        x.startsWith("Mais caminhonetes por 1.000 hab.;") ||
        x.startsWith("Maior fatia de caminhonetes;"),
    );
    expect(caminhonetes.length).toBeGreaterThan(0);
    for (const x of caminhonetes) {
      expect(ufsCo.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [...d.caminhonetesPorMil, ...d.caminhonetesPct]) {
      expect(ufsCo.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-centro-oeste.csv",
    );
  });

  it("não mistura categorias de exclusivos com caminhonetes", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(
      l.some((x) => x.startsWith("Mais caminhonetes por 1.000 hab.;")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Maior fatia de caminhonetes;"))).toBe(
      true,
    );
    // Sem índice MM, exclusivos ficam de fora — categorias separadas.
    expect(l.some((x) => x.startsWith("Carros exclusivos;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Motos exclusivas;"))).toBe(false);
  });
});

describe("csvDestaques — cartões de diesel e GNV (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };

  it("Brasil: inclui diesel e GNV (top 3, BOM UTF-8) com combustível carregado", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const diesel = l.filter((x) => x.startsWith("Mais veículos a diesel (%);"));
    const gnv = l.filter((x) => x.startsWith("Mais veículos a GNV (%);"));
    expect(diesel.length).toBe(3);
    expect(gnv.length).toBe(3);

    expect(d.diesel.length).toBe(3);
    expect(d.gnv.length).toBe(3);
    for (const r of [...d.diesel, ...d.gnv]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    expect(celulas(diesel[0]!)[1]).toBe("1");
    expect(celulas(diesel[0]!)[4]).toBe("%");
    expect(celulas(gnv[0]!)[1]).toBe("1");
    expect(celulas(gnv[0]!)[4]).toBe("%");
    expect(celulas(diesel[0]!)[2]).toBe(d.diesel[0]!.nome);
    expect(celulas(gnv[0]!)[2]).toBe(d.gnv[0]!.nome);
  });

  it("recorte UF (RJ): só municípios do estado nos cartões de diesel/GNV", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos a diesel (%);") ||
        x.startsWith("Mais veículos a GNV (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of [...d.diesel, ...d.gnv]) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-rj.csv",
    );
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos a diesel (%);") ||
        x.startsWith("Mais veículos a GNV (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [...d.diesel, ...d.gnv]) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-sudeste.csv",
    );
  });

  it("sem combustível: diesel e GNV não entram no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos a GNV (%);"))).toBe(false);
  });
});

describe("csvDestaques — cartões de flex, etanol e gasolina (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };

  it("Brasil: inclui flex, etanol e gasolina (top 3, BOM UTF-8) com combustível carregado", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const flex = l.filter((x) => x.startsWith("Mais veículos flex (%);"));
    const etanol = l.filter((x) => x.startsWith("Mais veículos a etanol (%);"));
    const gasolina = l.filter((x) =>
      x.startsWith("Mais veículos a gasolina (%);"),
    );
    expect(flex.length).toBe(3);
    expect(etanol.length).toBe(3);
    expect(gasolina.length).toBe(3);

    expect(d.flex.length).toBe(3);
    expect(d.etanol.length).toBe(3);
    expect(d.gasolina.length).toBe(3);
    for (const r of [...d.flex, ...d.etanol, ...d.gasolina]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    expect(celulas(flex[0]!)[1]).toBe("1");
    expect(celulas(flex[0]!)[4]).toBe("%");
    expect(celulas(etanol[0]!)[1]).toBe("1");
    expect(celulas(etanol[0]!)[4]).toBe("%");
    expect(celulas(gasolina[0]!)[1]).toBe("1");
    expect(celulas(gasolina[0]!)[4]).toBe("%");
    expect(celulas(flex[0]!)[2]).toBe(d.flex[0]!.nome);
    expect(celulas(etanol[0]!)[2]).toBe(d.etanol[0]!.nome);
    expect(celulas(gasolina[0]!)[2]).toBe(d.gasolina[0]!.nome);
  });

  it("recorte UF (RJ): só municípios do estado nos cartões de flex/etanol/gasolina", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos flex (%);") ||
        x.startsWith("Mais veículos a etanol (%);") ||
        x.startsWith("Mais veículos a gasolina (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of [...d.flex, ...d.etanol, ...d.gasolina]) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-rj.csv",
    );
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos flex (%);") ||
        x.startsWith("Mais veículos a etanol (%);") ||
        x.startsWith("Mais veículos a gasolina (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [...d.flex, ...d.etanol, ...d.gasolina]) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-sudeste.csv",
    );
  });

  it("sem combustível: flex, etanol e gasolina não entram no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith("Mais veículos flex (%);"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos a etanol (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos a gasolina (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão híbridos gasolina/elétrico (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos híbridos gasolina/elétrico (%);";

  it("Brasil: inclui gasolina/elétrico (top 3, BOM UTF-8) logo depois de gasolina", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const hibrido = l.filter((x) => x.startsWith(TITULO));
    expect(hibrido.length).toBe(3);
    expect(d.gasolinaEletrico.length).toBe(3);
    for (const r of d.gasolinaEletrico) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(hibrido[0]!)[1]).toBe("1");
    expect(celulas(hibrido[0]!)[4]).toBe("%");
    expect(celulas(hibrido[0]!)[2]).toBe(d.gasolinaEletrico[0]!.nome);
    const gasolina = l.findIndex((x) =>
      x.startsWith("Mais veículos a gasolina (%);"),
    );
    expect(gasolina).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(hibrido[0]!)).toBeGreaterThan(gasolina);
  });

  it("recorte UF (RJ): só municípios do estado no cartão gasolina/elétrico", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.gasolinaEletrico) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.gasolinaEletrico) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: gasolina/elétrico não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca hev: CSV filtrado traz o cartão gasolina/elétrico", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "hev"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão híbridos flex (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos híbridos flex (%);";

  it("Brasil: inclui híbrido flex (top 3, BOM UTF-8) logo depois de gasolina/elétrico", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const hibrido = l.filter((x) => x.startsWith(TITULO));
    expect(hibrido.length).toBe(3);
    expect(d.gasolinaAlcoolEletrico.length).toBe(3);
    for (const r of d.gasolinaAlcoolEletrico) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(hibrido[0]!)[1]).toBe("1");
    expect(celulas(hibrido[0]!)[4]).toBe("%");
    expect(celulas(hibrido[0]!)[2]).toBe(d.gasolinaAlcoolEletrico[0]!.nome);
    const gasolinaEletrico = l.findIndex((x) =>
      x.startsWith("Mais veículos híbridos gasolina/elétrico (%);"),
    );
    expect(gasolinaEletrico).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(hibrido[0]!)).toBeGreaterThan(gasolinaEletrico);
  });

  it("recorte UF (RJ): só municípios do estado no cartão híbrido flex", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.gasolinaAlcoolEletrico) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.gasolinaAlcoolEletrico) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: híbrido flex não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca hibrido flex: CSV filtrado traz o cartão híbrido flex", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "hibrido flex"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão híbridos plug-in (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos híbridos plug-in (%);";

  it("Brasil: inclui híbrido plug-in (top 3, BOM UTF-8) logo depois de híbrido flex", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const hibrido = l.filter((x) => x.startsWith(TITULO));
    expect(hibrido.length).toBe(3);
    expect(d.hibridoPlugIn.length).toBe(3);
    for (const r of d.hibridoPlugIn) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(hibrido[0]!)[1]).toBe("1");
    expect(celulas(hibrido[0]!)[4]).toBe("%");
    expect(celulas(hibrido[0]!)[2]).toBe(d.hibridoPlugIn[0]!.nome);
    const gasolinaEletrico = l.findIndex((x) =>
      x.startsWith("Mais veículos híbridos flex (%);"),
    );
    expect(gasolinaEletrico).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(hibrido[0]!)).toBeGreaterThan(gasolinaEletrico);
  });

  it("recorte UF (RJ): só municípios do estado no cartão híbrido plug-in", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.hibridoPlugIn) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.hibridoPlugIn) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: híbrido plug-in não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca phev: CSV filtrado traz o cartão híbrido plug-in", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "phev"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão flex + GNV (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos flex + GNV (%);";

  it("Brasil: inclui flex + GNV (top 3, BOM UTF-8) logo depois de híbrido plug-in", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const flexGnv = l.filter((x) => x.startsWith(TITULO));
    expect(flexGnv.length).toBe(3);
    expect(d.flexGnv.length).toBe(3);
    for (const r of d.flexGnv) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(flexGnv[0]!)[1]).toBe("1");
    expect(celulas(flexGnv[0]!)[4]).toBe("%");
    expect(celulas(flexGnv[0]!)[2]).toBe(d.flexGnv[0]!.nome);
    const hibridoPlugIn = l.findIndex((x) =>
      x.startsWith("Mais veículos híbridos plug-in (%);"),
    );
    expect(hibridoPlugIn).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(flexGnv[0]!)).toBeGreaterThan(hibridoPlugIn);
  });

  it("recorte UF (RJ): só municípios do estado no cartão flex + GNV", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.flexGnv) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.flexGnv) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: flex + GNV não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca trifuel: CSV filtrado traz o cartão flex + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "trifuel"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão gasolina + GNV (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos gasolina + GNV (%);";

  it("Brasil: inclui gasolina + GNV (top 3, BOM UTF-8) logo depois de flex + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const gasolinaGnv = l.filter((x) => x.startsWith(TITULO));
    expect(gasolinaGnv.length).toBe(3);
    expect(d.gasolinaGnv.length).toBe(3);
    for (const r of d.gasolinaGnv) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(gasolinaGnv[0]!)[1]).toBe("1");
    expect(celulas(gasolinaGnv[0]!)[4]).toBe("%");
    expect(celulas(gasolinaGnv[0]!)[2]).toBe(d.gasolinaGnv[0]!.nome);
    const flexGnv = l.findIndex((x) =>
      x.startsWith("Mais veículos flex + GNV (%);"),
    );
    expect(flexGnv).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(gasolinaGnv[0]!)).toBeGreaterThan(flexGnv);
  });

  it("recorte UF (RJ): só municípios do estado no cartão gasolina + GNV", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.gasolinaGnv) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.gasolinaGnv) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: gasolina + GNV não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca gasolina gnv: CSV filtrado traz o cartão gasolina + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "gasolina gnv"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão híbridos (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos híbridos (%);";

  it("Brasil: inclui híbridos (top 3, BOM UTF-8) logo depois de gasolina + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const hibridoCsv = l.filter((x) => x.startsWith(TITULO));
    expect(hibridoCsv.length).toBe(3);
    expect(d.hibrido.length).toBe(3);
    for (const r of d.hibrido) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(hibridoCsv[0]!)[1]).toBe("1");
    expect(celulas(hibridoCsv[0]!)[4]).toBe("%");
    expect(celulas(hibridoCsv[0]!)[2]).toBe(d.hibrido[0]!.nome);
    const gasolinaGnv = l.findIndex((x) =>
      x.startsWith("Mais veículos gasolina + GNV (%);"),
    );
    expect(gasolinaGnv).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(hibridoCsv[0]!)).toBeGreaterThan(gasolinaGnv);
  });

  it("recorte UF (RJ): só municípios do estado no cartão híbridos", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.hibrido) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.hibrido) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: híbridos não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca hibrido puro: CSV filtrado traz o cartão híbridos", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "hibrido puro"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão híbridos diesel/elétrico (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos híbridos diesel/elétrico (%);";

  it("Brasil: inclui híbridos diesel/elétrico (top 3, BOM UTF-8) logo depois de híbridos", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const dieselEletricoCsv = l.filter((x) => x.startsWith(TITULO));
    expect(dieselEletricoCsv.length).toBe(3);
    expect(d.dieselEletrico.length).toBe(3);
    for (const r of d.dieselEletrico) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(dieselEletricoCsv[0]!)[1]).toBe("1");
    expect(celulas(dieselEletricoCsv[0]!)[4]).toBe("%");
    expect(celulas(dieselEletricoCsv[0]!)[2]).toBe(d.dieselEletrico[0]!.nome);
    const hibrido = l.findIndex((x) =>
      x.startsWith("Mais veículos híbridos (%);"),
    );
    expect(hibrido).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(dieselEletricoCsv[0]!)).toBeGreaterThan(hibrido);
  });

  it("recorte UF (RJ): só municípios do estado no cartão híbridos diesel/elétrico", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.dieselEletrico) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.dieselEletrico) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: híbridos diesel/elétrico não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca hibrido diesel: CSV filtrado traz o cartão híbridos diesel/elétrico", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "hibrido diesel"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
  });
});
describe("csvDestaques — cartão álcool + GNV (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos álcool + GNV (%);";

  it("Brasil: inclui álcool + GNV (top 3, BOM UTF-8) logo depois de híbridos diesel/elétrico", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const alcoolGnvCsv = l.filter((x) => x.startsWith(TITULO));
    expect(alcoolGnvCsv.length).toBe(3);
    expect(d.alcoolGnv.length).toBe(3);
    for (const r of d.alcoolGnv) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(alcoolGnvCsv[0]!)[1]).toBe("1");
    expect(celulas(alcoolGnvCsv[0]!)[4]).toBe("%");
    expect(celulas(alcoolGnvCsv[0]!)[2]).toBe(d.alcoolGnv[0]!.nome);
    const hibrido = l.findIndex((x) =>
      x.startsWith("Mais veículos híbridos diesel/elétrico (%);"),
    );
    expect(hibrido).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(alcoolGnvCsv[0]!)).toBeGreaterThan(hibrido);
  });

  it("recorte UF (RJ): só municípios do estado no cartão álcool + GNV", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.alcoolGnv) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.alcoolGnv) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: álcool + GNV não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca alcool gnv: CSV filtrado traz o cartão álcool + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "alcool gnv"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos a etanol (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão elétrico (fonte externa) (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos elétricos (fonte externa) (%);";

  it("Brasil: inclui elétrico (fonte externa) (top 3, BOM UTF-8) logo depois de álcool + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const efeCsv = l.filter((x) => x.startsWith(TITULO));
    expect(efeCsv.length).toBe(3);
    expect(d.eletricoFonteExterna.length).toBe(3);
    for (const r of d.eletricoFonteExterna) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(efeCsv[0]!)[1]).toBe("1");
    expect(celulas(efeCsv[0]!)[4]).toBe("%");
    expect(celulas(efeCsv[0]!)[2]).toBe(d.eletricoFonteExterna[0]!.nome);
    const alcoolGnv = l.findIndex((x) =>
      x.startsWith("Mais veículos álcool + GNV (%);"),
    );
    expect(alcoolGnv).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(efeCsv[0]!)).toBeGreaterThan(alcoolGnv);
  });

  it("recorte UF (RJ): só municípios do estado no cartão elétrico (fonte externa)", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.eletricoFonteExterna) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.eletricoFonteExterna) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: elétrico (fonte externa) não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca fonte externa: CSV filtrado traz o cartão elétrico (fonte externa)", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "fonte externa"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão elétrico (fonte interna) (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos elétricos (fonte interna) (%);";

  it("Brasil: inclui elétrico (fonte interna) (top 3, BOM UTF-8) logo depois de elétrico (fonte externa)", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const efiCsv = l.filter((x) => x.startsWith(TITULO));
    expect(efiCsv.length).toBe(3);
    expect(d.eletricoFonteInterna.length).toBe(3);
    for (const r of d.eletricoFonteInterna) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(efiCsv[0]!)[1]).toBe("1");
    expect(celulas(efiCsv[0]!)[4]).toBe("%");
    expect(celulas(efiCsv[0]!)[2]).toBe(d.eletricoFonteInterna[0]!.nome);
    const externa = l.findIndex((x) =>
      x.startsWith("Mais veículos elétricos (fonte externa) (%);"),
    );
    expect(externa).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(efiCsv[0]!)).toBeGreaterThan(externa);
  });

  it("recorte UF (RJ): só municípios do estado no cartão elétrico (fonte interna)", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.eletricoFonteInterna) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.eletricoFonteInterna) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: elétrico (fonte interna) não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca fonte interna: CSV filtrado traz o cartão elétrico (fonte interna)", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "fonte interna"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão gasolina / gás natural (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos gasolina / gás natural (%);";

  it("Brasil: inclui gasolina / gás natural (top 3, BOM UTF-8) logo depois de elétrico (fonte interna)", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const ggnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(ggnCsv.length).toBe(3);
    expect(d.gasolinaGasNatural.length).toBe(3);
    for (const r of d.gasolinaGasNatural) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(ggnCsv[0]!)[1]).toBe("1");
    expect(celulas(ggnCsv[0]!)[4]).toBe("%");
    expect(celulas(ggnCsv[0]!)[2]).toBe(d.gasolinaGasNatural[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos elétricos (fonte interna) (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(ggnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (RJ): só municípios do estado no cartão gasolina / gás natural", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.gasolinaGasNatural) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.gasolinaGasNatural) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: gasolina / gás natural não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca gasol gas natural: CSV filtrado traz o cartão gasolina / gás natural", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "gasol gas natural"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão gás metano (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos a gás metano (%);";

  it("Brasil: inclui gás metano (top 3, BOM UTF-8) logo depois de gasolina / gás natural", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const gmCsv = l.filter((x) => x.startsWith(TITULO));
    expect(gmCsv.length).toBe(3);
    expect(d.gasMetano.length).toBe(3);
    for (const r of d.gasMetano) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(gmCsv[0]!)[1]).toBe("1");
    expect(celulas(gmCsv[0]!)[4]).toBe("%");
    expect(celulas(gmCsv[0]!)[2]).toBe(d.gasMetano[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos gasolina / gás natural (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(gmCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (RJ): só municípios do estado no cartão gás metano", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.gasMetano) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.gasMetano) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: gás metano não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca gas metano: CSV filtrado traz o cartão gás metano", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "gas metano"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão álcool / gás natural (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos álcool / gás natural (%);";

  it("Brasil: inclui álcool / gás natural (top 3, BOM UTF-8) logo depois de gás metano", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const agnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(agnCsv.length).toBe(3);
    expect(d.alcoolGasNatural.length).toBe(3);
    for (const r of d.alcoolGasNatural) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(agnCsv[0]!)[1]).toBe("1");
    expect(celulas(agnCsv[0]!)[4]).toBe("%");
    expect(celulas(agnCsv[0]!)[2]).toBe(d.alcoolGasNatural[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos a gás metano (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(agnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (RJ): só municípios do estado no cartão álcool / gás natural", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.alcoolGasNatural) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.alcoolGasNatural) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: álcool / gás natural não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca alcool/gas natural: CSV filtrado traz o cartão álcool / gás natural", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "alcool/gas natural"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão diesel + GNV (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos diesel + GNV (%);";

  it("Brasil: inclui diesel + GNV (top 3, BOM UTF-8) logo depois de álcool / gás natural", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const agnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(agnCsv.length).toBe(3);
    expect(d.dieselGnv.length).toBe(3);
    for (const r of d.dieselGnv) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(agnCsv[0]!)[1]).toBe("1");
    expect(celulas(agnCsv[0]!)[4]).toBe("%");
    expect(celulas(agnCsv[0]!)[2]).toBe(d.dieselGnv[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos álcool / gás natural (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(agnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (RJ): só municípios do estado no cartão diesel + GNV", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.dieselGnv) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.dieselGnv) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: diesel + GNV não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca diesel/gnv: CSV filtrado traz o cartão diesel + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "diesel/gnv"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão gasogênio (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos a gasogênio (%);";

  it("Brasil: inclui gasogênio (top 3, BOM UTF-8) logo depois de diesel + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const agnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(agnCsv.length).toBe(3);
    expect(d.gasogenio.length).toBe(3);
    for (const r of d.gasogenio) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(agnCsv[0]!)[1]).toBe("1");
    expect(celulas(agnCsv[0]!)[4]).toBe("%");
    expect(celulas(agnCsv[0]!)[2]).toBe(d.gasogenio[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos diesel + GNV (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(agnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (RJ): só municípios do estado no cartão gasogênio", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.gasogenio) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.gasogenio) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: gasogênio não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca gasogênio: CSV filtrado traz o cartão gasogênio", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "gasogênio"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão GNL (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos a GNL (%);";

  it("Brasil: inclui GNL (top 3, BOM UTF-8) logo depois de gasogênio", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const agnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(agnCsv.length).toBe(3);
    expect(d.gnl.length).toBe(3);
    for (const r of d.gnl) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(agnCsv[0]!)[1]).toBe("1");
    expect(celulas(agnCsv[0]!)[4]).toBe("%");
    expect(celulas(agnCsv[0]!)[2]).toBe(d.gnl[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos a gasogênio (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(agnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (RJ): só municípios do estado no cartão GNL", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.gnl) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.gnl) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: GNL não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca GNL: CSV filtrado traz o cartão GNL", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "gnl"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão diesel / gás natural (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos diesel / gás natural (%);";

  it("Brasil: inclui diesel / gás natural (top 3, BOM UTF-8) logo depois de GNL", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const agnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(agnCsv.length).toBe(3);
    expect(d.dieselGasNatural.length).toBe(3);
    for (const r of d.dieselGasNatural) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(agnCsv[0]!)[1]).toBe("1");
    expect(celulas(agnCsv[0]!)[4]).toBe("%");
    expect(celulas(agnCsv[0]!)[2]).toBe(d.dieselGasNatural[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos a GNL (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(agnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (RJ): só municípios do estado no cartão diesel / gás natural", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.dieselGasNatural) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.dieselGasNatural) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: diesel / gás natural não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca diesel/gas natural: CSV filtrado traz o cartão diesel / gás natural", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "diesel/gas natural"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão célula de combustível (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos a célula de combustível (%);";

  it("Brasil: inclui célula de combustível (top 3, BOM UTF-8) logo depois de diesel / gás natural", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const agnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(agnCsv.length).toBe(3);
    expect(d.celulaCombustivel.length).toBe(3);
    for (const r of d.celulaCombustivel) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(agnCsv[0]!)[1]).toBe("1");
    expect(celulas(agnCsv[0]!)[4]).toBe("%");
    expect(celulas(agnCsv[0]!)[2]).toBe(d.celulaCombustivel[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos diesel / gás natural (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(agnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (RJ): só municípios do estado no cartão célula de combustível", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of d.celulaCombustivel) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.celulaCombustivel) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: célula de combustível não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca celula: CSV filtrado traz o cartão célula de combustível", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "celula"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
  });
});

describe("csvDestaques — cartão etanol / elétrico (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos etanol / elétrico (%);";

  it("Brasil: inclui etanol / elétrico (top 3, BOM UTF-8) logo depois de célula de combustível", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const agnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(agnCsv.length).toBe(3);
    expect(d.etanolEletrico.length).toBe(3);
    for (const r of d.etanolEletrico) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(agnCsv[0]!)[1]).toBe("1");
    expect(celulas(agnCsv[0]!)[4]).toBe("%");
    expect(celulas(agnCsv[0]!)[2]).toBe(d.etanolEletrico[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos a célula de combustível (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(agnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (SP): só municípios do estado no cartão etanol / elétrico", () => {
    const filtro = { regiao: null, uf: "SP" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("SP");
    }
    for (const r of d.etanolEletrico) {
      expect(r.uf).toBe("SP");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.etanolEletrico) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: etanol / elétrico não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca etanol / elétrico: CSV filtrado traz o cartão etanol / elétrico", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "etanol / elétrico"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
    expect(
      l.some((x) => x.startsWith("Mais veículos a célula de combustível (%);")),
    ).toBe(false);
  });
});

describe("csvDestaques — cartão híbrido + GNV (%)", () => {
  const combustivelMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/combustivel.json");
  const dimMeta = ler<{
    dimensoes: { combustivel: { categorias: { slug: string }[] } };
  }>("dim/meta.json");
  const categoriasComb = dimMeta.dimensoes.combustivel.categorias.map(
    (c) => c.slug,
  );
  const extrasComb = {
    combustivel: { mapa: combustivelMapa, categorias: categoriasComb },
  };
  const TITULO = "Mais veículos híbrido + GNV (%);";

  it("Brasil: inclui híbrido + GNV (top 3, BOM UTF-8) logo depois de etanol / elétrico", () => {
    const d = montarDestaques(dados, extrasComb);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    const agnCsv = l.filter((x) => x.startsWith(TITULO));
    expect(agnCsv.length).toBe(3);
    expect(d.hibridoGnv.length).toBe(3);
    for (const r of d.hibridoGnv) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(celulas(agnCsv[0]!)[1]).toBe("1");
    expect(celulas(agnCsv[0]!)[4]).toBe("%");
    expect(celulas(agnCsv[0]!)[2]).toBe(d.hibridoGnv[0]!.nome);
    const interna = l.findIndex((x) =>
      x.startsWith("Mais veículos etanol / elétrico (%);"),
    );
    expect(interna).toBeGreaterThanOrEqual(0);
    expect(l.indexOf(agnCsv[0]!)).toBeGreaterThan(interna);
  });

  it("recorte UF (PB): só municípios do estado no cartão híbrido + GNV", () => {
    const filtro = { regiao: null, uf: "PB" as const };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("PB");
    }
    for (const r of d.hibridoGnv) {
      expect(r.uf).toBe("PB");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("recorte Região Nordeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "nordeste" as const, uf: null };
    const d = montarDestaques(dados, extrasComb, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const linhas = l.filter((x) => x.startsWith(TITULO));
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsNe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of d.hibridoGnv) {
      expect(ufsNe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
  });

  it("sem combustível: híbrido + GNV não entra no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith(TITULO))).toBe(false);
  });

  it("busca híbrido + GNV: CSV filtrado traz o cartão híbrido + GNV", () => {
    const d = montarDestaques(dados, extrasComb);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "híbrido + GNV"),
    );
    expect(l.some((x) => x.startsWith(TITULO))).toBe(true);
    expect(l.some((x) => x.startsWith("Mais elétricos e híbridos (%);"))).toBe(
      false,
    );
    expect(
      l.some((x) => x.startsWith("Mais veículos etanol / elétrico (%);")),
    ).toBe(false);
  });
});

describe("csvDestaques — alta potência (200+ cv), coleção, carga, misto, tração e especial", () => {
  const potenciaMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/potencia.json");
  const especieMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/especie.json");
  const dimMeta = ler<{
    dimensoes: {
      potencia: { categorias: { slug: string }[] };
      especie: { categorias: { slug: string }[] };
    };
  }>("dim/meta.json");
  const categoriasPot = dimMeta.dimensoes.potencia.categorias.map(
    (c) => c.slug,
  );
  const categoriasEsp = dimMeta.dimensoes.especie.categorias.map((c) => c.slug);
  const extrasDim = {
    potencia: { mapa: potenciaMapa, categorias: categoriasPot },
    especie: { mapa: especieMapa, categorias: categoriasEsp },
  };

  it("Brasil: inclui alta potência, coleção, carga, misto, tração e especial (top 3, BOM UTF-8)", () => {
    const d = montarDestaques(dados, extrasDim);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const pot = l.filter((x) =>
      x.startsWith("Mais veículos de alta potência (200+ cv, %);"),
    );
    const pAcima500 = l.filter((x) =>
      x.startsWith("Mais veículos acima de 500 cv (%);"),
    );
    const p301 = l.filter((x) =>
      x.startsWith("Mais veículos de 301 a 500 cv (%);"),
    );
    const p201 = l.filter((x) =>
      x.startsWith("Mais veículos de 201 a 300 cv (%);"),
    );
    const p151 = l.filter((x) =>
      x.startsWith("Mais veículos de 151 a 200 cv (%);"),
    );
    const p126 = l.filter((x) =>
      x.startsWith("Mais veículos de 126 a 150 cv (%);"),
    );
    const p101 = l.filter((x) =>
      x.startsWith("Mais veículos de 101 a 125 cv (%);"),
    );
    const p76 = l.filter((x) =>
      x.startsWith("Mais veículos de 76 a 100 cv (%);"),
    );
    const p51 = l.filter((x) =>
      x.startsWith("Mais veículos de 51 a 75 cv (%);"),
    );
    const p21 = l.filter((x) =>
      x.startsWith("Mais veículos de 21 a 50 cv (%);"),
    );
    const pAte20 = l.filter((x) =>
      x.startsWith("Mais veículos de até 20 cv (%);"),
    );
    const col = l.filter((x) =>
      x.startsWith("Mais veículos de coleção (por 100 mil hab.);"),
    );
    const car = l.filter((x) => x.startsWith("Mais veículos de carga (%);"));
    const mis = l.filter((x) => x.startsWith("Mais veículos mistos (%);"));
    const tra = l.filter((x) => x.startsWith("Mais veículos de tração (%);"));
    const esp = l.filter((x) => x.startsWith("Mais veículos especiais (%);"));
    const cor = l.filter((x) => x.startsWith("Mais veículos de corrida (%);"));
    const pas = l.filter((x) =>
      x.startsWith("Mais veículos de passageiros (%);"),
    );
    expect(pot.length).toBe(3);
    expect(pAcima500.length).toBe(3);
    expect(p301.length).toBe(3);
    expect(p201.length).toBe(3);
    expect(p151.length).toBe(3);
    expect(p126.length).toBe(3);
    expect(p101.length).toBe(3);
    expect(p76.length).toBe(3);
    expect(p51.length).toBe(3);
    expect(p21.length).toBe(3);
    expect(pAte20.length).toBe(3);
    expect(col.length).toBe(3);
    expect(car.length).toBe(3);
    expect(mis.length).toBe(3);
    expect(tra.length).toBe(3);
    expect(esp.length).toBe(3);
    expect(cor.length).toBe(3);
    expect(pas.length).toBe(3);

    expect(d.altaPotencia.length).toBe(3);
    expect(d.potencia151a200.length).toBe(3);
    expect(d.potencia126a150.length).toBe(3);
    expect(d.potencia101a125.length).toBe(3);
    expect(d.potencia76a100.length).toBe(3);
    expect(d.potencia51a75.length).toBe(3);
    expect(d.colecao.length).toBe(3);
    expect(d.carga.length).toBe(3);
    expect(d.misto.length).toBe(3);
    expect(d.tracao.length).toBe(3);
    expect(d.especial.length).toBe(3);
    expect(d.corrida.length).toBe(3);
    expect(d.passageiro.length).toBe(3);
    for (const r of [
      ...d.altaPotencia,
      ...d.potenciaAcima500,
      ...d.potencia301a500,
      ...d.potencia201a300,
      ...d.potencia151a200,
      ...d.potencia126a150,
      ...d.potencia101a125,
      ...d.potencia76a100,
      ...d.potencia51a75,
      ...d.potencia21a50,
      ...d.potenciaAte20,
      ...d.colecao,
      ...d.carga,
      ...d.misto,
      ...d.tracao,
      ...d.especial,
      ...d.corrida,
      ...d.passageiro,
    ]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    expect(celulas(pot[0]!)[1]).toBe("1");
    expect(celulas(pot[0]!)[4]).toBe("%");
    expect(celulas(col[0]!)[1]).toBe("1");
    expect(celulas(col[0]!)[4]).toBe("por 100 mil hab.");
    expect(celulas(car[0]!)[1]).toBe("1");
    expect(celulas(car[0]!)[4]).toBe("%");
    expect(celulas(mis[0]!)[1]).toBe("1");
    expect(celulas(mis[0]!)[4]).toBe("%");
    expect(celulas(tra[0]!)[1]).toBe("1");
    expect(celulas(tra[0]!)[4]).toBe("%");
    expect(celulas(esp[0]!)[1]).toBe("1");
    expect(celulas(esp[0]!)[4]).toBe("%");
    expect(celulas(pot[0]!)[2]).toBe(d.altaPotencia[0]!.nome);
    expect(celulas(pAcima500[0]!)[1]).toBe("1");
    expect(celulas(pAcima500[0]!)[4]).toBe("%");
    expect(celulas(pAcima500[0]!)[2]).toBe(d.potenciaAcima500[0]!.nome);
    expect(celulas(p301[0]!)[1]).toBe("1");
    expect(celulas(p301[0]!)[4]).toBe("%");
    expect(celulas(p301[0]!)[2]).toBe(d.potencia301a500[0]!.nome);
    expect(celulas(p201[0]!)[1]).toBe("1");
    expect(celulas(p201[0]!)[4]).toBe("%");
    expect(celulas(p201[0]!)[2]).toBe(d.potencia201a300[0]!.nome);
    expect(celulas(p151[0]!)[1]).toBe("1");
    expect(celulas(p151[0]!)[4]).toBe("%");
    expect(celulas(p151[0]!)[2]).toBe(d.potencia151a200[0]!.nome);
    expect(celulas(p126[0]!)[1]).toBe("1");
    expect(celulas(p126[0]!)[4]).toBe("%");
    expect(celulas(p126[0]!)[2]).toBe(d.potencia126a150[0]!.nome);
    expect(celulas(p101[0]!)[1]).toBe("1");
    expect(celulas(p101[0]!)[4]).toBe("%");
    expect(celulas(p101[0]!)[2]).toBe(d.potencia101a125[0]!.nome);
    expect(celulas(p76[0]!)[1]).toBe("1");
    expect(celulas(p51[0]!)[1]).toBe("1");
    expect(celulas(p21[0]!)[1]).toBe("1");
    expect(celulas(pAte20[0]!)[1]).toBe("1");
    expect(celulas(p76[0]!)[4]).toBe("%");
    expect(celulas(p51[0]!)[4]).toBe("%");
    expect(celulas(p21[0]!)[4]).toBe("%");
    expect(celulas(pAte20[0]!)[4]).toBe("%");
    expect(celulas(p76[0]!)[2]).toBe(d.potencia76a100[0]!.nome);
    expect(celulas(p51[0]!)[2]).toBe(d.potencia51a75[0]!.nome);
    expect(celulas(p21[0]!)[2]).toBe(d.potencia21a50[0]!.nome);
    expect(celulas(pAte20[0]!)[2]).toBe(d.potenciaAte20[0]!.nome);
    expect(celulas(col[0]!)[2]).toBe(d.colecao[0]!.nome);
    expect(celulas(car[0]!)[2]).toBe(d.carga[0]!.nome);
    expect(celulas(mis[0]!)[2]).toBe(d.misto[0]!.nome);
    expect(celulas(tra[0]!)[2]).toBe(d.tracao[0]!.nome);
    expect(celulas(esp[0]!)[2]).toBe(d.especial[0]!.nome);
    expect(celulas(cor[0]!)[1]).toBe("1");
    expect(celulas(cor[0]!)[4]).toBe("%");
    expect(celulas(cor[0]!)[2]).toBe(d.corrida[0]!.nome);
    expect(celulas(pas[0]!)[1]).toBe("1");
    expect(celulas(pas[0]!)[4]).toBe("%");
    expect(celulas(pas[0]!)[2]).toBe(d.passageiro[0]!.nome);
  });

  it("recorte UF (RJ): só municípios do estado nos cartões de potência/coleção/carga/misto/tração/especial", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasDim, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos de alta potência (200+ cv, %);") ||
        x.startsWith("Mais veículos acima de 500 cv (%);") ||
        x.startsWith("Mais veículos de 301 a 500 cv (%);") ||
        x.startsWith("Mais veículos de 201 a 300 cv (%);") ||
        x.startsWith("Mais veículos de 151 a 200 cv (%);") ||
        x.startsWith("Mais veículos de 126 a 150 cv (%);") ||
        x.startsWith("Mais veículos de 101 a 125 cv (%);") ||
        x.startsWith("Mais veículos de 76 a 100 cv (%);") ||
        x.startsWith("Mais veículos de 51 a 75 cv (%);") ||
        x.startsWith("Mais veículos de 21 a 50 cv (%);") ||
        x.startsWith("Mais veículos de até 20 cv (%);") ||
        x.startsWith("Mais veículos de coleção (por 100 mil hab.);") ||
        x.startsWith("Mais veículos de carga (%);") ||
        x.startsWith("Mais veículos mistos (%);") ||
        x.startsWith("Mais veículos de tração (%);") ||
        x.startsWith("Mais veículos especiais (%);") ||
        x.startsWith("Mais veículos de corrida (%);") ||
        x.startsWith("Mais veículos de passageiros (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of [
      ...d.altaPotencia,
      ...d.potenciaAcima500,
      ...d.potencia301a500,
      ...d.potencia201a300,
      ...d.potencia151a200,
      ...d.potencia126a150,
      ...d.potencia101a125,
      ...d.potencia76a100,
      ...d.potencia51a75,
      ...d.potencia21a50,
      ...d.potenciaAte20,
      ...d.colecao,
      ...d.carga,
      ...d.misto,
      ...d.tracao,
      ...d.especial,
      ...d.corrida,
      ...d.passageiro,
    ]) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-rj.csv",
    );
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasDim, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos de alta potência (200+ cv, %);") ||
        x.startsWith("Mais veículos acima de 500 cv (%);") ||
        x.startsWith("Mais veículos de 301 a 500 cv (%);") ||
        x.startsWith("Mais veículos de 201 a 300 cv (%);") ||
        x.startsWith("Mais veículos de 151 a 200 cv (%);") ||
        x.startsWith("Mais veículos de 126 a 150 cv (%);") ||
        x.startsWith("Mais veículos de 101 a 125 cv (%);") ||
        x.startsWith("Mais veículos de 76 a 100 cv (%);") ||
        x.startsWith("Mais veículos de 51 a 75 cv (%);") ||
        x.startsWith("Mais veículos de 21 a 50 cv (%);") ||
        x.startsWith("Mais veículos de até 20 cv (%);") ||
        x.startsWith("Mais veículos de coleção (por 100 mil hab.);") ||
        x.startsWith("Mais veículos de carga (%);") ||
        x.startsWith("Mais veículos mistos (%);") ||
        x.startsWith("Mais veículos de tração (%);") ||
        x.startsWith("Mais veículos especiais (%);") ||
        x.startsWith("Mais veículos de corrida (%);") ||
        x.startsWith("Mais veículos de passageiros (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [
      ...d.altaPotencia,
      ...d.potenciaAcima500,
      ...d.potencia301a500,
      ...d.potencia201a300,
      ...d.potencia151a200,
      ...d.potencia126a150,
      ...d.potencia101a125,
      ...d.potencia76a100,
      ...d.potencia51a75,
      ...d.potencia21a50,
      ...d.potenciaAte20,
      ...d.colecao,
      ...d.carga,
      ...d.misto,
      ...d.tracao,
      ...d.especial,
      ...d.corrida,
      ...d.passageiro,
    ]) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-sudeste.csv",
    );
  });

  it("sem potência/espécie: alta potência, coleção, carga, misto, tração e especial não entram no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos de alta potência (200+ cv, %);"),
      ),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos acima de 500 cv (%);")),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos de 301 a 500 cv (%);")),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos de 201 a 300 cv (%);")),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos de 151 a 200 cv (%);")),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos de 126 a 150 cv (%);")),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos de 101 a 125 cv (%);")),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos de 76 a 100 cv (%);")),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos de 51 a 75 cv (%);")),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos de 21 a 50 cv (%);")),
    ).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos de até 20 cv (%);"))).toBe(
      false,
    );
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos de coleção (por 100 mil hab.);"),
      ),
    ).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos de carga (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos mistos (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos de tração (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos especiais (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos de corrida (%);"))).toBe(
      false,
    );
    expect(
      l.some((x) => x.startsWith("Mais veículos de passageiros (%);")),
    ).toBe(false);
  });
});

describe("csvDestaques — alienação, judicial, roubo/furto e sem restrição", () => {
  const restricaoMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/restricao.json");
  const dimMeta = ler<{
    dimensoes: {
      restricao: { categorias: { slug: string }[] };
    };
  }>("dim/meta.json");
  const categoriasRest = dimMeta.dimensoes.restricao.categorias.map(
    (c) => c.slug,
  );
  const extrasDim = {
    restricao: { mapa: restricaoMapa, categorias: categoriasRest },
  };

  it("Brasil: inclui alienação, judicial, roubo/furto, sem restrição, benefício tributário, arrendamento, restrição administrativa e reserva de domínio (top 3, BOM UTF-8)", () => {
    const d = montarDestaques(dados, extrasDim);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const af = l.filter((x) =>
      x.startsWith("Mais veículos financiados (alienação fiduciária, %);"),
    );
    const rj = l.filter((x) =>
      x.startsWith("Mais veículos com restrição judicial (%);"),
    );
    const rf = l.filter((x) =>
      x.startsWith("Mais veículos com restrição de roubo/furto (%);"),
    );
    const sr = l.filter((x) =>
      x.startsWith("Mais veículos sem restrição (%);"),
    );
    const bt = l.filter((x) => x.startsWith("Mais benefício tributário (%);"));
    const ar = l.filter((x) => x.startsWith("Mais veículos em leasing (%);"));
    const ra = l.filter((x) =>
      x.startsWith("Mais veículos com restrição administrativa (%);"),
    );
    const rd = l.filter((x) =>
      x.startsWith("Mais veículos com reserva de domínio (%);"),
    );
    const pen = l.filter((x) => x.startsWith("Mais veículos com penhor (%);"));
    const baj = l.filter((x) =>
      x.startsWith("Mais veículos com baixa de alienação judicial (%);"),
    );
    expect(af.length).toBe(3);
    expect(rj.length).toBe(3);
    expect(rf.length).toBe(3);
    expect(sr.length).toBe(3);
    expect(bt.length).toBe(3);
    expect(ar.length).toBe(3);
    expect(ra.length).toBe(3);
    expect(rd.length).toBe(3);
    expect(pen.length).toBe(3);
    expect(baj.length).toBe(3);

    expect(d.alienacaoFiduciaria.length).toBe(3);
    expect(d.restricaoJudicial.length).toBe(3);
    expect(d.restricaoRouboFurto.length).toBe(3);
    expect(d.semRestricao.length).toBe(3);
    expect(d.beneficioTributario.length).toBe(3);
    expect(d.arrendamento.length).toBe(3);
    expect(d.restricaoAdministrativa.length).toBe(3);
    expect(d.reservaDeDominio.length).toBe(3);
    expect(d.penhor.length).toBe(3);
    expect(d.baixaAlienacaoJudicial.length).toBe(3);
    for (const r of [
      ...d.alienacaoFiduciaria,
      ...d.restricaoJudicial,
      ...d.restricaoRouboFurto,
      ...d.semRestricao,
      ...d.beneficioTributario,
      ...d.arrendamento,
      ...d.restricaoAdministrativa,
      ...d.reservaDeDominio,
      ...d.penhor,
      ...d.baixaAlienacaoJudicial,
    ]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    expect(celulas(af[0]!)[1]).toBe("1");
    expect(celulas(af[0]!)[4]).toBe("%");
    expect(celulas(rj[0]!)[1]).toBe("1");
    expect(celulas(rj[0]!)[4]).toBe("%");
    expect(celulas(rf[0]!)[1]).toBe("1");
    expect(celulas(rf[0]!)[4]).toBe("%");
    expect(celulas(sr[0]!)[1]).toBe("1");
    expect(celulas(sr[0]!)[4]).toBe("%");
    expect(celulas(bt[0]!)[1]).toBe("1");
    expect(celulas(bt[0]!)[4]).toBe("%");
    expect(celulas(ar[0]!)[1]).toBe("1");
    expect(celulas(ar[0]!)[4]).toBe("%");
    expect(celulas(ra[0]!)[1]).toBe("1");
    expect(celulas(ra[0]!)[4]).toBe("%");
    expect(celulas(rd[0]!)[1]).toBe("1");
    expect(celulas(rd[0]!)[4]).toBe("%");
    expect(celulas(pen[0]!)[1]).toBe("1");
    expect(celulas(pen[0]!)[4]).toBe("%");
    expect(celulas(af[0]!)[2]).toBe(d.alienacaoFiduciaria[0]!.nome);
    expect(celulas(rj[0]!)[2]).toBe(d.restricaoJudicial[0]!.nome);
    expect(celulas(rf[0]!)[2]).toBe(d.restricaoRouboFurto[0]!.nome);
    expect(celulas(sr[0]!)[2]).toBe(d.semRestricao[0]!.nome);
    expect(celulas(bt[0]!)[2]).toBe(d.beneficioTributario[0]!.nome);
    expect(celulas(ar[0]!)[2]).toBe(d.arrendamento[0]!.nome);
    expect(celulas(ra[0]!)[2]).toBe(d.restricaoAdministrativa[0]!.nome);
    expect(celulas(rd[0]!)[2]).toBe(d.reservaDeDominio[0]!.nome);
    expect(celulas(pen[0]!)[2]).toBe(d.penhor[0]!.nome);
    expect(celulas(baj[0]!)[1]).toBe("1");
    expect(celulas(baj[0]!)[4]).toBe("%");
    expect(celulas(baj[0]!)[2]).toBe(d.baixaAlienacaoJudicial[0]!.nome);
  });

  it("recorte UF (RJ): só municípios do estado nos cartões de restrição", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasDim, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos financiados (alienação fiduciária, %);") ||
        x.startsWith("Mais veículos com restrição judicial (%);") ||
        x.startsWith("Mais veículos com restrição de roubo/furto (%);") ||
        x.startsWith("Mais veículos sem restrição (%);") ||
        x.startsWith("Mais benefício tributário (%);") ||
        x.startsWith("Mais veículos em leasing (%);") ||
        x.startsWith("Mais veículos com restrição administrativa (%);") ||
        x.startsWith("Mais veículos com reserva de domínio (%);") ||
        x.startsWith("Mais veículos com penhor (%);") ||
        x.startsWith("Mais veículos com baixa de alienação judicial (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of [
      ...d.alienacaoFiduciaria,
      ...d.restricaoJudicial,
      ...d.restricaoRouboFurto,
      ...d.semRestricao,
      ...d.beneficioTributario,
      ...d.arrendamento,
      ...d.restricaoAdministrativa,
      ...d.reservaDeDominio,
      ...d.penhor,
      ...d.baixaAlienacaoJudicial,
    ]) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-rj.csv",
    );
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasDim, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos financiados (alienação fiduciária, %);") ||
        x.startsWith("Mais veículos com restrição judicial (%);") ||
        x.startsWith("Mais veículos com restrição de roubo/furto (%);") ||
        x.startsWith("Mais veículos sem restrição (%);") ||
        x.startsWith("Mais benefício tributário (%);") ||
        x.startsWith("Mais veículos em leasing (%);") ||
        x.startsWith("Mais veículos com restrição administrativa (%);") ||
        x.startsWith("Mais veículos com reserva de domínio (%);") ||
        x.startsWith("Mais veículos com penhor (%);") ||
        x.startsWith("Mais veículos com baixa de alienação judicial (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [
      ...d.alienacaoFiduciaria,
      ...d.restricaoJudicial,
      ...d.restricaoRouboFurto,
      ...d.semRestricao,
      ...d.beneficioTributario,
      ...d.arrendamento,
      ...d.restricaoAdministrativa,
      ...d.reservaDeDominio,
      ...d.penhor,
      ...d.baixaAlienacaoJudicial,
    ]) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-sudeste.csv",
    );
  });

  it("tema perfil-restricoes: inclui benefício tributário, arrendamento, restrição administrativa e reserva de domínio e exclui frota/combustível", () => {
    const d = montarDestaques(dados, extrasDim);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "perfil-restricoes"),
    );
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos com restrição de roubo/furto (%);"),
      ),
    ).toBe(true);
    expect(
      l.some((x) => x.startsWith("Mais veículos sem restrição (%);")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Mais benefício tributário (%);"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Mais veículos em leasing (%);"))).toBe(
      true,
    );
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos com restrição administrativa (%);"),
      ),
    ).toBe(true);
    expect(
      l.some((x) => x.startsWith("Mais veículos com reserva de domínio (%);")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Mais veículos com penhor (%);"))).toBe(
      true,
    );
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos com baixa de alienação judicial (%);"),
      ),
    ).toBe(true);
    expect(
      l.some((x) => x.startsWith("Mais veículos com restrição judicial (%);")),
    ).toBe(true);
    expect(l.some((x) => x.startsWith("Maior frota;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos a diesel (%);"))).toBe(
      false,
    );
  });

  it("sem dados de restrição: alienação, judicial, roubo/furto, sem restrição, benefício tributário, arrendamento, restrição administrativa e reserva de domínio não entram no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos financiados (alienação fiduciária, %);"),
      ),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos com restrição judicial (%);")),
    ).toBe(false);
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos com restrição de roubo/furto (%);"),
      ),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos sem restrição (%);")),
    ).toBe(false);
    expect(l.some((x) => x.startsWith("Mais benefício tributário (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos em leasing (%);"))).toBe(
      false,
    );
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos com restrição administrativa (%);"),
      ),
    ).toBe(false);
    expect(
      l.some((x) => x.startsWith("Mais veículos com reserva de domínio (%);")),
    ).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos com penhor (%);"))).toBe(
      false,
    );
    expect(
      l.some((x) =>
        x.startsWith("Mais veículos com baixa de alienação judicial (%);"),
      ),
    ).toBe(false);
  });
});

describe("csvDestaques — veículos brancos, pretos, prata, vermelhos, cinza, azuis, verdes, amarelos, marrons, laranjas, beges, dourados, roxos, rosas, grenás, fantasias e pesados (3+ eixos)", () => {
  const corMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/cor.json");
  const eixosMapa = ler<{
    dimensao: string;
    municipios: number[];
    v: number[][];
  }>("dim/mapa/eixos.json");
  const dimMeta = ler<{
    dimensoes: {
      cor: { categorias: { slug: string }[] };
      eixos: { categorias: { slug: string }[] };
    };
  }>("dim/meta.json");
  const categoriasCor = dimMeta.dimensoes.cor.categorias.map((c) => c.slug);
  const categoriasEixos = dimMeta.dimensoes.eixos.categorias.map((c) => c.slug);
  const extrasDim = {
    cor: { mapa: corMapa, categorias: categoriasCor },
    eixos: { mapa: eixosMapa, categorias: categoriasEixos },
  };

  it("Brasil: inclui brancos, pretos, prata, vermelhos, cinza, azuis, verdes, amarelos, marrons, laranjas, beges, dourados, roxos, rosas, grenás, fantasias e pesados (top 3, BOM UTF-8)", () => {
    const d = montarDestaques(dados, extrasDim);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const br = l.filter((x) => x.startsWith("Mais veículos brancos (%);"));
    const pt = l.filter((x) => x.startsWith("Mais veículos pretos (%);"));
    const pa = l.filter((x) => x.startsWith("Mais veículos prata (%);"));
    const vr = l.filter((x) => x.startsWith("Mais veículos vermelhos (%);"));
    const cz = l.filter((x) => x.startsWith("Mais veículos cinza (%);"));
    const az = l.filter((x) => x.startsWith("Mais veículos azuis (%);"));
    const vd = l.filter((x) => x.startsWith("Mais veículos verdes (%);"));
    const am = l.filter((x) => x.startsWith("Mais veículos amarelos (%);"));
    const mr = l.filter((x) => x.startsWith("Mais veículos marrons (%);"));
    const lr = l.filter((x) => x.startsWith("Mais veículos laranjas (%);"));
    const bg = l.filter((x) => x.startsWith("Mais veículos beges (%);"));
    const dr = l.filter((x) => x.startsWith("Mais veículos dourados (%);"));
    const rx = l.filter((x) => x.startsWith("Mais veículos roxos (%);"));
    const rs = l.filter((x) => x.startsWith("Mais veículos rosas (%);"));
    const gr = l.filter((x) => x.startsWith("Mais veículos grená (%);"));
    const fa = l.filter((x) => x.startsWith("Mais veículos fantasia (%);"));
    const pe = l.filter((x) =>
      x.startsWith("Mais veículos pesados (3+ eixos, %);"),
    );
    const e2 = l.filter((x) => x.startsWith("Mais veículos de 2 eixos (%);"));
    const e1 = l.filter((x) => x.startsWith("Mais veículos de 1 eixo (%);"));
    const e3 = l.filter((x) => x.startsWith("Mais veículos de 3 eixos (%);"));
    const e4 = l.filter((x) => x.startsWith("Mais veículos de 4 eixos (%);"));
    const e5 = l.filter((x) =>
      x.startsWith("Mais veículos de 5 ou mais eixos (%);"),
    );
    expect(br.length).toBe(3);
    expect(pt.length).toBe(3);
    expect(pa.length).toBe(3);
    expect(vr.length).toBe(3);
    expect(cz.length).toBe(3);
    expect(az.length).toBe(3);
    expect(vd.length).toBe(3);
    expect(am.length).toBe(3);
    expect(mr.length).toBe(3);
    expect(lr.length).toBe(3);
    expect(bg.length).toBe(3);
    expect(dr.length).toBe(3);
    expect(rx.length).toBe(3);
    expect(rs.length).toBe(3);
    expect(gr.length).toBe(3);
    expect(fa.length).toBe(3);
    expect(pe.length).toBe(3);
    expect(e2.length).toBe(3);
    expect(e1.length).toBe(3);
    expect(e3.length).toBe(3);
    expect(e4.length).toBe(3);
    expect(e5.length).toBe(3);

    expect(d.brancos.length).toBe(3);
    expect(d.pretos.length).toBe(3);
    expect(d.prata.length).toBe(3);
    expect(d.vermelhos.length).toBe(3);
    expect(d.cinza.length).toBe(3);
    expect(d.azul.length).toBe(3);
    expect(d.verde.length).toBe(3);
    expect(d.amarelo.length).toBe(3);
    expect(d.marrom.length).toBe(3);
    expect(d.laranja.length).toBe(3);
    expect(d.bege.length).toBe(3);
    expect(d.dourada.length).toBe(3);
    expect(d.roxa.length).toBe(3);
    expect(d.rosa.length).toBe(3);
    expect(d.grena.length).toBe(3);
    expect(d.fantasia.length).toBe(3);
    expect(d.pesados.length).toBe(3);
    expect(d.eixos2.length).toBe(3);
    expect(d.eixos1.length).toBe(3);
    expect(d.eixos3.length).toBe(3);
    expect(d.eixos4.length).toBe(3);
    expect(d.eixos5OuMais.length).toBe(3);
    for (const r of [
      ...d.brancos,
      ...d.pretos,
      ...d.prata,
      ...d.vermelhos,
      ...d.cinza,
      ...d.azul,
      ...d.verde,
      ...d.amarelo,
      ...d.marrom,
      ...d.laranja,
      ...d.bege,
      ...d.dourada,
      ...d.roxa,
      ...d.rosa,
      ...d.grena,
      ...d.fantasia,
      ...d.pesados,
      ...d.eixos2,
      ...d.eixos1,
      ...d.eixos3,
      ...d.eixos4,
      ...d.eixos5OuMais,
    ]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }

    expect(celulas(br[0]!)[1]).toBe("1");
    expect(celulas(br[0]!)[4]).toBe("%");
    expect(celulas(pt[0]!)[1]).toBe("1");
    expect(celulas(pt[0]!)[4]).toBe("%");
    expect(celulas(pa[0]!)[1]).toBe("1");
    expect(celulas(pa[0]!)[4]).toBe("%");
    expect(celulas(vr[0]!)[1]).toBe("1");
    expect(celulas(vr[0]!)[4]).toBe("%");
    expect(celulas(cz[0]!)[1]).toBe("1");
    expect(celulas(cz[0]!)[4]).toBe("%");
    expect(celulas(az[0]!)[1]).toBe("1");
    expect(celulas(az[0]!)[4]).toBe("%");
    expect(celulas(vd[0]!)[1]).toBe("1");
    expect(celulas(vd[0]!)[4]).toBe("%");
    expect(celulas(am[0]!)[1]).toBe("1");
    expect(celulas(am[0]!)[4]).toBe("%");
    expect(celulas(mr[0]!)[1]).toBe("1");
    expect(celulas(lr[0]!)[1]).toBe("1");
    expect(celulas(bg[0]!)[1]).toBe("1");
    expect(celulas(dr[0]!)[1]).toBe("1");
    expect(celulas(rx[0]!)[1]).toBe("1");
    expect(celulas(mr[0]!)[4]).toBe("%");
    expect(celulas(lr[0]!)[4]).toBe("%");
    expect(celulas(bg[0]!)[4]).toBe("%");
    expect(celulas(dr[0]!)[4]).toBe("%");
    expect(celulas(rx[0]!)[4]).toBe("%");
    expect(celulas(rs[0]!)[4]).toBe("%");
    expect(celulas(gr[0]!)[4]).toBe("%");
    expect(celulas(fa[0]!)[4]).toBe("%");
    expect(celulas(pe[0]!)[1]).toBe("1");
    expect(celulas(pe[0]!)[4]).toBe("%");
    expect(celulas(br[0]!)[2]).toBe(d.brancos[0]!.nome);
    expect(celulas(pt[0]!)[2]).toBe(d.pretos[0]!.nome);
    expect(celulas(pa[0]!)[2]).toBe(d.prata[0]!.nome);
    expect(celulas(vr[0]!)[2]).toBe(d.vermelhos[0]!.nome);
    expect(celulas(cz[0]!)[2]).toBe(d.cinza[0]!.nome);
    expect(celulas(az[0]!)[2]).toBe(d.azul[0]!.nome);
    expect(celulas(vd[0]!)[2]).toBe(d.verde[0]!.nome);
    expect(celulas(am[0]!)[2]).toBe(d.amarelo[0]!.nome);
    expect(celulas(mr[0]!)[2]).toBe(d.marrom[0]!.nome);
    expect(celulas(lr[0]!)[2]).toBe(d.laranja[0]!.nome);
    expect(celulas(bg[0]!)[2]).toBe(d.bege[0]!.nome);
    expect(celulas(dr[0]!)[2]).toBe(d.dourada[0]!.nome);
    expect(celulas(rx[0]!)[2]).toBe(d.roxa[0]!.nome);
    expect(celulas(rs[0]!)[2]).toBe(d.rosa[0]!.nome);
    expect(celulas(gr[0]!)[2]).toBe(d.grena[0]!.nome);
    expect(celulas(fa[0]!)[2]).toBe(d.fantasia[0]!.nome);
    expect(celulas(pe[0]!)[2]).toBe(d.pesados[0]!.nome);
    expect(celulas(e2[0]!)[1]).toBe("1");
    expect(celulas(e2[0]!)[4]).toBe("%");
    expect(celulas(e2[0]!)[2]).toBe(d.eixos2[0]!.nome);
    expect(l.indexOf(e2[0]!)).toBeGreaterThan(l.indexOf(pe[0]!));
    expect(celulas(e1[0]!)[1]).toBe("1");
    expect(celulas(e1[0]!)[4]).toBe("%");
    expect(celulas(e1[0]!)[2]).toBe(d.eixos1[0]!.nome);
    expect(l.indexOf(e1[0]!)).toBeGreaterThan(l.indexOf(e2[0]!));
    expect(celulas(e3[0]!)[1]).toBe("1");
    expect(celulas(e3[0]!)[4]).toBe("%");
    expect(celulas(e3[0]!)[2]).toBe(d.eixos3[0]!.nome);
    expect(l.indexOf(e3[0]!)).toBeGreaterThan(l.indexOf(e1[0]!));
    expect(celulas(e4[0]!)[1]).toBe("1");
    expect(celulas(e4[0]!)[4]).toBe("%");
    expect(celulas(e4[0]!)[2]).toBe(d.eixos4[0]!.nome);
    expect(l.indexOf(e4[0]!)).toBeGreaterThan(l.indexOf(e3[0]!));
    expect(celulas(e5[0]!)[1]).toBe("1");
    expect(celulas(e5[0]!)[4]).toBe("%");
    expect(celulas(e5[0]!)[2]).toBe(d.eixos5OuMais[0]!.nome);
    expect(l.indexOf(e5[0]!)).toBeGreaterThan(l.indexOf(e4[0]!));
  });

  it("recorte UF (RJ): só municípios do estado nos cartões de cor/eixos", () => {
    const filtro = { regiao: null, uf: "RJ" as const };
    const d = montarDestaques(dados, extrasDim, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos brancos (%);") ||
        x.startsWith("Mais veículos pretos (%);") ||
        x.startsWith("Mais veículos prata (%);") ||
        x.startsWith("Mais veículos vermelhos (%);") ||
        x.startsWith("Mais veículos cinza (%);") ||
        x.startsWith("Mais veículos azuis (%);") ||
        x.startsWith("Mais veículos verdes (%);") ||
        x.startsWith("Mais veículos amarelos (%);") ||
        x.startsWith("Mais veículos marrons (%);") ||
        x.startsWith("Mais veículos laranjas (%);") ||
        x.startsWith("Mais veículos beges (%);") ||
        x.startsWith("Mais veículos dourados (%);") ||
        x.startsWith("Mais veículos roxos (%);") ||
        x.startsWith("Mais veículos rosas (%);") ||
        x.startsWith("Mais veículos grená (%);") ||
        x.startsWith("Mais veículos fantasia (%);") ||
        x.startsWith("Mais veículos pesados (3+ eixos, %);") ||
        x.startsWith("Mais veículos de 2 eixos (%);") ||
        x.startsWith("Mais veículos de 1 eixo (%);") ||
        x.startsWith("Mais veículos de 3 eixos (%);") ||
        x.startsWith("Mais veículos de 4 eixos (%);") ||
        x.startsWith("Mais veículos de 5 ou mais eixos (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(celulas(x)[3]).toBe("RJ");
    }
    for (const r of [
      ...d.brancos,
      ...d.pretos,
      ...d.prata,
      ...d.vermelhos,
      ...d.cinza,
      ...d.azul,
      ...d.verde,
      ...d.amarelo,
      ...d.marrom,
      ...d.laranja,
      ...d.bege,
      ...d.dourada,
      ...d.roxa,
      ...d.rosa,
      ...d.grena,
      ...d.fantasia,
      ...d.pesados,
      ...d.eixos2,
      ...d.eixos1,
      ...d.eixos3,
      ...d.eixos4,
      ...d.eixos5OuMais,
    ]) {
      expect(r.uf).toBe("RJ");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-rj.csv",
    );
  });

  it("recorte Região Sudeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "sudeste" as const, uf: null };
    const d = montarDestaques(dados, extrasDim, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsSe = new Set(REGIOES.find((r) => r.slug === "sudeste")!.ufs);
    const linhas = l.filter(
      (x) =>
        x.startsWith("Mais veículos brancos (%);") ||
        x.startsWith("Mais veículos pretos (%);") ||
        x.startsWith("Mais veículos prata (%);") ||
        x.startsWith("Mais veículos vermelhos (%);") ||
        x.startsWith("Mais veículos cinza (%);") ||
        x.startsWith("Mais veículos azuis (%);") ||
        x.startsWith("Mais veículos verdes (%);") ||
        x.startsWith("Mais veículos amarelos (%);") ||
        x.startsWith("Mais veículos marrons (%);") ||
        x.startsWith("Mais veículos laranjas (%);") ||
        x.startsWith("Mais veículos beges (%);") ||
        x.startsWith("Mais veículos dourados (%);") ||
        x.startsWith("Mais veículos roxos (%);") ||
        x.startsWith("Mais veículos rosas (%);") ||
        x.startsWith("Mais veículos grená (%);") ||
        x.startsWith("Mais veículos fantasia (%);") ||
        x.startsWith("Mais veículos pesados (3+ eixos, %);") ||
        x.startsWith("Mais veículos de 2 eixos (%);") ||
        x.startsWith("Mais veículos de 1 eixo (%);") ||
        x.startsWith("Mais veículos de 3 eixos (%);") ||
        x.startsWith("Mais veículos de 4 eixos (%);") ||
        x.startsWith("Mais veículos de 5 ou mais eixos (%);"),
    );
    expect(linhas.length).toBeGreaterThan(0);
    for (const x of linhas) {
      expect(ufsSe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [
      ...d.brancos,
      ...d.pretos,
      ...d.prata,
      ...d.vermelhos,
      ...d.cinza,
      ...d.azul,
      ...d.verde,
      ...d.amarelo,
      ...d.marrom,
      ...d.laranja,
      ...d.bege,
      ...d.dourada,
      ...d.roxa,
      ...d.rosa,
      ...d.grena,
      ...d.fantasia,
      ...d.pesados,
      ...d.eixos2,
      ...d.eixos1,
      ...d.eixos3,
      ...d.eixos4,
      ...d.eixos5OuMais,
    ]) {
      expect(ufsSe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-sudeste.csv",
    );
  });

  it("sem cor/eixos: brancos, pretos, prata, vermelhos, cinza, azuis, verdes, amarelos, marrons, laranjas, beges, dourados, roxos, rosas, grenás, fantasias e pesados não entram no CSV", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith("Mais veículos brancos (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos pretos (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos prata (%);"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos vermelhos (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos cinza (%);"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos azuis (%);"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos verdes (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos amarelos (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos marrons (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos laranjas (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos beges (%);"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos dourados (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos roxos (%);"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos rosas (%);"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos grená (%);"))).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos fantasia (%);"))).toBe(
      false,
    );
    expect(
      l.some((x) => x.startsWith("Mais veículos pesados (3+ eixos, %);")),
    ).toBe(false);
    expect(l.some((x) => x.startsWith("Mais veículos de 2 eixos (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos de 1 eixo (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos de 3 eixos (%);"))).toBe(
      false,
    );
    expect(l.some((x) => x.startsWith("Mais veículos de 4 eixos (%);"))).toBe(
      false,
    );
    expect(
      l.some((x) => x.startsWith("Mais veículos de 5 ou mais eixos (%);")),
    ).toBe(false);
  });
});

describe("csvDestaques — fatia de automóveis e menor motorização", () => {
  it("Brasil: inclui fatia de automóveis e menos veículos por 1.000 (top 3)", () => {
    const d = montarDestaques(dados);
    const csv = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const l = linhasDe(csv);
    expect(l[0]).toBe(COLUNAS_DESTAQUES.join(";"));

    const fatia = l.filter((x) => x.startsWith("Maior fatia de automóveis;"));
    const menos = l.filter((x) =>
      x.startsWith("Menos veículos por 1.000 hab.;"),
    );
    expect(fatia.length).toBe(3);
    expect(menos.length).toBe(3);

    expect(d.autosPct.length).toBe(3);
    expect(d.menosVeiculosPorMil.length).toBe(3);
    for (const r of [...d.autosPct, ...d.menosVeiculosPorMil]) {
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
      expect(r.total).toBeGreaterThan(0);
    }
    for (let i = 1; i < d.menosVeiculosPorMil.length; i++)
      expect(d.menosVeiculosPorMil[i - 1]!.valor).toBeLessThanOrEqual(
        d.menosVeiculosPorMil[i]!.valor,
      );

    expect(celulas(fatia[0]!)[1]).toBe("1");
    expect(celulas(fatia[0]!)[4]).toBe("%");
    expect(celulas(menos[0]!)[1]).toBe("1");
    expect(celulas(menos[0]!)[4]).toBe("por 1.000 hab.");
    expect(celulas(fatia[0]!)[2]).toBe(d.autosPct[0]!.nome);
    expect(celulas(menos[0]!)[2]).toBe(d.menosVeiculosPorMil[0]!.nome);
  });

  it("recorte UF (MA): só municípios do estado nos novos cartões", () => {
    const filtro = { regiao: null, uf: "MA" as const };
    const d = montarDestaques(dados, {}, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const novos = l.filter(
      (x) =>
        x.startsWith("Maior fatia de automóveis;") ||
        x.startsWith("Menos veículos por 1.000 hab.;"),
    );
    expect(novos.length).toBeGreaterThan(0);
    for (const x of novos) {
      expect(celulas(x)[3]).toBe("MA");
    }
    for (const r of [...d.autosPct, ...d.menosVeiculosPorMil]) {
      expect(r.uf).toBe("MA");
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-ma.csv",
    );
  });

  it("recorte Região Nordeste: UFs da região e piso de 50 mil", () => {
    const filtro = { regiao: "nordeste" as const, uf: null };
    const d = montarDestaques(dados, {}, filtro);
    const l = linhasDe(csvDestaques(d, filtro));
    const ufsNe = new Set(REGIOES.find((r) => r.slug === "nordeste")!.ufs);
    const novos = l.filter(
      (x) =>
        x.startsWith("Maior fatia de automóveis;") ||
        x.startsWith("Menos veículos por 1.000 hab.;"),
    );
    expect(novos.length).toBeGreaterThan(0);
    for (const x of novos) {
      expect(ufsNe.has(celulas(x)[3]!)).toBe(true);
    }
    for (const r of [...d.autosPct, ...d.menosVeiculosPorMil]) {
      expect(ufsNe.has(r.uf)).toBe(true);
      expect(r.populacao).toBeGreaterThanOrEqual(POP_MINIMA_DESTAQUES);
    }
    expect(nomeArquivoCsvDestaques(filtro)).toBe(
      "quantos-carros-destaques-nordeste.csv",
    );
  });

  it("não mistura categorias de exclusivos com os novos cartões", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO));
    expect(l.some((x) => x.startsWith("Maior fatia de automóveis;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Menos veículos por 1.000 hab.;"))).toBe(
      true,
    );
    expect(l.some((x) => x.startsWith("Carros exclusivos;"))).toBe(false);
    expect(l.some((x) => x.startsWith("Motos exclusivas;"))).toBe(false);
  });
});

describe("csvDestaques — filtro por tema (?tema=)", () => {
  const categoriasDe = (linhas: string[]) =>
    new Set(
      linhas
        .slice(1)
        .map((x) => x.split(";")[0]!)
        .filter(Boolean),
    );

  it('"todos" (padrão): igual ao CSV sem tema e nome sem slug', () => {
    const d = montarDestaques(dados);
    const completo = csvDestaques(d, FILTRO_DESTAQUES_PADRAO);
    const comTodos = csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos");
    expect(comTodos).toBe(completo);
    expect(nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "todos")).toBe(
      "quantos-carros-destaques-brasil.csv",
    );
    expect(nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO)).toBe(
      "quantos-carros-destaques-brasil.csv",
    );
  });

  it("tipos-veiculo: só cartões de tipos; nome com slug do tema", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "tipos-veiculo"),
    );
    const cats = categoriasDe(l);
    expect(cats.has("Mais automóveis por 1.000 hab.")).toBe(true);
    expect(cats.has("Maior fatia de automóveis")).toBe(true);
    expect(cats.has("Mais motocicletas por 1.000 hab.")).toBe(true);
    expect(cats.has("Maior fatia de motocicletas")).toBe(true);
    expect(cats.has("Mais caminhões por 1.000 hab.")).toBe(true);
    expect(cats.has("Maior fatia de caminhões")).toBe(true);
    expect(cats.has("Mais ônibus por 1.000 hab.")).toBe(true);
    expect(cats.has("Maior fatia de ônibus")).toBe(true);
    expect(cats.has("Mais caminhonetes por 1.000 hab.")).toBe(true);
    expect(cats.has("Maior fatia de caminhonetes")).toBe(true);
    // Fora do tema.
    expect(cats.has("Maior frota")).toBe(false);
    expect(cats.has("Menor frota")).toBe(false);
    expect(cats.has("Menos veículos por 1.000 hab.")).toBe(false);
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "tipos-veiculo"),
    ).toBe("quantos-carros-destaques-brasil-tipos-veiculo.csv");
  });

  it("frota-motorizacao: frota/motorização sem misturar tipos", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "frota-motorizacao"),
    );
    const cats = categoriasDe(l);
    expect(cats.has("Maior frota")).toBe(true);
    expect(cats.has("Menor frota")).toBe(true);
    expect(cats.has("Menos veículos por 1.000 hab.")).toBe(true);
    expect(cats.has("Mais automóveis por 1.000 hab.")).toBe(false);
    expect(cats.has("Mais motocicletas por 1.000 hab.")).toBe(false);
    expect(cats.has("Maior fatia de caminhões")).toBe(false);
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "frota-motorizacao"),
    ).toBe("quantos-carros-destaques-brasil-frota-motorizacao.csv");
  });

  it("frota-motorizacao com histórico: inclui maior e menor crescimento", () => {
    const historico = ler<TipoHistorico>("historico/tipo/total.json");
    const d = montarDestaques(dados, { historico });
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "frota-motorizacao"),
    );
    const cats = categoriasDe(l);
    expect(cats.has("Maior crescimento 2013 → 2026")).toBe(true);
    expect(cats.has("Menor crescimento 2013 → 2026")).toBe(true);
    expect(cats.has("Mais elétricos e híbridos (%)")).toBe(false);
  });

  it("combustivel: exclui frota/tipos/marcas; slug no nome com UF/região", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "combustivel"));
    const cats = categoriasDe(l);
    // Sem extras de combustível não há linhas desse tema; outros temas ficam fora.
    expect(cats.has("Maior frota")).toBe(false);
    expect(cats.has("Mais automóveis por 1.000 hab.")).toBe(false);
    expect(cats.has("Marcas líderes")).toBe(false);
    expect(cats.size).toBe(0);
    expect(
      nomeArquivoCsvDestaques({ regiao: null, uf: "SC" }, "combustivel"),
    ).toBe("quantos-carros-destaques-sc-combustivel.csv");
    expect(
      nomeArquivoCsvDestaques({ regiao: "sul", uf: null }, "combustivel"),
    ).toBe("quantos-carros-destaques-sul-combustivel.csv");
  });

  it("marcas-modelos: sem cartões de município; nome com slug", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "marcas-modelos"),
    );
    const cats = categoriasDe(l);
    // Sem índice MM, marcas/modelos/exclusivos ficam vazios — só cabeçalho.
    expect(cats.has("Maior frota")).toBe(false);
    expect(cats.has("Mais automóveis por 1.000 hab.")).toBe(false);
    expect(cats.size).toBe(0);
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "marcas-modelos"),
    ).toBe("quantos-carros-destaques-brasil-marcas-modelos.csv");
  });

  it("perfil-restricoes + recorte UF: nome combina uf e tema", () => {
    const filtro = { regiao: null, uf: "PR" as const };
    expect(nomeArquivoCsvDestaques(filtro, "perfil-restricoes")).toBe(
      "quantos-carros-destaques-pr-perfil-restricoes.csv",
    );
    expect(nomeArquivoCsvDestaques(filtro, "todos")).toBe(
      "quantos-carros-destaques-pr.csv",
    );
  });
});

describe("csvDestaques — busca textual", () => {
  const categoriasDe = (linhas: string[]) =>
    new Set(
      linhas
        .slice(1)
        .map((x) => x.split(";")[0]!)
        .filter(Boolean),
    );

  it("consulta vazia: idêntico ao CSV só com tema (sem regressão)", () => {
    const d = montarDestaques(dados);
    expect(csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "")).toBe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos"),
    );
    expect(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "tipos-veiculo", "  "),
    ).toBe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "tipos-veiculo"));
    expect(nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "")).toBe(
      "quantos-carros-destaques-brasil.csv",
    );
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "combustivel", "   "),
    ).toBe("quantos-carros-destaques-brasil-combustivel.csv");
  });

  it("busca isolada: só cartões que batem; slug no nome", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "diesel"),
    );
    const cats = categoriasDe(l);
    // Sem extras de combustível, o cartão diesel não gera linhas — cabeçalho só.
    expect(cats.has("Maior frota")).toBe(false);
    expect(cats.has("Mais automóveis por 1.000 hab.")).toBe(false);
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "diesel"),
    ).toBe("quantos-carros-destaques-brasil-diesel.csv");
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "placa preta"),
    ).toBe("quantos-carros-destaques-brasil-placa-preta.csv");
  });

  it("busca + ?tema=: combina filtros e slugs no nome", () => {
    const d = montarDestaques(dados);
    const soTipos = csvDestaques(
      d,
      FILTRO_DESTAQUES_PADRAO,
      "tipos-veiculo",
      "motos",
    );
    const cats = categoriasDe(linhasDe(soTipos));
    expect(cats.has("Mais motocicletas por 1.000 hab.")).toBe(true);
    expect(cats.has("Maior fatia de motocicletas")).toBe(true);
    expect(cats.has("Mais automóveis por 1.000 hab.")).toBe(false);
    expect(cats.has("Maior frota")).toBe(false);
    expect(
      nomeArquivoCsvDestaques(
        FILTRO_DESTAQUES_PADRAO,
        "tipos-veiculo",
        "motos",
      ),
    ).toBe("quantos-carros-destaques-brasil-tipos-veiculo-motos.csv");
    expect(
      nomeArquivoCsvDestaques(
        { regiao: null, uf: "SC" },
        "combustivel",
        "Diesel",
      ),
    ).toBe("quantos-carros-destaques-sc-combustivel-diesel.csv");
  });

  it("0 cartões: CSV só com cabeçalho; slug ainda no nome", () => {
    const d = montarDestaques(dados);
    const l = linhasDe(
      csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", "xyzzy-inexistente-42"),
    );
    expect(l).toHaveLength(1);
    expect(l[0]).toContain("Categoria");
    expect(
      nomeArquivoCsvDestaques(
        FILTRO_DESTAQUES_PADRAO,
        "todos",
        "xyzzy-inexistente-42",
      ),
    ).toBe("quantos-carros-destaques-brasil-xyzzy-inexistente-42.csv");
  });

  it("busca queda/estagnação: só o cartão de menor crescimento", () => {
    const historico = ler<TipoHistorico>("historico/tipo/total.json");
    const d = montarDestaques(dados, { historico });
    for (const q of ["queda", "estagnacao", "lento"] as const) {
      const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", q));
      const cats = categoriasDe(l);
      expect(cats.has("Menor crescimento 2013 → 2026")).toBe(true);
      expect(cats.has("Maior crescimento 2013 → 2026")).toBe(false);
      expect(cats.has("Maior frota")).toBe(false);
    }
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "queda"),
    ).toBe("quantos-carros-destaques-brasil-queda.csv");
  });

  it("busca roubo/furto: só o cartão de restrição por roubo e furto", () => {
    const restricaoMapa = ler<{
      dimensao: string;
      municipios: number[];
      v: number[][];
    }>("dim/mapa/restricao.json");
    const dimMeta = ler<{
      dimensoes: {
        restricao: { categorias: { slug: string }[] };
      };
    }>("dim/meta.json");
    const d = montarDestaques(dados, {
      restricao: {
        mapa: restricaoMapa,
        categorias: dimMeta.dimensoes.restricao.categorias.map((c) => c.slug),
      },
    });
    for (const q of ["roubo", "furto", "seguranca"] as const) {
      const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", q));
      const cats = categoriasDe(l);
      expect(cats.has("Mais veículos com restrição de roubo/furto (%)")).toBe(
        true,
      );
      expect(cats.has("Maior frota")).toBe(false);
      expect(
        cats.has("Mais veículos financiados (alienação fiduciária, %)"),
      ).toBe(false);
    }
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "roubo"),
    ).toBe("quantos-carros-destaques-brasil-roubo.csv");
  });

  it("busca sem restrição: só o cartão de veículos sem restrição", () => {
    const restricaoMapa = ler<{
      dimensao: string;
      municipios: number[];
      v: number[][];
    }>("dim/mapa/restricao.json");
    const dimMeta = ler<{
      dimensoes: {
        restricao: { categorias: { slug: string }[] };
      };
    }>("dim/meta.json");
    const d = montarDestaques(dados, {
      restricao: {
        mapa: restricaoMapa,
        categorias: dimMeta.dimensoes.restricao.categorias.map((c) => c.slug),
      },
    });
    for (const q of ["livre", "quitado", "regular", "sem restricao"] as const) {
      const l = linhasDe(csvDestaques(d, FILTRO_DESTAQUES_PADRAO, "todos", q));
      const cats = categoriasDe(l);
      expect(cats.has("Mais veículos sem restrição (%)")).toBe(true);
      expect(cats.has("Maior frota")).toBe(false);
      expect(
        cats.has("Mais veículos financiados (alienação fiduciária, %)"),
      ).toBe(false);
      expect(cats.has("Mais veículos com restrição de roubo/furto (%)")).toBe(
        false,
      );
    }
    expect(
      nomeArquivoCsvDestaques(FILTRO_DESTAQUES_PADRAO, "todos", "livre"),
    ).toBe("quantos-carros-destaques-brasil-livre.csv");
  });
});
