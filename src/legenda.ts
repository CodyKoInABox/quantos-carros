/** Formatação dos valores da legenda e do balão do mapa. */

import { formatarInteiro, formatarPorMil } from "./format";
import type { Metrica } from "./selecao";

/** Quebra da escala: inteiro, por 1.000 hab. ou porcentagem ("12,5%", "45%"). */
export function formatarValorLegenda(metrica: Metrica, valor: number): string {
  if (metrica === "total") return formatarInteiro(valor);
  if (metrica === "por1000") return formatarPorMil(valor);
  return `${formatarPorMil(valor)}%`;
}

/** Texto do balão/sidebar: "64,2% da frota". */
export function formatarPctDaFrota(valor: number): string {
  return `${formatarPorMil(valor)}% da frota`;
}
