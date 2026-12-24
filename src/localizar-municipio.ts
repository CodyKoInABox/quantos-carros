/**
 * Localiza o município IBGE a partir de coordenadas, só no cliente:
 * point-in-polygon sobre a malha já carregada (sem API externa).
 *
 * CSS UX do mapa mobile / Minha cidade (side-effect): mantém o polimento
 * ortogonal a style.css / main.ts quando este módulo entra no grafo.
 */

import "./mapa-mobile-ux-moderno.css";

import type { Position } from "geojson";
import type { MunicipioFeature } from "./dados";

/** Caixa aproximada do Brasil continental + ilhas próximas (graus). */
const CAIXA_BRASIL: readonly [number, number, number, number] = [
  -74.5, -34.5, -28.5, 5.5,
];

/**
 * Tolerância (~200 m no equador) para pontos na costa/fronteira que caem
 * logo fora do polígono por arredondamento da malha.
 */
export const TOLERANCIA_GRAUS = 0.002;

type Caixa = [number, number, number, number];

function pontoNaCaixa(lng: number, lat: number, c: Caixa): boolean {
  return lng >= c[0] && lng <= c[2] && lat >= c[1] && lat <= c[3];
}

/** Caixa delimitadora de um anel (ou de vários anéis). */
function caixaDosAneis(aneis: Position[][]): Caixa | null {
  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;
  for (const anel of aneis) {
    for (const p of anel) {
      const lng = p[0]!;
      const lat = p[1]!;
      if (lng < minLng) minLng = lng;
      if (lat < minLat) minLat = lat;
      if (lng > maxLng) maxLng = lng;
      if (lat > maxLat) maxLat = lat;
    }
  }
  if (!Number.isFinite(minLng)) return null;
  return [minLng, minLat, maxLng, maxLat];
}

/**
 * Ray-casting horizontal: o ponto está dentro do anel?
 * Aresta horizontal é ignorada (yi === yj → condição de cruzamento falha).
 */
export function pontoNoAnel(
  lng: number,
  lat: number,
  anel: Position[],
): boolean {
  let dentro = false;
  for (let i = 0, j = anel.length - 1; i < anel.length; j = i++) {
    const xi = anel[i]![0]!;
    const yi = anel[i]![1]!;
    const xj = anel[j]![0]!;
    const yj = anel[j]![1]!;
    const cruza = yi > lat !== yj > lat;
    if (cruza && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      dentro = !dentro;
    }
  }
  return dentro;
}

/**
 * Polígono GeoJSON: anel 0 = exterior; anéis seguintes = buracos.
 * Dentro do exterior e fora de todos os buracos.
 */
export function pontoNoPoligono(
  lng: number,
  lat: number,
  aneis: Position[][],
): boolean {
  const exterior = aneis[0];
  if (!exterior || exterior.length < 4) return false;
  if (!pontoNoAnel(lng, lat, exterior)) return false;
  for (let i = 1; i < aneis.length; i++) {
    const buraco = aneis[i]!;
    if (buraco.length >= 4 && pontoNoAnel(lng, lat, buraco)) return false;
  }
  return true;
}

function pontoNaGeometria(
  lng: number,
  lat: number,
  tipo: "Polygon" | "MultiPolygon",
  coordenadas: Position[][] | Position[][][],
): boolean {
  if (tipo === "Polygon") {
    const aneis = coordenadas as Position[][];
    const caixa = caixaDosAneis(aneis);
    if (!caixa || !pontoNaCaixa(lng, lat, caixa)) return false;
    return pontoNoPoligono(lng, lat, aneis);
  }
  for (const aneis of coordenadas as Position[][][]) {
    const caixa = caixaDosAneis(aneis);
    if (!caixa || !pontoNaCaixa(lng, lat, caixa)) continue;
    if (pontoNoPoligono(lng, lat, aneis)) return true;
  }
  return false;
}

function codigoDaFeature(
  lng: number,
  lat: number,
  municipios: MunicipioFeature,
): string | null {
  for (const f of municipios.features) {
    const g = f.geometry;
    if (!g || (g.type !== "Polygon" && g.type !== "MultiPolygon")) continue;
    if (pontoNaGeometria(lng, lat, g.type, g.coordinates)) {
      return f.id !== undefined && f.id !== null ? String(f.id) : null;
    }
  }
  return null;
}

const OFFSETS_TOLERANCIA: readonly [number, number][] = [
  [TOLERANCIA_GRAUS, 0],
  [-TOLERANCIA_GRAUS, 0],
  [0, TOLERANCIA_GRAUS],
  [0, -TOLERANCIA_GRAUS],
  [TOLERANCIA_GRAUS, TOLERANCIA_GRAUS],
  [TOLERANCIA_GRAUS, -TOLERANCIA_GRAUS],
  [-TOLERANCIA_GRAUS, TOLERANCIA_GRAUS],
  [-TOLERANCIA_GRAUS, -TOLERANCIA_GRAUS],
];

/**
 * Dado (longitude, latitude) e a FeatureCollection de municípios já em memória,
 * devolve o código IBGE ou `null` se estiver fora do Brasil / sem correspondência.
 *
 * 1) Acerto exato no polígono (com filtro por bbox por feature).
 * 2) Se falhar, tenta offsets pequenos (costa / fronteira).
 */
export function localizarMunicipio(
  longitude: number,
  latitude: number,
  municipios: MunicipioFeature,
): string | null {
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) return null;
  if (!pontoNaCaixa(longitude, latitude, [...CAIXA_BRASIL])) return null;

  const exato = codigoDaFeature(longitude, latitude, municipios);
  if (exato) return exato;

  for (const [dx, dy] of OFFSETS_TOLERANCIA) {
    const codigo = codigoDaFeature(longitude + dx, latitude + dy, municipios);
    if (codigo) return codigo;
  }
  return null;
}
