/** Páginas de estado e de região: regiões, agregados, rankings e textos. Contas puras, sem DOM. */

import type { Dados, Municipios } from "./dados";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";

/** Mesmo conjunto de `#/brasil` (`OrdemEstados` / `ORDENS_ESTADOS`). */
export type OrdemEstadosRegiao =
  "total" | "porMil" | "populacao" | "crescimento";

export const ORDENS_ESTADOS_REGIAO: {
  valor: OrdemEstadosRegiao;
  rotulo: string;
}[] = [
  { valor: "total", rotulo: "Veículos" },
  { valor: "porMil", rotulo: "Por 1.000 hab." },
  { valor: "populacao", rotulo: "População" },
  { valor: "crescimento", rotulo: "Crescimento 2013–2026" },
];

export function ehOrdemEstadosRegiao(v: string): v is OrdemEstadosRegiao {
  return ORDENS_ESTADOS_REGIAO.some((o) => o.valor === v);
}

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

/** Um lugar: um estado, uma região ou o Brasil. */
export interface Lugar {
  tipo: "estado" | "regiao" | "brasil";
  /** UF, slug da região ou "BR". */
  chave: string;
  /** Chave em historico/nacional.json. */
  chaveHistorico: string;
  nome: string;
  ufs: string[];
}

export function lugarEstado(uf: string, ufs: Record<string, string>): Lugar {
  const u = uf.toUpperCase();
  return {
    tipo: "estado",
    chave: u,
    chaveHistorico: u,
    nome: ufs[u] ?? u,
    ufs: [u],
  };
}

export function lugarRegiao(r: Regiao): Lugar {
  return {
    tipo: "regiao",
    chave: r.slug,
    chaveHistorico: r.slug,
    nome: r.nome,
    ufs: [...r.ufs],
  };
}

export interface MunicipioLugar {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number;
  porMil: number | null;
}

export interface AgregadoLugar {
  /** Soma por coluna (mesma ordem de frota.colunas). */
  colunas: number[];
  total: number;
  populacao: number;
  municipios: number;
  lista: MunicipioLugar[];
}

/** Soma a frota e a população dos municípios das UFs (todas, se `ufs` for null). */
export function agregarLugar(
  dados: Pick<Dados, "frota" | "municipios">,
  ufs: readonly string[] | null,
): AgregadoLugar {
  const { frota, municipios } = dados;
  const iTotal = frota.colunas.indexOf("TOTAL");
  const colunas = frota.colunas.map(() => 0);
  let populacao = 0;
  const lista: MunicipioLugar[] = [];
  const conjunto = ufs ? new Set(ufs) : null;
  for (const [codigo, m] of Object.entries(municipios)) {
    if (conjunto && !conjunto.has(m.uf)) continue;
    const linha = frota.municipios[codigo] ?? [];
    linha.forEach((v, i) => {
      if (typeof v === "number") colunas[i] = (colunas[i] ?? 0) + v;
    });
    populacao += m.populacao;
    const total = iTotal >= 0 ? (linha[iTotal] ?? 0) : 0;
    lista.push({
      codigo,
      nome: m.nome,
      uf: m.uf,
      populacao: m.populacao,
      total,
      porMil: porMil(total, m.populacao),
    });
  }
  return {
    colunas,
    total: iTotal >= 0 ? (colunas[iTotal] ?? 0) : 0,
    populacao,
    municipios: lista.length,
    lista,
  };
}

export function porMil(veiculos: number, populacao: number): number | null {
  return populacao > 0 ? (veiculos / populacao) * 1000 : null;
}

export function coluna(
  frota: Pick<Dados["frota"], "colunas">,
  a: AgregadoLugar,
  nome: string,
): number {
  const i = frota.colunas.indexOf(nome);
  return i >= 0 ? (a.colunas[i] ?? 0) : 0;
}

/** Posição (1 = maior) de `chave` entre os valores; empates recebem a mesma posição. */
export function posicaoEntre(
  valores: Map<string, number | null>,
  chave: string,
): { posicao: number; de: number } | null {
  const alvo = valores.get(chave);
  if (alvo === null || alvo === undefined) return null;
  let maiores = 0;
  let de = 0;
  for (const v of valores.values()) {
    if (v === null) continue;
    de++;
    if (v > alvo) maiores++;
  }
  return { posicao: maiores + 1, de };
}

/**
 * Hash do ranking de estados para a posição clicável no resumo de `#/estado/<uf>`.
 * Equivale a `hashRankingEstados({ indicador, tipo: "TOTAL", regiao, ordem: "desc" })`
 * (implementado aqui para evitar dependência circular com `ranking-estados`).
 * `regiao` null = Brasil; slug = só aquela região.
 */
export function hrefRankingPosicaoEstado(
  indicador: "total" | "por-mil",
  regiao: string | null = null,
): string {
  const p = new URLSearchParams();
  if (indicador !== "total") p.set("indicador", indicador);
  if (regiao) p.set("regiao", regiao);
  const q = p.toString();
  return "#/ranking/estados" + (q ? "?" + q : "");
}

/**
 * Posição de `uf` entre os estados da própria região (subset de `valores`).
 * Sem região conhecida, devolve null.
 */
export function posicaoEstadoNaRegiao(
  valores: Map<string, number | null>,
  uf: string,
  regiao: Regiao | null = regiaoDaUf(uf),
): { posicao: number; de: number } | null {
  if (!regiao) return null;
  const naRegiao = new Map<string, number | null>();
  for (const u of regiao.ufs) naRegiao.set(u, valores.get(u) ?? null);
  return posicaoEntre(naRegiao, uf.toUpperCase());
}

export interface ResumoEstado {
  uf: string;
  nome: string;
  total: number;
  populacao: number;
  porMil: number | null;
  municipios: number;
}

/** Frota, população e taxa de cada UF. */
export function resumoPorUf(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
): Map<string, ResumoEstado> {
  const out = new Map<string, ResumoEstado>();
  for (const uf of Object.keys(dados.meta.ufs)) {
    const a = agregarLugar(dados, [uf]);
    out.set(uf, {
      uf,
      nome: dados.meta.ufs[uf] ?? uf,
      total: a.total,
      populacao: a.populacao,
      porMil: porMil(a.total, a.populacao),
      municipios: a.municipios,
    });
  }
  return out;
}

/** Os `n` maiores municípios por total ou por 1.000 hab. */
export function topMunicipios(
  lista: MunicipioLugar[],
  criterio: "total" | "porMil",
  n = 10,
): MunicipioLugar[] {
  const v = (m: MunicipioLugar) => (criterio === "total" ? m.total : m.porMil);
  return lista
    .filter((m) => v(m) !== null)
    .sort(
      (a, b) =>
        (v(b) ?? 0) - (v(a) ?? 0) || a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .slice(0, n);
}

/**
 * Ordena estados da região do maior para o menor; `null` fica no fim.
 * Empate: total decrescente, depois UF.
 * `cresc` alimenta a ordem `crescimento` (null enquanto a série não chegou).
 */
export function ordenarEstadosRegiao(
  linhas: readonly ResumoEstado[],
  ordem: OrdemEstadosRegiao,
  cresc: ReadonlyMap<string, number | null> | null,
): ResumoEstado[] {
  const valor = (l: ResumoEstado): number | null => {
    if (ordem === "crescimento") return cresc?.get(l.uf) ?? null;
    return l[ordem];
  };
  return [...linhas].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    return (
      (vb ?? 0) - (va ?? 0) || b.total - a.total || a.uf.localeCompare(b.uf)
    );
  });
}

/**
 * Link do comparador de estados com os até 3 primeiros UFs (ordem já recebida).
 * Precisa de pelo menos 2 estados.
 */
export function linkCompararTopEstadosRegiao(
  linhas: readonly Pick<ResumoEstado, "uf">[],
): { href: string; n: number } | null {
  const top = linhas.slice(0, 3).map((l) => l.uf);
  if (top.length < 2) return null;
  return { href: hashCompararEstados(top), n: top.length };
}

export interface LinhaTipo {
  coluna: string;
  rotulo: string;
  qtd: number;
  pct: number | null;
  pctBr: number | null;
}

/** Distribuição por tipo (sem o TOTAL), ordenada pela quantidade. */
export function distribuicaoTipos(
  frota: Pick<Dados["frota"], "colunas">,
  tipos: { coluna: string; rotulo: string }[],
  lugar: AgregadoLugar,
  brasil: AgregadoLugar,
): LinhaTipo[] {
  return tipos
    .filter((t) => t.coluna !== "TOTAL" && frota.colunas.includes(t.coluna))
    .map((t) => {
      const qtd = coluna(frota, lugar, t.coluna);
      const qtdBr = coluna(frota, brasil, t.coluna);
      return {
        coluna: t.coluna,
        rotulo: t.rotulo,
        qtd,
        pct: lugar.total > 0 ? (qtd / lugar.total) * 100 : null,
        pctBr: brasil.total > 0 ? (qtdBr / brasil.total) * 100 : null,
      };
    })
    .sort((a, b) => b.qtd - a.qtd || a.rotulo.localeCompare(b.rotulo, "pt-BR"));
}

/** Crescimento em % do primeiro ao último valor; null se faltar dado ou o início for zero. */
export function crescimentoSerie(
  serie: readonly (number | null)[] | undefined,
): number | null {
  if (!serie || serie.length < 2) return null;
  const ini = serie.findIndex((v) => v !== null && v !== undefined);
  const fim = serie[serie.length - 1];
  if (ini < 0 || fim === null || fim === undefined) return null;
  const inicio = serie[ini]!;
  return inicio > 0 ? ((fim - inicio) / inicio) * 100 : null;
}

/** Índice base 100 no primeiro valor existente. */
export function indiceBase100(
  serie: readonly (number | null)[],
): (number | null)[] {
  const base = serie.find((v) => v !== null && v !== undefined);
  if (!base) return serie.map(() => null);
  return serie.map((v) =>
    v === null || v === undefined ? null : (v / base) * 100,
  );
}

export function ufsPresentes(municipios: Municipios): Set<string> {
  return new Set(Object.values(municipios).map((m) => m.uf));
}

/** Quantos outros estados listar na seção da página de estado. */
export const MAX_OUTROS_ESTADOS = 4;

export interface OutroEstadoRegiao {
  uf: string;
  nome: string;
  populacao: number;
  total: number;
  porMil: number | null;
  /** Link para `#/estado/<uf>`. */
  hash: string;
  /** Comparar só este estado com o atual. */
  hashComparar: string;
  /** Distância de população usada no ranking (menor = mais próximo). */
  distancia: number;
}

export interface OutrosEstadosDaRegiao {
  regiao: Regiao;
  /** Link para a página da região. */
  hashRegiao: string;
  estados: OutroEstadoRegiao[];
  /** Quantos outros estados existem na região (além da UF atual). */
  totalNaRegiao: number;
  /**
   * Comparar a UF atual com até 2 dos mais próximos em população
   * (`#/comparar/estados?itens=…`). `null` se não houver outros.
   */
  hashCompararTop: string | null;
}

/**
 * Rótulo do atalho 1-clique: "Comparar com PR e RS" ou "Comparar com PR".
 * Recebe as UFs dos peers (sem a atual), na ordem de proximidade.
 */
export function rotuloCompararOutrosEstados(
  peers: readonly Pick<OutroEstadoRegiao, "uf">[],
): string {
  const ufs = peers.slice(0, 2).map((p) => p.uf);
  if (ufs.length === 0) return "";
  if (ufs.length === 1) return `Comparar com ${ufs[0]}`;
  return `Comparar com ${ufs[0]} e ${ufs[1]}`;
}

/**
 * Distância relativa por log (espelha `distanciaPorte` de cidades-parecidas).
 * Inline para não criar ciclo de imports com `rotas` / `ranking-municipios`.
 */
function distanciaPopulacao(a: number, b: number): number {
  if (!(a > 0) || !(b > 0) || !Number.isFinite(a) || !Number.isFinite(b)) {
    if (!Number.isFinite(a) || !Number.isFinite(b))
      return Number.POSITIVE_INFINITY;
    return Math.abs(a - b);
  }
  return Math.abs(Math.log(a / b));
}

/**
 * Outros estados da mesma região que `uf`, para a seção compacta da página
 * de estado. Sem requests extras: usa só `resumoPorUf` / dados já carregados.
 * Quando a região tem mais estados que `limite`, prioriza os mais próximos
 * em população (mesma distância relativa de `cidades-parecidas`).
 */
export function outrosEstadosDaRegiao(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
  uf: string,
  limite = MAX_OUTROS_ESTADOS,
): OutrosEstadosDaRegiao | null {
  const u = uf.toUpperCase();
  if (!dados.meta.ufs[u]) return null;
  const regiao = regiaoDaUf(u);
  if (!regiao) return null;

  const porUf = resumoPorUf(dados);
  const atual = porUf.get(u);
  const popAtual = atual?.populacao ?? 0;

  const outros = regiao.ufs.filter((x) => x !== u);
  const ranqueados = outros
    .map((ou) => {
      const r = porUf.get(ou);
      const populacao = r?.populacao ?? 0;
      const total = r?.total ?? 0;
      return {
        uf: ou,
        nome: r?.nome ?? dados.meta.ufs[ou] ?? ou,
        populacao,
        total,
        porMil: r?.porMil ?? porMil(total, populacao),
        distancia: distanciaPopulacao(populacao, popAtual),
        hash: "#/estado/" + ou,
        hashComparar: hashCompararEstados([u, ou]),
      };
    })
    .sort(
      (a, b) =>
        a.distancia - b.distancia ||
        a.uf.localeCompare(b.uf) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );

  const lim = Math.max(0, limite);
  const estados = ranqueados.slice(0, lim);
  const top2 = ranqueados.slice(0, 2).map((e) => e.uf);
  const hashCompararTop =
    top2.length > 0 ? hashCompararEstados([u, ...top2]) : null;

  return {
    regiao,
    hashRegiao: "#/regiao/" + regiao.slug,
    estados,
    totalNaRegiao: outros.length,
    hashCompararTop,
  };
}

export interface OutraRegiaoBrasil {
  slug: string;
  nome: string;
  populacao: number;
  total: number;
  porMil: number | null;
  /** Link para `#/regiao/<slug>`. */
  hash: string;
  /** Comparar só esta região com a atual. */
  hashComparar: string;
  /** Distância de população usada no ranking (menor = mais próximo). */
  distancia: number;
}

export interface OutrasRegioesDoBrasil {
  regioes: OutraRegiaoBrasil[];
  /**
   * Comparar a região atual com até 2 das mais próximas em população
   * (`#/comparar/regioes?itens=…`). `null` se não houver outras.
   */
  hashCompararTop: string | null;
  /** Ex.: "Comparar com Centro-Oeste e Norte". */
  rotuloCompararTop: string;
  /** Link para o panorama do Brasil. */
  hashBrasil: string;
}

/**
 * Rótulo do atalho 1-clique entre regiões: "Comparar com Sul e Norte".
 * Recebe as peers (sem a atual), na ordem de proximidade.
 */
export function rotuloCompararOutrasRegioes(
  peers: readonly Pick<OutraRegiaoBrasil, "nome">[],
): string {
  const nomes = peers.slice(0, 2).map((p) => p.nome);
  if (nomes.length === 0) return "";
  if (nomes.length === 1) return `Comparar com ${nomes[0]}`;
  return `Comparar com ${nomes[0]} e ${nomes[1]}`;
}

/**
 * Outras grandes regiões do Brasil para a seção compacta de `#/regiao/<slug>`.
 * Sem requests extras: agrega só com dados já carregados.
 * Ordena por proximidade de população (mesma distância relativa de
 * `outrosEstadosDaRegiao` / cidades de porte parecido).
 */
export function outrasRegioesDoBrasil(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
  slugRegiao: string,
): OutrasRegioesDoBrasil | null {
  const regiao = regiaoPorSlug(slugRegiao);
  if (!regiao) return null;

  const atual = agregarLugar(dados, regiao.ufs);
  const popAtual = atual.populacao;

  const ranqueados = REGIOES.filter((r) => r.slug !== regiao.slug)
    .map((outra) => {
      const ag = agregarLugar(dados, outra.ufs);
      return {
        slug: outra.slug,
        nome: outra.nome,
        populacao: ag.populacao,
        total: ag.total,
        porMil: porMil(ag.total, ag.populacao),
        distancia: distanciaPopulacao(ag.populacao, popAtual),
        hash: "#/regiao/" + outra.slug,
        hashComparar: hashCompararRegioes([regiao.slug, outra.slug]),
      };
    })
    .sort(
      (a, b) =>
        a.distancia - b.distancia ||
        a.slug.localeCompare(b.slug) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );

  const top2 = ranqueados.slice(0, 2);
  const hashCompararTop =
    top2.length > 0
      ? hashCompararRegioes([regiao.slug, ...top2.map((r) => r.slug)])
      : null;

  return {
    regioes: ranqueados,
    hashCompararTop,
    rotuloCompararTop: rotuloCompararOutrasRegioes(top2),
    hashBrasil: "#/brasil",
  };
}
