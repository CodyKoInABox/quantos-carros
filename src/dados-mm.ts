/**
 * Helpers compartilhados do índice marca/modelo (MM) e loaders JSON
 * de `public/data/mm/` com cache LRU + deduplicação de requisições em voo.
 */

import { CAPACIDADE_CACHE_MM, CacheLruAssincrono } from "./cache-dados";
import { buscarJson } from "./dados";

const cache = new CacheLruAssincrono<unknown>(CAPACIDADE_CACHE_MM);

/** Limpa o cache LRU/em voo (só para testes). */
export function resetCacheDadosMmParaTestes(): void {
  cache.limpar();
}

/** Tamanho do cache resolvido (só para testes). */
export function tamanhoCacheDadosMmParaTestes(): number {
  return cache.tamanho;
}

/**
 * Busca um JSON em `mm/…` (ou caminho relativo a `data/`), reutilizando a
 * Promise em voo e guardando o resultado num LRU limitado (mobile-safe).
 * `cacheResolvido: false` no fetch base deixa a retenção só no LRU (expulsão
 * libera memória). Em erro, remove do mapa em voo para permitir retry.
 */
export function carregarJsonMm<T>(caminho: string): Promise<T> {
  return cache.obter(caminho, () =>
    buscarJson<T>(caminho, { cacheResolvido: false }),
  ) as Promise<T>;
}

/** Nome canônico da entrada genérica do RENAVAM. */
export const NOME_SEM_MODELO_INFORMADO = "Sem modelo informado";

/** Slug canônico de {@link NOME_SEM_MODELO_INFORMADO}. */
export const SLUG_SEM_MODELO_INFORMADO = "sem-modelo-informado";

/** Chave do query param que ativa o filtro (`?com_modelo=1`). */
export const PARAM_COM_MODELO = "com_modelo";

/** Valor canônico que liga o filtro (só `"1"` conta). */
export const VALOR_COM_MODELO = "1";

/** Valor explícito que desliga o filtro na página de marca (`?com_modelo=0`). */
export const VALOR_COM_MODELO_OFF = "0";

/** Query canônica `com_modelo=1` (sem `?` / `&`). */
export const QUERY_COM_MODELO = `${PARAM_COM_MODELO}=${VALOR_COM_MODELO}`;

/** Query explícita `com_modelo=0` (página de marca; sem parâmetro = ligado). */
export const QUERY_COM_MODELO_OFF = `${PARAM_COM_MODELO}=${VALOR_COM_MODELO_OFF}`;

/** Rótulo canônico do checkbox / chip / atalho (pt-BR). */
export const ROTULO_IGNORAR_SEM_MODELO = `Ignorar "${NOME_SEM_MODELO_INFORMADO}"`;

/** Resumo curto quando o filtro está ativo (Copiar resumo, KPIs, share). */
export const SUFIXO_COM_MODELO_ATIVO = `sem "${NOME_SEM_MODELO_INFORMADO}"`;

/** Nota compacta sob resultados (pesquisa, listas). */
export const NOTA_COM_MODELO_ATIVO = `Ignorando entradas "${NOME_SEM_MODELO_INFORMADO}".`;

/** Nota sob listas já filtradas (comparar marcas). */
export const NOTA_COM_MODELO_LISTA = `Sem as entradas "${NOME_SEM_MODELO_INFORMADO}".`;

/** Summary do `<details>` de divulgação progressiva. */
export const SUMARIO_DETALHE_COM_MODELO = `Detalhe do filtro "${NOME_SEM_MODELO_INFORMADO}"`;

/**
 * Explicação breve (title / aria) — o que o filtro faz, sem poluir a tela.
 */
export const DICA_COM_MODELO =
  "Omite registros RENAVAM sem modelo nomeado nos totais e listagens";

/**
 * `true` quando o nome é exatamente a entrada genérica
 * `"Sem modelo informado"` (trim + minúsculas).
 */
export function eSemModeloInformado(nome: string): boolean {
  return nome.trim().toLowerCase() === "sem modelo informado";
}

/**
 * Nome genérico do RENAVAM: canônico ou composto
 * (`"Bugatti Sem modelo informado"` do ranking), com trim e caixa
 * irrelevantes.
 */
export function eNomeSemModeloInformado(nome: string): boolean {
  const n = nome.trim();
  if (!n) return false;
  const low = n.toLowerCase();
  if (low === "sem modelo informado") return true;
  return low.endsWith(" sem modelo informado");
}

/**
 * Entrada genérica do RENAVAM: slug canônico ou nome
 * {@link eNomeSemModeloInformado}.
 */
export function eModeloSemInformacao(m: {
  nome: string;
  slug?: string | null;
}): boolean {
  const slug = (m.slug ?? "").trim().toLowerCase();
  if (slug === SLUG_SEM_MODELO_INFORMADO) return true;
  return eNomeSemModeloInformado(m.nome);
}

/**
 * Detecta `"Sem modelo informado"` a partir da chave `marca/slug`
 * (ranking, pódio, sorteio, duelo). Slug vazio ou canônico, ou nome
 * {@link eNomeSemModeloInformado}.
 */
export function eModeloSemInformacaoPorChave(
  chave: string,
  nome = "",
): boolean {
  const i = chave.lastIndexOf("/");
  const slug = (i < 0 ? chave : chave.slice(i + 1)).trim().toLowerCase();
  if (!slug || slug === SLUG_SEM_MODELO_INFORMADO) return true;
  return eNomeSemModeloInformado(nome);
}

/**
 * Lê `?com_modelo=1` de um hash (`#/…?com_modelo=1`).
 * Desligado por padrão (preserva o total oficial da SENATRAN).
 * Na página de marca (`#/marca/:slug`), use {@link lerComModeloMarcaDoHash}.
 */
export function lerComModeloDoHash(hash: string): boolean {
  const i = hash.indexOf("?");
  if (i < 0) return false;
  return (
    new URLSearchParams(hash.slice(i + 1)).get(PARAM_COM_MODELO) ===
    VALOR_COM_MODELO
  );
}

/**
 * Filtro Ignorar `"Sem modelo informado"` na página de marca.
 * Ligado por padrão: sem parâmetro ou `?com_modelo=1` → `true`;
 * só `?com_modelo=0` desliga (mostra a entrada genérica).
 */
export function lerComModeloMarcaDoHash(hash: string): boolean {
  const i = hash.indexOf("?");
  if (i < 0) return true;
  const v = new URLSearchParams(hash.slice(i + 1)).get(PARAM_COM_MODELO);
  if (v === VALOR_COM_MODELO_OFF) return false;
  return true;
}

/**
 * Liga ou desliga `com_modelo=1` em `URLSearchParams` (forma canônica).
 * Outros valores (`0`, vazio) são removidos.
 */
export function aplicarComModeloEmParams(
  p: URLSearchParams,
  comModelo: boolean,
): void {
  if (comModelo) p.set(PARAM_COM_MODELO, VALOR_COM_MODELO);
  else p.delete(PARAM_COM_MODELO);
}

/**
 * Serializa o filtro: `"com_modelo=1"` quando ativo, senão `""`.
 */
export function serializarComModelo(comModelo: boolean): string {
  return comModelo ? QUERY_COM_MODELO : "";
}

/** Remove `com_modelo` de uma query bruta, preservando as demais partes. */
function partesSemComModelo(bruto: string): string[] {
  if (!bruto) return [];
  return bruto.split("&").filter((par) => {
    if (!par) return false;
    const eq = par.indexOf("=");
    const chaveBruta = eq < 0 ? par : par.slice(0, eq);
    try {
      return decodeURIComponent(chaveBruta) !== PARAM_COM_MODELO;
    } catch {
      return chaveBruta !== PARAM_COM_MODELO;
    }
  });
}

/**
 * Acrescenta ou remove `com_modelo=1` num hash (`#/…` ou `#/…?…`).
 * Preserva os demais parâmetros na forma bruta (não reencoda `itens=a/b,c/d`).
 * Forma canônica do valor é `"1"`.
 */
export function comModeloNoHash(hash: string, comModelo: boolean): string {
  const i = hash.indexOf("?");
  const caminho = i < 0 ? hash : hash.slice(0, i);
  const partes = partesSemComModelo(i < 0 ? "" : hash.slice(i + 1));
  if (comModelo) partes.push(QUERY_COM_MODELO);
  return caminho + (partes.length ? "?" + partes.join("&") : "");
}

/**
 * Serializa o filtro na página de marca: `com_modelo=1` quando ligado;
 * `com_modelo=0` quando desligado (sem parâmetro também significa ligado).
 * Preserva os demais parâmetros na forma bruta.
 */
export function comModeloMarcaNoHash(hash: string, comModelo: boolean): string {
  const i = hash.indexOf("?");
  const caminho = i < 0 ? hash : hash.slice(0, i);
  const partes = partesSemComModelo(i < 0 ? "" : hash.slice(i + 1));
  partes.push(comModelo ? QUERY_COM_MODELO : QUERY_COM_MODELO_OFF);
  return caminho + "?" + partes.join("&");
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
