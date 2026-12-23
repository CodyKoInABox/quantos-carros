/**
 * Helpers compartilhados do índice marca/modelo (MM) e loaders JSON
 * de `public/data/mm/` com deduplicação de requisições em voo.
 */

import { buscarJson } from "./dados";

const cache = new Map<string, Promise<unknown>>();

/** Limpa o cache em voo (só para testes). */
export function resetCacheDadosMmParaTestes(): void {
  cache.clear();
}

/**
 * Busca um JSON em `mm/…` (ou caminho relativo a `data/`), reutilizando a
 * Promise em voo. Em erro, remove do cache para permitir retry.
 */
export function carregarJsonMm<T>(caminho: string): Promise<T> {
  let p = cache.get(caminho) as Promise<T> | undefined;
  if (!p) {
    p = buscarJson<T>(caminho);
    cache.set(caminho, p);
    p.catch(() => cache.delete(caminho));
  }
  return p;
}

/** Nome canônico da entrada genérica do RENAVAM. */
export const NOME_SEM_MODELO_INFORMADO = "Sem modelo informado";

/** Slug canônico de {@link NOME_SEM_MODELO_INFORMADO}. */
export const SLUG_SEM_MODELO_INFORMADO = "sem-modelo-informado";

/**
 * `true` quando o nome é a entrada genérica `"Sem modelo informado"`
 * (comparação sem acento de maiúsculas e com trim).
 */
export function eSemModeloInformado(nome: string): boolean {
  return nome.trim().toLowerCase() === "sem modelo informado";
}

/**
 * Entrada genérica do RENAVAM: slug canônico ou nome
 * {@link NOME_SEM_MODELO_INFORMADO}.
 */
export function eModeloSemInformacao(m: {
  nome: string;
  slug?: string | null;
}): boolean {
  const slug = (m.slug ?? "").trim().toLowerCase();
  if (slug === SLUG_SEM_MODELO_INFORMADO) return true;
  return eSemModeloInformado(m.nome);
}

/**
 * Lê `?com_modelo=1` de um hash (`#/…?com_modelo=1`).
 * Desligado por padrão (preserva o total oficial da SENATRAN).
 */
export function lerComModeloDoHash(hash: string): boolean {
  const i = hash.indexOf("?");
  if (i < 0) return false;
  return new URLSearchParams(hash.slice(i + 1)).get("com_modelo") === "1";
}

/**
 * Soma veículos com modelo definido e quantos foram ignorados
 * (entradas {@link NOME_SEM_MODELO_INFORMADO}).
 */
export function somarModelosDefinidos(
  modelos: readonly { nome: string; slug?: string | null; total: number }[],
): { total: number; ignorados: number; qtdIgnorados: number } {
  let total = 0;
  let ignorados = 0;
  let qtdIgnorados = 0;
  for (const m of modelos) {
    if (eModeloSemInformacao(m)) {
      ignorados += m.total;
      qtdIgnorados += 1;
    } else {
      total += m.total;
    }
  }
  return { total, ignorados, qtdIgnorados };
}
