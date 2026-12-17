/** Recorte geográfico do mapa (município, estado ou região) pela URL: ?municipio=, ?uf=, ?regiao=. */

import type { MunicipioFeature, Municipios } from "./dados";
import { buscaMapaParaLinks } from "./memoria-mapa";
import { REGIOES, regiaoPorSlug } from "./regiao-estado";
import type { Regiao } from "./regiao-estado";
import { hashEstado, hashMunicipio, hashRegiao } from "./rotas";

export type Foco =
  | { tipo: "municipio"; codigo: string }
  | { tipo: "uf"; uf: string }
  | { tipo: "regiao"; slug: string };

/** [minLng, minLat, maxLng, maxLat] */
export type Caixa = [number, number, number, number];

export const PARAMETROS_FOCO = ["municipio", "uf", "regiao"] as const;

/**
 * Lê o foco da query string. Os três parâmetros são exclusivos: se vier mais de um válido,
 * vale município, depois estado, depois região. Valores inválidos são ignorados.
 */
export function lerFoco(
  busca: string,
  municipios: Municipios,
  ufs: Record<string, string>,
): Foco | null {
  const p = new URLSearchParams(busca);
  const mun = p.get("municipio");
  if (mun && /^\d{7}$/.test(mun) && mun in municipios)
    return { tipo: "municipio", codigo: mun };
  const uf = p.get("uf");
  if (uf && uf.toUpperCase() in ufs)
    return { tipo: "uf", uf: uf.toUpperCase() };
  const regiao = p.get("regiao");
  const r = regiao ? regiaoPorSlug(regiao) : null;
  if (r) return { tipo: "regiao", slug: r.slug };
  return null;
}

/** Query string com o foco (null = Brasil todo), sem mexer nos outros parâmetros. */
export function escreverFoco(foco: Foco | null, buscaAtual = ""): string {
  const p = new URLSearchParams(buscaAtual);
  for (const k of PARAMETROS_FOCO) p.delete(k);
  if (foco?.tipo === "municipio") p.set("municipio", foco.codigo);
  else if (foco?.tipo === "uf") p.set("uf", foco.uf);
  else if (foco?.tipo === "regiao") p.set("regiao", foco.slug);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Link do mapa atual focado em um lugar, mantendo os filtros da query. */
export function linkMapaFoco(foco: Foco): string {
  return (
    window.location.pathname +
    escreverFoco(foco, buscaMapaParaLinks(window.location.search))
  );
}

export function mesmoFoco(a: Foco | null, b: Foco | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.tipo !== b.tipo) return false;
  if (a.tipo === "municipio" && b.tipo === "municipio")
    return a.codigo === b.codigo;
  if (a.tipo === "uf" && b.tipo === "uf") return a.uf === b.uf;
  if (a.tipo === "regiao" && b.tipo === "regiao") return a.slug === b.slug;
  return false;
}

/** Diz se um município pertence ao foco (estado ou região). */
export function pertenceAoFoco(
  codigo: string,
  foco: Foco,
  municipios: Municipios,
): boolean {
  if (foco.tipo === "municipio") return codigo === foco.codigo;
  const uf = municipios[codigo]?.uf;
  if (!uf) return false;
  if (foco.tipo === "uf") return uf === foco.uf;
  const r = regiaoPorSlug(foco.slug);
  return r ? r.ufs.includes(uf) : false;
}

/** Caixa que envolve as geometrias dos municípios escolhidos, ou null se não houver nenhum. */
export function caixaDasFeatures(
  fc: MunicipioFeature,
  incluir: (codigo: string) => boolean,
): Caixa | null {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let achou = false;
  const visitar = (c: unknown): void => {
    if (Array.isArray(c) && typeof c[0] === "number") {
      const x = c[0] as number;
      const y = c[1] as number;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      achou = true;
    } else if (Array.isArray(c)) {
      for (const item of c) visitar(item);
    }
  };
  for (const f of fc.features) {
    if (!incluir(String(f.id))) continue;
    visitar(f.geometry?.coordinates);
  }
  return achou ? [minX, minY, maxX, maxY] : null;
}

/** Caixa do foco (null = Brasil todo). */
export function caixaDoFoco(
  fc: MunicipioFeature,
  foco: Foco | null,
  municipios: Municipios,
): Caixa | null {
  if (!foco) return caixaDasFeatures(fc, () => true);
  return caixaDasFeatures(fc, (c) => pertenceAoFoco(c, foco, municipios));
}

/**
 * Zoom máximo ao enquadrar: município pequeno ainda mostra as cidades vizinhas;
 * estado e região podem aproximar um pouco mais.
 */
export function zoomMaximoDoFoco(foco: Foco | null): number {
  return foco?.tipo === "municipio" ? 8 : 9;
}

export interface DescricaoFoco {
  rotulo: string;
  pagina: string;
  abrir: string;
}

/** Textos do aviso de foco no mapa. */
export function descreverFoco(
  foco: Foco,
  municipios: Municipios,
  ufs: Record<string, string>,
): DescricaoFoco {
  if (foco.tipo === "municipio") {
    const m = municipios[foco.codigo];
    return {
      rotulo: m ? `${m.nome} (${m.uf})` : foco.codigo,
      pagina: hashMunicipio(foco.codigo, m?.nome),
      abrir: "Abrir página",
    };
  }
  if (foco.tipo === "uf")
    return {
      rotulo: ufs[foco.uf] ?? foco.uf,
      pagina: hashEstado(foco.uf),
      abrir: "Abrir página do estado",
    };
  const r: Regiao | null = regiaoPorSlug(foco.slug);
  return {
    rotulo: r ? `Região ${r.nome}` : foco.slug,
    pagina: hashRegiao(foco.slug),
    abrir: "Abrir página da região",
  };
}

/** Valor do seletor "Recorte" para um foco (município focado não aparece na lista). */
export function valorSeletor(foco: Foco | null): string {
  if (foco?.tipo === "uf") return `uf:${foco.uf}`;
  if (foco?.tipo === "regiao") return `regiao:${foco.slug}`;
  return "";
}

/** Foco escolhido no seletor "Recorte". */
export function focoDoSeletor(valor: string): Foco | null {
  if (valor.startsWith("uf:")) return { tipo: "uf", uf: valor.slice(3) };
  if (valor.startsWith("regiao:"))
    return { tipo: "regiao", slug: valor.slice(7) };
  return null;
}

/** Opções do seletor "Recorte": Brasil todo, regiões e estados em ordem alfabética. */
export function opcoesSeletor(ufs: Record<string, string>): string {
  const esc = (s: string) =>
    s.replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c]!,
    );
  const estados = Object.entries(ufs).sort((a, b) =>
    a[1].localeCompare(b[1], "pt-BR"),
  );
  return (
    `<option value="">Brasil todo</option>` +
    `<optgroup label="Regiões">` +
    REGIOES.map(
      (r) => `<option value="regiao:${r.slug}">${esc(r.nome)}</option>`,
    ).join("") +
    `</optgroup><optgroup label="Estados">` +
    estados
      .map(([uf, nome]) => `<option value="uf:${uf}">${esc(nome)}</option>`)
      .join("") +
    `</optgroup>`
  );
}
