/** Tipos de veículo, métrica exibida e estado da seleção na URL. */

import type { Municipios } from "./dados";

export type Metrica = "total" | "por1000";

export interface Selecao {
  /** Coluna da frota, ex.: "TOTAL", "AUTOMOVEL". */
  tipo: string;
  metrica: Metrica;
}

export const SELECAO_PADRAO: Selecao = { tipo: "TOTAL", metrica: "total" };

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

/** Lê ?tipo=…&metrica=…; valores desconhecidos voltam ao padrão. */
export function lerSelecao(busca: string, tipos: Tipo[]): Selecao {
  const p = new URLSearchParams(busca);
  const slug = p.get("tipo");
  const tipo = tipos.find((t) => slugTipo(t.coluna) === slug)?.coluna;
  const metrica =
    p.get("metrica") === "por-1000-habitantes" ? "por1000" : "total";
  return { tipo: tipo ?? SELECAO_PADRAO.tipo, metrica };
}

/** Query string da seleção, omitindo valores padrão. Mantém outros parâmetros. */
export function escreverSelecao(selecao: Selecao, buscaAtual = ""): string {
  const p = new URLSearchParams(buscaAtual);
  if (selecao.tipo === SELECAO_PADRAO.tipo) p.delete("tipo");
  else p.set("tipo", slugTipo(selecao.tipo));
  if (selecao.metrica === "total") p.delete("metrica");
  else p.set("metrica", "por-1000-habitantes");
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
): Map<string, number> {
  if (metrica === "total") return valores;
  const resultado = new Map<string, number>();
  for (const [codigo, v] of valores) {
    const r = porMilHabitantes(v, municipios[codigo]?.populacao);
    if (r !== null) resultado.set(codigo, r);
  }
  return resultado;
}
