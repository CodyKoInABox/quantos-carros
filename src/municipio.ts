/** Página de um município, montada em seções independentes. */

import {
  formatarCompacto,
  formatarData,
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
} from "./format";
import { porMilHabitantes, ordenarTipos } from "./selecao";
import {
  hashRankingMunicipios,
  hrefRankingTipoVeiculo,
} from "./ranking-municipios";
import {
  agregar,
  mesmaUf,
  posicao,
  taxaPorMil,
  taxasPorMil,
} from "./estatisticas";
import { svgLocalizador } from "./localizador";
import { buscaMapaParaLinks } from "./memoria-mapa";
import { linkMapaFoco } from "./foco-mapa";
import { botaoCopiarLink } from "./copiar-link";
import {
  botaoCopiarResumo,
  conectarCopiarResumo,
  resumoTextoMunicipio,
} from "./copiar-resumo";
import { baixarCsv, botaoBaixarCsv, gerarCsv, numeroCsv } from "./csv";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import { botaoFavorito } from "./favoritos";
import { botaoImprimir } from "./imprimir";
import { tituloMunicipio, tituloPagina } from "./titulos";
import { valoresPorCodigo } from "./dados";
import {
  renderizarComposicaoFrota,
  valoresPorTipoDeLinha,
} from "./composicao-frota";
import {
  preencherMarcasModelos,
  secaoMarcasModelosPlaceholder,
} from "./municipio-mm";
import {
  preencherDimensoes,
  secaoAnosPlaceholder,
  secaoDimensoesPlaceholder,
} from "./municipio-dim";
import {
  preencherEvolucao,
  secaoEvolucaoPlaceholder,
} from "./municipio-historico";
import { hashComparar } from "./comparar";
import { atalhoCompararComCapital } from "./comparar-capital";
import {
  calcularCidadesParecidas,
  htmlNomeCidadeParecida,
  type CidadeParecida,
  type CidadesParecidas,
} from "./cidades-parecidas";
import {
  municipiosParecidosNoEstado,
  type MunicipioFrotaEstado,
} from "./municipios-parecidos-estado";
import { sortearMunicipioAleatorio } from "./municipio-aleatorio";
import {
  HASH_BRASIL,
  hashEstado,
  hashMunicipio,
  hashRegiao,
  slugNome,
} from "./rotas";
import type { Dados, MunicipioFeature } from "./dados";
import type { Tipo } from "./selecao";

const REGIOES: Record<string, string> = {
  "1": "Norte",
  "2": "Nordeste",
  "3": "Sudeste",
  "4": "Sul",
  "5": "Centro-Oeste",
};

/** Região do Brasil pelo primeiro dígito do código IBGE. */
export function regiaoDoCodigo(codigo: string): string {
  return REGIOES[codigo[0] ?? ""] ?? "";
}

export function escaparHtml(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}

/** Link para voltar ao mapa mantendo os filtros da query. */
export function linkMapa(): string {
  // Nas páginas por hash a URL não tem os parâmetros do mapa: usa o último estado guardado.
  const busca = buscaMapaParaLinks(window.location.search);
  return `${window.location.pathname}${busca}`;
}

const esc = escaparHtml;
const pct = (parte: number, total: number) =>
  total > 0 ? `${formatarDecimal((parte / total) * 100)}%` : "–";
const taxa = (v: number | null) => (v === null ? "–" : formatarPorMil(v));

interface Contexto {
  dados: Dados;
  codigo: string;
  geo: MunicipioFeature;
  tipos: Tipo[];
}

/** Seções da página, na ordem. Novas seções (marca, modelo, combustível…) entram aqui. */
const SECOES: ((ctx: Contexto) => string)[] = [
  secaoCabecalho,
  secaoResumo,
  secaoTipos,
  ({ codigo }) => secaoEvolucaoPlaceholder(codigo),
  ({ codigo }) => secaoMarcasModelosPlaceholder(codigo),
  ({ codigo }) => secaoAnosPlaceholder(codigo),
  ({ codigo }) => secaoDimensoesPlaceholder(codigo),
  secaoComparacoes,
  secaoRankingsELocalizacao,
  secaoFrotaParecidaEstado,
  secaoCidadesParecidas,
  secaoFontes,
];

function nomeUf(dados: Dados, codigo: string): string {
  const uf = dados.municipios[codigo]?.uf ?? "";
  return dados.meta.ufs[uf] ?? uf;
}

function secaoCabecalho({ dados, codigo }: Contexto): string {
  const m = dados.municipios[codigo]!;
  const capital = atalhoCompararComCapital(codigo, dados.municipios);
  const linkCapital = capital
    ? `<a class="cmp-link-cidade" href="${esc(capital.hash)}">Comparar com ${esc(capital.nome)}</a>`
    : "";
  return (
    `<header class="municipio-cabecalho">` +
    `<h2 class="municipio-titulo">${esc(m.nome)} – ${esc(m.uf)}</h2>` +
    `<p class="municipio-sub"><a href="${HASH_BRASIL}">Brasil</a> · <a href="${esc(hashEstado(m.uf))}">${esc(nomeUf(dados, codigo))}</a> · Região <a href="${esc(hashRegiao(slugNome(regiaoDoCodigo(codigo))))}">${esc(regiaoDoCodigo(codigo))}</a> · Código IBGE ${esc(codigo)} · Dados de ${esc(formatarMes(dados.frota.mes))}</p>` +
    `<p class="municipio-comparar"><a class="cmp-link-cidade" href="${esc(hashComparar([codigo]))}">Comparar com outra cidade</a>${linkCapital}</p>` +
    `</header>`
  );
}

function secaoResumo({ dados, codigo }: Contexto): string {
  const m = dados.municipios[codigo]!;
  const total = valoresPorCodigo(dados.frota, "TOTAL").get(codigo);
  const porMil =
    total === undefined ? null : porMilHabitantes(total, m.populacao);
  const ano = dados.meta.populacao.ano;
  return (
    `<dl class="resumo">` +
    `<div><dt>População (${ano})</dt><dd>${formatarInteiro(m.populacao)}</dd></div>` +
    `<div><dt>Total de veículos</dt><dd>${total === undefined ? "sem dados" : formatarInteiro(total)}</dd></div>` +
    `<div><dt>Veículos por 1.000 hab.</dt><dd>${taxa(porMil)}</dd></div>` +
    `</dl>`
  );
}

function botaoCsvTabela(attr: string): string {
  return `<button type="button" class="cmp-link-cidade rm-csv" ${attr}>Baixar CSV</button>`;
}

/** Linha da tabela "Veículos por tipo" (e do CSV correspondente). */
export interface LinhaTipoMunCsv {
  /** Coluna SENATRAN (ex.: AUTOMOVEL), para o link do ranking. */
  coluna: string;
  rotulo: string;
  qtd: number;
  /** Percentual 0–100 da frota total; null se o total for 0. */
  pct: number | null;
  porMil: number | null;
}

/** Colunas ordenáveis da tabela Veículos por tipo. */
export type ColunaOrdemTiposMun = "tipo" | "qtd" | "pct" | "porMil";

export type EstadoOrdemTiposMun = {
  coluna: ColunaOrdemTiposMun;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_TIPOS_MUNICIPIO: {
  valor: ColunaOrdemTiposMun;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "qtd", rotulo: "Quantidade", crescente: false },
  { valor: "pct", rotulo: "% do total", crescente: false },
  { valor: "porMil", rotulo: "Por 1.000 hab.", crescente: false },
  { valor: "tipo", rotulo: "Tipo (A–Z)", crescente: true },
];

/** Padrão da tabela: quantidade decrescente. */
export const ORDEM_PADRAO_TIPOS_MUNICIPIO: EstadoOrdemTiposMun = {
  coluna: "qtd",
  crescente: false,
};

export function ehColunaOrdemTiposMun(v: string): v is ColunaOrdemTiposMun {
  return ORDENS_TIPOS_MUNICIPIO.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico: desc; Tipo: A–Z). */
export function direcaoInicialOrdemTiposMun(
  coluna: ColunaOrdemTiposMun,
): boolean {
  return (
    ORDENS_TIPOS_MUNICIPIO.find((o) => o.valor === coluna)?.crescente ?? false
  );
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemTiposMunicipio(
  atual: EstadoOrdemTiposMun,
  clicada: ColunaOrdemTiposMun,
): EstadoOrdemTiposMun {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemTiposMun(clicada),
  };
}

/**
 * Ordena as linhas por qualquer coluna. Nulls (pct / porMil) ficam no fim.
 * Desempate: rótulo A–Z, depois coluna SENATRAN.
 */
export function ordenarLinhasTiposMunicipio(
  linhas: readonly LinhaTipoMunCsv[],
  estado: EstadoOrdemTiposMun,
): LinhaTipoMunCsv[] {
  const { coluna, crescente } = estado;
  const valor = (l: LinhaTipoMunCsv): number | string | null => {
    if (coluna === "tipo") return l.rotulo;
    if (coluna === "qtd") return l.qtd;
    if (coluna === "pct") return l.pct;
    return l.porMil;
  };
  const desempate = (a: LinhaTipoMunCsv, b: LinhaTipoMunCsv) =>
    a.rotulo.localeCompare(b.rotulo, "pt-BR") ||
    a.coluna.localeCompare(b.coluna, "pt-BR");
  return [...linhas].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (typeof va === "string" && typeof vb === "string") {
      const c = va.localeCompare(vb, "pt-BR");
      return (crescente ? c : -c) || desempate(a, b);
    }
    const primario = crescente
      ? (va as number) - (vb as number)
      : (vb as number) - (va as number);
    return primario || desempate(a, b);
  });
}

/** Tipos do município (sem TOTAL), sem ordenar — use `ordenarLinhasTiposMunicipio`. */
export function linhasTiposMunicipio(
  dados: Dados,
  codigo: string,
  tipos: readonly Tipo[],
): LinhaTipoMunCsv[] {
  const m = dados.municipios[codigo];
  if (!m) return [];
  const linha = dados.frota.municipios[codigo] ?? [];
  const idx = (c: string) => dados.frota.colunas.indexOf(c);
  const total = linha[idx("TOTAL")] ?? 0;
  return tipos
    .filter((t) => t.coluna !== "TOTAL" && idx(t.coluna) >= 0)
    .map((t) => {
      const qtd = linha[idx(t.coluna)] ?? 0;
      return {
        coluna: t.coluna,
        rotulo: t.rotulo,
        qtd,
        pct: total > 0 ? (qtd / total) * 100 : null,
        porMil: porMilHabitantes(qtd, m.populacao),
      };
    });
}

/** CSV da composição por tipo de veículo (respeita a ordem recebida). */
export function csvTiposMunicipio(linhas: readonly LinhaTipoMunCsv[]): string {
  return gerarCsv(
    ["Tipo", "Quantidade", "% do total", "Por 1.000 hab."],
    linhas.map((l) => [
      l.rotulo,
      l.qtd,
      numeroCsv(l.pct, 1),
      numeroCsv(l.porMil, 1),
    ]),
  );
}

export function nomeArquivoCsvTiposMunicipio(slug: string, uf: string): string {
  return "quantos-carros-" + slug + "-" + uf.toLowerCase() + "-tipos.csv";
}

function botaoOrdemTipos(
  coluna: ColunaOrdemTiposMun,
  atual: EstadoOrdemTiposMun,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === atual.coluna;
  const aria = ativo ? (atual.crescente ? "ascending" : "descending") : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar mun-tipos-ordenar${numerico ? "" : " mun-tipos-ordenar-nome"}${ativo ? " ativo" : ""}" data-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.crescente ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function seletorOrdemTipos(ordem: EstadoOrdemTiposMun): string {
  return (
    `<label class="controle br-ordem-seletor mun-tipos-ordem-seletor"><span>Ordenar por</span><select class="mun-tipos-ordem" aria-label="Ordenar veículos por tipo">` +
    ORDENS_TIPOS_MUNICIPIO.map(
      (o) =>
        `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    ).join("") +
    `</select></label>`
  );
}

function corpoTabelaTiposMunicipio(
  linhas: readonly LinhaTipoMunCsv[],
  uf: string,
): string {
  const maior = Math.max(1, ...linhas.map((l) => l.qtd));
  return linhas
    .map((l) => {
      const href = hrefRankingTipoVeiculo(l.coluna, { uf });
      const title = `Ver ranking de municípios por ${l.rotulo}`;
      return (
        `<tr><th scope="row"><a href="${esc(href)}" class="tabela-posicao-link" title="${esc(title)}">${esc(l.rotulo)}</a></th>` +
        `<td class="num">${formatarInteiro(l.qtd)}</td>` +
        `<td class="num" data-rotulo="% do total">${l.pct === null ? "–" : `${formatarDecimal(l.pct)}%`}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${taxa(l.porMil)}</td>` +
        `<td class="barra-celula"><span class="barra" style="width:${((l.qtd / maior) * 100).toFixed(1)}%"></span></td></tr>`
      );
    })
    .join("");
}

export function tabelaTiposMunicipioHtml(
  linhas: readonly LinhaTipoMunCsv[],
  ordem: EstadoOrdemTiposMun,
  total: number,
  populacao: number,
  uf: string,
): string {
  const ordenadas = ordenarLinhasTiposMunicipio(linhas, ordem);
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes mun-tabela-tipos">` +
    `<thead><tr>` +
    botaoOrdemTipos("tipo", ordem, "Tipo", false) +
    botaoOrdemTipos("qtd", ordem, "Quantidade") +
    botaoOrdemTipos("pct", ordem, "% do total") +
    botaoOrdemTipos("porMil", ordem, "Por 1.000 hab.") +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead>` +
    `<tbody>${corpoTabelaTiposMunicipio(ordenadas, uf)}</tbody>` +
    `<tfoot><tr><th scope="row">Total</th><td class="num">${formatarInteiro(total)}</td><td class="num">${pct(total, total)}</td><td class="num">${taxa(porMilHabitantes(total, populacao))}</td><td></td></tr></tfoot>` +
    `</table></div>`
  );
}

function secaoTipos({ dados, codigo, tipos }: Contexto): string {
  const m = dados.municipios[codigo]!;
  const linha = dados.frota.municipios[codigo] ?? [];
  const idx = (c: string) => dados.frota.colunas.indexOf(c);
  const total = linha[idx("TOTAL")] ?? 0;
  const itens = linhasTiposMunicipio(dados, codigo, tipos);
  const valores = valoresPorTipoDeLinha(dados.frota.colunas, linha);
  return (
    `<section class="secao" data-mun-tipos-secao>` +
    `<div class="mm-subcabecalho"><h3>Veículos por tipo</h3>${botaoCsvTabela("data-mun-tipos-csv")}</div>` +
    renderizarComposicaoFrota(valores, total) +
    `<div class="lista-controles mun-tipos-controles">${seletorOrdemTipos(ORDEM_PADRAO_TIPOS_MUNICIPIO)}</div>` +
    `<div data-mun-tipos>${tabelaTiposMunicipioHtml(itens, ORDEM_PADRAO_TIPOS_MUNICIPIO, total, m.populacao, m.uf)}</div>` +
    `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use o seletor). O CSV acompanha a ordem ativa.</p></section>`
  );
}

function secaoComparacoes({ dados, codigo, tipos }: Contexto): string {
  const m = dados.municipios[codigo]!;
  const linha = dados.frota.municipios[codigo] ?? [];
  const uf = agregar(dados.frota, dados.municipios, mesmaUf(codigo));
  const br = agregar(dados.frota, dados.municipios);
  const linhas = tipos
    .filter((t) => dados.frota.colunas.includes(t.coluna))
    .map((t) => {
      const i = dados.frota.colunas.indexOf(t.coluna);
      const cidade = porMilHabitantes(linha[i] ?? 0, m.populacao);
      const e = taxaPorMil(uf[i]!);
      const b = taxaPorMil(br[i]!);
      const cmp =
        cidade !== null && b !== null && b > 0
          ? `${cidade >= b ? "+" : "−"}${formatarDecimal(Math.abs(cidade / b - 1) * 100)}%`
          : "–";
      return (
        `<tr${t.coluna === "TOTAL" ? ' class="destaque"' : ""}><th scope="row">${esc(t.rotulo)}</th>` +
        `<td class="num" data-rotulo="Município">${taxa(cidade)}</td><td class="num" data-rotulo="Estado (${esc(m.uf)})">${taxa(e)}</td>` +
        `<td class="num" data-rotulo="Brasil">${taxa(b)}</td><td class="num" data-rotulo="vs. Brasil">${cmp}</td></tr>`
      );
    })
    .join("");
  return (
    `<section class="secao"><h3>Comparação por 1.000 habitantes</h3>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Tipo</th><th scope="col" class="num">Município</th><th scope="col" class="num">Estado (${esc(dados.municipios[codigo]!.uf)})</th><th scope="col" class="num">Brasil</th><th scope="col" class="num">Município vs. Brasil</th></tr></thead>` +
    `<tbody>${linhas}</tbody></table></div>` +
    `<p class="nota">Médias do estado e do Brasil: total de veículos dividido pela população total, por 1.000 habitantes.</p></section>`
  );
}

/** Indicadores da tabela "Posição no ranking" com link para `#/ranking/municipios`. */
export type IndicadorPosicaoRanking =
  "total" | "por-mil" | "automoveis-por-mil";

/**
 * Hash do ranking de municípios para a posição clicável.
 * `pop: 0` garante que qualquer município (mesmo pequeno) aparece no ranking.
 */
export function hrefPosicaoRankingMunicipio(
  indicador: IndicadorPosicaoRanking,
  uf: string | null,
): string {
  return hashRankingMunicipios({
    indicador,
    tipo: "TOTAL",
    regiao: null,
    uf: uf ? uf.toUpperCase() : null,
    pop: 0,
    porte: "",
    ordem: { coluna: "valor", crescente: false },
    q: "",
  });
}

function secaoRankings({ dados, codigo }: Contexto): string {
  const total = valoresPorCodigo(dados.frota, "TOTAL");
  const taxas = taxasPorMil(total, dados.municipios);
  const automoveis = valoresPorCodigo(dados.frota, "AUTOMOVEL");
  const taxasAutos = taxasPorMil(automoveis, dados.municipios);
  const filtroUf = mesmaUf(codigo);
  const ufSigla = dados.municipios[codigo]!.uf;
  const nomeEstado = nomeUf(dados, codigo);
  const cel = (
    p: ReturnType<typeof posicao>,
    indicador: IndicadorPosicaoRanking,
    ufColuna: string | null,
  ) =>
    p
      ? `<a href="${esc(hrefPosicaoRankingMunicipio(indicador, ufColuna))}" title="Abrir ranking correspondente">${formatarInteiro(p.posicao)}º de ${formatarInteiro(p.de)}</a>`
      : "–";
  const linha = (
    rotulo: string,
    v: Map<string, number>,
    indicador: IndicadorPosicaoRanking,
  ) =>
    `<tr><th scope="row">${rotulo}</th>` +
    `<td class="num">${cel(posicao(v, codigo, filtroUf), indicador, ufSigla)}</td>` +
    `<td class="num">${cel(posicao(v, codigo), indicador, null)}</td></tr>`;
  return (
    `<section class="secao"><h3>Posição no ranking</h3>` +
    `<div class="tabela-rolagem"><table class="tabela">` +
    `<thead><tr><th scope="col">Critério</th><th scope="col" class="num">Em ${esc(nomeEstado)}</th><th scope="col" class="num">No Brasil</th></tr></thead>` +
    `<tbody>` +
    `${linha("Total de veículos", total, "total")}` +
    `${linha("Veículos por 1.000 hab.", taxas, "por-mil")}` +
    `${linha("Automóveis por 1.000 hab.", taxasAutos, "automoveis-por-mil")}` +
    `</tbody></table></div>` +
    `<p class="nota">1º = maior valor. Municípios empatados recebem a mesma posição.</p></section>`
  );
}

/** Ranking e mapa lado a lado em telas largas. */
function secaoRankingsELocalizacao(ctx: Contexto): string {
  return `<div class="pagina-colunas">${secaoRankings(ctx)}${secaoLocalizacao(ctx)}</div>`;
}

/** Legenda do mapa de localização, sem repetir o nome quando a cidade tem o nome do estado. */
export function legendaLocalizador(
  nome: string,
  uf: string,
  nomeEstado: string,
): string {
  if (uf === "DF") return `Localização de ${nome} no Distrito Federal.`;
  if (nome === nomeEstado) return `${nome} em destaque no mapa do estado.`;
  return `Localização de ${nome} no estado: ${nomeEstado}.`;
}

function secaoLocalizacao({ dados, codigo, geo }: Contexto): string {
  const svg = svgLocalizador(geo, codigo);
  if (!svg) return "";
  return (
    `<section class="secao"><h3>Localização</h3><figure class="localizador-figura">${svg}` +
    `<figcaption>${esc(legendaLocalizador(dados.municipios[codigo]!.nome, dados.municipios[codigo]!.uf, nomeUf(dados, codigo)))}</figcaption></figure></section>`
  );
}

/** Indicador sutil de veículos/1.000 hab. vs a cidade atual. */
function deltaPorMil(peer: number | null, atual: number | null): string {
  if (peer === null || atual === null || atual <= 0) return "";
  const diff = peer - atual;
  if (Math.abs(diff) < 0.05) {
    return `<span class="pp-delta pp-delta-igual" title="Quase igual a esta cidade">≈</span>`;
  }
  const sinal = diff > 0 ? "+" : "−";
  const cls = diff > 0 ? "pp-delta-mais" : "pp-delta-menos";
  return `<span class="pp-delta ${cls}" title="Diferença vs esta cidade">${sinal}${formatarPorMil(Math.abs(diff))}</span>`;
}

function cartaoParecida(
  p: CidadeParecida,
  porMilAtual: number | null,
  anoPop: number,
): string {
  const pop = p.populacao > 0 ? formatarInteiro(p.populacao) : "sem dados";
  const frota = p.total === null ? "sem dados" : formatarInteiro(p.total);
  const porMil = p.porMil === null ? "–" : formatarPorMil(p.porMil);
  return (
    `<li class="pp-item">` +
    `<div class="pp-principal">` +
    // Estrela compacta ao lado do link (btn-favorito soIcone); oculta em @media print.
    htmlNomeCidadeParecida(p) +
    `<a class="pp-comparar" href="${esc(p.hashComparar)}">Comparar</a>` +
    `</div>` +
    `<dl class="pp-metas">` +
    `<div><dt>População (${anoPop})</dt><dd>${pop}</dd></div>` +
    `<div><dt>Frota total</dt><dd>${frota}</dd></div>` +
    `<div><dt>Veículos/1.000 hab.</dt><dd>${porMil}${deltaPorMil(p.porMil, porMilAtual)}</dd></div>` +
    `</dl>` +
    `</li>`
  );
}

/** Entradas com frota TOTAL da mesma UF (e demais) para o helper puro. */
function entradasFrotaEstado(dados: Dados): MunicipioFrotaEstado[] {
  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  const out: MunicipioFrotaEstado[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    const total = totais.get(codigo);
    if (total === undefined || !Number.isFinite(total)) continue;
    out.push({ codigo, nome: m.nome, uf: m.uf, total });
  }
  return out;
}

/** Chips de municípios vizinhos no ranking estadual por frota. */
function secaoFrotaParecidaEstado({ dados, codigo }: Contexto): string {
  const m = dados.municipios[codigo];
  if (!m) return "";
  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  const totalAtual = totais.get(codigo);
  if (totalAtual === undefined || !Number.isFinite(totalAtual)) return "";

  const atual: MunicipioFrotaEstado = {
    codigo,
    nome: m.nome,
    uf: m.uf,
    total: totalAtual,
  };
  const r = municipiosParecidosNoEstado(atual, entradasFrotaEstado(dados));
  if (!r.vizinhas.length) return "";

  const nomeEstado = dados.meta.ufs[m.uf] ?? m.uf;
  const chips = r.vizinhas
    .map(
      (v) =>
        `<a class="exc-vizinha-chip" href="${esc(hashMunicipio(v.codigo, v.nome))}">${esc(v.nome)} (${formatarCompacto(v.total)})</a>`,
    )
    .join("");
  const comparar = r.compararSemelhantes
    ? `<a class="cmp-link-cidade" href="${esc(r.compararSemelhantes)}">Comparar com semelhantes</a>`
    : "";
  return (
    `<section class="secao exc-vizinhas">` +
    `<h3>Frota parecida em ${esc(nomeEstado)}</h3>` +
    `<div class="exc-vizinhas-chips">${chips}</div>` +
    (comparar ? `<p class="exc-vizinhas-acoes">${comparar}</p>` : "") +
    `</section>`
  );
}

function secaoCidadesParecidas({ dados, codigo }: Contexto): string {
  const r: CidadesParecidas | null = calcularCidadesParecidas(dados, codigo);
  if (!r || r.peers.length === 0) return "";
  const m = dados.municipios[codigo]!;
  const totalAtual = valoresPorCodigo(dados.frota, "TOTAL").get(codigo);
  const porMilAtual =
    totalAtual === undefined ? null : porMilHabitantes(totalAtual, m.populacao);
  const ano = dados.meta.populacao.ano;
  const botaoTop2 =
    r.peers.length >= 2
      ? `<a class="cmp-link-cidade pp-botao-top2" href="${esc(r.hashCompararTop2)}">Comparar com as 2 mais próximas</a>`
      : "";
  return (
    `<section class="secao pp-secao" aria-labelledby="pp-titulo">` +
    `<div class="pp-cabecalho">` +
    `<div class="pp-titulos">` +
    `<h3 id="pp-titulo">Cidades de porte parecido</h3>` +
    `<p class="pp-subtitulo">${esc(r.subtitulo)}</p>` +
    `</div>${botaoTop2}</div>` +
    `<ul class="pp-lista">` +
    r.peers.map((p) => cartaoParecida(p, porMilAtual, ano)).join("") +
    `</ul>` +
    `<p class="nota">Ordenado pela proximidade de população` +
    (m.populacao > 0 ? "" : " (frota total, sem população nesta cidade)") +
    `. Clique em Comparar para abrir o comparador lado a lado.</p>` +
    `</section>`
  );
}

function secaoFontes({ dados }: Contexto): string {
  const { meta } = dados;
  const publicado = meta.senatran.modificado_em
    ? `, modificado em ${formatarData(meta.senatran.modificado_em)}`
    : "";
  return (
    `<section class="secao fontes"><h3>Fontes</h3><p>` +
    `<a href="${esc(meta.senatran.url)}" rel="noopener">SENATRAN – frota por município e tipo, ${esc(formatarMes(meta.mes_referencia))}</a>${publicado}. ` +
    `População: <a href="https://sidra.ibge.gov.br/tabela/6579" rel="noopener">IBGE, estimativas ${meta.populacao.ano}</a>. ` +
    `Malha e nomes: IBGE.</p></section>`
  );
}

export function renderizarMunicipio(
  container: HTMLElement,
  dados: Dados,
  codigo: string,
  geo: MunicipioFeature,
): void {
  const voltar = `<p><a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a> · ${botaoCopiarLink()} · ${botaoImprimir()}</p>`;
  const voltarComMapa =
    `<p><a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a> · ` +
    `<a href="${esc(linkMapaFoco({ tipo: "municipio", codigo }))}">Ver no mapa</a> · ` +
    `${botaoFavorito(codigo)} · ${botaoCopiarLink()} · ${botaoCopiarResumo()} · ${botaoBaixarCsv()} · ${botaoBaixarCartao()} · ${botaoImprimir()} · ` +
    `<button type="button" class="copiar-link" data-mun-aleatorio title="Abrir outro município aleatório do Brasil">Outro município</button></p>`;
  const m = dados.municipios[codigo];
  if (!m) {
    container.innerHTML = `${voltar}<h2>Município não encontrado</h2><p>Não há dados para o código ${esc(codigo)}.</p>`;
    document.title = tituloPagina("Município não encontrado");
    return;
  }
  const ctx: Contexto = {
    dados,
    codigo,
    geo,
    tipos: ordenarTipos(dados.meta.tipos),
  };
  container.innerHTML = voltarComMapa + SECOES.map((s) => s(ctx)).join("");
  document.title = tituloMunicipio(m.nome, m.uf);
  container
    .querySelector("[data-mun-aleatorio]")
    ?.addEventListener("click", () => {
      const pool = Object.entries(dados.municipios).map(([c, mun]) => ({
        codigo: c,
        nome: mun.nome,
      }));
      const sorteado = sortearMunicipioAleatorio(pool, codigo);
      if (!sorteado) return;
      window.location.hash = hashMunicipio(sorteado.codigo, sorteado.nome);
    });
  conectarCopiarResumo(container, () => {
    const totalMap = valoresPorCodigo(dados.frota, "TOTAL");
    const total = totalMap.get(codigo) ?? 0;
    return resumoTextoMunicipio({
      nome: m.nome,
      uf: m.uf,
      mes: dados.frota.mes,
      total,
      porMil: porMilHabitantes(total, m.populacao),
      posicaoBrasil: posicao(totalMap, codigo),
      posicaoEstado: posicao(totalMap, codigo, mesmaUf(codigo)),
      populacao: m.populacao,
      url: window.location.href,
    });
  });
  ligarOrdenacaoTipos(container, dados, codigo, ctx.tipos);
  void preencherMarcasModelos(container, dados, codigo);
  void preencherDimensoes(container, dados, codigo);
  void preencherEvolucao(container, dados, codigo);
}

/** Ordenação clicável + CSV na ordem ativa da tabela Veículos por tipo. */
function ligarOrdenacaoTipos(
  container: HTMLElement,
  dados: Dados,
  codigo: string,
  tipos: readonly Tipo[],
): void {
  const secao = container.querySelector<HTMLElement>("[data-mun-tipos-secao]");
  if (!secao) return;
  const m = dados.municipios[codigo];
  if (!m) return;
  const linha = dados.frota.municipios[codigo] ?? [];
  const total = linha[dados.frota.colunas.indexOf("TOTAL")] ?? 0;
  const base = linhasTiposMunicipio(dados, codigo, tipos);
  let ordem: EstadoOrdemTiposMun = { ...ORDEM_PADRAO_TIPOS_MUNICIPIO };

  const redesenhar = (manterFoco?: string) => {
    const area = secao.querySelector<HTMLElement>("[data-mun-tipos]");
    if (area) {
      area.innerHTML = tabelaTiposMunicipioHtml(
        base,
        ordem,
        total,
        m.populacao,
        m.uf,
      );
    }
    const sel = secao.querySelector<HTMLSelectElement>(".mun-tipos-ordem");
    if (sel) sel.value = ordem.coluna;
    if (manterFoco) {
      secao
        .querySelector<HTMLButtonElement>(
          `.mun-tipos-ordenar[data-ordem="${manterFoco}"]`,
        )
        ?.focus({ preventScroll: true });
    }
  };

  secao.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-mun-tipos-csv]")) {
      baixarCsv(
        nomeArquivoCsvTiposMunicipio(slugNome(m.nome), m.uf),
        csvTiposMunicipio(ordenarLinhasTiposMunicipio(base, ordem)),
      );
      return;
    }
    const b = t?.closest?.(".mun-tipos-ordenar");
    if (!b) return;
    const v = b.getAttribute("data-ordem") ?? "";
    if (!ehColunaOrdemTiposMun(v)) return;
    ordem = proximaOrdemTiposMunicipio(ordem, v);
    redesenhar(v);
  });

  secao
    .querySelector<HTMLSelectElement>(".mun-tipos-ordem")
    ?.addEventListener("change", (ev) => {
      const v = (ev.target as HTMLSelectElement).value;
      if (!ehColunaOrdemTiposMun(v)) return;
      ordem = {
        coluna: v,
        crescente: direcaoInicialOrdemTiposMun(v),
      };
      redesenhar();
    });
}
