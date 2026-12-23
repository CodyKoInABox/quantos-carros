/** Recorte geográfico do mapa (município, estado ou região) pela URL: ?municipio=, ?uf=, ?regiao=. */

import type { Dados, MunicipioFeature, Municipios } from "./dados";
import { formatarDecimal, formatarInteiro, formatarPorMil } from "./format";
import { escaparHtml } from "./html";
import { buscaMapaParaLinks } from "./memoria-mapa";
import "./mapa-zoom-moderno.css";
import { REGIOES, regiaoPorSlug } from "./regiao-estado-base";
import type { Regiao } from "./regiao-estado-base";
import { hashEstado, hashMunicipio, hashRegiao } from "./rotas";

/** Rótulo acessível do botão que limpa o recorte (pt-BR). */
export const ROTULO_VER_BRASIL_TODO = "Ver Brasil todo";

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

/** Índice IBGE → lista de códigos por UF (montado uma vez no boot do mapa). */
export type IndiceCodigosPorUf = ReadonlyMap<string, readonly string[]>;

/** Agrupa os 5.570 códigos IBGE por UF para zoom/foco sem varrer o mapa. */
export function criarIndiceCodigosPorUf(
  municipios: Municipios,
): Map<string, string[]> {
  const porUf = new Map<string, string[]>();
  for (const [codigo, m] of Object.entries(municipios)) {
    let lista = porUf.get(m.uf);
    if (!lista) {
      lista = [];
      porUf.set(m.uf, lista);
    }
    lista.push(codigo);
  }
  return porUf;
}

/**
 * Códigos do recorte atual. Com `porUf`, estado/região evitam
 * `Object.keys(municipios).filter(...)` a cada troca de foco.
 */
export function codigosDoFoco(
  foco: Foco,
  municipios: Municipios,
  porUf?: IndiceCodigosPorUf,
): string[] {
  if (foco.tipo === "municipio") return [foco.codigo];
  if (porUf) {
    if (foco.tipo === "uf") return [...(porUf.get(foco.uf) ?? [])];
    const r = regiaoPorSlug(foco.slug);
    if (!r) return [];
    const out: string[] = [];
    for (const uf of r.ufs) {
      const lista = porUf.get(uf);
      if (lista) out.push(...lista);
    }
    return out;
  }
  return Object.keys(municipios).filter((c) =>
    pertenceAoFoco(c, foco, municipios),
  );
}

/** Números agregados do recorte geográfico (consistentes com as páginas de lugar). */
export interface ResumoFoco {
  veiculos: number;
  populacao: number;
  /** Veículos por 1.000 hab.; null se a população for zero ou desconhecida. */
  porMil: number | null;
  municipios: number;
  /** Participação na frota do Brasil (%); null se a frota nacional for zero. */
  pctBrasil: number | null;
}

/**
 * Soma frota e população dos municípios do foco (e a frota do Brasil para o %).
 * Usa `pertenceAoFoco`, igual a `#/estado/<UF>`, `#/regiao/<slug>` e `#/municipio/<cod>`.
 */
export function resumoFoco(
  foco: Foco,
  dados: Pick<Dados, "municipios" | "frota">,
): ResumoFoco {
  const iTotal = dados.frota.colunas.indexOf("TOTAL");
  let veiculos = 0;
  let populacao = 0;
  let municipios = 0;
  let brasil = 0;
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    const linha = dados.frota.municipios[codigo] ?? [];
    const total = iTotal >= 0 ? (linha[iTotal] ?? 0) : 0;
    brasil += total;
    if (!pertenceAoFoco(codigo, foco, dados.municipios)) continue;
    veiculos += total;
    populacao += m.populacao;
    municipios++;
  }
  return {
    veiculos,
    populacao,
    porMil: populacao > 0 ? (veiculos / populacao) * 1000 : null,
    municipios,
    pctBrasil: brasil > 0 ? (veiculos / brasil) * 100 : null,
  };
}

/**
 * Texto compacto do banner de foco.
 * UF/região: veículos · por 1.000 hab. · N município(s) (% do Brasil).
 * Município: veículos · por 1.000 hab.
 */
export function formatarResumoFoco(resumo: ResumoFoco, foco: Foco): string {
  const partes: string[] = [`${formatarInteiro(resumo.veiculos)} veículos`];
  if (resumo.populacao > 0 && resumo.porMil !== null)
    partes.push(`${formatarPorMil(resumo.porMil)} por 1.000 hab.`);
  if (foco.tipo === "uf" || foco.tipo === "regiao") {
    const n = resumo.municipios;
    const rotulo = n === 1 ? "1 município" : `${formatarInteiro(n)} municípios`;
    const pct =
      resumo.pctBrasil === null
        ? ""
        : ` (${formatarDecimal(resumo.pctBrasil)}% do Brasil)`;
    partes.push(`${rotulo}${pct}`);
  }
  return partes.join(" · ");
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

/**
 * Markup do banner `#foco-mapa` (rótulo, resumo, abrir página, limpar).
 * CSS em `mapa-zoom-moderno.css`. O caller liga os botões a `definirFoco(null)`.
 */
export function htmlAvisoFoco(d: DescricaoFoco, resumo: string): string {
  const limpar = escaparHtml(ROTULO_VER_BRASIL_TODO);
  return (
    `<span class="foco-mapa-texto">` +
    `<strong>${escaparHtml(d.rotulo)}</strong>` +
    `<span class="foco-mapa-resumo">${escaparHtml(resumo)}</span>` +
    `</span>` +
    `<span class="foco-mapa-acoes">` +
    `<a class="foco-mapa-abrir" href="${escaparHtml(d.pagina)}">` +
    `${escaparHtml(d.abrir)}</a>` +
    `<button type="button" class="foco-brasil" aria-label="${limpar}">` +
    `${limpar}</button>` +
    `<button type="button" class="foco-fechar" aria-label="${limpar}" ` +
    `title="${limpar}">×</button>` +
    `</span>`
  );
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
