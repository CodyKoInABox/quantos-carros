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
import { caixaDasFeatures } from "./foco-mapa";
import type { Caixa } from "./foco-mapa";

setWorkerUrl(workerUrl);

export const FONTE_MUNICIPIOS = "municipios";
const CAMADA_PREENCHIMENTO = "municipios-fill";
const CAMADA_DESTAQUE = "municipios-destaque";
const CAMADA_FOCO = "municipios-foco";
const CAMADA_FOCO_HALO = "municipios-foco-halo";
const CAMADA_FORA_FOCO = "municipios-fora-foco";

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
  /** Enquadra a caixa (null = Brasil todo), sem animação. */
  enquadrar: (caixa: Caixa | null, maxZoom: number, animar: boolean) => void;
  /**
   * Contorno do foco: município em destaque (contorno forte) ou estado/região (municípios de fora
   * esmaecidos). null limpa.
   */
  destacarFoco: (
    foco: { municipio: string } | { codigos: string[] } | null,
  ) => void;
}

function limites(fc: MunicipioFeature): Caixa {
  return caixaDasFeatures(fc, () => true) ?? [-74, -34, -34, 6];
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
    // Municípios fora do estado/região em foco ficam esmaecidos.
    map.addLayer({
      id: CAMADA_FORA_FOCO,
      type: "fill",
      source: FONTE_MUNICIPIOS,
      filter: ["==", ["to-string", ["id"]], ""],
      paint: { "fill-color": "#f4f6f8", "fill-opacity": 0.55 },
    });
    map.addLayer({
      id: CAMADA_DESTAQUE,
      type: "line",
      source: FONTE_MUNICIPIOS,
      filter: ["==", ["to-string", ["id"]], ""],
      paint: { "line-color": "#d9480f", "line-width": 2 },
    });

    // Contorno do município em foco: halo branco por baixo e traço escuro por cima.
    map.addLayer({
      id: CAMADA_FOCO_HALO,
      type: "line",
      source: FONTE_MUNICIPIOS,
      filter: ["==", ["to-string", ["id"]], ""],
      paint: { "line-color": "#ffffff", "line-width": 5 },
    });
    map.addLayer({
      id: CAMADA_FOCO,
      type: "line",
      source: FONTE_MUNICIPIOS,
      filter: ["==", ["to-string", ["id"]], ""],
      paint: { "line-color": "#1f2328", "line-width": 2.5 },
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

  const porId = (codigo: string) =>
    ["==", ["to-string", ["id"]], codigo] as unknown as [
      "==",
      ["to-string", ["id"]],
      string,
    ];

  const destacarFoco = (
    foco: { municipio: string } | { codigos: string[] } | null,
  ) => {
    if (!map.getLayer(CAMADA_FOCO)) return;
    const mun = foco && "municipio" in foco ? foco.municipio : "";
    map.setFilter(CAMADA_FOCO, porId(mun));
    map.setFilter(CAMADA_FOCO_HALO, porId(mun));
    const dentro = foco && "codigos" in foco ? foco.codigos : null;
    map.setFilter(
      CAMADA_FORA_FOCO,
      dentro
        ? ["!", ["in", ["to-string", ["id"]], ["literal", dentro]]]
        : porId(""),
    );
  };

  const caixaBrasil = bounds;
  const enquadrar = (caixa: Caixa | null, maxZoom: number, animar: boolean) => {
    const c = caixa ?? caixaBrasil;
    map.fitBounds(
      [
        [c[0], c[1]],
        [c[2], c[3]],
      ],
      {
        padding: { top: 48, bottom: 24, left: 24, right: 24 },
        maxZoom,
        duration: animar ? 600 : 0,
      },
    );
  };

  let comValor = new Set<string>();

  return new Promise((resolve) => {
    map.on("load", () => {
      resolve({
        redimensionar: () => map.resize(),
        destacar,
        destacarFoco,
        enquadrar,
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
