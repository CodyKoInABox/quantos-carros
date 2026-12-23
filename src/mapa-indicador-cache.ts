/**
 * Cache leve em memória para pintura do mapa (valores por IBGE + escala/paleta).
 * Voltar a um indicador já visto reutiliza Maps e limites sem recalcular.
 */

import {
  CORES_7,
  coresParaClasses,
  expressaoCor,
  limitesParaValores,
} from "./escala";
import type { Municipios } from "./dados";
import type { Metrica } from "./selecao";
import { valoresDaSelecao } from "./selecao";

export interface PinturaIndicador {
  valores: Map<string, number>;
  limites: number[];
  cores: string[];
  /** Expressão MapLibre reutilizada (não recalcula step/case). */
  cor: ReturnType<typeof expressaoCor>;
}

export interface ChavePinturaIndicador {
  /** Identidade da camada base (tipo, dim/valor, marca/modelo, período…). */
  base: string;
  metrica: Metrica;
  classes?: number;
}

/** Monta a chave estável usada no Map (ordem e separadores fixos). */
export function chavePinturaIndicador(c: ChavePinturaIndicador): string {
  const classes = c.classes ?? 7;
  return `${c.base}|m:${c.metrica}|c:${classes}`;
}

/**
 * Cache LRU simples: ao atingir `limite`, remove a entrada menos recentemente usada.
 */
export function criarCacheLru<T>(limite = 24): {
  get: (chave: string) => T | undefined;
  set: (chave: string, valor: T) => void;
  has: (chave: string) => boolean;
  clear: () => void;
  size: () => number;
  chaves: () => string[];
} {
  const max = Math.max(1, limite);
  const mapa = new Map<string, T>();

  return {
    get(chave) {
      const v = mapa.get(chave);
      if (v === undefined) return undefined;
      // Reinserir = marcar como mais recente.
      mapa.delete(chave);
      mapa.set(chave, v);
      return v;
    },
    set(chave, valor) {
      if (mapa.has(chave)) mapa.delete(chave);
      mapa.set(chave, valor);
      while (mapa.size > max) {
        const antiga = mapa.keys().next().value;
        if (antiga === undefined) break;
        mapa.delete(antiga);
      }
    },
    has(chave) {
      return mapa.has(chave);
    },
    clear() {
      mapa.clear();
    },
    size() {
      return mapa.size;
    },
    chaves() {
      return [...mapa.keys()];
    },
  };
}

const cacheGlobal = criarCacheLru<PinturaIndicador>(24);

/** Limpa o cache global (só para testes). */
export function resetCacheIndicadorParaTestes(): void {
  cacheGlobal.clear();
}

/** Tamanho atual do cache global (só para testes). */
export function tamanhoCacheIndicadorParaTestes(): number {
  return cacheGlobal.size();
}

/**
 * Obtém (ou calcula e guarda) a pintura: valores da métrica + quantis + expressão.
 * `base` é o Map bruto da camada (total / tipo / dimensão / MM).
 */
export function obterPinturaIndicador(
  chave: ChavePinturaIndicador,
  base: Map<string, number>,
  municipios: Municipios,
  frotaTotal: Map<string, number>,
  cache: ReturnType<typeof criarCacheLru<PinturaIndicador>> = cacheGlobal,
): PinturaIndicador {
  const k = chavePinturaIndicador(chave);
  const hit = cache.get(k);
  if (hit) return hit;

  const classes = chave.classes ?? 7;
  const valores = valoresDaSelecao(base, municipios, chave.metrica, frotaTotal);
  const lista = [...valores.values()];
  const limites = limitesParaValores(lista, classes);
  const cores = coresParaClasses(limites.length + 1, CORES_7);
  const cor = expressaoCor("valor", limites, cores);
  const entrada: PinturaIndicador = { valores, limites, cores, cor };
  cache.set(k, entrada);
  return entrada;
}

/**
 * Chave de camada a partir da seleção atual do mapa (sem métrica).
 * Período histórico/crescimento fica de fora do cache rápido (caminho separado).
 */
export function chaveBaseCamada(opcoes: {
  tipo: string;
  dimensao?: { dim: string; valor: string } | null;
  veiculo?: { marca: string; modelo: string | null } | null;
  periodo?: string;
}): string {
  if (opcoes.veiculo) {
    const modelo = opcoes.veiculo.modelo ?? "";
    return `mm:${opcoes.veiculo.marca}/${modelo}|p:${opcoes.periodo ?? "atual"}`;
  }
  if (opcoes.dimensao) {
    return `dim:${opcoes.dimensao.dim}/${opcoes.dimensao.valor}|p:${opcoes.periodo ?? "atual"}`;
  }
  return `tipo:${opcoes.tipo}|p:${opcoes.periodo ?? "atual"}`;
}
