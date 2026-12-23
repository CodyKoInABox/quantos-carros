/**
 * Ponte Pesquisa / Ranking → Mapa (`#/`).
 * Contas puras — sem DOM. Usa os parâmetros reais de `estado-url-mapa`
 * (`tipo`, `metrica`, `marca`/`modelo`, `dim`/`valor`, `regiao`/`uf`/`municipio`).
 */

import { escreverEstadoMapa, lerEstadoMapa } from "./estado-url-mapa";
import type { ContextoMapa, EstadoMapa } from "./estado-url-mapa";
import type { Foco } from "./foco-mapa";
import { esc } from "./html";
import { PERIODO_ATUAL } from "./periodo-mapa";
import type { CriterioAtivo, EstadoPesquisa, LocalPesquisa } from "./pesquisa";
import type { EstadoRankingEstados } from "./ranking-estados";
import type { EstadoRankingMunicipios } from "./ranking-municipios-estado";
import {
  buscaMapaDoRankingEstados,
  buscaMapaDoRankingMunicipios,
  estadoMapaDoRankingEstados,
  estadoMapaDoRankingMunicipios,
  hashMapaDoRankingEstados,
  hashMapaDoRankingMunicipios,
} from "./ranking-para-mapa";
import { DIMENSOES_MAPA, SELECAO_PADRAO } from "./selecao";
import type { Selecao } from "./selecao";

/** Dimensões SENATRAN com camada coroplética no mapa (`public/data/dim/meta.json` → `mapa`). */
export const DIMENSOES_CAMADA_MAPA = DIMENSOES_MAPA;

export type ModoPonteMapa = "tipo" | "dimensao" | "marca-modelo" | "local";

/** Resultado da ponte: URL do mapa + rótulos acessíveis. */
export interface PonteMapa {
  /** Query canônica (`?…` ou `""` para o mapa padrão). */
  busca: string;
  /** Hash `#/` ou `#/?…`. */
  hash: string;
  /** Texto visível do link (pt-BR). */
  rotulo: string;
  /** `aria-label` descritivo. */
  ariaLabel: string;
  /**
   * Como a ponte mapeou a consulta:
   * - `tipo` / `dimensao` / `marca-modelo`: indicador equivalente no mapa
   * - `local`: só o recorte geográfico (anos, múltiplos critérios, etc.)
   */
  modo: ModoPonteMapa;
}

export interface OpcoesPontePesquisa {
  /** Rótulo do local (ex.: "São Paulo (SP)", "Sul", "Brasil"). */
  rotuloLocal?: string;
}

/** Local da pesquisa → foco do mapa (`?regiao=` / `?uf=` / `?municipio=`). */
export function focoDaLocalPesquisa(local: LocalPesquisa): Foco | null {
  if (local.tipo === "uf") return { tipo: "uf", uf: local.uf };
  if (local.tipo === "regiao") return { tipo: "regiao", slug: local.slug };
  if (local.tipo === "municipio")
    return { tipo: "municipio", codigo: local.codigo };
  return null;
}

function selecaoPadrao(): Selecao {
  return { ...SELECAO_PADRAO, dimensao: null };
}

/**
 * Seleção do mapa equivalente a um critério único da pesquisa.
 * `null` quando não há camada (anos) ou o critério não é mapeável sozinho.
 */
export function selecaoDoCriterioPesquisa(
  e: EstadoPesquisa,
  c: CriterioAtivo,
): { selecao: Selecao; modo: Exclude<ModoPonteMapa, "local"> } | null {
  if (c.id === "tipo") {
    return {
      modo: "tipo",
      selecao: {
        tipo: c.valor,
        metrica: "total",
        veiculo: null,
        dimensao: null,
      },
    };
  }
  if (c.id === "marca") {
    if (!e.marca) return null;
    return {
      modo: "marca-modelo",
      selecao: {
        tipo: "TOTAL",
        metrica: "total",
        veiculo: { marca: e.marca, modelo: e.modelo },
        dimensao: null,
      },
    };
  }
  if ((DIMENSOES_CAMADA_MAPA as readonly string[]).includes(c.id)) {
    return {
      modo: "dimensao",
      selecao: {
        tipo: "TOTAL",
        metrica: "pct",
        veiculo: null,
        dimensao: { dim: c.id, valor: c.valor },
      },
    };
  }
  // ano_fabricacao / ano_modelo: sem camada coroplética nacional.
  return null;
}

/** Estado completo do mapa a partir da pesquisa (sempre definido). */
export function estadoMapaDaPesquisa(
  e: EstadoPesquisa,
  criterios: readonly CriterioAtivo[],
): { estado: EstadoMapa; modo: ModoPonteMapa } {
  const foco = focoDaLocalPesquisa(e.local);
  if (criterios.length === 1) {
    const mapeado = selecaoDoCriterioPesquisa(e, criterios[0]!);
    if (mapeado) {
      return {
        modo: mapeado.modo,
        estado: {
          selecao: mapeado.selecao,
          periodo: PERIODO_ATUAL,
          foco,
        },
      };
    }
  }
  // Sem critério mapeável (vazio, anos, múltiplos): abre o mapa no local.
  return {
    modo: "local",
    estado: {
      selecao: selecaoPadrao(),
      periodo: PERIODO_ATUAL,
      foco,
    },
  };
}

function rotulosPonte(
  modo: ModoPonteMapa,
  rotuloLocal: string | undefined,
): Pick<PonteMapa, "rotulo" | "ariaLabel"> {
  const local =
    rotuloLocal && rotuloLocal.trim() && rotuloLocal.trim() !== "Brasil"
      ? rotuloLocal.trim()
      : null;

  if (modo === "local" || (modo === "marca-modelo" && local)) {
    if (local) {
      const porMarca = modo === "marca-modelo";
      return {
        rotulo: `Ver ${local} no mapa`,
        ariaLabel: porMarca
          ? `Ver ${local} no mapa com a marca ou modelo da consulta`
          : `Ver ${local} no mapa interativo (recorte geográfico da consulta)`,
      };
    }
    return {
      rotulo: "Ver no mapa",
      ariaLabel:
        modo === "marca-modelo"
          ? "Ver no mapa interativo com a marca ou modelo da consulta"
          : "Ver o Brasil no mapa interativo",
    };
  }

  const detalhe =
    modo === "tipo"
      ? "tipo de veículo"
      : modo === "dimensao"
        ? "dimensão SENATRAN"
        : "marca ou modelo";
  return {
    rotulo: "Ver no mapa",
    ariaLabel: local
      ? `Ver ${local} no mapa com o ${detalhe} da consulta`
      : `Ver no mapa interativo com o ${detalhe} da consulta`,
  };
}

/**
 * Ponte completa Pesquisa → Mapa.
 * Sempre retorna um link útil (indicador equivalente ou foco no local).
 */
export function ponteMapaDaPesquisa(
  e: EstadoPesquisa,
  criterios: readonly CriterioAtivo[],
  opcoes: OpcoesPontePesquisa = {},
): PonteMapa {
  const { estado, modo } = estadoMapaDaPesquisa(e, criterios);
  const busca = escreverEstadoMapa(estado);
  const hash = "#/" + (busca ? "?" + busca.slice(1) : "");
  const { rotulo, ariaLabel } = rotulosPonte(modo, opcoes.rotuloLocal);
  return { busca, hash, rotulo, ariaLabel, modo };
}

/** Query do mapa (`?…` ou `""`). */
export function buscaMapaDaPesquisa(
  e: EstadoPesquisa,
  criterios: readonly CriterioAtivo[],
): string {
  return ponteMapaDaPesquisa(e, criterios).busca;
}

/** Hash canônico `#/` ou `#/?…`. */
export function hashMapaDaPesquisa(
  e: EstadoPesquisa,
  criterios: readonly CriterioAtivo[],
): string {
  return ponteMapaDaPesquisa(e, criterios).hash;
}

/**
 * Compatível com o parser do mapa: `lerEstadoMapa(busca, ctx)` deve
 * reproduzir a seleção e o foco gerados pela ponte.
 */
export function roundTripPonteMapa(
  e: EstadoPesquisa,
  criterios: readonly CriterioAtivo[],
  ctx: ContextoMapa,
): { escrito: EstadoMapa; lido: ReturnType<typeof lerEstadoMapa> } {
  const { estado } = estadoMapaDaPesquisa(e, criterios);
  const busca = escreverEstadoMapa(estado);
  return { escrito: estado, lido: lerEstadoMapa(busca, ctx) };
}

function modoDoEstadoMapa(estado: EstadoMapa): ModoPonteMapa {
  if (estado.selecao.veiculo) return "marca-modelo";
  if (estado.selecao.dimensao) return "dimensao";
  if (
    estado.selecao.tipo !== "TOTAL" ||
    estado.selecao.metrica !== "total" ||
    estado.periodo.modo !== "atual"
  ) {
    return "tipo";
  }
  return estado.foco ? "local" : "tipo";
}

/** Ponte Ranking de estados → Mapa. */
export function ponteMapaDoRankingEstados(
  e: EstadoRankingEstados,
  opcoes: OpcoesPontePesquisa = {},
): PonteMapa {
  const estado = estadoMapaDoRankingEstados(e);
  const modo = modoDoEstadoMapa(estado);
  const { rotulo, ariaLabel } = rotulosPonte(modo, opcoes.rotuloLocal);
  return {
    busca: buscaMapaDoRankingEstados(e),
    hash: hashMapaDoRankingEstados(e),
    rotulo: opcoes.rotuloLocal && modo === "local" ? rotulo : "Ver no mapa",
    ariaLabel: opcoes.rotuloLocal
      ? ariaLabel
      : "Ver no mapa interativo com o indicador e o recorte deste ranking",
    modo,
  };
}

/** Ponte Ranking de municípios → Mapa. */
export function ponteMapaDoRankingMunicipios(
  e: EstadoRankingMunicipios,
  opcoes: OpcoesPontePesquisa = {},
): PonteMapa {
  const estado = estadoMapaDoRankingMunicipios(e);
  const modo = modoDoEstadoMapa(estado);
  const { rotulo, ariaLabel } = rotulosPonte(modo, opcoes.rotuloLocal);
  return {
    busca: buscaMapaDoRankingMunicipios(e),
    hash: hashMapaDoRankingMunicipios(e),
    rotulo: opcoes.rotuloLocal && modo === "local" ? rotulo : "Ver no mapa",
    ariaLabel: opcoes.rotuloLocal
      ? ariaLabel
      : "Ver no mapa interativo com o indicador e o recorte deste ranking",
    modo,
  };
}

/**
 * HTML do atalho "Ver no mapa" (pt-BR).
 * Classes padrão já têm alvo ≥44px e ficam ocultas em `@media print`.
 */
export function htmlVerNoMapa(
  ponte: Pick<PonteMapa, "rotulo" | "ariaLabel">,
  href: string,
  classe = "botao-mais pq-ver-mapa",
): string {
  return (
    `<a class="${esc(classe)}" href="${esc(href)}"` +
    ` aria-label="${esc(ponte.ariaLabel)}">` +
    esc(ponte.rotulo) +
    "</a>"
  );
}

export {
  buscaMapaDoRankingEstados,
  buscaMapaDoRankingMunicipios,
  hashMapaDoRankingEstados,
  hashMapaDoRankingMunicipios,
};
