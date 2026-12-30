/**
 * Comparador de marcas, modelos, estados e regiões (#/comparar/marcas,
 * #/comparar/modelos, #/comparar/estados, #/comparar/regioes): leitura e escrita
 * da URL (sem DOM). Fica no pacote inicial, por isso não importa os dados de
 * marca/modelo nem a série histórica.
 */

import "./comparar-fluxo-ux-moderno.css";

import { PARAM_COM_MODELO, VALOR_COM_MODELO } from "./dados-mm";

export type AbaComparar =
  "cidades" | "marcas" | "modelos" | "estados" | "regioes";
export type AbaMM = "marcas" | "modelos";

/**
 * Classe de escopo do CSS unificado dos fluxos de comparação
 * (`comparar-fluxo-ux-moderno.css`). Espelhada em comparar-ui / mm / regiões.
 */
export const CLASSE_CMP_FLUXO_UX = "cmp-fluxo-ux";

export const MAX_ITENS = 3;

/**
 * Máximo de regiões no comparador `#/comparar/regioes` (as 5 macrorregiões
 * do IBGE). Demais abas do comparador continuam com {@link MAX_ITENS}.
 */
export const MAX_REGIOES = 5;

/** Slugs das 5 regiões do IBGE (espelho de REGIOES em regiao-estado.ts). */
const SLUGS_REGIAO = new Set([
  "norte",
  "nordeste",
  "sudeste",
  "sul",
  "centro-oeste",
]);

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * Lê a lista canônica `itens` da query; se ausente ou vazia, tenta aliases
 * intuitivos na ordem dada (ex.: `ufs` / `estados` no comparador de UFs).
 */
function brutoListaComparar(
  query: string,
  aliases: readonly string[] = [],
): string {
  const params = new URLSearchParams(query);
  for (const chave of ["itens", ...aliases]) {
    const v = params.get(chave);
    if (v != null && v.trim() !== "") return v;
  }
  return "";
}

/** Aba do comparador: "cidades" em #/comparar, demais em #/comparar/<aba>. */
export function abaComparar(hash: string): AbaComparar | null {
  const caminho = partesHash(hash)[0].replace(/\/$/, "");
  if (caminho === "#/comparar") return "cidades";
  const m = /^#\/comparar\/(marcas|modelos|cidades|estados|regioes)$/.exec(
    caminho,
  );
  return m ? (m[1] as AbaComparar) : null;
}

const SLUG = /^[a-z0-9-]+$/;

/**
 * Itens em "#/comparar/marcas?itens=volkswagen,fiat" ou
 * "#/comparar/modelos?itens=volkswagen/gol,fiat/uno".
 * Sem `itens` (ou com valor vazio), aceita o alias da aba:
 * `?marcas=` / `?modelos=`. `itens` tem precedência.
 * Normaliza para minúsculas, ignora itens malformados ou inexistentes, remove repetidos
 * e mantém no máximo 3, na ordem da URL.
 */
export function lerItensComparar(
  hash: string,
  aba: AbaMM,
  existe?: (chave: string) => boolean,
): string[] {
  if (abaComparar(hash) !== aba) return [];
  const bruto = brutoListaComparar(partesHash(hash)[1], [aba]);
  const out: string[] = [];
  for (const parte of bruto.split(",")) {
    const c = parte.trim().toLowerCase();
    const partes = c.split("/");
    const ok =
      aba === "marcas"
        ? SLUG.test(c)
        : partes.length === 2 && partes.every((s) => SLUG.test(s));
    if (!ok || out.includes(c)) continue;
    if (existe && !existe(c)) continue;
    out.push(c);
    if (out.length >= MAX_ITENS) break;
  }
  return out;
}

/**
 * Hash do comparador de marcas ou modelos com os itens dados (normalizados).
 * Em `#/comparar/marcas`, `opcoes.comModelo` acrescenta `com_modelo=1`
 * (ignorar registros `"Sem modelo informado"`).
 */
export function hashCompararMM(
  aba: AbaMM,
  itens: readonly string[],
  opcoes: { comModelo?: boolean } = {},
): string {
  const lista = lerItensComparar(
    "#/comparar/" + aba + "?itens=" + itens.map(encodeURIComponent).join(","),
    aba,
  );
  const partes: string[] = [];
  if (lista.length) partes.push("itens=" + lista.join(","));
  if (aba === "marcas" && opcoes.comModelo) {
    partes.push(`${PARAM_COM_MODELO}=${VALOR_COM_MODELO}`);
  }
  return "#/comparar/" + aba + (partes.length ? "?" + partes.join("&") : "");
}

export function adicionarItem(
  itens: readonly string[],
  chave: string,
  max: number = MAX_ITENS,
): string[] {
  if (itens.includes(chave) || itens.length >= max) return [...itens];
  return [...itens, chave];
}

export function removerItem(itens: readonly string[], chave: string): string[] {
  return itens.filter((c) => c !== chave);
}

export function moverItem(
  itens: readonly string[],
  i: number,
  direcao: 1 | -1,
): string[] {
  const out = [...itens];
  const j = i + direcao;
  if (i < 0 || i >= out.length || j < 0 || j >= out.length) return out;
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}

/** Inverte a ordem dos itens comparados (`[A, B]` → `[B, A]`). */
export function inverterOrdem(itens: readonly string[]): string[] {
  return [...itens].reverse();
}

/**
 * Reescreve só `itens` no hash do comparador MM, preservando os demais
 * parâmetros de query (ex.: `com_modelo=1`, `uf=`, `regiao=`).
 * Em `#/comparar/modelos`, remove `com_modelo` (só faz sentido em marcas).
 */
export function hashCompararMMAtualizarItens(
  hashAtual: string,
  aba: AbaMM,
  itens: readonly string[],
): string {
  const lista = lerItensComparar(
    "#/comparar/" + aba + "?itens=" + itens.map(encodeURIComponent).join(","),
    aba,
  );
  const params = new URLSearchParams(partesHash(hashAtual)[1]);
  const restos: string[] = [];
  let comModelo = false;
  for (const [chave, valor] of params) {
    if (chave === "itens") continue;
    if (chave === PARAM_COM_MODELO) {
      comModelo = valor === VALOR_COM_MODELO;
      continue;
    }
    restos.push(encodeURIComponent(chave) + "=" + encodeURIComponent(valor));
  }
  const partes: string[] = [];
  if (lista.length) partes.push("itens=" + lista.join(","));
  if (aba === "marcas" && comModelo)
    partes.push(`${PARAM_COM_MODELO}=${VALOR_COM_MODELO}`);
  partes.push(...restos);
  return "#/comparar/" + aba + (partes.length ? "?" + partes.join("&") : "");
}

const UF = /^[a-z]{2}$/i;

/**
 * UFs em "#/comparar/estados?itens=SP,RJ,MG".
 * Sem `itens` (ou com valor vazio), aceita `?ufs=` ou `?estados=` (nessa ordem).
 * `itens` tem precedência.
 * Normaliza para maiúsculas, ignora códigos inválidos ou inexistentes, remove
 * repetidos e mantém no máximo 3, na ordem da URL.
 */
export function lerEstadosComparar(
  hash: string,
  existe?: (uf: string) => boolean,
): string[] {
  if (abaComparar(hash) !== "estados") return [];
  const bruto = brutoListaComparar(partesHash(hash)[1], ["ufs", "estados"]);
  const out: string[] = [];
  for (const parte of bruto.split(",")) {
    const u = parte.trim().toUpperCase();
    if (!UF.test(u) || out.includes(u)) continue;
    if (existe && !existe(u)) continue;
    out.push(u);
    if (out.length >= MAX_ITENS) break;
  }
  return out;
}

/** Hash do comparador de estados com as UFs dadas (normalizadas). */
export function hashCompararEstados(ufs: readonly string[]): string {
  const lista = lerEstadosComparar(
    "#/comparar/estados?itens=" + ufs.map(encodeURIComponent).join(","),
  );
  return (
    "#/comparar/estados" + (lista.length ? "?itens=" + lista.join(",") : "")
  );
}

/**
 * Reescreve só `itens` no hash do comparador de estados, preservando os
 * demais parâmetros de query.
 */
export function hashCompararEstadosAtualizarItens(
  hashAtual: string,
  ufs: readonly string[],
): string {
  const lista = lerEstadosComparar(
    "#/comparar/estados?itens=" + ufs.map(encodeURIComponent).join(","),
  );
  const params = new URLSearchParams(partesHash(hashAtual)[1]);
  const restos: string[] = [];
  for (const [chave, valor] of params) {
    if (chave === "itens") continue;
    restos.push(encodeURIComponent(chave) + "=" + encodeURIComponent(valor));
  }
  const partes: string[] = [];
  if (lista.length) partes.push("itens=" + lista.join(","));
  partes.push(...restos);
  return "#/comparar/estados" + (partes.length ? "?" + partes.join("&") : "");
}

/**
 * Regiões em "#/comparar/regioes?itens=sudeste,nordeste,sul".
 * Sem `itens` (ou com valor vazio), aceita o alias `?regioes=`.
 * `itens` tem precedência.
 * Normaliza para minúsculas, ignora slugs inválidos, remove repetidos e mantém
 * no máximo {@link MAX_REGIOES}, na ordem da URL.
 */
export function lerRegioesComparar(
  hash: string,
  existe?: (slug: string) => boolean,
): string[] {
  if (abaComparar(hash) !== "regioes") return [];
  const bruto = brutoListaComparar(partesHash(hash)[1], ["regioes"]);
  const out: string[] = [];
  for (const parte of bruto.split(",")) {
    const s = parte.trim().toLowerCase();
    if (!SLUGS_REGIAO.has(s) || out.includes(s)) continue;
    if (existe && !existe(s)) continue;
    out.push(s);
    if (out.length >= MAX_REGIOES) break;
  }
  return out;
}

/** Hash do comparador de regiões com os slugs dados (normalizados). */
export function hashCompararRegioes(slugs: readonly string[]): string {
  const lista = lerRegioesComparar(
    "#/comparar/regioes?itens=" + slugs.map(encodeURIComponent).join(","),
  );
  return (
    "#/comparar/regioes" + (lista.length ? "?itens=" + lista.join(",") : "")
  );
}

/**
 * Reescreve só `itens` no hash do comparador de regiões, preservando os
 * demais parâmetros de query.
 */
export function hashCompararRegioesAtualizarItens(
  hashAtual: string,
  slugs: readonly string[],
): string {
  const lista = lerRegioesComparar(
    "#/comparar/regioes?itens=" + slugs.map(encodeURIComponent).join(","),
  );
  const params = new URLSearchParams(partesHash(hashAtual)[1]);
  const restos: string[] = [];
  for (const [chave, valor] of params) {
    if (chave === "itens") continue;
    restos.push(encodeURIComponent(chave) + "=" + encodeURIComponent(valor));
  }
  const partes: string[] = [];
  if (lista.length) partes.push("itens=" + lista.join(","));
  partes.push(...restos);
  return "#/comparar/regioes" + (partes.length ? "?" + partes.join("&") : "");
}
