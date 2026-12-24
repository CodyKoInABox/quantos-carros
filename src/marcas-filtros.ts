/**
 * Atalhos discretos de descoberta na listagem de marcas
 * (`#/ranking?tipo=marcas`): Todas · Mais emplacadas · Carros exclusivos ·
 * Motos exclusivas. Carros e motos nunca se misturam.
 */

import { htmlChipsFiltroCatalogoMM } from "./ranking-mm-ux";
import { hashRankingMM, type EstadoRankingMM } from "./ranking-mm";

/** Ids canônicos dos atalhos de descoberta de marcas. */
export type AtalhoDescobertaMarcas =
  "todas" | "mais-emplacadas" | "carros" | "motos";

/** Rótulos curtos (pt-BR) dos chips. */
export const ATALHOS_DESCOBERTA_MARCAS: readonly {
  id: AtalhoDescobertaMarcas;
  rotulo: string;
}[] = [
  { id: "todas", rotulo: "Todas" },
  { id: "mais-emplacadas", rotulo: "Mais emplacadas" },
  { id: "carros", rotulo: "Carros exclusivos" },
  { id: "motos", rotulo: "Motos exclusivas" },
] as const;

/**
 * Qual chip está ativo.
 * Prioridade: exclusivas carros/motos → frota desc (= Mais emplacadas) → Todas.
 */
export function atalhoDescobertaMarcasAtivo(
  e: Pick<EstadoRankingMM, "exclusivas" | "ordenarPor" | "ordem">,
): AtalhoDescobertaMarcas {
  if (e.exclusivas === "carros") return "carros";
  if (e.exclusivas === "motos") return "motos";
  if (e.ordenarPor === "qtd" && e.ordem === "desc") return "mais-emplacadas";
  return "todas";
}

/**
 * Aplica o atalho preservando busca (`q`) e `comModelo`.
 * - Todas: sem exclusivas, A–Z (fácil de escanear).
 * - Mais emplacadas: sem exclusivas, maior frota.
 * - Carros / Motos: só aquele grupo, maior frota (nunca misturados).
 */
export function aplicarAtalhoDescobertaMarcas(
  e: EstadoRankingMM,
  atalho: AtalhoDescobertaMarcas,
): EstadoRankingMM {
  const base: EstadoRankingMM = {
    ...e,
    tipo: "marcas",
    min: null,
  };
  switch (atalho) {
    case "todas":
      return {
        ...base,
        exclusivas: false,
        ordenarPor: "nome",
        ordem: "asc",
      };
    case "mais-emplacadas":
      return {
        ...base,
        exclusivas: false,
        ordenarPor: "qtd",
        ordem: "desc",
      };
    case "carros":
      return {
        ...base,
        exclusivas: "carros",
        ordenarPor: "qtd",
        ordem: "desc",
      };
    case "motos":
      return {
        ...base,
        exclusivas: "motos",
        ordenarPor: "qtd",
        ordem: "desc",
      };
  }
}

/**
 * Chips de descoberta para a aba marcas (hrefs já resolvidos).
 * Vazio fora de `tipo === "marcas"`.
 */
export function htmlChipsDescobertaMarcas(
  e: EstadoRankingMM,
  uf: string | null,
): string {
  if (e.tipo !== "marcas") return "";
  const ativo = atalhoDescobertaMarcasAtivo(e);
  const chips = ATALHOS_DESCOBERTA_MARCAS.map((a) => ({
    href: hashRankingMM(uf, aplicarAtalhoDescobertaMarcas(e, a.id)),
    rotulo: a.rotulo,
    ativo: a.id === ativo,
  }));
  return htmlChipsFiltroCatalogoMM(chips);
}
