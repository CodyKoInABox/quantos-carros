/** Tipos e carregamento dos arquivos em `public/data/`. */

import { feature, mesh } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import type {
  FeatureCollection,
  MultiLineString,
  Polygon,
  MultiPolygon,
} from "geojson";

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

export async function buscarJson<T>(caminho: string): Promise<T> {
  const url = `${import.meta.env.BASE_URL}data/${caminho}`;
  const resp = await fetch(url);
  if (!resp.ok)
    throw new Error(`Falha ao carregar ${url}: HTTP ${resp.status}`);
  return (await resp.json()) as T;
}

export interface Dados {
  meta: Meta;
  municipios: Municipios;
  frota: Frota;
  topo: TopoMunicipios;
}

export async function carregarDados(): Promise<Dados> {
  const meta = await buscarJson<Meta>("meta.json");
  const [municipios, frota, topo] = await Promise.all([
    buscarJson<Municipios>("municipios.json"),
    buscarJson<Frota>(`frota/${meta.mes_referencia}.json`),
    buscarJson<TopoMunicipios>("municipios.topo.json"),
  ]);
  return { meta, municipios, frota, topo };
}

export type MunicipioFeature = FeatureCollection<
  Polygon | MultiPolygon,
  { id?: string }
>;

export function municipiosGeoJSON(topo: TopoMunicipios): MunicipioFeature {
  const fc = feature(
    topo,
    topo.objects.municipios,
  ) as unknown as MunicipioFeature;
  for (const f of fc.features) {
    // O id da geometria vira o id da feature, usado pelo feature-state.
    f.id = String(f.id);
  }
  return fc;
}

/** Linhas das divisas estaduais: arcos entre municípios de UFs diferentes (2 primeiros dígitos). */
export function divisasEstaduais(topo: TopoMunicipios): MultiLineString {
  const uf = (g: { id?: string | number }) => String(g.id ?? "").slice(0, 2);
  return mesh(
    topo,
    topo.objects.municipios,
    (a, b) => a !== b && uf(a) !== uf(b),
  );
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
