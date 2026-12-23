/**
 * Conversão TopoJSON → GeoJSON das malhas municipais.
 * Fica fora do chunk inicial: só o mapa (`mapa.ts`) importa este módulo,
 * junto com `topojson-client`.
 */

import { feature, mesh } from "topojson-client";
import type { MultiLineString } from "geojson";
import type { MunicipioFeature, TopoMunicipios } from "./dados";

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
