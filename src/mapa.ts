import {
  Map as MapLibreMap,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
  type MapLayerMouseEvent,
  type MapLayerTouchEvent,
  type DataDrivenPropertyValueSpecification,
} from "maplibre-gl";

type FillColor = DataDrivenPropertyValueSpecification<string>;
import "maplibre-gl/dist/maplibre-gl.css";
// O worker do MapLibre precisa ser publicado como arquivo próprio quando empacotado pelo Vite.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import type { Feature, MultiLineString } from "geojson";

import type { MunicipioFeature } from "./dados";

setWorkerUrl(workerUrl);

export const FONTE_MUNICIPIOS = "municipios";
const CAMADA_PREENCHIMENTO = "municipios-fill";
const CAMADA_DESTAQUE = "municipios-destaque";

export interface MapaOpcoes {
  container: HTMLElement;
  municipios: MunicipioFeature;
  divisas: MultiLineString;
  cor: FillColor;
  aoApontar: (codigo: string | null, x: number, y: number) => void;
  aoTocar: (codigo: string | null) => void;
}

export interface MapaControle {
  redimensionar: () => void;
  definirValores: (valores: Map<string, number>) => void;
  /** Troca a escala de cores (expressão de fill-color). */
  definirCor: (cor: FillColor) => void;
  destacar: (codigo: string | null) => void;
}

function limites(fc: MunicipioFeature): [number, number, number, number] {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const visitar = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number") {
      const [x, y] = c as [number, number];
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    } else if (Array.isArray(c)) {
      for (const item of c) visitar(item);
    }
  };
  for (const f of fc.features) visitar(f.geometry.coordinates);
  return [minX, minY, maxX, maxY];
}

export function criarMapa(opcoes: MapaOpcoes): Promise<MapaControle> {
  const bounds = limites(opcoes.municipios);
  const map = new MapLibreMap({
    container: opcoes.container,
    style: {
      version: 8,
      sources: {},
      layers: [
        {
          id: "fundo",
          type: "background",
          paint: { "background-color": "#f4f6f8" },
        },
      ],
    },
    bounds: [
      [bounds[0], bounds[1]],
      [bounds[2], bounds[3]],
    ],
    fitBoundsOptions: { padding: 16 },
    minZoom: 2,
    maxZoom: 10,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(new NavigationControl({ showCompass: false }), "top-right");

  const destacar = (codigo: string | null) => {
    // Filtro pelo id da feature: mais simples que feature-state para um único destaque.
    if (map.getLayer(CAMADA_DESTAQUE)) {
      // O GeoJSON converte ids numéricos em texto para número; compara como texto.
      map.setFilter(CAMADA_DESTAQUE, [
        "==",
        ["to-string", ["id"]],
        codigo ?? "",
      ]);
    }
  };

  const codigoDoEvento = (
    e: MapLayerMouseEvent | MapLayerTouchEvent,
  ): string | null => {
    const f = e.features?.[0];
    return f?.id !== undefined ? String(f.id) : null;
  };

  map.on("load", () => {
    map.addSource(FONTE_MUNICIPIOS, {
      type: "geojson",
      data: opcoes.municipios,
    });
    map.addSource("divisas", {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: opcoes.divisas,
      } as Feature,
    });
    map.addLayer({
      id: CAMADA_PREENCHIMENTO,
      type: "fill",
      source: FONTE_MUNICIPIOS,
      paint: {
        "fill-color": opcoes.cor as FillColor,
      },
    });
    map.addLayer({
      id: "municipios-bordas",
      type: "line",
      source: FONTE_MUNICIPIOS,
      paint: {
        "line-color": "#ffffff",
        "line-width": 0.3,
        "line-opacity": 0.6,
      },
    });
    map.addLayer({
      id: "divisas-estaduais",
      type: "line",
      source: "divisas",
      paint: { "line-color": "#4a4a4a", "line-width": 0.9 },
    });
    map.addLayer({
      id: CAMADA_DESTAQUE,
      type: "line",
      source: FONTE_MUNICIPIOS,
      filter: ["==", ["to-string", ["id"]], ""],
      paint: { "line-color": "#d9480f", "line-width": 2 },
    });

    map.on("mousemove", CAMADA_PREENCHIMENTO, (e) => {
      const codigo = codigoDoEvento(e);
      map.getCanvas().style.cursor = codigo ? "pointer" : "";
      destacar(codigo);
      opcoes.aoApontar(codigo, e.point.x, e.point.y);
    });
    map.on("mouseleave", CAMADA_PREENCHIMENTO, () => {
      map.getCanvas().style.cursor = "";
      destacar(null);
      opcoes.aoApontar(null, 0, 0);
    });
    map.on("click", (e) => {
      const feats = map.queryRenderedFeatures(e.point, {
        layers: [CAMADA_PREENCHIMENTO],
      });
      const id = feats[0]?.id;
      const codigo = id !== undefined ? String(id) : null;
      destacar(codigo);
      opcoes.aoTocar(codigo);
    });
  });

  let comValor = new Set<string>();

  return new Promise((resolve) => {
    map.on("load", () => {
      resolve({
        redimensionar: () => map.resize(),
        destacar,
        definirCor: (cor) => {
          map.setPaintProperty(CAMADA_PREENCHIMENTO, "fill-color", cor);
        },
        definirValores: (valores) => {
          const source = map.getSource(FONTE_MUNICIPIOS) as
            GeoJSONSource | undefined;
          if (!source) return;
          // Municípios que tinham valor e agora não têm (sem dados no período) voltam ao cinza.
          for (const codigo of comValor) {
            if (!valores.has(codigo))
              map.removeFeatureState(
                { source: FONTE_MUNICIPIOS, id: codigo },
                "valor",
              );
          }
          comValor = new Set(valores.keys());
          for (const [codigo, valor] of valores) {
            map.setFeatureState(
              { source: FONTE_MUNICIPIOS, id: codigo },
              { valor },
            );
          }
        },
      });
    });
  });
}
