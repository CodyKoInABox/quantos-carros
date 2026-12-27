/**
 * Ponte bidirecional Ranking ↔ Mapa.
 * - Ranking → Mapa: `hashMapaDoRankingMunicipios` / `hashMapaDoRankingEstados`
 * - Mapa → Ranking: `hashRankingDoMapa`
 * Contas puras — sem DOM. Estilo do atalho “Ver no mapa”:
 * `ranking-municipios-moderno.css`.
 */

import "./ranking-municipios-moderno.css";
import type { Municipios } from "./dados";
import { escreverEstadoMapa } from "./estado-url-mapa";
import type { EstadoMapa } from "./estado-url-mapa";
import type { Foco } from "./foco-mapa";
import { PERIODO_ATUAL } from "./periodo-mapa";
import type { Periodo } from "./periodo-mapa";
import {
  MES_CRESCIMENTO_PRESET,
  SLUG_ELETRICO_PRESET,
} from "./mes-crescimento";
import type { EstadoRankingEstados } from "./ranking-estados";
import {
  ESTADO_PADRAO,
  hashRankingMunicipios,
  reconciliarRegiaoUf,
  reconciliarTipoIndicador,
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
} from "./ranking-municipios-estado";
import type {
  EstadoRankingMunicipios,
  IndicadorMunicipios,
} from "./ranking-municipios-estado";
import type { Selecao } from "./selecao";

/**
 * Classes do atalho Ranking → Mapa: link discreto, nítido e com alvo tátil
 * confortável (ver `ranking-municipios-moderno.css`).
 */
export const CLASSE_VER_NO_MAPA_RANKING =
  "cmp-link-cidade rm-ver-mapa rmm-ver-mapa";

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
    case "eletricos-pct":
      return {
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUG_ELETRICO_PRESET },
        },
        periodo: PERIODO_ATUAL,
      };
    case "diesel-pct":
      return {
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUGS_DIESEL[0]! },
        },
        periodo: PERIODO_ATUAL,
      };
    case "flex-pct":
      return {
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUGS_FLEX[0]! },
        },
        periodo: PERIODO_ATUAL,
      };
    case "gasolina-pct":
      return {
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: SLUGS_GASOLINA[0]! },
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

/**
 * Foco geográfico do mapa → `uf` / `regiao` do ranking de municípios.
 * Município focado vira a UF da cidade (o ranking não tem filtro por município).
 */
function escopoDoFocoMapa(
  foco: Foco | null,
  municipios?: Municipios,
): Pick<EstadoRankingMunicipios, "regiao" | "uf"> {
  if (!foco) return { regiao: null, uf: null };
  if (foco.tipo === "uf") return reconciliarRegiaoUf(null, foco.uf);
  if (foco.tipo === "regiao") return reconciliarRegiaoUf(foco.slug, null);
  const uf = municipios?.[foco.codigo]?.uf ?? null;
  return reconciliarRegiaoUf(null, uf);
}

/**
 * Tipo + métrica do mapa → indicador/tipo canônicos do ranking (após
 * `reconciliarTipoIndicador`). Presets especiais (`automoveis-por-mil`,
 * `motos-pct`, …) usam a forma com `tipo: "TOTAL"`.
 */
function indicadorTipoDoMapa(
  selecao: Selecao,
  periodo: Periodo,
): Pick<EstadoRankingMunicipios, "tipo" | "indicador"> {
  if (
    selecao.dimensao?.dim === "combustivel" &&
    (SLUGS_ELETRICOS as readonly string[]).includes(selecao.dimensao.valor)
  ) {
    return reconciliarTipoIndicador("TOTAL", "eletricos");
  }
  if (periodo.modo === "crescimento") {
    return reconciliarTipoIndicador("TOTAL", "crescimento");
  }
  // Marca/modelo não tem equivalente no ranking de municípios: mantém o
  // ranking padrão (total) + foco geográfico, para o rótulo "Ver ranking"
  // continuar previsível (não navega para `#/marca/…` / `#/modelo/…`).
  if (selecao.veiculo) {
    return reconciliarTipoIndicador("TOTAL", "total");
  }

  const { tipo, metrica } = selecao;
  if (tipo === "TOTAL") {
    return reconciliarTipoIndicador(
      "TOTAL",
      metrica === "por1000" ? "por-mil" : "total",
    );
  }
  if (tipo === "AUTOMOVEL" && metrica === "por1000") {
    return reconciliarTipoIndicador("TOTAL", "automoveis-por-mil");
  }
  if (tipo === "MOTOCICLETA" && metrica === "por1000") {
    return reconciliarTipoIndicador("TOTAL", "motocicletas-por-mil");
  }
  if (tipo === "MOTOCICLETA" && metrica === "pct") {
    return reconciliarTipoIndicador("TOTAL", "motos-pct");
  }
  if (metrica === "por1000") {
    return reconciliarTipoIndicador(tipo, "por-mil");
  }
  if (metrica === "pct") {
    return reconciliarTipoIndicador(tipo, "tipo-pct");
  }
  return reconciliarTipoIndicador(tipo, "total");
}

/** Estado do ranking de municípios correspondente à seleção atual do mapa. */
export function estadoRankingDoMapa(
  selecao: Selecao,
  periodo: Periodo,
  foco: Foco | null,
  municipios?: Municipios,
): EstadoRankingMunicipios {
  const { tipo, indicador } = indicadorTipoDoMapa(selecao, periodo);
  const { regiao, uf } = escopoDoFocoMapa(foco, municipios);
  return {
    ...ESTADO_PADRAO,
    tipo,
    indicador,
    regiao,
    uf,
  };
}

/**
 * Hash canônico `#/ranking/municipios?…` a partir do estado do mapa.
 * Preserva tipo/métrica/preset (elétricos, crescimento) e o foco geográfico
 * (UF, região; município → UF da cidade).
 */
export function hashRankingDoMapa(
  selecao: Selecao,
  periodo: Periodo,
  foco: Foco | null,
  municipios?: Municipios,
): string {
  return hashRankingMunicipios(
    estadoRankingDoMapa(selecao, periodo, foco, municipios),
  );
}
