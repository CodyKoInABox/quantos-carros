import {
  Map as MapLibreMap,
  setWorkerUrl,
  type GeoJSONSource,
  type IControl,
  type MapLayerMouseEvent,
  type MapLayerTouchEvent,
  type DataDrivenPropertyValueSpecification,
} from "maplibre-gl";

type FillColor = DataDrivenPropertyValueSpecification<string>;
import "maplibre-gl/dist/maplibre-gl.css";
// O worker do MapLibre precisa ser publicado como arquivo próprio quando empacotado pelo Vite.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import type { Feature } from "geojson";

import { EVENTO_TEMA } from "./tema";

import type { MunicipioFeature, TopoMunicipios } from "./dados";
import { divisasEstaduais, municipiosGeoJSON } from "./dados-geo";
import { caixaDasFeatures } from "./foco-mapa";
import { agruparPorQuadro, criarDestaqueDeduplicado } from "./hover-mapa";
import type { Caixa } from "./foco-mapa";
import {
  criarSupressaoMovimento,
  diffFoco,
  diffForaFoco,
  diffValores,
  duracaoEnquadramento,
  idsForaFoco,
} from "./mapa-estado";
import {
  ZOOM_MAX_MAPA,
  ZOOM_MIN_MAPA,
  duracaoZoomPasso,
  estadoBotoesZoom,
  montarControlesZoomMapa,
  type AcaoZoomControle,
  type ControleZoomMapaUi,
} from "./mapa-zoom-controles";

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
const ESTADO_FOCO = "foco";
const ESTADO_FORA_FOCO = "foraFoco";
const CAMADA_FOCO = "municipios-foco";
const CAMADA_FOCO_HALO = "municipios-foco-halo";
const CAMADA_FORA_FOCO = "municipios-fora-foco";

/** Opacidade da camada de esmaecimento fora do recorte (igual ao paint antigo). */
const OPACIDADE_FORA_FOCO = 0.55;

export interface MapaOpcoes {
  container: HTMLElement;
  /** Topologia dos municípios; convertida para GeoJSON só ao criar o mapa. */
  topo: TopoMunicipios;
  cor: FillColor;
  aoApontar: (codigo: string | null, x: number, y: number) => void;
  aoTocar: (codigo: string | null) => void;
  /**
   * Resetar visão (Brasil) via botão/tecla 0: limpa o foco geográfico e
   * reenquadra (ex.: `definirFoco(null, true)`). Se omitido, só faz fitBounds.
   */
  aoResetarBrasil?: () => void;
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

/**
 * Controle MapLibre: + / − / Brasil com aria-label, disabled em min/max,
 * atalhos de teclado e anúncio aria-live (sem custo em mousemove).
 */
function criarControleZoomMapa(
  caixaBrasil: Caixa,
  reduzirMovimento: () => boolean,
  aoResetarBrasil?: () => void,
): IControl {
  let container: HTMLDivElement | null = null;
  let ui: ControleZoomMapaUi | null = null;
  let mapRef: MapLibreMap | null = null;

  const sincronizar = () => {
    if (!ui || !mapRef) return;
    ui.sincronizar(mapRef.getZoom(), mapRef.getMinZoom(), mapRef.getMaxZoom());
  };

  const executar = (acao: AcaoZoomControle) => {
    if (!mapRef || !ui) return;
    const zoom = mapRef.getZoom();
    const min = mapRef.getMinZoom();
    const max = mapRef.getMaxZoom();
    const estado = estadoBotoesZoom(zoom, min, max);
    const passo = duracaoZoomPasso(reduzirMovimento());

    if (acao === "aproximar") {
      if (estado.aproximarDisabled) return;
      mapRef.zoomIn({ duration: passo });
      ui.anunciar("aproximar");
      return;
    }
    if (acao === "afastar") {
      if (estado.afastarDisabled) return;
      mapRef.zoomOut({ duration: passo });
      ui.anunciar("afastar");
      return;
    }

    // Resetar Brasil: delega ao app (foco + enquadramento) ou faz fitBounds.
    if (aoResetarBrasil) {
      aoResetarBrasil();
    } else {
      const c = caixaBrasil;
      mapRef.fitBounds(
        [
          [c[0], c[1]],
          [c[2], c[3]],
        ],
        {
          padding: { top: 48, bottom: 24, left: 24, right: 24 },
          duration: duracaoEnquadramento(true, reduzirMovimento()),
        },
      );
    }
    ui.anunciar("resetar");
  };

  return {
    onAdd(map: MapLibreMap) {
      mapRef = map;
      container = document.createElement("div");
      container.className = "maplibregl-ctrl mapa-zoom-ctrl";
      ui = montarControlesZoomMapa(container, executar, {
        mapaAtivo: () => {
          if (!container?.isConnected) return false;
          const area = container.closest("#mapa-area");
          if (area instanceof HTMLElement && area.hidden) return false;
          return true;
        },
      });
      map.on("zoom", sincronizar);
      map.on("zoomend", sincronizar);
      sincronizar();
      return container;
    },
    onRemove(map: MapLibreMap) {
      map.off("zoom", sincronizar);
      map.off("zoomend", sincronizar);
      ui?.destruir();
      ui = null;
      container?.remove();
      container = null;
      mapRef = null;
    },
  };
}

export function criarMapa(opcoes: MapaOpcoes): Promise<MapaControle> {
  const municipios = municipiosGeoJSON(opcoes.topo);
  const divisas = divisasEstaduais(opcoes.topo);
  const bounds = limites(municipios);
  const todosIds = municipios.features.map((f) => String(f.id));
  const reduzirMovimento = () => {
    try {
      return matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  };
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
    minZoom: ZOOM_MIN_MAPA,
    maxZoom: ZOOM_MAX_MAPA,
    attributionControl: false,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
  });
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.addControl(
    criarControleZoomMapa(bounds, reduzirMovimento, opcoes.aoResetarBrasil),
    "top-right",
  );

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
      data: municipios,
    });
    map.addSource("divisas", {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: divisas,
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
    // Municípios fora do estado/região em foco ficam esmaecidos via feature-state
    // (foraFoco), sem setFilter — evita recarregar os 5.570 municípios a cada troca.
    map.addLayer({
      id: CAMADA_FORA_FOCO,
      type: "fill",
      source: FONTE_MUNICIPIOS,
      paint: {
        "fill-color": lerCoresMapa().foraFoco,
        "fill-opacity": [
          "case",
          ["boolean", ["feature-state", ESTADO_FORA_FOCO], false],
          OPACIDADE_FORA_FOCO,
          0,
        ],
        "fill-opacity-transition": { duration: 0, delay: 0 },
      },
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
    // feature-state `foco` controla a opacidade (sem setFilter).
    map.addLayer({
      id: CAMADA_FOCO_HALO,
      type: "line",
      source: FONTE_MUNICIPIOS,
      paint: {
        "line-color": lerCoresMapa().focoHalo,
        "line-width": 5,
        "line-opacity": [
          "case",
          ["boolean", ["feature-state", ESTADO_FOCO], false],
          1,
          0,
        ],
        "line-opacity-transition": { duration: 0, delay: 0 },
      },
    });
    map.addLayer({
      id: CAMADA_FOCO,
      type: "line",
      source: FONTE_MUNICIPIOS,
      paint: {
        "line-color": lerCoresMapa().foco,
        "line-width": 2.5,
        "line-opacity": [
          "case",
          ["boolean", ["feature-state", ESTADO_FOCO], false],
          1,
          0,
        ],
        "line-opacity-transition": { duration: 0, delay: 0 },
      },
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

    // Durante pan/zoom, pausa o hover e esconde a dica para manter 60fps.
    const movimento = criarSupressaoMovimento();
    const pausarHover = () => {
      apontar.cancelar();
      map.getCanvas().style.cursor = "";
      destacar(null);
      opcoes.aoApontar(null, 0, 0);
    };
    const aoIniciarMovimento = () => {
      if (movimento.iniciar()) pausarHover();
    };
    const aoTerminarMovimento = () => {
      movimento.terminar();
    };
    map.on("movestart", aoIniciarMovimento);
    map.on("zoomstart", aoIniciarMovimento);
    map.on("moveend", aoTerminarMovimento);
    map.on("zoomend", aoTerminarMovimento);

    map.on("mousemove", CAMADA_PREENCHIMENTO, (e) => {
      if (movimento.ativo()) return;
      const codigo = codigoDoEvento(e);
      apontar(codigo, e.point.x, e.point.y);
    });
    map.on("mouseleave", CAMADA_PREENCHIMENTO, () => {
      if (movimento.ativo()) return;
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

  let focoAtual: string | null = null;
  let foraFocoAtual = new Set<string>();

  const destacarFoco = (
    foco: { municipio: string } | { codigos: string[] } | null,
  ) => {
    if (!map.getLayer(CAMADA_FOCO)) return;
    const mun = foco && "municipio" in foco ? foco.municipio : null;
    const { limpar, setar } = diffFoco(focoAtual, mun);
    if (limpar !== null)
      map.removeFeatureState(
        { source: FONTE_MUNICIPIOS, id: limpar },
        ESTADO_FOCO,
      );
    if (setar !== null)
      map.setFeatureState(
        { source: FONTE_MUNICIPIOS, id: setar },
        { [ESTADO_FOCO]: true },
      );
    focoAtual = mun;

    const dentro = foco && "codigos" in foco ? new Set(foco.codigos) : null;
    const novoFora = idsForaFoco(todosIds, dentro);
    const { adicionar, remover } = diffForaFoco(foraFocoAtual, novoFora);
    for (const id of remover)
      map.removeFeatureState(
        { source: FONTE_MUNICIPIOS, id },
        ESTADO_FORA_FOCO,
      );
    for (const id of adicionar)
      map.setFeatureState(
        { source: FONTE_MUNICIPIOS, id },
        { [ESTADO_FORA_FOCO]: true },
      );
    foraFocoAtual = novoFora;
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
        duration: duracaoEnquadramento(animar, reduzirMovimento()),
      },
    );
  };

  let valoresAtuais = new Map<string, number>();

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
          // Mesma referência (ex.: hit do cache de indicadores): nada a fazer.
          if (valores === valoresAtuais) return;
          const source = map.getSource(FONTE_MUNICIPIOS) as
            GeoJSONSource | undefined;
          if (!source) return;
          const { setar, limpar } = diffValores(valoresAtuais, valores);
          for (const codigo of limpar)
            map.removeFeatureState(
              { source: FONTE_MUNICIPIOS, id: codigo },
              "valor",
            );
          for (const [codigo, valor] of setar)
            map.setFeatureState(
              { source: FONTE_MUNICIPIOS, id: codigo },
              { valor },
            );
          // Mantém a referência (sem clonar 5.570 entradas) — o cache de
          // indicadores e o diff cuidam da imutabilidade lógica.
          valoresAtuais = valores;
        },
      });
    });
  });
}
