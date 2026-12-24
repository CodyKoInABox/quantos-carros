/**
 * Filtro rápido dos rankings `#/ranking/estados` e `#/ranking/municipios`:
 * chips de Grande Região + busca instantânea sem acento, preservando a
 * posição oficial `#N` do ranking completo. Contas e HTML puros — sem DOM.
 * Estilos em `ranking-estados-ux-moderno.css`.
 */

import "./ranking-estados-ux-moderno.css";

import { normalizar } from "./busca";
import { botaoLimparFiltrosRanking } from "./filtros-ranking-moderno";
import { esc } from "./html";
import { REGIOES, regiaoDaUf, regiaoPorSlug } from "./regiao-estado-base";

/** Classe do `<details>` de Grande Região (divulgação progressiva). */
export const CLASSE_FILTRO_REGIAO_RECOLHIVEL = "reux-filtro-regiao";
/** Classe do wrap de busca textual. */
export const CLASSE_BUSCA_RANKING_UX = "reux-busca";
/** Classe da contagem filtrada (`aria-live`). */
export const CLASSE_CONTAGEM_FILTRO_UX = "reux-mostrando";

/** Slug IBGE de Grande Região, ou `null` (= Todas / Brasil). */
export type SlugGrandeRegiao =
  null | "norte" | "nordeste" | "centro-oeste" | "sudeste" | "sul";

/**
 * Ordem das pílulas: Todas + 5 regiões (Centro-Oeste antes de Sudeste/Sul,
 * como no enunciado do filtro rápido).
 */
export const CHIPS_GRANDE_REGIAO: readonly {
  slug: Exclude<SlugGrandeRegiao, null> | null;
  rotulo: string;
}[] = [
  { slug: null, rotulo: "Todas" },
  { slug: "norte", rotulo: "Norte" },
  { slug: "nordeste", rotulo: "Nordeste" },
  { slug: "centro-oeste", rotulo: "Centro-Oeste" },
  { slug: "sudeste", rotulo: "Sudeste" },
  { slug: "sul", rotulo: "Sul" },
];

/** Confirma que o slug é uma das 5 Grandes Regiões (ou `null`/`""` → Todas). */
export function normalizarSlugGrandeRegiao(
  slug: string | null | undefined,
): SlugGrandeRegiao {
  if (slug == null || slug === "") return null;
  const r = regiaoPorSlug(slug);
  if (!r) return null;
  return r.slug as Exclude<SlugGrandeRegiao, null>;
}

/** UFs da Grande Região; `null`/Todas → `null` (sem restrição). */
export function ufsDaGrandeRegiao(
  slug: string | null | undefined,
): ReadonlySet<string> | null {
  const s = normalizarSlugGrandeRegiao(slug);
  if (!s) return null;
  const r = regiaoPorSlug(s);
  return r ? new Set(r.ufs) : null;
}

/**
 * Opções do filtro combinado região + busca.
 * `consulta` casa com nome e/ou UF (sem acento / case-insensitive).
 */
export interface OpcoesFiltroRankingRapido {
  /** Slug da Grande Região; `null`/vazio = Todas. */
  regiao?: string | null;
  /** Texto livre; acentos e maiúsculas são ignorados. */
  consulta?: string;
}

/**
 * Filtra linhas já ranqueadas sem reordenar nem renumerar `posicao`.
 * Região: UF ∈ Grande Região. Busca: nome e/ou sigla (tokens).
 */
export function filtrarLinhasRankingRapido<
  T extends { uf: string; nome: string; posicao: number },
>(linhas: readonly T[], opcoes: OpcoesFiltroRankingRapido = {}): T[] {
  const ufs = ufsDaGrandeRegiao(opcoes.regiao);
  const q = normalizar(opcoes.consulta ?? "");
  const tokens = q ? q.split(" ").filter(Boolean) : [];
  if (!ufs && !q) return [...linhas];
  return linhas.filter((l) => {
    if (ufs && !ufs.has(l.uf.toUpperCase())) return false;
    if (!q) return true;
    const alvo = normalizar(l.nome + " " + l.uf);
    if (alvo.includes(q)) return true;
    return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
  });
}

/** Há recorte ativo (região e/ou busca não vazia)? */
export function filtroRankingRapidoAtivo(
  opcoes: OpcoesFiltroRankingRapido,
): boolean {
  return (
    normalizarSlugGrandeRegiao(opcoes.regiao) != null ||
    normalizar(opcoes.consulta ?? "") !== ""
  );
}

/**
 * Contagem ao vivo: `"Mostrando X de Y …"`; sem matches: mensagem clara;
 * sem filtro: `"Y …"` / `"1 …"`.
 */
export function textoMostrandoFiltroRanking(
  filtrados: number,
  total: number,
  filtrando: boolean,
  rotuloSingular: string,
  rotuloPlural: string,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return `Nenhum ${rotuloSingular} corresponde a este filtro`;
  if (filtrando) {
    const rotulo = total === 1 ? rotuloSingular : rotuloPlural;
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return n(total) + (total === 1 ? ` ${rotuloSingular}` : ` ${rotuloPlural}`);
}

export interface OpcoesHtmlChipsGrandeRegiao {
  /** Slug ativo (`null` = Todas). */
  ativo?: string | null;
  /**
   * Prefixo do atributo de dados (ex.: `"re"` → `data-re-regiao-chip`).
   * Só `[a-z0-9-]+`.
   */
  dataPrefixo: string;
  /** `aria-label` do grupo. */
  ariaLabel?: string;
}

/**
 * Chips acessíveis de Grande Região (`aria-pressed`, alvo ≥ 44px via CSS),
 * dentro de `<details>` leve: fechado no padrão, aberto com região ativa.
 * Botões com `data-<prefixo>-regiao-chip="<slug|"|>"`.
 */
export function htmlChipsGrandeRegiao(
  opcoes: OpcoesHtmlChipsGrandeRegiao,
): string {
  const prefixo = opcoes.dataPrefixo.trim();
  if (!/^[a-z0-9-]+$/i.test(prefixo)) return "";
  const ativo = normalizarSlugGrandeRegiao(opcoes.ativo);
  const attr = `data-${prefixo}-regiao-chip`;
  const aria = opcoes.ariaLabel ?? "Filtrar por Grande Região";
  const resumo =
    CHIPS_GRANDE_REGIAO.find((c) => c.slug === ativo)?.rotulo ?? "Todas";
  const itens = CHIPS_GRANDE_REGIAO.map((c) => {
    const ligado = c.slug === ativo;
    const valor = c.slug ?? "";
    return (
      `<button type="button" class="preset-chip mun-nav-pill rf-chip` +
      (ligado ? " ativo" : "") +
      `" ${attr}="${esc(valor)}"` +
      ` aria-pressed="${ligado ? "true" : "false"}">` +
      esc(c.rotulo) +
      `</button>`
    );
  }).join("");
  return (
    `<details class="${CLASSE_FILTRO_REGIAO_RECOLHIVEL}"` +
    (ativo ? " open" : "") +
    ` data-reux-filtro-regiao>` +
    `<summary class="reux-filtro-sumario">` +
    `<span>Região</span>` +
    `<span class="reux-filtro-resumo">${esc(resumo)}</span>` +
    `</summary>` +
    `<nav class="rf-chips rm-presets" aria-label="${esc(aria)}">` +
    `<div class="mun-nav-secoes-rolagem rf-chips-rolagem" role="group">` +
    itens +
    `</div></nav></details>`
  );
}

export interface OpcoesHtmlCampoBuscaRanking {
  /** Id do input (ex.: `re-busca`). */
  id: string;
  /** Valor atual do campo. */
  valor?: string;
  /** Placeholder. */
  placeholder?: string;
  /** `aria-label` / label sr-only. */
  ariaLabel?: string;
  /**
   * Prefixo do botão limpar (ex.: `"re"` → `data-re-busca-limpar`).
   * Só `[a-z0-9-]+`.
   */
  dataPrefixo: string;
}

/**
 * Campo de busca instantânea com botão limpar (`×`).
 * O botão fica `hidden` quando o valor está vazio.
 * Classe `reux-busca` para tipografia/foco no CSS dedicado.
 */
export function htmlCampoBuscaRanking(
  opcoes: OpcoesHtmlCampoBuscaRanking,
): string {
  const prefixo = opcoes.dataPrefixo.trim();
  if (!/^[a-z0-9-]+$/i.test(prefixo)) return "";
  const id = opcoes.id.trim();
  if (!id || !/^[a-z][\w-]*$/i.test(id)) return "";
  const label = opcoes.ariaLabel ?? "Filtrar";
  const valor = opcoes.valor ?? "";
  const placeholder = opcoes.placeholder ?? "Filtrar…";
  const temValor = valor.trim().length > 0;
  return (
    `<div class="rf-busca-wrap ${CLASSE_BUSCA_RANKING_UX}" data-reux-busca>` +
    `<label class="sr-only" for="${esc(id)}">${esc(label)}</label>` +
    `<input type="search" id="${esc(id)}" class="rf-busca" ` +
    `placeholder="${esc(placeholder)}" aria-label="${esc(label)}" ` +
    `autocomplete="off" enterkeyhint="search" value="${esc(valor)}" />` +
    `<button type="button" class="rf-busca-limpar" ` +
    `data-${prefixo}-busca-limpar aria-label="Limpar busca"` +
    (temValor ? "" : " hidden") +
    `>×</button>` +
    `</div>`
  );
}

/**
 * Estado vazio amigável com botão `"Limpar filtros"`.
 * `dataAttr` no formato `data-…` (ex.: `data-re-limpar`).
 */
export function htmlVazioFiltroRanking(
  dataAttr: string,
  mensagem = "Nenhum resultado corresponde a estes filtros.",
): string {
  const limpar = botaoLimparFiltrosRanking(dataAttr, "Limpar filtros");
  if (!limpar) return "";
  return `<p class="rm-vazio rf-vazio">${esc(mensagem)} ${limpar}</p>`;
}

/**
 * Contador + botão limpar opcional (quando há filtro e linhas).
 * `dataAttrLimpar` no formato `data-…`.
 */
export function htmlContagemFiltroRanking(opcoes: {
  texto: string;
  mostrarLimpar?: boolean;
  dataAttrLimpar?: string;
  notaPosicao?: boolean;
}): string {
  const nota =
    opcoes.notaPosicao && opcoes.texto.startsWith("Mostrando")
      ? " (posição mantida no ranking completo)"
      : "";
  const limpar =
    opcoes.mostrarLimpar && opcoes.dataAttrLimpar
      ? " " + botaoLimparFiltrosRanking(opcoes.dataAttrLimpar, "Limpar filtros")
      : "";
  return (
    `<p class="rm-mostrando rf-mostrando ${CLASSE_CONTAGEM_FILTRO_UX}" ` +
    `aria-live="polite" data-reux-mostrando>` +
    esc(opcoes.texto + nota) +
    limpar +
    `</p>`
  );
}

/** Região IBGE da UF (slug), ou `""` se desconhecida. */
export function slugRegiaoDaUf(uf: string): string {
  return regiaoDaUf(uf)?.slug ?? "";
}

/** Lista estável das 5 regiões (reexport tipado para testes / callers). */
export const GRANDES_REGIOES = REGIOES;
