import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import { csvRankingMM, nomeArquivoCsvMM } from "./ranking-csv";
import {
  aplicarPresetRankingMM,
  atalhoCompararTopRankingMM,
  botaoSortearDueloRankingMm,
  deOrdemLegadaMM,
  direcaoPadraoColunaRankingMM,
  ehColunaOrdemRankingMM,
  ESTADO_MM_PADRAO,
  filtrarLinhasRankingMM,
  hashRankingMM,
  itensElegiveisDueloRankingMm,
  lerEstadoRankingMM,
  sincronizarUrlRankingMM,
  linkCompararTop3,
  linkCompararTopMM,
  MINIMO_AUTOMATICO,
  MINIMOS_MM,
  minimoAutomaticoAplicado,
  minimoEfetivo,
  comModeloEfetivoRankingMM,
  montarRankingMM,
  ORDENS_COLUNAS_MM,
  ordensDisponiveis,
  PRESETS_RANKING_MM,
  presetRankingMMAtivo,
  presetsRankingMMDisponiveis,
  proximaOrdemRankingMM,
  proximoLimite,
  resumirRankingMM,
  rotuloCompararTopRankingMM,
  slugBuscaRankingMM,
  slugMarcaDoItem,
  slugOrdemArquivoMM,
  sortearDueloRankingMm,
  textoContagemRankingMM,
} from "./ranking-mm";
import type {
  ColunaOrdemRankingMM,
  DetalhesMM,
  EstadoRankingMM,
  ItemRankingMM,
  LinhaRankingMM,
  OrdemRankingMM,
} from "./ranking-mm";
import type { IndiceMM, Marca, Modelo } from "./mm";

const itens: ItemRankingMM[] = [
  { id: 0, nome: "Volkswagen Gol", chave: "volkswagen/gol", qtd: 7000 },
  { id: 1, nome: "Volkswagen Fusca", chave: "volkswagen/fusca", qtd: 2000 },
  { id: 2, nome: "BYD Dolphin", chave: "byd/dolphin", qtd: 1500 },
  { id: 3, nome: "Citroën C3", chave: "citroen/c3", qtd: 500 },
  { id: 4, nome: "Toyota Hilux", chave: "toyota/hilux", qtd: 3000 },
  { id: 5, nome: "Raro X", chave: "raro/x", qtd: 12000 },
];

const itensBugatti: ItemRankingMM[] = [
  {
    id: 10,
    nome: "Bugatti Sem modelo informado",
    chave: "bugatti/sem-modelo-informado",
    qtd: 50,
  },
  {
    id: 11,
    nome: "Bugatti Chiron",
    chave: "bugatti/chiron",
    qtd: 1,
  },
];

const detalhes: DetalhesMM = {
  marcas: [],
  modelos: [
    { idade: 15, importados: 0, municipios: 5000 },
    { idade: 50, importados: 100, municipios: 3000 },
    { idade: 1.1, importados: 1500, municipios: 800 },
    { idade: 8, importados: 50, municipios: 900 },
    { idade: 6, importados: 3000, municipios: 4000 },
    { idade: null, importados: 0, municipios: 2 },
  ],
};

type DirecaoOuLegado = EstadoRankingMM["ordem"] | OrdemRankingMM;
type EstadoMMInput = Omit<Partial<EstadoRankingMM>, "ordem"> & {
  /** Direção (`asc`/`desc`) ou critério legado (`mais-novos`, …). */
  ordem?: DirecaoOuLegado;
};

/** Aceita estado novo ou atalho legado (`ordem: "mais-novos"`). */
const e = (p: EstadoMMInput = {}): EstadoRankingMM => {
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

const nomes = (r: { linhas: { nome: string }[] }) =>
  r.linhas.map((l) => l.nome);

/** Expande `ordem: "mais-novos"` legado no objeto esperado do estado. */
function esperadoMM(
  p: EstadoMMInput &
    Pick<EstadoRankingMM, "tipo" | "min" | "q" | "exclusivas" | "comModelo">,
): EstadoRankingMM {
  return e(p);
}

describe("ordenar", () => {
  it("mais comuns mantém a ordem por quantidade", () => {
    expect(nomes(montarRankingMM(itens, e({}), detalhes, "modelos"))).toEqual([
      "Raro X",
      "Volkswagen Gol",
      "Toyota Hilux",
      "Volkswagen Fusca",
      "BYD Dolphin",
      "Citroën C3",
    ]);
  });
  it("mais novos e mais antigos pela idade média; sem idade fica fora", () => {
    const novos = montarRankingMM(
      itens,
      e({ ordem: "mais-novos", min: 0 }),
      detalhes,
      "modelos",
    );
    expect(nomes(novos)[0]).toBe("BYD Dolphin");
    expect(novos.semValor).toBe(1);
    const antigos = montarRankingMM(
      itens,
      e({ ordem: "mais-antigos", min: 0 }),
      detalhes,
      "modelos",
    );
    expect(nomes(antigos)[0]).toBe("Volkswagen Fusca");
  });
  it("mais importados pela porcentagem, mais espalhados pelo nº de municípios", () => {
    const imp = nomes(
      montarRankingMM(
        itens,
        e({ ordem: "mais-importados", min: 0 }),
        detalhes,
        "modelos",
      ),
    );
    expect(imp.slice(0, 2)).toEqual(["Toyota Hilux", "BYD Dolphin"]);
    expect(
      nomes(
        montarRankingMM(
          itens,
          e({ ordem: "mais-espalhados" }),
          detalhes,
          "modelos",
        ),
      ).slice(0, 2),
    ).toEqual(["Volkswagen Gol", "Toyota Hilux"]);
  });
});

describe("filtros", () => {
  it("frota mínima", () => {
    expect(
      nomes(montarRankingMM(itens, e({ min: 3000 }), null, "modelos")),
    ).toEqual(["Raro X", "Volkswagen Gol", "Toyota Hilux"]);
  });
  it("mínimo automático de 10.000 só nas ordens por idade/importados sem escolha", () => {
    expect(minimoEfetivo(e({ ordem: "mais-antigos" }))).toBe(10000);
    expect(minimoAutomaticoAplicado(e({ ordem: "mais-novos" }))).toBe(true);
    expect(minimoEfetivo(e({ ordem: "mais-antigos", min: 0 }))).toBe(0);
    expect(minimoEfetivo(e({ ordem: "mais-comuns" }))).toBe(0);
    expect(minimoEfetivo(e({ ordem: "mais-espalhados" }))).toBe(0);
  });
  it("só exclusivas: não aplica o mínimo automático (marcas raras continuam na lista)", () => {
    expect(
      minimoEfetivo(e({ ordem: "mais-novos", exclusivas: "carros" })),
    ).toBe(0);
    expect(
      minimoAutomaticoAplicado(
        e({ ordem: "mais-antigos", exclusivas: "carros" }),
      ),
    ).toBe(false);
    // Mínimo manual continua valendo
    expect(
      minimoEfetivo(
        e({ ordem: "mais-novos", exclusivas: "carros", min: 1000 }),
      ),
    ).toBe(1000);
  });
  it("paginação 50 → 100 → 200 → tudo", () => {
    expect(proximoLimite(50, 1000)).toBe(100);
    expect(proximoLimite(100, 1000)).toBe(200);
    expect(proximoLimite(200, 1000)).toBe(1000);
    expect(proximoLimite(50, 70)).toBe(70);
  });
});

describe("ações", () => {
  it("Comparar top 3", () => {
    const vw = filtrarLinhasRankingMM(
      montarRankingMM(itens, e({}), null, "modelos").linhas,
      "volkswagen",
    );
    expect(linkCompararTop3("modelos", vw)).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,volkswagen/fusca",
    );
    const top = montarRankingMM(itens, e({}), null, "modelos").linhas;
    expect(linkCompararTop3("modelos", top)).toBe(
      "#/comparar/modelos?itens=raro/x,volkswagen/gol,toyota/hilux",
    );
    expect(
      linkCompararTop3("marcas", [
        { ...top[0]!, chave: "honda" },
        { ...top[1]!, chave: "fiat" },
        { ...top[2]!, chave: "ford" },
      ]),
    ).toBe("#/comparar/marcas?itens=honda,fiat,ford");
    expect(linkCompararTop3("modelos", top.slice(0, 1))).toBeNull();
  });
  it("CSV com BOM UTF-8 e separador ;", () => {
    const { linhas } = montarRankingMM(
      itens,
      e({ ordem: "mais-antigos", min: 0 }),
      detalhes,
      "modelos",
    );
    const csv = csvRankingMM(linhas, "modelos", true, {
      mes: "2026-10",
      totalFrota: 4000,
    });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const linhasCsv = csv.slice(1).trim().split("\r\n");
    expect(linhasCsv[0]).toBe(
      "Posicao;Modelo;Frota;Participacao_Pct;Idade_Media_Anos;Importados;Importados_Pct;Municipios;Mes_Referencia",
    );
    expect(linhasCsv[1]).toBe(
      "1;Volkswagen Fusca;2000;50,00;50,0;100;5,0;3000;2026-10",
    );
    const simples = csvRankingMM(linhas, "marcas", false, { mes: "2026-10" })
      .slice(1)
      .split("\r\n");
    expect(simples[0]).toBe(
      "Posicao;Marca;Frota;Participacao_Pct;Mes_Referencia",
    );
  });
});

describe("linkCompararTopMM", () => {
  const marca = (id: number, slug: string): Marca =>
    ({
      id,
      nome: slug,
      slug,
      grupo: "veiculo",
      total: 1,
      arquivo: -1,
    }) as Marca;
  const modelo = (id: number, marcaId: number, slug: string): Modelo =>
    ({
      id,
      marca: marcaId,
      nome: slug,
      slug,
      grupo: "veiculo",
      total: 1,
    }) as Modelo;

  const indice: Pick<IndiceMM, "marcas" | "modelos"> = {
    marcas: [marca(0, "volkswagen"), marca(1, "fiat"), marca(2, "ford")],
    modelos: [
      modelo(0, 0, "gol"),
      modelo(1, 0, "fusca"),
      modelo(2, 1, "uno"),
      modelo(3, 2, "ka"),
    ],
  };

  it("chaves: 3/2 itens geram link; <2 ou vazios → null", () => {
    expect(linkCompararTopMM("marcas", ["fiat", "vw", "gm"])).toBe(
      "#/comparar/marcas?itens=fiat,vw,gm",
    );
    expect(linkCompararTopMM("marcas", ["fiat", "vw"])).toBe(
      "#/comparar/marcas?itens=fiat,vw",
    );
    expect(linkCompararTopMM("marcas", ["fiat"])).toBeNull();
    expect(linkCompararTopMM("modelos", ["volkswagen/gol"])).toBeNull();
    expect(
      linkCompararTopMM("modelos", ["volkswagen/gol", "fiat/uno", "ford/ka"]),
    ).toBe("#/comparar/modelos?itens=volkswagen/gol,fiat/uno,ford/ka");
  });

  it("marca: menos de 2 → null; 2 → n:2; 3+ → n:3; ignora ids inválidos e duplicatas", () => {
    expect(linkCompararTopMM(indice, "marca", [])).toBeNull();
    expect(linkCompararTopMM(indice, "marca", [{ id: 0 }])).toBeNull();
    expect(
      linkCompararTopMM(indice, "marca", [{ id: 99 }, { id: 0 }]),
    ).toBeNull();
    expect(linkCompararTopMM(indice, "marca", [{ id: 0 }, { id: 1 }])).toEqual({
      href: "#/comparar/marcas?itens=volkswagen,fiat",
      n: 2,
    });
    expect(
      linkCompararTopMM(indice, "marca", [
        { id: 0 },
        { id: 1 },
        { id: 2 },
        { id: 0 },
      ]),
    ).toEqual({
      href: "#/comparar/marcas?itens=volkswagen,fiat,ford",
      n: 3,
    });
    expect(
      linkCompararTopMM(indice, "marca", [
        { id: 99 },
        { id: 0 },
        { id: 0 },
        { id: 1 },
        { id: 2 },
      ]),
    ).toEqual({
      href: "#/comparar/marcas?itens=volkswagen,fiat,ford",
      n: 3,
    });
  });

  it("modelo: menos de 2 → null; 2 → n:2; 3+ → n:3; ignora ids inválidos e duplicatas", () => {
    expect(linkCompararTopMM(indice, "modelo", [])).toBeNull();
    expect(linkCompararTopMM(indice, "modelo", [{ id: 0 }])).toBeNull();
    expect(
      linkCompararTopMM(indice, "modelo", [{ id: 99 }, { id: 0 }]),
    ).toBeNull();
    expect(linkCompararTopMM(indice, "modelo", [{ id: 0 }, { id: 1 }])).toEqual(
      {
        href: "#/comparar/modelos?itens=volkswagen/gol,volkswagen/fusca",
        n: 2,
      },
    );
    expect(
      linkCompararTopMM(indice, "modelo", [
        { id: 0 },
        { id: 1 },
        { id: 2 },
        { id: 3 },
      ]),
    ).toEqual({
      href: "#/comparar/modelos?itens=volkswagen/gol,volkswagen/fusca,fiat/uno",
      n: 3,
    });
    expect(
      linkCompararTopMM(indice, "modelo", [
        { id: 99 },
        { id: 0 },
        { id: 0 },
        { id: 2 },
        { id: 3 },
      ]),
    ).toEqual({
      href: "#/comparar/modelos?itens=volkswagen/gol,fiat/uno,ford/ka",
      n: 3,
    });
  });
});

describe("resumirRankingMM", () => {
  const linha = (
    p: Partial<LinhaRankingMM> & Pick<LinhaRankingMM, "id" | "qtd">,
  ): LinhaRankingMM => ({
    nome: p.nome ?? `item-${p.id}`,
    chave: p.chave ?? `chave-${p.id}`,
    pos: p.pos ?? p.id + 1,
    detalhe: p.detalhe ?? null,
    valor: p.valor ?? p.qtd,
    id: p.id,
    qtd: p.qtd,
  });

  it("lista vazia", () => {
    expect(resumirRankingMM([], 1000, true)).toEqual({
      itens: 0,
      veiculos: 0,
      pctFrota: null,
      idadeMedia: null,
      pctImportados: null,
    });
  });

  it("recorte sem detalhes (Brasil e UF; totalFrota = 0)", () => {
    const linhas = [linha({ id: 0, qtd: 7000 }), linha({ id: 1, qtd: 3000 })];
    expect(resumirRankingMM(linhas, 100_000, false)).toEqual({
      itens: 2,
      veiculos: 10_000,
      pctFrota: 10,
      idadeMedia: null,
      pctImportados: null,
    });
    expect(resumirRankingMM(linhas, 50_000, false).pctFrota).toBe(20);
    expect(resumirRankingMM(linhas, 0, false)).toEqual({
      itens: 2,
      veiculos: 10_000,
      pctFrota: null,
      idadeMedia: null,
      pctImportados: null,
    });
  });

  it("recorte com detalhes: idade ponderada e % importados", () => {
    const linhas = [
      linha({
        id: 0,
        qtd: 1000,
        detalhe: { idade: 10, importados: 100, municipios: 10 },
      }),
      linha({
        id: 1,
        qtd: 3000,
        detalhe: { idade: 20, importados: 600, municipios: 20 },
      }),
      // idade null entra em importados, mas não na média de idade
      linha({
        id: 2,
        qtd: 1000,
        detalhe: { idade: null, importados: 500, municipios: 5 },
      }),
      // sem detalhe: fora de idade e de importados
      linha({ id: 3, qtd: 500, detalhe: null }),
    ];
    const r = resumirRankingMM(linhas, 10_000, true);
    expect(r.itens).toBe(4);
    expect(r.veiculos).toBe(5500);
    expect(r.pctFrota).toBeCloseTo(55);
    // (10*1000 + 20*3000) / (1000+3000) = 17.5
    expect(r.idadeMedia).toBe(17.5);
    // (100+600+500) / (1000+3000+1000) = 0.24 → 24%
    expect(r.pctImportados).toBe(24);
  });

  it("soma o recorte inteiro, não só uma página", () => {
    const linhas = Array.from({ length: 5 }, (_, i) =>
      linha({ id: i, qtd: 1000 * (i + 1) }),
    );
    const r = resumirRankingMM(linhas, 100_000, false);
    expect(r.itens).toBe(5);
    expect(r.veiculos).toBe(15_000);
    expect(r.pctFrota).toBe(15);
  });
});

describe("PRESETS_RANKING_MM", () => {
  it("tem 6 presets com ids únicos, rótulos e mínimo canônico", () => {
    expect(PRESETS_RANKING_MM).toHaveLength(6);
    expect(MINIMO_AUTOMATICO).toBe(10_000);
    expect(MINIMOS_MM.some((m) => m.valor === MINIMO_AUTOMATICO)).toBe(true);
    const ids = PRESETS_RANKING_MM.map((p) => p.id);
    expect(ids).toEqual([
      "marcas-comuns",
      "modelos-comuns",
      "modelos-novos",
      "modelos-antigos",
      "modelos-importados",
      "modelos-espalhados",
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const p of PRESETS_RANKING_MM) {
      expect(p.rotulo.trim().length).toBeGreaterThan(0);
      expect(MINIMOS_MM.some((m) => m.valor === p.minimo)).toBe(true);
    }
    expect(PRESETS_RANKING_MM[0]).toMatchObject({
      id: "marcas-comuns",
      rotulo: "Marcas mais comuns",
      tipo: "marcas",
      ordem: "mais-comuns",
      minimo: 0,
    });
    expect(PRESETS_RANKING_MM[1]).toMatchObject({
      id: "modelos-comuns",
      tipo: "modelos",
      ordem: "mais-comuns",
      minimo: 0,
    });
    expect(PRESETS_RANKING_MM[2]).toMatchObject({
      id: "modelos-novos",
      tipo: "modelos",
      ordem: "mais-novos",
      minimo: MINIMO_AUTOMATICO,
    });
    expect(PRESETS_RANKING_MM[3]).toMatchObject({
      id: "modelos-antigos",
      ordem: "mais-antigos",
      minimo: MINIMO_AUTOMATICO,
    });
    expect(PRESETS_RANKING_MM[4]).toMatchObject({
      id: "modelos-importados",
      ordem: "mais-importados",
      minimo: MINIMO_AUTOMATICO,
    });
    expect(PRESETS_RANKING_MM[5]).toMatchObject({
      id: "modelos-espalhados",
      ordem: "mais-espalhados",
      minimo: 0,
    });
  });

  it("Brasil tem os 6; UF só os sem detalhes", () => {
    expect(presetsRankingMMDisponiveis(null)).toEqual(PRESETS_RANKING_MM);
    expect(presetsRankingMMDisponiveis(null)).toHaveLength(6);
    const sp = presetsRankingMMDisponiveis("SP");
    expect(sp.map((p) => p.id)).toEqual(["marcas-comuns", "modelos-comuns"]);
    expect(sp.every((p) => p.ordem === "mais-comuns")).toBe(true);
  });
});

describe("presetRankingMMAtivo", () => {
  it("reconhece cada preset no Brasil", () => {
    for (const p of PRESETS_RANKING_MM) {
      expect(
        presetRankingMMAtivo(
          e({ tipo: p.tipo, ordem: p.ordem, min: p.minimo }),
          null,
        ),
        p.id,
      ).toBe(p.id);
    }
  });

  it("ignora min e q; visão geral e customizados voltam null", () => {
    expect(
      presetRankingMMAtivo(
        e({ tipo: "modelos", ordem: "mais-novos", min: 0, q: "vw" }),
        null,
      ),
    ).toBe("modelos-novos");
    expect(presetRankingMMAtivo(ESTADO_MM_PADRAO, null)).toBeNull();
    expect(
      presetRankingMMAtivo(e({ tipo: "marcas", ordem: "mais-novos" }), null),
    ).toBeNull();
  });

  it("em UF só casa presets sem detalhes", () => {
    expect(
      presetRankingMMAtivo(e({ tipo: "marcas", ordem: "mais-comuns" }), "SP"),
    ).toBe("marcas-comuns");
    expect(
      presetRankingMMAtivo(e({ tipo: "modelos", ordem: "mais-comuns" }), "SP"),
    ).toBe("modelos-comuns");
    expect(
      presetRankingMMAtivo(e({ tipo: "modelos", ordem: "mais-novos" }), "SP"),
    ).toBeNull();
  });
});

describe("aplicarPresetRankingMM", () => {
  it("preserva busca (q); aplica tipo, ordem e mínimo", () => {
    const base = e({
      tipo: "marcas",
      ordem: "mais-comuns",
      min: 1000,
      q: "toyota",
    });
    const novos = PRESETS_RANKING_MM.find((p) => p.id === "modelos-novos")!;
    const aplicado = aplicarPresetRankingMM(base, novos);
    expect(aplicado).toEqual(
      esperadoMM({
        tipo: "modelos",
        ordem: "mais-novos",
        min: MINIMO_AUTOMATICO,
        q: "toyota",
        exclusivas: false,
        comModelo: false,
      }),
    );
    expect(lerEstadoRankingMM(hashRankingMM(null, aplicado))).toEqual(aplicado);

    const marcas = PRESETS_RANKING_MM.find((p) => p.id === "marcas-comuns")!;
    const deModelos = aplicarPresetRankingMM(
      e({ tipo: "modelos", q: "gol", min: 50000, exclusivas: "carros" }),
      marcas,
    );
    expect(deModelos).toEqual(
      esperadoMM({
        tipo: "marcas",
        ordem: "mais-comuns",
        min: 0,
        q: "gol",
        exclusivas: "carros",
        comModelo: false,
      }),
    );
  });

  it("hash de cada preset é válido e ida-e-volta (Brasil e UF)", () => {
    for (const p of PRESETS_RANKING_MM) {
      const estado = aplicarPresetRankingMM(e({ q: "a" }), p);
      const h = hashRankingMM(null, estado);
      expect(h.startsWith("#/ranking?")).toBe(true);
      expect(lerEstadoRankingMM(h)).toEqual(estado);
      expect(presetRankingMMAtivo(estado, null)).toBe(p.id);
    }
    for (const p of presetsRankingMMDisponiveis("SP")) {
      const estado = aplicarPresetRankingMM(e({ q: "b" }), p);
      const h = hashRankingMM("SP", estado);
      expect(h.startsWith("#/ranking/sp?")).toBe(true);
      expect(lerEstadoRankingMM(h)).toEqual(estado);
      expect(presetRankingMMAtivo(estado, "SP")).toBe(p.id);
    }
  });
});

describe("URL", () => {
  it("links antigos continuam na visão padrão", () => {
    expect(lerEstadoRankingMM("#/ranking")).toEqual(ESTADO_MM_PADRAO);
    expect(lerEstadoRankingMM("#/ranking/sp")).toEqual(ESTADO_MM_PADRAO);
    expect(lerRota("#/ranking")).toEqual({ pagina: "ranking", uf: null });
    expect(lerRota("#/ranking/sp")).toEqual({ pagina: "ranking", uf: "sp" });
  });
  it("lê e escreve o estado (ida e volta)", () => {
    // Legado `?ordem=mais-antigos` ainda é lido; a escrita canônica usa `?ord=`.
    const legado =
      "#/ranking?tipo=modelos&ordem=mais-antigos&min=10000&q=volkswagen";
    const estado = lerEstadoRankingMM(legado);
    expect(estado).toEqual(
      esperadoMM({
        tipo: "modelos",
        ordem: "mais-antigos",
        min: 10000,
        q: "volkswagen",
        exclusivas: false,
        comModelo: false,
      }),
    );
    expect(hashRankingMM(null, estado)).toBe(
      "#/ranking?tipo=modelos&ord=idade&min=10000&q=volkswagen",
    );
    const sp = lerEstadoRankingMM("#/ranking/sp?tipo=marcas&q=a%20b");
    expect(sp).toEqual(
      esperadoMM({
        tipo: "marcas",
        ordem: "mais-comuns",
        min: null,
        q: "a b",
        exclusivas: false,
        comModelo: false,
      }),
    );
    expect(hashRankingMM("SP", sp)).toBe("#/ranking/sp?tipo=marcas&q=a%20b");
    expect(lerRota(legado)).toEqual({ pagina: "ranking", uf: null });
    expect(lerRota("#/ranking/sp?tipo=marcas")).toEqual({
      pagina: "ranking",
      uf: "sp",
    });
    expect(lerRota("#/ranking/municipios?indicador=total").pagina).toBe(
      "ranking-municipios",
    );
  });
  it("lê e escreve ?com_modelo=1 na aba modelos", () => {
    const h = "#/ranking?tipo=modelos&com_modelo=1";
    const estado = lerEstadoRankingMM(h);
    expect(estado).toEqual(
      esperadoMM({
        tipo: "modelos",
        ordem: "mais-comuns",
        min: null,
        q: "",
        exclusivas: false,
        comModelo: true,
      }),
    );
    expect(hashRankingMM(null, estado)).toBe(h);
    // Sem tipo, com_modelo implica visão de modelos
    expect(lerEstadoRankingMM("#/ranking?com_modelo=1").tipo).toBe("modelos");
    // Em marcas, comModelo no estado não vai para a URL
    expect(hashRankingMM(null, e({ tipo: "marcas", comModelo: true }))).toBe(
      "#/ranking?tipo=marcas",
    );
  });

  it("lê e escreve ?exclusivas=1 (carros) e ?exclusivas=motos", () => {
    const h = "#/ranking?tipo=marcas&exclusivas=1";
    const estado = lerEstadoRankingMM(h);
    expect(estado).toEqual(
      esperadoMM({
        tipo: "marcas",
        ordem: "mais-comuns",
        min: null,
        q: "",
        exclusivas: "carros",
        comModelo: false,
      }),
    );
    expect(hashRankingMM(null, estado)).toBe(h);
    expect(hashRankingMM(null, e({ tipo: "modelos" }))).toBe(
      "#/ranking?tipo=modelos",
    );
    // Sem tipo explícito, exclusivas=1 implica visão de modelos + com_modelo
    expect(lerEstadoRankingMM("#/ranking?exclusivas=1")).toEqual(
      esperadoMM({
        tipo: "modelos",
        ordem: "mais-comuns",
        min: null,
        q: "",
        exclusivas: "carros",
        comModelo: true,
      }),
    );
    expect(
      hashRankingMM("SP", e({ tipo: "modelos", exclusivas: "carros", q: "p" })),
    ).toBe("#/ranking/sp?tipo=modelos&exclusivas=1&com_modelo=1&q=p");
    // Motos: query própria; ?exclusivas=carros também lê como carros
    expect(
      lerEstadoRankingMM("#/ranking?tipo=marcas&exclusivas=motos"),
    ).toEqual(
      esperadoMM({
        tipo: "marcas",
        ordem: "mais-comuns",
        min: null,
        q: "",
        exclusivas: "motos",
        comModelo: false,
      }),
    );
    expect(
      hashRankingMM(null, e({ tipo: "marcas", exclusivas: "motos" })),
    ).toBe("#/ranking?tipo=marcas&exclusivas=motos");
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&exclusivas=carros").exclusivas,
    ).toBe("carros");
  });
  it("valores inválidos voltam ao padrão; estado não aceita ordens de detalhes", () => {
    expect(
      lerEstadoRankingMM("#/ranking?tipo=x&ordem=zzz&min=7").tipo,
    ).toBeNull();
    expect(ordensDisponiveis("SP").map((o) => o.chave)).toEqual([
      "mais-comuns",
    ]);
    expect(ordensDisponiveis(null)).toHaveLength(5);
    expect(
      lerEstadoRankingMM("#/ranking/sp?tipo=modelos&ordem=mais-novos"),
    ).toMatchObject({ ordenarPor: "qtd", ordem: "desc" });
    expect(lerEstadoRankingMM("#/ranking?ordem=mais-novos").tipo).toBe(
      "modelos",
    );
    expect(hashRankingMM(null, ESTADO_MM_PADRAO)).toBe("#/ranking");
  });
});

describe("filtro só exclusivas", () => {
  const marcasExc: ItemRankingMM[] = [
    { id: 0, nome: "Volkswagen", chave: "volkswagen", qtd: 9000 },
    { id: 1, nome: "Ferrari", chave: "ferrari", qtd: 80 },
    { id: 2, nome: "Fiat", chave: "fiat", qtd: 5000 },
    { id: 3, nome: "Porsche", chave: "porsche", qtd: 400 },
    { id: 4, nome: "Tesla", chave: "tesla", qtd: 200 },
    { id: 5, nome: "Ducati", chave: "ducati", qtd: 120 },
    { id: 6, nome: "Harley-Davidson", chave: "harley-davidson", qtd: 90 },
  ];
  const modelosExc: ItemRankingMM[] = [
    { id: 0, nome: "Volkswagen Gol", chave: "volkswagen/gol", qtd: 7000 },
    { id: 1, nome: "Ferrari 458", chave: "ferrari/458", qtd: 40 },
    { id: 2, nome: "Porsche 911", chave: "porsche/911", qtd: 300 },
    { id: 3, nome: "Fiat Uno", chave: "fiat/uno", qtd: 2000 },
    { id: 4, nome: "Tesla Model 3", chave: "tesla/model-3", qtd: 150 },
    { id: 5, nome: "Ducati Panigale", chave: "ducati/panigale", qtd: 50 },
  ];

  it("slugMarcaDoItem extrai a marca da chave", () => {
    expect(slugMarcaDoItem("marcas", { chave: "ferrari" })).toBe("ferrari");
    expect(slugMarcaDoItem("modelos", { chave: "ferrari/458" })).toBe(
      "ferrari",
    );
    expect(slugMarcaDoItem("modelos", { chave: "porsche" })).toBe("porsche");
  });

  it("filtra marcas e modelos por carros ou motos exclusivos (sem misturar)", () => {
    expect(
      nomes(
        montarRankingMM(
          marcasExc,
          e({ tipo: "marcas", exclusivas: "carros" }),
          null,
          "marcas",
        ),
      ),
    ).toEqual(["Porsche", "Tesla", "Ferrari"]);
    expect(
      nomes(
        montarRankingMM(
          marcasExc,
          e({ tipo: "marcas", exclusivas: "motos" }),
          null,
          "marcas",
        ),
      ),
    ).toEqual(["Ducati", "Harley-Davidson"]);
    expect(
      nomes(
        montarRankingMM(
          modelosExc,
          e({ exclusivas: "carros" }),
          null,
          "modelos",
        ),
      ),
    ).toEqual(["Porsche 911", "Tesla Model 3", "Ferrari 458"]);
    expect(
      nomes(
        montarRankingMM(
          modelosExc,
          e({ exclusivas: "motos" }),
          null,
          "modelos",
        ),
      ),
    ).toEqual(["Ducati Panigale"]);
    // Desligado: lista completa
    expect(
      nomes(montarRankingMM(marcasExc, e({ tipo: "marcas" }), null, "marcas")),
    ).toHaveLength(7);
  });

  it('modelos + exclusivas exclui "Sem modelo informado" sem ?com_modelo=1', () => {
    const comSemModelo: ItemRankingMM[] = [
      ...modelosExc,
      {
        id: 20,
        nome: "Ferrari Sem modelo informado",
        chave: "ferrari/sem-modelo-informado",
        qtd: 9,
      },
      {
        id: 21,
        nome: "Porsche Sem modelo informado",
        chave: "porsche/sem-modelo-informado",
        qtd: 8,
      },
      {
        id: 22,
        nome: "Harley-Davidson Sem modelo informado",
        chave: "harley-davidson/sem-modelo-informado",
        qtd: 7,
      },
      {
        id: 23,
        nome: "Ducati Sem modelo informado",
        chave: "ducati/sem-modelo-informado",
        qtd: 6,
      },
      {
        id: 24,
        nome: "Volkswagen Sem modelo informado",
        chave: "volkswagen/sem-modelo-informado",
        qtd: 100,
      },
    ];

    // Hash sem &com_modelo=1: estado efetivo liga o filtro (checkbox/URL).
    for (const hash of [
      "#/ranking?tipo=modelos&exclusivas=carros",
      "#/ranking?tipo=modelos&exclusivas=1",
      "#/ranking?tipo=modelos&exclusivas=motos",
    ] as const) {
      const est = lerEstadoRankingMM(hash);
      expect(est.tipo).toBe("modelos");
      expect(est.comModelo).toBe(true);
      expect(comModeloEfetivoRankingMM(est)).toBe(true);
      expect(hashRankingMM(null, est)).toContain("com_modelo=1");
    }

    const carros = lerEstadoRankingMM(
      "#/ranking?tipo=modelos&exclusivas=carros",
    );
    expect(carros.exclusivas).toBe("carros");
    const nomesCarros = nomes(
      montarRankingMM(
        comSemModelo,
        { ...carros, comModelo: false },
        null,
        "modelos",
      ),
    );
    expect(nomesCarros).toEqual([
      "Porsche 911",
      "Tesla Model 3",
      "Ferrari 458",
    ]);
    expect(nomesCarros.every((n) => !/Sem modelo informado/i.test(n))).toBe(
      true,
    );

    const motos = lerEstadoRankingMM("#/ranking?tipo=modelos&exclusivas=motos");
    expect(motos.exclusivas).toBe("motos");
    const nomesMotos = nomes(
      montarRankingMM(
        comSemModelo,
        { ...motos, comModelo: false },
        null,
        "modelos",
      ),
    );
    expect(nomesMotos).toEqual(["Ducati Panigale"]);
    expect(nomesMotos.every((n) => !/Sem modelo informado/i.test(n))).toBe(
      true,
    );

    // ?com_modelo=1 continua idempotente com exclusivas.
    const comParam = lerEstadoRankingMM(
      "#/ranking?tipo=modelos&exclusivas=carros&com_modelo=1",
    );
    expect(comParam).toMatchObject({
      tipo: "modelos",
      exclusivas: "carros",
      comModelo: true,
    });
    expect(hashRankingMM(null, comParam)).toBe(
      "#/ranking?tipo=modelos&exclusivas=1&com_modelo=1",
    );

    // Sem exclusivas, modelos sem ?com_modelo=1 ainda mostram a entrada genérica.
    const regular = lerEstadoRankingMM("#/ranking?tipo=modelos");
    expect(regular.comModelo).toBe(false);
    expect(
      nomes(montarRankingMM(comSemModelo, regular, null, "modelos")).some((n) =>
        /Sem modelo informado/i.test(n),
      ),
    ).toBe(true);
  });

  it("com exclusivas + ordem por idade, mínimo automático não zera a lista", () => {
    const det: DetalhesMM = {
      marcas: [],
      modelos: [
        { idade: 10, importados: 0, municipios: 1 },
        { idade: 5, importados: 40, municipios: 20 },
        { idade: 8, importados: 300, municipios: 80 },
        { idade: 12, importados: 0, municipios: 100 },
        { idade: 2, importados: 150, municipios: 40 },
      ],
    };
    // Sem exclusivas, mínimo automático 10.000 tiraria todos os exclusivos
    expect(
      nomes(
        montarRankingMM(modelosExc, e({ ordem: "mais-novos" }), det, "modelos"),
      ),
    ).toEqual([]);
    const comExc = montarRankingMM(
      modelosExc,
      e({ ordem: "mais-novos", exclusivas: "carros" }),
      det,
      "modelos",
    );
    expect(nomes(comExc)).toEqual([
      "Tesla Model 3",
      "Ferrari 458",
      "Porsche 911",
    ]);
    expect(
      minimoEfetivo(e({ ordem: "mais-novos", exclusivas: "carros" })),
    ).toBe(0);
  });

  it("resumo, CSV, nome do arquivo e Comparar top 3 usam o recorte filtrado", () => {
    const { linhas } = montarRankingMM(
      modelosExc,
      e({ exclusivas: "carros" }),
      null,
      "modelos",
    );
    expect(linhas.map((l) => l.chave)).toEqual([
      "porsche/911",
      "tesla/model-3",
      "ferrari/458",
    ]);
    const resumo = resumirRankingMM(linhas, 10_000, false);
    expect(resumo.itens).toBe(3);
    expect(resumo.veiculos).toBe(490);
    expect(linkCompararTop3("modelos", linhas)).toBe(
      "#/comparar/modelos?itens=porsche/911,tesla/model-3,ferrari/458",
    );
    const csv = csvRankingMM(linhas, "modelos", false);
    expect(csv).toContain("Porsche 911");
    expect(csv).toContain("Ferrari 458");
    expect(csv).not.toContain("Volkswagen");
    expect(csv).not.toContain("Fiat");
    expect(nomeArquivoCsvMM(null, "modelos", e({ exclusivas: "carros" }))).toBe(
      "quantos-carros-ranking-modelos-mais-comuns-exclusivas.csv",
    );
    expect(nomeArquivoCsvMM(null, "marcas", e({ exclusivas: "motos" }))).toBe(
      "quantos-carros-ranking-marcas-mais-comuns-exclusivas-motos.csv",
    );
    expect(nomeArquivoCsvMM("SP", "marcas", e({ tipo: "marcas" }))).toBe(
      "quantos-carros-ranking-marcas-sp-mais-comuns.csv",
    );
  });
});

describe("filtrarLinhasRankingMM / textoContagemRankingMM", () => {
  const ranking = montarRankingMM(itens, e({}), null, "modelos");
  const rankingMarcas = montarRankingMM(
    [
      { id: 0, nome: "Fiat", chave: "fiat", qtd: 9000 },
      { id: 1, nome: "Toyota", chave: "toyota", qtd: 8000 },
      { id: 2, nome: "Honda", chave: "honda", qtd: 7000 },
      { id: 3, nome: "Volkswagen", chave: "volkswagen", qtd: 6000 },
    ],
    e({ tipo: "marcas" }),
    null,
    "marcas",
  );

  it("numera pos 1..N após ordenar", () => {
    ranking.linhas.forEach((l, i) => expect(l.pos).toBe(i + 1));
  });

  it("busca sem acento e preserva a posição real no ranking", () => {
    const c3 = ranking.linhas.find((l) => l.chave === "citroen/c3")!;
    expect(c3.pos).toBeGreaterThan(1);

    const filtradas = filtrarLinhasRankingMM(ranking.linhas, "citroen");
    expect(filtradas).toHaveLength(1);
    expect(filtradas[0]!.nome).toBe("Citroën C3");
    expect(filtradas[0]!.pos).toBe(c3.pos);

    const comAcento = filtrarLinhasRankingMM(ranking.linhas, "Citroën");
    const semAcento = filtrarLinhasRankingMM(ranking.linhas, "CITROEN");
    expect(comAcento.map((l) => l.chave)).toEqual(
      semAcento.map((l) => l.chave),
    );
    expect(semAcento).toHaveLength(1);
    expect(semAcento[0]!.pos).toBe(c3.pos);
  });

  it("aceita múltiplos termos (toyota corolla / honda cg / fiat)", () => {
    const mistos: ItemRankingMM[] = [
      { id: 0, nome: "Toyota Corolla", chave: "toyota/corolla", qtd: 5000 },
      { id: 1, nome: "Toyota Hilux", chave: "toyota/hilux", qtd: 4000 },
      { id: 2, nome: "Honda CG 160", chave: "honda/cg-160", qtd: 3000 },
      { id: 3, nome: "Honda Civic", chave: "honda/civic", qtd: 2000 },
      { id: 4, nome: "Fiat Uno", chave: "fiat/uno", qtd: 1000 },
      { id: 5, nome: "Fiat Argo", chave: "fiat/argo", qtd: 900 },
    ];
    const base = montarRankingMM(mistos, e({}), null, "modelos").linhas;

    expect(
      filtrarLinhasRankingMM(base, "toyota corolla").map((l) => l.chave),
    ).toEqual(["toyota/corolla"]);
    expect(
      filtrarLinhasRankingMM(base, "honda cg").map((l) => l.chave),
    ).toEqual(["honda/cg-160"]);
    expect(filtrarLinhasRankingMM(base, "fiat").map((l) => l.chave)).toEqual([
      "fiat/uno",
      "fiat/argo",
    ]);
    // Tokens não contíguos: "toyota hatch" não casa com Hilux/Corolla.
    expect(filtrarLinhasRankingMM(base, "toyota hatch")).toEqual([]);
  });

  it("consulta vazia / sem match devolve cópia ou lista vazia", () => {
    const todas = filtrarLinhasRankingMM(ranking.linhas, "  ");
    expect(todas).toEqual(ranking.linhas);
    expect(todas).not.toBe(ranking.linhas);

    expect(filtrarLinhasRankingMM(ranking.linhas, "xyzzy-modelo")).toEqual([]);
    expect(
      textoContagemRankingMM(0, ranking.linhas.length, true, "modelos"),
    ).toBe("Nenhum modelo corresponde a este filtro");
    expect(
      textoContagemRankingMM(0, rankingMarcas.linhas.length, true, "marcas"),
    ).toBe("Nenhuma marca corresponde a este filtro");
  });

  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemRankingMM(6, 6, false, "modelos")).toBe("6 modelos");
    expect(textoContagemRankingMM(1, 1, false, "marcas")).toBe("1 marca");
    expect(textoContagemRankingMM(2, 6, true, "modelos")).toBe(
      "Mostrando 2 de 6 modelos",
    );
    expect(textoContagemRankingMM(1, 1, true, "marcas")).toBe(
      "Mostrando 1 de 1 marca",
    );
  });

  it("sincroniza filtro + ordenação + CSV com posição real", () => {
    const filtradas = filtrarLinhasRankingMM(ranking.linhas, "volkswagen");
    expect(filtradas.map((l) => l.chave)).toEqual([
      "volkswagen/gol",
      "volkswagen/fusca",
    ]);
    expect(filtradas[0]!.pos).toBe(
      ranking.linhas.find((l) => l.chave === "volkswagen/gol")!.pos,
    );
    expect(filtradas[1]!.pos).toBe(
      ranking.linhas.find((l) => l.chave === "volkswagen/fusca")!.pos,
    );

    const csv = csvRankingMM(filtradas, "modelos", false);
    const linhasCsv = csv.slice(1).trimEnd().split("\r\n").slice(1);
    expect(linhasCsv[0]!.startsWith(String(filtradas[0]!.pos) + ";")).toBe(
      true,
    );
    expect(linhasCsv[1]!.startsWith(String(filtradas[1]!.pos) + ";")).toBe(
      true,
    );

    const porNome = montarRankingMM(
      itens,
      e({ ordenarPor: "nome", ordem: "asc" }),
      null,
      "modelos",
    );
    const filtradasNome = filtrarLinhasRankingMM(porNome.linhas, "volkswagen");
    expect(filtradasNome.map((l) => l.nome)).toEqual(
      [...filtradasNome.map((l) => l.nome)].sort((a, b) =>
        a.localeCompare(b, "pt-BR"),
      ),
    );
    for (const l of filtradasNome) {
      expect(l.pos).toBe(porNome.linhas.find((x) => x.chave === l.chave)!.pos);
    }
  });

  it("sincroniza com ?com_modelo=1 e exporta só as linhas filtradas", () => {
    const mistos: ItemRankingMM[] = [
      ...itensBugatti,
      { id: 2, nome: "Bugatti Veyron", chave: "bugatti/veyron", qtd: 3 },
      { id: 3, nome: "Fiat Uno", chave: "fiat/uno", qtd: 100 },
    ];
    const comModelo = montarRankingMM(
      mistos,
      e({ comModelo: true }),
      null,
      "modelos",
    );
    expect(comModelo.linhas.every((l) => !l.chave.includes("sem-modelo"))).toBe(
      true,
    );
    const filtradas = filtrarLinhasRankingMM(comModelo.linhas, "bugatti");
    expect(filtradas.map((l) => l.chave)).toEqual([
      "bugatti/veyron",
      "bugatti/chiron",
    ]);
    for (const l of filtradas) {
      expect(l.pos).toBe(
        comModelo.linhas.find((x) => x.chave === l.chave)!.pos,
      );
    }
    const csv = csvRankingMM(filtradas, "modelos", false);
    expect(csv).toContain("Veyron");
    expect(csv).toContain("Chiron");
    expect(csv).not.toContain("Sem modelo informado");
    expect(csv).not.toContain("Fiat Uno");
  });

  it("não muta a lista original", () => {
    const orig = ranking.linhas.map((l) => l.chave);
    filtrarLinhasRankingMM(ranking.linhas, "volkswagen");
    expect(ranking.linhas.map((l) => l.chave)).toEqual(orig);
  });

  it("montarRankingMM ignora e.q (filtro de texto é pós-ranking)", () => {
    const comQ = montarRankingMM(itens, e({ q: "citroen" }), null, "modelos");
    expect(comQ.linhas.length).toBe(ranking.linhas.length);
    expect(filtrarLinhasRankingMM(comQ.linhas, "citroen")).toHaveLength(1);
  });
});

describe("filtro com_modelo", () => {
  it("remove Sem modelo informado da lista, resumo, CSV e Comparar top 3", () => {
    const semFiltro = montarRankingMM(itensBugatti, e({}), null, "modelos");
    expect(semFiltro.linhas.map((l) => l.chave)).toEqual([
      "bugatti/sem-modelo-informado",
      "bugatti/chiron",
    ]);
    expect(resumirRankingMM(semFiltro.linhas, 100, false).veiculos).toBe(51);

    const { linhas } = montarRankingMM(
      itensBugatti,
      e({ comModelo: true }),
      null,
      "modelos",
    );
    expect(linhas.map((l) => l.chave)).toEqual(["bugatti/chiron"]);
    expect(resumirRankingMM(linhas, 100, false).veiculos).toBe(1);
    expect(csvRankingMM(linhas, "modelos", false)).toContain("Chiron");
    expect(csvRankingMM(linhas, "modelos", false)).not.toContain(
      "Sem modelo informado",
    );
    expect(nomeArquivoCsvMM(null, "modelos", e({ comModelo: true }))).toBe(
      "quantos-carros-ranking-modelos-mais-comuns-com-modelo.csv",
    );
  });
});

describe("ehColunaOrdemRankingMM / direcaoPadrao / proximaOrdem", () => {
  it("reconhece colunas válidas", () => {
    expect(ehColunaOrdemRankingMM("nome")).toBe(true);
    expect(ehColunaOrdemRankingMM("qtd")).toBe(true);
    expect(ehColunaOrdemRankingMM("idade")).toBe(true);
    expect(ehColunaOrdemRankingMM("importados")).toBe(true);
    expect(ehColunaOrdemRankingMM("municipios")).toBe(true);
    expect(ehColunaOrdemRankingMM("xyz")).toBe(false);
    expect(ORDENS_COLUNAS_MM.map((o) => o.valor)).toEqual([
      "qtd",
      "modelos",
      "idade",
      "importados",
      "municipios",
      "nome",
    ]);
  });

  it("direção inicial: numérico desc, Nome A–Z", () => {
    expect(direcaoPadraoColunaRankingMM("qtd")).toBe("desc");
    expect(direcaoPadraoColunaRankingMM("idade")).toBe("desc");
    expect(direcaoPadraoColunaRankingMM("importados")).toBe("desc");
    expect(direcaoPadraoColunaRankingMM("municipios")).toBe("desc");
    expect(direcaoPadraoColunaRankingMM("nome")).toBe("asc");
  });

  it("1º clique numérico: desc; novo clique inverte", () => {
    const a = proximaOrdemRankingMM(ESTADO_MM_PADRAO, "municipios");
    expect(a).toEqual({ ordenarPor: "municipios", ordem: "desc" });
    expect(proximaOrdemRankingMM(a, "municipios")).toEqual({
      ordenarPor: "municipios",
      ordem: "asc",
    });
  });

  it("1º clique em Nome: A–Z; novo clique inverte", () => {
    const a = proximaOrdemRankingMM(ESTADO_MM_PADRAO, "nome");
    expect(a).toEqual({ ordenarPor: "nome", ordem: "asc" });
    expect(proximaOrdemRankingMM(a, "nome")).toEqual({
      ordenarPor: "nome",
      ordem: "desc",
    });
  });

  it("trocar de coluna reinicia a direção padrão", () => {
    const nomeAsc = { ordenarPor: "nome" as const, ordem: "asc" as const };
    expect(proximaOrdemRankingMM(nomeAsc, "qtd")).toEqual({
      ordenarPor: "qtd",
      ordem: "desc",
    });
  });
});

describe("ordenar por coluna (todas as colunas, asc/desc, desempate, CSV, com_modelo)", () => {
  const chaves = (r: { linhas: { chave: string }[] }) =>
    r.linhas.map((l) => l.chave);

  it("Quantidade desc (padrão) e asc", () => {
    const desc = montarRankingMM(itens, e({}), detalhes, "modelos");
    const asc = montarRankingMM(
      itens,
      e({ ordenarPor: "qtd", ordem: "asc", min: 0 }),
      detalhes,
      "modelos",
    );
    expect(chaves(asc)).toEqual([...chaves(desc)].reverse());
    for (let i = 1; i < desc.linhas.length; i++) {
      expect(desc.linhas[i - 1]!.qtd).toBeGreaterThanOrEqual(
        desc.linhas[i]!.qtd,
      );
    }
  });

  it("Nome A–Z e Z–A", () => {
    const az = montarRankingMM(
      itens,
      e({ ordenarPor: "nome", ordem: "asc", min: 0 }),
      detalhes,
      "modelos",
    );
    const za = montarRankingMM(
      itens,
      e({ ordenarPor: "nome", ordem: "desc", min: 0 }),
      detalhes,
      "modelos",
    );
    const ordenados = [...nomes(az)].sort((a, b) =>
      a.localeCompare(b, "pt-BR"),
    );
    expect(nomes(az)).toEqual(ordenados);
    expect(nomes(za)).toEqual([...ordenados].reverse());
  });

  it("Idade média desc e asc (legado mais-antigos / mais-novos)", () => {
    const desc = montarRankingMM(
      itens,
      e({ ordem: "mais-antigos", min: 0 }),
      detalhes,
      "modelos",
    );
    const asc = montarRankingMM(
      itens,
      e({ ordem: "mais-novos", min: 0 }),
      detalhes,
      "modelos",
    );
    expect(nomes(asc)[0]).toBe("BYD Dolphin");
    expect(nomes(desc)[0]).toBe("Volkswagen Fusca");
    expect(asc.semValor).toBe(1);
  });

  it("% importados e Municípios desc/asc", () => {
    const impDesc = montarRankingMM(
      itens,
      e({ ordenarPor: "importados", ordem: "desc", min: 0 }),
      detalhes,
      "modelos",
    );
    const impAsc = montarRankingMM(
      itens,
      e({ ordenarPor: "importados", ordem: "asc", min: 0 }),
      detalhes,
      "modelos",
    );
    for (let i = 1; i < impDesc.linhas.length; i++) {
      expect(impDesc.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        impDesc.linhas[i]!.valor!,
      );
      expect(impAsc.linhas[i - 1]!.valor!).toBeLessThanOrEqual(
        impAsc.linhas[i]!.valor!,
      );
    }
    expect(nomes(impDesc).slice(0, 2)).toEqual(["Toyota Hilux", "BYD Dolphin"]);
    const munDesc = montarRankingMM(
      itens,
      e({ ordenarPor: "municipios", ordem: "desc", min: 0 }),
      detalhes,
      "modelos",
    );
    const munAsc = montarRankingMM(
      itens,
      e({ ordenarPor: "municipios", ordem: "asc", min: 0 }),
      detalhes,
      "modelos",
    );
    for (let i = 1; i < munDesc.linhas.length; i++) {
      expect(munDesc.linhas[i - 1]!.valor!).toBeGreaterThanOrEqual(
        munDesc.linhas[i]!.valor!,
      );
      expect(munAsc.linhas[i - 1]!.valor!).toBeLessThanOrEqual(
        munAsc.linhas[i]!.valor!,
      );
    }
    expect(nomes(munDesc).slice(0, 2)).toEqual([
      "Volkswagen Gol",
      "Toyota Hilux",
    ]);
  });

  it("desempate determinístico por quantidade e nome", () => {
    const empate: ItemRankingMM[] = [
      { id: 0, nome: "Beta", chave: "b/x", qtd: 100 },
      { id: 1, nome: "Alpha", chave: "a/x", qtd: 100 },
      { id: 2, nome: "Gamma", chave: "g/x", qtd: 200 },
    ];
    const r = montarRankingMM(
      empate,
      e({ ordenarPor: "qtd", ordem: "desc" }),
      null,
      "modelos",
    );
    expect(nomes(r)).toEqual(["Gamma", "Alpha", "Beta"]);
  });

  it("cobre todas as colunas em ambas as direções", () => {
    const cols: ColunaOrdemRankingMM[] = [
      "nome",
      "qtd",
      "idade",
      "importados",
      "municipios",
    ];
    for (const ordenarPor of cols) {
      for (const ordem of ["desc", "asc"] as const) {
        const r = montarRankingMM(
          itens,
          e({ ordenarPor, ordem, min: 0 }),
          detalhes,
          "modelos",
        );
        expect(r.linhas.length).toBeGreaterThan(0);
        expect(new Set(chaves(r)).size).toBe(r.linhas.length);
      }
    }
  });

  it("CSV acompanha a ordem ativa (Nome A–Z) e ?com_modelo=1", () => {
    const estado = e({
      ordenarPor: "nome",
      ordem: "asc",
      min: 0,
      comModelo: true,
    });
    const mistos: ItemRankingMM[] = [
      ...itensBugatti,
      { id: 2, nome: "Alpha One", chave: "alpha/one", qtd: 10 },
    ];
    const { linhas } = montarRankingMM(mistos, estado, null, "modelos");
    expect(linhas.every((l) => !l.chave.includes("sem-modelo"))).toBe(true);
    const csv = csvRankingMM(linhas, "modelos", false);
    const nomesCsv = csv
      .slice(1)
      .trimEnd()
      .split("\r\n")
      .slice(1)
      .map((l) => l.split(";")[1]!);
    expect(nomesCsv).toEqual(
      [...nomesCsv].sort((a, b) => a.localeCompare(b, "pt-BR")),
    );
    expect(nomesCsv).toEqual(linhas.map((l) => l.nome));
    expect(nomeArquivoCsvMM(null, "modelos", estado)).toBe(
      "quantos-carros-ranking-modelos-nome-com-modelo.csv",
    );
    expect(slugOrdemArquivoMM(estado)).toBe("nome");
  });

  it("URL: ?ord= canônico; legado ordenar=/ordem=mais-novos ainda é lido", () => {
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ordem=mais-novos"),
    ).toEqual(
      esperadoMM({
        tipo: "modelos",
        ordem: "mais-novos",
        min: null,
        q: "",
        exclusivas: false,
        comModelo: false,
      }),
    );
    expect(lerEstadoRankingMM("#/ranking?tipo=modelos&ordenar=nome")).toEqual(
      e({
        tipo: "modelos",
        ordenarPor: "nome",
        ordem: "asc",
      }),
    );
    expect(
      hashRankingMM(
        null,
        e({ tipo: "modelos", ordenarPor: "qtd", ordem: "asc" }),
      ),
    ).toBe("#/ranking?tipo=modelos&ord=qtd-asc");
    expect(
      hashRankingMM(
        null,
        e({ tipo: "modelos", ordenarPor: "nome", ordem: "desc" }),
      ),
    ).toBe("#/ranking?tipo=modelos&ord=nome-desc");
    expect(
      hashRankingMM(null, e({ tipo: "modelos", ordem: "mais-novos" })),
    ).toBe("#/ranking?tipo=modelos&ord=idade-asc");
  });

  it("aba Marcas: ordena por nome e quantidade", () => {
    const marcas: ItemRankingMM[] = [
      { id: 0, nome: "Volkswagen", chave: "volkswagen", qtd: 9000 },
      { id: 1, nome: "Fiat", chave: "fiat", qtd: 5000 },
      { id: 2, nome: "BYD", chave: "byd", qtd: 1500 },
    ];
    const az = montarRankingMM(
      marcas,
      e({ tipo: "marcas", ordenarPor: "nome", ordem: "asc" }),
      null,
      "marcas",
    );
    expect(nomes(az)).toEqual(["BYD", "Fiat", "Volkswagen"]);
    const qtd = montarRankingMM(
      marcas,
      e({ tipo: "marcas", ordenarPor: "qtd", ordem: "desc" }),
      null,
      "marcas",
    );
    expect(nomes(qtd)).toEqual(["Volkswagen", "Fiat", "BYD"]);
  });
});

describe("busca textual na URL (#/ranking ?q=) — sincronizarUrl", () => {
  it("sincronizarUrlRankingMM usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const estado = e({ tipo: "modelos", q: "porsche", comModelo: true });
    const hash = sincronizarUrlRankingMM(null, estado, {
      hashAtual: "#/ranking",
      replaceState,
    });
    expect(hash).toBe("#/ranking?tipo=modelos&com_modelo=1&q=porsche");
    expect(calls).toEqual(["#/ranking?tipo=modelos&com_modelo=1&q=porsche"]);

    calls.length = 0;
    sincronizarUrlRankingMM(null, estado, {
      hashAtual: "#/ranking?tipo=modelos&com_modelo=1&q=porsche",
      replaceState,
    });
    expect(calls).toEqual([]);

    sincronizarUrlRankingMM(
      null,
      e({ tipo: "modelos", q: "", comModelo: true }),
      {
        hashAtual: "#/ranking?tipo=modelos&com_modelo=1&q=porsche",
        replaceState,
      },
    );
    expect(calls).toEqual(["#/ranking?tipo=modelos&com_modelo=1"]);
  });

  it("preserva ?com_modelo=1 e demais params ao combinar com ?q=", () => {
    const comQ = e({
      tipo: "modelos",
      q: "porsche",
      comModelo: true,
      exclusivas: "carros",
    });
    expect(hashRankingMM(null, comQ)).toBe(
      "#/ranking?tipo=modelos&exclusivas=1&com_modelo=1&q=porsche",
    );
    expect(lerEstadoRankingMM(hashRankingMM(null, comQ))).toEqual(comQ);
    expect(hashRankingMM("SP", e({ tipo: "marcas", q: "vw" }))).toBe(
      "#/ranking/sp?tipo=marcas&q=vw",
    );
  });
});

describe("atalhoCompararTopRankingMM", () => {
  const linha = (
    parcial: Partial<LinhaRankingMM> & { chave: string; nome: string },
  ): LinhaRankingMM => ({
    id: parcial.id ?? 0,
    qtd: parcial.qtd ?? 100,
    pos: parcial.pos ?? 1,
    detalhe: parcial.detalhe ?? null,
    valor: parcial.valor ?? parcial.qtd ?? 100,
    ...parcial,
  });

  it("null / oculto com menos de 2 elegíveis", () => {
    expect(atalhoCompararTopRankingMM("marcas", [])).toBeNull();
    expect(
      atalhoCompararTopRankingMM("marcas", [
        linha({ chave: "fiat", nome: "Fiat" }),
      ]),
    ).toBeNull();
    expect(rotuloCompararTopRankingMM("marcas", 2)).toBe(
      "Comparar top 2 marcas",
    );
    expect(rotuloCompararTopRankingMM("modelos", 3)).toBe(
      "Comparar top 3 modelos",
    );
  });

  it("3+ marcas / 2 marcas com rótulos corretos", () => {
    expect(
      atalhoCompararTopRankingMM("marcas", [
        linha({ chave: "honda", nome: "Honda" }),
        linha({ chave: "fiat", nome: "Fiat" }),
        linha({ chave: "ford", nome: "Ford" }),
        linha({ chave: "vw", nome: "VW" }),
      ]),
    ).toEqual({
      href: "#/comparar/marcas?itens=honda,fiat,ford",
      rotulo: "Comparar top 3 marcas",
    });
    expect(
      atalhoCompararTopRankingMM("marcas", [
        linha({ chave: "honda", nome: "Honda" }),
        linha({ chave: "fiat", nome: "Fiat" }),
      ]),
    ).toEqual({
      href: "#/comparar/marcas?itens=honda,fiat",
      rotulo: "Comparar top 2 marcas",
    });
  });

  it("acompanha filtro ?q= e ordenação", () => {
    const top = montarRankingMM(itens, e({}), null, "modelos").linhas;
    const vw = filtrarLinhasRankingMM(top, "volkswagen");
    expect(atalhoCompararTopRankingMM("modelos", vw)).toEqual({
      href: "#/comparar/modelos?itens=volkswagen/gol,volkswagen/fusca",
      rotulo: "Comparar top 2 modelos",
    });
    expect(atalhoCompararTopRankingMM("modelos", top)).toEqual({
      href: "#/comparar/modelos?itens=raro/x,volkswagen/gol,toyota/hilux",
      rotulo: "Comparar top 3 modelos",
    });
    const uma = filtrarLinhasRankingMM(top, "citroen");
    expect(uma).toHaveLength(1);
    expect(atalhoCompararTopRankingMM("modelos", uma)).toBeNull();
  });

  it("nunca inclui Sem modelo informado no comparar/modelos", () => {
    const mistos = montarRankingMM(
      [
        ...itensBugatti,
        { id: 2, nome: "Bugatti Veyron", chave: "bugatti/veyron", qtd: 3 },
        { id: 3, nome: "Fiat Uno", chave: "fiat/uno", qtd: 100 },
      ],
      e({}),
      null,
      "modelos",
    ).linhas;
    // Ordem por qtd: fiat/uno (100), sem-modelo (50), veyron (3), chiron (1).
    expect(mistos.map((l) => l.chave)).toEqual([
      "fiat/uno",
      "bugatti/sem-modelo-informado",
      "bugatti/veyron",
      "bugatti/chiron",
    ]);
    expect(atalhoCompararTopRankingMM("modelos", mistos)).toEqual({
      href: "#/comparar/modelos?itens=fiat/uno,bugatti/veyron,bugatti/chiron",
      rotulo: "Comparar top 3 modelos",
    });
    expect(linkCompararTop3("modelos", mistos)).toBe(
      "#/comparar/modelos?itens=fiat/uno,bugatti/veyron,bugatti/chiron",
    );
    // Só Sem modelo + 1 modelo → oculto (1 elegível).
    expect(
      atalhoCompararTopRankingMM(
        "modelos",
        montarRankingMM(itensBugatti, e({}), null, "modelos").linhas,
      ),
    ).toBeNull();
  });

  it("preserva ?com_modelo=1 no comparar/marcas quando ativo", () => {
    expect(
      atalhoCompararTopRankingMM(
        "marcas",
        [
          linha({ chave: "bugatti", nome: "Bugatti" }),
          linha({ chave: "ferrari", nome: "Ferrari" }),
        ],
        { comModelo: true },
      ),
    ).toEqual({
      href: "#/comparar/marcas?itens=bugatti,ferrari&com_modelo=1",
      rotulo: "Comparar top 2 marcas",
    });
    expect(
      atalhoCompararTopRankingMM(
        "modelos",
        [
          linha({ chave: "bugatti/chiron", nome: "Bugatti Chiron" }),
          linha({ chave: "ferrari/458", nome: "Ferrari 458" }),
        ],
        { comModelo: true },
      ),
    ).toEqual({
      href: "#/comparar/modelos?itens=bugatti/chiron,ferrari/458",
      rotulo: "Comparar top 2 modelos",
    });
  });
});

describe("sortearDueloRankingMm / botaoSortearDueloRankingMm", () => {
  const item = (
    chave: string,
    nome = chave,
  ): Pick<ItemRankingMM, "chave" | "nome"> => ({ chave, nome });

  it("null / botão oculto com 0 ou 1 elegível", () => {
    expect(sortearDueloRankingMm([], "marcas")).toBeNull();
    expect(botaoSortearDueloRankingMm([], "marcas")).toBe("");
    expect(sortearDueloRankingMm([item("fiat")], "marcas")).toBeNull();
    expect(botaoSortearDueloRankingMm([item("fiat")], "marcas")).toBe("");
    expect(sortearDueloRankingMm([], "modelos")).toBeNull();
    expect(botaoSortearDueloRankingMm([], "modelos")).toBe("");
    expect(
      sortearDueloRankingMm(
        [item("volkswagen/gol", "Volkswagen Gol")],
        "modelos",
      ),
    ).toBeNull();
    expect(
      botaoSortearDueloRankingMm(
        [item("volkswagen/gol", "Volkswagen Gol")],
        "modelos",
      ),
    ).toBe("");
    // Duplicatas não contam como 2 elegíveis.
    expect(
      sortearDueloRankingMm(
        [item("fiat", "Fiat"), item("fiat", "Fiat")],
        "marcas",
      ),
    ).toBeNull();
  });

  it("sempre exclui Sem modelo informado em modelos (mesmo com_modelo=0)", () => {
    const mistos = [
      item("bugatti/sem-modelo-informado", "Bugatti Sem modelo informado"),
      item("bugatti/chiron", "Bugatti Chiron"),
      item("ferrari/458", "Ferrari 458"),
    ];
    expect(itensElegiveisDueloRankingMm(mistos, "modelos")).toEqual([
      { chave: "bugatti/chiron", nome: "Bugatti Chiron" },
      { chave: "ferrari/458", nome: "Ferrari 458" },
    ]);
    // Só Sem modelo + 1 modelo → 1 elegível → null / oculto.
    expect(
      sortearDueloRankingMm(
        [
          item("bugatti/sem-modelo-informado", "Bugatti Sem modelo informado"),
          item("bugatti/chiron", "Bugatti Chiron"),
        ],
        "modelos",
      ),
    ).toBeNull();
    expect(
      botaoSortearDueloRankingMm(
        [
          item("bugatti/sem-modelo-informado", "Bugatti Sem modelo informado"),
          item("bugatti/chiron", "Bugatti Chiron"),
        ],
        "modelos",
      ),
    ).toBe("");
    // Só genéricos → null.
    expect(
      sortearDueloRankingMm(
        [
          item("bugatti/sem-modelo-informado", "Bugatti Sem modelo informado"),
          item("fiat/sem-modelo-informado", "Fiat Sem modelo informado"),
        ],
        "modelos",
      ),
    ).toBeNull();
  });

  it("2 slugs sempre distintos para marcas e para modelos", () => {
    const marcas = [item("honda"), item("fiat"), item("ford")];
    const hashMarcas = sortearDueloRankingMm(marcas, "marcas", () => 0);
    expect(hashMarcas).toBe("#/comparar/marcas?itens=honda,fiat");
    const [a, b] = (hashMarcas!.split("itens=")[1] ?? "").split(",");
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(a).not.toBe(b);

    for (let n = 0; n < 20; n++) {
      const h = sortearDueloRankingMm(marcas, "marcas");
      expect(h).toMatch(/^#\/comparar\/marcas\?itens=[a-z]+,[a-z]+$/);
      const partes = (h!.split("itens=")[1] ?? "").split(",");
      expect(partes[0]).not.toBe(partes[1]);
      expect(marcas.map((m) => m.chave)).toContain(partes[0]);
      expect(marcas.map((m) => m.chave)).toContain(partes[1]);
    }

    const modelos = [
      item("volkswagen/gol", "Volkswagen Gol"),
      item("fiat/uno", "Fiat Uno"),
      item("toyota/hilux", "Toyota Hilux"),
    ];
    const hashModelos = sortearDueloRankingMm(modelos, "modelos", () => 0);
    expect(hashModelos).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,fiat/uno",
    );
    for (let n = 0; n < 20; n++) {
      const h = sortearDueloRankingMm(modelos, "modelos");
      expect(h).toMatch(
        /^#\/comparar\/modelos\?itens=[a-z0-9/-]+,[a-z0-9/-]+$/,
      );
      const partes = (h!.split("itens=")[1] ?? "").split(",");
      expect(partes[0]).not.toBe(partes[1]);
    }
  });

  it("preserva ?com_modelo=1 no comparar/marcas quando aplicável", () => {
    const marcas = [item("bugatti"), item("ferrari")];
    expect(sortearDueloRankingMm(marcas, "marcas", () => 0)).toBe(
      "#/comparar/marcas?itens=bugatti,ferrari",
    );
    expect(sortearDueloRankingMm(marcas, "marcas", () => 0, true)).toBe(
      "#/comparar/marcas?itens=bugatti,ferrari&com_modelo=1",
    );
    expect(sortearDueloRankingMm(marcas, "marcas", () => 0, false)).toBe(
      "#/comparar/marcas?itens=bugatti,ferrari",
    );
    // Em modelos, comModelo não altera o hash.
    const modelos = [
      item("bugatti/chiron", "Bugatti Chiron"),
      item("ferrari/458", "Ferrari 458"),
    ];
    expect(sortearDueloRankingMm(modelos, "modelos", () => 0, true)).toBe(
      "#/comparar/modelos?itens=bugatti/chiron,ferrari/458",
    );
  });

  it("botão Sortear duelo com data-rmm-sortear-duelo e classe discreta", () => {
    expect(botaoSortearDueloRankingMm([item("a"), item("b")], "marcas")).toBe(
      `<button type="button" class="copiar-link rmm-acao-sec" data-rmm-sortear-duelo ` +
        `data-sortear-duelo title="Sortear duas marcas distintas deste recorte para comparar" ` +
        `aria-label="Sortear duelo entre duas marcas">Sortear duelo</button>`,
    );
    const modelos = botaoSortearDueloRankingMm(
      [item("volkswagen/gol", "Volkswagen Gol"), item("fiat/uno", "Fiat Uno")],
      "modelos",
    );
    expect(modelos).toContain("Sortear duelo");
    expect(modelos).toContain("data-rmm-sortear-duelo");
    expect(modelos).toContain("data-sortear-duelo");
    expect(modelos).toContain('class="copiar-link rmm-acao-sec"');
    expect(modelos).toContain("dois modelos");
    expect(modelos).not.toContain("duas marcas");
  });

  it("vista liga Sortear duelo ao lado de Marca/Modelo aleatório", () => {
    const vista = readFileSync(
      new URL("./ranking-mm-vista.ts", import.meta.url),
      "utf8",
    );
    expect(vista).toContain("botaoSortearDueloRankingMm");
    expect(vista).toContain("sortearDueloRankingMm");
    expect(vista).toContain("data-rmm-sortear-duelo");
    expect(vista).toContain("botaoAleatorio");
    expect(vista).toContain("botaoDuelo");
  });
});

describe("slugBuscaRankingMM", () => {
  it("slug seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaRankingMM("")).toBe("");
    expect(slugBuscaRankingMM("   ")).toBe("");
    expect(slugBuscaRankingMM("toyota")).toBe("toyota");
    expect(slugBuscaRankingMM("Citroën!")).toBe("citroen");
    expect(slugBuscaRankingMM("  Toyota Hilux  ")).toBe("toyota-hilux");
    const longo = "a".repeat(80);
    expect(slugBuscaRankingMM(longo).length).toBeLessThanOrEqual(40);
  });
});

describe("nomeArquivoCsvMM com busca ?q=", () => {
  it("inclui slug da busca em marcas e modelos; combina com outros filtros", () => {
    expect(nomeArquivoCsvMM(null, "marcas", e({ tipo: "marcas" }))).toBe(
      "quantos-carros-ranking-marcas-mais-comuns.csv",
    );
    expect(nomeArquivoCsvMM(null, "marcas", e({ tipo: "marcas", q: "" }))).toBe(
      "quantos-carros-ranking-marcas-mais-comuns.csv",
    );
    expect(
      nomeArquivoCsvMM(null, "marcas", e({ tipo: "marcas", q: "   " })),
    ).toBe("quantos-carros-ranking-marcas-mais-comuns.csv");
    expect(
      nomeArquivoCsvMM(null, "marcas", e({ tipo: "marcas", q: "toyota" })),
    ).toBe("quantos-carros-ranking-marcas-mais-comuns-toyota.csv");
    expect(
      nomeArquivoCsvMM(
        null,
        "modelos",
        e({ q: "  Citroën C3  ", comModelo: true }),
      ),
    ).toBe(
      "quantos-carros-ranking-modelos-mais-comuns-com-modelo-citroen-c3.csv",
    );
    expect(
      nomeArquivoCsvMM(
        "SP",
        "marcas",
        e({ tipo: "marcas", exclusivas: "carros", q: "Ferrari!" }),
      ),
    ).toBe(
      "quantos-carros-ranking-marcas-sp-mais-comuns-exclusivas-ferrari.csv",
    );
    expect(
      nomeArquivoCsvMM(
        null,
        "modelos",
        e({ exclusivas: "motos", comModelo: true, q: "Honda CG" }),
      ),
    ).toBe(
      "quantos-carros-ranking-modelos-mais-comuns-exclusivas-motos-com-modelo-honda-cg.csv",
    );
  });
});

describe("Baixar CSV com filtro zerado (#/ranking)", () => {
  it("0 linhas: desabilita [data-rmm-csv] em marcas e modelos", () => {
    const ranking = montarRankingMM(itens, e({}), null, "modelos");
    expect(filtrarLinhasRankingMM(ranking.linhas, "xyzzy-modelo")).toEqual([]);
    const vista = readFileSync(
      new URL("./ranking-mm-vista.ts", import.meta.url),
      "utf8",
    );
    const pagina = readFileSync(
      new URL("./pagina-ranking.ts", import.meta.url),
      "utf8",
    );
    expect(vista).toContain('"[data-rmm-csv]"');
    expect(vista).toContain("csvBtn.disabled = linhas.length === 0");
    expect(vista).toContain("botaoExportarCsvRanking");
    expect(vista).toContain("desabilitado: linhas.length === 0");
    expect(vista).toContain("nomeArquivoCsvMM(o.uf, tipo, e, mes)");
    expect(pagina).toContain('import("./ranking-mm-vista")');
  });
});

describe("ordenação na URL (#/ranking ?ord=)", () => {
  it("lê ?ord= válido, inválido e combinado com ?q= / ?com_modelo=1", () => {
    expect(lerEstadoRankingMM("#/ranking?tipo=modelos")).toMatchObject({
      ordenarPor: "qtd",
      ordem: "desc",
    });
    expect(lerEstadoRankingMM("#/ranking?tipo=modelos&ord=nome")).toMatchObject(
      { ordenarPor: "nome", ordem: "asc" },
    );
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ord=nome-desc"),
    ).toMatchObject({ ordenarPor: "nome", ordem: "desc" });
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ord=idade"),
    ).toMatchObject({ ordenarPor: "idade", ordem: "desc" });
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ord=idade-asc"),
    ).toMatchObject({ ordenarPor: "idade", ordem: "asc" });
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ord=importados"),
    ).toMatchObject({ ordenarPor: "importados", ordem: "desc" });
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ord=municipios"),
    ).toMatchObject({ ordenarPor: "municipios", ordem: "desc" });
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ord=qtd-asc"),
    ).toMatchObject({ ordenarPor: "qtd", ordem: "asc" });
    expect(lerEstadoRankingMM("#/ranking?tipo=modelos&ord=xyz")).toMatchObject({
      ordenarPor: "qtd",
      ordem: "desc",
    });
    expect(
      lerEstadoRankingMM(
        "#/ranking?tipo=modelos&ord=nome&q=porsche&com_modelo=1",
      ),
    ).toMatchObject({
      ordenarPor: "nome",
      ordem: "asc",
      q: "porsche",
      comModelo: true,
    });
    // ?ord= tem prioridade sobre legado.
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ord=nome&ordem=mais-novos"),
    ).toMatchObject({ ordenarPor: "nome", ordem: "asc" });
    // Legado sem ?ord= ainda funciona.
    expect(
      lerEstadoRankingMM("#/ranking?tipo=modelos&ordem=mais-novos"),
    ).toMatchObject({ ordenarPor: "idade", ordem: "asc" });
  });

  it("hash omite ?ord= no padrão e preserva ?q= / ?com_modelo=1", () => {
    expect(hashRankingMM(null, e({ tipo: "modelos" }))).toBe(
      "#/ranking?tipo=modelos",
    );
    expect(
      hashRankingMM(
        null,
        e({ tipo: "modelos", ordenarPor: "nome", ordem: "asc" }),
      ),
    ).toBe("#/ranking?tipo=modelos&ord=nome");
    expect(
      hashRankingMM(
        null,
        e({
          tipo: "modelos",
          ordenarPor: "nome",
          ordem: "asc",
          q: "porsche",
          comModelo: true,
        }),
      ),
    ).toBe("#/ranking?tipo=modelos&ord=nome&com_modelo=1&q=porsche");
    expect(
      hashRankingMM(
        null,
        e({ tipo: "modelos", ordenarPor: "qtd", ordem: "asc", q: "vw" }),
      ),
    ).toBe("#/ranking?tipo=modelos&ord=qtd-asc&q=vw");
    expect(
      hashRankingMM(
        null,
        e({ tipo: "modelos", ordem: "mais-novos", comModelo: true }),
      ),
    ).toBe("#/ranking?tipo=modelos&ord=idade-asc&com_modelo=1");
  });

  it("ida e volta: lerEstado + hash com ?ord=, ?q= e ?com_modelo=1", () => {
    for (const c of [
      e({ tipo: "modelos" }),
      e({ tipo: "modelos", ordenarPor: "qtd", ordem: "asc" }),
      e({ tipo: "modelos", ordenarPor: "nome", ordem: "asc" }),
      e({ tipo: "modelos", ordenarPor: "nome", ordem: "desc", q: "a" }),
      e({
        tipo: "modelos",
        ordenarPor: "idade",
        ordem: "asc",
        comModelo: true,
      }),
      e({
        tipo: "marcas",
        ordenarPor: "municipios",
        ordem: "desc",
        q: "fiat",
      }),
    ]) {
      const hash = hashRankingMM(null, c);
      expect(lerEstadoRankingMM(hash)).toEqual(c);
      expect(hash).not.toContain("ordenar=");
      if (c.ordenarPor === "qtd" && c.ordem === "desc") {
        expect(hash).not.toMatch(/[?&]ord=/);
      } else {
        expect(hash).toMatch(/[?&]ord=/);
      }
    }
  });

  it("sincronizarUrlRankingMM atualiza ?ord= e preserva ?q= / ?com_modelo=1", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlRankingMM(
      null,
      e({
        tipo: "modelos",
        q: "porsche",
        comModelo: true,
        ordenarPor: "nome",
        ordem: "asc",
      }),
      {
        hashAtual: "#/ranking?tipo=modelos&com_modelo=1&q=porsche",
        replaceState,
      },
    );
    expect(hash).toBe("#/ranking?tipo=modelos&ord=nome&com_modelo=1&q=porsche");
    expect(calls).toEqual([
      "#/ranking?tipo=modelos&ord=nome&com_modelo=1&q=porsche",
    ]);

    calls.length = 0;
    sincronizarUrlRankingMM(
      null,
      e({
        tipo: "modelos",
        q: "porsche",
        comModelo: true,
        ordenarPor: "nome",
        ordem: "asc",
      }),
      {
        hashAtual: "#/ranking?tipo=modelos&ord=nome&com_modelo=1&q=porsche",
        replaceState,
      },
    );
    expect(calls).toEqual([]);

    sincronizarUrlRankingMM(
      null,
      e({ tipo: "modelos", q: "porsche", comModelo: true }),
      {
        hashAtual: "#/ranking?tipo=modelos&ord=nome&com_modelo=1&q=porsche",
        replaceState,
      },
    );
    expect(calls).toEqual(["#/ranking?tipo=modelos&com_modelo=1&q=porsche"]);
  });

  it("vista sincroniza ordenação via replaceState (aria-sort)", () => {
    const vista = readFileSync(
      new URL("./ranking-mm-vista.ts", import.meta.url),
      "utf8",
    );
    expect(vista).toContain("sincronizarUrlRankingMM");
    expect(vista).toContain("proximaOrdemRankingMM");
    expect(vista).toContain("data-rmm-ordem");
    expect(vista).toContain("replaceState + redesenho");
  });
});
