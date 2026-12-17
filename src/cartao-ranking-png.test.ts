import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
} from "./cartao-resumo-png";
import {
  desenharCartaoRanking,
  limparCacheCartaoRanking,
  montarDadosCartaoRankingDaPagina,
  montarDadosCartaoRankingMunicipios,
  nomeArquivoCartaoRanking,
  partesArquivoCartaoRankingMunicipios,
  resumoCartaoRankingMunicipios,
  subtituloCartaoRankingMunicipios,
  textoFonteCartaoRanking,
  tituloCartaoRankingMunicipios,
  atualizarCacheCartaoRanking,
} from "./cartao-ranking-png";
import {
  ESTADO_PADRAO,
  filtrarLinhasRanking,
  montarRankingMunicipios,
  type EstadoRankingMunicipios,
} from "./ranking-municipios";
import { formatarMes } from "./format";
import { ordenarTipos } from "./selecao";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<Meta>("meta.json");
const municipios = ler<Municipios>("municipios.json");
const frota = ler<Frota>("frota/2026-10.json");
const dados = { meta, municipios, frota } as unknown as Dados;
const tipos = ordenarTipos(meta.tipos);
const mesFmt = formatarMes(frota.mes);

const estado = (
  p: Partial<EstadoRankingMunicipios> = {},
): EstadoRankingMunicipios => ({ ...ESTADO_PADRAO, ...p });

function mockCtx() {
  return {
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((t: string) => ({ width: String(t).length * 8 })),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arcTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    arc: vi.fn(),
    font: "",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    textBaseline: "top",
    textAlign: "left",
  };
}

function stubCanvas(): HTMLCanvasElement {
  const ctx = mockCtx();
  return {
    width: 0,
    height: 0,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

afterEach(() => {
  limparCacheCartaoRanking();
});

describe("nomeArquivoCartaoRanking", () => {
  it("gera slug seguro terminado em .png", () => {
    expect(nomeArquivoCartaoRanking("ranking-municipios", ["brasil"])).toBe(
      "quantos-carros-ranking-municipios-brasil.png",
    );
    expect(
      nomeArquivoCartaoRanking("ranking-municipios", [
        "automoveis-por-mil",
        "sc",
      ]),
    ).toBe("quantos-carros-ranking-municipios-automoveis-por-mil-sc.png");
    expect(
      nomeArquivoCartaoRanking("ranking-municipios", [
        "total",
        "Sul!",
        "maiores",
      ]),
    ).toBe("quantos-carros-ranking-municipios-total-sul-maiores.png");
  });

  it("partesArquivoCartaoRankingMunicipios espelha filtros da URL", () => {
    expect(
      partesArquivoCartaoRankingMunicipios(
        estado({ indicador: "automoveis-por-mil", uf: "SC", pop: 10_000 }),
      ),
    ).toEqual(["automoveis-por-mil", "sc", "pop-10000"]);
    expect(
      partesArquivoCartaoRankingMunicipios(
        estado({ ordem: "asc", regiao: "sul", porte: "20k-100k" }),
      ),
    ).toEqual(["total", "sul", "porte-20k-100k", "menores"]);
  });
});

describe("título, subtítulo, resumo e rodapé", () => {
  it("monta título com o rótulo do indicador", () => {
    expect(tituloCartaoRankingMunicipios(estado(), tipos)).toBe(
      "Ranking de municípios — Total de veículos",
    );
    expect(
      tituloCartaoRankingMunicipios(
        estado({ indicador: "automoveis-por-mil" }),
        tipos,
      ),
    ).toBe("Ranking de municípios — Automóveis por 1.000 hab.");
  });

  it("subtítulo com UF, região, porte, pop, busca, favoritas e ordem", () => {
    expect(subtituloCartaoRankingMunicipios(estado())).toBe("Brasil · maiores");
    expect(
      subtituloCartaoRankingMunicipios(
        estado({ uf: "SC", pop: 10_000, indicador: "automoveis-por-mil" }),
      ),
    ).toBe("SC · ≥ 10.000 hab. · maiores");
    expect(
      subtituloCartaoRankingMunicipios(estado({ regiao: "nordeste" })),
    ).toBe("Nordeste · maiores");
    expect(
      subtituloCartaoRankingMunicipios(
        estado({ porte: "ate-20k", ordem: "asc" }),
      ),
    ).toBe("Brasil · Até 20 mil hab. · menores");
    expect(
      subtituloCartaoRankingMunicipios(estado({ uf: "PR" }), {
        termoBusca: "curitiba",
        soFavoritas: true,
      }),
    ).toBe("PR · busca “curitiba” · só favoritas · maiores");
  });

  it("resumo do recorte e rodapé SENATRAN/IBGE", () => {
    const e = estado({
      uf: "SC",
      indicador: "automoveis-por-mil",
      pop: 10_000,
    });
    const r = montarRankingMunicipios(dados, e);
    const resumo = resumoCartaoRankingMunicipios(r.linhas, dados, e, tipos);
    expect(resumo).toMatch(/municípios/);
    expect(resumo).toContain("veículos no recorte");
    expect(textoFonteCartaoRanking(mesFmt)).toMatch(
      /^Quantos Carros · SENATRAN \/ IBGE · /,
    );
  });
});

describe("montarDadosCartaoRankingMunicipios", () => {
  it("devolve null quando não há linhas", () => {
    expect(
      montarDadosCartaoRankingMunicipios(estado(), [], dados, { tipos }),
    ).toBeNull();
  });

  it("monta top 5 com frações em 0..1 proporcionais ao máximo", () => {
    const e = estado({ indicador: "total" });
    const r = montarRankingMunicipios(dados, e);
    const cartao = montarDadosCartaoRankingMunicipios(e, r.linhas, dados, {
      tipos,
      mes: mesFmt,
    });
    expect(cartao).not.toBeNull();
    expect(cartao!.itens).toHaveLength(5);
    expect(cartao!.itens[0]!.fracao).toBe(1);
    for (const item of cartao!.itens) {
      expect(item.fracao).toBeGreaterThanOrEqual(0);
      expect(item.fracao).toBeLessThanOrEqual(1);
      expect(item.posicao).toBeGreaterThan(0);
      expect(item.nome.length).toBeGreaterThan(0);
      expect(item.detalhe).toMatch(/^[A-Z]{2}$/);
      expect(item.valorTexto.length).toBeGreaterThan(0);
    }
    // Frações monótonas na ordem desc (1º ≥ 2º ≥ …).
    for (let i = 1; i < cartao!.itens.length; i++) {
      expect(cartao!.itens[i - 1]!.fracao).toBeGreaterThanOrEqual(
        cartao!.itens[i]!.fracao,
      );
    }
    expect(cartao!.titulo).toContain("Total de veículos");
    expect(cartao!.subtitulo).toBe("Brasil · maiores");
    expect(cartao!.resumo).toMatch(/municípios/);
    expect(cartao!.mes).toBe(mesFmt);
    expect(cartao!.arquivo).toBe(
      "quantos-carros-ranking-municipios-total-brasil.png",
    );
  });

  it("reflete filtros SC + pop + automóveis por mil no subtítulo e arquivo", () => {
    const e = estado({
      indicador: "automoveis-por-mil",
      uf: "SC",
      pop: 10_000,
    });
    const r = montarRankingMunicipios(dados, e);
    const cartao = montarDadosCartaoRankingMunicipios(e, r.linhas, dados, {
      tipos,
      mes: mesFmt,
    });
    expect(cartao).not.toBeNull();
    expect(cartao!.titulo).toBe(
      "Ranking de municípios — Automóveis por 1.000 hab.",
    );
    expect(cartao!.subtitulo).toBe("SC · ≥ 10.000 hab. · maiores");
    expect(cartao!.arquivo).toBe(
      "quantos-carros-ranking-municipios-automoveis-por-mil-sc-pop-10000.png",
    );
    expect(cartao!.itens.every((i) => i.detalhe === "SC")).toBe(true);
  });

  it("inclui busca, favoritas e ordem crescente no subtítulo", () => {
    const e = estado({ ordem: "asc", regiao: "sul" });
    const r = montarRankingMunicipios(dados, e);
    const filtradas = filtrarLinhasRanking(r.linhas, {
      consulta: "blumenau",
    });
    const cartao = montarDadosCartaoRankingMunicipios(e, filtradas, dados, {
      termoBusca: "blumenau",
      soFavoritas: true,
      tipos,
      mes: mesFmt,
    });
    expect(cartao).not.toBeNull();
    expect(cartao!.subtitulo).toBe(
      "Sul · busca “blumenau” · só favoritas · menores",
    );
    expect(cartao!.arquivo).toContain("menores");
    expect(cartao!.itens.length).toBeGreaterThan(0);
    expect(cartao!.itens.length).toBeLessThanOrEqual(5);
  });

  it("resumo usa frota do tipo quando tipo ≠ TOTAL", () => {
    const e = estado({ tipo: "MOTOCICLETA", indicador: "total" });
    const r = montarRankingMunicipios(dados, e);
    const cartao = montarDadosCartaoRankingMunicipios(e, r.linhas, dados, {
      tipos,
      mes: mesFmt,
    });
    expect(cartao!.resumo).toMatch(/motocicletas no recorte/);
  });
});

describe("cache e canvas", () => {
  it("cache da página só responde na rota de municípios", () => {
    const e = estado();
    const r = montarRankingMunicipios(dados, e);
    const cartao = montarDadosCartaoRankingMunicipios(e, r.linhas, dados, {
      tipos,
      mes: mesFmt,
    })!;
    atualizarCacheCartaoRanking({ dados: cartao });
    expect(montarDadosCartaoRankingDaPagina("#/ranking/municipios")).toEqual(
      cartao,
    );
    expect(montarDadosCartaoRankingDaPagina("#/destaques")).toBeNull();
    limparCacheCartaoRanking();
    expect(montarDadosCartaoRankingDaPagina("#/ranking/municipios")).toBeNull();
  });

  it("desenha em 1200×630 × escala 2×", () => {
    const e = estado({ uf: "PR" });
    const r = montarRankingMunicipios(dados, e);
    const cartao = montarDadosCartaoRankingMunicipios(e, r.linhas, dados, {
      tipos,
      mes: mesFmt,
    })!;
    const canvas = stubCanvas();
    desenharCartaoRanking(cartao, "claro", canvas);
    expect(canvas.width).toBe(LARGURA_CARTAO * ESCALA_CARTAO);
    expect(canvas.height).toBe(ALTURA_CARTAO * ESCALA_CARTAO);
  });

  it("botão Baixar cartão traz os data-attributes padrão", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("data-copiar-cartao");
  });
});
