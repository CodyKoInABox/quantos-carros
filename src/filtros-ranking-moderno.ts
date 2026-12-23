/**
 * Detecção de filtro ativo, reset limpo e pill "Limpar filtros" com
 * divulgação progressiva em `#/ranking` (MM) e `#/ranking/municipios`.
 * Contas/HTML puros — CSS: `filtros-ranking-moderno.css`.
 * Sem import runtime de `ranking-mm` (evita inchamento do chunk de municípios).
 */

import { esc } from "./html";
import type { EstadoRankingMM } from "./ranking-mm";
import {
  ESTADO_PADRAO,
  ORDEM_MUNICIPIOS_PADRAO,
  normalizarOrdemMunicipios,
  reconciliarTipoIndicador,
  type EstadoRankingMunicipios,
} from "./ranking-municipios-estado";

import "./filtros-ranking-moderno.css";

/** Extras locais (busca tipada / só favoritas) fora do hash canônico. */
export interface ExtrasFiltroRankingMunicipios {
  /** Texto do campo; se omitido, usa `e.q`. */
  consulta?: string;
  /** Toggle local "Só favoritas". */
  somenteFavoritas?: boolean;
}

/**
 * Há filtro/busca/ordem que justifica "Limpar filtros"?
 * Não conta `tipo` (categoria de veículo): limpar preserva carros vs motos.
 */
export function temFiltrosRankingMunicipiosAtivos(
  e: EstadoRankingMunicipios,
  extras: ExtrasFiltroRankingMunicipios = {},
): boolean {
  const q = (extras.consulta ?? e.q).trim();
  const ordem = normalizarOrdemMunicipios(e.ordem);
  return (
    q !== "" ||
    !!e.uf ||
    !!e.regiao ||
    !!e.porte ||
    e.pop > 0 ||
    e.indicador !== ESTADO_PADRAO.indicador ||
    ordem.coluna !== ORDEM_MUNICIPIOS_PADRAO.coluna ||
    ordem.crescente !== ORDEM_MUNICIPIOS_PADRAO.crescente ||
    !!extras.somenteFavoritas
  );
}

/**
 * Estado limpo preservando a categoria de veículo (`tipo`).
 * Indicador/ordem/geo/busca/porte/pop voltam ao padrão; `reconciliarTipoIndicador`
 * evita combinações inválidas (ex.: tipo-pct sem tipo).
 */
export function limparFiltrosRankingMunicipiosPreservandoTipo(
  e: EstadoRankingMunicipios,
): EstadoRankingMunicipios {
  const { tipo, indicador } = reconciliarTipoIndicador(
    e.tipo,
    ESTADO_PADRAO.indicador,
  );
  return {
    ...ESTADO_PADRAO,
    tipo,
    indicador,
    ordem: { ...ORDEM_MUNICIPIOS_PADRAO },
  };
}

/**
 * Há filtro ativo no explorador MM (busca, mínimo, exclusivas, com_modelo,
 * ordenação ≠ padrão)? A aba `tipo` (marcas/modelos) não conta.
 */
export function temFiltrosRankingMMAtivos(
  e: Pick<
    EstadoRankingMM,
    "q" | "min" | "exclusivas" | "comModelo" | "ordenarPor" | "ordem"
  >,
): boolean {
  return (
    e.q.trim() !== "" ||
    (e.min !== null && e.min > 0) ||
    e.exclusivas !== false ||
    e.comModelo ||
    e.ordenarPor !== "qtd" ||
    e.ordem !== "desc"
  );
}

/**
 * Reset limpo preservando a aba marcas/modelos (`tipo`).
 * `exclusivas` (carros vs motos) e `com_modelo` são filtros e voltam ao padrão;
 * carros e motos seguem separados via o seletor de exclusivas, não misturados.
 */
export function limparFiltrosRankingMMPreservandoTipo(
  e: Pick<EstadoRankingMM, "tipo">,
): EstadoRankingMM {
  return {
    tipo: e.tipo,
    ordenarPor: "qtd",
    ordem: "desc",
    min: null,
    q: "",
    exclusivas: false,
    comModelo: false,
  };
}

/**
 * Pill discreto "Limpar filtros" (`frm-limpar-filtros`).
 * `dataAttr` no formato `data-…` (ex.: `data-rm-limpar`).
 */
export function botaoLimparFiltrosRanking(
  dataAttr: string,
  rotulo: "Limpar filtro" | "Limpar filtros" = "Limpar filtros",
): string {
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="filtro-limpar frm-limpar-filtros" ${attr}>` +
    esc(rotulo) +
    `</button>`
  );
}

/**
 * Divulgação progressiva: devolve o pill só com filtro ativo; senão `""`.
 */
export function htmlLimparFiltrosRankingSeAtivo(
  ativo: boolean,
  dataAttr: string,
  rotulo: "Limpar filtro" | "Limpar filtros" = "Limpar filtros",
): string {
  if (!ativo) return "";
  return botaoLimparFiltrosRanking(dataAttr, rotulo);
}

/**
 * Faixa com chips de região (ou outro HTML) + pill limpar opcional.
 * Uma linha no desktop; rolagem/quebra no mobile via CSS.
 */
export function htmlFaixaFiltrosRanking(opcoes: {
  chipsHtml: string;
  limparHtml?: string;
  className?: string;
}): string {
  const limpar = (opcoes.limparHtml ?? "").trim();
  const cls = opcoes.className
    ? `frm-faixa-filtros ${opcoes.className}`
    : "frm-faixa-filtros";
  return (
    `<div class="${esc(cls)}">` +
    opcoes.chipsHtml +
    (limpar ? `<div class="frm-faixa-limpar">${limpar}</div>` : "") +
    `</div>`
  );
}
