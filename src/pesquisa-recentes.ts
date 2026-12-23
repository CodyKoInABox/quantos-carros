/**
 * Histórico recente de consultas em `#/pesquisa` (localStorage).
 * Erros (modo privado, cota, JSON inválido) são ignorados.
 */

export const CHAVE_PESQUISA_RECENTES = "qc-pesquisa-recentes";
export const MAX_PESQUISA_RECENTES = 8;

export interface ItemPesquisaRecente {
  /** Rótulo legível em pt-BR. */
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

function itemValido(v: unknown): v is ItemPesquisaRecente {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return (
    typeof x.rotulo === "string" &&
    x.rotulo.trim().length > 0 &&
    typeof x.href === "string" &&
    x.href.startsWith("#/pesquisa")
  );
}

/** Lê o histórico; [] se vazio, corrompido ou armazenamento indisponível. */
export function lerPesquisaRecentes(
  armazem: Armazem | null = armazemPadrao(),
): ItemPesquisaRecente[] {
  try {
    const raw = armazem?.getItem(CHAVE_PESQUISA_RECENTES);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: ItemPesquisaRecente[] = [];
    const vistos = new Set<string>();
    for (const it of parsed) {
      if (!itemValido(it) || vistos.has(it.href)) continue;
      vistos.add(it.href);
      out.push({ rotulo: it.rotulo.trim(), href: it.href });
      if (out.length >= MAX_PESQUISA_RECENTES) break;
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Insere no topo, deduplica por `href` e limita a {@link MAX_PESQUISA_RECENTES}.
 * Ignora `#/pesquisa` sem critérios (só a página vazia).
 */
export function adicionarPesquisaRecente(
  item: ItemPesquisaRecente,
  armazem: Armazem | null = armazemPadrao(),
): ItemPesquisaRecente[] {
  if (!itemValido(item)) return lerPesquisaRecentes(armazem);
  // Só consultas com query (filtros / local / comparar).
  if (item.href === "#/pesquisa" || item.href === "#/pesquisa/") {
    return lerPesquisaRecentes(armazem);
  }
  const limpo: ItemPesquisaRecente = {
    rotulo: item.rotulo.trim(),
    href: item.href,
  };
  const next = [
    limpo,
    ...lerPesquisaRecentes(armazem).filter((r) => r.href !== limpo.href),
  ].slice(0, MAX_PESQUISA_RECENTES);
  try {
    armazem?.setItem(CHAVE_PESQUISA_RECENTES, JSON.stringify(next));
  } catch {
    // cota cheia, modo privado etc.
  }
  return next;
}

/** Apaga o histórico de pesquisas recentes. */
export function limparPesquisaRecentes(
  armazem: Armazem | null = armazemPadrao(),
): void {
  try {
    armazem?.removeItem(CHAVE_PESQUISA_RECENTES);
  } catch {
    // ignore
  }
}
