/**
 * Persistência de ordenação de coluna em `?ord=` (hash query).
 * Formato: `coluna-asc` | `coluna-desc` | `coluna` (direção padrão da coluna).
 * Contas puras (+ helpers de `aria-sort` / indicador visual).
 * Estilos de tabela: `tabelas-moderno.css` (import side-effect).
 */

import "./tabelas-moderno.css";

export const PARAM_ORD = "ord";

export type DirecaoOrdUrl = "asc" | "desc";

/** Valores canônicos de `aria-sort` em cabeçalhos ordenáveis. */
export type AriaSort = "ascending" | "descending" | "none";

export type EstadoOrdUrl<C extends string = string> = {
  coluna: C;
  direcao: DirecaoOrdUrl;
};

/**
 * Converte direção (`asc`/`desc` ou flag `crescente`) + se a coluna está
 * ativa em `aria-sort` WAI-ARIA. Coluna inativa → `"none"`.
 */
export function ariaSortDeDirecao(
  ativo: boolean,
  direcao: DirecaoOrdUrl | boolean,
): AriaSort {
  if (!ativo) return "none";
  if (direcao === true || direcao === "asc") return "ascending";
  return "descending";
}

/**
 * Indicador visual ▲/▼ para a coluna ativa (oculto a leitores de tela —
 * a direção já vai em `aria-sort`). Coluna inativa → string vazia.
 */
export function indicadorOrdHtml(
  ativo: boolean,
  direcao: DirecaoOrdUrl | boolean,
): string {
  if (!ativo) return "";
  const asc = direcao === true || direcao === "asc";
  return ` <span class="br-ord-ind" aria-hidden="true">${asc ? "▲" : "▼"}</span>`;
}

export function ehDirecaoOrdUrl(v: string): v is DirecaoOrdUrl {
  return v === "asc" || v === "desc";
}

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * Interpreta o valor de `?ord=`. Aceita `coluna-asc`, `coluna-desc` ou só
 * `coluna` (usa `direcaoPadrao`). Coluna inválida, vazio ou formato
 * desconhecido → cópia de `padrao` (fallback seguro).
 */
export function parseOrdUrl<C extends string>(
  raw: string | null | undefined,
  colunasValidas: readonly C[],
  padrao: EstadoOrdUrl<C>,
  direcaoPadrao: (coluna: C) => DirecaoOrdUrl = () => "desc",
): EstadoOrdUrl<C> {
  const t = (raw ?? "").trim();
  if (!t) return { coluna: padrao.coluna, direcao: padrao.direcao };

  const m = /^(.*)-(asc|desc)$/i.exec(t);
  if (m) {
    const col = m[1]!;
    const dir = m[2]!.toLowerCase() as DirecaoOrdUrl;
    if ((colunasValidas as readonly string[]).includes(col)) {
      return { coluna: col as C, direcao: dir };
    }
    return { coluna: padrao.coluna, direcao: padrao.direcao };
  }

  if ((colunasValidas as readonly string[]).includes(t)) {
    const coluna = t as C;
    return { coluna, direcao: direcaoPadrao(coluna) };
  }
  return { coluna: padrao.coluna, direcao: padrao.direcao };
}

/**
 * Serializa a ordenação para o valor de `?ord=`. Devolve `null` quando o
 * estado é idêntico ao padrão (a URL deve omitir o parâmetro). Forma
 * canônica: só `coluna` se a direção for a padrão da coluna; senão
 * `coluna-asc` / `coluna-desc`.
 */
export function formatarOrdUrl<C extends string>(
  estado: EstadoOrdUrl<C>,
  padrao: EstadoOrdUrl<C>,
  direcaoPadrao: (coluna: C) => DirecaoOrdUrl = () => "desc",
): string | null {
  if (estado.coluna === padrao.coluna && estado.direcao === padrao.direcao) {
    return null;
  }
  const dirCol = direcaoPadrao(estado.coluna);
  if (estado.direcao === dirCol) return estado.coluna;
  return `${estado.coluna}-${estado.direcao}`;
}

/** Duas ordenações descrevem o mesmo critério? */
export function mesmaOrdUrl<C extends string>(
  a: EstadoOrdUrl<C>,
  b: EstadoOrdUrl<C>,
): boolean {
  return a.coluna === b.coluna && a.direcao === b.direcao;
}

/**
 * Lê um parâmetro de ordenação da query de um hash (`#/path?ord=...`).
 * Sem query ou valor inválido → `padrao`. `param` default `ord`; use
 * `ord_marcas` / `ord_modelos` quando houver mais de uma tabela na mesma rota.
 */
export function lerOrdDoHash<C extends string>(
  hash: string,
  colunasValidas: readonly C[],
  padrao: EstadoOrdUrl<C>,
  direcaoPadrao?: (coluna: C) => DirecaoOrdUrl,
  param: string = PARAM_ORD,
): EstadoOrdUrl<C> {
  const qs = partesHash(hash)[1];
  return parseOrdUrl(
    new URLSearchParams(qs).get(param),
    colunasValidas,
    padrao,
    direcaoPadrao,
  );
}

/**
 * Aplica ou remove um parâmetro de ordenação em `URLSearchParams`.
 * - `string`: define o param
 * - `null`: remove o param (padrão / limpar)
 * - `undefined`: não altera o parâmetro existente
 * `param` default `ord`; use `ord_marcas` / `ord_modelos` quando necessário.
 */
export function aplicarOrdEmParams(
  p: URLSearchParams,
  valor: string | null | undefined,
  param: string = PARAM_ORD,
): void {
  if (valor === undefined) return;
  if (valor) p.set(param, valor);
  else p.delete(param);
}
