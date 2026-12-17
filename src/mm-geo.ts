/** Agregações geográficas (município → UF → região → Brasil) para marcas e modelos. Puras. */

import { hashComparar } from "./comparar";
import { hashCompararEstados, hashCompararMM } from "./comparar-mm-rotas";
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

/** Ordenação interativa da tabela "Por estado" (marca/modelo). */
export type OrdemGruposMM =
  "qtd" | "pct-frota" | "por-mil" | "vs-brasil" | "nome";

export const ORDENS_GRUPOS_MM: readonly {
  valor: OrdemGruposMM;
  rotulo: string;
}[] = [
  { valor: "qtd", rotulo: "Quantidade" },
  { valor: "pct-frota", rotulo: "% da frota local" },
  { valor: "por-mil", rotulo: "Por 1.000 hab." },
  { valor: "vs-brasil", rotulo: "vs. Brasil" },
  { valor: "nome", rotulo: "Estado (A–Z)" },
];

export interface ContextoOrdenarGruposMM {
  /** Participação do alvo na frota do Brasil (qtd / frotaBr). */
  shareBr: number;
  /** Nome exibido do grupo (para ordem alfabética). */
  nome: (chave: string) => string;
}

/** Métrica numérica da ordem; `null` = sem base (vai para o fim). */
function metricaGrupoMM(
  g: Grupo,
  ordem: OrdemGruposMM,
  shareBr: number,
): number | null {
  if (ordem === "qtd" || ordem === "nome") return g.qtd;
  if (ordem === "pct-frota") return g.frota > 0 ? g.qtd / g.frota : null;
  if (ordem === "por-mil")
    return g.populacao > 0 ? (g.qtd / g.populacao) * 1000 : null;
  // vs-brasil
  return g.frota > 0 && shareBr > 0 ? g.qtd / g.frota / shareBr : null;
}

/**
 * Ordena grupos pela métrica pedida. Valores sem frota/população (ou vs. Brasil
 * nulo) ficam no fim. Desempate: quantidade decrescente, depois chave.
 */
export function ordenarGruposMM(
  grupos: readonly Grupo[],
  ordem: OrdemGruposMM,
  contexto: ContextoOrdenarGruposMM,
): Grupo[] {
  return [...grupos].sort((a, b) => {
    if (ordem === "nome") {
      const c = contexto
        .nome(a.chave)
        .localeCompare(contexto.nome(b.chave), "pt-BR");
      return c || b.qtd - a.qtd || a.chave.localeCompare(b.chave, "pt-BR");
    }
    const va = metricaGrupoMM(a, ordem, contexto.shareBr);
    const vb = metricaGrupoMM(b, ordem, contexto.shareBr);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va !== null && vb !== null && va !== vb) return vb - va;
    return b.qtd - a.qtd || a.chave.localeCompare(b.chave, "pt-BR");
  });
}

/**
 * Valor da barra proporcional da última coluna conforme a métrica ativa.
 * Em ordem por nome (ou quantidade), usa a quantidade.
 */
export function valorBarraGrupoMM(
  g: Grupo,
  ordem: OrdemGruposMM,
  shareBr: number,
): number {
  return metricaGrupoMM(g, ordem, shareBr) ?? 0;
}

/**
 * Link do comparador com os 2 ou 3 primeiros modelos da marca (já ordenados).
 * Precisa de pelo menos 2 modelos.
 */
export function linkCompararTopModelos(
  marcaSlug: string,
  modelos: readonly { slug: string }[],
): string | null {
  if (modelos.length < 2) return null;
  return hashCompararMM(
    "modelos",
    modelos.slice(0, 3).map((m) => `${marcaSlug}/${m.slug}`),
  );
}

/** Rótulo do atalho: "Comparar top 3 modelos" ou "Comparar 2 modelos". */
export function rotuloCompararTopModelos(n: number): string {
  return n >= 3 ? "Comparar top 3 modelos" : "Comparar 2 modelos";
}

/**
 * Link do comparador de estados com os 2 ou 3 primeiros da ordenação ativa.
 * Precisa de pelo menos 2 estados.
 */
export function linkCompararTopEstadosMM(
  ufs: readonly Grupo[],
  ordem: OrdemGruposMM,
  alvoTotal: number,
  frotaBr: number,
  nome: (chave: string) => string = (k) => k,
): { href: string; n: number } | null {
  const shareBr = frotaBr > 0 ? alvoTotal / frotaBr : 0;
  const top = ordenarGruposMM(ufs, ordem, { shareBr, nome })
    .slice(0, 3)
    .map((g) => g.chave);
  if (top.length < 2) return null;
  return { href: hashCompararEstados(top), n: top.length };
}

/** Rótulo: "Comparar top 3 estados" ou "Comparar top 2 estados". */
export function rotuloCompararTopEstadosMM(n: number): string {
  return n >= 3 ? "Comparar top 3 estados" : "Comparar top 2 estados";
}

/**
 * Link do comparador de cidades com os 2 ou 3 primeiros (ordem já recebida).
 * Precisa de pelo menos 2 cidades.
 */
export function linkCompararTopCidadesMM(
  cidades: readonly Pick<CidadeNoRanking, "codigo">[],
): { href: string; n: number } | null {
  const top = cidades.slice(0, 3).map((c) => c.codigo);
  if (top.length < 2) return null;
  return { href: hashComparar(top), n: top.length };
}

/** Rótulo: "Comparar top 3" ou "Comparar top 2". */
export function rotuloCompararTopCidadesMM(n: number): string {
  return `Comparar top ${n >= 3 ? 3 : 2}`;
}
