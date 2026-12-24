/**
 * Estados de frota parecida: vizinhos no ranking nacional por frota total.
 * Contas puras + HTML dos cartões (CSS em `./brasil-estados-ux-moderno.css`).
 */

import "./brasil-estados-ux-moderno.css";
import "./barras-sparklines";

import { hashCompararEstados } from "./comparar-mm-rotas";
import {
  diferencaPercentualPorte,
  larguraBarraProporcional,
} from "./cidades-parecidas";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { selecionarVizinhosRanking } from "./municipios-parecidos-estado";
import { hashEstado } from "./rotas";

export const LIMITE_PADRAO_ESTADOS_PARECIDOS = 6;

/** Quantos cartões ficam visíveis antes do `<details>` "Ver mais estados". */
export const LIMITE_VISIVEL_ESTADOS_PARECIDOS = 3;

export interface EstadoFrota {
  uf: string;
  nome: string;
  total: number;
}

export interface EstadosFrotaParecida {
  /** Vizinhos no ranking nacional (até `limite`), ordenados por frota desc. */
  vizinhas: EstadoFrota[];
  /** Até 2 mais próximos por |Δ frota| (para o atalho de comparação). */
  paraComparar: EstadoFrota[];
  /** Hash `#/comparar/estados?itens=…` com atual + paraComparar, ou null se vazio. */
  compararSemelhantes: string | null;
}

/** Ordenação nacional: frota desc, desempate determinístico por sigla UF. */
export function compararRankingFrotaEstado(
  a: EstadoFrota,
  b: EstadoFrota,
): number {
  return b.total - a.total || a.uf.localeCompare(b.uf);
}

/**
 * Até `limite` estados mais próximos por diferença absoluta de frota
 * (desempate: frota desc, depois sigla UF). Exclui a UF atual.
 */
export function estadosMaisProximosPorFrota(
  atual: EstadoFrota,
  candidatos: readonly EstadoFrota[],
  limite = 2,
): EstadoFrota[] {
  if (limite <= 0) return [];
  const u = atual.uf.toUpperCase();
  return candidatos
    .filter((c) => c.uf.toUpperCase() !== u)
    .sort(
      (a, b) =>
        Math.abs(a.total - atual.total) - Math.abs(b.total - atual.total) ||
        b.total - a.total ||
        a.uf.localeCompare(b.uf),
    )
    .slice(0, limite);
}

/**
 * Vizinhos de frota parecida no ranking nacional de UFs.
 * Ordena por frota total desc (desempate por sigla) e escolhe até `limite`
 * vizinhos no ranking (balanceando acima/abaixo). Com uma só UF, devolve
 * lista vazia.
 */
export function estadosFrotaParecida(
  atual: EstadoFrota,
  todos: readonly EstadoFrota[],
  limite = LIMITE_PADRAO_ESTADOS_PARECIDOS,
): EstadosFrotaParecida {
  const u = atual.uf.toUpperCase();
  const ranking = [...todos]
    .map((e) => ({
      uf: e.uf.toUpperCase(),
      nome: e.nome,
      total: e.total,
    }))
    .sort(compararRankingFrotaEstado);

  if (ranking.length <= 1) {
    return { vizinhas: [], paraComparar: [], compararSemelhantes: null };
  }

  const indice = ranking.findIndex((e) => e.uf === u);
  if (indice < 0) {
    return { vizinhas: [], paraComparar: [], compararSemelhantes: null };
  }

  const atualNorm = ranking[indice]!;
  const vizinhas = selecionarVizinhosRanking(
    ranking,
    indice,
    Math.max(0, limite),
  );
  const paraComparar = estadosMaisProximosPorFrota(atualNorm, ranking, 2);
  const compararSemelhantes =
    paraComparar.length >= 1
      ? hashCompararEstados([atualNorm.uf, ...paraComparar.map((e) => e.uf)])
      : null;

  return { vizinhas, paraComparar, compararSemelhantes };
}

/** Parte vizinhos em visíveis + cauda longa (divulgação progressiva). */
export function partirEstadosParecidosVisivel<T>(
  itens: readonly T[],
  limite = LIMITE_VISIVEL_ESTADOS_PARECIDOS,
): { visiveis: T[]; resto: T[] } {
  if (itens.length <= limite) return { visiveis: [...itens], resto: [] };
  return {
    visiveis: itens.slice(0, limite) as T[],
    resto: itens.slice(limite) as T[],
  };
}

/** Aria-label do Comparar 1-clique (ex.: "Comparar Santa Catarina com Paraná"). */
export function rotuloAriaCompararEstados(
  nomeAtual: string,
  nomePeer: string,
): string {
  return `Comparar ${nomeAtual} com ${nomePeer}`;
}

/** Badge de diferença percentual vs o estado atual (classes `ep-delta-*`). */
export function htmlDeltaFrotaEstado(
  peer: number | null | undefined,
  atual: number | null | undefined,
): string {
  const d = diferencaPercentualPorte(peer, atual);
  const cls =
    d.classe === "mais"
      ? "ep-delta ep-delta-mais"
      : d.classe === "menos"
        ? "ep-delta ep-delta-menos"
        : d.classe === "igual"
          ? "ep-delta ep-delta-igual"
          : "ep-delta ep-delta-nulo";
  const titulo =
    d.classe === "igual"
      ? "Mesma frota deste estado"
      : d.classe === "nulo"
        ? "Diferença indisponível"
        : "Diferença percentual vs este estado";
  return `<span class="${cls}" title="${esc(titulo)}">${esc(d.rotulo)}</span>`;
}

/** Mini barra proporcional (0–100%) da frota frente ao maior do conjunto. */
export function htmlMiniBarraFrotaEstado(
  valor: number | null,
  maxFrota: number,
): string {
  const w = larguraBarraProporcional(valor, maxFrota);
  return (
    `<div class="ep-barra-trilha" aria-hidden="true">` +
    `<span class="ep-barra-preenchida" style="width:${w.toFixed(1)}%"></span>` +
    `</div>`
  );
}

/**
 * Cartão de vizinho no ranking nacional por frota.
 * Métrica-chave: frota total; Δ% e barra no mesmo bloco.
 */
export function htmlCartaoEstadoParecido(
  v: EstadoFrota,
  opcoes: {
    ufAtual: string;
    nomeAtual: string;
    totalAtual: number;
    maxFrota: number;
  },
): string {
  const frota = formatarInteiro(v.total);
  const aria = rotuloAriaCompararEstados(opcoes.nomeAtual, v.nome);
  const href = hashCompararEstados([opcoes.ufAtual, v.uf]);
  return (
    `<li class="ep-item">` +
    `<div class="ep-principal">` +
    `<a class="ep-nome" href="${esc(hashEstado(v.uf))}">${esc(v.nome)} ` +
    `<span class="ep-uf">${esc(v.uf)}</span></a>` +
    `<a class="ep-comparar" href="${esc(href)}" aria-label="${esc(aria)}" title="${esc(aria)}">Comparar</a>` +
    `</div>` +
    `<div class="ep-comparativo">` +
    `<div class="ep-comparativo-topo">` +
    `<span class="ep-frota-rotulo">Frota total <strong>${frota}</strong></span>` +
    htmlDeltaFrotaEstado(v.total, opcoes.totalAtual) +
    `</div>` +
    htmlMiniBarraFrotaEstado(v.total, opcoes.maxFrota) +
    `</div>` +
    `</li>`
  );
}

/**
 * Lista de cartões com divulgação progressiva quando há mais que
 * {@link LIMITE_VISIVEL_ESTADOS_PARECIDOS} vizinhos.
 */
export function htmlListaEstadosParecidos(
  vizinhas: readonly EstadoFrota[],
  opcoes: {
    ufAtual: string;
    nomeAtual: string;
    totalAtual: number;
    maxFrota: number;
    limiteVisivel?: number;
  },
): string {
  const limite = opcoes.limiteVisivel ?? LIMITE_VISIVEL_ESTADOS_PARECIDOS;
  const { visiveis, resto } = partirEstadosParecidosVisivel(vizinhas, limite);
  const card = (v: EstadoFrota) => htmlCartaoEstadoParecido(v, opcoes);
  const lista = (itens: readonly EstadoFrota[]) =>
    `<ul class="ep-lista">${itens.map(card).join("")}</ul>`;
  if (resto.length === 0) return lista(visiveis);
  const n = resto.length;
  const summary =
    n === 1
      ? "Ver mais 1 estado"
      : `Ver mais ${n.toLocaleString("pt-BR")} estados`;
  return (
    lista(visiveis) +
    `<details class="ep-mais">` +
    `<summary>${esc(summary)}</summary>` +
    `<div class="ep-mais-corpo">${lista(resto)}</div>` +
    `</details>`
  );
}

/**
 * Seção completa "Estados de frota parecida" (classe `ep-secao`).
 * Devolve `""` se não houver vizinhos.
 */
export function htmlSecaoEstadosFrotaParecida(opts: {
  nomeAtual: string;
  ufAtual: string;
  totalAtual: number;
  resultado: EstadosFrotaParecida;
}): string {
  const { vizinhas, compararSemelhantes } = opts.resultado;
  if (!vizinhas.length) return "";
  const maxFrota = Math.max(
    opts.totalAtual,
    ...vizinhas.map((v) => v.total).filter((t) => Number.isFinite(t) && t > 0),
  );
  const comparar = compararSemelhantes
    ? `<a class="ep-botao-top2" href="${esc(compararSemelhantes)}">Comparar com semelhantes</a>`
    : "";
  return (
    `<section class="secao ep-secao" aria-labelledby="ep-titulo">` +
    `<div class="ep-cabecalho">` +
    `<div class="ep-titulos">` +
    `<h3 id="ep-titulo">Estados de frota parecida</h3>` +
    `<p class="ep-subtitulo">Vizinhos no ranking nacional por frota total</p>` +
    `</div>${comparar}</div>` +
    htmlListaEstadosParecidos(vizinhas, {
      ufAtual: opts.ufAtual,
      nomeAtual: opts.nomeAtual,
      totalAtual: opts.totalAtual,
      maxFrota,
    }) +
    `<p class="nota ep-nota">Diferença percentual frente a ${esc(opts.nomeAtual)}. ` +
    `Clique em Comparar para abrir o comparador lado a lado.</p>` +
    `</section>`
  );
}
