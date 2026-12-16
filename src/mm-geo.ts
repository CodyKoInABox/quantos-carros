/** Agregações geográficas (município → UF → região → Brasil) para marcas e modelos. Puras. */

import type { Dados } from "./dados";

export const REGIOES: Record<string, string> = {
  "1": "Norte",
  "2": "Nordeste",
  "3": "Sudeste",
  "4": "Sul",
  "5": "Centro-Oeste",
};

/** Dados de cada município pela posição usada nos arquivos de marca (códigos ordenados). */
export interface Geografia {
  codigos: string[];
  nomes: string[];
  ufs: string[];
  populacao: number[];
  /** Frota total (arquivo por tipo) do mesmo município. */
  frota: number[];
}

export function montarGeografia(
  dados: Pick<Dados, "municipios" | "frota">,
): Geografia {
  const codigos = Object.keys(dados.municipios).sort();
  const iTotal = dados.frota.colunas.indexOf("TOTAL");
  return {
    codigos,
    nomes: codigos.map((c) => dados.municipios[c]!.nome),
    ufs: codigos.map((c) => dados.municipios[c]!.uf),
    populacao: codigos.map((c) => dados.municipios[c]!.populacao),
    frota: codigos.map((c) => dados.frota.municipios[c]?.[iTotal] ?? 0),
  };
}

/** Soma várias listas [posição, quantidade] (ex.: todos os modelos de uma marca). */
export function somarCidades(
  listas: [number, number][][],
): Map<number, number> {
  const out = new Map<number, number>();
  for (const l of listas)
    for (const [p, q] of l) out.set(p, (out.get(p) ?? 0) + q);
  return out;
}

export interface Grupo {
  chave: string;
  qtd: number;
  /** Frota total do grupo (todos os municípios dele, tendo ou não a marca). */
  frota: number;
  populacao: number;
  /** Municípios do grupo com pelo menos 1 veículo. */
  comVeiculo: number;
}

/** Agrupa por UF ou região. Inclui grupos sem nenhum veículo. Ordena pela quantidade. */
export function agrupar(
  geo: Geografia,
  porPosicao: Map<number, number>,
  chaveDe: (posicao: number) => string,
): Grupo[] {
  const grupos = new Map<string, Grupo>();
  geo.codigos.forEach((_, p) => {
    const chave = chaveDe(p);
    let g = grupos.get(chave);
    if (!g) {
      g = { chave, qtd: 0, frota: 0, populacao: 0, comVeiculo: 0 };
      grupos.set(chave, g);
    }
    g.frota += geo.frota[p]!;
    g.populacao += geo.populacao[p]!;
    const q = porPosicao.get(p) ?? 0;
    g.qtd += q;
    if (q > 0) g.comVeiculo++;
  });
  return [...grupos.values()].sort((a, b) => b.qtd - a.qtd);
}

export const porUf = (geo: Geografia) => (p: number) => geo.ufs[p]!;
export const porRegiao = (geo: Geografia) => (p: number) =>
  REGIOES[geo.codigos[p]![0]!] ?? "";

export interface CidadeNoRanking {
  posicao: number;
  codigo: string;
  nome: string;
  uf: string;
  qtd: number;
  porMil: number;
  /** Fração da frota do município. */
  participacao: number;
}

export function cidadesDoRanking(
  geo: Geografia,
  porPosicao: Map<number, number>,
): CidadeNoRanking[] {
  return [...porPosicao].map(([p, qtd]) => ({
    posicao: p,
    codigo: geo.codigos[p]!,
    nome: geo.nomes[p]!,
    uf: geo.ufs[p]!,
    qtd,
    porMil: geo.populacao[p]! > 0 ? (qtd / geo.populacao[p]!) * 1000 : 0,
    participacao: geo.frota[p]! > 0 ? qtd / geo.frota[p]! : 0,
  }));
}
