/**
 * Estado, URL, critérios e cálculos puros de `#/pesquisa`.
 * Não inventa cruzamentos entre planilhas SENATRAN distintas.
 */

import { gerarCsv, numeroCsv } from "./csv";
import type { Dados, Frota, Municipios } from "./dados";
import {
  lerSequencias,
  lerDensa,
  soma,
  type CategoriaDim,
  type MetaDim,
  type NacionalDim,
  type UfDim,
} from "./dim";
import type { MapaDim } from "./dim-mapa";
import { valoresDaCategoria, totaisDaDimensao } from "./dim-mapa";
import type { ArquivoMarca, IndiceMM, ModeloDaMarca } from "./mm";
import { somarCidades, type Geografia } from "./mm-geo-base";
import { eModeloSemInformacao } from "./dados-mm";
import { REGIOES, regiaoDaUf, regiaoPorSlug } from "./regiao-estado-base";
import { pctDaFrota, porMilHabitantes, slugTipo } from "./selecao";
import type { FaixaAnoParser, FiltrosParser } from "./pesquisa-parser";
import { HASH_PESQUISA } from "./rotas";

/** Ponte Pesquisa → Mapa (`#/`); reexportada para consumidores legados. */
export {
  buscaMapaDaPesquisa,
  hashMapaDaPesquisa,
  ponteMapaDaPesquisa,
} from "./ponte-mapa";

export type FaixaAno = FaixaAnoParser;
export { HASH_PESQUISA };

export type LocalPesquisa =
  | { tipo: "brasil" }
  | { tipo: "regiao"; slug: string }
  | { tipo: "uf"; uf: string }
  | { tipo: "municipio"; codigo: string };

export interface EstadoPesquisa {
  local: LocalPesquisa;
  /**
   * Segundo local opcional para placar comparativo (`?comparar=`).
   * Mesmos filtros; totais oficiais lado a lado (sem cruzar planilhas).
   */
  comparar: LocalPesquisa | null;
  /** Coluna SENATRAN (ex. "AUTOMOVEL"); null = sem filtro de tipo. */
  tipo: string | null;
  marca: string | null;
  modelo: string | null;
  comModelo: boolean;
  cor: string | null;
  combustivel: string | null;
  anoFab: number | FaixaAno | null;
  anoMod: number | FaixaAno | null;
  potencia: string | null;
  especie: string | null;
  eixos: string | null;
  restricao: string | null;
  /** Texto da busca rápida (eco na URL). */
  q: string;
}

export const MAX_BUSCA_PESQUISA = 120;
export const TOP_N = 20;
/** Barras máximas no gráfico inline da pesquisa. */
export const MAX_BARRAS_GRAFICO = 12;

export const ESTADO_PESQUISA_PADRAO: EstadoPesquisa = {
  local: { tipo: "brasil" },
  comparar: null,
  tipo: null,
  marca: null,
  modelo: null,
  comModelo: false,
  cor: null,
  combustivel: null,
  anoFab: null,
  anoMod: null,
  potencia: null,
  especie: null,
  eixos: null,
  restricao: null,
  q: "",
};

/** Identificador de um critério (tabela SENATRAN). */
export type IdCriterio =
  | "tipo"
  | "marca"
  | "cor"
  | "combustivel"
  | "ano_fabricacao"
  | "ano_modelo"
  | "potencia"
  | "especie"
  | "eixos"
  | "restricao";

/** Critério de dimensão + chips de local/comparar na barra de filtros ativos. */
export type IdChipPesquisa = IdCriterio | "local" | "comparar";

export interface CriterioAtivo {
  id: IdCriterio;
  /** Rótulo curto para UI (ex.: "Cor: Vermelha"). */
  rotulo: string;
  /** Valor canônico (slug, coluna, ano…). */
  valor: string;
}

/** Chip removível na barra de filtros ativos (inclui Local e Comparar). */
export interface ChipFiltroPesquisa {
  id: IdChipPesquisa;
  rotulo: string;
  valor: string;
}

const SLUG_OK = /^[a-z0-9-]+$/;
const UF_OK = /^[a-z]{2}$/i;

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/** Serializa ano ou faixa para a URL. */
export function serializarAno(v: number | FaixaAno | null): string | null {
  if (v === null) return null;
  if (typeof v === "number") return String(v);
  if (v.de === v.ate) return String(v.de);
  return `${v.de}-${v.ate}`;
}

/** Lê `2025` ou `2020-2026` (e `2020,2026`). */
export function lerAnoParam(
  bruto: string | null,
  anoMin = 1900,
  anoMax = 2030,
): number | FaixaAno | null {
  if (!bruto) return null;
  const s = bruto.trim();
  const exato = /^(\d{4})$/.exec(s);
  if (exato) {
    const a = Number(exato[1]);
    return a >= anoMin && a <= anoMax ? a : null;
  }
  const faixa = /^(\d{4})[-–,]\s*(\d{4})$/.exec(s);
  if (faixa) {
    const de = Number(faixa[1]);
    const ate = Number(faixa[2]);
    if (de >= anoMin && ate <= anoMax && de <= ate) return { de, ate };
  }
  return null;
}

export function anosDaFaixa(v: number | FaixaAno): { de: number; ate: number } {
  return typeof v === "number" ? { de: v, ate: v } : v;
}

/** Soma quantidades de anos no intervalo [de, ate] (inclusive). */
export function somarAnosNaFaixa(
  anos: Map<number, number>,
  faixa: number | FaixaAno,
): number {
  const { de, ate } = anosDaFaixa(faixa);
  let s = 0;
  for (let a = de; a <= ate; a++) s += anos.get(a) ?? 0;
  return s;
}

export function serializarLocal(local: LocalPesquisa): string | null {
  if (local.tipo === "brasil") return null;
  if (local.tipo === "regiao") return "regiao:" + local.slug;
  if (local.tipo === "uf") return "uf:" + local.uf.toLowerCase();
  return "municipio:" + local.codigo;
}

export function lerLocalParam(
  bruto: string | null,
  ctx: {
    ufs: Record<string, string>;
    municipios?: Municipios;
  },
): LocalPesquisa {
  if (!bruto) return { tipo: "brasil" };
  const s = bruto.trim().toLowerCase();
  if (!s || s === "brasil" || s === "br") return { tipo: "brasil" };
  if (s.startsWith("regiao:")) {
    const slug = s.slice(7);
    return regiaoPorSlug(slug) ? { tipo: "regiao", slug } : { tipo: "brasil" };
  }
  if (s.startsWith("uf:")) {
    const uf = s.slice(3).toUpperCase();
    return uf in ctx.ufs ? { tipo: "uf", uf } : { tipo: "brasil" };
  }
  if (s.startsWith("municipio:")) {
    const codigo = s.slice(10);
    if (/^\d{7}$/.test(codigo) && (!ctx.municipios || codigo in ctx.municipios))
      return { tipo: "municipio", codigo };
    return { tipo: "brasil" };
  }
  // Atalhos: "sp", "sul", "3550308"
  if (UF_OK.test(s) && s.toUpperCase() in ctx.ufs)
    return { tipo: "uf", uf: s.toUpperCase() };
  if (regiaoPorSlug(s)) return { tipo: "regiao", slug: s };
  if (/^\d{7}$/.test(s) && (!ctx.municipios || s in ctx.municipios))
    return { tipo: "municipio", codigo: s };
  return { tipo: "brasil" };
}

/** Compara dois locais (mesma chave canônica). */
export function locaisIguais(a: LocalPesquisa, b: LocalPesquisa): boolean {
  return serializarLocal(a) === serializarLocal(b);
}

/**
 * Lê `?comparar=`; devolve null se ausente, inválido ou igual ao `local` principal.
 * Aceita o mesmo formato de `?local=` (incl. atalho `brasil`).
 */
export function lerCompararParam(
  bruto: string | null,
  local: LocalPesquisa,
  ctx: {
    ufs: Record<string, string>;
    municipios?: Municipios;
  },
): LocalPesquisa | null {
  if (!bruto || !bruto.trim()) return null;
  const s = bruto.trim().toLowerCase();
  // `brasil` explícito (serializarLocal omite brasil → precisamos aceitar o token).
  let segundo: LocalPesquisa;
  if (s === "brasil" || s === "br") segundo = { tipo: "brasil" };
  else segundo = lerLocalParam(bruto, ctx);
  if (locaisIguais(segundo, local)) return null;
  return segundo;
}

/** Troca o local principal com o de comparação (no-op se não houver segundo). */
export function trocarLocaisPesquisa(e: EstadoPesquisa): EstadoPesquisa {
  if (!e.comparar) return e;
  return { ...e, local: e.comparar, comparar: e.local };
}

function colunaTipo(
  slugOuColuna: string | null,
  tipos: readonly { coluna: string; rotulo: string }[],
): string | null {
  if (!slugOuColuna) return null;
  const direto = tipos.find((t) => t.coluna === slugOuColuna);
  if (direto) return direto.coluna;
  const porSlug = tipos.find((t) => slugTipo(t.coluna) === slugOuColuna);
  return porSlug?.coluna ?? null;
}

/**
 * Lê o estado de `#/pesquisa?…`. Valores inválidos caem no padrão.
 * `tipos` valida `?tipo=`; `ufs`/`municipios` validam `?local=`.
 */
export function lerEstadoPesquisa(
  hash: string,
  ctx: {
    tipos: readonly { coluna: string; rotulo: string }[];
    ufs: Record<string, string>;
    municipios?: Municipios;
    marcasValidas?: ReadonlySet<string>;
  },
): EstadoPesquisa {
  const [path, qs] = partesHash(hash);
  if (!/^#\/pesquisa\/?$/i.test(path)) return { ...ESTADO_PESQUISA_PADRAO };
  const p = new URLSearchParams(qs);
  const tipo = colunaTipo(p.get("tipo"), ctx.tipos);
  const marcaBruta = (p.get("marca") ?? "").toLowerCase();
  const marca =
    marcaBruta && SLUG_OK.test(marcaBruta)
      ? !ctx.marcasValidas || ctx.marcasValidas.has(marcaBruta)
        ? marcaBruta
        : null
      : null;
  const modeloBruto = (p.get("modelo") ?? "").toLowerCase();
  const modelo =
    marca && modeloBruto && SLUG_OK.test(modeloBruto) ? modeloBruto : null;
  const slugDim = (k: string) => {
    const v = (p.get(k) ?? "").toLowerCase();
    return v && SLUG_OK.test(v) ? v : null;
  };
  const local = lerLocalParam(p.get("local"), ctx);
  return {
    local,
    comparar: lerCompararParam(p.get("comparar"), local, ctx),
    tipo,
    marca,
    modelo,
    comModelo: p.get("com_modelo") === "1",
    cor: slugDim("cor"),
    combustivel: slugDim("combustivel"),
    anoFab: lerAnoParam(p.get("ano_fab")),
    anoMod: lerAnoParam(p.get("ano_mod")),
    potencia: slugDim("potencia"),
    especie: slugDim("especie"),
    eixos: slugDim("eixos"),
    restricao: slugDim("restricao"),
    q: (p.get("q") ?? "").trim().slice(0, MAX_BUSCA_PESQUISA),
  };
}

/** Hash canônico `#/pesquisa?…` (omite padrões). */
export function hashPesquisa(e: EstadoPesquisa): string {
  const p = new URLSearchParams();
  const local = serializarLocal(e.local);
  if (local) p.set("local", local);
  if (e.comparar && !locaisIguais(e.comparar, e.local)) {
    const cmp = serializarLocal(e.comparar);
    p.set("comparar", cmp ?? "brasil");
  }
  if (e.tipo && e.tipo !== "TOTAL") p.set("tipo", slugTipo(e.tipo));
  if (e.marca) p.set("marca", e.marca);
  if (e.marca && e.modelo) p.set("modelo", e.modelo);
  if (e.comModelo) p.set("com_modelo", "1");
  if (e.cor) p.set("cor", e.cor);
  if (e.combustivel) p.set("combustivel", e.combustivel);
  const fab = serializarAno(e.anoFab);
  if (fab) p.set("ano_fab", fab);
  const mod = serializarAno(e.anoMod);
  if (mod) p.set("ano_mod", mod);
  if (e.potencia) p.set("potencia", e.potencia);
  if (e.especie) p.set("especie", e.especie);
  if (e.eixos) p.set("eixos", e.eixos);
  if (e.restricao) p.set("restricao", e.restricao);
  const q = e.q.trim().slice(0, MAX_BUSCA_PESQUISA);
  if (q) p.set("q", q);
  const qs = p.toString().replace(/\+/g, "%20");
  return HASH_PESQUISA + (qs ? "?" + qs : "");
}

/** Aplica filtros do parser sobre o estado atual (só campos reconhecidos). */
export function aplicarFiltrosParser(
  atual: EstadoPesquisa,
  f: FiltrosParser,
  ctx: {
    tipos: readonly { coluna: string; rotulo: string }[];
    ufs: Record<string, string>;
    municipios?: Municipios;
  },
): EstadoPesquisa {
  const proximo: EstadoPesquisa = {
    ...atual,
    q: atual.q,
  };
  if (f.local) {
    if (f.local.tipo === "brasil") proximo.local = { tipo: "brasil" };
    else if (f.local.tipo === "regiao")
      proximo.local = lerLocalParam("regiao:" + f.local.valor, ctx);
    else if (f.local.tipo === "uf")
      proximo.local = lerLocalParam("uf:" + f.local.valor, ctx);
    else proximo.local = lerLocalParam("municipio:" + f.local.valor, ctx);
  }
  if (f.tipo) proximo.tipo = colunaTipo(f.tipo, ctx.tipos);
  if (f.marca) {
    proximo.marca = f.marca;
    // Preserva modelo do parser quando veio junto (ex.: "Civic" → honda/civic).
    proximo.modelo = f.modelo ?? null;
  } else if (f.modelo) {
    // Modelo sem marca explícita no filtro parcial: só aplica se já houver marca.
    if (proximo.marca) proximo.modelo = f.modelo;
  }
  if (f.cor) proximo.cor = f.cor;
  if (f.combustivel) proximo.combustivel = f.combustivel;
  if (f.potencia) proximo.potencia = f.potencia;
  if (f.especie) proximo.especie = f.especie;
  if (f.eixos) proximo.eixos = f.eixos;
  if (f.restricao) proximo.restricao = f.restricao;
  if (f.anoFab !== undefined) proximo.anoFab = f.anoFab;
  if (f.anoMod !== undefined) proximo.anoMod = f.anoMod;
  return proximo;
}

function rotuloCategoria(
  meta: MetaDim | null,
  dim: string,
  slug: string,
): string {
  const cat = meta?.dimensoes[dim]?.categorias?.find((c) => c.slug === slug);
  return cat?.rotulo ?? slug;
}

function rotuloAno(v: number | FaixaAno): string {
  if (typeof v === "number") return String(v);
  return v.de === v.ate ? String(v.de) : `${v.de}–${v.ate}`;
}

/** Lista critérios ativos (cada um = uma planilha / assunto SENATRAN). */
export function criteriosAtivos(
  e: EstadoPesquisa,
  ctx: {
    tipos: readonly { coluna: string; rotulo: string }[];
    metaDim?: MetaDim | null;
    nomeMarca?: string | null;
    nomeModelo?: string | null;
  },
): CriterioAtivo[] {
  const out: CriterioAtivo[] = [];
  if (e.tipo) {
    const rotulo = ctx.tipos.find((t) => t.coluna === e.tipo)?.rotulo ?? e.tipo;
    out.push({ id: "tipo", rotulo: "Tipo: " + rotulo, valor: e.tipo });
  }
  if (e.marca) {
    const nome =
      (e.modelo && ctx.nomeModelo
        ? (ctx.nomeMarca ?? e.marca) + " " + ctx.nomeModelo
        : (ctx.nomeMarca ?? e.marca)) || e.marca;
    out.push({
      id: "marca",
      rotulo: e.modelo ? "Marca/modelo: " + nome : "Marca: " + nome,
      valor: e.modelo ? e.marca + "/" + e.modelo : e.marca,
    });
  }
  const dim = (
    id: IdCriterio,
    chave: keyof EstadoPesquisa,
    nomeDim: string,
    dimMeta: string,
  ) => {
    const slug = e[chave];
    if (typeof slug !== "string" || !slug) return;
    out.push({
      id,
      rotulo:
        nomeDim + ": " + rotuloCategoria(ctx.metaDim ?? null, dimMeta, slug),
      valor: slug,
    });
  };
  dim("cor", "cor", "Cor", "cor");
  dim("combustivel", "combustivel", "Combustível", "combustivel");
  dim("potencia", "potencia", "Potência", "potencia");
  dim("especie", "especie", "Espécie", "especie");
  dim("eixos", "eixos", "Eixos", "eixos");
  dim("restricao", "restricao", "Restrição", "restricao");
  if (e.anoFab !== null)
    out.push({
      id: "ano_fabricacao",
      rotulo: "Ano: " + rotuloAno(e.anoFab),
      valor: serializarAno(e.anoFab)!,
    });
  if (e.anoMod !== null)
    out.push({
      id: "ano_modelo",
      rotulo: "Ano modelo: " + rotuloAno(e.anoMod),
      valor: serializarAno(e.anoMod)!,
    });
  return out;
}

/**
 * Chips da barra de filtros ativos: Local (se ≠ Brasil), Comparar e critérios.
 */
export function chipsFiltrosAtivos(
  e: EstadoPesquisa,
  ctx: {
    tipos: readonly { coluna: string; rotulo: string }[];
    ufs: Record<string, string>;
    municipios: Municipios;
    metaDim?: MetaDim | null;
    nomeMarca?: string | null;
    nomeModelo?: string | null;
  },
): ChipFiltroPesquisa[] {
  const out: ChipFiltroPesquisa[] = [];
  if (e.local.tipo !== "brasil") {
    out.push({
      id: "local",
      rotulo: "Local: " + rotuloLocalPesquisa(e.local, ctx),
      valor: serializarLocal(e.local) ?? "brasil",
    });
  }
  if (e.comparar) {
    out.push({
      id: "comparar",
      rotulo: "Comparar: " + rotuloLocalPesquisa(e.comparar, ctx),
      valor: serializarLocal(e.comparar) ?? "brasil",
    });
  }
  for (const c of criteriosAtivos(e, ctx)) {
    out.push({ id: c.id, rotulo: c.rotulo, valor: c.valor });
  }
  return out;
}

export function quantidadeCriterios(e: EstadoPesquisa): number {
  return criteriosAtivos(e, { tipos: [] }).length;
}

/** Consultas prontas (chips). */
export interface PresetPesquisa {
  id: string;
  rotulo: string;
  estado: Partial<EstadoPesquisa>;
}

export const PRESETS_PESQUISA: readonly PresetPesquisa[] = [
  {
    id: "eletricos-sp",
    rotulo: "Elétricos em São Paulo",
    estado: {
      local: { tipo: "uf", uf: "SP" },
      combustivel: "eletrico",
    },
  },
  {
    id: "vermelha-curitiba",
    rotulo: "Veículos vermelhos em Curitiba",
    estado: {
      local: { tipo: "municipio", codigo: "4106902" },
      cor: "vermelha",
    },
  },
  {
    id: "fab-2025-br",
    rotulo: "Fabricados em 2025 no Brasil",
    estado: { local: { tipo: "brasil" }, anoFab: 2025 },
  },
  {
    id: "pot-500-sc",
    rotulo: "Frota acima de 500 cv em SC",
    estado: {
      local: { tipo: "uf", uf: "SC" },
      potencia: "acima-500",
    },
  },
  {
    id: "colecao-sul",
    rotulo: "Carros de coleção no Sul",
    estado: {
      local: { tipo: "regiao", slug: "sul" },
      especie: "colecao",
    },
  },
  {
    id: "motos-mg",
    rotulo: "Motocicletas em Minas Gerais",
    estado: {
      local: { tipo: "uf", uf: "MG" },
      tipo: "MOTOCICLETA",
    },
  },
  {
    id: "porsche-br",
    rotulo: "Porsche no Brasil",
    estado: { local: { tipo: "brasil" }, marca: "porsche" },
  },
];

export function aplicarPresetPesquisa(
  atual: EstadoPesquisa,
  preset: PresetPesquisa,
): EstadoPesquisa {
  return {
    ...ESTADO_PESQUISA_PADRAO,
    ...preset.estado,
    q: atual.q,
    comModelo: atual.comModelo,
    comparar: atual.comparar,
  };
}

export function rotuloLocalPesquisa(
  local: LocalPesquisa,
  ctx: { ufs: Record<string, string>; municipios: Municipios },
): string {
  if (local.tipo === "brasil") return "Brasil";
  if (local.tipo === "regiao")
    return regiaoPorSlug(local.slug)?.nome ?? local.slug;
  if (local.tipo === "uf")
    return (ctx.ufs[local.uf] ?? local.uf) + " (" + local.uf + ")";
  const m = ctx.municipios[local.codigo];
  return m ? `${m.nome} (${m.uf})` : local.codigo;
}

/** Municípios que pertencem ao escopo. */
export function codigosNoLocal(
  local: LocalPesquisa,
  municipios: Municipios,
): string[] {
  if (local.tipo === "municipio")
    return local.codigo in municipios ? [local.codigo] : [];
  if (local.tipo === "uf")
    return Object.keys(municipios).filter(
      (c) => municipios[c]!.uf === local.uf,
    );
  if (local.tipo === "regiao") {
    const ufs = new Set(regiaoPorSlug(local.slug)?.ufs ?? []);
    return Object.keys(municipios).filter((c) => ufs.has(municipios[c]!.uf));
  }
  return Object.keys(municipios);
}

export function populacaoNoLocal(
  local: LocalPesquisa,
  municipios: Municipios,
): number {
  let s = 0;
  for (const c of codigosNoLocal(local, municipios))
    s += municipios[c]?.populacao ?? 0;
  return s;
}

/** Frota TOTAL (coluna TOTAL) no escopo. */
export function frotaTotalNoLocal(
  local: LocalPesquisa,
  frota: Frota,
  municipios: Municipios,
): number {
  const iTotal = frota.colunas.indexOf("TOTAL");
  if (iTotal < 0) return 0;
  let s = 0;
  for (const c of codigosNoLocal(local, municipios))
    s += frota.municipios[c]?.[iTotal] ?? 0;
  return s;
}

export function frotaTipoNoLocal(
  local: LocalPesquisa,
  frota: Frota,
  municipios: Municipios,
  coluna: string,
): number {
  const idx = frota.colunas.indexOf(coluna);
  if (idx < 0) return 0;
  let s = 0;
  for (const c of codigosNoLocal(local, municipios))
    s += frota.municipios[c]?.[idx] ?? 0;
  return s;
}

function totaisDimDe(
  bruto: Record<string, number[]> | undefined,
  dim: string,
  meta: MetaDim,
): Map<string, number> | Map<number, number> | null {
  if (!bruto?.[dim]) return null;
  const info = meta.dimensoes[dim];
  if (!info) return null;
  if (info.codificacao === "sequencias") return lerSequencias(bruto[dim]!);
  return lerDensa(bruto[dim]!, info.categorias ?? []);
}

/** Valor de uma categoria densa nos totais decodificados. */
export function valorCategoria(
  mapa: Map<string, number> | null | undefined,
  slug: string,
): number {
  return mapa?.get(slug) ?? 0;
}

/**
 * Resolve totais oficiais de uma dimensão no escopo a partir de
 * `nacional.json` / `uf/<UF>.json` (sem cruzar com outras dimensões).
 */
export function totalDimNoLocal(
  local: LocalPesquisa,
  dim: string,
  slugOuFaixa: string | number | FaixaAno,
  meta: MetaDim,
  nacional: NacionalDim,
  ufDim?: UfDim | null,
): number {
  const info = meta.dimensoes[dim];
  if (!info) return 0;

  const ler = (bruto: Record<string, number[]> | undefined): number => {
    const mapa = totaisDimDe(bruto, dim, meta);
    if (!mapa) return 0;
    if (info.codificacao === "sequencias")
      return somarAnosNaFaixa(
        mapa as Map<number, number>,
        slugOuFaixa as number | FaixaAno,
      );
    return valorCategoria(mapa as Map<string, number>, String(slugOuFaixa));
  };

  if (local.tipo === "brasil") return ler(nacional.brasil);
  if (local.tipo === "regiao") {
    const nome = regiaoPorSlug(local.slug)?.nomeDim;
    return nome ? ler(nacional.regioes[nome]) : 0;
  }
  if (local.tipo === "uf") return ler(nacional.ufs[local.uf]);
  // município
  if (!ufDim) return 0;
  return ler(ufDim.municipios[local.codigo]);
}

/** Frota da dimensão (soma das categorias) no escopo — denominador de %. */
export function totalDimensaoNoLocal(
  local: LocalPesquisa,
  dim: string,
  meta: MetaDim,
  nacional: NacionalDim,
  ufDim?: UfDim | null,
): number {
  const info = meta.dimensoes[dim];
  if (!info) return 0;
  const ler = (bruto: Record<string, number[]> | undefined): number => {
    const mapa = totaisDimDe(bruto, dim, meta);
    if (!mapa) return 0;
    return soma(mapa.values());
  };
  if (local.tipo === "brasil") return ler(nacional.brasil);
  if (local.tipo === "regiao") {
    const nome = regiaoPorSlug(local.slug)?.nomeDim;
    return nome ? ler(nacional.regioes[nome]) : 0;
  }
  if (local.tipo === "uf") return ler(nacional.ufs[local.uf]);
  if (!ufDim) return 0;
  return ler(ufDim.municipios[local.codigo]);
}

export interface LinhaRankingPesquisa {
  chave: string;
  nome: string;
  uf?: string;
  qtd: number;
  pct: number | null;
  porMil: number | null;
  /** Link hash (#/municipio/… ou #/estado/…). */
  hash: string;
}

export interface KpiCriterio {
  criterio: CriterioAtivo;
  total: number;
  frotaLocal: number;
  pct: number | null;
  porMil: number | null;
  populacao: number;
}

export interface ResultadoUnico {
  modo: "unico";
  kpi: KpiCriterio;
  ranking: LinhaRankingPesquisa[];
  /** "uf" quando Top UFs; "municipio" quando Top municípios. */
  tipoRanking: "uf" | "municipio" | null;
}

export interface ResultadoMultiplo {
  modo: "multiplo";
  kpis: KpiCriterio[];
}

export interface ResultadoVazio {
  modo: "vazio";
}

export type ResultadoPesquisa =
  ResultadoUnico | ResultadoMultiplo | ResultadoVazio;

export interface DadosPesquisaExtras {
  metaDim: MetaDim | null;
  nacional: NacionalDim | null;
  ufDim: UfDim | null;
  /** Dimensões da UF do local de comparação (quando município em outra UF). */
  ufDimComparar: UfDim | null;
  mapas: Partial<Record<string, MapaDim>>;
  indice: IndiceMM | null;
  arquivoMarca: ArquivoMarca | null;
  geo: Geografia | null;
}

function kpiDe(
  criterio: CriterioAtivo,
  total: number,
  frotaLocal: number,
  populacao: number,
): KpiCriterio {
  return {
    criterio,
    total,
    frotaLocal,
    pct: pctDaFrota(total, frotaLocal),
    porMil: porMilHabitantes(total, populacao),
    populacao,
  };
}

function rankingDeMapa(
  mapa: Map<string, number>,
  local: LocalPesquisa,
  municipios: Municipios,
  frotaPorMun: Map<string, number>,
  limite: number,
): LinhaRankingPesquisa[] {
  const codigos = new Set(codigosNoLocal(local, municipios));
  const linhas: LinhaRankingPesquisa[] = [];
  for (const [codigo, qtd] of mapa) {
    if (!codigos.has(codigo) || qtd <= 0) continue;
    const m = municipios[codigo];
    if (!m) continue;
    linhas.push({
      chave: codigo,
      nome: m.nome,
      uf: m.uf,
      qtd,
      pct: pctDaFrota(qtd, frotaPorMun.get(codigo)),
      porMil: porMilHabitantes(qtd, m.populacao),
      hash: `#/municipio/${codigo}`,
    });
  }
  linhas.sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"));
  return linhas.slice(0, limite);
}

function rankingUfsDeMapa(
  porUf: Map<string, number>,
  frotaPorUf: Map<string, number>,
  popPorUf: Map<string, number>,
  ufsNomes: Record<string, string>,
  ufsFiltro: readonly string[] | null,
  limite: number,
): LinhaRankingPesquisa[] {
  const linhas: LinhaRankingPesquisa[] = [];
  for (const [uf, qtd] of porUf) {
    if (ufsFiltro && !ufsFiltro.includes(uf)) continue;
    if (qtd <= 0) continue;
    linhas.push({
      chave: uf,
      nome: ufsNomes[uf] ?? uf,
      uf,
      qtd,
      pct: pctDaFrota(qtd, frotaPorUf.get(uf)),
      porMil: porMilHabitantes(qtd, popPorUf.get(uf) ?? 0),
      hash: `#/estado/${uf}`,
    });
  }
  linhas.sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"));
  return linhas.slice(0, limite);
}

function agregarPorUf(
  porMun: Map<string, number>,
  municipios: Municipios,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const [c, q] of porMun) {
    const uf = municipios[c]?.uf;
    if (!uf) continue;
    out.set(uf, (out.get(uf) ?? 0) + q);
  }
  return out;
}

function frotaTotalPorMunicipio(frota: Frota): Map<string, number> {
  const i = frota.colunas.indexOf("TOTAL");
  const out = new Map<string, number>();
  if (i < 0) return out;
  for (const [c, linha] of Object.entries(frota.municipios))
    out.set(c, linha[i] ?? 0);
  return out;
}

function popPorUf(municipios: Municipios): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of Object.values(municipios))
    out.set(m.uf, (out.get(m.uf) ?? 0) + m.populacao);
  return out;
}

function frotaPorUfMap(
  frota: Frota,
  municipios: Municipios,
): Map<string, number> {
  return agregarPorUf(frotaTotalPorMunicipio(frota), municipios);
}

function indiceCategoria(meta: MetaDim, dim: string, slug: string): number {
  return (
    meta.dimensoes[dim]?.categorias?.findIndex((c) => c.slug === slug) ?? -1
  );
}

function valoresDimMunicipios(
  dim: string,
  slug: string,
  meta: MetaDim,
  mapa: MapaDim | undefined,
): Map<string, number> {
  const out = new Map<string, number>();
  if (!mapa) return out;
  const idx = indiceCategoria(meta, dim, slug);
  if (idx < 0) return out;
  return valoresDaCategoria(mapa, idx);
}

function valoresAnoMunicipios(
  dim: "ano_fabricacao" | "ano_modelo",
  faixa: number | FaixaAno,
  ufDim: UfDim,
  meta: MetaDim,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const [codigo, bruto] of Object.entries(ufDim.municipios)) {
    const seq = bruto[dim];
    if (!seq) continue;
    const anos = lerSequencias(seq);
    const q = somarAnosNaFaixa(anos, faixa);
    if (q > 0) out.set(codigo, q);
  }
  void meta;
  return out;
}

function valoresAnoUfs(
  dim: "ano_fabricacao" | "ano_modelo",
  faixa: number | FaixaAno,
  nacional: NacionalDim,
  meta: MetaDim,
): Map<string, number> {
  const out = new Map<string, number>();
  for (const [uf, bruto] of Object.entries(nacional.ufs)) {
    const seq = bruto[dim];
    if (!seq) continue;
    const anos = lerSequencias(seq);
    out.set(uf, somarAnosNaFaixa(anos, faixa));
  }
  void meta;
  return out;
}

function valoresMarcaMunicipios(
  arquivo: ArquivoMarca,
  geo: Geografia,
  modeloSlug: string | null,
  indice: IndiceMM,
  comModelo: boolean,
): Map<string, number> {
  const modelos: ModeloDaMarca[] = arquivo.modelos.filter((m) => {
    const meta = indice.modelos[m.modelo];
    if (!meta) return false;
    if (modeloSlug && meta.slug !== modeloSlug) return false;
    if (comModelo && eModeloSemInformacao(meta)) return false;
    return true;
  });
  const porPos = somarCidades(modelos.map((m) => m.cidades));
  const out = new Map<string, number>();
  for (const [pos, q] of porPos) {
    const codigo = geo.codigos[pos];
    if (codigo) out.set(codigo, q);
  }
  return out;
}

/**
 * Totais oficiais por UF do critério único ativo (Brasil inteiro).
 * null se não houver 1 critério com distribuição por UF disponível.
 * Não inventa cruzamentos entre planilhas SENATRAN.
 */
export function mapaUfDoCriterioPesquisa(
  c: CriterioAtivo,
  e: EstadoPesquisa,
  dados: Pick<Dados, "meta" | "municipios" | "frota">,
  extras: DadosPesquisaExtras,
): Map<string, number> | null {
  if (c.id === "tipo") {
    const idx = dados.frota.colunas.indexOf(c.valor);
    const porMun = new Map<string, number>();
    if (idx >= 0) {
      for (const [codigo, linha] of Object.entries(dados.frota.municipios))
        porMun.set(codigo, linha[idx] ?? 0);
    }
    return agregarPorUf(porMun, dados.municipios);
  }
  if (c.id === "marca" && extras.arquivoMarca && extras.geo && extras.indice) {
    return agregarPorUf(
      valoresMarcaMunicipios(
        extras.arquivoMarca,
        extras.geo,
        e.modelo,
        extras.indice,
        e.comModelo,
      ),
      dados.municipios,
    );
  }
  if (
    (c.id === "ano_fabricacao" || c.id === "ano_modelo") &&
    extras.metaDim &&
    extras.nacional
  ) {
    const faixa = lerAnoParam(c.valor);
    if (faixa === null) return null;
    return valoresAnoUfs(c.id, faixa, extras.nacional, extras.metaDim);
  }
  if (extras.metaDim && extras.nacional) {
    // Preferir totais oficiais por UF em nacional.json (mesma planilha).
    const info = extras.metaDim.dimensoes[c.id];
    if (info && info.codificacao !== "sequencias") {
      const out = new Map<string, number>();
      for (const [uf, bruto] of Object.entries(extras.nacional.ufs)) {
        const mapa = totaisDimDe(bruto, c.id, extras.metaDim);
        if (!mapa) continue;
        const q = valorCategoria(mapa as Map<string, number>, c.valor);
        if (q > 0) out.set(uf, q);
      }
      if (out.size > 0) return out;
    }
  }
  if (extras.metaDim && extras.mapas[c.id]) {
    return agregarPorUf(
      valoresDimMunicipios(c.id, c.valor, extras.metaDim, extras.mapas[c.id]),
      dados.municipios,
    );
  }
  return null;
}

export interface TotaisUfCartogramaPesquisa {
  totais: Map<string, number>;
  /** UF destacada quando o local atual é um estado. */
  ufSelecionada: string;
  /**
   * Local restaurado ao limpar o filtro do cartograma
   * (Brasil, ou a região se a consulta estiver em região).
   */
  localPai: Extract<LocalPesquisa, { tipo: "brasil" } | { tipo: "regiao" }>;
}

/**
 * Dados do cartograma interativo em `#/pesquisa`.
 * Disponível com 1 critério e escopo Brasil, Região ou UF
 * (município não exibe — sem distribuição nacional naquele recorte).
 */
export function totaisUfCartogramaPesquisa(
  e: EstadoPesquisa,
  dados: Pick<Dados, "meta" | "municipios" | "frota">,
  extras: DadosPesquisaExtras,
): TotaisUfCartogramaPesquisa | null {
  if (e.local.tipo === "municipio") return null;
  const criterios = criteriosAtivos(e, {
    tipos: dados.meta.tipos,
    metaDim: extras.metaDim,
    nomeMarca: extras.indice?.marcas.find((m) => m.slug === e.marca)?.nome,
    nomeModelo: e.modelo
      ? extras.indice?.modelos.find((m) => m.slug === e.modelo)?.nome
      : null,
  });
  if (criterios.length !== 1) return null;
  const bruto = mapaUfDoCriterioPesquisa(criterios[0]!, e, dados, extras);
  if (!bruto || bruto.size === 0) return null;

  if (e.local.tipo === "regiao") {
    const ufs = new Set(regiaoPorSlug(e.local.slug)?.ufs ?? []);
    const filtrado = new Map<string, number>();
    for (const [uf, q] of bruto) {
      if (ufs.has(uf) && q > 0) filtrado.set(uf, q);
    }
    if (filtrado.size === 0) return null;
    return {
      totais: filtrado,
      ufSelecionada: "",
      localPai: { tipo: "regiao", slug: e.local.slug },
    };
  }

  const totais = new Map<string, number>();
  for (const [uf, q] of bruto) if (q > 0) totais.set(uf, q);
  if (totais.size === 0) return null;
  return {
    totais,
    ufSelecionada: e.local.tipo === "uf" ? e.local.uf.toUpperCase() : "",
    localPai: { tipo: "brasil" },
  };
}

/**
 * Calcula o resultado oficial da consulta.
 * Com 2+ critérios: um KPI por critério (sem interseção inventada).
 */
export function calcularResultadoPesquisa(
  e: EstadoPesquisa,
  dados: Pick<Dados, "meta" | "municipios" | "frota">,
  extras: DadosPesquisaExtras,
): ResultadoPesquisa {
  const criterios = criteriosAtivos(e, {
    tipos: dados.meta.tipos,
    metaDim: extras.metaDim,
    nomeMarca: extras.indice?.marcas.find((m) => m.slug === e.marca)?.nome,
    nomeModelo: e.modelo
      ? extras.indice?.modelos.find((m) => m.slug === e.modelo)?.nome
      : null,
  });
  if (criterios.length === 0) return { modo: "vazio" };

  const pop = populacaoNoLocal(e.local, dados.municipios);
  const frotaTotal = frotaTotalNoLocal(e.local, dados.frota, dados.municipios);
  const frotaMun = frotaTotalPorMunicipio(dados.frota);
  const frotaUf = frotaPorUfMap(dados.frota, dados.municipios);
  const popsUf = popPorUf(dados.municipios);

  const totalDe = (c: CriterioAtivo): number => {
    if (c.id === "tipo")
      return frotaTipoNoLocal(e.local, dados.frota, dados.municipios, c.valor);
    if (c.id === "marca") {
      if (!extras.arquivoMarca || !extras.geo || !extras.indice) return 0;
      const mapa = valoresMarcaMunicipios(
        extras.arquivoMarca,
        extras.geo,
        e.modelo,
        extras.indice,
        e.comModelo,
      );
      let s = 0;
      for (const codigo of codigosNoLocal(e.local, dados.municipios))
        s += mapa.get(codigo) ?? 0;
      return s;
    }
    if (!extras.metaDim || !extras.nacional) return 0;
    if (c.id === "ano_fabricacao" || c.id === "ano_modelo") {
      const faixa = lerAnoParam(c.valor);
      if (faixa === null) return 0;
      return totalDimNoLocal(
        e.local,
        c.id,
        faixa,
        extras.metaDim,
        extras.nacional,
        extras.ufDim,
      );
    }
    return totalDimNoLocal(
      e.local,
      c.id,
      c.valor,
      extras.metaDim,
      extras.nacional,
      extras.ufDim,
    );
  };

  if (criterios.length > 1) {
    return {
      modo: "multiplo",
      kpis: criterios.map((c) => kpiDe(c, totalDe(c), frotaTotal, pop)),
    };
  }

  const c = criterios[0]!;
  const total = totalDe(c);
  const kpi = kpiDe(c, total, frotaTotal, pop);

  let ranking: LinhaRankingPesquisa[] = [];
  let tipoRanking: ResultadoUnico["tipoRanking"] = null;

  const ufsRegiao =
    e.local.tipo === "regiao"
      ? (regiaoPorSlug(e.local.slug)?.ufs ?? null)
      : null;

  const porMunTipo = (): Map<string, number> => {
    const idx = dados.frota.colunas.indexOf(c.valor);
    const porMun = new Map<string, number>();
    if (idx >= 0) {
      for (const [codigo, linha] of Object.entries(dados.frota.municipios))
        porMun.set(codigo, linha[idx] ?? 0);
    }
    return porMun;
  };

  if (c.id === "tipo") {
    const porMun = porMunTipo();
    if (e.local.tipo === "brasil" || e.local.tipo === "regiao") {
      tipoRanking = "uf";
      ranking = rankingUfsDeMapa(
        agregarPorUf(porMun, dados.municipios),
        frotaUf,
        popsUf,
        dados.meta.ufs,
        ufsRegiao,
        TOP_N,
      );
    } else if (e.local.tipo === "uf") {
      tipoRanking = "municipio";
      ranking = rankingDeMapa(
        porMun,
        e.local,
        dados.municipios,
        frotaMun,
        TOP_N,
      );
    }
  } else if (
    c.id === "marca" &&
    extras.arquivoMarca &&
    extras.geo &&
    extras.indice
  ) {
    const porMun = valoresMarcaMunicipios(
      extras.arquivoMarca,
      extras.geo,
      e.modelo,
      extras.indice,
      e.comModelo,
    );
    if (e.local.tipo === "brasil" || e.local.tipo === "regiao") {
      tipoRanking = "uf";
      ranking = rankingUfsDeMapa(
        agregarPorUf(porMun, dados.municipios),
        frotaUf,
        popsUf,
        dados.meta.ufs,
        ufsRegiao,
        TOP_N,
      );
    } else if (e.local.tipo === "uf") {
      tipoRanking = "municipio";
      ranking = rankingDeMapa(
        porMun,
        e.local,
        dados.municipios,
        frotaMun,
        TOP_N,
      );
    }
  } else if (
    (c.id === "ano_fabricacao" || c.id === "ano_modelo") &&
    extras.metaDim &&
    extras.nacional
  ) {
    const faixa = lerAnoParam(c.valor);
    if (faixa !== null) {
      if (e.local.tipo === "brasil" || e.local.tipo === "regiao") {
        tipoRanking = "uf";
        ranking = rankingUfsDeMapa(
          valoresAnoUfs(c.id, faixa, extras.nacional, extras.metaDim),
          frotaUf,
          popsUf,
          dados.meta.ufs,
          ufsRegiao,
          TOP_N,
        );
      } else if (e.local.tipo === "uf" && extras.ufDim) {
        tipoRanking = "municipio";
        ranking = rankingDeMapa(
          valoresAnoMunicipios(c.id, faixa, extras.ufDim, extras.metaDim),
          e.local,
          dados.municipios,
          frotaMun,
          TOP_N,
        );
      }
    }
  } else if (extras.metaDim && extras.mapas[c.id]) {
    const porMun = valoresDimMunicipios(
      c.id,
      c.valor,
      extras.metaDim,
      extras.mapas[c.id],
    );
    if (e.local.tipo === "brasil" || e.local.tipo === "regiao") {
      tipoRanking = "uf";
      ranking = rankingUfsDeMapa(
        agregarPorUf(porMun, dados.municipios),
        frotaUf,
        popsUf,
        dados.meta.ufs,
        ufsRegiao,
        TOP_N,
      );
    } else if (e.local.tipo === "uf") {
      tipoRanking = "municipio";
      ranking = rankingDeMapa(
        porMun,
        e.local,
        dados.municipios,
        frotaMun,
        TOP_N,
      );
    }
  } else if (
    extras.metaDim &&
    extras.nacional &&
    (e.local.tipo === "brasil" || e.local.tipo === "regiao")
  ) {
    // Fallback: dimensão sem mapa municipal, mas com totais por UF em nacional.
    const porUf = mapaUfDoCriterioPesquisa(c, e, dados, extras);
    if (porUf && porUf.size > 0) {
      tipoRanking = "uf";
      ranking = rankingUfsDeMapa(
        porUf,
        frotaUf,
        popsUf,
        dados.meta.ufs,
        ufsRegiao,
        TOP_N,
      );
    }
  }

  return { modo: "unico", kpi, ranking, tipoRanking };
}

/** Nota transparente sobre planilhas separadas. */
export const NOTA_PLANILHAS_SEPARADAS =
  "O SENATRAN publica cada dimensão (tipo, cor, combustível, ano, potência, espécie, eixos, restrição, marca/modelo) em planilhas separadas, sem microdado individual cruzado. Por isso mostramos o total oficial de cada filtro lado a lado, sem inventar a interseção entre eles.";

export interface OpcoesCsvPesquisa {
  /** Placar A↔B quando a comparação de 2 locais está ativa. */
  comparativo?: ComparativoPesquisa | null;
  rotuloComparar?: string | null;
}

/**
 * CSV da distribuição/resultado atual da pesquisa.
 * Com comparação de 2 locais, inclui as linhas do placar (sem inventar cruzamentos).
 */
export function csvResultadoPesquisa(
  _e: EstadoPesquisa,
  resultado: ResultadoPesquisa,
  rotuloLocal: string,
  opcoes: OpcoesCsvPesquisa = {},
): string {
  void _e;
  const cmp = opcoes.comparativo;
  const rotuloB = opcoes.rotuloComparar ?? "";

  if (resultado.modo === "vazio") {
    return gerarCsv(
      ["Local", "Mensagem"],
      [[rotuloLocal, "Nenhum critério selecionado"]],
    );
  }

  if (cmp && cmp.linhas.length > 0 && rotuloB) {
    const colunasCmp = [
      "Local A",
      "Local B",
      "Critério",
      "Valor",
      "Total A",
      "Total B",
      "% frota A",
      "% frota B",
      "Diferença abs (A−B)",
      "Diferença rel % (A vs B)",
      "Nota",
    ];
    const nota = cmp.multiplo ? NOTA_PLANILHAS_SEPARADAS : "";
    return gerarCsv(
      colunasCmp,
      cmp.linhas.map((l) => [
        rotuloLocal,
        rotuloB,
        l.criterio.rotulo,
        l.criterio.valor,
        l.totalA,
        l.totalB,
        numeroCsv(l.pctA, 4),
        numeroCsv(l.pctB, 4),
        l.diffAbs,
        numeroCsv(l.diffRel, 4),
        nota,
      ]),
    );
  }

  if (resultado.modo === "multiplo") {
    return gerarCsv(
      [
        "Local",
        "Critério",
        "Valor",
        "Total",
        "% da frota local",
        "Por 1.000 hab.",
        "Nota",
      ],
      resultado.kpis.map((k) => [
        rotuloLocal,
        k.criterio.rotulo,
        k.criterio.valor,
        k.total,
        numeroCsv(k.pct, 4),
        numeroCsv(k.porMil, 2),
        NOTA_PLANILHAS_SEPARADAS,
      ]),
    );
  }
  const linhasKpi = [
    [
      rotuloLocal,
      resultado.kpi.criterio.rotulo,
      resultado.kpi.criterio.valor,
      resultado.kpi.total,
      numeroCsv(resultado.kpi.pct, 4),
      numeroCsv(resultado.kpi.porMil, 2),
      "",
      "",
    ],
  ];
  const colunas = [
    "Local",
    "Critério",
    "Valor",
    "Total",
    "% da frota local",
    "Por 1.000 hab.",
    "Posição ranking",
    "Nome ranking",
  ];
  const linhasRank = resultado.ranking.map((l, i) => [
    rotuloLocal,
    resultado.kpi.criterio.rotulo,
    resultado.kpi.criterio.valor,
    l.qtd,
    numeroCsv(l.pct, 4),
    numeroCsv(l.porMil, 2),
    i + 1,
    l.uf ? `${l.nome} (${l.uf})` : l.nome,
  ]);
  return gerarCsv(colunas, [...linhasKpi, ...linhasRank]);
}

export function nomeArquivoCsvPesquisa(e: EstadoPesquisa): string {
  const partes = ["pesquisa"];
  const local = serializarLocal(e.local);
  if (local) partes.push(local.replace(":", "-"));
  if (e.comparar) {
    const cmp = serializarLocal(e.comparar);
    partes.push("vs-" + (cmp ? cmp.replace(":", "-") : "brasil"));
  }
  for (const c of criteriosAtivos(e, { tipos: [] }))
    partes.push(c.id + "-" + c.valor.replace(/[^a-z0-9-]+/gi, "-"));
  return partes.join("_").slice(0, 120) + ".csv";
}

/** Remove um critério do estado (chip removível). */
export function removerCriterio(
  e: EstadoPesquisa,
  id: IdCriterio,
): EstadoPesquisa {
  const n = { ...e };
  switch (id) {
    case "tipo":
      n.tipo = null;
      break;
    case "marca":
      n.marca = null;
      n.modelo = null;
      break;
    case "cor":
      n.cor = null;
      break;
    case "combustivel":
      n.combustivel = null;
      break;
    case "ano_fabricacao":
      n.anoFab = null;
      break;
    case "ano_modelo":
      n.anoMod = null;
      break;
    case "potencia":
      n.potencia = null;
      break;
    case "especie":
      n.especie = null;
      break;
    case "eixos":
      n.eixos = null;
      break;
    case "restricao":
      n.restricao = null;
      break;
  }
  return n;
}

/** Remove um chip da barra (critério, local → Brasil ou comparar). */
export function removerChipFiltro(
  e: EstadoPesquisa,
  id: IdChipPesquisa,
): EstadoPesquisa {
  if (id === "local") {
    return {
      ...e,
      local: { tipo: "brasil" },
      comparar:
        e.comparar && locaisIguais(e.comparar, { tipo: "brasil" })
          ? null
          : e.comparar,
    };
  }
  if (id === "comparar") return { ...e, comparar: null };
  return removerCriterio(e, id);
}

/**
 * Limpa todos os filtros (dimensões, local → Brasil, comparar e busca).
 */
export function limparFiltrosPesquisa(_e?: EstadoPesquisa): EstadoPesquisa {
  void _e;
  return { ...ESTADO_PESQUISA_PADRAO };
}

/** Categorias de uma dimensão para selects. */
export function opcoesDimensao(
  meta: MetaDim | null,
  dim: string,
): CategoriaDim[] {
  return meta?.dimensoes[dim]?.categorias ?? [];
}

export function dimensoesComMapa(meta: MetaDim | null): readonly string[] {
  return meta?.mapa ?? [];
}

/** Linha do placar A ↔ B (mesmos filtros, totais oficiais por local). */
export interface LinhaComparativoPesquisa {
  criterio: CriterioAtivo;
  totalA: number;
  totalB: number;
  pctA: number | null;
  pctB: number | null;
  /** A − B (absoluto). */
  diffAbs: number;
  /**
   * Diferença relativa de A em relação a B: ((A − B) / B) × 100.
   * Null se B = 0.
   */
  diffRel: number | null;
}

export interface ComparativoPesquisa {
  localA: LocalPesquisa;
  localB: LocalPesquisa;
  linhas: LinhaComparativoPesquisa[];
  /** True quando há 2+ critérios (planilhas distintas). */
  multiplo: boolean;
}

/** Diferença relativa ((a − b) / b) × 100; null se b = 0. */
export function diffRelativa(a: number, b: number): number | null {
  if (b === 0) return null;
  return ((a - b) / b) * 100;
}

/**
 * Placar oficial entre dois locais com os mesmos filtros.
 * Reusa {@link calcularResultadoPesquisa} por local — sem cruzar planilhas.
 */
export function calcularComparativoPesquisa(
  e: EstadoPesquisa,
  dados: Pick<Dados, "meta" | "municipios" | "frota">,
  extras: DadosPesquisaExtras,
): ComparativoPesquisa | null {
  if (!e.comparar || locaisIguais(e.local, e.comparar)) return null;

  const estadoA: EstadoPesquisa = { ...e, comparar: null };
  const estadoB: EstadoPesquisa = {
    ...e,
    local: e.comparar,
    comparar: null,
  };
  const extrasB: DadosPesquisaExtras = {
    ...extras,
    ufDim: extras.ufDimComparar ?? extras.ufDim,
  };

  const ra = calcularResultadoPesquisa(estadoA, dados, extras);
  const rb = calcularResultadoPesquisa(estadoB, dados, extrasB);
  if (ra.modo === "vazio" || rb.modo === "vazio") return null;

  const kpisA = ra.modo === "unico" ? [ra.kpi] : ra.kpis;
  const kpisB = rb.modo === "unico" ? [rb.kpi] : rb.kpis;
  const linhas: LinhaComparativoPesquisa[] = [];
  const n = Math.min(kpisA.length, kpisB.length);
  for (let i = 0; i < n; i++) {
    const a = kpisA[i]!;
    const b = kpisB[i]!;
    linhas.push({
      criterio: a.criterio,
      totalA: a.total,
      totalB: b.total,
      pctA: a.pct,
      pctB: b.pct,
      diffAbs: a.total - b.total,
      diffRel: diffRelativa(a.total, b.total),
    });
  }
  return {
    localA: e.local,
    localB: e.comparar,
    linhas,
    multiplo: linhas.length > 1,
  };
}

/** Barra do gráfico inline (SVG/CSS). */
export interface BarraGraficoPesquisa {
  chave: string;
  rotulo: string;
  valor: number;
  /** Categoria/faixa filtrada (destaque visual). */
  destacado: boolean;
}

export interface DadosGraficoPesquisa {
  titulo: string;
  barras: BarraGraficoPesquisa[];
}

/** Totais decodificados de uma dimensão no escopo geográfico. */
export function mapaDimNoLocal(
  local: LocalPesquisa,
  dim: string,
  meta: MetaDim,
  nacional: NacionalDim,
  ufDim?: UfDim | null,
): Map<string, number> | Map<number, number> | null {
  const info = meta.dimensoes[dim];
  if (!info) return null;
  let bruto: Record<string, number[]> | undefined;
  if (local.tipo === "brasil") bruto = nacional.brasil;
  else if (local.tipo === "regiao") {
    const nome = regiaoPorSlug(local.slug)?.nomeDim;
    bruto = nome ? nacional.regioes[nome] : undefined;
  } else if (local.tipo === "uf") bruto = nacional.ufs[local.uf];
  else bruto = ufDim?.municipios[local.codigo];
  return totaisDimDe(bruto, dim, meta);
}

/**
 * Seleciona até `limite` barras: destaca as marcadas e completa com as
 * maiores restantes (ordem decrescente de valor).
 */
export function selecionarBarrasGrafico(
  todas: readonly BarraGraficoPesquisa[],
  limite = MAX_BARRAS_GRAFICO,
): BarraGraficoPesquisa[] {
  const positivas = todas.filter((b) => b.valor > 0);
  if (positivas.length === 0) return [];
  const destacadas = positivas.filter((b) => b.destacado);
  const outras = positivas
    .filter((b) => !b.destacado)
    .sort(
      (a, b) => b.valor - a.valor || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
    );
  const resto = Math.max(0, limite - destacadas.length);
  const escolhidas = [...destacadas, ...outras.slice(0, resto)];
  escolhidas.sort(
    (a, b) => b.valor - a.valor || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
  );
  return escolhidas.slice(0, limite);
}

/**
 * Dados do gráfico inline: distribuição por ano ou top categorias da
 * dimensão filtrada (1 critério). Null se não houver série útil.
 */
export function dadosGraficoPesquisa(
  e: EstadoPesquisa,
  dados: Pick<Dados, "meta" | "municipios" | "frota">,
  extras: DadosPesquisaExtras,
): DadosGraficoPesquisa | null {
  const criterios = criteriosAtivos(e, {
    tipos: dados.meta.tipos,
    metaDim: extras.metaDim,
    nomeMarca: extras.indice?.marcas.find((m) => m.slug === e.marca)?.nome,
    nomeModelo: e.modelo
      ? extras.indice?.modelos.find((m) => m.slug === e.modelo)?.nome
      : null,
  });
  if (criterios.length !== 1) return null;
  const c = criterios[0]!;

  if (c.id === "tipo") {
    const tipos = dados.meta.tipos.filter((t) => t.coluna !== "TOTAL");
    const barras = selecionarBarrasGrafico(
      tipos.map((t) => ({
        chave: t.coluna,
        rotulo: t.rotulo,
        valor: frotaTipoNoLocal(
          e.local,
          dados.frota,
          dados.municipios,
          t.coluna,
        ),
        destacado: t.coluna === c.valor,
      })),
    );
    return barras.length >= 2
      ? { titulo: "Distribuição por tipo de veículo", barras }
      : null;
  }

  if (c.id === "ano_fabricacao" || c.id === "ano_modelo") {
    if (!extras.metaDim || !extras.nacional) return null;
    const mapa = mapaDimNoLocal(
      e.local,
      c.id,
      extras.metaDim,
      extras.nacional,
      extras.ufDim,
    ) as Map<number, number> | null;
    if (!mapa || mapa.size === 0) return null;
    const faixa = lerAnoParam(c.valor);
    if (faixa === null) return null;
    const { de, ate } = anosDaFaixa(faixa);
    const barras = selecionarBarrasGrafico(
      [...mapa.entries()].map(([ano, valor]) => ({
        chave: String(ano),
        rotulo: String(ano),
        valor,
        destacado: ano >= de && ano <= ate,
      })),
    );
    const titulo =
      c.id === "ano_fabricacao"
        ? "Distribuição por ano de fabricação"
        : "Distribuição por ano do modelo";
    return barras.length >= 2 ? { titulo, barras } : null;
  }

  if (
    c.id === "cor" ||
    c.id === "combustivel" ||
    c.id === "potencia" ||
    c.id === "especie" ||
    c.id === "eixos" ||
    c.id === "restricao"
  ) {
    if (!extras.metaDim || !extras.nacional) return null;
    const mapa = mapaDimNoLocal(
      e.local,
      c.id,
      extras.metaDim,
      extras.nacional,
      extras.ufDim,
    ) as Map<string, number> | null;
    if (!mapa || mapa.size === 0) return null;
    const cats = extras.metaDim.dimensoes[c.id]?.categorias ?? [];
    const barras = selecionarBarrasGrafico(
      cats.map((cat) => ({
        chave: cat.slug,
        rotulo: cat.rotulo,
        valor: mapa.get(cat.slug) ?? 0,
        destacado: cat.slug === c.valor,
      })),
    );
    const nomeDim = extras.metaDim.dimensoes[c.id]?.nome ?? c.id;
    return barras.length >= 2
      ? { titulo: "Distribuição por " + nomeDim.toLowerCase(), barras }
      : null;
  }

  return null;
}

/**
 * Rótulo legível em pt-BR para histórico/favoritos
 * (ex.: "Elétrico · São Paulo (SP)").
 */
export function rotuloConsultaPesquisa(
  e: EstadoPesquisa,
  ctx: {
    tipos: readonly { coluna: string; rotulo: string }[];
    ufs: Record<string, string>;
    municipios: Municipios;
    metaDim?: MetaDim | null;
    nomeMarca?: string | null;
    nomeModelo?: string | null;
  },
): string {
  const crits = criteriosAtivos(e, ctx);
  const local = rotuloLocalPesquisa(e.local, ctx);
  const dims = crits
    .map((c) => {
      const i = c.rotulo.indexOf(": ");
      return i >= 0 ? c.rotulo.slice(i + 2) : c.rotulo;
    })
    .filter(Boolean);
  let base =
    dims.length && local !== "Brasil"
      ? `${dims.slice(0, 2).join(" · ")} · ${local}`
      : dims.length
        ? dims.slice(0, 2).join(" · ")
        : local;
  if (e.comparar) {
    base += " vs " + rotuloLocalPesquisa(e.comparar, ctx);
  }
  return base;
}

/** Helpers reexportados para a página. */
export { REGIOES, regiaoDaUf, regiaoPorSlug, totaisDaDimensao };
