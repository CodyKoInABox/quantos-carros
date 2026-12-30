/**
 * Ranking de estados: indicadores, filtro por região, ordenação e estado na URL.
 * Contas puras (sem DOM). Estilos em `ranking-territorio-moderno.css` e
 * `ranking-estados-ux-moderno.css`.
 */

import "./ranking-territorio-moderno.css";
import "./ranking-estados-ux-moderno.css";

import { normalizar } from "./busca";
import { hashCompararEstados } from "./comparar-mm-rotas";
import type { Dados } from "./dados";
import type { MetaDim, NacionalDim } from "./dados-dim";
import { decodificarDimensoes, idadeMediaAnos } from "./dim";
import type { MapaDim } from "./dim-mapa";
import type { NacionalHistorico } from "./historico";
import { esc } from "./html";
import {
  aplicarOrdEmParams,
  formatarOrdUrl,
  parseOrdUrl,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import {
  INDICADOR_DIESEL_PCT,
  INDICADOR_FLEX_PCT,
  INDICADOR_GASOLINA_PCT,
  INDICADOR_IDADE_MEDIA,
  INDICADORES,
  PRESETS_RANKING_MUNICIPIOS,
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
  aoMudarIndicador,
  aoMudarTipo,
  indicadoresParaTipo,
  infoIndicador,
  infoIndicadorEstado,
  reconciliarTipoIndicador,
  resolverTipoColuna,
  rotuloTipo,
  textoOrientacaoRanking,
} from "./ranking-municipios";
import type {
  CriterioOrientacaoRanking,
  IndicadorMunicipios,
  InfoIndicador,
  PresetRankingMunicipios,
} from "./ranking-municipios";
import {
  REGIOES,
  agregarLugar,
  coluna,
  crescimentoSerie,
  porMil,
  regiaoDaUf,
  regiaoPorSlug,
} from "./regiao-estado";
import { slugNome } from "./rotas";
import { slugTipo } from "./selecao";
import type { Tipo } from "./selecao";

export type IndicadorEstados = IndicadorMunicipios;
export type OrdemEstados = "desc" | "asc";

/**
 * Colunas clicáveis da tabela em `#/ranking/estados`.
 * `valor` = coluna do indicador ativo (Veículos, Por 1.000 hab., …).
 */
export type ColunaOrdemRankingEstados =
  "estado" | "valor" | "pctBrasil" | "populacao" | "municipios";

/** Ordenação padrão da tabela (`?ord=` omitido): indicador desc. */
export const ORD_RANKING_ESTADOS_PADRAO: EstadoOrdUrl<ColunaOrdemRankingEstados> =
  {
    coluna: "valor",
    direcao: "desc",
  };

const COLUNAS_ORD_RANKING_ESTADOS: readonly ColunaOrdemRankingEstados[] = [
  "estado",
  "valor",
  "pctBrasil",
  "populacao",
  "municipios",
];

export interface EstadoRankingEstados {
  indicador: IndicadorEstados;
  /**
   * Coluna SENATRAN (ex.: `"TOTAL"`, `"CAMINHAO"`). Padrão `"TOTAL"`.
   * Na URL: `&tipo=<slug>` em minúsculas (como no mapa); omitido quando TOTAL.
   */
  tipo: string;
  /** Slug da região ou null para todas. */
  regiao: string | null;
  /**
   * Direção da ordenação ativa.
   * Na URL canônica: `?ord=<coluna>` / `?ord=<coluna>-asc|desc` (omitido no
   * padrão). Legado ainda lido: `&ordem=asc|desc` e `&ordenar=<coluna>`.
   */
  ordem: OrdemEstados;
  /**
   * Coluna pela qual ordenar. Padrão: valor do indicador.
   * Na URL canônica: parte de `?ord=`; legado: `&ordenar=<coluna>`.
   */
  ordenarPor: ColunaOrdemRankingEstados;
  /**
   * Busca textual instantânea da tabela (`?q=`). Omitida na URL quando vazia
   * após trim.
   */
  q: string;
}

/** Limite da busca textual na URL (mesmo teto de destaques / ranking MM). */
export const MAX_BUSCA_RANKING_ESTADOS = 80;

/** Opções do seletor e direção padrão no 1º clique. */
export const ORDENS_RANKING_ESTADOS: {
  valor: ColunaOrdemRankingEstados;
  /** Rótulo fixo; a UI troca `valor` pelo rótulo dinâmico do indicador. */
  rotulo: string;
  /** Direção do primeiro clique (texto: A–Z; numérico: maior → menor). */
  ordem: OrdemEstados;
}[] = [
  { valor: "valor", rotulo: "Indicador", ordem: "desc" },
  { valor: "pctBrasil", rotulo: "% do Brasil", ordem: "desc" },
  { valor: "populacao", rotulo: "População", ordem: "desc" },
  { valor: "municipios", rotulo: "Municípios", ordem: "desc" },
  { valor: "estado", rotulo: "Estado (A–Z)", ordem: "asc" },
];

export function ehColunaOrdemRankingEstados(
  v: string,
): v is ColunaOrdemRankingEstados {
  return ORDENS_RANKING_ESTADOS.some((o) => o.valor === v);
}

/**
 * Direção do primeiro clique (numérico: desc; Estado: A–Z).
 * Em `idade-media`, a coluna do indicador começa pela frota mais nova (asc).
 */
export function direcaoPadraoColunaRankingEstados(
  coluna: ColunaOrdemRankingEstados,
  indicador?: IndicadorEstados,
): OrdemEstados {
  if (coluna === "valor" && indicador === "idade-media") return "asc";
  return (
    ORDENS_RANKING_ESTADOS.find((o) => o.valor === coluna)?.ordem ?? "desc"
  );
}

/** Ordenação omitida na URL: valor desc, exceto idade média (valor asc). */
export function ordPadraoRankingEstados(
  indicador: IndicadorEstados,
): EstadoOrdUrl<ColunaOrdemRankingEstados> {
  if (indicador === "idade-media") {
    return { coluna: "valor", direcao: "asc" };
  }
  return ORD_RANKING_ESTADOS_PADRAO;
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte. Trocar de coluna reinicia.
 */
export function proximaOrdemRankingEstados(
  atual: Pick<EstadoRankingEstados, "ordenarPor" | "ordem"> & {
    indicador?: IndicadorEstados;
  },
  clicada: ColunaOrdemRankingEstados,
): Pick<EstadoRankingEstados, "ordenarPor" | "ordem"> {
  if (atual.ordenarPor === clicada) {
    return {
      ordenarPor: clicada,
      ordem: atual.ordem === "asc" ? "desc" : "asc",
    };
  }
  return {
    ordenarPor: clicada,
    ordem: direcaoPadraoColunaRankingEstados(clicada, atual.indicador),
  };
}

export {
  INDICADOR_DIESEL_PCT,
  INDICADOR_FLEX_PCT,
  INDICADOR_GASOLINA_PCT,
  INDICADOR_IDADE_MEDIA,
  INDICADORES,
  SLUGS_DIESEL,
  SLUGS_ELETRICOS,
  SLUGS_FLEX,
  SLUGS_GASOLINA,
  aoMudarIndicador,
  aoMudarTipo,
  indicadoresParaTipo,
  infoIndicador,
  infoIndicadorEstado,
  reconciliarTipoIndicador,
  resolverTipoColuna,
  rotuloTipo,
};

/**
 * Indicadores do select em `#/ranking/estados`.
 * Inclui `idade-media` (só estados; fora de `INDICADORES` municipais).
 * `diesel-pct`, `flex-pct` e `gasolina-pct` já vêm de `INDICADORES`
 * (municípios + estados).
 */
export function indicadoresParaTipoEstados(
  tipo: string,
  tipos: readonly Tipo[] = [],
): InfoIndicador[] {
  const base = indicadoresParaTipo(tipo, tipos);
  if (tipo !== "TOTAL") return base;
  return [...base, INDICADOR_IDADE_MEDIA];
}

export type { PresetRankingMunicipios };

/**
 * Mesmos atalhos do ranking de municípios (id/rótulo/indicador/tipo/ordem).
 * Reexport — sem duplicar a lista; `pop` do preset é ignorado nos estados.
 */
export const PRESETS_RANKING_ESTADOS: readonly PresetRankingMunicipios[] =
  PRESETS_RANKING_MUNICIPIOS;

export const FILTROS_REGIAO: readonly {
  slug: string | null;
  rotulo: string;
}[] = [
  { slug: null, rotulo: "Todas as regiões" },
  ...REGIOES.map((r) => ({ slug: r.slug, rotulo: r.nome })),
];

export const ESTADO_PADRAO: EstadoRankingEstados = {
  indicador: "total",
  tipo: "TOTAL",
  regiao: null,
  ordem: "desc",
  ordenarPor: "valor",
  q: "",
};

/**
 * Id do preset que casa com `indicador`, `tipo` e `ordem` do estado (na
 * coluna do indicador), ou `null` se a combinação for customizada.
 * Ignora `regiao`. Exige `ordenarPor === "valor"`.
 */
export function presetRankingEstadosAtivo(
  estado: EstadoRankingEstados,
): string | null {
  if (estado.ordenarPor !== "valor") return null;
  const { tipo, indicador } = reconciliarTipoIndicador(
    estado.tipo,
    estado.indicador,
  );
  for (const p of PRESETS_RANKING_ESTADOS) {
    // Presets de municípios usam {coluna, crescente}; estados só têm direção
    // do indicador — casa quando a coluna é o valor e a direção coincide.
    const dirPreset: OrdemEstados = p.ordem.crescente ? "asc" : "desc";
    if (
      p.indicador === indicador &&
      p.tipo === tipo &&
      p.ordem.coluna === "valor" &&
      dirPreset === estado.ordem
    ) {
      return p.id;
    }
  }
  return null;
}

/**
 * Aplica o preset mantendo a região e a busca (`q`). Só altera `indicador`,
 * `tipo`, `ordem` e volta `ordenarPor` ao valor do indicador (`pop` do
 * preset de municípios não se aplica aos estados).
 */
export function aplicarPresetRankingEstados(
  estado: EstadoRankingEstados,
  preset: PresetRankingMunicipios,
): EstadoRankingEstados {
  const { tipo, indicador } = reconciliarTipoIndicador(
    preset.tipo,
    preset.indicador,
  );
  return {
    ...estado,
    indicador,
    tipo,
    // Presets de municípios usam {coluna, crescente}; estados guardam só a direção.
    ordem: preset.ordem.crescente ? "asc" : "desc",
    ordenarPor: "valor",
  };
}

export function infoIndicadorEstados(
  estado: Pick<EstadoRankingEstados, "indicador" | "tipo">,
  tipos: readonly Tipo[] = [],
): InfoIndicador {
  return infoIndicadorEstado(estado, tipos);
}

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * O hash é a aba Estados do ranking? Aceita "#/ranking/estados" e
 * "#/rankings/estados". Ignora query (`?regiao=`, `?q=`, …).
 */
export function ehRotaRankingEstados(hash: string): boolean {
  return /^#\/rankings?\/estados\/?$/i.test(partesHash(hash)[0]);
}

/** Lê o estado da aba Estados a partir do hash; valores inválidos voltam ao padrão. */
export function lerEstadoRankingEstados(
  hash: string,
  tipos?: readonly Tipo[],
): EstadoRankingEstados {
  const e: EstadoRankingEstados = { ...ESTADO_PADRAO };
  if (!ehRotaRankingEstados(hash)) return e;
  const p = new URLSearchParams(partesHash(hash)[1]);
  const ind = p.get("indicador");
  let indicador: IndicadorEstados = ESTADO_PADRAO.indicador;
  if (
    ind === "tipo-pct" ||
    ind === "idade-media" ||
    INDICADORES.some((i) => i.chave === ind)
  ) {
    indicador = ind as IndicadorEstados;
  }
  const tipo = resolverTipoColuna(p.get("tipo"), tipos);
  Object.assign(e, reconciliarTipoIndicador(tipo, indicador));
  const reg = p.get("regiao")?.toLowerCase() ?? "";
  const r = reg ? regiaoPorSlug(reg) : null;
  if (r) e.regiao = r.slug;
  const padraoOrd = ordPadraoRankingEstados(e.indicador);
  const direcaoPadrao = (col: ColunaOrdemRankingEstados) =>
    direcaoPadraoColunaRankingEstados(col, e.indicador);
  const ordRaw = p.get("ord");
  if (ordRaw !== null && ordRaw.trim() !== "") {
    // Canônico: `?ord=coluna` / `?ord=coluna-asc|desc`.
    const lido = parseOrdUrl(
      ordRaw,
      COLUNAS_ORD_RANKING_ESTADOS,
      padraoOrd,
      direcaoPadrao,
    );
    e.ordenarPor = lido.coluna;
    e.ordem = lido.direcao;
  } else {
    // Legado: `?ordenar=<coluna>` + `?ordem=asc|desc`.
    const ordenar = p.get("ordenar") ?? "";
    const ordem = p.get("ordem");
    if (
      ehColunaOrdemRankingEstados(ordenar) ||
      ordem === "asc" ||
      ordem === "desc"
    ) {
      if (ehColunaOrdemRankingEstados(ordenar)) e.ordenarPor = ordenar;
      if (ordem === "asc" || ordem === "desc") {
        e.ordem = ordem;
      } else if (e.ordenarPor !== padraoOrd.coluna) {
        e.ordem = direcaoPadrao(e.ordenarPor);
      }
    } else {
      // Sem `ord`/`ordem`/`ordenar`: padrão do indicador (idade-media → asc).
      e.ordenarPor = padraoOrd.coluna;
      e.ordem = padraoOrd.direcao;
    }
  }
  e.q = (p.get("q") ?? "").trim().slice(0, MAX_BUSCA_RANKING_ESTADOS);
  return e;
}

/** Hash da aba Estados; só escreve o que difere do padrão (`?ord=` omitido). */
export function hashRankingEstados(e: EstadoRankingEstados): string {
  const { tipo, indicador } = reconciliarTipoIndicador(e.tipo, e.indicador);
  const ordenarPor = ehColunaOrdemRankingEstados(e.ordenarPor)
    ? e.ordenarPor
    : ESTADO_PADRAO.ordenarPor;
  const p = new URLSearchParams();
  if (tipo !== ESTADO_PADRAO.tipo) p.set("tipo", slugTipo(tipo));
  if (indicador !== ESTADO_PADRAO.indicador) p.set("indicador", indicador);
  if (e.regiao) p.set("regiao", e.regiao);
  const padraoOrd = ordPadraoRankingEstados(indicador);
  aplicarOrdEmParams(
    p,
    formatarOrdUrl({ coluna: ordenarPor, direcao: e.ordem }, padraoOrd, (col) =>
      direcaoPadraoColunaRankingEstados(col, indicador),
    ),
  );
  const busca = e.q.trim().slice(0, MAX_BUSCA_RANKING_ESTADOS);
  if (busca) p.set("q", busca);
  const qs = p.toString().replace(/\+/g, "%20");
  return "#/ranking/estados" + (qs ? "?" + qs : "");
}

/**
 * Atualiza o hash de `#/ranking/estados` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 */
export function sincronizarUrlRankingEstados(
  e: EstadoRankingEstados,
  deps: {
    hashAtual: string;
    replaceState: (data: unknown, unused: string, url: string) => void;
  } = {
    hashAtual: typeof location !== "undefined" ? location.hash : "",
    replaceState: (data, unused, url) => {
      history.replaceState(data, unused, url);
    },
  },
): string {
  const novo = hashRankingEstados(e);
  if (novo !== deps.hashAtual) deps.replaceState(null, "", novo);
  return novo;
}

/**
 * Hash do ranking de estados filtrado por tipo SENATRAN e, opcionalmente, região.
 * Usa o critério padrão (`indicador: "total"`, valor desc).
 */
export function hrefRankingEstadosTipoVeiculo(
  coluna: string,
  regiao?: string,
): string {
  return hashRankingEstados({
    ...ESTADO_PADRAO,
    tipo: coluna,
    regiao: regiao ?? null,
  });
}

export interface LinhaRankingEstado {
  uf: string;
  nome: string;
  regiaoSlug: string;
  regiao: string;
  populacao: number;
  municipios: number;
  total: number;
  /** Participação na frota do Brasil (%). */
  pctBrasil: number | null;
  /** Valor do indicador; null quando não pode ser calculado. */
  valor: number | null;
  /**
   * Posição no ranking completo (1-based). Mantida ao filtrar por busca —
   * a linha filtrada continua mostrando o `#N` real.
   */
  posicao: number;
}

export interface ExtrasRankingEstados {
  /** Série histórica nacional, só para o indicador de crescimento. */
  nacional?: NacionalHistorico | null;
  /** Combustível por município e slugs (`eletricos`, `eletricos-pct`, `diesel-pct`, `flex-pct`, `gasolina-pct`). */
  combustivel?: { mapa: MapaDim; categorias: readonly string[] } | null;
  /** Meta + agregados nacionais de dimensões (`idade-media`). */
  idade?: { meta: MetaDim; nacional: NacionalDim } | null;
}

/** Participação (%) de elétricos e híbridos na frota de cada UF. */
export function eletricosPorUf(
  dados: Pick<Dados, "municipios">,
  mapa: MapaDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_ELETRICOS.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria de elétricos e híbridos encontrada");
  const soma = new Map<string, { total: number; eletricos: number }>();
  mapa.municipios.forEach((codigo, i) => {
    const uf = dados.municipios[String(codigo)]?.uf;
    if (!uf) return;
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const eletricos = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    const cur = soma.get(uf) ?? { total: 0, eletricos: 0 };
    cur.total += total;
    cur.eletricos += eletricos;
    soma.set(uf, cur);
  });
  const out = new Map<string, number | null>();
  for (const [uf, s] of soma)
    out.set(uf, s.total > 0 ? (s.eletricos / s.total) * 100 : null);
  return out;
}

/**
 * Idade média da frota (anos) por UF — mesma fórmula de
 * `#/brasil/ano-fabricacao` e `#/estado/<UF>/ano-fabricacao`
 * (`idadeMediaAnos` + ano de `dim/meta.json`).
 */
export function idadeMediaPorUf(
  nacional: NacionalDim,
  meta: MetaDim,
): Map<string, number | null> {
  const anoRef = Number(meta.mes.slice(0, 4));
  const out = new Map<string, number | null>();
  for (const [uf, bruto] of Object.entries(nacional.ufs)) {
    const dims = decodificarDimensoes(meta, bruto);
    out.set(uf, idadeMediaAnos(dims?.anos.ano_fabricacao, anoRef));
  }
  return out;
}

/**
 * Participação (%) de veículos a diesel na frota de cada UF — mesma conta
 * de `/rankings/estados-proporcao-diesel/` (`SLUGS_DIESEL` / slug `diesel`
 * sobre `dim/nacional.json` → `ufs[uf].combustivel`). Mantida para
 * validação / SEO estático; o ranking interativo agrega o mapa municipal.
 */
export function dieselPctPorUf(
  nacional: NacionalDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_DIESEL.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria diesel encontrada (slug diesel)");
  const out = new Map<string, number | null>();
  for (const [uf, bruto] of Object.entries(nacional.ufs)) {
    const combustivel = bruto.combustivel;
    if (!Array.isArray(combustivel) || combustivel.length === 0) {
      out.set(uf, null);
      continue;
    }
    const diesel = indices.reduce((a, i) => a + (combustivel[i] ?? 0), 0);
    const total = combustivel.reduce((a, v) => a + (Number(v) || 0), 0);
    out.set(uf, total > 0 ? (diesel / total) * 100 : null);
  }
  return out;
}

/**
 * Participação (%) de veículos a diesel na frota de cada UF, agregando
 * `dim/mapa/combustivel.json` por município (mesmo critério do ranking de
 * municípios e de `eletricosPorUf`).
 */
export function dieselPorUf(
  dados: Pick<Dados, "municipios">,
  mapa: MapaDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_DIESEL.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria diesel encontrada (slug diesel)");
  const soma = new Map<string, { total: number; diesel: number }>();
  mapa.municipios.forEach((codigo, i) => {
    const uf = dados.municipios[String(codigo)]?.uf;
    if (!uf) return;
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const diesel = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    const cur = soma.get(uf) ?? { total: 0, diesel: 0 };
    cur.total += total;
    cur.diesel += diesel;
    soma.set(uf, cur);
  });
  const out = new Map<string, number | null>();
  for (const [uf, s] of soma)
    out.set(uf, s.total > 0 ? (s.diesel / s.total) * 100 : null);
  return out;
}

/**
 * Participação (%) de veículos flex na frota de cada UF — mesma conta de
 * `/rankings/estados-proporcao-flex/` (`SLUGS_FLEX` / slug `alcool-gasolina`
 * sobre `dim/nacional.json` → `ufs[uf].combustivel`). Mantida para
 * validação / SEO estático; o ranking interativo agrega o mapa municipal.
 */
export function flexPctPorUf(
  nacional: NacionalDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_FLEX.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria flex encontrada (slug alcool-gasolina)");
  const out = new Map<string, number | null>();
  for (const [uf, bruto] of Object.entries(nacional.ufs)) {
    const combustivel = bruto.combustivel;
    if (!Array.isArray(combustivel) || combustivel.length === 0) {
      out.set(uf, null);
      continue;
    }
    const flex = indices.reduce((a, i) => a + (combustivel[i] ?? 0), 0);
    const total = combustivel.reduce((a, v) => a + (Number(v) || 0), 0);
    out.set(uf, total > 0 ? (flex / total) * 100 : null);
  }
  return out;
}

/**
 * Participação (%) de veículos flex na frota de cada UF, agregando
 * `dim/mapa/combustivel.json` por município (mesmo critério do ranking de
 * municípios e de `dieselPorUf`).
 */
export function flexPorUf(
  dados: Pick<Dados, "municipios">,
  mapa: MapaDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_FLEX.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria flex encontrada (slug alcool-gasolina)");
  const soma = new Map<string, { total: number; flex: number }>();
  mapa.municipios.forEach((codigo, i) => {
    const uf = dados.municipios[String(codigo)]?.uf;
    if (!uf) return;
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const flex = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    const cur = soma.get(uf) ?? { total: 0, flex: 0 };
    cur.total += total;
    cur.flex += flex;
    soma.set(uf, cur);
  });
  const out = new Map<string, number | null>();
  for (const [uf, s] of soma)
    out.set(uf, s.total > 0 ? (s.flex / s.total) * 100 : null);
  return out;
}

/**
 * Participação (%) de veículos a gasolina pura na frota de cada UF — mesma
 * conta de `/rankings/estados-proporcao-gasolina/` (`SLUGS_GASOLINA` / slug
 * `gasolina` sobre `dim/nacional.json` → `ufs[uf].combustivel`). Flex
 * (`alcool-gasolina`) e misturas ficam de fora. Mantida para validação /
 * SEO estático; o ranking interativo agrega o mapa municipal.
 */
export function gasolinaPctPorUf(
  nacional: NacionalDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_GASOLINA.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria gasolina encontrada (slug gasolina)");
  const out = new Map<string, number | null>();
  for (const [uf, bruto] of Object.entries(nacional.ufs)) {
    const combustivel = bruto.combustivel;
    if (!Array.isArray(combustivel) || combustivel.length === 0) {
      out.set(uf, null);
      continue;
    }
    const gasolina = indices.reduce((a, i) => a + (combustivel[i] ?? 0), 0);
    const total = combustivel.reduce((a, v) => a + (Number(v) || 0), 0);
    out.set(uf, total > 0 ? (gasolina / total) * 100 : null);
  }
  return out;
}

/**
 * Participação (%) de veículos a gasolina pura na frota de cada UF,
 * agregando `dim/mapa/combustivel.json` por município (mesmo critério do
 * ranking de municípios e de `flexPorUf`). Flex (`alcool-gasolina`) e
 * misturas ficam de fora.
 */
export function gasolinaPorUf(
  dados: Pick<Dados, "municipios">,
  mapa: MapaDim,
  categorias: readonly string[],
): Map<string, number | null> {
  const indices = SLUGS_GASOLINA.map((s) => categorias.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0)
    throw new Error("Nenhuma categoria gasolina encontrada (slug gasolina)");
  const soma = new Map<string, { total: number; gasolina: number }>();
  mapa.municipios.forEach((codigo, i) => {
    const uf = dados.municipios[String(codigo)]?.uf;
    if (!uf) return;
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const gasolina = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    const cur = soma.get(uf) ?? { total: 0, gasolina: 0 };
    cur.total += total;
    cur.gasolina += gasolina;
    soma.set(uf, cur);
  });
  const out = new Map<string, number | null>();
  for (const [uf, s] of soma)
    out.set(uf, s.total > 0 ? (s.gasolina / s.total) * 100 : null);
  return out;
}

function valoresDoIndicador(
  dados: Dados,
  indicador: IndicadorEstados,
  tipo: string,
  extras: ExtrasRankingEstados,
): (uf: string) => number | null {
  const colunaTipo = tipo === "TOTAL" ? "TOTAL" : tipo;
  switch (indicador) {
    case "total":
      return (uf) => {
        const a = agregarLugar(dados, [uf]);
        return colunaTipo === "TOTAL"
          ? a.total
          : coluna(dados.frota, a, colunaTipo);
      };
    case "por-mil":
      return (uf) => {
        const a = agregarLugar(dados, [uf]);
        const v =
          colunaTipo === "TOTAL" ? a.total : coluna(dados.frota, a, colunaTipo);
        return porMil(v, a.populacao);
      };
    case "tipo-pct":
      return (uf) => {
        const a = agregarLugar(dados, [uf]);
        if (a.total <= 0) return null;
        return (coluna(dados.frota, a, colunaTipo) / a.total) * 100;
      };
    case "automoveis-por-mil":
      return (uf) => {
        const a = agregarLugar(dados, [uf]);
        return porMil(coluna(dados.frota, a, "AUTOMOVEL"), a.populacao);
      };
    case "motocicletas-por-mil":
      return (uf) => {
        const a = agregarLugar(dados, [uf]);
        return porMil(coluna(dados.frota, a, "MOTOCICLETA"), a.populacao);
      };
    case "motos-pct":
      return (uf) => {
        const a = agregarLugar(dados, [uf]);
        if (a.total <= 0) return null;
        return (coluna(dados.frota, a, "MOTOCICLETA") / a.total) * 100;
      };
    case "crescimento": {
      if (!extras.nacional)
        throw new Error("Série histórica nacional não carregada");
      const series = extras.nacional.series;
      return (uf) => crescimentoSerie(series[uf]?.TOTAL);
    }
    case "eletricos":
    case "eletricos-pct": {
      if (!extras.combustivel) throw new Error("Combustível não carregado");
      const m = eletricosPorUf(
        dados,
        extras.combustivel.mapa,
        extras.combustivel.categorias,
      );
      return (uf) => m.get(uf) ?? null;
    }
    case "idade-media": {
      if (!extras.idade) throw new Error("Dimensões nacionais não carregadas");
      const m = idadeMediaPorUf(extras.idade.nacional, extras.idade.meta);
      return (uf) => m.get(uf) ?? null;
    }
    case "diesel-pct": {
      if (!extras.combustivel) throw new Error("Combustível não carregado");
      const m = dieselPorUf(
        dados,
        extras.combustivel.mapa,
        extras.combustivel.categorias,
      );
      return (uf) => m.get(uf) ?? null;
    }
    case "flex-pct": {
      if (!extras.combustivel) throw new Error("Combustível não carregado");
      const m = flexPorUf(
        dados,
        extras.combustivel.mapa,
        extras.combustivel.categorias,
      );
      return (uf) => m.get(uf) ?? null;
    }
    case "gasolina-pct": {
      if (!extras.combustivel) throw new Error("Combustível não carregado");
      const m = gasolinaPorUf(
        dados,
        extras.combustivel.mapa,
        extras.combustivel.categorias,
      );
      return (uf) => m.get(uf) ?? null;
    }
  }
}

/**
 * Totais do recorte filtrado (UFs visíveis na tabela).
 * `porMil` é a taxa agregada real (soma / soma), nunca a média das taxas
 * individuais. `pctFrotaBrasil` só quando o recorte tem menos de 27 UFs.
 */
export interface ResumoRecorteEstados {
  estados: number;
  populacao: number;
  frotaTotal: number;
  frotaTipo: number;
  porMil: number | null;
  pctFrota: number | null;
  pctFrotaBrasil: number | null;
}

const TOTAL_UFS_BRASIL = 27;

/** Soma frota, população e taxas do recorte filtrado de estados. */
export function resumirLinhasEstados(
  linhas: readonly LinhaRankingEstado[],
  dados: Dados,
  tipoColuna: string,
): ResumoRecorteEstados {
  let populacao = 0;
  let frotaTotal = 0;
  for (const l of linhas) {
    if (l.populacao > 0) populacao += l.populacao;
    frotaTotal += l.total;
  }
  let frotaTipo = frotaTotal;
  if (tipoColuna !== "TOTAL" && linhas.length > 0) {
    const agregado = agregarLugar(
      dados,
      linhas.map((l) => l.uf),
    );
    frotaTipo = coluna(dados.frota, agregado, tipoColuna);
  }
  const porMil = populacao > 0 ? (frotaTipo / populacao) * 1000 : null;
  const pctFrota =
    tipoColuna !== "TOTAL" && frotaTotal > 0
      ? (frotaTipo / frotaTotal) * 100
      : null;
  let pctFrotaBrasil: number | null = null;
  if (linhas.length > 0 && linhas.length < TOTAL_UFS_BRASIL) {
    const brasil = agregarLugar(dados, null);
    if (brasil.total > 0) pctFrotaBrasil = (frotaTotal / brasil.total) * 100;
  }
  return {
    estados: linhas.length,
    populacao,
    frotaTotal,
    frotaTipo,
    porMil,
    pctFrota,
    pctFrotaBrasil,
  };
}

export interface ResultadoRankingEstados {
  /** Linhas com valor, já filtradas e ordenadas. */
  linhas: LinhaRankingEstado[];
  /** Estados que passaram no filtro mas não têm valor para o indicador. */
  semValor: LinhaRankingEstado[];
}

/**
 * Filtra linhas já ranqueadas sem reordenar nem renumerar `posicao`.
 * A consulta casa com o nome (ex.: "santa catarina") e/ou a UF (ex.: "SC");
 * com mais de um termo, cada token precisa aparecer em nome+UF
 * (ex.: "rio grande sul" acha Rio Grande do Sul).
 */
export function filtrarLinhasRankingEstados(
  linhas: readonly LinhaRankingEstado[],
  consulta: string = "",
): LinhaRankingEstado[] {
  const q = normalizar(consulta);
  if (!q) return [...linhas];
  const tokens = q.split(" ").filter(Boolean);
  return linhas.filter((l) => {
    const alvo = normalizar(l.nome + " " + l.uf);
    if (alvo.includes(q)) return true;
    return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
  });
}

/**
 * Atalho Comparar top 2/3 estados na ordem já recebida (filtro `?q=` +
 * ordenação `aria-sort`). Precisa de pelo menos 2 UFs; com 0 ou 1 devolve
 * `null` (ocultar o link).
 */
export function atalhoCompararTopEstadosRanking(
  linhas: readonly Pick<LinhaRankingEstado, "uf">[],
): { href: string; rotulo: string } | null {
  const ufs: string[] = [];
  for (const l of linhas) {
    const uf = l.uf.trim().toUpperCase();
    if (!uf || ufs.includes(uf)) continue;
    ufs.push(uf);
    if (ufs.length >= 3) break;
  }
  if (ufs.length < 2) return null;
  return {
    href: hashCompararEstados(ufs),
    rotulo: rotuloCompararTopEstadosRanking(ufs.length),
  };
}

/** Rótulo: "Comparar top 3 estados" ou "Comparar top 2 estados". */
export function rotuloCompararTopEstadosRanking(n: number): string {
  return n >= 3 ? "Comparar top 3 estados" : "Comparar top 2 estados";
}

/** Mínimo de UFs distintas no recorte para o duelo fazer sentido. */
export const MIN_UFS_DUELO_ESTADOS = 2;

function clamparRngDueloEstados(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceDueloEstados(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngDueloEstados(rng) * n));
}

/**
 * UFs distintas do recorte (trim + maiúsculas), ordem preservada.
 * Ignora siglas vazias e duplicatas.
 */
export function ufsDistintasRankingEstados(
  linhas: readonly Pick<LinhaRankingEstado, "uf">[],
): string[] {
  const ufs: string[] = [];
  for (const l of linhas) {
    const uf = l.uf.trim().toUpperCase();
    if (!uf || ufs.includes(uf)) continue;
    ufs.push(uf);
  }
  return ufs;
}

/**
 * Sorteia 2 UFs distintas do recorte/região/busca atual e devolve
 * `#/comparar/estados?itens=<UF1>,<UF2>` (mesmo formato de Comparar top 3).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se houver menos de {@link MIN_UFS_DUELO_ESTADOS} UFs distintas.
 */
export function sortearDueloEstados(
  linhas: readonly Pick<LinhaRankingEstado, "uf">[],
  rng: () => number = Math.random,
): string | null {
  const ufs = ufsDistintasRankingEstados(linhas);
  if (ufs.length < MIN_UFS_DUELO_ESTADOS) return null;

  const i = escolherIndiceDueloEstados(ufs.length, rng);
  const primeira = ufs[i]!;
  const resto = ufs.filter((_, j) => j !== i);
  const j = escolherIndiceDueloEstados(resto.length, rng);
  const segunda = resto[j];
  if (!segunda) return null;

  return hashCompararEstados([primeira, segunda]);
}

/** Só exibe o atalho quando há pelo menos 2 UFs distintas no recorte. */
export function temUfsParaDueloEstados(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_UFS_DUELO_ESTADOS;
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Estado aleatório).
 * Devolve string vazia se houver menos de 2 UFs distintas no recorte.
 * Inclui `data-sortear-duelo` para o atalho de teclado <kbd>s</kbd>.
 */
export function botaoSortearDueloEstados(
  linhas: readonly Pick<LinhaRankingEstado, "uf">[],
): string {
  const ufs = ufsDistintasRankingEstados(linhas);
  if (!temUfsParaDueloEstados(ufs.length)) return "";
  return (
    `<button type="button" class="copiar-link" data-re-sortear-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear dois estados distintos deste recorte para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre dois estados")}">Sortear duelo</button>`
  );
}

/**
 * Contagem ao vivo do ranking de estados.
 * Com filtro ativo: `"Mostrando X de Y estados"`; sem matches: mensagem clara;
 * sem filtro: `"Y estados"` / `"1 estado"`.
 */
export function textoContagemRankingEstados(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhum estado corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "estado" : "estados";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return n(total) + (total === 1 ? " estado" : " estados");
}

/** Monta o ranking das UFs para o estado escolhido. */
export function montarRankingEstados(
  dados: Dados,
  estado: EstadoRankingEstados,
  extras: ExtrasRankingEstados = {},
): ResultadoRankingEstados {
  const { tipo, indicador } = reconciliarTipoIndicador(
    estado.tipo,
    estado.indicador,
  );
  const valor = valoresDoIndicador(dados, indicador, tipo, extras);
  const brasil = agregarLugar(dados, null);
  const regiao = estado.regiao ? regiaoPorSlug(estado.regiao) : null;
  const ufs = regiao ? regiao.ufs : Object.keys(dados.meta.ufs);
  const linhas: LinhaRankingEstado[] = [];
  const semValor: LinhaRankingEstado[] = [];
  for (const uf of ufs) {
    const nome = dados.meta.ufs[uf];
    if (!nome) continue;
    const a = agregarLugar(dados, [uf]);
    const reg = regiaoDaUf(uf);
    const l: LinhaRankingEstado = {
      uf,
      nome,
      regiaoSlug: reg?.slug ?? "",
      regiao: reg?.nome ?? "",
      populacao: a.populacao,
      municipios: a.municipios,
      total: a.total,
      pctBrasil: brasil.total > 0 ? (a.total / brasil.total) * 100 : null,
      valor: valor(uf),
      posicao: 0,
    };
    (l.valor === null ? semValor : linhas).push(l);
  }
  linhas.sort(compararLinhasRankingEstados(estado));
  linhas.forEach((l, i) => {
    l.posicao = i + 1;
  });
  semValor.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  return { linhas, semValor };
}

/**
 * Comparador estável por coluna. Nulls (`pctBrasil`) no fim.
 * Desempate: nome A–Z, depois UF.
 */
export function compararLinhasRankingEstados(
  estado: Pick<EstadoRankingEstados, "ordenarPor" | "ordem">,
): (a: LinhaRankingEstado, b: LinhaRankingEstado) => number {
  const coluna = ehColunaOrdemRankingEstados(estado.ordenarPor)
    ? estado.ordenarPor
    : "valor";
  const crescente = estado.ordem === "asc";
  const fator = crescente ? 1 : -1;
  const desempate = (a: LinhaRankingEstado, b: LinhaRankingEstado) =>
    a.nome.localeCompare(b.nome, "pt-BR") || a.uf.localeCompare(b.uf, "pt-BR");
  return (a, b) => {
    if (coluna === "estado") {
      const c = a.nome.localeCompare(b.nome, "pt-BR");
      return fator * c || a.uf.localeCompare(b.uf, "pt-BR");
    }
    let va: number | null;
    let vb: number | null;
    if (coluna === "pctBrasil") {
      va = a.pctBrasil;
      vb = b.pctBrasil;
    } else if (coluna === "populacao") {
      va = a.populacao;
      vb = b.populacao;
    } else if (coluna === "municipios") {
      va = a.municipios;
      vb = b.municipios;
    } else {
      va = a.valor;
      vb = b.valor;
    }
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (va !== vb) return fator * ((va as number) - (vb as number));
    return desempate(a, b);
  };
}

/**
 * Slug seguro/curto da busca textual para nomes de arquivo CSV.
 * Vazio quando a consulta está em branco. Ex.: `"São Paulo"` → `"sao-paulo"`.
 */
export function slugBuscaRankingEstados(consulta: string, maxLen = 40): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/**
 * Critério da orientação "Agora: …" a partir do estado do ranking de
 * estados. `asc` só quando a coluna do indicador está crescente
 * (`ord=valor-asc`).
 */
export function criterioOrientacaoEstados(
  e: Pick<
    EstadoRankingEstados,
    "indicador" | "tipo" | "ordem" | "ordenarPor" | "regiao"
  >,
): CriterioOrientacaoRanking {
  return {
    indicador: e.indicador,
    tipo: e.tipo,
    asc: e.ordenarPor === "valor" && e.ordem === "asc",
    regiao: e.regiao,
  };
}

/** Texto "Agora: …" das abas Estados, fiel ao critério ativo. */
export function textoOrientacaoEstados(
  e: Pick<
    EstadoRankingEstados,
    "indicador" | "tipo" | "ordem" | "ordenarPor" | "regiao"
  >,
): string {
  return textoOrientacaoRanking("estados", criterioOrientacaoEstados(e));
}
