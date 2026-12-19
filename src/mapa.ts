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

import { EVENTO_TEMA } from "./tema";

import type { MunicipioFeature } from "./dados";
import { caixaDasFeatures } from "./foco-mapa";
import { agruparPorQuadro, criarDestaqueDeduplicado } from "./hover-mapa";
import type { Caixa } from "./foco-mapa";

setWorkerUrl(workerUrl);

/** Cores das camadas do mapa, lidas das variáveis CSS do tema atual. */
export interface CoresMapa {
  fundo: string;
  bordaMunicipio: string;
  divisa: string;
  foraFoco: string;
  destaque: string;
  focoHalo: string;
  foco: string;
}

const VARIAVEIS_MAPA: Record<keyof CoresMapa, [string, string]> = {
  fundo: ["--mapa-fundo", "#f4f6f8"],
  bordaMunicipio: ["--mapa-borda-municipio", "#ffffff"],
  divisa: ["--mapa-divisa", "#4a4a4a"],
  foraFoco: ["--mapa-fora-foco", "#f4f6f8"],
  destaque: ["--mapa-destaque", "#d9480f"],
  focoHalo: ["--mapa-foco-halo", "#ffffff"],
  foco: ["--mapa-foco", "#1f2328"],
};

export function lerCoresMapa(
  estilo: { getPropertyValue(nome: string): string } = getComputedStyle(
    document.documentElement,
  ),
): CoresMapa {
  const cores = {} as CoresMapa;
  for (const chave of Object.keys(VARIAVEIS_MAPA) as (keyof CoresMapa)[]) {
    const [nome, padrao] = VARIAVEIS_MAPA[chave];
    cores[chave] = estilo.getPropertyValue(nome).trim() || padrao;
  }
  return cores;
}

export const FONTE_MUNICIPIOS = "municipios";
const CAMADA_PREENCHIMENTO = "municipios-fill";
const CAMADA_DESTAQUE = "municipios-destaque";
const ESTADO_HOVER = "hover";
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
  /**
   * Cópia do canvas WebGL do mapa, feita logo depois de um novo quadro (antes de o navegador
   * limpar o buffer, já que preserveDrawingBuffer fica desligado).
   */
  capturarImagem: () => Promise<HTMLCanvasElement>;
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
          paint: { "background-color": lerCoresMapa().fundo },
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

  // Destaque do município apontado via feature-state (propriedade "hover") em vez de setFilter:
  // no MapLibre, cada setFilter marca a fonte GeoJSON inteira para recarga, e os 5.570
  // municípios eram reprocessados nos workers a cada troca de município sob o mouse.
  // feature-state só atualiza os atributos de pintura, sem recarregar os tiles.
  const destacar = criarDestaqueDeduplicado((codigo, anterior) => {
    if (!map.getLayer(CAMADA_DESTAQUE)) return;
    if (anterior !== null)
      map.removeFeatureState(
        { source: FONTE_MUNICIPIOS, id: anterior },
        ESTADO_HOVER,
      );
    if (codigo !== null)
      map.setFeatureState(
        { source: FONTE_MUNICIPIOS, id: codigo },
        { [ESTADO_HOVER]: true },
      );
  });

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
        "line-color": lerCoresMapa().bordaMunicipio,
        "line-width": 0.3,
        "line-opacity": 0.6,
      },
    });
    map.addLayer({
      id: "divisas-estaduais",
      type: "line",
      source: "divisas",
      paint: { "line-color": lerCoresMapa().divisa, "line-width": 0.9 },
    });
    // Municípios fora do estado/região em foco ficam esmaecidos.
    map.addLayer({
      id: CAMADA_FORA_FOCO,
      type: "fill",
      source: FONTE_MUNICIPIOS,
      filter: ["==", ["to-string", ["id"]], ""],
      paint: { "fill-color": lerCoresMapa().foraFoco, "fill-opacity": 0.55 },
    });
    map.addLayer({
      id: CAMADA_DESTAQUE,
      type: "line",
      source: FONTE_MUNICIPIOS,
      paint: {
        "line-color": lerCoresMapa().destaque,
        "line-width": 2,
        // Só o município com feature-state hover aparece; os demais ficam transparentes.
        "line-opacity": [
          "case",
          ["boolean", ["feature-state", ESTADO_HOVER], false],
          1,
          0,
        ],
        // Sem transição: o contorno troca de município na hora, como com o filtro antigo.
        "line-opacity-transition": { duration: 0, delay: 0 },
      },
    });

    // Contorno do município em foco: halo branco por baixo e traço escuro por cima.
    map.addLayer({
      id: CAMADA_FOCO_HALO,
      type: "line",
      source: FONTE_MUNICIPIOS,
      filter: ["==", ["to-string", ["id"]], ""],
      paint: { "line-color": lerCoresMapa().focoHalo, "line-width": 5 },
    });
    map.addLayer({
      id: CAMADA_FOCO,
      type: "line",
      source: FONTE_MUNICIPIOS,
      filter: ["==", ["to-string", ["id"]], ""],
      paint: { "line-color": lerCoresMapa().foco, "line-width": 2.5 },
    });

    // Troca de tema com o mapa montado: atualiza as cores sem recriar o mapa.
    const aplicarCoresTema = () => {
      const c = lerCoresMapa();
      map.setPaintProperty("fundo", "background-color", c.fundo);
      map.setPaintProperty("municipios-bordas", "line-color", c.bordaMunicipio);
      map.setPaintProperty("divisas-estaduais", "line-color", c.divisa);
      map.setPaintProperty(CAMADA_FORA_FOCO, "fill-color", c.foraFoco);
      map.setPaintProperty(CAMADA_DESTAQUE, "line-color", c.destaque);
      map.setPaintProperty(CAMADA_FOCO_HALO, "line-color", c.focoHalo);
      map.setPaintProperty(CAMADA_FOCO, "line-color", c.foco);
    };
    aplicarCoresTema();
    document.addEventListener(EVENTO_TEMA, aplicarCoresTema);

    // Vários mousemove podem chegar entre dois quadros; processa só o último de cada quadro.
    const apontar = agruparPorQuadro(
      (codigo: string | null, x: number, y: number) => {
        map.getCanvas().style.cursor = codigo ? "pointer" : "";
        destacar(codigo);
        opcoes.aoApontar(codigo, x, y);
      },
    );
    map.on("mousemove", CAMADA_PREENCHIMENTO, (e) => {
      const codigo = codigoDoEvento(e);
      apontar(codigo, e.point.x, e.point.y);
    });
    map.on("mouseleave", CAMADA_PREENCHIMENTO, () => {
      apontar.cancelar();
      map.getCanvas().style.cursor = "";
      destacar(null);
      opcoes.aoApontar(null, 0, 0);
    });
    map.on("click", (e) => {
      apontar.cancelar();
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

  const capturarImagem = () =>
    new Promise<HTMLCanvasElement>((resolve, reject) => {
      let feito = false;
      const copiar = () => {
        if (feito) return;
        feito = true;
        try {
          const origem = map.getCanvas();
          const copia = document.createElement("canvas");
          copia.width = origem.width;
          copia.height = origem.height;
          const ctx = copia.getContext("2d");
          if (!ctx) throw new Error("Canvas 2D indisponível");
          ctx.drawImage(origem, 0, 0);
          resolve(copia);
        } catch (e) {
          reject(e instanceof Error ? e : new Error(String(e)));
        }
      };
      map.once("render", copiar);
      map.triggerRepaint();
      // Se o quadro não vier (contexto perdido, por exemplo), tenta copiar mesmo assim.
      setTimeout(copiar, 2000);
    });

  return new Promise((resolve) => {
    map.on("load", () => {
      resolve({
        redimensionar: () => map.resize(),
        capturarImagem,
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
