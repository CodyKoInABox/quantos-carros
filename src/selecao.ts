/** Tipos de veículo, métrica exibida e estado da seleção na URL. */

import "./pagina-regiao-ux-moderno.css";
import type { Municipios } from "./dados";

/** Classe CSS do card `#info` (município selecionado no mapa). */
export const CLASSE_INFO_SELECAO_UX = "info-selecao-ux";

/**
 * "pct" (% da frota do município): tipo específico, ou filtro de marca/modelo/dimensão.
 * Com tipo TOTAL e sem filtro, a métrica não se aplica.
 */
export type Metrica = "total" | "por1000" | "pct";

/** Filtro de marca (modelo null) ou de modelo, pelos slugs. */
export interface FiltroVeiculo {
  marca: string;
  modelo: string | null;
}

/** Filtro por uma categoria de uma dimensão (ex.: combustível = elétrico), pelos slugs. */
export interface FiltroDimensao {
  dim: string;
  valor: string;
}

/** Dimensões que têm arquivo para o mapa (dim/mapa/<dim>.json). */
export const DIMENSOES_MAPA = [
  "combustivel",
  "cor",
  "potencia",
  "especie",
  "eixos",
  "restricao",
] as const;

export interface Selecao {
  /** Coluna da frota, ex.: "TOTAL", "AUTOMOVEL". Ignorada quando há filtro de veículo. */
  tipo: string;
  metrica: Metrica;
  veiculo: FiltroVeiculo | null;
  /** Filtro de dimensão; exclusivo com o filtro de marca/modelo e com o tipo. */
  dimensao?: FiltroDimensao | null;
}

export const SELECAO_PADRAO: Selecao = {
  tipo: "TOTAL",
  metrica: "total",
  veiculo: null,
  dimensao: null,
};

/** Alvo mínimo do painel `#info` (DOM real ou fake de teste). */
export interface AlvoInfoSelecao {
  classList: { add(...tokens: string[]): void };
  setAttribute(nome: string, valor: string): void;
  getAttribute?(nome: string): string | null;
}

/**
 * Marca o card do município selecionado com a classe UX e a11y de região.
 * O CSS em `pagina-regiao-ux-moderno.css` reforça tipografia e respiro.
 */
export function prepararInfoSelecaoMapa(el: AlvoInfoSelecao): void {
  el.classList.add(CLASSE_INFO_SELECAO_UX);
  if (el.getAttribute?.("role") == null || el.getAttribute("role") === "") {
    el.setAttribute("role", "region");
  }
  if (
    el.getAttribute?.("aria-label") == null ||
    el.getAttribute("aria-label") === ""
  ) {
    el.setAttribute("aria-label", "Município selecionado");
  }
}

/** Rótulo curto da métrica (card / filtros / status observável). */
export function rotuloMetricaSelecao(metrica: Metrica): string {
  if (metrica === "por1000") return "por 1.000 hab.";
  if (metrica === "pct") return "% da frota";
  return "total";
}

const SLUG = /^[a-z0-9-]+$/;
const METRICAS_URL: Record<string, Metrica> = {
  "por-1000-habitantes": "por1000",
  pct: "pct",
  /** Links antigos de marca/modelo/dimensão. */
  "percentual-da-frota": "pct",
};

/** Ordem das opções: os tipos mais comuns e conhecidos primeiro. */
const ORDEM = [
  "TOTAL",
  "AUTOMOVEL",
  "MOTOCICLETA",
  "MOTONETA",
  "CAMINHONETE",
  "CAMIONETA",
  "UTILITARIO",
  "CAMINHAO",
  "CAMINHAO TRATOR",
  "ONIBUS",
  "MICRO-ONIBUS",
  "CICLOMOTOR",
  "REBOQUE",
  "SEMI-REBOQUE",
];

export interface Tipo {
  coluna: string;
  rotulo: string;
}

/**
 * Texto do `<option value="TOTAL">` no select `#tipo` da barra do mapa.
 * Evita ambiguidade visual com a métrica segmentada "Total | Por 1.000 hab. | % da frota".
 */
export const ROTULO_TIPO_TOTAL_MAPA = "Todos os veículos";

/**
 * Rótulo exibido no select `#tipo` da Home (o `value` continua sendo a coluna SENATRAN).
 * Demais tipos usam o rótulo de `meta.json`.
 */
export function rotuloOpcaoTipoMapa(
  tipo: Pick<Tipo, "coluna" | "rotulo">,
): string {
  return tipo.coluna === "TOTAL" ? ROTULO_TIPO_TOTAL_MAPA : tipo.rotulo;
}

/** Ordena os tipos de meta.json pela ordem definida; os demais vão para o fim, na ordem original. */
export function ordenarTipos(tipos: Tipo[]): Tipo[] {
  const peso = (t: Tipo) => {
    const i = ORDEM.indexOf(t.coluna);
    return i < 0 ? ORDEM.length : i;
  };
  return tipos
    .map((t, i) => ({ t, i }))
    .sort((a, b) => peso(a.t) - peso(b.t) || a.i - b.i)
    .map(({ t }) => t);
}

/** "CAMINHAO TRATOR" → "caminhao-trator". */
export function slugTipo(coluna: string): string {
  return coluna
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * "% da frota" vale para tipo específico, marca/modelo ou dimensão.
 * Com TOTAL puro (sem filtro) a fatia seria sempre 100%.
 */
export function metricaPctAplicavel(selecao: Selecao): boolean {
  if (selecao.veiculo || selecao.dimensao) return true;
  return selecao.tipo !== "TOTAL";
}

/** (valorTipo / valorTotal) * 100; null se o total for ausente ou ≤ 0. */
export function pctDaFrota(
  valorTipo: number,
  valorTotal: number | undefined,
): number | null {
  if (valorTotal === undefined || valorTotal <= 0) return null;
  return (valorTipo / valorTotal) * 100;
}

/**
 * Se a métrica atual não se aplica (ex.: pct + TOTAL), cai para "total".
 * Usado ao trocar o tipo e ao ler a URL.
 */
export function metricaOuPadrao(selecao: Selecao): Metrica {
  if (selecao.metrica === "pct" && !metricaPctAplicavel(selecao))
    return "total";
  return selecao.metrica;
}

/** Lê ?tipo=…&metrica=…&marca=…&modelo=…; valores desconhecidos voltam ao padrão. */
export function lerSelecao(busca: string, tipos: Tipo[]): Selecao {
  const p = new URLSearchParams(busca);
  const slug = p.get("tipo");
  const tipo = tipos.find((t) => slugTipo(t.coluna) === slug)?.coluna;
  const marca = p.get("marca");
  const modelo = p.get("modelo");
  const veiculo =
    marca && SLUG.test(marca)
      ? { marca, modelo: modelo && SLUG.test(modelo) ? modelo : null }
      : null;
  const dim = p.get("dim");
  const valor = p.get("valor");
  // A marca/modelo tem prioridade se os dois filtros vierem na URL.
  const dimensao =
    !veiculo &&
    dim &&
    (DIMENSOES_MAPA as readonly string[]).includes(dim) &&
    valor &&
    SLUG.test(valor)
      ? { dim, valor }
      : null;
  const parcial: Selecao = {
    tipo: dimensao ? SELECAO_PADRAO.tipo : (tipo ?? SELECAO_PADRAO.tipo),
    metrica: METRICAS_URL[p.get("metrica") ?? ""] ?? "total",
    veiculo,
    dimensao,
  };
  return { ...parcial, metrica: metricaOuPadrao(parcial) };
}

/** Link do mapa filtrado por uma marca (modelo null) ou por um modelo. */
export function linkMapaVeiculo(
  caminho: string,
  marca: string,
  modelo: string | null = null,
): string {
  return (
    caminho +
    escreverSelecao({
      tipo: "TOTAL",
      metrica: "total",
      veiculo: { marca, modelo },
    })
  );
}

/** Query string da seleção, omitindo valores padrão. Mantém outros parâmetros. */
export function escreverSelecao(selecao: Selecao, buscaAtual = ""): string {
  const p = new URLSearchParams(buscaAtual);
  const metrica = metricaOuPadrao(selecao);
  if (selecao.tipo === SELECAO_PADRAO.tipo) p.delete("tipo");
  else p.set("tipo", slugTipo(selecao.tipo));
  if (metrica === "por1000") p.set("metrica", "por-1000-habitantes");
  else if (metrica === "pct") p.set("metrica", "pct");
  else p.delete("metrica");
  if (selecao.veiculo) {
    p.set("marca", selecao.veiculo.marca);
    if (selecao.veiculo.modelo) p.set("modelo", selecao.veiculo.modelo);
    else p.delete("modelo");
  } else {
    p.delete("marca");
    p.delete("modelo");
  }
  if (selecao.dimensao && !selecao.veiculo) {
    p.set("dim", selecao.dimensao.dim);
    p.set("valor", selecao.dimensao.valor);
  } else {
    p.delete("dim");
    p.delete("valor");
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Veículos por 1.000 habitantes. */
export function porMilHabitantes(
  veiculos: number,
  populacao: number | undefined,
): number | null {
  if (!populacao || populacao <= 0) return null;
  return (veiculos / populacao) * 1000;
}

/**
 * Valores usados para colorir o mapa, por código.
 * No modo por habitante, municípios sem população ficam de fora (cinza).
 * Em "% da frota", municípios sem total (ou total ≤ 0) ficam de fora.
 */
export function valoresDaSelecao(
  valores: Map<string, number>,
  municipios: Municipios,
  metrica: Metrica,
  frotaTotal?: Map<string, number>,
): Map<string, number> {
  if (metrica === "total") return valores;
  if (metrica === "pct") {
    const resultado = new Map<string, number>();
    for (const [codigo, v] of valores) {
      const r = pctDaFrota(v, frotaTotal?.get(codigo));
      if (r !== null) resultado.set(codigo, r);
    }
    return resultado;
  }
  const resultado = new Map<string, number>();
  for (const [codigo, v] of valores) {
    const r = porMilHabitantes(v, municipios[codigo]?.populacao);
    if (r !== null) resultado.set(codigo, r);
  }
  return resultado;
}
