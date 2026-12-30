/** Tipos e carregamento dos arquivos em `public/data/`. */

import type { Topology, GeometryCollection } from "topojson-specification";
import type { FeatureCollection, Polygon, MultiPolygon } from "geojson";

export interface Municipio {
  nome: string;
  uf: string;
  populacao: number;
}

export type Municipios = Record<string, Municipio>;

export interface Frota {
  mes: string;
  colunas: string[];
  municipios: Record<string, number[]>;
}

export interface Meta {
  mes_referencia: string;
  senatran: {
    fonte: string;
    pagina: string;
    arquivo: string;
    url: string;
    modificado_em: string | null;
    total_nacional: number | null;
    municipio_nao_informado: { por_uf: Record<string, number>; total: number };
  };
  malha: { fonte: string; url: string };
  populacao: { fonte: string; url: string; ano: number };
  nomes: { fonte: string; url: string };
  tipos: { coluna: string; rotulo: string }[];
  ufs: Record<string, string>;
}

export type TopoMunicipios = Topology<{ municipios: GeometryCollection }>;

export type MunicipioFeature = FeatureCollection<
  Polygon | MultiPolygon,
  { id?: string }
>;

/** Opções de {@link buscarJson}. */
export interface OpcoesBuscarJson {
  /**
   * Se `true` (padrão), guarda a Promise resolvida em memória para reuso
   * (ex.: retry de `carregarDados` não refetcha `meta.json` já ok).
   * Se `false`, só deduplica em voo — use nos loaders LRU (mm/dim) para a
   * expulsão do LRU poder liberar a entrada.
   */
  cacheResolvido?: boolean;
}

const emVoo = new Map<string, Promise<unknown>>();
const resolvidos = new Map<string, Promise<unknown>>();

/** Limpa caches de JSON em voo/resolvidos e `carregarDados` (só para testes). */
export function resetBuscarJsonParaTestes(): void {
  emVoo.clear();
  resolvidos.clear();
  dadosPromise = null;
}

/** Quantidade de JSONs resolvidos em memória (só para testes). */
export function tamanhoCacheJsonResolvidoParaTestes(): number {
  return resolvidos.size;
}

function criarFetchJson<T>(caminho: string): Promise<T> {
  return (async () => {
    const url = `${import.meta.env.BASE_URL}data/${caminho}`;
    const resp = await fetch(url);
    if (!resp.ok)
      throw new Error(`Falha ao carregar ${url}: HTTP ${resp.status}`);
    return (await resp.json()) as T;
  })();
}

/**
 * Busca um JSON em `data/`, compartilhando a Promise em voo pelo caminho.
 * Sucesso pode ficar em cache em memória (`cacheResolvido`, padrão `true`).
 * Falha (fetch rejeitado ou HTTP não-OK) nunca fica presa: a entrada em voo
 * some na hora para o botão "Tentar novamente" refetchar de verdade.
 */
export function buscarJson<T>(
  caminho: string,
  opcoes?: OpcoesBuscarJson,
): Promise<T> {
  const cacheResolvido = opcoes?.cacheResolvido !== false;

  const hit = resolvidos.get(caminho) as Promise<T> | undefined;
  if (hit) return hit;

  let p = emVoo.get(caminho) as Promise<T> | undefined;
  if (!p) {
    p = criarFetchJson<T>(caminho);
    emVoo.set(caminho, p);
    // then(ok, err) observa ambos os lados sem criar Promise órfã rejeitada
    // (diferente de void p.finally(...), que rejeita de novo).
    void p.then(
      () => {
        if (emVoo.get(caminho) === p) emVoo.delete(caminho);
        // Não grava resultado antigo se outra geração já está em voo.
        const vooAtual = emVoo.get(caminho);
        if (vooAtual !== undefined && vooAtual !== p) return;
        if (cacheResolvido) resolvidos.set(caminho, p!);
      },
      () => {
        // Rede/HTTP: evict imediato — nunca retém rejeição.
        if (emVoo.get(caminho) === p) emVoo.delete(caminho);
        if (resolvidos.get(caminho) === p) resolvidos.delete(caminho);
      },
    );
  }
  return p;
}

export interface Dados {
  meta: Meta;
  municipios: Municipios;
  frota: Frota;
  topo: TopoMunicipios;
}

let dadosPromise: Promise<Dados> | null = null;

/** Carrega meta + municípios + frota + topo uma única vez (dedupe em voo). */
export function carregarDados(): Promise<Dados> {
  if (!dadosPromise) {
    dadosPromise = (async () => {
      const meta = await buscarJson<Meta>("meta.json");
      const [municipios, frota, topo] = await Promise.all([
        buscarJson<Municipios>("municipios.json"),
        buscarJson<Frota>(`frota/${meta.mes_referencia}.json`),
        buscarJson<TopoMunicipios>("municipios.topo.json"),
      ]);
      return { meta, municipios, frota, topo };
    })();
    dadosPromise.catch(() => {
      dadosPromise = null;
    });
  }
  return dadosPromise;
}

/** Valor de uma coluna da frota por código. */
export function valoresPorCodigo(
  frota: Frota,
  coluna: string,
): Map<string, number> {
  const idx = frota.colunas.indexOf(coluna);
  if (idx < 0) throw new Error(`Coluna inexistente na frota: ${coluna}`);
  const mapa = new Map<string, number>();
  for (const [codigo, linha] of Object.entries(frota.municipios)) {
    const v = linha[idx];
    if (typeof v === "number") mapa.set(codigo, v);
  }
  return mapa;
}
