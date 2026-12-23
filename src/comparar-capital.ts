/**
 * Atalho "Comparar com a capital do estado" na página do município.
 * Reusa o mapa CAPITAIS (códigos IBGE) e monta o hash do comparador.
 */

import "./comparar-territorios-moderno.css";
import { hashComparar } from "./comparar";
import type { Municipios } from "./dados";
import { CAPITAIS } from "./regiao-estado-base";

/** Classe CSS do atalho (escopo do polimento territorial). */
export const CLASSE_ATALHO_CAPITAL = "cmp-atalho-capital";

export interface AtalhoCompararCapital {
  /** Código IBGE da capital. */
  codigo: string;
  /** Nome de exibição da capital. */
  nome: string;
  uf: string;
  /** Hash pronto: `#/comparar?cidades=<atual>,<capital>`. */
  hash: string;
  /** Classe CSS do link (contraste / foco / print). */
  classe: typeof CLASSE_ATALHO_CAPITAL;
}

/**
 * Se o município atual não for a capital da UF, devolve a capital do mesmo
 * estado e o hash para comparar os dois. Capitais (incl. Brasília/DF) → null.
 */
export function atalhoCompararComCapital(
  codigoAtual: string,
  municipios: Municipios,
): AtalhoCompararCapital | null {
  const atual = municipios[codigoAtual];
  if (!atual) return null;
  const codigoCapital = CAPITAIS[atual.uf];
  if (!codigoCapital || codigoCapital === codigoAtual) return null;
  const capital = municipios[codigoCapital];
  if (!capital || capital.uf !== atual.uf) return null;
  return {
    codigo: codigoCapital,
    nome: capital.nome,
    uf: capital.uf,
    hash: hashComparar([codigoAtual, codigoCapital]),
    classe: CLASSE_ATALHO_CAPITAL,
  };
}
