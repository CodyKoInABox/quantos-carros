/** Camada do mapa para uma categoria de dimensão (combustível, cor, potência…). */

import type { Dados } from "./dados";
import { buscarJson } from "./dados";
import { carregarMetaDim, type CategoriaDim, type MetaDim } from "./dados-dim";
import type { Camada } from "./camada";
import type { FiltroDimensao } from "./selecao";

export interface MapaDim {
  dimensao: string;
  municipios: number[];
  /** Uma lista de quantidades por município, na ordem das categorias do meta. */
  v: number[][];
}

/**
 * Cache por arquivo+índice (WeakMap): evita remontar o Map IBGE ao voltar
 * à mesma categoria sem prender o JSON na memória depois do GC.
 */
const cacheCategoria = new WeakMap<MapaDim, Map<number, Map<string, number>>>();

/** Quantidade da categoria `indice` em cada município (0 quando não há). */
export function valoresDaCategoria(
  arq: MapaDim,
  indice: number,
): Map<string, number> {
  let porIndice = cacheCategoria.get(arq);
  if (!porIndice) {
    porIndice = new Map();
    cacheCategoria.set(arq, porIndice);
  }
  const hit = porIndice.get(indice);
  if (hit) return hit;
  const out = new Map<string, number>();
  arq.municipios.forEach((codigo, i) => {
    out.set(String(codigo), arq.v[i]?.[indice] ?? 0);
  });
  porIndice.set(indice, out);
  return out;
}

/** Frota de cada município no arquivo da dimensão (soma das categorias). */
export function totaisDaDimensao(arq: MapaDim): Map<string, number> {
  const out = new Map<string, number>();
  arq.municipios.forEach((codigo, i) => {
    out.set(
      String(codigo),
      (arq.v[i] ?? []).reduce((a, b) => a + b, 0),
    );
  });
  return out;
}

export function acharCategoria(
  meta: MetaDim,
  f: FiltroDimensao,
): {
  dim: string;
  nomeDim: string;
  indice: number;
  categoria: CategoriaDim;
} | null {
  const info = meta.dimensoes[f.dim];
  if (!info?.categorias || !meta.mapa.includes(f.dim)) return null;
  const indice = info.categorias.findIndex((c) => c.slug === f.valor);
  if (indice < 0) return null;
  return {
    dim: f.dim,
    nomeDim: info.nome,
    indice,
    categoria: info.categorias[indice]!,
  };
}

const cache = new Map<string, Promise<MapaDim>>();

export function carregarMapaDim(dim: string): Promise<MapaDim> {
  let p = cache.get(dim);
  if (!p) {
    p = buscarJson<MapaDim>(`dim/mapa/${dim}.json`);
    cache.set(dim, p);
    p.catch(() => cache.delete(dim));
  }
  return p;
}

export interface CamadaDimensao extends Camada {
  /** Categoria e dimensão, para o texto "Mostrando …". */
  rotuloFiltro: string;
}

/** Carrega a camada da dimensão (null se a dimensão ou a categoria não existir). Fica em cache. */
export async function carregarCamadaDimensao(
  _dados: Dados,
  f: FiltroDimensao,
): Promise<CamadaDimensao | null> {
  const meta = await carregarMetaDim();
  const cat = acharCategoria(meta, f);
  if (!cat) return null;
  const arq = await carregarMapaDim(f.dim);
  if (arq.dimensao !== f.dim) return null;
  const nome = `${cat.nomeDim}: ${cat.categoria.rotulo}`;
  return {
    nome,
    titulo: nome,
    base: valoresDaCategoria(arq, cat.indice),
    pagina: null,
    participacao: true,
    rotuloFiltro: nome,
  };
}
