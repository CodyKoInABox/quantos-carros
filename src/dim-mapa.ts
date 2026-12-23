/** Camada do mapa para uma categoria de dimensão (combustível, cor, potência…). */

import "./dim-mapa-moderno.css";

import type { Dados } from "./dados";
import { buscarJson } from "./dados";
import { carregarMetaDim, type CategoriaDim, type MetaDim } from "./dados-dim";
import type { Camada } from "./camada";
import { esc } from "./html";
import type { FiltroDimensao } from "./selecao";

/** Quantas categorias ficam visíveis antes do `<details>` "Ver todas". */
export const LIMITE_CHIPS_DIM_MAPA = 8;

/** Slug de restrição omitido no seletor do mapa (não é filtro útil sozinho). */
const RESTRICAO_OMITIR_SELETOR = "sem-restricao";

/** Dimensões densas com arquivo `dim/mapa/<dim>.json` (ordem de `meta.mapa`). */
export function dimensoesDoMapa(
  meta: Pick<MetaDim, "mapa" | "dimensoes">,
): { dim: string; nome: string }[] {
  return meta.mapa
    .filter((d) => meta.dimensoes[d]?.categorias?.length)
    .map((d) => ({ dim: d, nome: meta.dimensoes[d]!.nome }));
}

/** Categorias oficiais de uma dimensão do mapa (sem inventar slugs). */
export function categoriasDoMapa(
  meta: Pick<MetaDim, "mapa" | "dimensoes">,
  dim: string,
): CategoriaDim[] {
  if (!meta.mapa.includes(dim)) return [];
  const cats = meta.dimensoes[dim]?.categorias ?? [];
  if (dim === "restricao")
    return cats.filter((c) => c.slug !== RESTRICAO_OMITIR_SELETOR);
  return [...cats];
}

/** Parte categorias em visíveis + cauda (divulgação progressiva). */
export function partirCategoriasDimMapa<T>(
  itens: readonly T[],
  limite = LIMITE_CHIPS_DIM_MAPA,
): { visiveis: T[]; resto: T[] } {
  if (itens.length <= limite) return { visiveis: [...itens], resto: [] };
  return {
    visiveis: itens.slice(0, limite) as T[],
    resto: itens.slice(limite) as T[],
  };
}

function chipDimMapa(
  classe: string,
  attrs: string,
  rotulo: string,
  ativo: boolean,
): string {
  return (
    `<button type="button" class="${classe}${ativo ? " ativo" : ""}" ${attrs} ` +
    `aria-pressed="${ativo ? "true" : "false"}">` +
    `<span class="dim-mapa-chip-rotulo">${esc(rotulo)}</span></button>`
  );
}

/**
 * Faixa de chips das dimensões do mapa (`meta.mapa`).
 * Só usa slugs presentes em `public/data/dim/meta.json`.
 */
export function htmlChipsDimensaoMapa(
  meta: Pick<MetaDim, "mapa" | "dimensoes">,
  dimAtiva: string | null = null,
): string {
  const dims = dimensoesDoMapa(meta);
  if (!dims.length) return "";
  const itens = dims
    .map((d) =>
      chipDimMapa(
        "dim-mapa-chip dim-mapa-chip--dim",
        `data-dim="${esc(d.dim)}"`,
        d.nome,
        d.dim === dimAtiva,
      ),
    )
    .map((html) => `<li>${html}</li>`)
    .join("");
  return (
    `<ul class="dim-mapa-chips dim-mapa-chips--dimensoes" ` +
    `role="group" aria-label="Dimensão da frota no mapa">${itens}</ul>`
  );
}

/**
 * Chips das categorias de uma dimensão, com cauda em `<details>` quando
 * passam de `LIMITE_CHIPS_DIM_MAPA` (não polui o mapa).
 */
export function htmlChipsCategoriaMapa(
  meta: Pick<MetaDim, "mapa" | "dimensoes">,
  dim: string,
  valorAtivo: string | null = null,
  limite = LIMITE_CHIPS_DIM_MAPA,
): string {
  const cats = categoriasDoMapa(meta, dim);
  if (!cats.length) return "";
  const nomeDim = meta.dimensoes[dim]?.nome ?? dim;
  const chip = (c: CategoriaDim) =>
    chipDimMapa(
      "dim-mapa-chip dim-mapa-chip--cat",
      `data-dim="${esc(dim)}" data-valor="${esc(c.slug)}"`,
      c.rotulo,
      c.slug === valorAtivo,
    );
  const { visiveis, resto } = partirCategoriasDimMapa(cats, limite);
  const lista = (itens: CategoriaDim[]) =>
    `<ul class="dim-mapa-chips dim-mapa-chips--categorias" ` +
    `role="group" aria-label="Opções de ${esc(nomeDim)}">` +
    itens.map((c) => `<li>${chip(c)}</li>`).join("") +
    `</ul>`;
  if (!resto.length) return lista(visiveis);
  return (
    lista(visiveis) +
    `<details class="dim-mapa-mais">` +
    `<summary>Ver todas (${cats.length})</summary>` +
    `<div class="dim-mapa-mais-corpo">${lista(resto)}</div>` +
    `</details>`
  );
}

/** Opções do `<select id="dimensao">` a partir de `meta.mapa`. */
export function htmlOpcoesSelectDimensao(
  meta: Pick<MetaDim, "mapa" | "dimensoes">,
): string {
  return (
    `<option value="">Escolha…</option>` +
    dimensoesDoMapa(meta)
      .map((d) => `<option value="${esc(d.dim)}">${esc(d.nome)}</option>`)
      .join("")
  );
}

/** Opções do `<select id="dimensao-valor">` para uma dimensão do mapa. */
export function htmlOpcoesSelectCategoria(
  meta: Pick<MetaDim, "mapa" | "dimensoes">,
  dim: string,
): string {
  return (
    `<option value="">Escolha…</option>` +
    categoriasDoMapa(meta, dim)
      .map((c) => `<option value="${esc(c.slug)}">${esc(c.rotulo)}</option>`)
      .join("")
  );
}

/** Status “Mostrando …” da camada de dimensão (HTML escapado). */
export function htmlStatusFiltroDimMapa(rotuloFiltro: string): string {
  return (
    `<p class="dim-mapa-status filtro-ativo" role="status">` +
    `Mostrando <strong>${esc(rotuloFiltro)}</strong> · ` +
    `<button type="button" class="filtro-limpar dim-mapa-limpar">Limpar filtro</button>` +
    `</p>`
  );
}

export interface MapaDim {
  dimensao: string;
  municipios: number[];
  /** Uma lista de quantidades por município, na ordem das categorias do meta. */
  v: number[][];
}

/**
 * Cache por arquivo+índice (WeakMap): evita remontar o Map IBGE ao voltar
 * à mesma categoria sem prender o JSON na memória depois do GC.
 */
const cacheCategoria = new WeakMap<MapaDim, Map<number, Map<string, number>>>();

/** Quantidade da categoria `indice` em cada município (0 quando não há). */
export function valoresDaCategoria(
  arq: MapaDim,
  indice: number,
): Map<string, number> {
  let porIndice = cacheCategoria.get(arq);
  if (!porIndice) {
    porIndice = new Map();
    cacheCategoria.set(arq, porIndice);
  }
  const hit = porIndice.get(indice);
  if (hit) return hit;
  const out = new Map<string, number>();
  arq.municipios.forEach((codigo, i) => {
    out.set(String(codigo), arq.v[i]?.[indice] ?? 0);
  });
  porIndice.set(indice, out);
  return out;
}

/** Frota de cada município no arquivo da dimensão (soma das categorias). */
export function totaisDaDimensao(arq: MapaDim): Map<string, number> {
  const out = new Map<string, number>();
  arq.municipios.forEach((codigo, i) => {
    out.set(
      String(codigo),
      (arq.v[i] ?? []).reduce((a, b) => a + b, 0),
    );
  });
  return out;
}

export function acharCategoria(
  meta: MetaDim,
  f: FiltroDimensao,
): {
  dim: string;
  nomeDim: string;
  indice: number;
  categoria: CategoriaDim;
} | null {
  const info = meta.dimensoes[f.dim];
  if (!info?.categorias || !meta.mapa.includes(f.dim)) return null;
  const indice = info.categorias.findIndex((c) => c.slug === f.valor);
  if (indice < 0) return null;
  return {
    dim: f.dim,
    nomeDim: info.nome,
    indice,
    categoria: info.categorias[indice]!,
  };
}

const cache = new Map<string, Promise<MapaDim>>();

export function carregarMapaDim(dim: string): Promise<MapaDim> {
  let p = cache.get(dim);
  if (!p) {
    p = buscarJson<MapaDim>(`dim/mapa/${dim}.json`);
    cache.set(dim, p);
    p.catch(() => cache.delete(dim));
  }
  return p;
}

export interface CamadaDimensao extends Camada {
  /** Categoria e dimensão, para o texto "Mostrando …". */
  rotuloFiltro: string;
}

/** Carrega a camada da dimensão (null se a dimensão ou a categoria não existir). Fica em cache. */
export async function carregarCamadaDimensao(
  _dados: Dados,
  f: FiltroDimensao,
): Promise<CamadaDimensao | null> {
  const meta = await carregarMetaDim();
  const cat = acharCategoria(meta, f);
  if (!cat) return null;
  const arq = await carregarMapaDim(f.dim);
  if (arq.dimensao !== f.dim) return null;
  const nome = `${cat.nomeDim}: ${cat.categoria.rotulo}`;
  return {
    nome,
    titulo: nome,
    base: valoresDaCategoria(arq, cat.indice),
    pagina: null,
    participacao: true,
    rotuloFiltro: nome,
  };
}
