/**
 * Loaders JSON de `public/data/dim/` com cache LRU + deduplicação em voo.
 * Tipos mínimos para o mapa e o prefetch; a lógica de perfil/CSV fica em `dim.ts`.
 */

import { CAPACIDADE_CACHE_DIM, CacheLruAssincrono } from "./cache-dados";
import { buscarJson } from "./dados";

export interface CategoriaDim {
  slug: string;
  rotulo: string;
}

export interface DimensaoMeta {
  nome: string;
  fonte: string;
  codificacao: "densa" | "sequencias";
  categorias?: CategoriaDim[];
  ano_min?: number;
  ano_max?: number;
  nao_informado?: number;
}

export interface FonteDim {
  arquivo: string;
  url: string;
  modificado: string | null;
}

export interface MetaDim {
  mes: string;
  fonte: string;
  fontes: Record<string, FonteDim>;
  dimensoes: Record<string, DimensaoMeta>;
  regioes: string[];
  mapa: string[];
  notas: Record<string, string>;
}

type Totais = Record<string, number[]>;

export interface NacionalDim {
  brasil: Totais;
  regioes: Record<string, Totais>;
  ufs: Record<string, Totais>;
}

export interface UfDim {
  uf: string;
  municipios: Record<string, Totais>;
}

const cache = new CacheLruAssincrono<unknown>(CAPACIDADE_CACHE_DIM);

/** Limpa o cache LRU/em voo (só para testes). */
export function resetCacheDadosDimParaTestes(): void {
  cache.limpar();
}

/** Tamanho do cache resolvido (só para testes). */
export function tamanhoCacheDadosDimParaTestes(): number {
  return cache.tamanho;
}

function carregar<T>(caminho: string): Promise<T> {
  // Só em voo no fetch base: o LRU de dim retém o sucesso (mobile-safe).
  return cache.obter(caminho, () =>
    buscarJson<T>(caminho, { cacheResolvido: false }),
  ) as Promise<T>;
}

export const carregarMetaDim = () => carregar<MetaDim>("dim/meta.json");
export const carregarNacionalDim = () =>
  carregar<NacionalDim>("dim/nacional.json");
export const carregarUfDim = (uf: string) =>
  carregar<UfDim>(`dim/uf/${uf}.json`);
