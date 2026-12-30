/**
 * Histórico local de buscas recentes em `#/pesquisa` (localStorage).
 * Guarda as últimas consultas executadas; erros (modo privado, cota, JSON
 * inválido) são ignorados com try/catch.
 */

import "./pesquisa-ux-moderno.css";
import "./pesquisa-descoberta-moderno.css";
import { esc } from "./html";

export const CHAVE_PESQUISA_HISTORICO = "qc-pesquisa-historico";
/** Chave usada pela implementação anterior (`pesquisa-recentes`). */
const CHAVE_LEGADA = "qc-pesquisa-recentes";
export const MAX_PESQUISA_HISTORICO = 6;

/** Itens cujo rótulo é a entrada genérica “Sem modelo informado”. */
const RE_SEM_MODELO = /sem modelo informado/i;

export interface ItemPesquisaHistorico {
  /** Rótulo legível em pt-BR (texto livre ou filtros resumidos). */
  rotulo: string;
  /** Hash completa `#/pesquisa?…`. */
  href: string;
}

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function itemValido(v: unknown): v is ItemPesquisaHistorico {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return (
    typeof x.rotulo === "string" &&
    x.rotulo.trim().length > 0 &&
    typeof x.href === "string" &&
    x.href.startsWith("#/pesquisa")
  );
}

function parseLista(raw: string | null | undefined): ItemPesquisaHistorico[] {
  if (!raw) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  const out: ItemPesquisaHistorico[] = [];
  const vistos = new Set<string>();
  for (const it of parsed) {
    if (!itemValido(it) || vistos.has(it.href)) continue;
    vistos.add(it.href);
    out.push({ rotulo: it.rotulo.trim(), href: it.href });
    if (out.length >= MAX_PESQUISA_HISTORICO) break;
  }
  return out;
}

function gravar(lista: ItemPesquisaHistorico[], armazem: Armazem | null): void {
  try {
    armazem?.setItem(CHAVE_PESQUISA_HISTORICO, JSON.stringify(lista));
    // Remove a chave legada após migrar/gravar na nova.
    try {
      armazem?.removeItem(CHAVE_LEGADA);
    } catch {
      /* ignore */
    }
  } catch {
    // cota cheia, modo privado etc.
  }
}

/** Lê o histórico; [] se vazio, corrompido ou armazenamento indisponível. */
export function lerPesquisaHistorico(
  armazem: Armazem | null = armazemPadrao(),
): ItemPesquisaHistorico[] {
  try {
    const atual = parseLista(armazem?.getItem(CHAVE_PESQUISA_HISTORICO));
    if (atual.length > 0) return atual;
    const legado = parseLista(armazem?.getItem(CHAVE_LEGADA));
    if (legado.length === 0) return [];
    gravar(legado, armazem);
    return legado;
  } catch {
    return [];
  }
}

/**
 * Insere no topo, deduplica por `href` e limita a {@link MAX_PESQUISA_HISTORICO}.
 * Ignora `#/pesquisa` sem critérios (só a página vazia).
 */
export function adicionarPesquisaHistorico(
  item: ItemPesquisaHistorico,
  armazem: Armazem | null = armazemPadrao(),
): ItemPesquisaHistorico[] {
  if (!itemValido(item)) return lerPesquisaHistorico(armazem);
  if (item.href === "#/pesquisa" || item.href === "#/pesquisa/") {
    return lerPesquisaHistorico(armazem);
  }
  const limpo: ItemPesquisaHistorico = {
    rotulo: item.rotulo.trim(),
    href: item.href,
  };
  const next = [
    limpo,
    ...lerPesquisaHistorico(armazem).filter((r) => r.href !== limpo.href),
  ].slice(0, MAX_PESQUISA_HISTORICO);
  gravar(next, armazem);
  return next;
}

/**
 * Remove um item pelo `href`. Devolve a lista resultante.
 * No-op se o href não existir ou o armazenamento falhar.
 */
export function removerPesquisaHistorico(
  href: string,
  armazem: Armazem | null = armazemPadrao(),
): ItemPesquisaHistorico[] {
  const next = lerPesquisaHistorico(armazem).filter((r) => r.href !== href);
  gravar(next, armazem);
  return next;
}

/** Apaga todo o histórico de buscas recentes. */
export function limparPesquisaHistorico(
  armazem: Armazem | null = armazemPadrao(),
): void {
  try {
    armazem?.removeItem(CHAVE_PESQUISA_HISTORICO);
    armazem?.removeItem(CHAVE_LEGADA);
  } catch {
    // ignore
  }
}

/**
 * Filtra itens do histórico para a UI.
 * Com `comModelo` (`?com_modelo=1`), omite entradas centradas em
 * “Sem modelo informado”.
 */
export function filtrarHistoricoPesquisa(
  itens: readonly ItemPesquisaHistorico[],
  opcoes: { comModelo?: boolean } = {},
): ItemPesquisaHistorico[] {
  if (!opcoes.comModelo) return [...itens];
  return itens.filter((it) => !RE_SEM_MODELO.test(it.rotulo));
}

/**
 * Texto curto para `aria-live` do histórico
 * (ex.: "2 buscas recentes" / "1 busca recente").
 */
export function textoStatusHistoricoPesquisa(quantidade: number): string {
  const n = Math.max(0, Math.floor(quantidade));
  if (n === 0) return "Nenhuma busca recente";
  if (n === 1) return "1 busca recente";
  return `${n} buscas recentes`;
}

/**
 * Markup do bloco “Buscas recentes”.
 * Vazio se não houver itens (e portanto sem botão “Limpar histórico”).
 */
export function htmlHistoricoPesquisa(
  itens: readonly ItemPesquisaHistorico[] = lerPesquisaHistorico(),
  opcoes: { comModelo?: boolean } = {},
): string {
  const visiveis = filtrarHistoricoPesquisa(itens, opcoes);
  if (visiveis.length === 0) return "";
  return (
    '<div class="pq-recentes pq-descoberta" data-pq-historico aria-label="Buscas recentes">' +
    '<div class="pq-recentes-cabecalho">' +
    '<span class="pq-recentes-titulo" id="pq-historico-titulo">Buscas recentes</span>' +
    '<button type="button" class="filtro-limpar pq-recentes-limpar" data-pq-limpar-historico aria-label="Limpar histórico de buscas">Limpar histórico</button>' +
    "</div>" +
    '<span class="sr-only" role="status" aria-live="polite" data-pq-historico-status>' +
    esc(textoStatusHistoricoPesquisa(visiveis.length)) +
    "</span>" +
    '<div class="pq-recentes-lista" role="list" aria-labelledby="pq-historico-titulo">' +
    visiveis
      .map(
        (it) =>
          '<div class="pq-recente-item" role="listitem">' +
          '<a class="pq-recente-chip" href="' +
          esc(it.href) +
          '" title="' +
          esc(it.rotulo) +
          '">' +
          esc(it.rotulo) +
          "</a>" +
          '<button type="button" class="pq-recente-remover" data-pq-remover-historico="' +
          esc(it.href) +
          '" aria-label="Remover ' +
          esc(it.rotulo) +
          ' do histórico"><span aria-hidden="true">×</span></button>' +
          "</div>",
      )
      .join("") +
    "</div></div>"
  );
}
