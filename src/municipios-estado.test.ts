import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { BOM_UTF8 } from "./csv";
import {
  CHAVE_FAVORITOS,
  ehFavorito,
  ligarBotoesFavorito,
  rotuloAcessivelFavorito,
} from "./favoritos";
import { hashComparar } from "./comparar";
import type { MetaDim, UfDim } from "./dados-dim";
import { idadeMediaAnos, decodificarDimensoes, soma } from "./dim";
import {
  PASSOS_MUNICIPIOS_ESTADO,
  LIMITE_UF_BLOCOS_VISIVEL,
  INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT,
  INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT,
  INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT,
  INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT,
  INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA,
  INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT,
  ORD_DIESEL_PCT_MUNICIPIOS_LUGAR_PADRAO,
  ORD_ELETRICOS_PCT_MUNICIPIOS_LUGAR_PADRAO,
  ORD_FLEX_PCT_MUNICIPIOS_LUGAR_PADRAO,
  ORD_GASOLINA_PCT_MUNICIPIOS_LUGAR_PADRAO,
  ORD_IDADE_MEDIA_MUNICIPIOS_LUGAR_PADRAO,
  ORD_TIPO_PCT_MUNICIPIOS_LUGAR_PADRAO,
  ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR,
  ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR,
  ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR,
  ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR,
  ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR,
  ROTULO_INDICADOR_DIESEL_PCT_MUNICIPIOS_LUGAR,
  ROTULO_INDICADOR_ELETRICOS_PCT_MUNICIPIOS_LUGAR,
  ROTULO_INDICADOR_FLEX_PCT_MUNICIPIOS_LUGAR,
  ROTULO_INDICADOR_GASOLINA_PCT_MUNICIPIOS_LUGAR,
  ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR,
  ariaSortMunicipiosEstadoComIndicador,
  atalhoCompararCapitalMunicipioEstado,
  botaoCidadeAleatoriaTabela,
  botaoSortearDueloMunicipiosTabela,
  codigosDistintosMunicipiosTabela,
  contarFavoritasNoLugar,
  controlesListaMunicipiosVisiveis,
  csvMunicipiosEstado,
  dieselPctPorMunicipio,
  ehCapitalMunicipioEstado,
  ehOrdemMunicipiosEstado,
  ehRotaEstadoMunicipiosLugar,
  ehRotaMunicipiosLugar,
  eletricosPctPorMunicipio,
  fatiarMunicipiosEstado,
  filtrarMunicipiosEstado,
  filtrarMunicipiosPorFavoritas,
  filtrarMunicipiosPorPorte,
  filtrarMunicipiosPorUf,
  flexPctPorMunicipio,
  formatarDieselPctMunicipioEstado,
  formatarEletricosPctMunicipioEstado,
  formatarFlexPctMunicipioEstado,
  formatarGasolinaPctMunicipioEstado,
  formatarIdadeMediaMunicipioEstado,
  formatarTipoPctMunicipioEstado,
  gasolinaPctPorMunicipio,
  atalhoCompararTopMunicipios,
  hashMunicipiosLugar,
  htmlAtalhoCompararCapitalMunicipio,
  htmlBadgeCapitalMunicipio,
  htmlCelulaDieselPctMunicipioEstado,
  htmlCelulaEletricosPctMunicipioEstado,
  htmlCelulaFlexPctMunicipioEstado,
  htmlCelulaGasolinaPctMunicipioEstado,
  htmlCelulaIdadeMediaMunicipioEstado,
  htmlCelulaTipoPctMunicipioEstado,
  htmlCelulaValorMunicipioEstado,
  htmlComUfBlocosMais,
  htmlLinhasMunicipiosEstadoDieselPct,
  htmlLinhasMunicipiosEstadoEletricosPct,
  htmlLinhasMunicipiosEstadoFlexPct,
  htmlLinhasMunicipiosEstadoGasolinaPct,
  htmlLinhasMunicipiosEstadoIdadeMedia,
  htmlLinhasMunicipiosEstadoTipoPct,
  htmlNomeMunicipioLugar,
  idadeMediaPorMunicipio,
  larguraBarraMunicipioEstado,
  lerBuscaMunicipiosLugar,
  lerDirecaoValorDieselPctMunicipiosLugar,
  lerDirecaoValorEletricosPctMunicipiosLugar,
  lerDirecaoValorFlexPctMunicipiosLugar,
  lerDirecaoValorGasolinaPctMunicipiosLugar,
  lerDirecaoValorIdadeMediaMunicipiosLugar,
  lerDirecaoValorTipoPctMunicipiosLugar,
  lerIndicadorMunicipiosLugar,
  lerOrdMunicipiosLugar,
  lerTipoMunicipiosLugar,
  limiteInicialMunicipios,
  linkCompararTopMunicipios,
  mapaPosicoesAtivasMunicipios,
  mapaPosicoesMunicipiosOrdenados,
  mapaPosicoesOficiaisMunicipios,
  maxLiderDieselPctMunicipios,
  maxLiderEletricosPctMunicipios,
  maxLiderFlexPctMunicipios,
  maxLiderGasolinaPctMunicipios,
  maxLiderIdadeMediaMunicipios,
  maxLiderOrdenacaoMunicipios,
  maxLiderTipoPctMunicipios,
  nomeArquivoCsvMunicipiosEstado,
  opcoesSeletorOrdemMunicipiosEstado,
  partirUfBlocosVisivel,
  ordenarMunicipiosEstado,
  ordenarMunicipiosPorDieselPct,
  ordenarMunicipiosPorEletricosPct,
  ordenarMunicipiosPorFlexPct,
  ordenarMunicipiosPorGasolinaPct,
  ordenarMunicipiosPorIdadeMedia,
  ordenarMunicipiosPorTipoPct,
  pathMunicipiosLugar,
  prepararMunicipiosEstado,
  prepararMunicipiosEstadoDieselPct,
  prepararMunicipiosEstadoEletricosPct,
  prepararMunicipiosEstadoFlexPct,
  prepararMunicipiosEstadoGasolinaPct,
  prepararMunicipiosEstadoIdadeMedia,
  prepararMunicipiosEstadoTipoPct,
  rotuloColunaTipoPctMunicipiosLugar,
  rotuloIndicadorTipoPctMunicipiosLugar,
  tipoMunicipiosLugarValido,
  tipoPctPorMunicipio,
  proximoLimiteMunicipios,
  resumirMunicipiosEstado,
  rotuloBotaoMaisMunicipios,
  rotuloCompararTopMunicipios,
  rotuloTodasUfs,
  sincronizarUrlMunicipiosLugar,
  slugBuscaMunicipiosEstado,
  sortearDueloMunicipiosTabela,
  sortearMunicipioTabela,
  temMunicipiosParaCidadeAleatoriaTabela,
  temMunicipiosParaDueloTabela,
  textoContagemMunicipios,
  textoValorOrdenacaoMunicipio,
  ufsOrdenadas,
  valorOrdenacaoMunicipio,
} from "./municipios-estado";
import type { MunicipioLugar } from "./regiao-estado";
import type { PorteMunicipio } from "./ranking-municipios";
import {
  ORD_RANKING_MUNICIPIOS_PADRAO,
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
} from "./ranking-municipios-estado";
import { hashMunicipio, lerRota } from "./rotas";

function lerJson<T>(rel: string): T {
  return JSON.parse(readFileSync(new URL(rel, import.meta.url), "utf8")) as T;
}

const m = (
  codigo: string,
  nome: string,
  total: number,
  populacao: number,
  uf = "SP",
  porMil: number | null = populacao > 0 ? (total / populacao) * 1000 : null,
): MunicipioLugar => ({
  codigo,
  nome,
  uf,
  total,
  populacao,
  porMil,
});

const lista: MunicipioLugar[] = [
  m("3550308", "São Paulo", 800, 1000),
  m("3509502", "Campinas", 300, 500),
  m("3518800", "Guarulhos", 400, 200),
  m("3549904", "São José dos Campos", 250, 400),
  m("3500105", "Adamantina", 50, 0), // sem população → porMil null
  m("3552205", "Sorocaba", 180, 180),
];

/** Populações nos limites canônicos das faixas de porte. */
const portesLimite: MunicipioLugar[] = [
  m("1000001", "SemPop", 10, 0),
  m("1000002", "Ate19k", 10, 19_999),
  m("1000003", "Exato20k", 10, 20_000),
  m("1000004", "Ate99k", 10, 99_999),
  m("1000005", "Exato100k", 10, 100_000),
  m("1000006", "Ate499k", 10, 499_999),
  m("1000007", "Exato500k", 10, 500_000),
  m("1000008", "Gigante", 10, 12_000_000),
];

/** Recorte estilo região: UFs do Nordeste (amostra; portes mistos). */
const nordeste: MunicipioLugar[] = [
  m("2927408", "Salvador", 900, 2_000_000, "BA"),
  m("2910800", "Feira de Santana", 200, 350_000, "BA"),
  m("2304400", "Fortaleza", 700, 1_500_000, "CE"),
  m("2303709", "Caucaia", 120, 300_000, "CE"),
  m("2611606", "Recife", 500, 1_000_000, "PE"),
  m("2607901", "Jaboatão dos Guararapes", 180, 400_000, "PE"),
  m("2800308", "Aracaju", 220, 600_000, "SE"),
  m("2704302", "Maceió", 300, 800_000, "AL"),
];

describe("filtrarMunicipiosEstado / textoContagemMunicipios", () => {
  it("busca sem acento nem caixa", () => {
    const r = filtrarMunicipiosEstado(lista, "sao jose");
    expect(r.map((x) => x.nome)).toEqual(["São José dos Campos"]);
  });
  it("aceita acentos e maiúsculas na consulta", () => {
    expect(filtrarMunicipiosEstado(lista, "São Paulo")).toHaveLength(1);
    expect(
      filtrarMunicipiosEstado(lista, "SAO PAULO").map((x) => x.nome),
    ).toEqual(["São Paulo"]);
    expect(
      filtrarMunicipiosEstado(lista, "guarulhos").map((x) => x.nome),
    ).toEqual(["Guarulhos"]);
  });
  it("múltiplos termos (ex.: sao jose)", () => {
    expect(
      filtrarMunicipiosEstado(lista, "sao jose").map((x) => x.nome),
    ).toEqual(["São José dos Campos"]);
  });
  it("texto vazio devolve todos (cópia)", () => {
    const r = filtrarMunicipiosEstado(lista, "  ");
    expect(r).toHaveLength(lista.length);
    expect(r).not.toBe(lista);
  });
  it("casamento parcial", () => {
    expect(filtrarMunicipiosEstado(lista, "sao").map((x) => x.nome)).toEqual([
      "São Paulo",
      "São José dos Campos",
    ]);
  });
  it("resultado vazio quando nada casa", () => {
    expect(filtrarMunicipiosEstado(lista, "xyzzy")).toEqual([]);
    expect(textoContagemMunicipios(0, 0, lista.length, true)).toBe(
      "Nenhum município encontrado",
    );
  });
  it("em estado, sigla de UF não filtra só pelo nome", () => {
    // Sem incluirUf, "SP" não casa municípios só pela UF.
    expect(filtrarMunicipiosEstado(lista, "SP")).toEqual([]);
    expect(filtrarMunicipiosEstado(lista, "sp", { incluirUf: false })).toEqual(
      [],
    );
  });
  it("limpar busca (texto vazio) devolve a lista completa", () => {
    const filtrados = filtrarMunicipiosEstado(lista, "sao");
    expect(filtrados.length).toBeLessThan(lista.length);
    expect(filtrarMunicipiosEstado(filtrados, "")).toEqual(filtrados);
    expect(filtrarMunicipiosEstado(lista, "   ")).toHaveLength(lista.length);
    expect(textoContagemMunicipios(lista.length, lista.length)).toBe(
      `Mostrando ${lista.length.toLocaleString("pt-BR")} de ${lista.length.toLocaleString("pt-BR")} municípios`,
    );
  });
  it("texto da contagem com e sem filtro", () => {
    expect(textoContagemMunicipios(25, 645)).toBe(
      "Mostrando 25 de 645 municípios",
    );
    expect(textoContagemMunicipios(1, 1)).toBe("Mostrando 1 de 1 município");
    expect(textoContagemMunicipios(2, 2, 645, true)).toBe(
      "Mostrando 2 de 645 municípios",
    );
    expect(textoContagemMunicipios(1, 1, 1, true)).toBe(
      "Mostrando 1 de 1 município",
    );
  });
  it("sincroniza filtro + ordenação + CSV na ordem ativa", () => {
    const filtrados = filtrarMunicipiosEstado(lista, "sao");
    const porTotal = ordenarMunicipiosEstado(filtrados, "total");
    expect(porTotal.map((x) => x.nome)).toEqual([
      "São Paulo",
      "São José dos Campos",
    ]);
    const csv = csvMunicipiosEstado(porTotal);
    const rows = csv.slice(1).trimEnd().split("\r\n");
    expect(rows[0]).toBe(
      "posicao;codigo_ibge;municipio;uf;frota_total;populacao;por_mil_hab",
    );
    expect(rows[1]).toBe("1;3550308;São Paulo;SP;800;1000;800,0");
    expect(rows[2]).toBe("2;3549904;São José dos Campos;SP;250;400;625,0");
    expect(rows).toHaveLength(3);

    const porNome = ordenarMunicipiosEstado(filtrados, "nome");
    expect(porNome.map((x) => x.nome)).toEqual([
      "São José dos Campos",
      "São Paulo",
    ]);
    const csvNome = csvMunicipiosEstado(porNome);
    expect(csvNome.slice(1).trimEnd().split("\r\n")[1]).toBe(
      "1;3549904;São José dos Campos;SP;250;400;625,0",
    );

    // Com mapa de posições oficiais, o CSV mantém o #N do escopo.
    const pos = mapaPosicoesOficiaisMunicipios(lista);
    const csvOficial = csvMunicipiosEstado(porNome, { posicoes: pos });
    expect(csvOficial.slice(1).trimEnd().split("\r\n")[1]).toBe(
      "4;3549904;São José dos Campos;SP;250;400;625,0",
    );
    expect(csvOficial.slice(1).trimEnd().split("\r\n")[2]).toBe(
      "1;3550308;São Paulo;SP;800;1000;800,0",
    );
  });
  it("não muta a lista original", () => {
    const orig = lista.map((x) => x.nome);
    filtrarMunicipiosEstado(lista, "sao");
    expect(lista.map((x) => x.nome)).toEqual(orig);
  });
});

describe("ordenarMunicipiosEstado", () => {
  it("total decrescente (padrão)", () => {
    expect(ordenarMunicipiosEstado(lista, "total").map((x) => x.nome)).toEqual([
      "São Paulo",
      "Guarulhos",
      "Campinas",
      "São José dos Campos",
      "Sorocaba",
      "Adamantina",
    ]);
  });
  it("porMil decrescente; null no fim", () => {
    const r = ordenarMunicipiosEstado(lista, "porMil");
    expect(r[0]!.nome).toBe("Guarulhos"); // 2000 por mil
    expect(r[r.length - 1]!.nome).toBe("Adamantina");
    expect(r[r.length - 1]!.porMil).toBeNull();
  });
  it("população decrescente; zero/ausente no fim relativo", () => {
    const r = ordenarMunicipiosEstado(lista, "populacao");
    expect(r.map((x) => x.nome)).toEqual([
      "São Paulo",
      "Campinas",
      "São José dos Campos",
      "Guarulhos",
      "Sorocaba",
      "Adamantina",
    ]);
  });
  it("nome A–Z", () => {
    expect(ordenarMunicipiosEstado(lista, "nome").map((x) => x.nome)).toEqual([
      "Adamantina",
      "Campinas",
      "Guarulhos",
      "São José dos Campos",
      "São Paulo",
      "Sorocaba",
    ]);
  });
  it("empate numérico desempata por nome A–Z", () => {
    const empate: MunicipioLugar[] = [
      m("1", "Beta", 100, 100),
      m("2", "Alfa", 100, 100),
      m("3", "Gama", 200, 100),
    ];
    expect(ordenarMunicipiosEstado(empate, "total").map((x) => x.nome)).toEqual(
      ["Gama", "Alfa", "Beta"],
    );
    expect(ordenarMunicipiosEstado(empate, "nome").map((x) => x.nome)).toEqual([
      "Alfa",
      "Beta",
      "Gama",
    ]);
  });
  it("crescimento opcional; null no fim", () => {
    const cresc = new Map<string, number | null>([
      ["3550308", 10],
      ["3509502", 50],
      ["3518800", null],
    ]);
    const r = ordenarMunicipiosEstado(lista, "crescimento", cresc);
    expect(r[0]!.nome).toBe("Campinas");
    expect(r[1]!.nome).toBe("São Paulo");
    expect(
      r
        .slice(2)
        .every((x) => !cresc.has(x.codigo) || cresc.get(x.codigo) === null),
    ).toBe(true);
  });
  it("não altera a lista original", () => {
    const copia = [...lista];
    ordenarMunicipiosEstado(lista, "total");
    expect(lista.map((x) => x.codigo)).toEqual(copia.map((x) => x.codigo));
  });
});

describe("posição oficial + filtro sem acento", () => {
  it("mapaPosicoesOficiaisMunicipios por frota total (empate A–Z)", () => {
    const pos = mapaPosicoesOficiaisMunicipios(lista);
    expect(pos.get("3550308")).toBe(1); // São Paulo
    expect(pos.get("3518800")).toBe(2); // Guarulhos
    expect(pos.get("3509502")).toBe(3); // Campinas
    expect(pos.get("3549904")).toBe(4); // São José dos Campos
    expect(pos.get("3552205")).toBe(5); // Sorocaba
    expect(pos.get("3500105")).toBe(6); // Adamantina
    // Atalho de frota = mapaPosicoesAtivasMunicipios({ ordem: "total" }).
    expect(mapaPosicoesAtivasMunicipios(lista, { ordem: "total" })).toEqual(
      pos,
    );
  });

  it("filtro sem acento preserva o #N do ranking (não renumerar)", () => {
    // Com mapa de frota total: filtrar/reordenar a UI não renumerá o #N.
    const posFrota = mapaPosicoesOficiaisMunicipios(lista);
    const filtrados = filtrarMunicipiosEstado(lista, "sao jose");
    expect(filtrados.map((x) => x.nome)).toEqual(["São José dos Campos"]);
    expect(posFrota.get(filtrados[0]!.codigo)).toBe(4);

    const varios = filtrarMunicipiosEstado(lista, "sao");
    expect(varios.map((x) => x.nome)).toEqual([
      "São Paulo",
      "São José dos Campos",
    ]);
    expect(varios.map((x) => posFrota.get(x.codigo))).toEqual([1, 4]);

    const porNome = ordenarMunicipiosEstado(varios, "nome");
    expect(porNome.map((x) => x.nome)).toEqual([
      "São José dos Campos",
      "São Paulo",
    ]);
    // Ordem da UI mudou; #N de frota permanece se o mapa for o de frota.
    expect(porNome.map((x) => posFrota.get(x.codigo))).toEqual([4, 1]);
  });
});

describe("#N na ordenação ativa (indicador / coluna)", () => {
  it("gasolina-pct: #1/#2/#3 acompanham o ranking do indicador (não a frota)", () => {
    // Frota: SP #1 (800), Guarulhos #2 (400), Campinas #3 (300).
    // Gasolina % desc: Campinas 40 → #1, Guarulhos 25 → #2, SP 10 → #3.
    const pcts = new Map<string, number | null>([
      ["3550308", 10], // São Paulo — maior frota, menor %
      ["3518800", 25], // Guarulhos
      ["3509502", 40], // Campinas — maior %
      ["3549904", 5],
      ["3500105", null],
      ["3552205", 8],
    ]);
    const pos = mapaPosicoesAtivasMunicipios(lista, {
      valores: pcts,
      crescente: false,
    });
    expect(pos.get("3509502")).toBe(1); // Campinas
    expect(pos.get("3518800")).toBe(2); // Guarulhos
    expect(pos.get("3550308")).toBe(3); // São Paulo
    // Frota total seria outra ordem — o #N ativo não herda isso.
    expect(mapaPosicoesOficiaisMunicipios(lista).get("3509502")).toBe(3);

    const ordenados = ordenarMunicipiosPorGasolinaPct(lista, pcts, false);
    expect(ordenados.slice(0, 3).map((x) => x.nome)).toEqual([
      "Campinas",
      "Guarulhos",
      "São Paulo",
    ]);
    const html = htmlLinhasMunicipiosEstadoGasolinaPct(
      ordenados.slice(0, 3),
      pos,
      pcts,
      maxLiderGasolinaPctMunicipios(lista, pcts),
      false,
    );
    expect(html).toContain("#1");
    expect(html).toContain("#2");
    expect(html).toContain("#3");
    expect(html.indexOf("#1")).toBeLessThan(html.indexOf("Campinas"));
    expect(html.indexOf("Campinas")).toBeLessThan(html.indexOf("#2"));
    expect(html.indexOf("#2")).toBeLessThan(html.indexOf("Guarulhos"));
    expect(html.indexOf("Guarulhos")).toBeLessThan(html.indexOf("#3"));
    expect(html.indexOf("#3")).toBeLessThan(html.indexOf("São Paulo"));
  });

  it("porMil (coluna clássica): #N acompanha a ordenação numérica ativa", () => {
    // Guarulhos 2000, SP 800, SJC 625, Campinas 600, Sorocaba 1000, Adamantina null.
    const pos = mapaPosicoesAtivasMunicipios(lista, { ordem: "porMil" });
    const ordenados = ordenarMunicipiosEstado(lista, "porMil");
    expect(ordenados[0]!.nome).toBe("Guarulhos");
    expect(pos.get(ordenados[0]!.codigo)).toBe(1);
    expect(pos.get(ordenados[1]!.codigo)).toBe(2);
    expect(pos.get(ordenados[2]!.codigo)).toBe(3);
    expect(pos.get("3500105")).toBe(6); // sem porMil → fim
  });

  it("nome A–Z: #N acompanha a ordem alfabética ativa (não a frota)", () => {
    const pos = mapaPosicoesAtivasMunicipios(lista, { ordem: "nome" });
    const ordenados = ordenarMunicipiosEstado(lista, "nome");
    expect(ordenados.map((x) => x.nome)).toEqual([
      "Adamantina",
      "Campinas",
      "Guarulhos",
      "São José dos Campos",
      "São Paulo",
      "Sorocaba",
    ]);
    expect(ordenados.map((x) => pos.get(x.codigo))).toEqual([1, 2, 3, 4, 5, 6]);
    // São Paulo é #1 por frota, mas #5 por nome.
    expect(mapaPosicoesOficiaisMunicipios(lista).get("3550308")).toBe(1);
    expect(pos.get("3550308")).toBe(5);
  });

  it("filtro de busca e paginação preservam o #N da ordenação ativa", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 10],
      ["3518800", 25],
      ["3509502", 40],
      ["3549904", 5],
      ["3500105", null],
      ["3552205", 8],
    ]);
    const pos = mapaPosicoesAtivasMunicipios(lista, {
      valores: pcts,
      crescente: false,
    });
    // Busca “sao”: SP (#3) e SJC (#5 no ranking gasolina) — não vira #1/#2.
    const filtrados = prepararMunicipiosEstadoGasolinaPct(
      lista,
      "sao",
      pcts,
      false,
    );
    expect(filtrados.map((x) => x.nome)).toEqual([
      "São Paulo",
      "São José dos Campos",
    ]);
    expect(filtrados.map((x) => pos.get(x.codigo))).toEqual([3, 5]);

    // Paginação: fatia a lista já ordenada; #N continua o do ranking completo.
    const todos = ordenarMunicipiosPorGasolinaPct(lista, pcts, false);
    const pagina2 = fatiarMunicipiosEstado(todos, 4).slice(2); // índices 2–3
    // Simula “mostrar mais” já tendo visto 2: próximos visíveis ainda com #3/#4.
    const aPartirDe = todos.slice(2, 4);
    expect(aPartirDe.map((x) => pos.get(x.codigo))).toEqual([3, 4]);
    expect(pagina2.map((x) => pos.get(x.codigo))).toEqual([3, 4]);

    const htmlFiltrado = htmlLinhasMunicipiosEstadoGasolinaPct(
      filtrados,
      pos,
      pcts,
      maxLiderGasolinaPctMunicipios(lista, pcts),
      false,
    );
    expect(htmlFiltrado).toContain("#3");
    expect(htmlFiltrado).toContain("#5");
    expect(htmlFiltrado).not.toMatch(/#1(?!\d)/);
  });

  it("mapaPosicoesMunicipiosOrdenados espelha a lista já ordenada", () => {
    const ordenados = ordenarMunicipiosEstado(lista, "populacao");
    const pos = mapaPosicoesMunicipiosOrdenados(ordenados);
    expect([...pos.entries()]).toEqual(
      ordenados.map((m, i) => [m.codigo, i + 1]),
    );
  });

  it("tipo-pct: #1/#2/#3 acompanham o ranking do tipo (não a frota)", () => {
    // Frota: SP #1; tipo-pct desc: Campinas 50 → #1, Guarulhos 30 → #2, SP 15 → #3.
    const pcts = new Map<string, number | null>([
      ["3550308", 15],
      ["3518800", 30],
      ["3509502", 50],
      ["3549904", 8],
      ["3500105", null],
      ["3552205", 12],
    ]);
    const pos = mapaPosicoesAtivasMunicipios(lista, {
      valores: pcts,
      crescente: false,
    });
    expect(pos.get("3509502")).toBe(1);
    expect(pos.get("3518800")).toBe(2);
    expect(pos.get("3550308")).toBe(3);

    const ordenados = ordenarMunicipiosPorTipoPct(lista, pcts, false);
    expect(ordenados.slice(0, 3).map((x) => x.nome)).toEqual([
      "Campinas",
      "Guarulhos",
      "São Paulo",
    ]);
    const html = htmlLinhasMunicipiosEstadoTipoPct(
      ordenados.slice(0, 3),
      pos,
      pcts,
      maxLiderTipoPctMunicipios(lista, pcts),
      false,
      "% de carros",
    );
    expect(html).toContain("#1");
    expect(html).toContain("#2");
    expect(html).toContain("#3");
    expect(html.indexOf("#1")).toBeLessThan(html.indexOf("Campinas"));
    expect(html.indexOf("Campinas")).toBeLessThan(html.indexOf("#2"));

    // Busca preserva ranks do ranking completo tipo-pct.
    const filtrados = prepararMunicipiosEstadoTipoPct(
      lista,
      "sao",
      pcts,
      false,
    );
    expect(filtrados.map((x) => pos.get(x.codigo))).toEqual([3, 5]);
  });
});

describe("mini-barra proporcional ao líder", () => {
  it("líder = 100%; metade = 50%; null/0 = 0%", () => {
    const maxTotal = maxLiderOrdenacaoMunicipios(lista, "total");
    expect(maxTotal).toBe(800); // São Paulo
    expect(larguraBarraMunicipioEstado(lista[0]!, "total", maxTotal)).toBe(100);
    expect(larguraBarraMunicipioEstado(lista[1]!, "total", maxTotal)).toBe(
      (300 / 800) * 100,
    );
    expect(larguraBarraMunicipioEstado(lista[4]!, "total", maxTotal)).toBe(
      (50 / 800) * 100,
    );

    const maxMil = maxLiderOrdenacaoMunicipios(lista, "porMil");
    expect(maxMil).toBe(2000); // Guarulhos
    expect(larguraBarraMunicipioEstado(lista[2]!, "porMil", maxMil)).toBe(100);
    expect(larguraBarraMunicipioEstado(lista[4]!, "porMil", maxMil)).toBe(0);

    // Nome A–Z usa frota total como valor principal da barra.
    expect(maxLiderOrdenacaoMunicipios(lista, "nome")).toBe(800);
    expect(valorOrdenacaoMunicipio(lista[0]!, "nome")).toBeNull();
    expect(textoValorOrdenacaoMunicipio(lista[0]!, "nome")).toBe("800");
  });

  it("htmlCelulaValorMunicipioEstado inclui barra CSS pura", () => {
    const html = htmlCelulaValorMunicipioEstado("800", 100);
    expect(html).toContain('class="num rm-valor-celula"');
    expect(html).toContain('style="width:100.0%"');
    expect(html).toContain("rm-barra-inline");
    expect(html).toContain('aria-hidden="true"');
  });
});

describe("capital do estado + Comparar com a capital", () => {
  it("identifica capitais oficiais e omite atalho na própria capital", () => {
    expect(ehCapitalMunicipioEstado("3550308", "SP")).toBe(true);
    expect(ehCapitalMunicipioEstado("3509502", "SP")).toBe(false);
    expect(ehCapitalMunicipioEstado("3304557", "RJ")).toBe(true);
    expect(atalhoCompararCapitalMunicipioEstado("3550308", "SP")).toBeNull();
    expect(atalhoCompararCapitalMunicipioEstado("3509502", "SP")).toEqual({
      href: "#/comparar?cidades=3509502,3550308",
      rotulo: "Comparar com a capital",
    });
  });

  it("badge Capital acessível e HTML da célula", () => {
    expect(htmlBadgeCapitalMunicipio()).toContain('class="lug-mun-capital"');
    expect(htmlBadgeCapitalMunicipio()).toContain("Capital do estado");
    const cap = htmlNomeMunicipioLugar(
      { codigo: "3550308", nome: "São Paulo", uf: "SP" },
      1,
    );
    expect(cap).toContain('class="rm-pos');
    expect(cap).toContain("#1");
    expect(cap).toContain("lug-mun-capital");
    expect(cap).not.toContain("lug-mun-comparar-capital");

    const interior = htmlNomeMunicipioLugar(
      { codigo: "3509502", nome: "Campinas", uf: "SP" },
      12,
    );
    expect(interior).toContain("#12");
    expect(interior).toContain("lug-mun-comparar-capital");
    expect(interior).toContain("Comparar com a capital");
    expect(interior).toContain("#/comparar?cidades=3509502,3550308");
    expect(interior).toContain("lug-mun-comparar-capital-icone");
    expect(interior).toContain("lug-mun-comparar-capital-texto");
    expect(interior).toContain('aria-label="Comparar com a capital"');
    expect(interior).not.toContain("lug-mun-capital");
  });

  it("htmlAtalhoCompararCapitalMunicipio é compacto e acessível", () => {
    const html = htmlAtalhoCompararCapitalMunicipio(
      "#/comparar?cidades=3509502,3550308",
    );
    expect(html).toContain('class="lug-mun-comparar-capital"');
    expect(html).toContain('aria-label="Comparar com a capital"');
    expect(html).toContain('title="Comparar com a capital"');
    expect(html).toContain("lug-mun-comparar-capital-icone");
    expect(html).toContain(
      '<span class="lug-mun-comparar-capital-texto">Comparar com a capital</span>',
    );
  });
});

describe("filtrarMunicipiosPorPorte", () => {
  it('null / undefined / "" devolve cópia de todos', () => {
    for (const porte of [null, undefined, ""] as const) {
      const r = filtrarMunicipiosPorPorte(portesLimite, porte);
      expect(r).toHaveLength(portesLimite.length);
      expect(r).not.toBe(portesLimite);
    }
  });
  it("limites exclusivos à direita e pop 0 fora das faixas", () => {
    const nomes = (porte: PorteMunicipio) =>
      filtrarMunicipiosPorPorte(portesLimite, porte).map((x) => x.nome);
    expect(nomes("ate-20k")).toEqual(["Ate19k"]);
    expect(nomes("20k-100k")).toEqual(["Exato20k", "Ate99k"]);
    expect(nomes("100k-500k")).toEqual(["Exato100k", "Ate499k"]);
    expect(nomes("acima-500k")).toEqual(["Exato500k", "Gigante"]);
    expect(nomes("ate-20k")).not.toContain("SemPop");
  });
});

describe("contarFavoritasNoLugar", () => {
  it("conta só códigos presentes na lista do lugar", () => {
    const favs = new Set(["3550308", "3509502", "9999999"]);
    expect(contarFavoritasNoLugar(lista, favs)).toBe(2);
  });
  it("zero quando nenhuma favorita está no lugar", () => {
    expect(contarFavoritasNoLugar(lista, new Set(["2304400"]))).toBe(0);
    expect(contarFavoritasNoLugar(lista, new Set())).toBe(0);
  });
});

describe("filtrarMunicipiosPorFavoritas", () => {
  it("undefined devolve cópia intacta", () => {
    const r = filtrarMunicipiosPorFavoritas(lista, undefined);
    expect(r).toHaveLength(lista.length);
    expect(r).not.toBe(lista);
    expect(r.map((x) => x.codigo)).toEqual(lista.map((x) => x.codigo));
  });
  it("filtra pelos códigos do Set", () => {
    const favs = new Set(["3550308", "3518800"]);
    expect(
      filtrarMunicipiosPorFavoritas(lista, favs).map((x) => x.nome),
    ).toEqual(["São Paulo", "Guarulhos"]);
  });
  it("Set vazio devolve lista vazia", () => {
    expect(filtrarMunicipiosPorFavoritas(lista, new Set())).toEqual([]);
  });
});

describe("prepararMunicipiosEstado", () => {
  it("filtra e ordena juntos", () => {
    const r = prepararMunicipiosEstado(lista, "sao", "total");
    expect(r.map((x) => x.nome)).toEqual(["São Paulo", "São José dos Campos"]);
  });
  it("combina filtro de UF da região + busca + ordenação", () => {
    const r = prepararMunicipiosEstado(nordeste, "feira", "total", null, "BA");
    expect(r.map((x) => x.nome)).toEqual(["Feira de Santana"]);
  });
  it("UF vazia = todos os municípios da região", () => {
    const r = prepararMunicipiosEstado(nordeste, "", "total", null, "");
    expect(r).toHaveLength(nordeste.length);
    expect(r[0]!.nome).toBe("Salvador");
  });
  it("combina porte + UF + busca + ordenação", () => {
    const r = prepararMunicipiosEstado(
      nordeste,
      "",
      "total",
      null,
      "CE",
      "100k-500k",
    );
    expect(r.map((x) => x.nome)).toEqual(["Caucaia"]);
    const vazio = prepararMunicipiosEstado(
      nordeste,
      "salvador",
      "nome",
      null,
      "BA",
      "ate-20k",
    );
    expect(vazio).toHaveLength(0);
    const grandes = prepararMunicipiosEstado(
      nordeste,
      "",
      "populacao",
      null,
      null,
      "acima-500k",
    );
    expect(grandes.map((x) => x.nome)).toEqual([
      "Salvador",
      "Fortaleza",
      "Recife",
      "Maceió",
      "Aracaju",
    ]);
  });
  it("porte null/undefined não altera o resultado", () => {
    const base = prepararMunicipiosEstado(nordeste, "", "total", null, "PE");
    expect(
      prepararMunicipiosEstado(nordeste, "", "total", null, "PE", null),
    ).toEqual(base);
    expect(
      prepararMunicipiosEstado(nordeste, "", "total", null, "PE", undefined),
    ).toEqual(base);
  });
  it("sem favoritas (undefined) mantém retrocompatibilidade", () => {
    const base = prepararMunicipiosEstado(lista, "sao", "total");
    expect(
      prepararMunicipiosEstado(lista, "sao", "total", null, null, null),
    ).toEqual(base);
    expect(
      prepararMunicipiosEstado(
        lista,
        "sao",
        "total",
        null,
        null,
        null,
        undefined,
      ),
    ).toEqual(base);
  });
  it("filtra só favoritas e ordena", () => {
    const favs = new Set(["3509502", "3518800", "3552205"]);
    const r = prepararMunicipiosEstado(
      lista,
      "",
      "total",
      null,
      null,
      null,
      favs,
    );
    expect(r.map((x) => x.nome)).toEqual(["Guarulhos", "Campinas", "Sorocaba"]);
  });
  it("combina favoritas + UF + porte + busca", () => {
    const favs = new Set([
      "2927408", // Salvador BA
      "2304400", // Fortaleza CE
      "2303709", // Caucaia CE
      "2611606", // Recife PE
    ]);
    const soCe = prepararMunicipiosEstado(
      nordeste,
      "",
      "total",
      null,
      "CE",
      null,
      favs,
    );
    expect(soCe.map((x) => x.nome)).toEqual(["Fortaleza", "Caucaia"]);
    const porte = prepararMunicipiosEstado(
      nordeste,
      "",
      "nome",
      null,
      null,
      "100k-500k",
      favs,
    );
    expect(porte.map((x) => x.nome)).toEqual(["Caucaia"]);
    const busca = prepararMunicipiosEstado(
      nordeste,
      "salva",
      "total",
      null,
      "BA",
      "acima-500k",
      favs,
    );
    expect(busca.map((x) => x.nome)).toEqual(["Salvador"]);
    const vazio = prepararMunicipiosEstado(
      nordeste,
      "",
      "total",
      null,
      "SE",
      null,
      favs,
    );
    expect(vazio).toHaveLength(0);
  });
});

describe("filtro por UF (região)", () => {
  it("ufsOrdenadas e rotuloTodasUfs", () => {
    expect(ufsOrdenadas(["PE", "ba", "CE", "BA"])).toEqual(["BA", "CE", "PE"]);
    expect(rotuloTodasUfs(9)).toBe("Todas as UFs (9)");
  });
  it("filtra só a UF escolhida", () => {
    const r = filtrarMunicipiosPorUf(nordeste, "ce");
    expect(r.map((x) => x.nome)).toEqual(["Fortaleza", "Caucaia"]);
  });
  it("sem UF devolve cópia de todos", () => {
    const r = filtrarMunicipiosPorUf(nordeste, null);
    expect(r).toHaveLength(nordeste.length);
    expect(r).not.toBe(nordeste);
  });
  it("busca sem acento dentro da UF", () => {
    const soBa = filtrarMunicipiosPorUf(nordeste, "BA");
    expect(
      filtrarMunicipiosEstado(soBa, "salvador").map((x) => x.nome),
    ).toEqual(["Salvador"]);
  });
  it("busca textual por sigla de UF na região (PR/SC/CE…)", () => {
    const sul: MunicipioLugar[] = [
      m("4106902", "Curitiba", 800, 1_000_000, "PR"),
      m("4113700", "Londrina", 300, 500_000, "PR"),
      m("4205407", "Florianópolis", 400, 500_000, "SC"),
      m("4209102", "Joinville", 350, 600_000, "SC"),
      m("4314902", "Porto Alegre", 700, 1_400_000, "RS"),
    ];
    expect(
      filtrarMunicipiosEstado(sul, "PR", { incluirUf: true }).map((x) => x.uf),
    ).toEqual(["PR", "PR"]);
    expect(
      filtrarMunicipiosEstado(sul, "sc", { incluirUf: true }).map(
        (x) => x.nome,
      ),
    ).toEqual(["Florianópolis", "Joinville"]);
    expect(
      filtrarMunicipiosEstado(nordeste, "CE", { incluirUf: true }).map(
        (x) => x.nome,
      ),
    ).toEqual(["Fortaleza", "Caucaia"]);
    // Sem incluirUf, a sigla sozinha não lista a UF inteira.
    expect(filtrarMunicipiosEstado(sul, "PR")).toEqual([]);
    // Nome continua funcionando com incluirUf.
    expect(
      filtrarMunicipiosEstado(sul, "curitiba", { incluirUf: true }).map(
        (x) => x.nome,
      ),
    ).toEqual(["Curitiba"]);
    expect(
      filtrarMunicipiosEstado(sul, "florianopolis", { incluirUf: true }).map(
        (x) => x.nome,
      ),
    ).toEqual(["Florianópolis"]);
  });
  it("prepararMunicipiosEstado aceita incluirUf na região", () => {
    const r = prepararMunicipiosEstado(
      nordeste,
      "pe",
      "total",
      null,
      null,
      null,
      undefined,
      true,
    );
    expect(r.map((x) => x.uf)).toEqual(["PE", "PE"]);
    expect(r.map((x) => x.nome)).toEqual(["Recife", "Jaboatão dos Guararapes"]);
  });
  it("estado vazio da busca textual na região", () => {
    expect(
      filtrarMunicipiosEstado(nordeste, "xyzzy-uf", { incluirUf: true }),
    ).toEqual([]);
    expect(textoContagemMunicipios(0, 0, nordeste.length, true)).toBe(
      "Nenhum município encontrado",
    );
  });
  it("paginação com região grande (estilo Nordeste)", () => {
    const muitos = Array.from({ length: 1794 }, (_, i) =>
      m(String(2900000 + i), `Cidade ${i}`, 1000 - (i % 50), 1000, "BA"),
    );
    const prep = prepararMunicipiosEstado(muitos, "", "porMil", null, "BA");
    expect(prep).toHaveLength(1794);
    expect(limiteInicialMunicipios(prep.length)).toBe(25);
    expect(proximoLimiteMunicipios(25, prep.length)).toBe(75);
    expect(proximoLimiteMunicipios(75, prep.length)).toBe(150);
    expect(proximoLimiteMunicipios(150, prep.length)).toBe(1794);
    expect(fatiarMunicipiosEstado(prep, 25)).toHaveLength(25);
  });
});

describe("paginação", () => {
  it("passos 25 → 75 → 150 → todos", () => {
    expect(PASSOS_MUNICIPIOS_ESTADO).toEqual([25, 75, 150]);
    expect(limiteInicialMunicipios(645)).toBe(25);
    expect(proximoLimiteMunicipios(25, 645)).toBe(75);
    expect(proximoLimiteMunicipios(75, 645)).toBe(150);
    expect(proximoLimiteMunicipios(150, 645)).toBe(645);
    expect(proximoLimiteMunicipios(645, 645)).toBeNull();
  });
  it("não passa do total filtrado", () => {
    expect(proximoLimiteMunicipios(25, 40)).toBe(40);
    expect(limiteInicialMunicipios(10)).toBe(10);
    expect(fatiarMunicipiosEstado(lista, 2)).toHaveLength(2);
  });
  it("texto da contagem (paginação sem filtro ativo)", () => {
    expect(textoContagemMunicipios(25, 645)).toBe(
      "Mostrando 25 de 645 municípios",
    );
    expect(textoContagemMunicipios(1, 1)).toBe("Mostrando 1 de 1 município");
    expect(textoContagemMunicipios(0, 0)).toBe("Nenhum município encontrado");
  });
  it("rótulos Mostrar mais municípios / Mostrar todos (N)", () => {
    expect(rotuloBotaoMaisMunicipios(25, 645)).toBe("Mostrar mais municípios");
    expect(rotuloBotaoMaisMunicipios(75, 645)).toBe("Mostrar mais municípios");
    expect(rotuloBotaoMaisMunicipios(150, 645)).toBe("Mostrar todos (645)");
    expect(rotuloBotaoMaisMunicipios(40, 40)).toBeNull();
    expect(rotuloBotaoMaisMunicipios(25, 0)).toBeNull();
    expect(rotuloBotaoMaisMunicipios(25, 40)).toBe("Mostrar todos (40)");
  });
  it("limite inicial + expandir + busca sobre a lista completa", () => {
    const muitos = Array.from({ length: 80 }, (_, i) =>
      m(
        String(3500000 + i),
        i === 10 ? "Campinas Extra" : `Cidade ${i}`,
        1000 - i,
        1000,
      ),
    );
    expect(limiteInicialMunicipios(muitos.length)).toBe(25);
    const semBusca = prepararMunicipiosEstado(muitos, "", "total");
    expect(
      fatiarMunicipiosEstado(semBusca, limiteInicialMunicipios(80)),
    ).toHaveLength(25);
    expect(rotuloBotaoMaisMunicipios(25, 80)).toBe("Mostrar mais municípios");
    expect(proximoLimiteMunicipios(25, 80)).toBe(75);
    expect(rotuloBotaoMaisMunicipios(75, 80)).toBe("Mostrar todos (80)");
    expect(fatiarMunicipiosEstado(semBusca, 80)).toHaveLength(80);

    // Busca instantânea filtra o conjunto completo, não só o Top 25.
    const filtrados = prepararMunicipiosEstado(muitos, "campinas", "total");
    expect(filtrados.map((x) => x.nome)).toEqual(["Campinas Extra"]);
    expect(
      fatiarMunicipiosEstado(filtrados, limiteInicialMunicipios(1)),
    ).toHaveLength(1);
    expect(rotuloBotaoMaisMunicipios(1, 1)).toBeNull();

    const varios = prepararMunicipiosEstado(muitos, "cidade", "nome");
    expect(varios.length).toBe(79);
    expect(fatiarMunicipiosEstado(varios, 25)).toHaveLength(25);
    expect(rotuloBotaoMaisMunicipios(25, varios.length)).toBe(
      "Mostrar mais municípios",
    );
  });
});

describe("divulgação progressiva uf-blocos", () => {
  it("importa CSS e parte listas longas sob details", () => {
    const src = readFileSync(
      new URL("./municipios-estado.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain('import "./uf-blocos-moderno.css"');
    expect(src).toContain('import "./municipios-estado-lista-moderno.css"');
    expect(LIMITE_UF_BLOCOS_VISIVEL).toBe(8);
    const { visiveis, resto } = partirUfBlocosVisivel(
      Array.from({ length: 10 }, (_, i) => i),
    );
    expect(visiveis).toHaveLength(8);
    expect(resto).toHaveLength(2);
    const html = htmlComUfBlocosMais("<ul></ul>", "<ul></ul>", "Ver mais");
    expect(html).toContain('class="uf-blocos-mais"');
    expect(html).toContain("<summary>Ver mais</summary>");
  });
});

describe("municipios-estado-lista-moderno.css (isolado)", () => {
  const css = readFileSync(
    new URL("./municipios-estado-lista-moderno.css", import.meta.url),
    "utf8",
  );

  it("é importado só por municipios-estado e não toca style.css / main.ts", () => {
    const src = readFileSync(
      new URL("./municipios-estado.ts", import.meta.url),
      "utf8",
    );
    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain('import "./municipios-estado-lista-moderno.css"');
    expect(main).not.toContain("municipios-estado-lista-moderno");
    expect(style).not.toContain("municipios-estado-lista-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).toContain(".lug-mun-comparar-capital-texto");
    expect(css).toContain(".lug-mun-mais");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media print");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("overflow-x: clip");
    expect(pagina).toContain("rotuloBotaoMaisMunicipios");
  });

  it("cartões ≤768: indicador com data-rotulo em largura total (não divide com Frota)", () => {
    expect(css).toContain("@media (max-width: 768px)");
    expect(css).toContain("td.rm-valor-celula[data-rotulo]");
    expect(css).toContain('data-rotulo="Frota total"');
    expect(css).toMatch(
      /@media \(max-width:\s*768px\)[\s\S]*rm-valor-celula\[data-rotulo\][\s\S]*max-width:\s*100%/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*768px\)[\s\S]*data-rotulo="Frota total"[\s\S]*flex:\s*1\s+1\s+100%/,
    );
  });

  it("refina busca, linhas clicáveis, hover/focus e tabular-nums na coluna 64rem", () => {
    expect(css).toContain("64rem");
    expect(css).toContain("--mel-anel");
    expect(css).toContain("--mel-hover");
    expect(css).toContain("--mel-sep");
    expect(css).toContain(".lug-todos-municipios");
    expect(css).toContain("#lug-mun-busca");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(":focus-visible");
    expect(css).toContain(":focus-within");
    expect(css).toContain("min-height: 44px");
    expect(css).toMatch(
      /@media \(hover:\s*hover\)\s+and\s+\(pointer:\s*fine\)[\s\S]*tbody tr:hover/,
    );
    expect(css).toContain("tbody tr:focus-within");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*\.lug-mun-controles[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*overflow-x:\s*clip/,
    );
  });
});

describe("UF com um município (DF)", () => {
  it("esconde busca e Mostrar mais", () => {
    expect(controlesListaMunicipiosVisiveis(1)).toEqual({
      busca: false,
      mostrarMais: false,
    });
    expect(controlesListaMunicipiosVisiveis(645)).toEqual({
      busca: true,
      mostrarMais: true,
    });
    expect(limiteInicialMunicipios(1)).toBe(1);
  });
});

describe("ehOrdemMunicipiosEstado", () => {
  it("reconhece ordens da UI", () => {
    expect(ehOrdemMunicipiosEstado("total")).toBe(true);
    expect(ehOrdemMunicipiosEstado("nome")).toBe(true);
    expect(ehOrdemMunicipiosEstado("xyz")).toBe(false);
  });
});

describe("linkCompararTopMunicipios", () => {
  it("null com 0 ou 1 município", () => {
    expect(linkCompararTopMunicipios([])).toBeNull();
    expect(linkCompararTopMunicipios(lista.slice(0, 1))).toBeNull();
  });
  it("com 2 municípios gera hash das 2", () => {
    expect(linkCompararTopMunicipios(lista.slice(0, 2))).toBe(
      "#/comparar?cidades=3550308,3509502",
    );
    expect(rotuloCompararTopMunicipios(2)).toBe("Comparar top 2 cidades");
  });
  it("com 3 municípios gera hash das 3", () => {
    expect(linkCompararTopMunicipios(lista.slice(0, 3))).toBe(
      "#/comparar?cidades=3550308,3509502,3518800",
    );
    expect(rotuloCompararTopMunicipios(3)).toBe("Comparar top 3 cidades");
  });
  it("com 5 municípios usa só os 3 primeiros", () => {
    expect(linkCompararTopMunicipios(lista.slice(0, 5))).toBe(
      "#/comparar?cidades=3550308,3509502,3518800",
    );
    expect(rotuloCompararTopMunicipios(5)).toBe("Comparar top 3 cidades");
  });
});

describe("atalhoCompararTopMunicipios", () => {
  it("null / oculto com 0 ou 1 linha", () => {
    expect(atalhoCompararTopMunicipios([])).toBeNull();
    expect(atalhoCompararTopMunicipios([{ codigo: "3550308" }])).toBeNull();
  });

  it("2 cidades: rótulo Comparar top 2 cidades", () => {
    expect(
      atalhoCompararTopMunicipios([
        { codigo: "3550308" },
        { codigo: "3509502" },
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3509502",
      rotulo: "Comparar top 2 cidades",
    });
  });

  it("3+: rótulo Comparar top 3 cidades e só os 3 primeiros", () => {
    expect(
      atalhoCompararTopMunicipios([
        { codigo: "3550308" },
        { codigo: "3509502" },
        { codigo: "3518800" },
        { codigo: "3549904" },
      ]),
    ).toEqual({
      href: "#/comparar?cidades=3550308,3509502,3518800",
      rotulo: "Comparar top 3 cidades",
    });
  });

  it("atualiza conforme filtro e ordenação ativos", () => {
    const filtradas = filtrarMunicipiosEstado(lista, "sao");
    const porTotal = ordenarMunicipiosEstado(filtradas, "total");
    expect(atalhoCompararTopMunicipios(porTotal)).toEqual({
      href: "#/comparar?cidades=3550308,3549904",
      rotulo: "Comparar top 2 cidades",
    });

    const porNome = ordenarMunicipiosEstado(filtradas, "nome");
    expect(atalhoCompararTopMunicipios(porNome)).toEqual({
      href: "#/comparar?cidades=3549904,3550308",
      rotulo: "Comparar top 2 cidades",
    });

    const top3 = ordenarMunicipiosEstado(lista, "total");
    expect(atalhoCompararTopMunicipios(top3)).toEqual({
      href: "#/comparar?cidades=3550308,3518800,3509502",
      rotulo: "Comparar top 3 cidades",
    });

    expect(
      atalhoCompararTopMunicipios(filtrarMunicipiosEstado(lista, "xyzzy")),
    ).toBeNull();
  });

  it("com ?com_modelo=1 na URL do território: atalho usa a ordem recebida e hashMunicipiosLugar preserva o param", () => {
    // A tabela de municípios não muda com com_modelo=1; o atalho só reflete
    // a lista filtrada/ordenada e a URL do território mantém o param.
    const preparadas = prepararMunicipiosEstado(lista, "campinas", "total");
    expect(atalhoCompararTopMunicipios(preparadas)).toBeNull(); // 1 match

    const duas = prepararMunicipiosEstado(lista, "sao", "total");
    expect(atalhoCompararTopMunicipios(duas)).toEqual({
      href: "#/comparar?cidades=3550308,3549904",
      rotulo: "Comparar top 2 cidades",
    });

    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "campinas",
        "#/estado/SP?com_modelo=1",
      ),
    ).toBe("#/estado/SP?com_modelo=1&q=campinas");
    expect(
      hashMunicipiosLugar(
        { tipo: "regiao", slug: "sul" },
        "porto",
        "#/regiao/sul?com_modelo=1",
      ),
    ).toBe("#/regiao/sul?com_modelo=1&q=porto");
  });
});

describe("sortearMunicipioTabela / botaoCidadeAleatoriaTabela", () => {
  it("null / botão oculto com 0 municípios", () => {
    expect(sortearMunicipioTabela([])).toBeNull();
    expect(botaoCidadeAleatoriaTabela([])).toBe("");
    expect(temMunicipiosParaCidadeAleatoriaTabela(0)).toBe(false);
    expect(temMunicipiosParaCidadeAleatoriaTabela(1)).toBe(true);
  });

  it("1 município: botão visível e rota #/municipio/<ibge>", () => {
    const uma = [{ codigo: "3550308" }];
    expect(sortearMunicipioTabela(uma, () => 0)).toBe(hashMunicipio("3550308"));
    expect(sortearMunicipioTabela(uma, () => 0)).toBe("#/municipio/3550308");
    const html = botaoCidadeAleatoriaTabela(uma);
    expect(html).toContain('class="copiar-link"');
    expect(html).toContain("data-est-mun-aleatoria");
    expect(html).toContain("Cidade aleatória");
    expect(html).toContain('type="button"');
  });

  it("respeita o recorte filtrado atual", () => {
    const filtradas = filtrarMunicipiosEstado(lista, "sao");
    expect(filtradas.map((x) => x.codigo).sort()).toEqual([
      "3549904",
      "3550308",
    ]);
    for (let n = 0; n < 30; n++) {
      const hash = sortearMunicipioTabela(filtradas)!;
      expect(hash.startsWith("#/municipio/")).toBe(true);
      const codigo = hash.slice("#/municipio/".length);
      expect(["3549904", "3550308"]).toContain(codigo);
      expect(hash).toBe(hashMunicipio(codigo));
    }
    expect(sortearMunicipioTabela(filtradas, () => 0)).toBe(
      hashMunicipio(filtradas[0]!.codigo),
    );
    expect(
      sortearMunicipioTabela(filtrarMunicipiosEstado(lista, "xyzzy")),
    ).toBeNull();
    expect(
      botaoCidadeAleatoriaTabela(filtrarMunicipiosEstado(lista, "xyzzy")),
    ).toBe("");
  });

  it("deduplica códigos e ignora vazios", () => {
    expect(
      codigosDistintosMunicipiosTabela([
        { codigo: " 3550308 " },
        { codigo: "3550308" },
        { codigo: "" },
        { codigo: "3509502" },
      ]),
    ).toEqual(["3550308", "3509502"]);
  });
});

describe("sortearDueloMunicipiosTabela / botaoSortearDueloMunicipiosTabela", () => {
  it("null / botão oculto com 0 ou 1 município", () => {
    expect(sortearDueloMunicipiosTabela([])).toBeNull();
    expect(sortearDueloMunicipiosTabela([{ codigo: "3550308" }])).toBeNull();
    expect(botaoSortearDueloMunicipiosTabela([])).toBe("");
    expect(botaoSortearDueloMunicipiosTabela([{ codigo: "3550308" }])).toBe("");
    expect(temMunicipiosParaDueloTabela(0)).toBe(false);
    expect(temMunicipiosParaDueloTabela(1)).toBe(false);
    expect(temMunicipiosParaDueloTabela(2)).toBe(true);
  });

  it("2 códigos IBGE sempre distintos e rota válida de #/comparar", () => {
    const linhas = [
      { codigo: "3550308" },
      { codigo: "3509502" },
      { codigo: "3518800" },
    ];
    const hash = sortearDueloMunicipiosTabela(linhas, () => 0);
    expect(hash).toBe(hashComparar(["3550308", "3509502"]));
    expect(hash).toMatch(/^#\/comparar\?cidades=\d+,\d+$/);

    for (let n = 0; n < 40; n++) {
      const h = sortearDueloMunicipiosTabela(linhas)!;
      expect(h.startsWith("#/comparar?cidades=")).toBe(true);
      const codigos = h.split("cidades=")[1]!.split(",");
      expect(codigos).toHaveLength(2);
      expect(codigos[0]).not.toBe(codigos[1]);
      expect(["3550308", "3509502", "3518800"]).toContain(codigos[0]!);
      expect(["3550308", "3509502", "3518800"]).toContain(codigos[1]!);
      expect(h).toBe(hashComparar(codigos));
    }

    expect(sortearDueloMunicipiosTabela(linhas, () => 0.9999)).toBe(
      hashComparar(["3518800", "3509502"]),
    );
    expect(sortearDueloMunicipiosTabela(linhas, () => 1)).toBe(
      hashComparar(["3518800", "3509502"]),
    );
    expect(sortearDueloMunicipiosTabela(linhas, () => -0.5)).toBe(
      hashComparar(["3550308", "3509502"]),
    );
    const seq = [2 / 3, 0];
    let k = 0;
    expect(sortearDueloMunicipiosTabela(linhas, () => seq[k++] ?? 0)).toBe(
      hashComparar(["3518800", "3550308"]),
    );
  });

  it("respeita o recorte filtrado atual", () => {
    const filtradas = filtrarMunicipiosEstado(lista, "sao");
    expect(filtradas).toHaveLength(2);
    const set = new Set(filtradas.map((x) => x.codigo));

    for (let n = 0; n < 30; n++) {
      const h = sortearDueloMunicipiosTabela(filtradas)!;
      const codigos = h.split("cidades=")[1]!.split(",");
      expect(codigos).toHaveLength(2);
      expect(codigos[0]).not.toBe(codigos[1]);
      expect(set.has(codigos[0]!)).toBe(true);
      expect(set.has(codigos[1]!)).toBe(true);
      expect(set.has("3518800")).toBe(false);
    }

    const uma = filtrarMunicipiosEstado(lista, "campinas");
    expect(uma).toHaveLength(1);
    expect(sortearDueloMunicipiosTabela(uma)).toBeNull();
    expect(botaoSortearDueloMunicipiosTabela(uma)).toBe("");
  });

  it("botão HTML com classe, data-est-mun-duelo e data-sortear-duelo", () => {
    const html = botaoSortearDueloMunicipiosTabela([
      { codigo: "3550308" },
      { codigo: "3509502" },
    ]);
    expect(html).toContain('class="copiar-link"');
    expect(html).toContain("data-est-mun-duelo");
    expect(html).toContain("data-sortear-duelo");
    expect(html).toContain("Sortear duelo");
    expect(html).toContain('type="button"');
    expect(html).toContain('aria-label="Sortear duelo entre dois municípios"');
  });

  it("página liga o clique e coloca os botões ao lado de Comparar top", () => {
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoCidadeAleatoriaTabela");
    expect(pagina).toContain("botaoSortearDueloMunicipiosTabela");
    expect(pagina).toContain("sortearMunicipioTabela");
    expect(pagina).toContain("sortearDueloMunicipiosTabela");
    expect(pagina).toContain('"[data-est-mun-aleatoria]"');
    expect(pagina).toContain('"[data-est-mun-duelo]"');
    expect(pagina).toContain("window.location.hash = hash");
    const idxCmp = pagina.indexOf("atalhoCompararTopMunicipios(filtrados)");
    const idxAleatoria = pagina.indexOf(
      "botaoCidadeAleatoriaTabela(filtrados)",
    );
    const idxDuelo = pagina.indexOf(
      "botaoSortearDueloMunicipiosTabela(filtrados)",
    );
    expect(idxCmp).toBeGreaterThan(-1);
    expect(idxAleatoria).toBeGreaterThan(idxCmp);
    expect(idxDuelo).toBeGreaterThan(idxAleatoria);
  });
});

describe("csvMunicipiosEstado", () => {
  it("UTF-8 com BOM e colunas básicas", () => {
    const csv = csvMunicipiosEstado(lista.slice(0, 2));
    expect(csv.startsWith(BOM_UTF8)).toBe(true);
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[0]).toBe(
      "posicao;codigo_ibge;municipio;uf;frota_total;populacao;por_mil_hab",
    );
    expect(linhas[1]).toBe("1;3550308;São Paulo;SP;800;1000;800,0");
    expect(linhas[2]).toBe("2;3509502;Campinas;SP;300;500;600,0");
  });
  it("população nula/zero e porMil null ficam vazios", () => {
    const csv = csvMunicipiosEstado([lista[4]!]); // Adamantina
    const linha = csv.slice(1).trimEnd().split("\r\n")[1]!;
    expect(linha).toBe("1;3500105;Adamantina;SP;50;;");
  });
  it("escaping de aspas e ponto-e-vírgula no nome", () => {
    const m = {
      codigo: "1234567",
      nome: 'Foo; "Bar"',
      uf: "PR",
      total: 10,
      populacao: 100,
      porMil: 100,
    };
    const csv = csvMunicipiosEstado([m]);
    expect(csv).toContain('"Foo; ""Bar"""');
  });
  it("com mapa de crescimento inclui a coluna", () => {
    const cresc = new Map<string, number | null>([
      ["3550308", 12.5],
      ["3509502", null],
    ]);
    const csv = csvMunicipiosEstado(lista.slice(0, 2), {
      crescimentos: cresc,
    });
    const linhas = csv.slice(1).trimEnd().split("\r\n");
    expect(linhas[0]).toContain("crescimento_2013_2026_pct");
    expect(linhas[1]).toBe("1;3550308;São Paulo;SP;800;1000;800,0;12,5");
    expect(linhas[2]).toBe("2;3509502;Campinas;SP;300;500;600,0;");
  });
  it("sem mapa de crescimento não inclui a coluna", () => {
    const csv = csvMunicipiosEstado(lista.slice(0, 1));
    expect(csv).not.toContain("crescimento_2013_2026_pct");
  });
});

describe("nomeArquivoCsvMunicipiosEstado", () => {
  it("estado", () => {
    expect(nomeArquivoCsvMunicipiosEstado({ tipo: "estado", uf: "PR" })).toBe(
      "quantos-carros-municipios-pr.csv",
    );
  });
  it("região sem e com filtro de UF", () => {
    expect(
      nomeArquivoCsvMunicipiosEstado({ tipo: "regiao", slug: "nordeste" }),
    ).toBe("quantos-carros-municipios-regiao-nordeste.csv");
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "regiao", slug: "nordeste" },
        "BA",
      ),
    ).toBe("quantos-carros-municipios-regiao-nordeste-ba.csv");
  });
  it("inclui porte no nome quando filtrado", () => {
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "estado", uf: "PR" },
        null,
        "100k-500k",
      ),
    ).toBe("quantos-carros-municipios-pr-100k-500k.csv");
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "regiao", slug: "nordeste" },
        "BA",
        "acima-500k",
      ),
    ).toBe("quantos-carros-municipios-regiao-nordeste-ba-acima-500k.csv");
    expect(
      nomeArquivoCsvMunicipiosEstado({ tipo: "estado", uf: "PR" }, null, null),
    ).toBe("quantos-carros-municipios-pr.csv");
  });
  it("inclui -favoritas quando o filtro está ativo", () => {
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "estado", uf: "SP" },
        null,
        null,
        true,
      ),
    ).toBe("quantos-carros-municipios-sp-favoritas.csv");
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "regiao", slug: "nordeste" },
        "BA",
        "acima-500k",
        true,
      ),
    ).toBe(
      "quantos-carros-municipios-regiao-nordeste-ba-acima-500k-favoritas.csv",
    );
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "estado", uf: "PR" },
        null,
        null,
        false,
      ),
    ).toBe("quantos-carros-municipios-pr.csv");
  });
  it("inclui slug da busca ?q= e combina com UF/porte/favoritas", () => {
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "estado", uf: "PR" },
        null,
        null,
        false,
        "",
      ),
    ).toBe("quantos-carros-municipios-pr.csv");
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "estado", uf: "PR" },
        null,
        null,
        false,
        "   ",
      ),
    ).toBe("quantos-carros-municipios-pr.csv");
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "estado", uf: "SP" },
        null,
        null,
        false,
        "  São José  ",
      ),
    ).toBe("quantos-carros-municipios-sp-sao-jose.csv");
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "estado", uf: "PR" },
        null,
        "100k-500k",
        true,
        "Curitiba!",
      ),
    ).toBe("quantos-carros-municipios-pr-100k-500k-favoritas-curitiba.csv");
    expect(
      nomeArquivoCsvMunicipiosEstado(
        { tipo: "regiao", slug: "nordeste" },
        "BA",
        "acima-500k",
        true,
        "Salvador",
      ),
    ).toBe(
      "quantos-carros-municipios-regiao-nordeste-ba-acima-500k-favoritas-salvador.csv",
    );
  });
});

describe("slugBuscaMunicipiosEstado", () => {
  it("slug seguro, curto e vazio sem consulta", () => {
    expect(slugBuscaMunicipiosEstado("")).toBe("");
    expect(slugBuscaMunicipiosEstado("   ")).toBe("");
    expect(slugBuscaMunicipiosEstado("campinas")).toBe("campinas");
    expect(slugBuscaMunicipiosEstado("São José!")).toBe("sao-jose");
    expect(slugBuscaMunicipiosEstado("  Porto Alegre  ")).toBe("porto-alegre");
    const longo = "a".repeat(80);
    expect(slugBuscaMunicipiosEstado(longo).length).toBeLessThanOrEqual(40);
  });
});

describe("Baixar CSV com filtro zerado (#/estado e #/regiao)", () => {
  it("0 municípios: desabilita [data-lug-mun-csv] e passa estado.texto ao nome", () => {
    expect(filtrarMunicipiosEstado(lista, "xyzzy-cidade")).toEqual([]);
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("[data-lug-mun-csv]");
    expect(pagina).toContain("csvMun.disabled = filtrados.length === 0");
    expect(pagina).toContain("estado.texto");
    expect(pagina).toContain("nomeArquivoCsvMunicipiosEstado(");
    expect(pagina).toContain("data-lug-mun-csv disabled");
  });
});

describe("resumirMunicipiosEstado", () => {
  const frotaEscopo = lista.reduce((s, x) => s + x.total, 0);

  it("lista vazia", () => {
    expect(resumirMunicipiosEstado([], frotaEscopo, lista.length)).toEqual({
      municipios: 0,
      populacao: 0,
      frota: 0,
      porMil: null,
      pctEscopo: null,
    });
  });

  it("lista completa → pctEscopo null", () => {
    const r = resumirMunicipiosEstado(lista, frotaEscopo, lista.length);
    expect(r.municipios).toBe(lista.length);
    expect(r.frota).toBe(frotaEscopo);
    // Adamantina (pop 0) não entra na soma de população.
    expect(r.populacao).toBe(1000 + 500 + 200 + 400 + 180);
    expect(r.porMil).toBeCloseTo((frotaEscopo / r.populacao) * 1000);
    expect(r.pctEscopo).toBeNull();
  });

  it("subconjunto filtrado → pctEscopo calculado", () => {
    const sub = lista.slice(0, 2); // São Paulo + Campinas
    const r = resumirMunicipiosEstado(sub, frotaEscopo, lista.length);
    expect(r.municipios).toBe(2);
    expect(r.populacao).toBe(1500);
    expect(r.frota).toBe(1100);
    expect(r.porMil).toBeCloseTo((1100 / 1500) * 1000);
    expect(r.pctEscopo).toBeCloseTo((1100 / frotaEscopo) * 100);
  });

  it("taxa agregada real, não média simples das taxas", () => {
    // Guarulhos: 400/200 = 2000 por mil; Campinas: 300/500 = 600 por mil.
    // Média simples = 1300; agregada = 700/700 = 1000.
    const sub = [lista[2]!, lista[1]!];
    const r = resumirMunicipiosEstado(sub, frotaEscopo, lista.length);
    expect(r.porMil).toBe(1000);
    const mediaSimples = (2000 + 600) / 2;
    expect(r.porMil).not.toBe(mediaSimples);
  });

  it("população zero → porMil null; frota ainda soma", () => {
    const soSemPop = [lista[4]!]; // Adamantina
    const r = resumirMunicipiosEstado(soSemPop, frotaEscopo, lista.length);
    expect(r.populacao).toBe(0);
    expect(r.frota).toBe(50);
    expect(r.porMil).toBeNull();
    expect(r.pctEscopo).toBeCloseTo((50 / frotaEscopo) * 100);
  });

  it("frotaTotalEscopo 0 → pctEscopo null mesmo com subconjunto", () => {
    const r = resumirMunicipiosEstado(lista.slice(0, 1), 0, lista.length);
    expect(r.pctEscopo).toBeNull();
  });
});

describe("busca textual na URL (#/estado e #/regiao ?q=)", () => {
  it("lê ?q= isolado, com trim e combinado com outros params", () => {
    expect(lerBuscaMunicipiosLugar("#/estado/SP")).toBe("");
    expect(lerBuscaMunicipiosLugar("#/estado/SP?q=campinas")).toBe("campinas");
    expect(lerBuscaMunicipiosLugar("#/estado/sp?q=%20campinas%20")).toBe(
      "campinas",
    );
    expect(lerBuscaMunicipiosLugar("#/estado/SP?com_modelo=1&q=campinas")).toBe(
      "campinas",
    );
    expect(lerBuscaMunicipiosLugar("#/regiao/sul?q=porto")).toBe("porto");
    expect(lerBuscaMunicipiosLugar("#/regiao/sul?q=%20porto%20alegre%20")).toBe(
      "porto alegre",
    );
    expect(lerBuscaMunicipiosLugar("#/regiao/sul?com_modelo=1&q=porto")).toBe(
      "porto",
    );
    expect(lerBuscaMunicipiosLugar("#/brasil?q=nordeste")).toBe("");
    expect(lerBuscaMunicipiosLugar("#/ranking/municipios?q=curitiba")).toBe("");
    expect(lerBuscaMunicipiosLugar("#/estado/SP?q=")).toBe("");
    expect(lerBuscaMunicipiosLugar("#/regiao/sul?q=+++")).toBe("");
    expect(ehRotaMunicipiosLugar("#/estado/SP?q=x")).toBe(true);
    expect(ehRotaMunicipiosLugar("#/regiao/sul?q=x")).toBe(true);
  });

  it("hash omite ?q= vazio e preserva demais params", () => {
    expect(hashMunicipiosLugar({ tipo: "estado", uf: "sp" })).toBe(
      "#/estado/SP",
    );
    expect(hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "   ")).toBe(
      "#/estado/SP",
    );
    expect(hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "campinas")).toBe(
      "#/estado/SP?q=campinas",
    );
    expect(hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "sao jose")).toBe(
      "#/estado/SP?q=sao%20jose",
    );
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "campinas",
        "#/estado/SP?com_modelo=1",
      ),
    ).toBe("#/estado/SP?com_modelo=1&q=campinas");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?com_modelo=1&q=campinas",
      ),
    ).toBe("#/estado/SP?com_modelo=1");
    expect(hashMunicipiosLugar({ tipo: "regiao", slug: "Sul" }, "porto")).toBe(
      "#/regiao/sul?q=porto",
    );
    expect(
      hashMunicipiosLugar(
        { tipo: "regiao", slug: "sul" },
        "porto",
        "#/regiao/sul?com_modelo=1",
      ),
    ).toBe("#/regiao/sul?com_modelo=1&q=porto");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "x",
        "#/estado/RJ?com_modelo=1",
      ),
    ).toBe("#/estado/SP?q=x");
    expect(pathMunicipiosLugar({ tipo: "regiao", slug: "centro-oeste" })).toBe(
      "#/regiao/centro-oeste",
    );
  });

  it("ida e volta: lerBusca + hash com ?q=", () => {
    for (const q of ["", "campinas", "sao jose"] as const) {
      const hash = hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, q);
      expect(lerBuscaMunicipiosLugar(hash)).toBe(q.trim());
      expect(lerRota(hash)).toEqual({ pagina: "estado", uf: "SP" });
    }
    for (const q of ["", "porto", "porto alegre"] as const) {
      const hash = hashMunicipiosLugar({ tipo: "regiao", slug: "sul" }, q);
      expect(lerBuscaMunicipiosLugar(hash)).toBe(q.trim());
      expect(lerRota(hash)).toEqual({ pagina: "regiao", slug: "sul" });
    }
  });

  it("carregamento inicial: ?q= filtra municípios do estado e da região", () => {
    const qSp = lerBuscaMunicipiosLugar("#/estado/SP?q=campinas");
    expect(qSp).toBe("campinas");
    const filtradosSp = filtrarMunicipiosEstado(lista, qSp);
    expect(filtradosSp.map((m) => m.nome)).toEqual(["Campinas"]);
    expect(
      filtrarMunicipiosEstado(lista, lerBuscaMunicipiosLugar("#/estado/SP")),
    ).toHaveLength(lista.length);

    const listaSul = [
      m("4106902", "Curitiba", 400, 400, "PR"),
      m("4314902", "Porto Alegre", 500, 500, "RS"),
      m("4205407", "Florianópolis", 200, 200, "SC"),
      m("4305108", "Porto Alegre do Sul", 10, 10, "RS"),
    ];
    const qSul = lerBuscaMunicipiosLugar("#/regiao/sul?q=porto");
    expect(qSul).toBe("porto");
    const filtradosSul = filtrarMunicipiosEstado(listaSul, qSul);
    expect(filtradosSul.map((m) => m.nome).sort()).toEqual([
      "Porto Alegre",
      "Porto Alegre do Sul",
    ]);
  });

  it("sincronizarUrlMunicipiosLugar usa replaceState e não reescreve se igual", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hashEstado = sincronizarUrlMunicipiosLugar(
      { tipo: "estado", uf: "SP" },
      "campinas",
      { hashAtual: "#/estado/SP", replaceState },
    );
    expect(hashEstado).toBe("#/estado/SP?q=campinas");
    expect(calls).toEqual(["#/estado/SP?q=campinas"]);

    calls.length = 0;
    sincronizarUrlMunicipiosLugar({ tipo: "estado", uf: "SP" }, "campinas", {
      hashAtual: "#/estado/SP?q=campinas",
      replaceState,
    });
    expect(calls).toEqual([]);

    sincronizarUrlMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", {
      hashAtual: "#/estado/SP?com_modelo=1&q=campinas",
      replaceState,
    });
    expect(calls).toEqual(["#/estado/SP?com_modelo=1"]);

    calls.length = 0;
    const hashRegiao = sincronizarUrlMunicipiosLugar(
      { tipo: "regiao", slug: "sul" },
      "porto",
      { hashAtual: "#/regiao/sul", replaceState },
    );
    expect(hashRegiao).toBe("#/regiao/sul?q=porto");
    expect(calls).toEqual(["#/regiao/sul?q=porto"]);

    sincronizarUrlMunicipiosLugar({ tipo: "regiao", slug: "sul" }, "", {
      hashAtual: "#/regiao/sul?com_modelo=1&q=porto",
      replaceState,
    });
    expect(calls).toEqual([
      "#/regiao/sul?q=porto",
      "#/regiao/sul?com_modelo=1",
    ]);
  });
});

describe("ordenação na URL (#/estado e #/regiao ?ord=)", () => {
  it("lê ?ord= válido, inválido e combinado com ?q=", () => {
    expect(lerOrdMunicipiosLugar("#/estado/SP")).toBe("total");
    expect(lerOrdMunicipiosLugar("#/estado/SP?ord=porMil")).toBe("porMil");
    expect(lerOrdMunicipiosLugar("#/estado/SP?ord=porMil-desc")).toBe("porMil");
    expect(lerOrdMunicipiosLugar("#/estado/SP?ord=nome")).toBe("nome");
    expect(lerOrdMunicipiosLugar("#/estado/SP?ord=nome-asc")).toBe("nome");
    expect(lerOrdMunicipiosLugar("#/estado/SP?ord=populacao")).toBe(
      "populacao",
    );
    expect(lerOrdMunicipiosLugar("#/estado/SP?ord=xyz")).toBe("total");
    expect(lerOrdMunicipiosLugar("#/estado/SP?ord=")).toBe("total");
    expect(lerOrdMunicipiosLugar("#/estado/SP?q=campinas&ord=nome")).toBe(
      "nome",
    );
    expect(lerOrdMunicipiosLugar("#/regiao/sul?ord=porMil")).toBe("porMil");
    expect(lerOrdMunicipiosLugar("#/regiao/sul?q=porto&ord=nome")).toBe("nome");
    expect(lerOrdMunicipiosLugar("#/brasil?ord=porMil")).toBe("total");
    expect(ehRotaMunicipiosLugar("#/estado/SP?ord=nome")).toBe(true);
    expect(ehRotaMunicipiosLugar("#/regiao/sul?ord=porMil")).toBe(true);
  });

  it("hash omite ?ord= no padrão e preserva ?q=", () => {
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP",
        "total",
      ),
    ).toBe("#/estado/SP");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP",
        "porMil",
      ),
    ).toBe("#/estado/SP?ord=porMil");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "campinas",
        "#/estado/SP",
        "nome",
      ),
    ).toBe("#/estado/SP?q=campinas&ord=nome");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "campinas",
        "#/estado/SP?ord=porMil",
      ),
    ).toBe("#/estado/SP?ord=porMil&q=campinas");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "campinas",
        "#/estado/SP?ord=porMil&q=campinas",
        "total",
      ),
    ).toBe("#/estado/SP?q=campinas");
    expect(
      hashMunicipiosLugar(
        { tipo: "regiao", slug: "sul" },
        "porto",
        "#/regiao/sul?com_modelo=1",
        "populacao",
      ),
    ).toBe("#/regiao/sul?com_modelo=1&q=porto&ord=populacao");
  });

  it("ida e volta: lerOrd + hash com ?ord= e ?q=", () => {
    for (const ord of ["total", "porMil", "populacao", "nome"] as const) {
      const hashSp = hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "",
        ord,
      );
      expect(lerOrdMunicipiosLugar(hashSp)).toBe(ord);
      expect(lerRota(hashSp)).toEqual({ pagina: "estado", uf: "SP" });

      const hashSul = hashMunicipiosLugar(
        { tipo: "regiao", slug: "sul" },
        "",
        "",
        ord,
      );
      expect(lerOrdMunicipiosLugar(hashSul)).toBe(ord);
      expect(lerRota(hashSul)).toEqual({ pagina: "regiao", slug: "sul" });
    }
    const ambos = hashMunicipiosLugar(
      { tipo: "estado", uf: "SP" },
      "campinas",
      "",
      "nome",
    );
    expect(lerBuscaMunicipiosLugar(ambos)).toBe("campinas");
    expect(lerOrdMunicipiosLugar(ambos)).toBe("nome");
  });

  it("carregamento inicial: ?ord= ordena municípios do estado e da região", () => {
    const ordSp = lerOrdMunicipiosLugar("#/estado/SP?ord=nome");
    expect(ordSp).toBe("nome");
    const ordenadosSp = prepararMunicipiosEstado(lista, "", ordSp);
    expect(ordenadosSp.map((x) => x.nome)).toEqual([
      "Adamantina",
      "Campinas",
      "Guarulhos",
      "São José dos Campos",
      "São Paulo",
      "Sorocaba",
    ]);

    const ordSul = lerOrdMunicipiosLugar("#/regiao/sul?ord=porMil");
    expect(ordSul).toBe("porMil");
    const listaSul = [
      m("4106902", "Curitiba", 400, 200, "PR"),
      m("4314902", "Porto Alegre", 500, 500, "RS"),
      m("4205407", "Florianópolis", 200, 100, "SC"),
    ];
    const ordenadosSul = prepararMunicipiosEstado(listaSul, "", ordSul);
    // porMil: Curitiba e Florianópolis 2000, Porto Alegre 1000 — empate por nome.
    expect(ordenadosSul.map((x) => x.nome)).toEqual([
      "Curitiba",
      "Florianópolis",
      "Porto Alegre",
    ]);

    expect(
      prepararMunicipiosEstado(
        lista,
        "",
        lerOrdMunicipiosLugar("#/estado/SP?ord=xyz"),
      ).map((x) => x.nome)[0],
    ).toBe("São Paulo");
  });

  it("sincronizarUrlMunicipiosLugar atualiza ?ord= e preserva ?q=", () => {
    const calls: string[] = [];
    const replaceState = (_d: unknown, _u: string, url: string) => {
      calls.push(url);
    };
    const hash = sincronizarUrlMunicipiosLugar(
      { tipo: "estado", uf: "SP" },
      "campinas",
      { hashAtual: "#/estado/SP?q=campinas", replaceState, ord: "nome" },
    );
    expect(hash).toBe("#/estado/SP?q=campinas&ord=nome");
    expect(calls).toEqual(["#/estado/SP?q=campinas&ord=nome"]);

    calls.length = 0;
    sincronizarUrlMunicipiosLugar({ tipo: "estado", uf: "SP" }, "campinas", {
      hashAtual: "#/estado/SP?q=campinas&ord=nome",
      replaceState,
      ord: "nome",
    });
    expect(calls).toEqual([]);

    sincronizarUrlMunicipiosLugar({ tipo: "estado", uf: "SP" }, "campinas", {
      hashAtual: "#/estado/SP?q=campinas&ord=nome",
      replaceState,
      ord: "total",
    });
    expect(calls).toEqual(["#/estado/SP?q=campinas"]);

    calls.length = 0;
    // Sem deps.ord: editar ?q= preserva ?ord=.
    sincronizarUrlMunicipiosLugar({ tipo: "regiao", slug: "sul" }, "porto", {
      hashAtual: "#/regiao/sul?ord=porMil",
      replaceState,
    });
    expect(calls).toEqual(["#/regiao/sul?ord=porMil&q=porto"]);
  });

  it("página lê ?ord= no carregamento e sincroniza ao ordenar", () => {
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("lerOrdMunicipiosLugar");
    expect(pagina).toContain("ord: estado.ordem");
    expect(pagina).toContain(
      "sincronizarUrlMunicipiosLugar(escopoUrl, estado.texto, {",
    );
  });
});

describe("estrela de favoritar nas tabelas (#/estado e #/regiao)", () => {
  const SP = { codigo: "3550308", nome: "São Paulo", uf: "SP" };
  const RJ = { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" };

  function armazem(inicial: Record<string, string> = {}) {
    const store = { ...inicial };
    return {
      getItem: (k: string) => (k in store ? store[k]! : null),
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: (k: string) => {
        delete store[k];
      },
    };
  }

  it("renderiza estrela favorita vs. não (aria-pressed e label contextual)", () => {
    const store = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP.codigo]),
    });
    const hSp = htmlNomeMunicipioLugar(SP, 1, { armazem: store });
    const hRj = htmlNomeMunicipioLugar(RJ, 2, {
      armazem: store,
      mostrarUf: true,
    });

    expect(hSp).toContain('data-favorito="3550308"');
    expect(hSp).toContain('data-favorito-nome="São Paulo"');
    expect(hSp).toContain('data-favorito-uf="SP"');
    expect(hSp).toContain('aria-label="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toContain('title="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toMatch(
      /data-favorito="3550308"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-favorito="3550308"/,
    );
    expect(hSp).toContain("favorito-icone-cheia");
    expect(hSp).toContain('class="sr-only"');
    expect(hSp).toContain("btn-favorito");
    expect(hSp).toContain("São Paulo");
    expect(hSp).toContain("#1");
    expect(hSp).toContain("lug-mun-capital");
    expect(hSp).not.toContain("busca-uf");

    expect(hRj).toContain('data-favorito="3304557"');
    expect(hRj).toContain('data-favorito-nome="Rio de Janeiro"');
    expect(hRj).toContain('data-favorito-uf="RJ"');
    expect(hRj).toContain('aria-label="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toContain('title="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toMatch(
      /data-favorito="3304557"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-favorito="3304557"/,
    );
    expect(hRj).toContain("favorito-icone");
    expect(hRj).not.toContain("favorito-icone-cheia");
    expect(hRj).toContain('class="busca-uf">RJ</span>');
    expect(hRj).toContain("#2");
    expect(hRj).toContain("lug-mun-capital");
  });

  it("página usa htmlNomeMunicipioLugar nas tabelas de municípios", () => {
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("htmlNomeMunicipioLugar");
    expect(pagina).toContain("mapaPosicoesAtivasMunicipios");
    expect(pagina).toContain("lug-tabela-municipios");
    expect(pagina).toContain("htmlCelulaValorMunicipioEstado");
    expect(pagina).toContain("data-lug-mun-limpar");
    const modulo = readFileSync(
      new URL("./municipios-estado.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("soIcone: true");
    expect(modulo).toContain("botaoFavorito");
    expect(modulo).toContain("htmlPosicaoOficialRanking");
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".lug-tabela-municipios tbody th .btn-favorito");
    expect(css).toContain(".lug-mun-capital");
    expect(css).toContain(".lug-mun-busca-wrap");
  });

  it("busca rápida: CSS isolado, Limpar busca e filtro por UF na região", () => {
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('import "./estado-regiao-busca.css"');
    expect(pagina).toContain('import "./estado-regiao-moderno.css"');
    expect(pagina).toContain("incluirUfNaBusca");
    expect(pagina).toContain("Filtrar município ou UF");
    expect(pagina).toContain("Limpar busca");
    expect(pagina).toContain("Nenhum município encontrado");
    expect(pagina).toContain("temTextoBusca");
    expect(pagina).toContain("botaoLimparBusca.hidden = !temTextoBusca");
    expect(pagina).not.toContain('import "./style.css"');
    const css = readFileSync(
      new URL("./estado-regiao-busca.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(".lug-mun-busca-wrap");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("@media print");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain('data-tema="escuro"');
  });

  it("alterna favorito no clique e atualiza aria-pressed/label", () => {
    const store = armazem();
    const attrs = new Map<string, string>([
      ["data-favorito", SP.codigo],
      ["data-favorito-nome", SP.nome],
      ["data-favorito-uf", SP.uf],
      ["aria-pressed", "false"],
      ["aria-label", rotuloAcessivelFavorito(false, SP.nome, SP.uf)],
      ["title", rotuloAcessivelFavorito(false, SP.nome, SP.uf)],
    ]);
    const span = { textContent: "Favoritar" };
    let iconeHtml = "vazia";
    const botao = {
      getAttribute: (n: string) => attrs.get(n) ?? null,
      setAttribute: (n: string, v: string) => {
        attrs.set(n, v);
      },
      querySelector: (sel: string) => {
        if (sel === "span") return span;
        if (sel === ".favorito-icone") {
          return {
            get className() {
              return iconeHtml === "cheia"
                ? "favorito-icone favorito-icone-cheia"
                : "favorito-icone";
            },
            set outerHTML(html: string) {
              iconeHtml = html.includes("favorito-icone-cheia")
                ? "cheia"
                : "vazia";
            },
          };
        }
        return null;
      },
      insertAdjacentHTML() {
        /* no-op */
      },
      closest(sel: string) {
        return sel === "[data-favorito]" ? botao : null;
      },
    };
    const ouvintes = new Set<EventListener>();
    const raiz = {
      addEventListener(_t: string, fn: EventListener) {
        ouvintes.add(fn);
      },
      removeEventListener(_t: string, fn: EventListener) {
        ouvintes.delete(fn);
      },
      querySelectorAll(sel: string) {
        return sel === "[data-favorito]" ? [botao] : [];
      },
    } as unknown as ParentNode;
    const aoMudar = vi.fn();
    const limpar = ligarBotoesFavorito(raiz, aoMudar, store);

    for (const fn of ouvintes) fn({ target: botao } as unknown as Event);
    expect(ehFavorito(SP.codigo, store)).toBe(true);
    expect(botao.getAttribute("aria-pressed")).toBe("true");
    expect(botao.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(botao.getAttribute("title")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(span.textContent).toBe("Favorita");
    expect(iconeHtml).toBe("cheia");
    expect(aoMudar).toHaveBeenCalledTimes(1);

    for (const fn of ouvintes) fn({ target: botao } as unknown as Event);
    expect(ehFavorito(SP.codigo, store)).toBe(false);
    expect(botao.getAttribute("aria-pressed")).toBe("false");
    expect(botao.getAttribute("aria-label")).toBe("Favoritar São Paulo (SP)");
    expect(aoMudar).toHaveBeenCalledTimes(2);

    limpar();
  });
});

describe("indicador=idade-media em #/estado/<UF>", () => {
  const meta = lerJson<MetaDim>("../public/data/dim/meta.json");
  const spDim = lerJson<UfDim>("../public/data/dim/uf/SP.json");

  it("padrão de ord alinha a ORD_RANKING_MUNICIPIOS_PADRAO (valor desc)", () => {
    expect(ORD_IDADE_MEDIA_MUNICIPIOS_LUGAR_PADRAO).toEqual({
      coluna: "valor",
      direcao: "desc",
    });
    expect(ORD_IDADE_MEDIA_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_RANKING_MUNICIPIOS_PADRAO,
    );
    expect(INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA).toBe("idade-media");
    expect(ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR).toBe(
      "Idade média da frota",
    );
  });

  it("lê indicador e direção da URL (valor-asc = mais nova; omitido/desc = mais antiga)", () => {
    expect(
      ehRotaEstadoMunicipiosLugar("#/estado/SP?indicador=idade-media"),
    ).toBe(true);
    expect(
      ehRotaEstadoMunicipiosLugar("#/regiao/sul?indicador=idade-media"),
    ).toBe(false);
    expect(lerIndicadorMunicipiosLugar("#/estado/SP")).toBeNull();
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=idade-media"),
    ).toBe("idade-media");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/MG?indicador=idade-media&ord=valor-desc",
      ),
    ).toBe("idade-media");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
      ),
    ).toBe("idade-media");
    // Região / indicador desconhecido → null (não vaza para a tabela).
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sul?indicador=idade-media"),
    ).toBeNull();
    expect(lerIndicadorMunicipiosLugar("#/estado/SP?indicador=eletricos")).toBe(
      null,
    );

    expect(
      lerDirecaoValorIdadeMediaMunicipiosLugar(
        "#/estado/SP?indicador=idade-media",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorIdadeMediaMunicipiosLugar(
        "#/estado/MG?indicador=idade-media&ord=valor-desc",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorIdadeMediaMunicipiosLugar(
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
      ),
    ).toBe("asc");
    expect(
      lerDirecaoValorIdadeMediaMunicipiosLugar(
        "#/estado/SP?indicador=idade-media&ord=valor",
      ),
    ).toBe("desc");
    // Sem indicador ativo, a direção cai no padrão (não interpreta ord=valor).
    expect(lerDirecaoValorIdadeMediaMunicipiosLugar("#/estado/SP")).toBe(
      "desc",
    );
    // ?ord=valor-asc sem indicador não vira coluna clássica.
    expect(
      lerOrdMunicipiosLugar("#/estado/SP?indicador=idade-media&ord=valor-asc"),
    ).toBe("total");
  });

  it("hash e sincronizarUrl gravam indicador=idade-media e ord=valor-*", () => {
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "#/estado/SP", {
        indicador: "idade-media",
      }),
    ).toBe("#/estado/SP?indicador=idade-media");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "sp" }, "", "", {
        indicador: "idade-media",
        direcaoValor: "asc",
      }),
    ).toBe("#/estado/SP?indicador=idade-media&ord=valor-asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "idade-media",
        direcaoValor: "desc",
      }),
    ).toBe("#/estado/MG?indicador=idade-media");
    // Sai do indicador → limpa e volta à coluna clássica.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
        { indicador: null, ord: "total" },
      ),
    ).toBe("#/estado/SP");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "campinas",
        "#/estado/SP?indicador=idade-media",
        { indicador: null, ord: "porMil" },
      ),
    ).toBe("#/estado/SP?q=campinas&ord=porMil");
    // Preserva indicador ao só atualizar ?q=.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "santos",
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
      ),
    ).toBe("#/estado/SP?indicador=idade-media&ord=valor-asc&q=santos");
    // Inverte só a direção mantendo o indicador.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=idade-media",
        { direcaoValor: "asc" },
      ),
    ).toBe("#/estado/SP?indicador=idade-media&ord=valor-asc");

    const calls: string[] = [];
    const hash = sincronizarUrlMunicipiosLugar(
      { tipo: "estado", uf: "PR" },
      "",
      {
        hashAtual: "#/estado/PR",
        replaceState: (_d, _u, url) => {
          calls.push(url);
        },
        indicador: "idade-media",
        direcaoValor: "asc",
      },
    );
    expect(hash).toBe("#/estado/PR?indicador=idade-media&ord=valor-asc");
    expect(calls).toEqual(["#/estado/PR?indicador=idade-media&ord=valor-asc"]);
  });

  it("idadeMediaPorMunicipio: mesma fórmula de idadeMediaAnos (ignora ano 0)", () => {
    const idades = idadeMediaPorMunicipio(spDim, meta);
    const anoRef = Number(meta.mes.slice(0, 4));
    expect(idades.size).toBeGreaterThan(600);
    const sp = idades.get("3550308");
    expect(sp).not.toBeNull();
    expect(sp).toBeGreaterThan(5);
    expect(sp).toBeLessThan(40);
    const dims = decodificarDimensoes(meta, spDim.municipios["3550308"]);
    expect(sp).toBe(idadeMediaAnos(dims?.anos.ano_fabricacao, anoRef));
    // Município fabricado inexistente no mapa → ausente ou null.
    expect(idades.has("0000000")).toBe(false);
  });

  it("ordenar: valor-desc = mais antiga primeiro; valor-asc = mais nova", () => {
    const idades = new Map<string, number | null>([
      ["3550308", 14.2], // São Paulo
      ["3509502", 10.1], // Campinas — mais nova
      ["3518800", 18.5], // Guarulhos — mais antiga
      ["3500105", null], // Adamantina — sem ano
    ]);
    const base = lista.filter((x) => idades.has(x.codigo));

    const antigaPrimeiro = ordenarMunicipiosPorIdadeMedia(base, idades, false);
    expect(antigaPrimeiro.map((x) => x.nome)).toEqual([
      "Guarulhos",
      "São Paulo",
      "Campinas",
      "Adamantina",
    ]);

    const novaPrimeiro = ordenarMunicipiosPorIdadeMedia(base, idades, true);
    expect(novaPrimeiro.map((x) => x.nome)).toEqual([
      "Campinas",
      "São Paulo",
      "Guarulhos",
      "Adamantina",
    ]);

    const prepDesc = prepararMunicipiosEstadoIdadeMedia(
      base,
      "",
      idades,
      false,
    );
    expect(prepDesc[0]!.nome).toBe("Guarulhos");
    const prepAsc = prepararMunicipiosEstadoIdadeMedia(
      base,
      "paulo",
      idades,
      true,
    );
    expect(prepAsc.map((x) => x.nome)).toEqual(["São Paulo"]);
  });

  it("formata idade em anos (vírgula decimal) e fallback –", () => {
    expect(formatarIdadeMediaMunicipioEstado(12.345)).toBe("12,35 anos");
    expect(formatarIdadeMediaMunicipioEstado(0)).toBe("0,00 anos");
    expect(formatarIdadeMediaMunicipioEstado(null)).toBe("–");
    expect(formatarIdadeMediaMunicipioEstado(undefined)).toBe("–");
    expect(formatarIdadeMediaMunicipioEstado(Number.NaN)).toBe("–");
  });

  it("renderiza coluna Idade média na ranking de municípios do estado", () => {
    const idades = new Map<string, number | null>([
      ["3550308", 12.4],
      ["3509502", null],
    ]);
    const linhas = [
      m("3550308", "São Paulo", 800, 1000),
      m("3509502", "Campinas", 300, 500),
    ];
    const pos = mapaPosicoesOficiaisMunicipios(linhas);
    const max = maxLiderIdadeMediaMunicipios(linhas, idades);
    expect(max).toBe(12.4);

    const cel = htmlCelulaIdadeMediaMunicipioEstado(12.4, max);
    expect(cel).toContain("12,40 anos");
    expect(cel).toContain('data-rotulo="Idade média da frota"');
    expect(cel).toContain("rm-barra-inline");

    const semAno = htmlCelulaIdadeMediaMunicipioEstado(null, max);
    expect(semAno).toContain("–");
    expect(semAno).not.toContain("rm-barra-inline");

    const html = htmlLinhasMunicipiosEstadoIdadeMedia(
      linhas,
      pos,
      idades,
      max,
      false,
    );
    expect(html).toContain("São Paulo");
    expect(html).toContain("12,40 anos");
    expect(html).toContain("Campinas");
    expect(html).toMatch(/data-rotulo="Idade média da frota"[^>]*>–</);
    // Cartão mobile: indicador e Frota total com rótulos próprios (não misturar).
    expect(html).toContain(
      `data-rotulo="${ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain('data-rotulo="Frota total">800<');
    expect(html).toContain('data-rotulo="Por 1.000 hab."');
    expect(html).toContain('data-rotulo="População"');
    expect(html).toContain('href="#/municipio/');
    // Ordem das células: indicador → frota → por mil → população.
    const idxIdade = html.indexOf('data-rotulo="Idade média da frota"');
    const idxFrota = html.indexOf('data-rotulo="Frota total"');
    expect(idxIdade).toBeGreaterThan(-1);
    expect(idxFrota).toBeGreaterThan(idxIdade);

    const opcoesEstado = opcoesSeletorOrdemMunicipiosEstado(true);
    expect(opcoesEstado.map((o) => o.valor)).toContain("idade-media");
    expect(opcoesEstado.find((o) => o.valor === "idade-media")?.rotulo).toBe(
      "Idade média da frota",
    );
    expect(opcoesEstado[0]!.valor).toBe("total");
    expect(opcoesEstado[1]!.valor).toBe("eletricos-pct");
    expect(opcoesEstado[2]!.valor).toBe("diesel-pct");
    expect(opcoesEstado[3]!.valor).toBe("flex-pct");
    expect(opcoesEstado[4]!.valor).toBe("gasolina-pct");
    expect(opcoesEstado[5]!.valor).toBe("idade-media");
    expect(
      opcoesSeletorOrdemMunicipiosEstado(false).map((o) => o.valor),
    ).not.toContain("idade-media");
  });

  it("aria-sort: só a coluna do indicador ativo (idade-media) carrega direção", () => {
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "desc")).toBe(
      "descending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "asc")).toBe(
      "ascending",
    );
    for (const col of ["nome", "total", "porMil", "populacao"] as const) {
      expect(ariaSortMunicipiosEstadoComIndicador(col, "desc")).toBe("none");
      expect(ariaSortMunicipiosEstadoComIndicador(col, "asc")).toBe("none");
    }
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("ariaSortMunicipiosEstadoComIndicador");
    // Indicador ativo: colunas clássicas com atual=null (não "nome").
    expect(pagina).toContain('botaoOrdemMun("nome", null, "Município", false)');
    expect(pagina).toContain('botaoOrdemMun("total", null, "Frota total")');
    expect(pagina).not.toContain('const ordemInativa = "nome"');
  });

  it("ida e volta URL ↔ estado: SP valor-asc e MG padrão (desc)", () => {
    const sp = "#/estado/SP?indicador=idade-media&ord=valor-asc";
    expect(lerIndicadorMunicipiosLugar(sp)).toBe("idade-media");
    expect(lerDirecaoValorIdadeMediaMunicipiosLugar(sp)).toBe("asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "", {
        indicador: "idade-media",
        direcaoValor: "asc",
      }),
    ).toBe(sp);

    const mg = "#/estado/MG?indicador=idade-media";
    expect(lerIndicadorMunicipiosLugar(mg)).toBe("idade-media");
    expect(lerDirecaoValorIdadeMediaMunicipiosLugar(mg)).toBe("desc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "idade-media",
        direcaoValor: "desc",
      }),
    ).toBe(mg);
  });
});

describe("indicador=eletricos-pct em #/estado/<UF>", () => {
  const meta = lerJson<MetaDim>("../public/data/dim/meta.json");
  const spDim = lerJson<UfDim>("../public/data/dim/uf/SP.json");

  it("padrão de ord alinha a ORD_RANKING_MUNICIPIOS_PADRAO (valor desc)", () => {
    expect(ORD_ELETRICOS_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual({
      coluna: "valor",
      direcao: "desc",
    });
    expect(ORD_ELETRICOS_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_RANKING_MUNICIPIOS_PADRAO,
    );
    expect(ORD_ELETRICOS_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_IDADE_MEDIA_MUNICIPIOS_LUGAR_PADRAO,
    );
    expect(INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT).toBe("eletricos-pct");
    expect(ROTULO_INDICADOR_ELETRICOS_PCT_MUNICIPIOS_LUGAR).toBe(
      "Elétricos (%)",
    );
    expect(ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR).toBe(
      "% de elétricos e híbridos",
    );
  });

  it("lê indicador e direção da URL (valor-desc = maior %; valor-asc = menor %)", () => {
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=eletricos-pct"),
    ).toBe("eletricos-pct");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/MG?indicador=eletricos-pct&ord=valor-desc",
      ),
    ).toBe("eletricos-pct");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
      ),
    ).toBe("eletricos-pct");
    // Região / slug incompleto → null.
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sul?indicador=eletricos-pct"),
    ).toBeNull();
    expect(lerIndicadorMunicipiosLugar("#/estado/SP?indicador=eletricos")).toBe(
      null,
    );

    expect(
      lerDirecaoValorEletricosPctMunicipiosLugar(
        "#/estado/SP?indicador=eletricos-pct",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorEletricosPctMunicipiosLugar(
        "#/estado/MG?indicador=eletricos-pct&ord=valor-desc",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorEletricosPctMunicipiosLugar(
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
      ),
    ).toBe("asc");
    expect(
      lerOrdMunicipiosLugar(
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
      ),
    ).toBe("total");
  });

  it("hash e sincronizarUrl gravam indicador=eletricos-pct e ord=valor-*", () => {
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "#/estado/SP", {
        indicador: "eletricos-pct",
      }),
    ).toBe("#/estado/SP?indicador=eletricos-pct");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "sp" }, "", "", {
        indicador: "eletricos-pct",
        direcaoValor: "asc",
      }),
    ).toBe("#/estado/SP?indicador=eletricos-pct&ord=valor-asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "eletricos-pct",
        direcaoValor: "desc",
      }),
    ).toBe("#/estado/MG?indicador=eletricos-pct");
    // Sai do indicador → limpa e volta à coluna clássica.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
        { indicador: null, ord: "total" },
      ),
    ).toBe("#/estado/SP");
    // Preserva indicador ao só atualizar ?q=.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "santos",
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
      ),
    ).toBe("#/estado/SP?indicador=eletricos-pct&ord=valor-asc&q=santos");
    // Inverte só a direção mantendo o indicador.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=eletricos-pct",
        { direcaoValor: "asc" },
      ),
    ).toBe("#/estado/SP?indicador=eletricos-pct&ord=valor-asc");
    // Troca idade-media → eletricos-pct.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=idade-media&ord=valor-asc",
        { indicador: "eletricos-pct", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=eletricos-pct");

    const calls: string[] = [];
    const hash = sincronizarUrlMunicipiosLugar(
      { tipo: "estado", uf: "PR" },
      "",
      {
        hashAtual: "#/estado/PR",
        replaceState: (_d, _u, url) => {
          calls.push(url);
        },
        indicador: "eletricos-pct",
        direcaoValor: "asc",
      },
    );
    expect(hash).toBe("#/estado/PR?indicador=eletricos-pct&ord=valor-asc");
    expect(calls).toEqual([
      "#/estado/PR?indicador=eletricos-pct&ord=valor-asc",
    ]);
  });

  it("eletricosPctPorMunicipio: SLUGS_ELETRICOS / total combustível * 100", () => {
    const pcts = eletricosPctPorMunicipio(spDim, meta);
    expect(pcts.size).toBeGreaterThan(600);
    const dims = decodificarDimensoes(meta, spDim.municipios["3550308"]);
    const comb = dims!.categorias.combustivel!;
    const total = soma(comb.values());
    let eletricos = 0;
    for (const slug of SLUGS_ELETRICOS) {
      expect(comb.has(slug)).toBe(true);
      eletricos += comb.get(slug) ?? 0;
    }
    const esperado = (eletricos / total) * 100;
    expect(pcts.get("3550308")).toBe(esperado);
    expect(esperado).toBeGreaterThan(0);
    expect(esperado).toBeLessThan(20);
    expect(pcts.has("0000000")).toBe(false);
  });

  it("ordenar: valor-desc = maior % primeiro; valor-asc = menor %", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 2.45], // São Paulo
      ["3509502", 4.1], // Campinas — maior %
      ["3518800", 1.2], // Guarulhos — menor %
      ["3500105", null], // Adamantina — sem dado
    ]);
    const base = lista.filter((x) => pcts.has(x.codigo));

    const maiorPrimeiro = ordenarMunicipiosPorEletricosPct(base, pcts, false);
    expect(maiorPrimeiro.map((x) => x.nome)).toEqual([
      "Campinas",
      "São Paulo",
      "Guarulhos",
      "Adamantina",
    ]);

    const menorPrimeiro = ordenarMunicipiosPorEletricosPct(base, pcts, true);
    expect(menorPrimeiro.map((x) => x.nome)).toEqual([
      "Guarulhos",
      "São Paulo",
      "Campinas",
      "Adamantina",
    ]);

    const prepDesc = prepararMunicipiosEstadoEletricosPct(
      base,
      "",
      pcts,
      false,
    );
    expect(prepDesc[0]!.nome).toBe("Campinas");
    const prepAsc = prepararMunicipiosEstadoEletricosPct(
      base,
      "paulo",
      pcts,
      true,
    );
    expect(prepAsc.map((x) => x.nome)).toEqual(["São Paulo"]);
  });

  it("formata % em pt-BR (2 casas, piso < 0,01%) e fallback –", () => {
    expect(formatarEletricosPctMunicipioEstado(2.45)).toBe("2,45%");
    expect(formatarEletricosPctMunicipioEstado(0)).toBe("0,00%");
    expect(formatarEletricosPctMunicipioEstado(0.004)).toBe("< 0,01%");
    expect(formatarEletricosPctMunicipioEstado(0.01)).toBe("0,01%");
    expect(formatarEletricosPctMunicipioEstado(null)).toBe("–");
    expect(formatarEletricosPctMunicipioEstado(undefined)).toBe("–");
    expect(formatarEletricosPctMunicipioEstado(Number.NaN)).toBe("–");
  });

  it("renderiza coluna % de elétricos e híbridos na tabela do estado", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 2.45],
      ["3509502", null],
    ]);
    const linhas = [
      m("3550308", "São Paulo", 800, 1000),
      m("3509502", "Campinas", 300, 500),
    ];
    const pos = mapaPosicoesOficiaisMunicipios(linhas);
    const max = maxLiderEletricosPctMunicipios(linhas, pcts);
    expect(max).toBe(2.45);

    const cel = htmlCelulaEletricosPctMunicipioEstado(2.45, max);
    expect(cel).toContain("2,45%");
    expect(cel).toContain('data-rotulo="% de elétricos e híbridos"');
    expect(cel).toContain("rm-barra-inline");

    const sem = htmlCelulaEletricosPctMunicipioEstado(null, max);
    expect(sem).toContain("–");
    expect(sem).not.toContain("rm-barra-inline");

    const html = htmlLinhasMunicipiosEstadoEletricosPct(
      linhas,
      pos,
      pcts,
      max,
      false,
    );
    expect(html).toContain("São Paulo");
    expect(html).toContain("2,45%");
    expect(html).toContain("Campinas");
    expect(html).toMatch(/data-rotulo="% de elétricos e híbridos"[^>]*>–</);
    // Cartão mobile: % elétricos e Frota total com rótulos próprios.
    expect(html).toContain(
      `data-rotulo="${ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain(
      `data-rotulo="${ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain('data-rotulo="Frota total">800<');
    expect(html).toContain('data-rotulo="Por 1.000 hab."');
    expect(html).toContain('data-rotulo="População"');
    expect(html).toContain('href="#/municipio/');
    const idxPct = html.indexOf('data-rotulo="% de elétricos e híbridos"');
    const idxFrota = html.indexOf('data-rotulo="Frota total"');
    expect(idxPct).toBeGreaterThan(-1);
    expect(idxFrota).toBeGreaterThan(idxPct);

    const opcoesEstado = opcoesSeletorOrdemMunicipiosEstado(true);
    expect(opcoesEstado.map((o) => o.valor)).toContain("eletricos-pct");
    expect(opcoesEstado.find((o) => o.valor === "eletricos-pct")?.rotulo).toBe(
      "Elétricos (%)",
    );
    expect(opcoesEstado[0]!.valor).toBe("total");
    expect(opcoesEstado[1]!.valor).toBe("eletricos-pct");
    expect(
      opcoesSeletorOrdemMunicipiosEstado(false).map((o) => o.valor),
    ).not.toContain("eletricos-pct");
  });

  it("aria-sort: só a coluna eletricos-pct carrega direção (clássicas none)", () => {
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "desc")).toBe(
      "descending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "asc")).toBe(
      "ascending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("nome", "asc")).toBe("none");
    expect(ariaSortMunicipiosEstadoComIndicador("total", "desc")).toBe("none");
  });

  it("coexiste com idade-media e não vaza para #/regiao", () => {
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=eletricos-pct"),
    ).toBe("eletricos-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=idade-media"),
    ).toBe("idade-media");
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sudeste?indicador=eletricos-pct"),
    ).toBeNull();
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sudeste?indicador=idade-media"),
    ).toBeNull();
    expect(ehRotaEstadoMunicipiosLugar("#/regiao/sul")).toBe(false);

    // Troca eletricos-pct → idade-media na URL.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
        { indicador: "idade-media", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=idade-media");

    const sp = "#/estado/SP?indicador=eletricos-pct&ord=valor-asc";
    expect(lerIndicadorMunicipiosLugar(sp)).toBe("eletricos-pct");
    expect(lerDirecaoValorEletricosPctMunicipiosLugar(sp)).toBe("asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "", {
        indicador: "eletricos-pct",
        direcaoValor: "asc",
      }),
    ).toBe(sp);

    const mg = "#/estado/MG?indicador=eletricos-pct";
    expect(lerIndicadorMunicipiosLugar(mg)).toBe("eletricos-pct");
    expect(lerDirecaoValorEletricosPctMunicipiosLugar(mg)).toBe("desc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "eletricos-pct",
        direcaoValor: "desc",
      }),
    ).toBe(mg);
  });
});

describe("indicador=diesel-pct em #/estado/<UF>", () => {
  const meta = lerJson<MetaDim>("../public/data/dim/meta.json");
  const spDim = lerJson<UfDim>("../public/data/dim/uf/SP.json");

  it("padrão de ord alinha a ORD_RANKING_MUNICIPIOS_PADRAO (valor desc)", () => {
    expect(ORD_DIESEL_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual({
      coluna: "valor",
      direcao: "desc",
    });
    expect(ORD_DIESEL_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_RANKING_MUNICIPIOS_PADRAO,
    );
    expect(ORD_DIESEL_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_ELETRICOS_PCT_MUNICIPIOS_LUGAR_PADRAO,
    );
    expect(INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT).toBe("diesel-pct");
    expect(ROTULO_INDICADOR_DIESEL_PCT_MUNICIPIOS_LUGAR).toBe("Diesel (%)");
    expect(ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR).toBe("% de diesel");
    expect(SLUGS_DIESEL).toEqual(["diesel"]);
  });

  it("lê indicador e direção da URL (valor-desc = maior %; valor-asc = menor %)", () => {
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=diesel-pct"),
    ).toBe("diesel-pct");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/MG?indicador=diesel-pct&ord=valor-desc",
      ),
    ).toBe("diesel-pct");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/SP?indicador=diesel-pct&ord=valor-asc",
      ),
    ).toBe("diesel-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sul?indicador=diesel-pct"),
    ).toBeNull();
    expect(lerIndicadorMunicipiosLugar("#/estado/SP?indicador=diesel")).toBe(
      null,
    );

    expect(
      lerDirecaoValorDieselPctMunicipiosLugar(
        "#/estado/SP?indicador=diesel-pct",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorDieselPctMunicipiosLugar(
        "#/estado/MG?indicador=diesel-pct&ord=valor-desc",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorDieselPctMunicipiosLugar(
        "#/estado/SP?indicador=diesel-pct&ord=valor-asc",
      ),
    ).toBe("asc");
    expect(
      lerOrdMunicipiosLugar("#/estado/SP?indicador=diesel-pct&ord=valor-asc"),
    ).toBe("total");
  });

  it("hash e sincronizarUrl gravam indicador=diesel-pct e ord=valor-*", () => {
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "#/estado/SP", {
        indicador: "diesel-pct",
      }),
    ).toBe("#/estado/SP?indicador=diesel-pct");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "sp" }, "", "", {
        indicador: "diesel-pct",
        direcaoValor: "asc",
      }),
    ).toBe("#/estado/SP?indicador=diesel-pct&ord=valor-asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "diesel-pct",
        direcaoValor: "desc",
      }),
    ).toBe("#/estado/MG?indicador=diesel-pct");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=diesel-pct&ord=valor-asc",
        { indicador: null, ord: "total" },
      ),
    ).toBe("#/estado/SP");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "santos",
        "#/estado/SP?indicador=diesel-pct&ord=valor-asc",
      ),
    ).toBe("#/estado/SP?indicador=diesel-pct&ord=valor-asc&q=santos");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=diesel-pct",
        { direcaoValor: "asc" },
      ),
    ).toBe("#/estado/SP?indicador=diesel-pct&ord=valor-asc");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
        { indicador: "diesel-pct", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=diesel-pct");

    const calls: string[] = [];
    const hash = sincronizarUrlMunicipiosLugar(
      { tipo: "estado", uf: "PR" },
      "",
      {
        hashAtual: "#/estado/PR",
        replaceState: (_d, _u, url) => {
          calls.push(url);
        },
        indicador: "diesel-pct",
        direcaoValor: "asc",
      },
    );
    expect(hash).toBe("#/estado/PR?indicador=diesel-pct&ord=valor-asc");
    expect(calls).toEqual(["#/estado/PR?indicador=diesel-pct&ord=valor-asc"]);
  });

  it("dieselPctPorMunicipio: SLUGS_DIESEL / total combustível * 100", () => {
    const pcts = dieselPctPorMunicipio(spDim, meta);
    expect(pcts.size).toBeGreaterThan(600);
    const dims = decodificarDimensoes(meta, spDim.municipios["3550308"]);
    const comb = dims!.categorias.combustivel!;
    const total = soma(comb.values());
    let diesel = 0;
    for (const slug of SLUGS_DIESEL) {
      expect(comb.has(slug)).toBe(true);
      diesel += comb.get(slug) ?? 0;
    }
    const esperado = (diesel / total) * 100;
    expect(pcts.get("3550308")).toBe(esperado);
    expect(esperado).toBeGreaterThan(0);
    expect(esperado).toBeLessThan(80);
    expect(pcts.has("0000000")).toBe(false);
  });

  it("ordenar: valor-desc = maior % primeiro; valor-asc = menor %", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 12.3], // São Paulo
      ["3509502", 28.5], // Campinas — maior %
      ["3518800", 5.1], // Guarulhos — menor %
      ["3500105", null], // Adamantina — sem dado
    ]);
    const base = lista.filter((x) => pcts.has(x.codigo));

    const maiorPrimeiro = ordenarMunicipiosPorDieselPct(base, pcts, false);
    expect(maiorPrimeiro.map((x) => x.nome)).toEqual([
      "Campinas",
      "São Paulo",
      "Guarulhos",
      "Adamantina",
    ]);

    const menorPrimeiro = ordenarMunicipiosPorDieselPct(base, pcts, true);
    expect(menorPrimeiro.map((x) => x.nome)).toEqual([
      "Guarulhos",
      "São Paulo",
      "Campinas",
      "Adamantina",
    ]);

    const prepDesc = prepararMunicipiosEstadoDieselPct(base, "", pcts, false);
    expect(prepDesc[0]!.nome).toBe("Campinas");
    const prepAsc = prepararMunicipiosEstadoDieselPct(
      base,
      "paulo",
      pcts,
      true,
    );
    expect(prepAsc.map((x) => x.nome)).toEqual(["São Paulo"]);
  });

  it("formata % em pt-BR (2 casas, piso < 0,01%) e fallback –", () => {
    expect(formatarDieselPctMunicipioEstado(12.34)).toBe("12,34%");
    expect(formatarDieselPctMunicipioEstado(0)).toBe("0,00%");
    expect(formatarDieselPctMunicipioEstado(0.004)).toBe("< 0,01%");
    expect(formatarDieselPctMunicipioEstado(0.01)).toBe("0,01%");
    expect(formatarDieselPctMunicipioEstado(null)).toBe("–");
    expect(formatarDieselPctMunicipioEstado(undefined)).toBe("–");
    expect(formatarDieselPctMunicipioEstado(Number.NaN)).toBe("–");
  });

  it("renderiza coluna % de diesel na tabela do estado (rótulo mobile)", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 12.34],
      ["3509502", null],
    ]);
    const linhas = [
      m("3550308", "São Paulo", 800, 1000),
      m("3509502", "Campinas", 300, 500),
    ];
    const pos = mapaPosicoesOficiaisMunicipios(linhas);
    const max = maxLiderDieselPctMunicipios(linhas, pcts);
    expect(max).toBe(12.34);

    const cel = htmlCelulaDieselPctMunicipioEstado(12.34, max);
    expect(cel).toContain("12,34%");
    expect(cel).toContain('data-rotulo="% de diesel"');
    expect(cel).toContain("rm-barra-inline");

    const sem = htmlCelulaDieselPctMunicipioEstado(null, max);
    expect(sem).toContain("–");
    expect(sem).not.toContain("rm-barra-inline");

    const html = htmlLinhasMunicipiosEstadoDieselPct(
      linhas,
      pos,
      pcts,
      max,
      false,
    );
    expect(html).toContain("São Paulo");
    expect(html).toContain("12,34%");
    expect(html).toContain("Campinas");
    expect(html).toMatch(/data-rotulo="% de diesel"[^>]*>–</);
    expect(html).toContain(
      `data-rotulo="${ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain(
      `data-rotulo="${ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain('data-rotulo="Frota total">800<');
    expect(html).toContain('data-rotulo="Por 1.000 hab."');
    expect(html).toContain('data-rotulo="População"');
    expect(html).toContain('href="#/municipio/');
    const idxPct = html.indexOf('data-rotulo="% de diesel"');
    const idxFrota = html.indexOf('data-rotulo="Frota total"');
    expect(idxPct).toBeGreaterThan(-1);
    expect(idxFrota).toBeGreaterThan(idxPct);

    const opcoesEstado = opcoesSeletorOrdemMunicipiosEstado(true);
    expect(opcoesEstado.map((o) => o.valor)).toContain("diesel-pct");
    expect(opcoesEstado.find((o) => o.valor === "diesel-pct")?.rotulo).toBe(
      "Diesel (%)",
    );
    expect(opcoesEstado[0]!.valor).toBe("total");
    expect(opcoesEstado[1]!.valor).toBe("eletricos-pct");
    expect(opcoesEstado[2]!.valor).toBe("diesel-pct");
    expect(opcoesEstado[3]!.valor).toBe("flex-pct");
    expect(opcoesEstado[4]!.valor).toBe("gasolina-pct");
    expect(
      opcoesSeletorOrdemMunicipiosEstado(false).map((o) => o.valor),
    ).not.toContain("diesel-pct");
  });

  it("aria-sort: só a coluna diesel-pct carrega direção (clássicas none)", () => {
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "desc")).toBe(
      "descending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "asc")).toBe(
      "ascending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("nome", "asc")).toBe("none");
    expect(ariaSortMunicipiosEstadoComIndicador("total", "desc")).toBe("none");
  });

  it("coexiste com eletricos-pct / idade-media e não vaza para #/regiao", () => {
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=diesel-pct"),
    ).toBe("diesel-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=eletricos-pct"),
    ).toBe("eletricos-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=idade-media"),
    ).toBe("idade-media");
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sudeste?indicador=diesel-pct"),
    ).toBeNull();

    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=diesel-pct&ord=valor-asc",
        { indicador: "idade-media", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=idade-media");

    const sp = "#/estado/SP?indicador=diesel-pct&ord=valor-asc";
    expect(lerIndicadorMunicipiosLugar(sp)).toBe("diesel-pct");
    expect(lerDirecaoValorDieselPctMunicipiosLugar(sp)).toBe("asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "", {
        indicador: "diesel-pct",
        direcaoValor: "asc",
      }),
    ).toBe(sp);

    const mg = "#/estado/MG?indicador=diesel-pct";
    expect(lerIndicadorMunicipiosLugar(mg)).toBe("diesel-pct");
    expect(lerDirecaoValorDieselPctMunicipiosLugar(mg)).toBe("desc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "diesel-pct",
        direcaoValor: "desc",
      }),
    ).toBe(mg);
  });
});

describe("indicador=flex-pct em #/estado/<UF>", () => {
  const meta = lerJson<MetaDim>("../public/data/dim/meta.json");
  const spDim = lerJson<UfDim>("../public/data/dim/uf/SP.json");

  it("padrão de ord alinha a ORD_RANKING_MUNICIPIOS_PADRAO (valor desc)", () => {
    expect(ORD_FLEX_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual({
      coluna: "valor",
      direcao: "desc",
    });
    expect(ORD_FLEX_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_RANKING_MUNICIPIOS_PADRAO,
    );
    expect(ORD_FLEX_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_DIESEL_PCT_MUNICIPIOS_LUGAR_PADRAO,
    );
    expect(INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT).toBe("flex-pct");
    expect(ROTULO_INDICADOR_FLEX_PCT_MUNICIPIOS_LUGAR).toBe("Flex (%)");
    expect(ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR).toBe("% de flex");
    expect(SLUGS_FLEX).toEqual(["alcool-gasolina"]);
  });

  it("lê indicador e direção da URL (valor-desc = maior %; valor-asc = menor %)", () => {
    expect(lerIndicadorMunicipiosLugar("#/estado/SP?indicador=flex-pct")).toBe(
      "flex-pct",
    );
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/MG?indicador=flex-pct&ord=valor-desc",
      ),
    ).toBe("flex-pct");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/SP?indicador=flex-pct&ord=valor-asc",
      ),
    ).toBe("flex-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sul?indicador=flex-pct"),
    ).toBeNull();
    expect(lerIndicadorMunicipiosLugar("#/estado/SP?indicador=flex")).toBe(
      null,
    );

    expect(
      lerDirecaoValorFlexPctMunicipiosLugar("#/estado/SP?indicador=flex-pct"),
    ).toBe("desc");
    expect(
      lerDirecaoValorFlexPctMunicipiosLugar(
        "#/estado/MG?indicador=flex-pct&ord=valor-desc",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorFlexPctMunicipiosLugar(
        "#/estado/SP?indicador=flex-pct&ord=valor-asc",
      ),
    ).toBe("asc");
    expect(
      lerOrdMunicipiosLugar("#/estado/SP?indicador=flex-pct&ord=valor-asc"),
    ).toBe("total");
  });

  it("hash e sincronizarUrl gravam indicador=flex-pct e ord=valor-*", () => {
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "#/estado/SP", {
        indicador: "flex-pct",
      }),
    ).toBe("#/estado/SP?indicador=flex-pct");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "sp" }, "", "", {
        indicador: "flex-pct",
        direcaoValor: "asc",
      }),
    ).toBe("#/estado/SP?indicador=flex-pct&ord=valor-asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "flex-pct",
        direcaoValor: "desc",
      }),
    ).toBe("#/estado/MG?indicador=flex-pct");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=flex-pct&ord=valor-asc",
        { indicador: null, ord: "total" },
      ),
    ).toBe("#/estado/SP");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "santos",
        "#/estado/SP?indicador=flex-pct&ord=valor-asc",
      ),
    ).toBe("#/estado/SP?indicador=flex-pct&ord=valor-asc&q=santos");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=flex-pct",
        { direcaoValor: "asc" },
      ),
    ).toBe("#/estado/SP?indicador=flex-pct&ord=valor-asc");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=diesel-pct&ord=valor-asc",
        { indicador: "flex-pct", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=flex-pct");

    const calls: string[] = [];
    const hash = sincronizarUrlMunicipiosLugar(
      { tipo: "estado", uf: "PR" },
      "",
      {
        hashAtual: "#/estado/PR",
        replaceState: (_d, _u, url) => {
          calls.push(url);
        },
        indicador: "flex-pct",
        direcaoValor: "asc",
      },
    );
    expect(hash).toBe("#/estado/PR?indicador=flex-pct&ord=valor-asc");
    expect(calls).toEqual(["#/estado/PR?indicador=flex-pct&ord=valor-asc"]);
  });

  it("flexPctPorMunicipio: SLUGS_FLEX / total combustível * 100", () => {
    const pcts = flexPctPorMunicipio(spDim, meta);
    expect(pcts.size).toBeGreaterThan(600);
    const dims = decodificarDimensoes(meta, spDim.municipios["3550308"]);
    const comb = dims!.categorias.combustivel!;
    const total = soma(comb.values());
    let flex = 0;
    for (const slug of SLUGS_FLEX) {
      expect(comb.has(slug)).toBe(true);
      flex += comb.get(slug) ?? 0;
    }
    const esperado = (flex / total) * 100;
    expect(pcts.get("3550308")).toBe(esperado);
    expect(esperado).toBeGreaterThan(0);
    expect(esperado).toBeLessThan(100);
    expect(pcts.has("0000000")).toBe(false);
  });

  it("ordenar: valor-desc = maior % primeiro; valor-asc = menor %", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 72.3], // São Paulo
      ["3509502", 88.5], // Campinas — maior %
      ["3518800", 55.1], // Guarulhos — menor %
      ["3500105", null], // Adamantina — sem dado
    ]);
    const base = lista.filter((x) => pcts.has(x.codigo));

    const maiorPrimeiro = ordenarMunicipiosPorFlexPct(base, pcts, false);
    expect(maiorPrimeiro.map((x) => x.nome)).toEqual([
      "Campinas",
      "São Paulo",
      "Guarulhos",
      "Adamantina",
    ]);

    const menorPrimeiro = ordenarMunicipiosPorFlexPct(base, pcts, true);
    expect(menorPrimeiro.map((x) => x.nome)).toEqual([
      "Guarulhos",
      "São Paulo",
      "Campinas",
      "Adamantina",
    ]);

    const prepDesc = prepararMunicipiosEstadoFlexPct(base, "", pcts, false);
    expect(prepDesc[0]!.nome).toBe("Campinas");
    const prepAsc = prepararMunicipiosEstadoFlexPct(base, "paulo", pcts, true);
    expect(prepAsc.map((x) => x.nome)).toEqual(["São Paulo"]);
  });

  it("formata % em pt-BR (2 casas, piso < 0,01%) e fallback –", () => {
    expect(formatarFlexPctMunicipioEstado(72.34)).toBe("72,34%");
    expect(formatarFlexPctMunicipioEstado(0)).toBe("0,00%");
    expect(formatarFlexPctMunicipioEstado(0.004)).toBe("< 0,01%");
    expect(formatarFlexPctMunicipioEstado(0.01)).toBe("0,01%");
    expect(formatarFlexPctMunicipioEstado(null)).toBe("–");
    expect(formatarFlexPctMunicipioEstado(undefined)).toBe("–");
    expect(formatarFlexPctMunicipioEstado(Number.NaN)).toBe("–");
  });

  it("renderiza coluna % de flex na tabela do estado (rótulo mobile)", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 72.34],
      ["3509502", null],
    ]);
    const linhas = [
      m("3550308", "São Paulo", 800, 1000),
      m("3509502", "Campinas", 300, 500),
    ];
    const pos = mapaPosicoesOficiaisMunicipios(linhas);
    const max = maxLiderFlexPctMunicipios(linhas, pcts);
    expect(max).toBe(72.34);

    const cel = htmlCelulaFlexPctMunicipioEstado(72.34, max);
    expect(cel).toContain("72,34%");
    expect(cel).toContain('data-rotulo="% de flex"');
    expect(cel).toContain("rm-barra-inline");

    const sem = htmlCelulaFlexPctMunicipioEstado(null, max);
    expect(sem).toContain("–");
    expect(sem).not.toContain("rm-barra-inline");

    const html = htmlLinhasMunicipiosEstadoFlexPct(
      linhas,
      pos,
      pcts,
      max,
      false,
    );
    expect(html).toContain("São Paulo");
    expect(html).toContain("72,34%");
    expect(html).toContain("Campinas");
    expect(html).toMatch(/data-rotulo="% de flex"[^>]*>–</);
    expect(html).toContain(
      `data-rotulo="${ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain(
      `data-rotulo="${ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain('data-rotulo="Frota total">800<');
    expect(html).toContain('data-rotulo="Por 1.000 hab."');
    expect(html).toContain('data-rotulo="População"');
    expect(html).toContain('href="#/municipio/');
    const idxPct = html.indexOf('data-rotulo="% de flex"');
    const idxFrota = html.indexOf('data-rotulo="Frota total"');
    expect(idxPct).toBeGreaterThan(-1);
    expect(idxFrota).toBeGreaterThan(idxPct);

    const opcoesEstado = opcoesSeletorOrdemMunicipiosEstado(true);
    expect(opcoesEstado.map((o) => o.valor)).toContain("flex-pct");
    expect(opcoesEstado.find((o) => o.valor === "flex-pct")?.rotulo).toBe(
      "Flex (%)",
    );
    expect(opcoesEstado[0]!.valor).toBe("total");
    expect(opcoesEstado[1]!.valor).toBe("eletricos-pct");
    expect(opcoesEstado[2]!.valor).toBe("diesel-pct");
    expect(opcoesEstado[3]!.valor).toBe("flex-pct");
    expect(opcoesEstado[4]!.valor).toBe("gasolina-pct");
    expect(opcoesEstado[5]!.valor).toBe("idade-media");
    expect(
      opcoesSeletorOrdemMunicipiosEstado(false).map((o) => o.valor),
    ).not.toContain("flex-pct");
  });

  it("aria-sort: só a coluna flex-pct carrega direção (clássicas none)", () => {
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "desc")).toBe(
      "descending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "asc")).toBe(
      "ascending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("nome", "asc")).toBe("none");
    expect(ariaSortMunicipiosEstadoComIndicador("total", "desc")).toBe("none");
  });

  it("coexiste com diesel-pct / eletricos-pct / idade-media e não vaza para #/regiao", () => {
    expect(lerIndicadorMunicipiosLugar("#/estado/SP?indicador=flex-pct")).toBe(
      "flex-pct",
    );
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=diesel-pct"),
    ).toBe("diesel-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=eletricos-pct"),
    ).toBe("eletricos-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=idade-media"),
    ).toBe("idade-media");
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sudeste?indicador=flex-pct"),
    ).toBeNull();

    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=flex-pct&ord=valor-asc",
        { indicador: "idade-media", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=idade-media");

    const sp = "#/estado/SP?indicador=flex-pct&ord=valor-asc";
    expect(lerIndicadorMunicipiosLugar(sp)).toBe("flex-pct");
    expect(lerDirecaoValorFlexPctMunicipiosLugar(sp)).toBe("asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "", {
        indicador: "flex-pct",
        direcaoValor: "asc",
      }),
    ).toBe(sp);

    const mg = "#/estado/MG?indicador=flex-pct";
    expect(lerIndicadorMunicipiosLugar(mg)).toBe("flex-pct");
    expect(lerDirecaoValorFlexPctMunicipiosLugar(mg)).toBe("desc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "flex-pct",
        direcaoValor: "desc",
      }),
    ).toBe(mg);
  });
});

describe("indicador=gasolina-pct em #/estado/<UF>", () => {
  const meta = lerJson<MetaDim>("../public/data/dim/meta.json");
  const spDim = lerJson<UfDim>("../public/data/dim/uf/SP.json");

  it("padrão de ord alinha a ORD_RANKING_MUNICIPIOS_PADRAO (valor desc)", () => {
    expect(ORD_GASOLINA_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual({
      coluna: "valor",
      direcao: "desc",
    });
    expect(ORD_GASOLINA_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_RANKING_MUNICIPIOS_PADRAO,
    );
    expect(ORD_GASOLINA_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_FLEX_PCT_MUNICIPIOS_LUGAR_PADRAO,
    );
    expect(INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT).toBe("gasolina-pct");
    expect(ROTULO_INDICADOR_GASOLINA_PCT_MUNICIPIOS_LUGAR).toBe("Gasolina (%)");
    expect(ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR).toBe("% de gasolina");
    expect(SLUGS_GASOLINA).toEqual(["gasolina"]);
  });

  it("lê indicador e direção da URL (valor-desc = maior %; valor-asc = menor %)", () => {
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=gasolina-pct"),
    ).toBe("gasolina-pct");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/MG?indicador=gasolina-pct&ord=valor-desc",
      ),
    ).toBe("gasolina-pct");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/SP?indicador=gasolina-pct&ord=valor-asc",
      ),
    ).toBe("gasolina-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sul?indicador=gasolina-pct"),
    ).toBeNull();
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=gasolina"),
    ).toBeNull();

    expect(
      lerDirecaoValorGasolinaPctMunicipiosLugar(
        "#/estado/SP?indicador=gasolina-pct",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorGasolinaPctMunicipiosLugar(
        "#/estado/MG?indicador=gasolina-pct&ord=valor-desc",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorGasolinaPctMunicipiosLugar(
        "#/estado/SP?indicador=gasolina-pct&ord=valor-asc",
      ),
    ).toBe("asc");
    expect(
      lerOrdMunicipiosLugar("#/estado/SP?indicador=gasolina-pct&ord=valor-asc"),
    ).toBe("total");
  });

  it("hash e sincronizarUrl gravam indicador=gasolina-pct e ord=valor-*", () => {
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "#/estado/SP", {
        indicador: "gasolina-pct",
      }),
    ).toBe("#/estado/SP?indicador=gasolina-pct");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "sp" }, "", "", {
        indicador: "gasolina-pct",
        direcaoValor: "asc",
      }),
    ).toBe("#/estado/SP?indicador=gasolina-pct&ord=valor-asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "gasolina-pct",
        direcaoValor: "desc",
      }),
    ).toBe("#/estado/MG?indicador=gasolina-pct");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=gasolina-pct&ord=valor-asc",
        { indicador: null, ord: "total" },
      ),
    ).toBe("#/estado/SP");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "santos",
        "#/estado/SP?indicador=gasolina-pct&ord=valor-asc",
      ),
    ).toBe("#/estado/SP?indicador=gasolina-pct&ord=valor-asc&q=santos");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=gasolina-pct",
        { direcaoValor: "asc" },
      ),
    ).toBe("#/estado/SP?indicador=gasolina-pct&ord=valor-asc");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=flex-pct&ord=valor-asc",
        { indicador: "gasolina-pct", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=gasolina-pct");

    const calls: string[] = [];
    const hash = sincronizarUrlMunicipiosLugar(
      { tipo: "estado", uf: "PR" },
      "",
      {
        hashAtual: "#/estado/PR",
        replaceState: (_d, _u, url) => {
          calls.push(url);
        },
        indicador: "gasolina-pct",
        direcaoValor: "asc",
      },
    );
    expect(hash).toBe("#/estado/PR?indicador=gasolina-pct&ord=valor-asc");
    expect(calls).toEqual(["#/estado/PR?indicador=gasolina-pct&ord=valor-asc"]);
  });

  it("gasolinaPctPorMunicipio: SLUGS_GASOLINA / total combustível * 100", () => {
    const pcts = gasolinaPctPorMunicipio(spDim, meta);
    expect(pcts.size).toBeGreaterThan(600);
    const dims = decodificarDimensoes(meta, spDim.municipios["3550308"]);
    const comb = dims!.categorias.combustivel!;
    const total = soma(comb.values());
    let gasolina = 0;
    for (const slug of SLUGS_GASOLINA) {
      expect(comb.has(slug)).toBe(true);
      gasolina += comb.get(slug) ?? 0;
    }
    const esperado = (gasolina / total) * 100;
    expect(pcts.get("3550308")).toBe(esperado);
    expect(esperado).toBeGreaterThan(0);
    expect(esperado).toBeLessThan(100);
    expect(pcts.has("0000000")).toBe(false);
  });

  it("ordenar: valor-desc = maior % primeiro; valor-asc = menor %", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 12.3], // São Paulo
      ["3509502", 28.5], // Campinas — maior %
      ["3518800", 5.1], // Guarulhos — menor %
      ["3500105", null], // Adamantina — sem dado
    ]);
    const base = lista.filter((x) => pcts.has(x.codigo));

    const maiorPrimeiro = ordenarMunicipiosPorGasolinaPct(base, pcts, false);
    expect(maiorPrimeiro.map((x) => x.nome)).toEqual([
      "Campinas",
      "São Paulo",
      "Guarulhos",
      "Adamantina",
    ]);

    const menorPrimeiro = ordenarMunicipiosPorGasolinaPct(base, pcts, true);
    expect(menorPrimeiro.map((x) => x.nome)).toEqual([
      "Guarulhos",
      "São Paulo",
      "Campinas",
      "Adamantina",
    ]);

    const prepDesc = prepararMunicipiosEstadoGasolinaPct(base, "", pcts, false);
    expect(prepDesc[0]!.nome).toBe("Campinas");
    const prepAsc = prepararMunicipiosEstadoGasolinaPct(
      base,
      "paulo",
      pcts,
      true,
    );
    expect(prepAsc.map((x) => x.nome)).toEqual(["São Paulo"]);
  });

  it("formata % em pt-BR (2 casas, piso < 0,01%) e fallback –", () => {
    expect(formatarGasolinaPctMunicipioEstado(12.34)).toBe("12,34%");
    expect(formatarGasolinaPctMunicipioEstado(0)).toBe("0,00%");
    expect(formatarGasolinaPctMunicipioEstado(0.004)).toBe("< 0,01%");
    expect(formatarGasolinaPctMunicipioEstado(0.01)).toBe("0,01%");
    expect(formatarGasolinaPctMunicipioEstado(null)).toBe("–");
    expect(formatarGasolinaPctMunicipioEstado(undefined)).toBe("–");
    expect(formatarGasolinaPctMunicipioEstado(Number.NaN)).toBe("–");
  });

  it("renderiza coluna % de gasolina na tabela do estado (rótulo mobile)", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 12.34],
      ["3509502", null],
    ]);
    const linhas = [
      m("3550308", "São Paulo", 800, 1000),
      m("3509502", "Campinas", 300, 500),
    ];
    const pos = mapaPosicoesOficiaisMunicipios(linhas);
    const max = maxLiderGasolinaPctMunicipios(linhas, pcts);
    expect(max).toBe(12.34);

    const cel = htmlCelulaGasolinaPctMunicipioEstado(12.34, max);
    expect(cel).toContain("12,34%");
    expect(cel).toContain('data-rotulo="% de gasolina"');
    expect(cel).toContain("rm-barra-inline");

    const sem = htmlCelulaGasolinaPctMunicipioEstado(null, max);
    expect(sem).toContain("–");
    expect(sem).not.toContain("rm-barra-inline");

    const html = htmlLinhasMunicipiosEstadoGasolinaPct(
      linhas,
      pos,
      pcts,
      max,
      false,
    );
    expect(html).toContain("São Paulo");
    expect(html).toContain("12,34%");
    expect(html).toContain("Campinas");
    expect(html).toMatch(/data-rotulo="% de gasolina"[^>]*>–</);
    expect(html).toContain(
      `data-rotulo="${ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain(
      `data-rotulo="${ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain('data-rotulo="Frota total">800<');
    expect(html).toContain('data-rotulo="Por 1.000 hab."');
    expect(html).toContain('data-rotulo="População"');
    expect(html).toContain('href="#/municipio/');
    const idxPct = html.indexOf('data-rotulo="% de gasolina"');
    const idxFrota = html.indexOf('data-rotulo="Frota total"');
    expect(idxPct).toBeGreaterThan(-1);
    expect(idxFrota).toBeGreaterThan(idxPct);

    const opcoesEstado = opcoesSeletorOrdemMunicipiosEstado(true);
    expect(opcoesEstado.map((o) => o.valor)).toContain("gasolina-pct");
    expect(opcoesEstado.find((o) => o.valor === "gasolina-pct")?.rotulo).toBe(
      "Gasolina (%)",
    );
    expect(opcoesEstado[0]!.valor).toBe("total");
    expect(opcoesEstado[1]!.valor).toBe("eletricos-pct");
    expect(opcoesEstado[2]!.valor).toBe("diesel-pct");
    expect(opcoesEstado[3]!.valor).toBe("flex-pct");
    expect(opcoesEstado[4]!.valor).toBe("gasolina-pct");
    expect(opcoesEstado[5]!.valor).toBe("idade-media");
    expect(
      opcoesSeletorOrdemMunicipiosEstado(false).map((o) => o.valor),
    ).not.toContain("gasolina-pct");
  });

  it("aria-sort: só a coluna gasolina-pct carrega direção (clássicas none)", () => {
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "desc")).toBe(
      "descending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "asc")).toBe(
      "ascending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("nome", "asc")).toBe("none");
    expect(ariaSortMunicipiosEstadoComIndicador("total", "desc")).toBe("none");
  });

  it("coexiste com flex-pct / diesel-pct / eletricos-pct / idade-media e não vaza para #/regiao", () => {
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=gasolina-pct"),
    ).toBe("gasolina-pct");
    expect(lerIndicadorMunicipiosLugar("#/estado/SP?indicador=flex-pct")).toBe(
      "flex-pct",
    );
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=diesel-pct"),
    ).toBe("diesel-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=eletricos-pct"),
    ).toBe("eletricos-pct");
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=idade-media"),
    ).toBe("idade-media");
    expect(
      lerIndicadorMunicipiosLugar("#/regiao/sudeste?indicador=gasolina-pct"),
    ).toBeNull();

    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?indicador=gasolina-pct&ord=valor-asc",
        { indicador: "idade-media", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=idade-media");

    const sp = "#/estado/SP?indicador=gasolina-pct&ord=valor-asc";
    expect(lerIndicadorMunicipiosLugar(sp)).toBe("gasolina-pct");
    expect(lerDirecaoValorGasolinaPctMunicipiosLugar(sp)).toBe("asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "", {
        indicador: "gasolina-pct",
        direcaoValor: "asc",
      }),
    ).toBe(sp);

    const mg = "#/estado/MG?indicador=gasolina-pct";
    expect(lerIndicadorMunicipiosLugar(mg)).toBe("gasolina-pct");
    expect(lerDirecaoValorGasolinaPctMunicipiosLugar(mg)).toBe("desc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MG" }, "", "", {
        indicador: "gasolina-pct",
        direcaoValor: "desc",
      }),
    ).toBe(mg);
  });
});

describe("indicador=tipo-pct em #/estado/<UF>", () => {
  const metaFrota = lerJson<{ mes_referencia: string }>(
    "../public/data/meta.json",
  );
  const frota = lerJson<{
    colunas: string[];
    municipios: Record<string, number[]>;
  }>(`../public/data/frota/${metaFrota.mes_referencia}.json`);

  it("padrão de ord alinha a ORD_RANKING_MUNICIPIOS_PADRAO (valor desc)", () => {
    expect(ORD_TIPO_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual({
      coluna: "valor",
      direcao: "desc",
    });
    expect(ORD_TIPO_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_RANKING_MUNICIPIOS_PADRAO,
    );
    expect(ORD_TIPO_PCT_MUNICIPIOS_LUGAR_PADRAO).toEqual(
      ORD_DIESEL_PCT_MUNICIPIOS_LUGAR_PADRAO,
    );
    expect(INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT).toBe("tipo-pct");
    expect(rotuloColunaTipoPctMunicipiosLugar("automovel")).toBe("% de carros");
    expect(rotuloColunaTipoPctMunicipiosLugar("motocicleta")).toBe(
      "% de motos",
    );
    expect(rotuloColunaTipoPctMunicipiosLugar("caminhao")).toBe(
      "% de caminhões",
    );
    expect(rotuloIndicadorTipoPctMunicipiosLugar("automovel")).toBe(
      "Carros (%)",
    );
    expect(tipoMunicipiosLugarValido("automovel")).toBe("automovel");
    expect(tipoMunicipiosLugarValido("total")).toBeNull();
    expect(tipoMunicipiosLugarValido("")).toBeNull();
  });

  it("lê indicador só com tipo válido; tipo=total / ausente / inválido → null", () => {
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/SP?tipo=automovel&indicador=tipo-pct",
      ),
    ).toBe("tipo-pct");
    expect(
      lerTipoMunicipiosLugar("#/estado/SP?tipo=automovel&indicador=tipo-pct"),
    ).toBe("automovel");
    expect(
      lerIndicadorMunicipiosLugar(
        "#/estado/PI?tipo=motocicleta&indicador=tipo-pct&ord=valor-asc",
      ),
    ).toBe("tipo-pct");
    expect(
      lerTipoMunicipiosLugar("#/estado/MT?tipo=caminhao&indicador=tipo-pct"),
    ).toBe("caminhao");
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?indicador=tipo-pct"),
    ).toBeNull();
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?tipo=total&indicador=tipo-pct"),
    ).toBeNull();
    expect(
      lerIndicadorMunicipiosLugar("#/estado/SP?tipo=nave&indicador=tipo-pct"),
    ).toBeNull();
    expect(
      lerIndicadorMunicipiosLugar(
        "#/regiao/sul?tipo=automovel&indicador=tipo-pct",
      ),
    ).toBeNull();

    expect(
      lerDirecaoValorTipoPctMunicipiosLugar(
        "#/estado/SP?tipo=automovel&indicador=tipo-pct",
      ),
    ).toBe("desc");
    expect(
      lerDirecaoValorTipoPctMunicipiosLugar(
        "#/estado/SP?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
      ),
    ).toBe("asc");
  });

  it("hash e sincronizarUrl gravam tipo= + indicador=tipo-pct e ord=valor-*", () => {
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "#/estado/SP", {
        indicador: "tipo-pct",
        tipo: "automovel",
      }),
    ).toBe("#/estado/SP?tipo=automovel&indicador=tipo-pct");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "pi" }, "", "", {
        indicador: "tipo-pct",
        tipo: "motocicleta",
        direcaoValor: "asc",
      }),
    ).toBe("#/estado/PI?tipo=motocicleta&indicador=tipo-pct&ord=valor-asc");
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "MT" }, "", "", {
        indicador: "tipo-pct",
        tipo: "caminhao",
        direcaoValor: "desc",
      }),
    ).toBe("#/estado/MT?tipo=caminhao&indicador=tipo-pct");
    // Sem tipo válido → limpa e volta ao hub.
    expect(
      hashMunicipiosLugar({ tipo: "estado", uf: "SP" }, "", "#/estado/SP", {
        indicador: "tipo-pct",
        tipo: "total",
      }),
    ).toBe("#/estado/SP");
    // Sai de tipo-pct → remove tipo e indicador.
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
        { indicador: null, ord: "total" },
      ),
    ).toBe("#/estado/SP");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "",
        "#/estado/SP?tipo=automovel&indicador=tipo-pct",
        { indicador: "diesel-pct", direcaoValor: "desc" },
      ),
    ).toBe("#/estado/SP?indicador=diesel-pct");
    expect(
      hashMunicipiosLugar(
        { tipo: "estado", uf: "SP" },
        "santos",
        "#/estado/SP?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
      ),
    ).toBe(
      "#/estado/SP?tipo=automovel&indicador=tipo-pct&ord=valor-asc&q=santos",
    );

    const calls: string[] = [];
    const hash = sincronizarUrlMunicipiosLugar(
      { tipo: "estado", uf: "PR" },
      "",
      {
        hashAtual: "#/estado/PR",
        replaceState: (_d, _u, url) => {
          calls.push(url);
        },
        indicador: "tipo-pct",
        tipo: "automovel",
        direcaoValor: "asc",
      },
    );
    expect(hash).toBe(
      "#/estado/PR?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
    );
    expect(calls).toEqual([
      "#/estado/PR?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
    ]);
  });

  it("tipoPctPorMunicipio: (qtdTipo / TOTAL) * 100; total ≤ 0 → null", () => {
    const pcts = tipoPctPorMunicipio(frota, "automovel");
    expect(pcts.size).toBeGreaterThan(5000);
    const iTotal = frota.colunas.indexOf("TOTAL");
    const iAuto = frota.colunas.indexOf("AUTOMOVEL");
    const linha = frota.municipios["3550308"]!;
    const esperado = (linha[iAuto]! / linha[iTotal]!) * 100;
    expect(pcts.get("3550308")).toBe(esperado);
    expect(esperado).toBeGreaterThan(40);
    expect(esperado).toBeLessThan(90);

    const motos = tipoPctPorMunicipio(frota, "motocicleta");
    const iMoto = frota.colunas.indexOf("MOTOCICLETA");
    expect(motos.get("3550308")).toBe((linha[iMoto]! / linha[iTotal]!) * 100);

    expect(tipoPctPorMunicipio(frota, "total").size).toBe(0);
    expect(tipoPctPorMunicipio(frota, "nave").size).toBe(0);
  });

  it("ordenar: valor-desc = maior % primeiro; valor-asc = menor %", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 62.1], // São Paulo
      ["3509502", 71.5], // Campinas — maior %
      ["3518800", 48.2], // Guarulhos — menor %
      ["3500105", null], // Adamantina — sem dado
    ]);
    const base = lista.filter((x) => pcts.has(x.codigo));

    const maiorPrimeiro = ordenarMunicipiosPorTipoPct(base, pcts, false);
    expect(maiorPrimeiro.map((x) => x.nome)).toEqual([
      "Campinas",
      "São Paulo",
      "Guarulhos",
      "Adamantina",
    ]);

    const menorPrimeiro = ordenarMunicipiosPorTipoPct(base, pcts, true);
    expect(menorPrimeiro.map((x) => x.nome)).toEqual([
      "Guarulhos",
      "São Paulo",
      "Campinas",
      "Adamantina",
    ]);

    const prepDesc = prepararMunicipiosEstadoTipoPct(base, "", pcts, false);
    expect(prepDesc[0]!.nome).toBe("Campinas");
    const prepAsc = prepararMunicipiosEstadoTipoPct(base, "paulo", pcts, true);
    expect(prepAsc.map((x) => x.nome)).toEqual(["São Paulo"]);
  });

  it("formata % em pt-BR (2 casas, piso < 0,01%) e fallback –", () => {
    expect(formatarTipoPctMunicipioEstado(63.54)).toBe("63,54%");
    expect(formatarTipoPctMunicipioEstado(0)).toBe("0,00%");
    expect(formatarTipoPctMunicipioEstado(0.004)).toBe("< 0,01%");
    expect(formatarTipoPctMunicipioEstado(null)).toBe("–");
    expect(formatarTipoPctMunicipioEstado(undefined)).toBe("–");
  });

  it("renderiza coluna % de carros / % de motos (rótulo mobile + aria-sort)", () => {
    const pcts = new Map<string, number | null>([
      ["3550308", 63.54],
      ["3509502", null],
    ]);
    const linhas = [
      m("3550308", "São Paulo", 800, 1000),
      m("3509502", "Campinas", 300, 500),
    ];
    const pos = mapaPosicoesOficiaisMunicipios(linhas);
    const max = maxLiderTipoPctMunicipios(linhas, pcts);
    expect(max).toBe(63.54);

    const rotuloCarros = rotuloColunaTipoPctMunicipiosLugar("automovel");
    expect(rotuloCarros).toBe("% de carros");
    const cel = htmlCelulaTipoPctMunicipioEstado(63.54, max, rotuloCarros);
    expect(cel).toContain("63,54%");
    expect(cel).toContain('data-rotulo="% de carros"');
    expect(cel).toContain("rm-barra-inline");

    const sem = htmlCelulaTipoPctMunicipioEstado(null, max, rotuloCarros);
    expect(sem).toContain("–");
    expect(sem).not.toContain("rm-barra-inline");

    const html = htmlLinhasMunicipiosEstadoTipoPct(
      linhas,
      pos,
      pcts,
      max,
      false,
      rotuloCarros,
    );
    expect(html).toContain("São Paulo");
    expect(html).toContain("63,54%");
    expect(html).toContain('data-rotulo="% de carros"');
    expect(html).toContain(
      `data-rotulo="${ROTULO_FROTA_TOTAL_MUNICIPIOS_LUGAR}"`,
    );
    expect(html).toContain('data-rotulo="Frota total">800<');
    expect(html).toContain('data-rotulo="Por 1.000 hab."');
    expect(html).toContain('data-rotulo="População"');
    const idxPct = html.indexOf('data-rotulo="% de carros"');
    const idxFrota = html.indexOf('data-rotulo="Frota total"');
    expect(idxPct).toBeGreaterThan(-1);
    expect(idxFrota).toBeGreaterThan(idxPct);

    const rotuloMotos = rotuloColunaTipoPctMunicipiosLugar("motocicleta");
    const htmlMotos = htmlLinhasMunicipiosEstadoTipoPct(
      linhas,
      pos,
      pcts,
      max,
      false,
      rotuloMotos,
    );
    expect(htmlMotos).toContain('data-rotulo="% de motos"');
    // Rótulos curtos cabem em cartão mobile ~390px (sem overflow horizontal).
    expect(rotuloCarros.length).toBeLessThanOrEqual(20);
    expect(rotuloMotos.length).toBeLessThanOrEqual(20);

    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "desc")).toBe(
      "descending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("indicador", "asc")).toBe(
      "ascending",
    );
    expect(ariaSortMunicipiosEstadoComIndicador("nome", "asc")).toBe("none");
    expect(ariaSortMunicipiosEstadoComIndicador("total", "desc")).toBe("none");

    const opcoes = opcoesSeletorOrdemMunicipiosEstado(true, "automovel");
    expect(opcoes.map((o) => o.valor)).toContain("tipo-pct");
    expect(opcoes.find((o) => o.valor === "tipo-pct")?.rotulo).toBe(
      "Carros (%)",
    );
    expect(opcoes[0]!.valor).toBe("total");
    expect(opcoes[1]!.valor).toBe("tipo-pct");
    expect(
      opcoesSeletorOrdemMunicipiosEstado(true).map((o) => o.valor),
    ).not.toContain("tipo-pct");
  });

  it("página do estado reconhece tipo-pct + frota (wiring)", () => {
    const pagina = readFileSync(
      new URL("./pagina-regiao-estado.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT");
    expect(pagina).toContain("tipoPctPorMunicipio");
    expect(pagina).toContain("htmlLinhasMunicipiosEstadoTipoPct");
    expect(pagina).toContain("lerTipoMunicipiosLugar");
    expect(pagina).toContain("rotuloColunaTipoPctMunicipiosLugar");
    expect(pagina).toContain("c.dados.frota");
  });
});
