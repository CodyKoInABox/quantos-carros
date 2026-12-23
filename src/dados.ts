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

const emVoo = new Map<string, Promise<unknown>>();

/** Limpa o cache de fetches em voo (só para testes). */
export function resetBuscarJsonParaTestes(): void {
  emVoo.clear();
  dadosPromise = null;
}

/**
 * Busca um JSON em `data/`, deduplicando só requisições em voo pelo caminho.
 * Após resolver ou rejeitar, sai do mapa — o cache permanente/LRU fica a cargo
 * dos loaders (`CacheLruAssincrono` em mm/dim, `carregarDados`, etc.).
 */
export function buscarJson<T>(caminho: string): Promise<T> {
  let p = emVoo.get(caminho) as Promise<T> | undefined;
  if (!p) {
    p = (async () => {
      const url = `${import.meta.env.BASE_URL}data/${caminho}`;
      const resp = await fetch(url);
      if (!resp.ok)
        throw new Error(`Falha ao carregar ${url}: HTTP ${resp.status}`);
      return (await resp.json()) as T;
    })();
    emVoo.set(caminho, p);
    // then(ok, err) observa ambos os lados sem criar Promise órfã rejeitada
    // (diferente de void p.finally(...), que rejeita de novo).
    void p.then(
      () => {
        if (emVoo.get(caminho) === p) emVoo.delete(caminho);
      },
      () => {
        if (emVoo.get(caminho) === p) emVoo.delete(caminho);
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
