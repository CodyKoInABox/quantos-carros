/**
 * Loaders JSON de `public/data/dim/` com deduplicação de requisições em voo.
 * Tipos mínimos para o mapa e o prefetch; a lógica de perfil/CSV fica em `dim.ts`.
 */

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

const cache = new Map<string, Promise<unknown>>();

/** Limpa o cache em voo (só para testes). */
export function resetCacheDadosDimParaTestes(): void {
  cache.clear();
}

function carregar<T>(caminho: string): Promise<T> {
  let p = cache.get(caminho) as Promise<T> | undefined;
  if (!p) {
    p = buscarJson<T>(caminho);
    cache.set(caminho, p);
    p.catch(() => cache.delete(caminho));
  }
  return p;
}

export const carregarMetaDim = () => carregar<MetaDim>("dim/meta.json");
export const carregarNacionalDim = () =>
  carregar<NacionalDim>("dim/nacional.json");
export const carregarUfDim = (uf: string) =>
  carregar<UfDim>(`dim/uf/${uf}.json`);
