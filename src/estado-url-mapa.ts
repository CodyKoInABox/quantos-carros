/**
 * Estado completo do mapa na URL (query string): seleção (tipo, métrica, marca/modelo,
 * dimensão), período (mes/comparar) e recorte geográfico (municipio/uf/regiao).
 *
 * Reaproveita os leitores e escritores de cada parte (selecao.ts, linha-tempo.ts,
 * foco-mapa.ts) e cuida do que fica entre eles: ordem canônica dos parâmetros,
 * limpeza de valores inválidos, separação entre o mapa e as páginas por hash e
 * a memória do último estado do mapa para os links "Voltar ao mapa".
 */

import "./pagina-regiao-ux-moderno.css";
import { PARAMETROS_FOCO, escreverFoco, lerFoco } from "./foco-mapa";
import {
  apenasParametrosMapa,
  buscaMapaGuardada,
  temParametrosMapa,
} from "./memoria-mapa";
import type { Foco } from "./foco-mapa";
import { escreverPeriodo, lerPeriodo } from "./periodo-mapa";
import type { Periodo } from "./periodo-mapa";
import {
  CLASSE_INFO_SELECAO_UX,
  escreverSelecao,
  lerSelecao,
  SELECAO_PADRAO,
} from "./selecao";
import type { Municipios } from "./dados";
import type { Selecao, Tipo } from "./selecao";

/** Classe no palco quando há seleção/recorte ativo (card mais aéreo). */
export const CLASSE_MAPA_SELECAO_UX = "mapa-selecao-ux";

/**
 * True quando a seleção ou o recorte geográfico diferem do padrão —
 * sinaliza UI do card/mapa com o marcador UX.
 */
export function temSelecaoMapaAtiva(estado: {
  selecao: Selecao;
  foco: Foco | null;
}): boolean {
  const { selecao, foco } = estado;
  if (foco) return true;
  if (selecao.tipo !== SELECAO_PADRAO.tipo) return true;
  if (selecao.metrica !== SELECAO_PADRAO.metrica) return true;
  if (selecao.veiculo) return true;
  if (selecao.dimensao) return true;
  return false;
}

/**
 * Classes do palco do mapa quando há seleção/recorte (observável + CSS).
 * Inclui o marcador do card `#info` para o mesmo pacote visual.
 */
export function classesPalcoSelecaoMapa(estado: {
  selecao: Selecao;
  foco: Foco | null;
}): string {
  if (!temSelecaoMapaAtiva(estado)) return "";
  return `${CLASSE_MAPA_SELECAO_UX} ${CLASSE_INFO_SELECAO_UX}`;
}

export const PARAMETROS_SELECAO = [
  "tipo",
  "metrica",
  "marca",
  "modelo",
  "dim",
  "valor",
] as const;
export const PARAMETROS_PERIODO = ["mes", "comparar"] as const;

/** Todos os parâmetros da query que pertencem ao mapa, na ordem canônica. */
export {
  apenasParametrosMapa,
  buscaMapaGuardada,
  buscaMapaParaLinks,
  guardarBuscaMapa,
  temParametrosMapa,
} from "./memoria-mapa";

const PARAMETROS_MAPA: readonly string[] = [
  ...PARAMETROS_SELECAO,
  ...PARAMETROS_PERIODO,
  ...PARAMETROS_FOCO,
];

export interface EstadoMapa {
  selecao: Selecao;
  periodo: Periodo;
  foco: Foco | null;
}

export interface ContextoMapa {
  tipos: Tipo[];
  municipios: Municipios;
  ufs: Record<string, string>;
}

const normalizar = (busca: string) => (busca === "?" ? "" : busca);

/** Query só com os parâmetros que não são do mapa (ex.: utm_source), na ordem original. */
export function semParametrosMapa(busca: string): string {
  const p = new URLSearchParams(busca);
  for (const k of PARAMETROS_MAPA) p.delete(k);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/**
 * Reordena os parâmetros do mapa na ordem canônica (os outros vão para o fim,
 * na ordem em que vieram) e tira repetições, mantendo o primeiro valor.
 */
export function ordenarParametros(busca: string): string {
  const p = new URLSearchParams(busca);
  const saida = new URLSearchParams();
  for (const k of PARAMETROS_MAPA) {
    const v = p.get(k);
    if (v !== null) saida.set(k, v);
  }
  const vistos = new Set<string>();
  for (const [k, v] of p) {
    if (PARAMETROS_MAPA.includes(k) || vistos.has(k)) continue;
    vistos.add(k);
    saida.set(k, v);
  }
  const s = saida.toString();
  return s ? `?${s}` : "";
}

/**
 * Query canônica do estado do mapa. Valores padrão são omitidos, então o mapa
 * sem filtros fica só com o caminho (sem "?").
 */
export function escreverEstadoMapa(
  estado: EstadoMapa,
  buscaAtual = "",
): string {
  let busca = escreverSelecao(estado.selecao, buscaAtual);
  busca = escreverPeriodo(estado.periodo, busca);
  busca = escreverFoco(estado.foco, busca);
  return ordenarParametros(busca);
}

/**
 * Lê a seleção e o recorte da query (o período depende da lista de meses e é
 * lido à parte com lerPeriodo). Valores inválidos voltam ao padrão.
 */
export function lerEstadoMapa(
  busca: string,
  ctx: ContextoMapa,
): { selecao: Selecao; foco: Foco | null } {
  return {
    selecao: lerSelecao(busca, ctx.tipos),
    foco: lerFoco(busca, ctx.municipios, ctx.ufs),
  };
}

/**
 * Query canônica equivalente à recebida, sem parâmetros inválidos, repetidos
 * ou padrão. `meses` é a lista de recortes da linha do tempo; com null, os
 * parâmetros de período são mantidos como estão (ainda não dá para validá-los).
 */
export function canonicalizarBuscaMapa(
  busca: string,
  ctx: ContextoMapa,
  meses: readonly string[] | null,
): string {
  const { selecao, foco } = lerEstadoMapa(busca, ctx);
  if (meses === null) {
    let s = escreverSelecao(selecao, busca);
    s = escreverFoco(foco, s);
    return ordenarParametros(s);
  }
  const periodo = lerPeriodo(busca, meses);
  return escreverEstadoMapa({ selecao, periodo, foco }, busca);
}

export type Navegacao =
  | { acao: "manter" }
  /** Troca a query da URL (replaceState) e, se pedido, reaplica o estado no mapa. */
  | { acao: "trocar"; busca: string; reaplicar: boolean };

/**
 * Decide o que fazer com a query ao mostrar uma rota.
 * - Página por hash: tira os parâmetros do mapa (guardando-os antes).
 * - Mapa sem parâmetros do mapa, mas com estado guardado: restaura o guardado.
 * - Mapa com só o recorte na URL (link "Ver no mapa" de uma cidade/estado):
 *   completa com os filtros guardados.
 */
export function navegacaoMapa(
  ehMapa: boolean,
  buscaAtual: string,
  guardada: string = buscaMapaGuardada(),
): Navegacao {
  const atual = normalizar(buscaAtual);
  if (!ehMapa) {
    if (!temParametrosMapa(atual)) return { acao: "manter" };
    return {
      acao: "trocar",
      busca: semParametrosMapa(atual),
      reaplicar: false,
    };
  }
  if (!guardada) return { acao: "manter" };
  if (!temParametrosMapa(atual)) {
    const busca = ordenarParametros(
      guardada + (atual ? "&" + atual.slice(1) : ""),
    );
    return busca === atual
      ? { acao: "manter" }
      : { acao: "trocar", busca, reaplicar: true };
  }
  const p = new URLSearchParams(atual);
  const soFoco =
    PARAMETROS_FOCO.some((k) => p.has(k)) &&
    ![...PARAMETROS_SELECAO, ...PARAMETROS_PERIODO].some((k) => p.has(k));
  if (!soFoco) return { acao: "manter" };
  const filtros = new URLSearchParams(guardada);
  for (const k of PARAMETROS_FOCO) filtros.delete(k);
  if ([...filtros].length === 0) return { acao: "manter" };
  const focoUrl = new URLSearchParams(apenasParametrosMapa(atual));
  const foco = PARAMETROS_FOCO.map((k) => [k, focoUrl.get(k)] as const).find(
    ([, v]) => v !== null,
  );
  let busca = "";
  if (foco) {
    const f = new URLSearchParams(filtros);
    f.set(foco[0], foco[1]!);
    busca = ordenarParametros(`?${f.toString()}`);
  }
  const outros = semParametrosMapa(atual);
  if (outros) busca = ordenarParametros((busca || "?") + "&" + outros.slice(1));
  return busca === atual
    ? { acao: "manter" }
    : { acao: "trocar", busca, reaplicar: true };
}
