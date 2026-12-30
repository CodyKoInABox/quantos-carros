/**
 * Outras regiões do Brasil: as demais grandes regiões ordenadas por frota
 * total, com atalho de comparação (atual + vizinhas mais próximas em frota).
 * Contas puras + markup dos cartões (CSS em parecidas-moderno.css +
 * regiao-ux-moderno.css).
 */

import "./parecidas-moderno.css";
import "./regiao-ux-moderno.css";
import { MAX_ITENS, hashCompararRegioes } from "./comparar-mm-rotas";
import { esc } from "./html";
import { hashRegiao } from "./rotas";

/** Quantas regiões vizinhas cabem no comparador além da atual. */
export const LIMITE_COMPARAR_REGIOES = Math.max(0, MAX_ITENS - 1);

export interface RegiaoFrota {
  slug: string;
  nome: string;
  total: number;
}

export interface OutrasRegioesBrasil {
  /** As demais regiões (sem a atual), frota total desc. */
  outras: RegiaoFrota[];
  /** Até `LIMITE_COMPARAR_REGIOES` mais próximas por |Δ frota|. */
  paraComparar: RegiaoFrota[];
  /** Hash `#/comparar/regioes?itens=…` com atual + paraComparar, ou null. */
  compararRegioes: string | null;
}

/** Ordenação: frota desc, desempate determinístico por slug. */
export function compararRankingFrotaRegiao(
  a: RegiaoFrota,
  b: RegiaoFrota,
): number {
  return b.total - a.total || a.slug.localeCompare(b.slug);
}

/**
 * Até `limite` regiões mais próximas por diferença absoluta de frota
 * (desempate: frota desc, depois slug). Exclui a região atual.
 */
export function regioesMaisProximasPorFrota(
  atual: RegiaoFrota,
  candidatas: readonly RegiaoFrota[],
  limite = LIMITE_COMPARAR_REGIOES,
): RegiaoFrota[] {
  if (limite <= 0) return [];
  const s = atual.slug.toLowerCase();
  return candidatas
    .filter((c) => c.slug.toLowerCase() !== s)
    .sort(
      (a, b) =>
        Math.abs(a.total - atual.total) - Math.abs(b.total - atual.total) ||
        b.total - a.total ||
        a.slug.localeCompare(b.slug),
    )
    .slice(0, limite);
}

/**
 * Outras regiões do Brasil a partir do conjunto das 5 grandes regiões.
 * Devolve as demais ordenadas por frota total desc e o atalho de comparação
 * (atual + até `LIMITE_COMPARAR_REGIOES` vizinhas), respeitando `MAX_ITENS`
 * de `#/comparar/regioes`.
 */
export function outrasRegioesDoBrasilPorFrota(
  atual: RegiaoFrota,
  todas: readonly RegiaoFrota[],
): OutrasRegioesBrasil {
  const s = atual.slug.toLowerCase();
  const ranking = [...todas]
    .map((r) => ({
      slug: r.slug.toLowerCase(),
      nome: r.nome,
      total: r.total,
    }))
    .sort(compararRankingFrotaRegiao);

  const atualNorm = ranking.find((r) => r.slug === s);
  if (!atualNorm || ranking.length <= 1) {
    return { outras: [], paraComparar: [], compararRegioes: null };
  }

  const outras = ranking.filter((r) => r.slug !== s);
  const paraComparar = regioesMaisProximasPorFrota(
    atualNorm,
    ranking,
    LIMITE_COMPARAR_REGIOES,
  );
  const compararRegioes =
    paraComparar.length >= 1
      ? hashCompararRegioes([
          atualNorm.slug,
          ...paraComparar.map((r) => r.slug),
        ])
      : null;

  return { outras, paraComparar, compararRegioes };
}

/**
 * Metas secundárias (população, veículos/1.000, …) em `<details>` —
 * divulgação progressiva no cartão de região.
 * Valores já vêm formatados; não inventa números.
 */
export function htmlMetasSecundariasRegiao(
  itens: readonly { rotulo: string; valor: string }[],
): string {
  if (itens.length === 0) return "";
  const linhas = itens
    .map((i) => `<div><dt>${esc(i.rotulo)}</dt><dd>${esc(i.valor)}</dd></div>`)
    .join("");
  return (
    `<details class="pp-mais rp-mais">` +
    `<summary>Mais números</summary>` +
    `<dl class="pp-metas rp-metas">${linhas}</dl>` +
    `</details>`
  );
}

export interface CartaoRegiaoParecidaOpcoes {
  /** Metas já formatadas (ex.: população, veículos/1.000). */
  metasSecundarias?: readonly { rotulo: string; valor: string }[];
}

/**
 * Cartão limpo de outra região: nome + frota total (métrica-chave).
 * `frotaFormatada` já vem pronta (ex.: formatarCompacto / formatarInteiro).
 * Metas secundárias ficam sob demanda (`Mais números`).
 */
export function htmlCartaoRegiaoParecida(
  r: Pick<RegiaoFrota, "slug" | "nome">,
  frotaFormatada: string,
  opcoes: CartaoRegiaoParecidaOpcoes = {},
): string {
  const href = hashRegiao(r.slug);
  const mais = htmlMetasSecundariasRegiao(opcoes.metasSecundarias ?? []);
  return (
    `<li class="pp-item rp-item rp-ux">` +
    `<div class="pp-principal">` +
    `<a class="pp-nome" href="${esc(href)}">${esc(r.nome)}</a>` +
    `</div>` +
    `<p class="pp-frota-rotulo rp-metrica">Frota total <strong>${esc(frotaFormatada)}</strong></p>` +
    mais +
    `</li>`
  );
}

export interface ItemListaRegiaoParecida {
  slug: string;
  nome: string;
  frotaFormatada: string;
  metasSecundarias?: readonly { rotulo: string; valor: string }[];
}

/**
 * Lista de cartões das outras regiões (mesmo visual de cidades parecidas).
 */
export function htmlListaRegioesParecidas(
  regioes: readonly ItemListaRegiaoParecida[],
): string {
  if (regioes.length === 0) return "";
  return (
    `<ul class="pp-lista">` +
    regioes
      .map((r) =>
        htmlCartaoRegiaoParecida(
          { slug: r.slug, nome: r.nome },
          r.frotaFormatada,
          { metasSecundarias: r.metasSecundarias },
        ),
      )
      .join("") +
    `</ul>`
  );
}
