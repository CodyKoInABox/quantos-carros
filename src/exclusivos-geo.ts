/**
 * Agregação geográfica do recorte de marcas exclusivas (cidades e estados).
 * Contas puras — sem DOM e sem rede.
 */

import { hashComparar } from "./comparar";
import { hashCompararEstados } from "./comparar-mm-rotas";
import type { Dados } from "./dados";
import type { ArquivoMarca } from "./mm";
import { agrupar, montarGeografia, porUf, somarCidades } from "./mm-geo";

/**
 * População mínima para entrar no ranking "por 100 mil hab."
 * (evita distorção de municípios minúsculos).
 */
export const POP_MINIMA_EXCLUSIVOS_PER_CAPITA = 20_000;

export interface CidadeExclusivosGeo {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number;
  /** (total / população) × 100.000; 0 se população for 0. */
  por100Mil: number;
}

export interface EstadoExclusivosGeo {
  uf: string;
  nome: string;
  total: number;
  /** Fração do total do recorte (0–1). */
  pct: number;
}

export interface AgregacaoExclusivosGeo {
  /** Soma de veículos agregados no recorte. */
  total: number;
  cidadesPorTotal: CidadeExclusivosGeo[];
  cidadesPor100Mil: CidadeExclusivosGeo[];
  estados: EstadoExclusivosGeo[];
  /** Quantas cidades têm ≥ 1 veículo no recorte. */
  cidadesComRegistro: number;
}

/**
 * Soma `cidades` de todos os modelos de todas as marcas em um único
 * `Map<posição, quantidade>`.
 */
export function somarPosicoesMarcas(
  marcas: readonly ArquivoMarca[],
): Map<number, number> {
  return somarCidades(
    marcas.flatMap((m) => m.modelos.map((mod) => mod.cidades)),
  );
}

function compararCidadeTotal(
  a: CidadeExclusivosGeo,
  b: CidadeExclusivosGeo,
): number {
  return b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR");
}

function compararCidadePor100Mil(
  a: CidadeExclusivosGeo,
  b: CidadeExclusivosGeo,
): number {
  return b.por100Mil - a.por100Mil || a.nome.localeCompare(b.nome, "pt-BR");
}

/**
 * Agrega o mapa posição→quantidade em top cidades (total e per capita)
 * e top estados do recorte.
 */
export function agregarExclusivosPorLocal(
  dados: Dados,
  porPosicao: Map<number, number>,
  limite = 10,
): AgregacaoExclusivosGeo {
  const geo = montarGeografia(dados);
  let total = 0;
  let cidadesComRegistro = 0;
  const cidades: CidadeExclusivosGeo[] = [];

  for (const [p, qtd] of porPosicao) {
    if (qtd <= 0) continue;
    total += qtd;
    cidadesComRegistro++;
    const populacao = geo.populacao[p] ?? 0;
    cidades.push({
      codigo: geo.codigos[p]!,
      nome: geo.nomes[p]!,
      uf: geo.ufs[p]!,
      populacao,
      total: qtd,
      por100Mil: populacao > 0 ? (qtd / populacao) * 100_000 : 0,
    });
  }

  const cidadesPorTotal = [...cidades]
    .sort(compararCidadeTotal)
    .slice(0, limite);

  const cidadesPor100Mil = cidades
    .filter((c) => c.populacao >= POP_MINIMA_EXCLUSIVOS_PER_CAPITA)
    .sort(compararCidadePor100Mil)
    .slice(0, limite);

  const estados = agrupar(geo, porPosicao, porUf(geo))
    .filter((g) => g.qtd > 0)
    .slice(0, limite)
    .map((g) => ({
      uf: g.chave,
      nome: dados.meta.ufs[g.chave] ?? g.chave,
      total: g.qtd,
      pct: total > 0 ? g.qtd / total : 0,
    }));

  return {
    total,
    cidadesPorTotal,
    cidadesPor100Mil,
    estados,
    cidadesComRegistro,
  };
}

/**
 * Link do comparador de cidades com os 2 ou 3 primeiros.
 * Precisa de pelo menos 2 cidades.
 */
export function linkCompararTopCidadesExclusivos(
  cidades: readonly Pick<CidadeExclusivosGeo, "codigo">[],
): string | null {
  if (cidades.length < 2) return null;
  return hashComparar(cidades.slice(0, 3).map((c) => c.codigo));
}

/**
 * Link do comparador de estados com os 2 ou 3 primeiros.
 * Precisa de pelo menos 2 estados.
 */
export function linkCompararTopEstadosExclusivos(
  estados: readonly Pick<EstadoExclusivosGeo, "uf">[],
): string | null {
  if (estados.length < 2) return null;
  return hashCompararEstados(estados.slice(0, 3).map((e) => e.uf));
}
