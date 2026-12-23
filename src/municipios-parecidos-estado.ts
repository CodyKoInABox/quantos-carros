/**
 * Municípios de frota parecida no mesmo estado: vizinhos no ranking estadual
 * por frota total. Contas puras + HTML enxuto dos cartões (CSS em
 * `./uf-blocos-moderno.css`).
 */

import "./uf-blocos-moderno.css";
import { hashComparar } from "./comparar";
import {
  htmlDeltaPorte,
  htmlMiniBarraPorte,
  hashCompararMunicipios,
  rotuloAriaComparar,
} from "./cidades-parecidas";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { hashMunicipio } from "./rotas";

export const LIMITE_PADRAO_PARECIDOS = 6;

/** Quantos cartões ficam visíveis antes do `<details>` "Ver mais vizinhos". */
export const LIMITE_VISIVEL_PARECIDOS = 3;

export interface MunicipioFrotaEstado {
  codigo: string;
  nome: string;
  uf: string;
  total: number;
}

export interface MunicipiosParecidosNoEstado {
  /** Vizinhos no ranking estadual (até `limite`), ordenados por frota desc. */
  vizinhas: MunicipioFrotaEstado[];
  /** Até 2 mais próximos por |Δ frota| (para o atalho de comparação). */
  paraComparar: MunicipioFrotaEstado[];
  /** Hash `#/comparar?cidades=…` com atual + paraComparar, ou null se vazio. */
  compararSemelhantes: string | null;
}

/** Ordenação estadual: frota desc, depois nome, depois código. */
export function compararRankingFrota(
  a: MunicipioFrotaEstado,
  b: MunicipioFrotaEstado,
): number {
  return (
    b.total - a.total ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.codigo.localeCompare(b.codigo)
  );
}

/**
 * Janela de até `limite` vizinhos no ranking, balanceando acima e abaixo do
 * índice atual. No topo ou na base, completa com o lado disponível.
 */
export function selecionarVizinhosRanking<T>(
  ranking: readonly T[],
  indiceAtual: number,
  limite: number,
): T[] {
  const n = ranking.length;
  if (n <= 1 || limite <= 0) return [];
  if (indiceAtual < 0 || indiceAtual >= n) return [];

  const half = Math.floor(limite / 2);
  let start = Math.max(0, indiceAtual - half);
  let end = start + limite + 1; // +1 inclui o atual na janela
  if (end > n) {
    end = n;
    start = Math.max(0, end - limite - 1);
  }
  return [
    ...ranking.slice(start, indiceAtual),
    ...ranking.slice(indiceAtual + 1, end),
  ];
}

/**
 * Até `limite` municípios mais próximos por diferença absoluta de frota
 * (desempate: frota desc, nome, código). Exclui o município atual.
 */
export function municipiosMaisProximosPorFrota(
  atual: MunicipioFrotaEstado,
  candidatos: readonly MunicipioFrotaEstado[],
  limite = 2,
): MunicipioFrotaEstado[] {
  if (limite <= 0) return [];
  return candidatos
    .filter((c) => c.codigo !== atual.codigo && c.uf === atual.uf)
    .sort(
      (a, b) =>
        Math.abs(a.total - atual.total) - Math.abs(b.total - atual.total) ||
        b.total - a.total ||
        a.nome.localeCompare(b.nome, "pt-BR") ||
        a.codigo.localeCompare(b.codigo),
    )
    .slice(0, limite);
}

/**
 * Vizinhos de frota parecida no mesmo estado.
 * Filtra pela `uf` do atual, ordena por frota total desc e escolhe até
 * `limite` vizinhos no ranking (balanceando acima/abaixo). UF com um só
 * município (ex.: DF) devolve lista vazia.
 */
export function municipiosParecidosNoEstado(
  atual: MunicipioFrotaEstado,
  todos: readonly MunicipioFrotaEstado[],
  limite = LIMITE_PADRAO_PARECIDOS,
): MunicipiosParecidosNoEstado {
  const daUf = todos
    .filter((m) => m.uf === atual.uf)
    .sort(compararRankingFrota);

  if (daUf.length <= 1) {
    return { vizinhas: [], paraComparar: [], compararSemelhantes: null };
  }

  const indice = daUf.findIndex((m) => m.codigo === atual.codigo);
  if (indice < 0) {
    return { vizinhas: [], paraComparar: [], compararSemelhantes: null };
  }

  const vizinhas = selecionarVizinhosRanking(daUf, indice, Math.max(0, limite));
  const paraComparar = municipiosMaisProximosPorFrota(atual, daUf, 2);
  const compararSemelhantes =
    paraComparar.length >= 1
      ? hashComparar([atual.codigo, ...paraComparar.map((m) => m.codigo)])
      : null;

  return { vizinhas, paraComparar, compararSemelhantes };
}

/** Parte vizinhos em visíveis + cauda longa (divulgação progressiva). */
export function partirParecidosVisivel<T>(
  itens: readonly T[],
  limite = LIMITE_VISIVEL_PARECIDOS,
): { visiveis: T[]; resto: T[] } {
  if (itens.length <= limite) return { visiveis: [...itens], resto: [] };
  return {
    visiveis: itens.slice(0, limite) as T[],
    resto: itens.slice(limite) as T[],
  };
}

/**
 * Cartão de vizinho de frota no mesmo estado (lista `pp-item`).
 * Sem estrela — o bloco é só comparação de frota.
 */
export function htmlCartaoFrotaParecidaEstado(
  v: MunicipioFrotaEstado,
  opcoes: {
    codigoAtual: string;
    nomeAtual: string;
    totalAtual: number;
    maxFrota: number;
  },
): string {
  const frota = formatarInteiro(v.total);
  const aria = rotuloAriaComparar(opcoes.nomeAtual, v.nome);
  const href = hashCompararMunicipios(opcoes.codigoAtual, v.codigo);
  return (
    `<li class="pp-item">` +
    `<div class="pp-principal">` +
    `<a class="pp-nome" href="${esc(hashMunicipio(v.codigo, v.nome))}">${esc(v.nome)} ` +
    `<span class="pp-uf">${esc(v.uf)}</span></a>` +
    `<a class="pp-comparar" href="${esc(href)}" aria-label="${esc(aria)}" title="${esc(aria)}">Comparar</a>` +
    `</div>` +
    `<div class="pp-comparativo">` +
    `<div class="pp-comparativo-topo">` +
    `<span class="pp-frota-rotulo">Frota total <strong>${frota}</strong></span>` +
    htmlDeltaPorte(v.total, opcoes.totalAtual) +
    `</div>` +
    htmlMiniBarraPorte(v.total, opcoes.maxFrota) +
    `</div>` +
    `</li>`
  );
}

/**
 * Lista de cartões com divulgação progressiva quando há mais que
 * {@link LIMITE_VISIVEL_PARECIDOS} vizinhos.
 */
export function htmlListaFrotaParecidaEstado(
  vizinhas: readonly MunicipioFrotaEstado[],
  opcoes: {
    codigoAtual: string;
    nomeAtual: string;
    totalAtual: number;
    maxFrota: number;
    limiteVisivel?: number;
  },
): string {
  const limite = opcoes.limiteVisivel ?? LIMITE_VISIVEL_PARECIDOS;
  const { visiveis, resto } = partirParecidosVisivel(vizinhas, limite);
  const card = (v: MunicipioFrotaEstado) =>
    htmlCartaoFrotaParecidaEstado(v, opcoes);
  const lista = (itens: readonly MunicipioFrotaEstado[]) =>
    `<ul class="pp-lista">${itens.map(card).join("")}</ul>`;
  if (resto.length === 0) return lista(visiveis);
  const n = resto.length;
  const summary =
    n === 1
      ? "Ver mais 1 vizinho"
      : `Ver mais ${n.toLocaleString("pt-BR")} vizinhos`;
  return (
    lista(visiveis) +
    `<details class="uf-blocos-mais">` +
    `<summary>${esc(summary)}</summary>` +
    `<div class="uf-blocos-mais-corpo">${lista(resto)}</div>` +
    `</details>`
  );
}

/**
 * Seção completa "Frota parecida em …" (classe `uf-blocos-parecidos`).
 * Devolve `""` se não houver vizinhos.
 */
export function htmlSecaoFrotaParecidaEstado(opts: {
  nomeEstado: string;
  nomeAtual: string;
  codigoAtual: string;
  totalAtual: number;
  resultado: MunicipiosParecidosNoEstado;
}): string {
  const { vizinhas, compararSemelhantes } = opts.resultado;
  if (!vizinhas.length) return "";
  const maxFrota = Math.max(
    opts.totalAtual,
    ...vizinhas.map((v) => v.total).filter((t) => Number.isFinite(t) && t > 0),
  );
  const comparar = compararSemelhantes
    ? `<a class="cmp-link-cidade pp-botao-top2" href="${esc(compararSemelhantes)}">Comparar com semelhantes</a>`
    : "";
  return (
    `<section class="secao pp-secao uf-blocos-parecidos" aria-labelledby="fp-titulo">` +
    `<div class="pp-cabecalho">` +
    `<div class="pp-titulos">` +
    `<h3 id="fp-titulo">Frota parecida em ${esc(opts.nomeEstado)}</h3>` +
    `<p class="pp-subtitulo">Vizinhos no ranking estadual por frota total</p>` +
    `</div>${comparar}</div>` +
    htmlListaFrotaParecidaEstado(vizinhas, {
      codigoAtual: opts.codigoAtual,
      nomeAtual: opts.nomeAtual,
      totalAtual: opts.totalAtual,
      maxFrota,
    }) +
    `<p class="nota">Diferença percentual frente a ${esc(opts.nomeAtual)}. ` +
    `Clique em Comparar para abrir o comparador lado a lado.</p>` +
    `</section>`
  );
}
