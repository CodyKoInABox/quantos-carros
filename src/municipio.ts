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
  rotulo: string;
  qtd: number;
  /** Percentual 0–100 da frota total; null se o total for 0. */
  pct: number | null;
  porMil: number | null;
}

/** Tipos do município na ordem da tabela (quantidade desc, sem TOTAL). */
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
        rotulo: t.rotulo,
        qtd,
        pct: total > 0 ? (qtd / total) * 100 : null,
        porMil: porMilHabitantes(qtd, m.populacao),
      };
    })
    .sort((a, b) => b.qtd - a.qtd || a.rotulo.localeCompare(b.rotulo, "pt-BR"));
}

/** CSV da composição por tipo de veículo (ordem da tabela). */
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

function secaoTipos({ dados, codigo, tipos }: Contexto): string {
  const m = dados.municipios[codigo]!;
  const linha = dados.frota.municipios[codigo] ?? [];
  const idx = (c: string) => dados.frota.colunas.indexOf(c);
  const total = linha[idx("TOTAL")] ?? 0;
  const itens = tipos
    .filter((t) => t.coluna !== "TOTAL" && idx(t.coluna) >= 0)
    .map((t) => ({
      coluna: t.coluna,
      rotulo: t.rotulo,
      valor: linha[idx(t.coluna)] ?? 0,
    }))
    .sort((a, b) => b.valor - a.valor);
  const maior = Math.max(1, ...itens.map((i) => i.valor));
  const linhas = itens
    .map((i) => {
      const pm = porMilHabitantes(i.valor, m.populacao);
      const href = hrefRankingTipoVeiculo(i.coluna, { uf: m.uf });
      const title = `Ver ranking de municípios por ${i.rotulo}`;
      return (
        `<tr><th scope="row"><a href="${esc(href)}" class="tabela-posicao-link" title="${esc(title)}">${esc(i.rotulo)}</a></th>` +
        `<td class="num">${formatarInteiro(i.valor)}</td>` +
        `<td class="num" data-rotulo="% do total">${pct(i.valor, total)}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${taxa(pm)}</td>` +
        `<td class="barra-celula"><span class="barra" style="width:${((i.valor / maior) * 100).toFixed(1)}%"></span></td></tr>`
      );
    })
    .join("");
  const valores = valoresPorTipoDeLinha(dados.frota.colunas, linha);
  return (
    `<section class="secao"><div class="mm-subcabecalho"><h3>Veículos por tipo</h3>${botaoCsvTabela("data-mun-tipos-csv")}</div>` +
    renderizarComposicaoFrota(valores, total) +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Tipo</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% do total</th><th scope="col" class="num">Por 1.000 hab.</th><th scope="col"><span class="sr-only">Gráfico</span></th></tr></thead>` +
    `<tbody>${linhas}</tbody>` +
    `<tfoot><tr><th scope="row">Total</th><td class="num">${formatarInteiro(total)}</td><td class="num">${pct(total, total)}</td><td class="num">${taxa(porMilHabitantes(total, m.populacao))}</td><td></td></tr></tfoot>` +
    `</table></div>` +
    `<p class="nota">Ordenado pela quantidade.</p></section>`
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
    ordem: "desc",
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
    `<a class="pp-nome" href="${esc(p.hash)}">${esc(p.nome)} <span class="pp-uf">${esc(p.uf)}</span></a>` +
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
    `${botaoFavorito(codigo)} · ${botaoCopiarLink()} · ${botaoBaixarCsv()} · ${botaoBaixarCartao()} · ${botaoImprimir()} · ` +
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
  container
    .querySelector("[data-mun-tipos-csv]")
    ?.addEventListener("click", () => {
      baixarCsv(
        nomeArquivoCsvTiposMunicipio(slugNome(m.nome), m.uf),
        csvTiposMunicipio(linhasTiposMunicipio(dados, codigo, ctx.tipos)),
      );
    });
  void preencherMarcasModelos(container, dados, codigo);
  void preencherDimensoes(container, dados, codigo);
  void preencherEvolucao(container, dados, codigo);
}
