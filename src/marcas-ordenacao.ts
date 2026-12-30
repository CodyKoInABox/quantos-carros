/**
 * Ordenação compacta da listagem de marcas (`#/ranking?tipo=marcas`).
 * Critérios baseados só no `indice.json`: frota, contagem de modelos, A–Z.
 * Query `?ordem=frota|modelos|nome` (omite o padrão `frota`).
 * CSS: `marcas-ordenacao.css` + `mm-filtros-moderno.css` +
 * `mm-ranking-ux-moderno.css`.
 */

import "./mm-filtros-moderno.css";
import "./mm-ranking-ux-moderno.css";

import { eModeloSemInformacao } from "./dados-mm";
import { esc } from "./html";
import type { IndiceMM, Modelo } from "./mm";

/** Query param canônico da ordenação simples de marcas. */
export const PARAM_ORDEM_MARCAS = "ordem";

/** Valores aceitos em `?ordem=` na listagem de marcas. */
export type OrdemMarcas = "frota" | "modelos" | "nome";

/** Padrão: maior frota (omitido na URL). */
export const ORDEM_MARCAS_PADRAO: OrdemMarcas = "frota";

/** Opções do seletor compacto (rótulos em PT-BR). */
export const OPCOES_ORDEM_MARCAS: readonly {
  valor: OrdemMarcas;
  rotulo: string;
}[] = [
  { valor: "frota", rotulo: "Maior frota" },
  { valor: "modelos", rotulo: "Mais modelos" },
  { valor: "nome", rotulo: "Ordem alfabética" },
];

const VALORES = new Set<string>(OPCOES_ORDEM_MARCAS.map((o) => o.valor));

export function ehOrdemMarcas(v: string): v is OrdemMarcas {
  return VALORES.has(v);
}

/** Normaliza string desconhecida para o padrão. */
export function normalizarOrdemMarcas(
  v: string | null | undefined,
): OrdemMarcas {
  const t = (v ?? "").trim().toLowerCase();
  return ehOrdemMarcas(t) ? t : ORDEM_MARCAS_PADRAO;
}

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * Lê `?ordem=` de um hash de ranking de marcas.
 * Fora de `#/ranking` (com ou sem UF) ou com valor inválido → padrão.
 */
export function lerOrdemMarcasDoHash(hash: string): OrdemMarcas {
  const path = partesHash(hash)[0];
  if (!/^#\/rankings?(?:\/[a-z]{2})?\/?$/i.test(path)) {
    return ORDEM_MARCAS_PADRAO;
  }
  const p = new URLSearchParams(partesHash(hash)[1]);
  // Só aplica na aba marcas (ou quando tipo ausente mas ordem simples presente).
  const tipo = p.get("tipo");
  if (tipo !== null && tipo !== "marcas") return ORDEM_MARCAS_PADRAO;
  return normalizarOrdemMarcas(p.get(PARAM_ORDEM_MARCAS));
}

/**
 * Escreve `ordem` em `URLSearchParams`: omite o padrão; remove o param quando
 * `ordem` é o padrão. Não toca nos demais filtros (`q`, `com_modelo`, …).
 */
export function aplicarOrdemMarcasEmParams(
  params: URLSearchParams,
  ordem: OrdemMarcas,
): void {
  const o = normalizarOrdemMarcas(ordem);
  if (o === ORDEM_MARCAS_PADRAO) params.delete(PARAM_ORDEM_MARCAS);
  else params.set(PARAM_ORDEM_MARCAS, o);
}

/**
 * Recalcula o hash preservando path e demais query params.
 * `ordem` padrão é omitida. Path inválido → devolve o hash original.
 */
export function hashComOrdemMarcas(hash: string, ordem: OrdemMarcas): string {
  const [path, query] = partesHash(hash);
  if (!/^#\/rankings?(?:\/[a-z]{2})?\/?$/i.test(path)) return hash;
  const p = new URLSearchParams(query);
  aplicarOrdemMarcasEmParams(p, ordem);
  const qs = p.toString().replace(/\+/g, "%20");
  return qs ? path + "?" + qs : path;
}

/**
 * Mapeia a ordenação simples → coluna/direção do ranking MM.
 * `frota` → qtd desc; `modelos` → modelos desc; `nome` → nome asc.
 */
export function estadoDeOrdemMarcas(ordem: OrdemMarcas): {
  ordenarPor: "qtd" | "modelos" | "nome";
  ordem: "asc" | "desc";
} {
  switch (normalizarOrdemMarcas(ordem)) {
    case "modelos":
      return { ordenarPor: "modelos", ordem: "desc" };
    case "nome":
      return { ordenarPor: "nome", ordem: "asc" };
    default:
      return { ordenarPor: "qtd", ordem: "desc" };
  }
}

/**
 * Inverso de {@link estadoDeOrdemMarcas}: só devolve valor simples quando o
 * estado coincide exatamente com um dos três atalhos; senão `null`
 * (ordenação avançada via `?ord=` / cabeçalhos).
 */
export function ordemMarcasDeEstado(e: {
  ordenarPor: string;
  ordem: "asc" | "desc";
}): OrdemMarcas | null {
  if (e.ordenarPor === "qtd" && e.ordem === "desc") return "frota";
  if (e.ordenarPor === "modelos" && e.ordem === "desc") return "modelos";
  if (e.ordenarPor === "nome" && e.ordem === "asc") return "nome";
  return null;
}

/**
 * Conta modelos por id de marca no índice.
 * Ignora entradas {@link eModeloSemInformacao} (não são modelos reais).
 */
export function contarModelosPorMarca(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
): number[] {
  const out = new Array<number>(indice.marcas.length).fill(0);
  for (const mod of indice.modelos as readonly Modelo[]) {
    if (eModeloSemInformacao(mod)) continue;
    const id = mod.marca;
    if (id >= 0 && id < out.length) out[id]! += 1;
  }
  return out;
}

/** Linha mínima para ordenar a listagem de marcas. */
export interface LinhaOrdemMarcas {
  id: number;
  nome: string;
  /** Frota (veículos). */
  qtd: number;
  /** Contagem de modelos no índice (já calculada). */
  nModelos: number;
  /** Desempate estável (slug/chave). */
  chave?: string;
}

/**
 * Ordena cópia das linhas pela ordem simples.
 * Desempate: frota desc → nome A–Z → chave/id.
 */
export function ordenarLinhasMarcas<T extends LinhaOrdemMarcas>(
  linhas: readonly T[],
  ordem: OrdemMarcas,
): T[] {
  const o = normalizarOrdemMarcas(ordem);
  const chaveDe = (l: T) => l.chave ?? String(l.id);
  const desempate = (a: T, b: T) =>
    b.qtd - a.qtd ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    chaveDe(a).localeCompare(chaveDe(b), "pt-BR");
  const copia = [...linhas];
  copia.sort((a, b) => {
    if (o === "nome") {
      return (
        a.nome.localeCompare(b.nome, "pt-BR") ||
        chaveDe(a).localeCompare(chaveDe(b), "pt-BR")
      );
    }
    if (o === "modelos") {
      const d = b.nModelos - a.nModelos;
      if (d !== 0) return d;
      return desempate(a, b);
    }
    // frota
    return desempate(a, b);
  });
  return copia;
}

/**
 * Seletor compacto `<label>` + `<select id="rmm-ordem-marcas">`.
 * Visível só na aba marcas; `disabled` na visão geral.
 * Com `ordem === null` (critério avançado nos Filtros), mostra opção
 * desabilitada “Outra…” selecionada.
 */
export function htmlSeletorOrdemMarcas(
  ordem: OrdemMarcas | null,
  opcoes: { disabled?: boolean } = {},
): string {
  const avancado = ordem === null;
  const atual = avancado ? null : normalizarOrdemMarcas(ordem);
  const opts =
    (avancado
      ? `<option value="" selected disabled>Outra (filtros)</option>`
      : "") +
    OPCOES_ORDEM_MARCAS.map(
      (o) =>
        `<option value="${o.valor}"${o.valor === atual ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    ).join("");
  return (
    `<label class="marcas-ord-seletor mm-filtros-ordem mm-ranking-ux" for="rmm-ordem-marcas">` +
    `<span class="marcas-ord-rotulo">Ordenar</span>` +
    `<select id="rmm-ordem-marcas" name="ordem" aria-label="Ordenar marcas"` +
    (opcoes.disabled ? " disabled" : "") +
    `>${opts}</select></label>`
  );
}
