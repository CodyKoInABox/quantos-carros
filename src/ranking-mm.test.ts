import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import {
  csvRankingMM,
  ESTADO_MM_PADRAO,
  hashRankingMM,
  lerEstadoRankingMM,
  linkCompararTop3,
  linkCompararTopMM,
  minimoAutomaticoAplicado,
  minimoEfetivo,
  montarRankingMM,
  ordensDisponiveis,
  proximoLimite,
  resumirRankingMM,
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
    });
    expect(hashRankingMM(null, est)).toBe(h);
    const sp = lerEstadoRankingMM("#/ranking/sp?tipo=marcas&q=a%20b");
    expect(sp).toEqual({
      tipo: "marcas",
      ordem: "mais-comuns",
      min: null,
      q: "a b",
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
