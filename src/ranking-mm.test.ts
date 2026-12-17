import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import {
  aplicarPresetRankingMM,
  csvRankingMM,
  ESTADO_MM_PADRAO,
  hashRankingMM,
  lerEstadoRankingMM,
  linkCompararTop3,
  linkCompararTopMM,
  MINIMO_AUTOMATICO,
  MINIMOS_MM,
  minimoAutomaticoAplicado,
  minimoEfetivo,
  montarRankingMM,
  nomeArquivoCsvMM,
  ordensDisponiveis,
  PRESETS_RANKING_MM,
  presetRankingMMAtivo,
  presetsRankingMMDisponiveis,
  proximoLimite,
  resumirRankingMM,
  slugMarcaDoItem,
} from "./ranking-mm";
import type {
  DetalhesMM,
  EstadoRankingMM,
  ItemRankingMM,
  LinhaRankingMM,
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

const e = (p: Partial<EstadoRankingMM>): EstadoRankingMM => ({
  ...ESTADO_MM_PADRAO,
  tipo: "modelos",
  ...p,
});

const nomes = (r: { linhas: { nome: string }[] }) =>
  r.linhas.map((l) => l.nome);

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
  it("busca sem acentos e sem diferenciar maiúsculas", () => {
    expect(
      nomes(montarRankingMM(itens, e({ q: "CITROEN" }), null, "modelos")),
    ).toEqual(["Citroën C3"]);
    expect(
      nomes(montarRankingMM(itens, e({ q: "volkswagen" }), null, "modelos")),
    ).toEqual(["Volkswagen Gol", "Volkswagen Fusca"]);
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
    const vw = montarRankingMM(
      itens,
      e({ q: "volkswagen" }),
      null,
      "modelos",
    ).linhas;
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
    const csv = csvRankingMM(linhas, "modelos", true);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    const linhasCsv = csv.slice(1).trim().split("\r\n");
    expect(linhasCsv[0]).toBe(
      "Posição;Modelo;Quantidade;Idade média (anos);Importados;% importados;Municípios",
    );
    expect(linhasCsv[1]).toBe("1;Volkswagen Fusca;2000;50,0;100;5,0;3000");
    const simples = csvRankingMM(linhas, "marcas", false)
      .slice(1)
      .split("\r\n");
    expect(simples[0]).toBe("Posição;Marca;Quantidade");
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
    expect(aplicado).toEqual({
      tipo: "modelos",
      ordem: "mais-novos",
      min: MINIMO_AUTOMATICO,
      q: "toyota",
      exclusivas: false,
      comModelo: false,
    });
    expect(lerEstadoRankingMM(hashRankingMM(null, aplicado))).toEqual(aplicado);

    const marcas = PRESETS_RANKING_MM.find((p) => p.id === "marcas-comuns")!;
    const deModelos = aplicarPresetRankingMM(
      e({ tipo: "modelos", q: "gol", min: 50000, exclusivas: "carros" }),
      marcas,
    );
    expect(deModelos).toEqual({
      tipo: "marcas",
      ordem: "mais-comuns",
      min: 0,
      q: "gol",
      exclusivas: "carros",
      comModelo: false,
    });
  });

  it("hash de cada preset é válido e ida-e-volta (Brasil e UF)", () => {
    for (const p of PRESETS_RANKING_MM) {
      const est = aplicarPresetRankingMM(e({ q: "a" }), p);
      const h = hashRankingMM(null, est);
      expect(h.startsWith("#/ranking?")).toBe(true);
      expect(lerEstadoRankingMM(h)).toEqual(est);
      expect(presetRankingMMAtivo(est, null)).toBe(p.id);
    }
    for (const p of presetsRankingMMDisponiveis("SP")) {
      const est = aplicarPresetRankingMM(e({ q: "b" }), p);
      const h = hashRankingMM("SP", est);
      expect(h.startsWith("#/ranking/sp?")).toBe(true);
      expect(lerEstadoRankingMM(h)).toEqual(est);
      expect(presetRankingMMAtivo(est, "SP")).toBe(p.id);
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
    const h =
      "#/ranking?tipo=modelos&ordem=mais-antigos&min=10000&q=volkswagen";
    const est = lerEstadoRankingMM(h);
    expect(est).toEqual({
      tipo: "modelos",
      ordem: "mais-antigos",
      min: 10000,
      q: "volkswagen",
      exclusivas: false,
      comModelo: false,
    });
    expect(hashRankingMM(null, est)).toBe(h);
    const sp = lerEstadoRankingMM("#/ranking/sp?tipo=marcas&q=a%20b");
    expect(sp).toEqual({
      tipo: "marcas",
      ordem: "mais-comuns",
      min: null,
      q: "a b",
      exclusivas: false,
      comModelo: false,
    });
    expect(hashRankingMM("SP", sp)).toBe("#/ranking/sp?tipo=marcas&q=a%20b");
    expect(lerRota(h)).toEqual({ pagina: "ranking", uf: null });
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
    const est = lerEstadoRankingMM(h);
    expect(est).toEqual({
      tipo: "modelos",
      ordem: "mais-comuns",
      min: null,
      q: "",
      exclusivas: false,
      comModelo: true,
    });
    expect(hashRankingMM(null, est)).toBe(h);
    // Sem tipo, com_modelo implica visão de modelos
    expect(lerEstadoRankingMM("#/ranking?com_modelo=1").tipo).toBe("modelos");
    // Em marcas, comModelo no estado não vai para a URL
    expect(hashRankingMM(null, e({ tipo: "marcas", comModelo: true }))).toBe(
      "#/ranking?tipo=marcas",
    );
  });

  it("lê e escreve ?exclusivas=1 (carros) e ?exclusivas=motos", () => {
    const h = "#/ranking?tipo=marcas&exclusivas=1";
    const est = lerEstadoRankingMM(h);
    expect(est).toEqual({
      tipo: "marcas",
      ordem: "mais-comuns",
      min: null,
      q: "",
      exclusivas: "carros",
      comModelo: false,
    });
    expect(hashRankingMM(null, est)).toBe(h);
    expect(hashRankingMM(null, e({ tipo: "modelos" }))).toBe(
      "#/ranking?tipo=modelos",
    );
    // Sem tipo explícito, exclusivas=1 implica visão de modelos
    expect(lerEstadoRankingMM("#/ranking?exclusivas=1")).toEqual({
      tipo: "modelos",
      ordem: "mais-comuns",
      min: null,
      q: "",
      exclusivas: "carros",
      comModelo: false,
    });
    expect(
      hashRankingMM("SP", e({ tipo: "modelos", exclusivas: "carros", q: "p" })),
    ).toBe("#/ranking/sp?tipo=modelos&exclusivas=1&q=p");
    // Motos: query própria; ?exclusivas=carros também lê como carros
    expect(
      lerEstadoRankingMM("#/ranking?tipo=marcas&exclusivas=motos"),
    ).toEqual({
      tipo: "marcas",
      ordem: "mais-comuns",
      min: null,
      q: "",
      exclusivas: "motos",
      comModelo: false,
    });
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
      lerEstadoRankingMM("#/ranking/sp?tipo=modelos&ordem=mais-novos").ordem,
    ).toBe("mais-comuns");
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
      "ranking-modelos-brasil-mais-comuns-exclusivas.csv",
    );
    expect(nomeArquivoCsvMM(null, "marcas", e({ exclusivas: "motos" }))).toBe(
      "ranking-marcas-brasil-mais-comuns-exclusivas-motos.csv",
    );
    expect(nomeArquivoCsvMM("SP", "marcas", e({ tipo: "marcas" }))).toBe(
      "ranking-marcas-sp-mais-comuns.csv",
    );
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
      "ranking-modelos-brasil-mais-comuns-com-modelo.csv",
    );
  });
});
