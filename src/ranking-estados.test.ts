import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import type { MapaDim } from "./dim-mapa";
import type { NacionalHistorico } from "./historico";
import {
  BOM_UTF8,
  ESTADO_PADRAO,
  SLUGS_ELETRICOS,
  campoCsv,
  csvRankingEstados,
  ehRotaRankingEstados,
  eletricosPorUf,
  hashRankingEstados,
  lerEstadoRankingEstados,
  montarRankingEstados,
  nomeArquivoCsvEstados,
} from "./ranking-estados";
import type { EstadoRankingEstados } from "./ranking-estados";
import { crescimentoSerie, regiaoPorSlug } from "./regiao-estado";
import { lerRota } from "./rotas";
import { abasRanking } from "./ranking-municipios";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const municipios = ler<Municipios>("municipios.json");
const frota = ler<Frota>("frota/2026-10.json");
const nacional = ler<NacionalHistorico>("historico/nacional.json");
const combustivelMapa = ler<MapaDim>("dim/mapa/combustivel.json");
const dimMeta = ler<{
  dimensoes: { combustivel: { categorias: { slug: string }[] } };
}>("dim/meta.json");
const categorias = dimMeta.dimensoes.combustivel.categorias.map((c) => c.slug);

const dados = { meta, municipios, frota } as unknown as Dados;
const extras = {
  nacional,
  combustivel: { mapa: combustivelMapa, categorias },
};
const estado = (
  p: Partial<EstadoRankingEstados> = {},
): EstadoRankingEstados => ({ ...ESTADO_PADRAO, ...p });

describe("indicadores", () => {
  it("total de veículos em ordem decrescente, com os 27 estados", () => {
    const r = montarRankingEstados(dados, estado());
    expect(r.linhas.length + r.semValor.length).toBe(27);
    expect(r.linhas.length).toBe(27);
    expect(r.linhas[0]!.uf).toBe("SP");
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    expect(r.linhas[0]!.pctBrasil!).toBeGreaterThan(10);
  });

  it("por 1.000 habitantes usa a população agregada da UF", () => {
    for (const ind of [
      "por-mil",
      "automoveis-por-mil",
      "motocicletas-por-mil",
    ] as const) {
      const r = montarRankingEstados(
        dados,
        estado({ indicador: ind, regiao: "sul" }),
      );
      expect(r.linhas.length).toBe(3);
      expect(r.linhas.every((l) => l.valor! > 0)).toBe(true);
      for (let i = 1; i < r.linhas.length; i++)
        expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
          r.linhas[i]!.valor!,
        );
    }
  });

  it("crescimento 2013 → 2026 bate com series[uf].TOTAL da série nacional", () => {
    const r = montarRankingEstados(
      dados,
      estado({ indicador: "crescimento" }),
      extras,
    );
    expect(r.linhas.length).toBe(27);
    expect(r.semValor.length).toBe(0);
    const sp = r.linhas.find((l) => l.uf === "SP")!;
    const esperado = crescimentoSerie(nacional.series.SP!.TOTAL)!;
    expect(sp.valor!).toBeCloseTo(esperado, 9);
  });

  it("elétricos e híbridos agregam as categorias por UF", () => {
    for (const s of SLUGS_ELETRICOS) expect(categorias).toContain(s);
    const m = eletricosPorUf(dados, combustivelMapa, categorias);
    expect(m.size).toBe(27);
    expect(m.get("SP")!).toBeGreaterThan(0);
    expect(m.get("SP")!).toBeLessThan(100);
    const r = montarRankingEstados(
      dados,
      estado({ indicador: "eletricos" }),
      extras,
    );
    expect(r.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(true);
    expect(r.linhas.find((l) => l.uf === "SP")!.valor!).toBeCloseTo(
      m.get("SP")!,
      9,
    );
  });

  it("% de motocicletas na frota agrega MOTOCICLETA / TOTAL por UF", () => {
    const r = montarRankingEstados(dados, estado({ indicador: "motos-pct" }));
    expect(r.linhas.length).toBe(27);
    expect(r.semValor.length).toBe(0);
    expect(r.linhas.every((l) => l.valor! >= 0 && l.valor! <= 100)).toBe(true);
    for (let i = 1; i < r.linhas.length; i++)
      expect(r.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        r.linhas[i]!.valor!,
      );
    const sp = r.linhas.find((l) => l.uf === "SP")!;
    expect(sp.valor!).toBeGreaterThan(0);
    expect(sp.valor!).toBeLessThan(100);
  });

  it("% de motos com TOTAL zero fica sem valor", () => {
    const muns: Municipios = {
      "1200013": { nome: "A", uf: "AC", populacao: 10_000 },
      "3500001": { nome: "B", uf: "SP", populacao: 100_000 },
    };
    const f: Frota = {
      mes: "2026-10",
      colunas: ["TOTAL", "AUTOMOVEL", "MOTOCICLETA"],
      municipios: {
        "1200013": [0, 0, 0],
        "3500001": [2000, 1000, 400],
      },
    };
    const mini = {
      meta,
      municipios: muns,
      frota: f,
    } as unknown as Dados;
    const r = montarRankingEstados(mini, estado({ indicador: "motos-pct" }));
    expect(r.semValor.map((l) => l.uf)).toContain("AC");
    const sp = r.linhas.find((l) => l.uf === "SP")!;
    expect(sp.valor!).toBeCloseTo(20, 9);
  });

  it("crescimento e elétricos exigem os arquivos extras", () => {
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "crescimento" })),
    ).toThrow();
    expect(() =>
      montarRankingEstados(dados, estado({ indicador: "eletricos" })),
    ).toThrow();
  });
});

describe("filtros e ordem", () => {
  it("filtra por região", () => {
    const nordeste = regiaoPorSlug("nordeste")!;
    const r = montarRankingEstados(dados, estado({ regiao: "nordeste" }));
    expect(r.linhas.length).toBe(nordeste.ufs.length);
    expect(r.linhas.every((l) => nordeste.ufs.includes(l.uf))).toBe(true);
    expect(r.linhas.every((l) => l.regiaoSlug === "nordeste")).toBe(true);
  });

  it("ordem crescente inverte o ranking", () => {
    const desc = montarRankingEstados(dados, estado({ regiao: "sul" }));
    const asc = montarRankingEstados(
      dados,
      estado({ regiao: "sul", ordem: "asc" }),
    );
    expect(asc.linhas.map((l) => l.uf)).toEqual(
      [...desc.linhas].reverse().map((l) => l.uf),
    );
    const c = montarRankingEstados(
      dados,
      estado({ indicador: "crescimento", ordem: "asc" }),
      extras,
    );
    expect(c.linhas[0]!.valor!).toBeLessThanOrEqual(c.linhas[1]!.valor!);
  });
});

describe("CSV", () => {
  it("escapa campos e começa com BOM UTF-8", () => {
    expect(campoCsv("a;b")).toBe('"a;b"');
    const e = estado({ regiao: "sul", indicador: "por-mil" });
    const r = montarRankingEstados(dados, e);
    const csv = csvRankingEstados(r, e);
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas.length).toBe(r.linhas.length + 1);
    expect(linhas[0]).toBe(
      "Posição;UF;Estado;Região;Municípios;População;Total de veículos;% do Brasil;Veículos por 1.000 hab.",
    );
    expect(nomeArquivoCsvEstados(e)).toBe("ranking-estados-por-mil-sul.csv");
    expect(nomeArquivoCsvEstados(estado({ ordem: "asc" }))).toBe(
      "ranking-estados-total-menores.csv",
    );
  });

  it("no indicador total não repete a coluna de veículos", () => {
    const e = estado();
    const csv = csvRankingEstados(montarRankingEstados(dados, e), e);
    expect(csv.slice(1).split("\r\n")[0]).toBe(
      "Posição;UF;Estado;Região;Municípios;População;Total de veículos;% do Brasil",
    );
  });

  it("CSV de motos-pct usa 2 casas e vírgula decimal", () => {
    const e = estado({ indicador: "motos-pct", regiao: "norte" });
    const r = montarRankingEstados(dados, e);
    const csv = csvRankingEstados(r, e);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[0]).toContain("% de motos");
    const ultimo = linhas[1]!.split(";").pop()!;
    expect(ultimo).toMatch(/^\d+,\d{2}$/);
    expect(nomeArquivoCsvEstados(e)).toBe(
      "ranking-estados-motos-pct-norte.csv",
    );
  });
});

describe("estado na URL", () => {
  it("ida e volta", () => {
    const casos: EstadoRankingEstados[] = [
      estado(),
      estado({
        indicador: "crescimento",
        regiao: "nordeste",
        ordem: "asc",
      }),
      estado({ indicador: "eletricos", regiao: "centro-oeste" }),
      estado({ indicador: "motocicletas-por-mil", ordem: "asc" }),
      estado({ indicador: "motos-pct", regiao: "norte", ordem: "asc" }),
    ];
    for (const c of casos) {
      const h = hashRankingEstados(c);
      expect(lerEstadoRankingEstados(h)).toEqual(c);
      expect(lerRota(h)).toEqual({ pagina: "ranking-estados", estado: c });
    }
    expect(hashRankingEstados(estado())).toBe("#/ranking/estados");
    expect(
      hashRankingEstados(
        estado({
          indicador: "crescimento",
          regiao: "nordeste",
          ordem: "asc",
        }),
      ),
    ).toBe("#/ranking/estados?indicador=crescimento&regiao=nordeste&ordem=asc");
  });

  it("aceita o plural e ignora valores inválidos", () => {
    expect(ehRotaRankingEstados("#/rankings/estados")).toBe(true);
    expect(lerRota("#/rankings/estados?regiao=SUL")).toEqual({
      pagina: "ranking-estados",
      estado: estado({ regiao: "sul" }),
    });
    expect(
      lerEstadoRankingEstados(
        "#/ranking/estados?indicador=x&regiao=xyz&ordem=zz",
      ),
    ).toEqual(estado());
  });
});

describe("abas do ranking", () => {
  it("inclui Estados com aria-current na aba ativa", () => {
    const html = abasRanking("estados", null);
    expect(html).toContain('href="#/ranking/estados"');
    expect(html).toContain("Estados");
    expect(html).toContain('aria-current="page"');
    expect(html).toContain("Municípios");
    expect(html).toContain("Marcas e modelos");
    expect(abasRanking("municipios", null)).toContain(
      'href="#/ranking/estados"',
    );
  });
});
