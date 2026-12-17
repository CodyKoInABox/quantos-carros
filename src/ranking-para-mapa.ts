/**
 * Traduz o estado do Ranking (municípios / estados) para a URL canônica do mapa.
 * Contas puras — sem DOM.
 */

import { escreverEstadoMapa } from "./estado-url-mapa";
import type { EstadoMapa } from "./estado-url-mapa";
import type { Foco } from "./foco-mapa";
import { PERIODO_ATUAL } from "./linha-tempo";
import type { Periodo } from "./linha-tempo";
import { MES_CRESCIMENTO_PRESET, SLUG_ELETRICO_PRESET } from "./presets-mapa";
import type { EstadoRankingEstados } from "./ranking-estados";
import {
  reconciliarRegiaoUf,
  reconciliarTipoIndicador,
} from "./ranking-municipios";
import type {
  EstadoRankingMunicipios,
  IndicadorMunicipios,
} from "./ranking-municipios";
import type { Selecao } from "./selecao";

function selecaoPeriodoDoIndicador(
  indicador: IndicadorMunicipios,
  tipo: string,
): { selecao: Selecao; periodo: Periodo } {
  const { tipo: t, indicador: ind } = reconciliarTipoIndicador(tipo, indicador);
  switch (ind) {
    case "por-mil":
      return {
        selecao: {
          tipo: t,
          metrica: "por1000",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      };
    case "automoveis-por-mil":
      return {
        selecao: {
          tipo: "AUTOMOVEL",
          metrica: "por1000",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      };
    case "motocicletas-por-mil":
      return {
        selecao: {
          tipo: "MOTOCICLETA",
          metrica: "por1000",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      };
    case "motos-pct":
      return {
        selecao: {
          tipo: "MOTOCICLETA",
          metrica: "pct",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      };
    case "tipo-pct":
      return {
        selecao: {
          tipo: t,
          metrica: "pct",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      };
    case "crescimento":
      return {
        selecao: {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: null,
          dimensao: null,
        },
        periodo: { modo: "crescimento", de: MES_CRESCIMENTO_PRESET },
      };
    case "eletricos":
      return {
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUG_ELETRICO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      };
    case "total":
    default:
      return {
        selecao: {
          tipo: t,
          metrica: "total",
          veiculo: null,
          dimensao: null,
        },
        periodo: PERIODO_ATUAL,
      };
  }
}

function focoDoRankingMunicipios(e: EstadoRankingMunicipios): Foco | null {
  const { regiao, uf } = reconciliarRegiaoUf(e.regiao, e.uf);
  if (uf) return { tipo: "uf", uf };
  if (regiao) return { tipo: "regiao", slug: regiao };
  return null;
}

function focoDoRankingEstados(e: EstadoRankingEstados): Foco | null {
  if (e.regiao) return { tipo: "regiao", slug: e.regiao };
  return null;
}

/** Estado completo do mapa correspondente ao ranking de municípios. */
export function estadoMapaDoRankingMunicipios(
  e: EstadoRankingMunicipios,
): EstadoMapa {
  const { tipo, indicador } = reconciliarTipoIndicador(e.tipo, e.indicador);
  const { selecao, periodo } = selecaoPeriodoDoIndicador(indicador, tipo);
  return { selecao, periodo, foco: focoDoRankingMunicipios(e) };
}

/** Estado completo do mapa correspondente ao ranking de estados. */
export function estadoMapaDoRankingEstados(
  e: EstadoRankingEstados,
): EstadoMapa {
  const { tipo, indicador } = reconciliarTipoIndicador(e.tipo, e.indicador);
  const { selecao, periodo } = selecaoPeriodoDoIndicador(indicador, tipo);
  return { selecao, periodo, foco: focoDoRankingEstados(e) };
}

/**
 * Hash canônico do mapa a partir do ranking de municípios (`#/` ou `#/?…`).
 * Na UI, use `pathname + hash.slice(2)` (ou `buscaMapaDoRanking*`) como `href`.
 */
export function hashMapaDoRankingMunicipios(
  e: EstadoRankingMunicipios,
): string {
  const busca = escreverEstadoMapa(estadoMapaDoRankingMunicipios(e));
  return "#/" + (busca ? "?" + busca.slice(1) : "");
}

/** Hash canônico do mapa a partir do ranking de estados (`#/` ou `#/?…`). */
export function hashMapaDoRankingEstados(e: EstadoRankingEstados): string {
  const busca = escreverEstadoMapa(estadoMapaDoRankingEstados(e));
  return "#/" + (busca ? "?" + busca.slice(1) : "");
}

/** Query do mapa (`?…` ou `""`) — pronta para concatenar ao `pathname`. */
export function buscaMapaDoRankingMunicipios(
  e: EstadoRankingMunicipios,
): string {
  return escreverEstadoMapa(estadoMapaDoRankingMunicipios(e));
}

/** Query do mapa (`?…` ou `""`) — pronta para concatenar ao `pathname`. */
export function buscaMapaDoRankingEstados(e: EstadoRankingEstados): string {
  return escreverEstadoMapa(estadoMapaDoRankingEstados(e));
}
