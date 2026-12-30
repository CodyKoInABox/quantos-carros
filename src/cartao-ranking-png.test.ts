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
  montarDadosCartaoRankingEstados,
  montarDadosCartaoRankingMM,
  montarDadosCartaoRankingMunicipios,
  nomeArquivoCartaoRanking,
  partesArquivoCartaoRankingEstados,
  partesArquivoCartaoRankingMM,
  partesArquivoCartaoRankingMunicipios,
  resumoCartaoRankingEstados,
  resumoCartaoRankingMM,
  resumoCartaoRankingMunicipios,
  subtituloCartaoRankingEstados,
  subtituloCartaoRankingMM,
  subtituloCartaoRankingMunicipios,
  textoFonteCartaoRanking,
  tituloCartaoRankingEstados,
  tituloCartaoRankingMM,
  tituloCartaoRankingMunicipios,
  atualizarCacheCartaoRanking,
} from "./cartao-ranking-png";
import {
  ESTADO_PADRAO as ESTADO_ESTADOS_PADRAO,
  montarRankingEstados,
  type EstadoRankingEstados,
} from "./ranking-estados";
import {
  deOrdemLegadaMM,
  ESTADO_MM_PADRAO,
  montarRankingMM,
  resumirRankingMM,
  type DetalhesMM,
  type EstadoRankingMM,
  type ItemRankingMM,
  type LinhaRankingMM,
  type OrdemRankingMM,
} from "./ranking-mm";
import {
  ESTADO_PADRAO,
  filtrarLinhasRanking,
  montarRankingMunicipios,
  normalizarOrdemMunicipios,
  type EstadoOrdemMunicipios,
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
  p: Partial<Omit<EstadoRankingMunicipios, "ordem">> & {
    ordem?: EstadoOrdemMunicipios | "asc" | "desc";
  } = {},
): EstadoRankingMunicipios => {
  const { ordem, ...rest } = p;
  return {
    ...ESTADO_PADRAO,
    ...rest,
    ...(ordem !== undefined ? { ordem: normalizarOrdemMunicipios(ordem) } : {}),
  };
};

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
  it("cache da página responde em municípios, estados e MM", () => {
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
    expect(montarDadosCartaoRankingDaPagina("#/ranking/estados")).toEqual(
      cartao,
    );
    expect(montarDadosCartaoRankingDaPagina("#/ranking")).toEqual(cartao);
    expect(montarDadosCartaoRankingDaPagina("#/ranking/sp")).toEqual(cartao);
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

  it("trunca limpo municípios com nomes longos e mantém rodapé SENATRAN", () => {
    const e = estado({ uf: "MT" });
    const r = montarRankingMunicipios(dados, e);
    const base = montarDadosCartaoRankingMunicipios(e, r.linhas, dados, {
      tipos,
      mes: mesFmt,
    })!;
    const cartao = {
      ...base,
      itens: [
        {
          posicao: 1,
          nome: "Vila Bela da Santíssima Trindade",
          detalhe: "MT",
          valorTexto: "12.345",
          fracao: 1,
        },
        ...base.itens.slice(1, 5),
      ],
    };
    const canvas = stubCanvas();
    desenharCartaoRanking(cartao, "claro", canvas);
    const textos = (
      canvas.getContext("2d")!.fillText as ReturnType<typeof vi.fn>
    ).mock.calls.map((c) => String(c[0]));
    expect(textos).toContain("Quantos Carros");
    expect(textos).toContain("Ranking");
    expect(textos.some((t) => /SENATRAN|Fonte:/i.test(t))).toBe(true);
    const rotulo = textos.find(
      (t) => t.includes("Vila Bela") || (t.startsWith("1.") && t.endsWith("…")),
    );
    expect(rotulo).toBeDefined();
    // Coluna de rótulo ~340*s; mock mede 8px/char.
    expect(rotulo!.length * 8).toBeLessThanOrEqual(340 * 2 + 8);
  });

  it("botão Baixar cartão traz os data-attributes padrão", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("data-copiar-cartao");
  });
});

const estadoEstados = (
  p: Partial<EstadoRankingEstados> = {},
): EstadoRankingEstados => ({ ...ESTADO_ESTADOS_PADRAO, ...p });

describe("montarDadosCartaoRankingEstados", () => {
  it("devolve null quando não há linhas", () => {
    expect(
      montarDadosCartaoRankingEstados(estadoEstados(), [], dados, { tipos }),
    ).toBeNull();
  });

  it("monta top 5 com nome+UF, frações 0..1 e arquivo ranking-estados", () => {
    const e = estadoEstados({ indicador: "total" });
    const r = montarRankingEstados(dados, e);
    const cartao = montarDadosCartaoRankingEstados(e, r.linhas, dados, {
      tipos,
      mes: mesFmt,
    });
    expect(cartao).not.toBeNull();
    expect(cartao!.itens).toHaveLength(5);
    expect(cartao!.itens[0]!.fracao).toBe(1);
    for (const item of cartao!.itens) {
      expect(item.fracao).toBeGreaterThanOrEqual(0);
      expect(item.fracao).toBeLessThanOrEqual(1);
      expect(item.nome.length).toBeGreaterThan(0);
      expect(item.detalhe).toMatch(/^[A-Z]{2}$/);
      expect(item.valorTexto.length).toBeGreaterThan(0);
    }
    expect(cartao!.titulo).toBe("Ranking de estados — Total de veículos");
    expect(cartao!.subtitulo).toBe("Brasil · maiores");
    expect(cartao!.resumo).toMatch(/estados/);
    expect(cartao!.resumo).toContain("veículos no recorte");
    expect(cartao!.mes).toBe(mesFmt);
    expect(cartao!.arquivo).toBe(
      "quantos-carros-ranking-estados-total-brasil.png",
    );
  });

  it("reflete região, ordem crescente e busca no subtítulo", () => {
    const e = estadoEstados({
      regiao: "sul",
      ordem: "asc",
      indicador: "automoveis-por-mil",
    });
    const r = montarRankingEstados(dados, e);
    const cartao = montarDadosCartaoRankingEstados(e, r.linhas, dados, {
      tipos,
      mes: mesFmt,
      termoBusca: "paraná",
    });
    expect(cartao).not.toBeNull();
    expect(cartao!.titulo).toBe(
      "Ranking de estados — Automóveis por 1.000 hab.",
    );
    expect(cartao!.subtitulo).toBe("Sul · busca “paraná” · menores");
    expect(cartao!.arquivo).toBe(
      "quantos-carros-ranking-estados-automoveis-por-mil-sul-menores.png",
    );
    expect(partesArquivoCartaoRankingEstados(e)).toEqual([
      "automoveis-por-mil",
      "sul",
      "menores",
    ]);
  });

  it("título, subtítulo e resumo auxiliares", () => {
    expect(tituloCartaoRankingEstados(estadoEstados(), tipos)).toBe(
      "Ranking de estados — Total de veículos",
    );
    expect(subtituloCartaoRankingEstados(estadoEstados())).toBe(
      "Brasil · maiores",
    );
    expect(
      subtituloCartaoRankingEstados(estadoEstados({ regiao: "nordeste" })),
    ).toBe("Nordeste · maiores");
    const e = estadoEstados({ tipo: "MOTOCICLETA", indicador: "total" });
    const r = montarRankingEstados(dados, e);
    expect(resumoCartaoRankingEstados(r.linhas, dados, e, tipos)).toMatch(
      /motocicletas no recorte/,
    );
  });
});

const itensMM: ItemRankingMM[] = [
  { id: 0, nome: "Volkswagen Gol", chave: "volkswagen/gol", qtd: 7000 },
  { id: 1, nome: "Volkswagen Fusca", chave: "volkswagen/fusca", qtd: 2000 },
  { id: 2, nome: "BYD Dolphin", chave: "byd/dolphin", qtd: 1500 },
  { id: 3, nome: "Citroën C3", chave: "citroen/c3", qtd: 500 },
  { id: 4, nome: "Toyota Hilux", chave: "toyota/hilux", qtd: 3000 },
  { id: 5, nome: "Raro X", chave: "raro/x", qtd: 12000 },
];

const detalhesMM: DetalhesMM = {
  marcas: [
    { idade: 12, importados: 100, municipios: 4000 },
    { idade: 8, importados: 50, municipios: 2000 },
    { idade: 2, importados: 800, municipios: 900 },
    { idade: 10, importados: 20, municipios: 500 },
    { idade: 7, importados: 200, municipios: 1500 },
    { idade: null, importados: 0, municipios: 10 },
  ],
  modelos: [
    { idade: 15, importados: 0, municipios: 5000 },
    { idade: 50, importados: 100, municipios: 3000 },
    { idade: 1.1, importados: 1500, municipios: 800 },
    { idade: 8, importados: 50, municipios: 900 },
    { idade: 6, importados: 3000, municipios: 4000 },
    { idade: null, importados: 0, municipios: 2 },
  ],
};

const marcasMM: ItemRankingMM[] = [
  { id: 0, nome: "Volkswagen", chave: "volkswagen", qtd: 9000 },
  { id: 1, nome: "Fiat", chave: "fiat", qtd: 5000 },
  { id: 2, nome: "BYD", chave: "byd", qtd: 1500 },
  { id: 3, nome: "Citroën", chave: "citroen", qtd: 500 },
  { id: 4, nome: "Toyota", chave: "toyota", qtd: 3000 },
  { id: 5, nome: "Raro", chave: "raro", qtd: 12000 },
];

const estadoMM = (
  p: Omit<Partial<EstadoRankingMM>, "ordem"> & {
    ordem?: EstadoRankingMM["ordem"] | OrdemRankingMM;
  } = {},
): EstadoRankingMM => {
  const { ordem, ...rest } = p;
  const base: EstadoRankingMM = {
    ...ESTADO_MM_PADRAO,
    tipo: "modelos",
    ...rest,
  };
  if (ordem == null) return base;
  if (
    ordem === "mais-comuns" ||
    ordem === "mais-novos" ||
    ordem === "mais-antigos" ||
    ordem === "mais-importados" ||
    ordem === "mais-espalhados"
  ) {
    return { ...base, ...deOrdemLegadaMM(ordem) };
  }
  return { ...base, ordem };
};

describe("montarDadosCartaoRankingMM", () => {
  it("devolve null quando não há linhas ou visão geral", () => {
    expect(
      montarDadosCartaoRankingMM(estadoMM(), [], {
        mes: mesFmt,
        resumo: resumirRankingMM([], 1000, false),
      }),
    ).toBeNull();
    expect(
      montarDadosCartaoRankingMM(estadoMM({ tipo: null }), [], {
        mes: mesFmt,
        resumo: resumirRankingMM([], 1000, false),
      }),
    ).toBeNull();
  });

  it("monta ranking de modelos mais comuns (Brasil)", () => {
    const e = estadoMM({ ordem: "mais-comuns", min: 0 });
    const { linhas } = montarRankingMM(itensMM, e, detalhesMM, "modelos");
    const resumo = resumirRankingMM(linhas, 100_000, true);
    const cartao = montarDadosCartaoRankingMM(e, linhas, {
      mes: mesFmt,
      resumo,
    });
    expect(cartao).not.toBeNull();
    expect(cartao!.titulo).toBe(
      "Ranking de modelos — Mais comuns (total de veículos)",
    );
    expect(cartao!.subtitulo).toBe("Brasil");
    expect(cartao!.itens).toHaveLength(5);
    expect(cartao!.itens[0]!.nome).toBe("Raro X");
    expect(cartao!.itens[0]!.fracao).toBe(1);
    expect(cartao!.itens[0]!.valorTexto).toMatch(/\d/);
    expect(cartao!.resumo).toMatch(/modelos/);
    expect(cartao!.arquivo).toBe(
      "quantos-carros-ranking-mm-modelos-brasil-mais-comuns.png",
    );
  });

  it("monta ranking de marcas com UF, marca filtrada, piso e busca", () => {
    const e = estadoMM({
      tipo: "marcas",
      ordem: "mais-comuns",
      min: 10_000,
      q: "raro",
    });
    const { linhas } = montarRankingMM(marcasMM, e, detalhesMM, "marcas");
    const resumo = resumirRankingMM(linhas, 50_000, false);
    const cartao = montarDadosCartaoRankingMM(e, linhas, {
      mes: mesFmt,
      uf: "SP",
      ufNome: "São Paulo (SP)",
      marcaFiltrada: "Volkswagen",
      resumo,
    });
    expect(cartao).not.toBeNull();
    expect(cartao!.titulo).toBe(
      "Ranking de marcas — Mais comuns (total de veículos)",
    );
    expect(cartao!.subtitulo).toBe(
      "São Paulo (SP) · Volkswagen · ≥ 10.000 veículos · busca “raro”",
    );
    expect(cartao!.resumo).toMatch(/marca/);
    expect(cartao!.arquivo).toBe(
      "quantos-carros-ranking-mm-marcas-sp-mais-comuns-min-10000.png",
    );
    expect(partesArquivoCartaoRankingMM(e, "SP")).toEqual([
      "marcas",
      "sp",
      "mais-comuns",
      "min-10000",
    ]);
  });

  it("formata valor conforme a ordem (novos, importados, espalhados)", () => {
    const base = { min: 0 as number | null };
    const casos: {
      ordem: OrdemRankingMM;
      trechoValor: RegExp;
      trechoTitulo: string;
    }[] = [
      {
        ordem: "mais-novos",
        trechoValor: /anos$/,
        trechoTitulo: "Mais novos",
      },
      {
        ordem: "mais-antigos",
        trechoValor: /anos$/,
        trechoTitulo: "Mais antigos",
      },
      {
        ordem: "mais-importados",
        trechoValor: /%$/,
        trechoTitulo: "Mais importados",
      },
      {
        ordem: "mais-espalhados",
        trechoValor: /^\d/,
        trechoTitulo: "Mais espalhados",
      },
    ];
    for (const c of casos) {
      const e = estadoMM({ ...base, ordem: c.ordem, min: 0 });
      const { linhas } = montarRankingMM(itensMM, e, detalhesMM, "modelos");
      const resumo = resumirRankingMM(linhas, 100_000, true);
      const cartao = montarDadosCartaoRankingMM(e, linhas, {
        mes: mesFmt,
        resumo,
      });
      expect(cartao, c.ordem).not.toBeNull();
      expect(cartao!.titulo).toContain(c.trechoTitulo);
      expect(cartao!.itens.length).toBeGreaterThan(0);
      expect(cartao!.itens[0]!.valorTexto).toMatch(c.trechoValor);
      for (const item of cartao!.itens) {
        expect(item.fracao).toBeGreaterThanOrEqual(0);
        expect(item.fracao).toBeLessThanOrEqual(1);
      }
    }
  });

  it("título e subtítulo auxiliares", () => {
    expect(tituloCartaoRankingMM(estadoMM({ tipo: null }))).toBeNull();
    expect(tituloCartaoRankingMM(estadoMM({ tipo: "marcas" }))).toContain(
      "Ranking de marcas",
    );
    expect(subtituloCartaoRankingMM(estadoMM({ min: 1000 }))).toBe(
      "Brasil · ≥ 1.000 veículos",
    );
    expect(subtituloCartaoRankingMM(estadoMM({ exclusivas: "carros" }))).toBe(
      "Brasil · só carros exclusivos",
    );
    expect(
      partesArquivoCartaoRankingMM(
        estadoMM({ tipo: "marcas", exclusivas: "carros" }),
        null,
      ),
    ).toEqual(["marcas", "brasil", "mais-comuns", "exclusivas"]);
    expect(
      resumoCartaoRankingMM(
        {
          itens: 1,
          veiculos: 10,
          pctFrota: null,
          idadeMedia: null,
          pctImportados: null,
        },
        "marcas",
      ),
    ).toBe("1 marca · 10 veículos no recorte");
  });

  it("linhas tipadas de LinhaRankingMM entram no cartão", () => {
    const linhas: LinhaRankingMM[] = [
      {
        id: 0,
        nome: "Alpha",
        chave: "alpha",
        qtd: 100,
        pos: 1,
        detalhe: null,
        valor: 100,
      },
      {
        id: 1,
        nome: "Beta",
        chave: "beta",
        qtd: 50,
        pos: 2,
        detalhe: null,
        valor: 50,
      },
    ];
    const cartao = montarDadosCartaoRankingMM(estadoMM(), linhas, {
      mes: mesFmt,
      resumo: resumirRankingMM(linhas, 200, false),
    });
    expect(cartao!.itens).toHaveLength(2);
    expect(cartao!.itens[0]!.fracao).toBe(1);
    expect(cartao!.itens[1]!.fracao).toBe(0.5);
  });
});
