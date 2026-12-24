/**
 * Ranking compacto de cidades com mais exclusivos em `#/exclusivos`.
 *
 * Fonte = mesma lista filtrada já montada na página (aba Carros ≠ Motos,
 * categoria/UF/região/cidade ativos). Sempre ignora `"Sem modelo informado"`
 * (alinhado à visão de exclusivos em `#/municipio/:cod`).
 * Contas puras — sem rede e sem inventar totais.
 */

import type { Dados } from "./dados";
import {
  modeloGenerico,
  ROTULO_GRUPO_EXCLUSIVOS,
  type TipoExclusivo,
} from "./exclusivos";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import type { ArquivoMarca, IndiceMM } from "./mm";
import { montarGeografia } from "./mm-geo-base";
import { REGIOES } from "./regiao-estado-base";
import { hashMunicipio } from "./rotas";

import "./exclusivos-cidades-ranking.css";

/** Top inicial enxuto (divulgação progressiva). */
export const TOP_CIDADES_RANKING_EXCLUSIVOS = 5;

/** Máximo ao expandir “Ver mais”. */
export const TOP_EXPANDIDO_CIDADES_RANKING_EXCLUSIVOS = 15;

/** Critério real do ranking (uma linha, pt-BR). */
export const CRITERIO_RANKING_CIDADES_EXCLUSIVOS =
  "Mais unidades exclusivas primeiro (modelos nomeados do recorte ativo).";

export interface CidadeRankingExclusivos {
  codigo: string;
  nome: string;
  uf: string;
  /** Soma de unidades exclusivas (só modelos nomeados). */
  unidades: number;
  /** Quantidade de modelos exclusivos distintos com ≥ 1 unidade. */
  modelos: number;
  /** Deep-link `#/municipio/:ibge`. */
  href: string;
}

export interface FiltroGeoRankingCidadesExclusivos {
  /** Sigla UF (ex.: `"SP"`). */
  uf?: string;
  /** Slug de região IBGE (ex.: `"sudeste"`). */
  regiao?: string;
  /** Código IBGE (7 dígitos) ou nome parcial do município. */
  cidade?: string;
}

/**
 * Compara duas cidades: unidades desc, modelos desc, nome A–Z, UF.
 */
export function compararCidadesRankingExclusivos(
  a: CidadeRankingExclusivos,
  b: CidadeRankingExclusivos,
): number {
  return (
    b.unidades - a.unidades ||
    b.modelos - a.modelos ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.uf.localeCompare(b.uf, "pt-BR") ||
    a.codigo.localeCompare(b.codigo, "pt-BR")
  );
}

/** Ordena sem mutar a entrada. */
export function ordenarCidadesRankingExclusivos(
  cidades: readonly CidadeRankingExclusivos[],
): CidadeRankingExclusivos[] {
  return [...cidades].sort(compararCidadesRankingExclusivos);
}

function ufsDaRegiao(slug: string): Set<string> | null {
  const s = slug.trim().toLowerCase();
  if (!s) return null;
  const reg = REGIOES.find((r) => r.slug === s);
  return reg ? new Set(reg.ufs) : null;
}

function passaFiltroGeo(
  codigo: string,
  nome: string,
  uf: string,
  filtro: FiltroGeoRankingCidadesExclusivos,
): boolean {
  const ufFiltro = (filtro.uf ?? "").trim().toUpperCase();
  if (ufFiltro && uf !== ufFiltro) return false;

  const ufsRegiao = ufsDaRegiao(filtro.regiao ?? "");
  if (ufsRegiao && !ufsRegiao.has(uf)) return false;

  const cidade = (filtro.cidade ?? "").trim();
  if (!cidade) return true;
  if (/^\d{7}$/.test(cidade)) return codigo === cidade;
  const alvo = cidade.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const nomeN = nome.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return nomeN.includes(alvo);
}

/**
 * Agrega unidades e modelos exclusivos por município a partir dos arquivos
 * das marcas do recorte filtrado (já restrito a carros OU motos).
 * Sempre omite `"Sem modelo informado"` / slugs vazios.
 */
export function rankingCidadesExclusivos(
  dados: Pick<Dados, "municipios" | "frota">,
  indice: Pick<IndiceMM, "modelos">,
  arquivos: readonly ArquivoMarca[],
  filtro: FiltroGeoRankingCidadesExclusivos = {},
): CidadeRankingExclusivos[] {
  const geo = montarGeografia(dados);
  const unidades = new Map<number, number>();
  const modelosPorPos = new Map<number, Set<number>>();

  for (const arq of arquivos) {
    for (const bloco of arq.modelos) {
      const meta = indice.modelos[bloco.modelo];
      if (!meta || modeloGenerico(meta)) continue;
      for (const [pos, qtd] of bloco.cidades) {
        if (!(qtd > 0)) continue;
        unidades.set(pos, (unidades.get(pos) ?? 0) + qtd);
        let set = modelosPorPos.get(pos);
        if (!set) {
          set = new Set();
          modelosPorPos.set(pos, set);
        }
        set.add(bloco.modelo);
      }
    }
  }

  const out: CidadeRankingExclusivos[] = [];
  for (const [pos, qtd] of unidades) {
    if (!(qtd > 0)) continue;
    const codigo = geo.codigos[pos];
    const nome = geo.nomes[pos];
    const uf = geo.ufs[pos];
    if (!codigo || !nome || !uf) continue;
    if (!passaFiltroGeo(codigo, nome, uf, filtro)) continue;
    const nModelos = modelosPorPos.get(pos)?.size ?? 0;
    if (!(nModelos > 0)) continue;
    out.push({
      codigo,
      nome,
      uf,
      unidades: qtd,
      modelos: nModelos,
      href: hashMunicipio(codigo, nome),
    });
  }

  return ordenarCidadesRankingExclusivos(out);
}

/** Rótulo do summary conforme a aba ativa (nunca mistura carros/motos). */
export function rotuloRankingCidadesExclusivos(tipo: TipoExclusivo): string {
  return tipo === "motos"
    ? "Cidades com mais exclusivos de motos"
    : "Cidades com mais exclusivos de carros";
}

function htmlLinha(c: CidadeRankingExclusivos, pos: number): string {
  const un =
    c.unidades === 1 ? "1 unidade" : `${formatarInteiro(c.unidades)} unidades`;
  const mod =
    c.modelos === 1 ? "1 modelo" : `${formatarInteiro(c.modelos)} modelos`;
  return (
    `<li class="exc-cid-rank-item">` +
    `<span class="exc-cid-rank-pos" aria-hidden="true">${formatarInteiro(pos)}</span>` +
    `<a class="exc-cid-rank-chip" href="${esc(c.href)}">` +
    `<span class="exc-cid-rank-nome">${esc(c.nome)}</span>` +
    `<span class="exc-cid-rank-uf">${esc(c.uf)}</span>` +
    `<span class="exc-cid-rank-nums">` +
    `<span class="exc-cid-rank-un">${esc(un)}</span>` +
    `<span class="exc-cid-rank-dot" aria-hidden="true">·</span>` +
    `<span class="exc-cid-rank-mod">${esc(mod)}</span>` +
    `</span>` +
    `</a>` +
    `</li>`
  );
}

function htmlLista(
  cidades: readonly CidadeRankingExclusivos[],
  offset: number,
): string {
  return (
    `<ol class="exc-cid-rank-lista" start="${offset + 1}">` +
    cidades.map((c, i) => htmlLinha(c, offset + i + 1)).join("") +
    `</ol>`
  );
}

/**
 * HTML do bloco recolhível. `""` quando não há cidades (ou só genéricos).
 * Top {@link TOP_CIDADES_RANKING_EXCLUSIVOS} visíveis; resto sob “Ver mais”
 * até {@link TOP_EXPANDIDO_CIDADES_RANKING_EXCLUSIVOS}.
 */
export function htmlRankingCidadesExclusivos(
  cidades: readonly CidadeRankingExclusivos[],
  tipo: TipoExclusivo,
  opcoes: {
    limite?: number;
    expandido?: number;
  } = {},
): string {
  if (!cidades.length) return "";

  const limite = opcoes.limite ?? TOP_CIDADES_RANKING_EXCLUSIVOS;
  const expandido =
    opcoes.expandido ?? TOP_EXPANDIDO_CIDADES_RANKING_EXCLUSIVOS;
  const teto = Math.max(limite, expandido);
  const cortadas = cidades.slice(0, teto);
  const visiveis = cortadas.slice(0, limite);
  const resto = cortadas.slice(limite);
  const rotulo = rotuloRankingCidadesExclusivos(tipo);
  const grupo = ROTULO_GRUPO_EXCLUSIVOS[tipo].toLowerCase();
  const meta =
    cidades.length === 1
      ? "1 cidade"
      : `${formatarInteiro(cidades.length)} cidades`;

  let corpo = htmlLista(visiveis, 0);
  if (resto.length) {
    corpo +=
      `<details class="exc-cid-rank-mais">` +
      `<summary>Ver mais (${formatarInteiro(resto.length + visiveis.length)})</summary>` +
      `<div class="exc-cid-rank-mais-corpo">${htmlLista(resto, visiveis.length)}</div>` +
      `</details>`;
  }

  return (
    `<details class="exc-cid-rank" data-exc-cidades-ranking>` +
    `<summary class="exc-cid-rank-resumo">` +
    `<span class="exc-cid-rank-resumo-titulo">${esc(rotulo)}</span>` +
    `<span class="exc-cid-rank-resumo-meta">${esc(meta)}</span>` +
    `</summary>` +
    `<div class="exc-cid-rank-corpo">` +
    `<p class="exc-cid-rank-criterio">${esc(CRITERIO_RANKING_CIDADES_EXCLUSIVOS)} ` +
    `Abre a ficha do município com a visão de ${esc(grupo)}.</p>` +
    corpo +
    `</div>` +
    `</details>`
  );
}

/**
 * Atalho: agrega a partir dos arquivos do recorte e devolve o HTML (ou `""`).
 */
export function secaoRankingCidadesExclusivos(
  dados: Pick<Dados, "municipios" | "frota">,
  indice: Pick<IndiceMM, "modelos">,
  arquivos: readonly ArquivoMarca[],
  tipo: TipoExclusivo,
  filtro: FiltroGeoRankingCidadesExclusivos = {},
): string {
  return htmlRankingCidadesExclusivos(
    rankingCidadesExclusivos(dados, indice, arquivos, filtro),
    tipo,
  );
}
