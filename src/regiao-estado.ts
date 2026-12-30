/** Páginas de estado e de região: regiões, agregados, rankings e textos. Contas puras + markup leve dos cartões. */

import "./regiao-ux-moderno.css";
import type { Dados, Municipios } from "./dados";
import { hashCompararEstados } from "./comparar-mm-rotas";
import { gerarCsv, numeroCsv } from "./csv";
import { esc } from "./html";
import { regiaoDaUf, type Regiao } from "./regiao-estado-base";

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

export {
  REGIOES,
  CAPITAIS,
  regiaoPorSlug,
  regiaoDaUf,
} from "./regiao-estado-base";
export type { Regiao } from "./regiao-estado-base";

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

/** Mínimo de UFs distintas na região para o duelo fazer sentido. */
export const MIN_ESTADOS_DUELO_REGIAO = 2;

function clamparRngEstadosRegiao(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceEstadosRegiao(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngEstadosRegiao(rng) * n));
}

/**
 * UFs distintas da região (trim + maiúsculas), ordem preservada.
 * Ignora siglas vazias e duplicatas. Aceita strings ou `{ uf }`.
 */
export function ufsDistintasEstadosRegiao(
  ufs: readonly string[] | readonly Pick<ResumoEstado, "uf">[],
): string[] {
  const out: string[] = [];
  for (const item of ufs) {
    const raw = typeof item === "string" ? item : item.uf;
    const uf = raw.trim().toUpperCase();
    if (!uf || out.includes(uf)) continue;
    out.push(uf);
  }
  return out;
}

/**
 * Sorteia um estado da região atual e devolve `#/estado/<UF>`
 * (mesmo formato de `hashEstado` em rotas.ts — sem importar `rotas` para
 * evitar ciclo com ranking-municipios / ranking-estados).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se a região não tiver estados.
 */
export function sortearEstadoRegiao(
  ufs: readonly string[] | readonly Pick<ResumoEstado, "uf">[],
  rng: () => number = Math.random,
): string | null {
  const lista = ufsDistintasEstadosRegiao(ufs);
  if (lista.length < 1) return null;
  const i = escolherIndiceEstadosRegiao(lista.length, rng);
  const uf = lista[i];
  if (!uf) return null;
  return "#/estado/" + uf;
}

/**
 * Sorteia 2 estados distintos da região atual e devolve
 * `#/comparar/estados?itens=<UF1>,<UF2>` (via {@link hashCompararEstados}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se houver menos de {@link MIN_ESTADOS_DUELO_REGIAO} UFs.
 */
export function sortearDueloEstadosRegiao(
  ufs: readonly string[] | readonly Pick<ResumoEstado, "uf">[],
  rng: () => number = Math.random,
): string | null {
  const lista = ufsDistintasEstadosRegiao(ufs);
  if (lista.length < MIN_ESTADOS_DUELO_REGIAO) return null;

  const i = escolherIndiceEstadosRegiao(lista.length, rng);
  const primeiro = lista[i]!;
  const resto = lista.filter((_, j) => j !== i);
  const j = escolherIndiceEstadosRegiao(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashCompararEstados([primeiro, segundo]);
}

/** Só exibe "Estado aleatório" com pelo menos 1 UF na região. */
export function temEstadosParaAleatoriaRegiao(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= 1;
}

/** Só exibe "Sortear duelo" com pelo menos 2 UFs distintas na região. */
export function temEstadosParaDueloRegiao(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_ESTADOS_DUELO_REGIAO;
}

/**
 * Botão discreto "Estado aleatório" (estilo Copiar link).
 * Devolve string vazia se a região tiver menos de 1 estado.
 * Atributo: `data-lug-est-aleatorio`.
 * Classe `rp-ux-controle` some em `@media print`.
 */
export function botaoEstadoAleatorioRegiao(
  ufs: readonly string[] | readonly Pick<ResumoEstado, "uf">[],
): string {
  const qtd = ufsDistintasEstadosRegiao(ufs).length;
  if (!temEstadosParaAleatoriaRegiao(qtd)) return "";
  return (
    `<button type="button" class="copiar-link rp-ux-controle" data-lug-est-aleatorio ` +
    `title="${esc("Abrir um estado aleatório desta região")}" ` +
    `aria-label="${esc("Estado aleatório desta região")}">` +
    `Estado aleatório</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 UFs distintas.
 * Inclui `data-sortear-duelo` para o atalho de teclado <kbd>s</kbd>.
 * Atributo: `data-lug-est-duelo`.
 * Classe `rp-ux-controle` some em `@media print`.
 */
export function botaoSortearDueloEstadosRegiao(
  ufs: readonly string[] | readonly Pick<ResumoEstado, "uf">[],
): string {
  const qtd = ufsDistintasEstadosRegiao(ufs).length;
  if (!temEstadosParaDueloRegiao(qtd)) return "";
  return (
    `<button type="button" class="copiar-link rp-ux-controle" data-lug-est-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear dois estados distintos desta região para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre dois estados")}">` +
    `Sortear duelo</button>`
  );
}

/**
 * Metas secundárias do cartão de outro estado (divulgação progressiva).
 * Valores já formatados — não inventa números.
 */
export function htmlMetasSecundariasEstadoRegiao(
  itens: readonly { rotulo: string; valor: string }[],
): string {
  if (itens.length === 0) return "";
  const linhas = itens
    .map((i) => `<div><dt>${esc(i.rotulo)}</dt><dd>${esc(i.valor)}</dd></div>`)
    .join("");
  return (
    `<details class="pp-mais rp-mais">` +
    `<summary>Mais números</summary>` +
    `<dl class="pp-metas rp-metas">${linhas}</dl>` +
    `</details>`
  );
}

/**
 * Cartão de outro estado da mesma região: frota em destaque;
 * população / veículos por mil sob demanda.
 * `frotaFormatada` e metas já vêm formatadas.
 */
export function htmlCartaoOutroEstadoRegiao(
  e: Pick<OutroEstadoRegiao, "uf" | "nome" | "hash" | "hashComparar">,
  frotaFormatada: string,
  metasSecundarias: readonly { rotulo: string; valor: string }[] = [],
): string {
  const mais = htmlMetasSecundariasEstadoRegiao(metasSecundarias);
  return (
    `<li class="pp-item rp-ux">` +
    `<div class="pp-principal">` +
    `<a class="pp-nome" href="${esc(e.hash)}">${esc(e.nome)} <span class="pp-uf">${esc(e.uf)}</span></a>` +
    `<a class="pp-comparar" href="${esc(e.hashComparar)}">Comparar</a>` +
    `</div>` +
    `<p class="pp-frota-rotulo rp-metrica">Frota total <strong>${esc(frotaFormatada)}</strong></p>` +
    mais +
    `</li>`
  );
}

export interface LinhaTipo {
  coluna: string;
  rotulo: string;
  qtd: number;
  pct: number | null;
  pctBr: number | null;
}

/** Colunas ordenáveis da tabela Distribuição por tipo (#/regiao e #/estado). */
export type ColunaOrdemTiposLugar = "tipo" | "qtd" | "pct" | "pctBr" | "vsBr";

export type EstadoOrdemTiposLugar = {
  coluna: ColunaOrdemTiposLugar;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_TIPOS_LUGAR: {
  valor: ColunaOrdemTiposLugar;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "qtd", rotulo: "Quantidade", crescente: false },
  { valor: "pct", rotulo: "% da frota", crescente: false },
  { valor: "pctBr", rotulo: "% no Brasil", crescente: false },
  { valor: "vsBr", rotulo: "vs. Brasil", crescente: false },
  { valor: "tipo", rotulo: "Tipo (A–Z)", crescente: true },
];

/** Padrão da tabela: quantidade decrescente. */
export const ORDEM_PADRAO_TIPOS_LUGAR: EstadoOrdemTiposLugar = {
  coluna: "qtd",
  crescente: false,
};

export function ehColunaOrdemTiposLugar(v: string): v is ColunaOrdemTiposLugar {
  return ORDENS_TIPOS_LUGAR.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico: desc; Tipo: A–Z). */
export function direcaoInicialOrdemTiposLugar(
  coluna: ColunaOrdemTiposLugar,
): boolean {
  return ORDENS_TIPOS_LUGAR.find((o) => o.valor === coluna)?.crescente ?? false;
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemTiposLugar(
  atual: EstadoOrdemTiposLugar,
  clicada: ColunaOrdemTiposLugar,
): EstadoOrdemTiposLugar {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemTiposLugar(clicada),
  };
}

/**
 * Razão (pct do lugar) / (pct no Brasil); null se faltar dado ou pctBr ≤ 0.
 * Mesmo critério da coluna "vs. Brasil" na tabela.
 */
export function razaoVsBrasilTipo(l: LinhaTipo): number | null {
  if (l.pct === null || l.pctBr === null || l.pctBr <= 0) return null;
  return l.pct / l.pctBr;
}

/**
 * Ordena as linhas por qualquer coluna. Nulls ficam no fim.
 * Desempate: rótulo A–Z, depois coluna SENATRAN.
 */
export function ordenarLinhasTiposLugar(
  linhas: readonly LinhaTipo[],
  estado: EstadoOrdemTiposLugar,
): LinhaTipo[] {
  const { coluna, crescente } = estado;
  const valor = (l: LinhaTipo): number | string | null => {
    if (coluna === "tipo") return l.rotulo;
    if (coluna === "qtd") return l.qtd;
    if (coluna === "pct") return l.pct;
    if (coluna === "pctBr") return l.pctBr;
    return razaoVsBrasilTipo(l);
  };
  const desempate = (a: LinhaTipo, b: LinhaTipo) =>
    a.rotulo.localeCompare(b.rotulo, "pt-BR") ||
    a.coluna.localeCompare(b.coluna, "pt-BR");
  return [...linhas].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (typeof va === "string" && typeof vb === "string") {
      const c = va.localeCompare(vb, "pt-BR");
      return (crescente ? c : -c) || desempate(a, b);
    }
    const primario = crescente
      ? (va as number) - (vb as number)
      : (vb as number) - (va as number);
    return primario || desempate(a, b);
  });
}

/**
 * Distribuição por tipo (sem o total), sem ordenar —
 * use `ordenarLinhasTiposLugar` (padrão: quantidade desc).
 */
export function linhasDistribuicaoTipos(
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
    });
}

/** Distribuição por tipo (sem o total), ordenada pela quantidade. */
export function distribuicaoTipos(
  frota: Pick<Dados["frota"], "colunas">,
  tipos: { coluna: string; rotulo: string }[],
  lugar: AgregadoLugar,
  brasil: AgregadoLugar,
): LinhaTipo[] {
  return ordenarLinhasTiposLugar(
    linhasDistribuicaoTipos(frota, tipos, lugar, brasil),
    ORDEM_PADRAO_TIPOS_LUGAR,
  );
}

/** CSV da distribuição por tipo (respeita a ordem recebida). */
export function csvTiposLugar(linhas: readonly LinhaTipo[]): string {
  return gerarCsv(
    ["Tipo", "Quantidade", "% da frota", "% no Brasil", "vs. Brasil"],
    linhas.map((l) => [
      l.rotulo,
      l.qtd,
      numeroCsv(l.pct, 1),
      numeroCsv(l.pctBr, 1),
      numeroCsv(razaoVsBrasilTipo(l), 2),
    ]),
  );
}

/** Nome do arquivo CSV da tabela de tipos (estado ou região). */
export function nomeArquivoCsvTiposLugar(lugar: {
  tipo: "estado" | "regiao";
  chave: string;
}): string {
  if (lugar.tipo === "estado") {
    return `quantos-carros-${lugar.chave.toLowerCase()}-tipos.csv`;
  }
  return `quantos-carros-regiao-${lugar.chave}-tipos.csv`;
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

// ---------- Ordenação clicável: Top marcas / Top modelos ----------

export type DirecaoOrdemMmLugar = "asc" | "desc";

/**
 * Colunas clicáveis das tabelas Marcas/Modelos mais comuns em #/regiao e
 * #/estado. `nome` = Marca ou Modelo; `qtd` / `pct` / `vsBr` batem com a
 * linha da tabela/CSV.
 */
export type ColunaOrdemMmLugar = "nome" | "qtd" | "pct" | "vsBr";

export interface EstadoOrdemMmLugar {
  coluna: ColunaOrdemMmLugar;
  direcao: DirecaoOrdemMmLugar;
}

/** Padrão: mais veículos primeiro. */
export const ORDEM_MM_LUGAR_PADRAO: EstadoOrdemMmLugar = {
  coluna: "qtd",
  direcao: "desc",
};

export function ehColunaOrdemMmLugar(v: string): v is ColunaOrdemMmLugar {
  return v === "nome" || v === "qtd" || v === "pct" || v === "vsBr";
}

/** Texto → A–Z; numérico → maior → menor. */
export function direcaoPadraoColunaMmLugar(
  coluna: ColunaOrdemMmLugar,
): DirecaoOrdemMmLugar {
  return coluna === "nome" ? "asc" : "desc";
}

/**
 * Primeiro clique numa coluna usa a direção padrão; novo clique na mesma
 * inverte. Trocar de coluna reinicia na direção padrão.
 */
export function proximaOrdemMmLugar(
  atual: EstadoOrdemMmLugar,
  coluna: ColunaOrdemMmLugar,
): EstadoOrdemMmLugar {
  if (atual.coluna === coluna) {
    return {
      coluna,
      direcao: atual.direcao === "asc" ? "desc" : "asc",
    };
  }
  return { coluna, direcao: direcaoPadraoColunaMmLugar(coluna) };
}

/** Linha normalizada das tabelas Top marcas / Top modelos (e do CSV). */
export interface LinhaMmLugar {
  /** Id estável no índice MM (desempate). */
  id: number;
  nome: string;
  qtd: number;
  /** Participação na frota local, em %; null se total 0. */
  pct: number | null;
  /**
   * Razão participação local / participação no Brasil (`razaoParticipacao`);
   * null se faltar dado.
   */
  vsBr: number | null;
}

/**
 * Ordenação estável por coluna. Nulls (`pct`, `vsBr`) no fim. Empate: qtd
 * desc, depois id. Não muta a lista original.
 */
export function ordenarMmLugar(
  linhas: readonly LinhaMmLugar[],
  ordem: EstadoOrdemMmLugar,
): LinhaMmLugar[] {
  const fator = ordem.direcao === "asc" ? 1 : -1;
  const desempate = (a: LinhaMmLugar, b: LinhaMmLugar) =>
    b.qtd - a.qtd || a.id - b.id;
  return [...linhas].sort((a, b) => {
    if (ordem.coluna === "nome") {
      const c = a.nome.localeCompare(b.nome, "pt-BR");
      return fator * c || desempate(a, b);
    }
    const va = a[ordem.coluna];
    const vb = b[ordem.coluna];
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (va !== vb) return fator * ((va as number) - (vb as number));
    return desempate(a, b);
  });
}

/** Top marcas ou modelos do lugar (respeita a ordem recebida / ativa). */
export function csvMmLugar(
  tipo: "marca" | "modelo",
  itens: readonly Pick<LinhaMmLugar, "nome" | "qtd" | "pct" | "vsBr">[],
): string {
  const rotulo = tipo === "marca" ? "Marca" : "Modelo";
  return gerarCsv(
    [rotulo, "Quantidade", "% da frota", "vs. Brasil"],
    itens.map((l) => [
      l.nome,
      l.qtd,
      numeroCsv(l.pct, 1),
      numeroCsv(l.vsBr, 2),
    ]),
  );
}

/**
 * Nome do arquivo CSV de marcas/modelos (estado ou região).
 * Com `comModelo`, acrescenta `-com-modelo` (ex.: filtro `?com_modelo=1`).
 */
export function nomeArquivoCsvMmLugar(
  lugar: { tipo: "estado" | "regiao"; chave: string },
  tipo: "marca" | "modelo",
  opcoes: { comModelo?: boolean } = {},
): string {
  const mm = tipo === "marca" ? "marcas" : "modelos";
  const sufixo = opcoes.comModelo ? "-com-modelo" : "";
  if (lugar.tipo === "estado") {
    return `quantos-carros-${lugar.chave.toLowerCase()}-${mm}${sufixo}.csv`;
  }
  return `quantos-carros-regiao-${lugar.chave}-${mm}${sufixo}.csv`;
}
