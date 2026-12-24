/**
 * Pódio visual compacto do Top 3 nas listagens `#/ranking?tipo=marcas` e
 * `#/ranking?tipo=modelos`. Seleção pura (sem fetch) a partir da lista já
 * carregada; em modelos, sempre exclui `"Sem modelo informado"`.
 * Estilos isolados em `mm-podio-moderno.css` + `mm-ranking-ux-moderno.css` +
 * `marcas-leitura-moderno.css` + `rankings-tabela-moderno.css`.
 */

import "./mm-podio-moderno.css";
import "./mm-ranking-ux-moderno.css";
import "./marcas-leitura-moderno.css";
import "./rankings-tabela-moderno.css";

import { hashCompararMM } from "./comparar-mm-rotas";
import { eModeloSemInformacaoPorChave } from "./dados-mm";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { pct } from "./municipio-mm";
import { hashMarca, hashModelo } from "./rotas";

export type TipoPodioMM = "marcas" | "modelos";

/** Item mínimo da lista já montada (ranking filtrado ou nacional). */
export interface ItemPodioMM {
  /** Slug da marca ou `marca/modelo`. */
  chave: string;
  nome: string;
  qtd: number;
  /** Posição oficial no ranking completo (1-based), se conhecida. */
  pos?: number;
}

export interface EntradaPodioMM {
  /** Medalha visual `#1`…`#3` (ordem no pódio). */
  medalha: 1 | 2 | 3;
  chave: string;
  nome: string;
  qtd: number;
  /** Fração 0–1 sobre o total da categoria (frota do lugar). */
  participacao: number;
  /** Link da ficha (`#/marca/…` ou `#/modelo/…`). */
  href: string;
  /** Posição oficial preservada, se houver. */
  posOficial: number | null;
}

export interface PodioMM {
  tipo: TipoPodioMM;
  itens: EntradaPodioMM[];
  /** Total da categoria usado no % (frota do Brasil/UF). */
  totalCategoria: number;
  /**
   * `true` quando o pódio veio do Top 3 sem filtro (fallback nacional da
   * aba), com rótulo `"Top 3 no Brasil"`.
   */
  nacional: boolean;
  rotulo: string;
  /** `#/comparar/…?itens=top1,top2` — `null` com menos de 2 elegíveis. */
  hrefDuelo: string | null;
}

export interface OpcoesPodioMM {
  /**
   * Lista completa (sem busca) da aba atual — usada quando o filtro zera
   * os elegíveis e se prefere o Top 3 nacional com rótulo claro.
   */
  nacionais?: readonly ItemPodioMM[];
  /** Preserva `?com_modelo=1` no hash do duelo (só marcas). */
  comModelo?: boolean;
  /**
   * Quando `true` (padrão) e o filtro zera os elegíveis, usa `nacionais`
   * com rótulo `"Top 3 no Brasil"`. Com 1–2 no recorte, o pódio sempre
   * se adapta (mostra só esses cards).
   */
  preferirNacionalSeVazio?: boolean;
}

/** True se a entrada é a genérica `"Sem modelo informado"` do RENAVAM. */
export function itemPodioSemModeloInformado(
  tipo: TipoPodioMM,
  item: Pick<ItemPodioMM, "chave" | "nome">,
): boolean {
  if (tipo !== "modelos") return false;
  return eModeloSemInformacaoPorChave(item.chave, item.nome);
}

/** Itens elegíveis ao pódio (ordem da lista; em modelos, sem genéricos). */
export function itensElegiveisPodioMM(
  tipo: TipoPodioMM,
  itens: readonly ItemPodioMM[],
): ItemPodioMM[] {
  const out: ItemPodioMM[] = [];
  const vistos = new Set<string>();
  for (const it of itens) {
    if (itemPodioSemModeloInformado(tipo, it)) continue;
    const chave = (it.chave ?? "").trim();
    if (!chave || vistos.has(chave)) continue;
    if (!Number.isFinite(it.qtd) || it.qtd < 0) continue;
    vistos.add(chave);
    out.push({
      chave,
      nome: it.nome,
      qtd: it.qtd,
      pos: it.pos,
    });
  }
  return out;
}

/** Link da ficha a partir da chave do ranking. */
export function hrefFichaPodioMM(tipo: TipoPodioMM, chave: string): string {
  const c = chave.trim().toLowerCase();
  if (tipo === "marcas") return hashMarca(c);
  const i = c.indexOf("/");
  if (i <= 0 || i === c.length - 1) return hashMarca(c);
  return hashModelo(c.slice(0, i), c.slice(i + 1));
}

/** Hash do duelo Top 1 × Top 2 (`#/comparar/marcas|modelos?itens=…`). */
export function hrefDueloPodioMM(
  tipo: TipoPodioMM,
  itens: readonly Pick<ItemPodioMM, "chave">[],
  comModelo = false,
): string | null {
  if (itens.length < 2) return null;
  const a = itens[0]!.chave.trim();
  const b = itens[1]!.chave.trim();
  if (!a || !b || a === b) return null;
  return hashCompararMM(tipo, [a, b], {
    comModelo: tipo === "marcas" && comModelo,
  });
}

function montarEntradas(
  tipo: TipoPodioMM,
  elegiveis: readonly ItemPodioMM[],
  totalCategoria: number,
): EntradaPodioMM[] {
  const top = elegiveis.slice(0, 3);
  const total =
    Number.isFinite(totalCategoria) && totalCategoria > 0 ? totalCategoria : 0;
  return top.map((it, i) => ({
    medalha: (i + 1) as 1 | 2 | 3,
    chave: it.chave,
    nome: it.nome,
    qtd: it.qtd,
    participacao: total > 0 ? it.qtd / total : 0,
    href: hrefFichaPodioMM(tipo, it.chave),
    posOficial:
      it.pos != null && Number.isFinite(it.pos) ? Math.trunc(it.pos) : null,
  }));
}

/**
 * Seleciona até 3 líderes da lista já carregada (sem requisição extra).
 * Em `modelos`, **sempre** exclui `"Sem modelo informado"`.
 *
 * - Com ≥ 3 elegíveis no recorte: Top 3 do recorte.
 * - Com 1–2: pódio adaptado (só esses cards).
 * - Com 0 e `preferirNacionalSeVazio` (padrão) + `nacionais`: Top 3
 *   nacional da aba com rótulo `"Top 3 no Brasil"`.
 * - Sem elegíveis e sem nacional: `null`.
 */
export function selecionarPodioMM(
  tipo: TipoPodioMM,
  linhas: readonly ItemPodioMM[],
  totalCategoria: number,
  opcoes: OpcoesPodioMM = {},
): PodioMM | null {
  const preferirNacional = opcoes.preferirNacionalSeVazio !== false;
  const comModelo = !!opcoes.comModelo;
  const doRecorte = itensElegiveisPodioMM(tipo, linhas);
  const nacionais = opcoes.nacionais
    ? itensElegiveisPodioMM(tipo, opcoes.nacionais)
    : [];

  let fonte: ItemPodioMM[];
  let nacional: boolean;

  if (doRecorte.length > 0) {
    fonte = doRecorte;
    nacional = false;
  } else if (preferirNacional && nacionais.length > 0) {
    fonte = nacionais;
    nacional = true;
  } else {
    return null;
  }

  const total =
    Number.isFinite(totalCategoria) && totalCategoria > 0 ? totalCategoria : 0;
  const itens = montarEntradas(tipo, fonte, total);
  if (!itens.length) return null;

  return {
    tipo,
    itens,
    totalCategoria: total,
    nacional,
    rotulo: nacional ? "Top 3 no Brasil" : "Top 3",
    hrefDuelo: hrefDueloPodioMM(tipo, itens, comModelo),
  };
}

/** Rótulo discreto do atalho de duelo. */
export function rotuloDueloPodioMM(podio: Pick<PodioMM, "itens">): string {
  if (podio.itens.length < 2) return "";
  return "Duelar #1 × #2";
}

/**
 * HTML do pódio: grid 3 colunas no desktop, empilhado no mobile.
 * Botão de duelo oculto em `@media print` via classe `mm-podio-duelo`.
 */
export function htmlPodioMM(podio: PodioMM): string {
  if (!podio.itens.length) return "";
  const cards = podio.itens
    .map((it) => {
      const med = it.medalha;
      const pctReal = pct(it.qtd, podio.totalCategoria);
      return (
        `<li class="mm-podio-card mm-podio-card-${med}">` +
        `<span class="mm-podio-medalha rm-pos rm-pos-podio-${med}" ` +
        `aria-label="Posição #${med} no pódio">#${med}</span>` +
        `<a class="mm-podio-link" href="${esc(it.href)}" ` +
        `title="${esc(it.nome)}">` +
        `<span class="mm-podio-nome">${esc(it.nome)}</span>` +
        `</a>` +
        `<span class="mm-podio-qtd">${esc(formatarInteiro(it.qtd))}</span>` +
        `<span class="mm-podio-pct">${esc(pctReal)}</span>` +
        `</li>`
      );
    })
    .join("");

  const duelo =
    podio.hrefDuelo && podio.itens.length >= 2
      ? `<a class="cmp-link-cidade mm-podio-duelo" data-mm-podio-duelo ` +
        `href="${esc(podio.hrefDuelo)}" ` +
        `title="Abrir o duelo entre o 1º e o 2º do pódio" ` +
        `aria-label="${esc(rotuloDueloPodioMM(podio))}">` +
        esc(rotuloDueloPodioMM(podio)) +
        `</a>`
      : "";

  return (
    `<section class="mm-podio mm-ranking-ux marcas-leitura rankings-tabela" data-mm-podio="${esc(podio.tipo)}" ` +
    `data-mm-podio-nacional="${podio.nacional ? "1" : "0"}" ` +
    `aria-label="${esc(podio.rotulo)}">` +
    `<div class="mm-podio-cab">` +
    `<h4 class="mm-podio-titulo">${esc(podio.rotulo)}</h4>` +
    duelo +
    `</div>` +
    `<ol class="mm-podio-lista">${cards}</ol>` +
    `</section>`
  );
}
