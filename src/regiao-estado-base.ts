/** Regiões do IBGE, capitais e consultas por UF/slug. Módulo leve usado pelo mapa (chunk inicial); regiao-estado.ts reexporta tudo. */

import "./regiao-ux-moderno.css";

export interface Regiao {
  slug: string;
  nome: string;
  /** Nome em dim/nacional.json ("Centro-Oeste"). */
  nomeDim: string;
  ufs: string[];
}

/** As 5 regiões, na ordem usada pelo IBGE (Norte → Centro-Oeste). */
export const REGIOES: Regiao[] = [
  {
    slug: "norte",
    nome: "Norte",
    nomeDim: "Norte",
    ufs: ["AC", "AP", "AM", "PA", "RO", "RR", "TO"],
  },
  {
    slug: "nordeste",
    nome: "Nordeste",
    nomeDim: "Nordeste",
    ufs: ["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"],
  },
  {
    slug: "sudeste",
    nome: "Sudeste",
    nomeDim: "Sudeste",
    ufs: ["ES", "MG", "RJ", "SP"],
  },
  { slug: "sul", nome: "Sul", nomeDim: "Sul", ufs: ["PR", "RS", "SC"] },
  {
    slug: "centro-oeste",
    nome: "Centro-Oeste",
    nomeDim: "Centro-Oeste",
    ufs: ["DF", "GO", "MT", "MS"],
  },
];

/** Capitais dos estados (código IBGE). */
export const CAPITAIS: Record<string, string> = {
  AC: "1200401",
  AL: "2704302",
  AM: "1302603",
  AP: "1600303",
  BA: "2927408",
  CE: "2304400",
  DF: "5300108",
  ES: "3205309",
  GO: "5208707",
  MA: "2111300",
  MG: "3106200",
  MS: "5002704",
  MT: "5103403",
  PA: "1501402",
  PB: "2507507",
  PE: "2611606",
  PI: "2211001",
  PR: "4106902",
  RJ: "3304557",
  RN: "2408102",
  RO: "1100205",
  RR: "1400100",
  RS: "4314902",
  SC: "4205407",
  SE: "2800308",
  SP: "3550308",
  TO: "1721000",
};

export function regiaoPorSlug(slug: string): Regiao | null {
  const s = slug.toLowerCase();
  return REGIOES.find((r) => r.slug === s) ?? null;
}

export function regiaoDaUf(uf: string): Regiao | null {
  const u = uf.toUpperCase();
  return REGIOES.find((r) => r.ufs.includes(u)) ?? null;
}
