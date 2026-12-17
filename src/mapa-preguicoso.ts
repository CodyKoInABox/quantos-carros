import type { MapaControle, MapaOpcoes } from "./mapa";

/**
 * Mapa carregado sob demanda: o MapLibre GL JS (JS, CSS e worker) só é baixado quando o mapa
 * aparece. Antes disso, as chamadas ao controle ficam guardadas e são aplicadas, em ordem,
 * assim que o mapa é criado.
 */
export interface MapaPreguicoso {
  /** Controle utilizável antes e depois de o mapa existir. */
  controle: MapaControle;
  /** Carrega o módulo do mapa e cria o mapa (uma única vez). */
  carregar: () => Promise<MapaControle>;
  /** true depois que o mapa foi criado. */
  carregado: () => boolean;
  /** true se o carregamento já começou (mesmo que ainda não tenha terminado). */
  iniciado: () => boolean;
}

type CarregarModulo = () => Promise<{
  criarMapa: (opcoes: MapaOpcoes) => Promise<MapaControle>;
}>;

export function criarMapaPreguicoso(
  opcoes: () => MapaOpcoes,
  importar: CarregarModulo = () => import("./mapa"),
): MapaPreguicoso {
  let real: MapaControle | null = null;
  let promessa: Promise<MapaControle> | null = null;
  const fila: ((m: MapaControle) => void)[] = [];

  const executar = (acao: (m: MapaControle) => void) => {
    if (real) acao(real);
    else fila.push(acao);
  };

  const controle: MapaControle = {
    redimensionar: () => executar((m) => m.redimensionar()),
    definirValores: (valores) => executar((m) => m.definirValores(valores)),
    definirCor: (cor) => executar((m) => m.definirCor(cor)),
    destacar: (codigo) => executar((m) => m.destacar(codigo)),
    enquadrar: (caixa, maxZoom, animar) =>
      executar((m) => m.enquadrar(caixa, maxZoom, animar)),
    destacarFoco: (foco) => executar((m) => m.destacarFoco(foco)),
    capturarImagem: async () => {
      if (real) return real.capturarImagem();
      return new Promise<HTMLCanvasElement>((resolve, reject) => {
        executar((m) => m.capturarImagem().then(resolve, reject));
      });
    },
  };

  const carregar = () => {
    if (!promessa) {
      promessa = importar()
        .then((mod) => mod.criarMapa(opcoes()))
        .then((m) => {
          real = m;
          for (const acao of fila.splice(0)) acao(m);
          return m;
        });
      // Se falhar (rede, por exemplo), permite tentar de novo na próxima visita ao mapa.
      promessa.catch(() => {
        promessa = null;
      });
    }
    return promessa;
  };

  return {
    controle,
    carregar,
    carregado: () => real !== null,
    iniciado: () => promessa !== null,
  };
}
