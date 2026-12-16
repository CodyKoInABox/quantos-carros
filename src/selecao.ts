/** Tipos de veículo, métrica exibida e estado da seleção na URL. */

import type { Municipios } from "./dados";

/** "participacao" (% da frota do município) só existe com filtro de marca/modelo ou de dimensão. */
export type Metrica = "total" | "por1000" | "participacao";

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

const SLUG = /^[a-z0-9-]+$/;
const METRICAS_URL: Record<string, Metrica> = {
  "por-1000-habitantes": "por1000",
  "percentual-da-frota": "participacao",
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
  let metrica = METRICAS_URL[p.get("metrica") ?? ""] ?? "total";
  if (metrica === "participacao" && !veiculo && !dimensao) metrica = "total";
  return {
    tipo: dimensao ? SELECAO_PADRAO.tipo : (tipo ?? SELECAO_PADRAO.tipo),
    metrica,
    veiculo,
    dimensao,
  };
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
  if (selecao.tipo === SELECAO_PADRAO.tipo) p.delete("tipo");
  else p.set("tipo", slugTipo(selecao.tipo));
  const m = Object.entries(METRICAS_URL).find(([, v]) => v === selecao.metrica);
  if (m) p.set("metrica", m[0]);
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
 */
export function valoresDaSelecao(
  valores: Map<string, number>,
  municipios: Municipios,
  metrica: Metrica,
  frotaTotal?: Map<string, number>,
): Map<string, number> {
  if (metrica === "total") return valores;
  if (metrica === "participacao") {
    const resultado = new Map<string, number>();
    for (const [codigo, v] of valores) {
      const t = frotaTotal?.get(codigo);
      if (t) resultado.set(codigo, (v / t) * 100);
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
