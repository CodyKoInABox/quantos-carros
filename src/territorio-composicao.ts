/**
 * Composição visual da frota em `#/estado/:uf` e `#/regiao/:slug`:
 * reutiliza a barra interativa de `municipio-composicao` com frase-resumo
 * e links para `#/pesquisa` (UF+tipo ou região+tipo) / ranking.
 */

import "./territorio-composicao-moderno.css";
import "./territorio-ux-moderno.css";
import type { IdGrupoComposicao } from "./composicao-frota";
import {
  fraseResumoComposicao,
  renderizarComposicaoInterativa,
  TIPO_PESQUISA_POR_GRUPO,
  type EscopoFraseComposicao,
} from "./municipio-composicao";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type EstadoPesquisa,
} from "./pesquisa";
import { hrefRankingTipoVeiculo } from "./ranking-municipios";

export { fraseResumoComposicao, TIPO_PESQUISA_POR_GRUPO };

export type EscopoComposicaoTerritorio = "estado" | "regiao";

/** Hash `#/pesquisa?local=uf:<uf>&tipo=<slug>` para o grupo. */
export function hashPesquisaGrupoEstado(
  uf: string,
  grupo: IdGrupoComposicao,
): string {
  const estado: EstadoPesquisa = {
    ...ESTADO_PESQUISA_PADRAO,
    local: { tipo: "uf", uf: uf.toUpperCase() },
    tipo: TIPO_PESQUISA_POR_GRUPO[grupo],
  };
  return hashPesquisa(estado);
}

/** Hash `#/pesquisa?local=regiao:<slug>&tipo=<slug>` para o grupo. */
export function hashPesquisaGrupoRegiao(
  slug: string,
  grupo: IdGrupoComposicao,
): string {
  const estado: EstadoPesquisa = {
    ...ESTADO_PESQUISA_PADRAO,
    local: { tipo: "regiao", slug },
    tipo: TIPO_PESQUISA_POR_GRUPO[grupo],
  };
  return hashPesquisa(estado);
}

/**
 * Link do grupo na legenda de região: Pesquisa filtrada; alternativa
 * `ranking` aponta o ranking de municípios da região pelo tipo.
 */
export function hrefGrupoComposicaoRegiao(
  slug: string,
  grupo: IdGrupoComposicao,
  destino: "pesquisa" | "ranking" = "pesquisa",
): string {
  if (destino === "ranking") {
    return hrefRankingTipoVeiculo(TIPO_PESQUISA_POR_GRUPO[grupo], {
      regiao: slug,
    });
  }
  return hashPesquisaGrupoRegiao(slug, grupo);
}

/** Hash `#/pesquisa` com local territorial + tipo do grupo. */
export function hashPesquisaGrupoTerritorio(
  escopo: EscopoComposicaoTerritorio,
  chave: string,
  grupo: IdGrupoComposicao,
): string {
  if (escopo === "estado") return hashPesquisaGrupoEstado(chave, grupo);
  return hashPesquisaGrupoRegiao(chave, grupo);
}

/**
 * Frase-resumo para estado/região.
 * Ex.: `"Automóveis respondem por 56,4% da frota do estado, …"`.
 */
export function fraseResumoComposicaoTerritorio(
  fatias: Parameters<typeof fraseResumoComposicao>[0],
  escopo: EscopoComposicaoTerritorio,
): string {
  const fraseEscopo: EscopoFraseComposicao = escopo;
  return fraseResumoComposicao(fatias, fraseEscopo);
}

/**
 * HTML da composição interativa em `#/estado/:uf` ou `#/regiao/:slug`.
 * Legenda e segmentos apontam para `#/pesquisa` já filtrada.
 */
export function renderizarComposicaoTerritorio(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
  escopo: EscopoComposicaoTerritorio,
  chave: string,
): string {
  const onde = escopo === "estado" ? "neste estado" : "nesta região";
  return renderizarComposicaoInterativa(valoresPorTipo, total, {
    fraseEscopo: escopo,
    hrefGrupo: (grupo) => hashPesquisaGrupoTerritorio(escopo, chave, grupo),
    ariaExplorar: (tip) => `Explorar ${tip} ${onde}`,
    classeExtra: "lug-comp lug-ux-moderno",
    // Principais (automóveis/motos) visíveis; restantes sob “Ver mais N grupos”.
    legendaProgressiva: true,
  });
}
