/**
 * Ranking compacto de cidades com mais exclusivos em `#/exclusivos`.
 *
 * Fonte = mesma lista filtrada já montada na página (aba Carros ≠ Motos,
 * categoria/UF/região/cidade ativos). Sempre ignora `"Sem modelo informado"`
 * (alinhado à visão de exclusivos em `#/municipio/:cod`).
 * Contas puras — sem rede e sem inventar totais.
 *
 * Filtro rápido por cidade/UF preserva a posição oficial `#N` do ranking
 * nacional da categoria (nunca renumera ao filtrar).
 */

import { normalizar } from "./busca";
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

/** Placeholder do filtro rápido dentro do bloco. */
export const PLACEHOLDER_FILTRO_RANKING_CIDADES_EXCLUSIVOS =
  "Filtrar cidade ou UF (ex.: Curitiba, SC)...";

/** Mensagem quando o filtro não casa com nenhuma cidade. */
export const MSG_VAZIO_FILTRO_RANKING_CIDADES_EXCLUSIVOS =
  "Nenhuma cidade corresponde a este filtro";

/**
 * Preposições/artigos removidos nas pontas da consulta
 * (ex.: `"em curitiba"` → `"curitiba"`).
 */
const STOPWORDS_FILTRO_RANKING = new Set([
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "do",
  "da",
  "dos",
  "das",
  "de",
  "o",
  "a",
  "os",
  "as",
  "e",
  "com",
  "por",
  "para",
]);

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

/** Cidade já ranqueada com posição oficial 1-based (nunca renumerada ao filtrar). */
export interface CidadeRankingExclusivosComPosicao extends CidadeRankingExclusivos {
  posicao: number;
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

/** Anexa `posicao` 1-based na ordem já recebida (ranking nacional da categoria). */
export function comPosicaoRankingCidadesExclusivos(
  cidades: readonly CidadeRankingExclusivos[],
): CidadeRankingExclusivosComPosicao[] {
  return cidades.map((c, i) => ({ ...c, posicao: i + 1 }));
}

/**
 * Normaliza a consulta do filtro: sem acento, minúsculas, pontuação de
 * pergunta removida; tira stopwords nas pontas (`"em curitiba"` → `"curitiba"`).
 */
export function normalizarConsultaFiltroRankingCidades(
  consulta: string,
): string {
  const n = normalizar(
    consulta
      .replace(/[?!¿¡]+/g, " ")
      .replace(/[.,;:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
  if (!n) return "";
  const tokens = n.split(" ").filter(Boolean);
  while (tokens.length && STOPWORDS_FILTRO_RANKING.has(tokens[0]!)) {
    tokens.shift();
  }
  while (
    tokens.length &&
    STOPWORDS_FILTRO_RANKING.has(tokens[tokens.length - 1]!)
  ) {
    tokens.pop();
  }
  return tokens.join(" ");
}

/**
 * Filtra cidades já ranqueadas sem reordenar nem renumerar `posicao`.
 * Casa nome do município e/ou sigla de UF (sem acento / case-insensitive).
 * Aceita consultas simples como `"curitiba"`, `"em curitiba"`, `"SC"`,
 * `"curitiba pr"`.
 */
export function filtrarCidadesRankingExclusivos<
  T extends { nome: string; uf: string; posicao: number },
>(cidades: readonly T[], consulta: string): T[] {
  const q = normalizarConsultaFiltroRankingCidades(consulta);
  if (!q) return [...cidades];
  const tokens = q.split(" ").filter(Boolean);
  return cidades.filter((c) => {
    const alvo = normalizar(`${c.nome} ${c.uf}`);
    if (alvo.includes(q)) return true;
    return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
  });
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

function htmlListaComPosicoes(
  cidades: readonly CidadeRankingExclusivosComPosicao[],
): string {
  if (!cidades.length) return "";
  return (
    `<ol class="exc-cid-rank-lista">` +
    cidades.map((c) => htmlLinha(c, c.posicao)).join("") +
    `</ol>`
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

/** Campo de busca + botão limpar (oculto sem valor). */
export function htmlCampoFiltroRankingCidadesExclusivos(valor = ""): string {
  const temValor = valor.trim().length > 0;
  return (
    `<div class="exc-cid-rank-filtro" data-exc-cid-rank-filtro>` +
    `<label class="sr-only" for="exc-cid-rank-busca">Filtrar cidade ou UF</label>` +
    `<input id="exc-cid-rank-busca" type="search" class="exc-cid-rank-busca" ` +
    `data-exc-cid-rank-busca placeholder="${esc(PLACEHOLDER_FILTRO_RANKING_CIDADES_EXCLUSIVOS)}" ` +
    `autocomplete="off" spellcheck="false" enterkeyhint="search" ` +
    `aria-label="Filtrar cidade ou UF" value="${esc(valor)}" />` +
    `<button type="button" class="exc-cid-rank-busca-limpar" ` +
    `data-exc-cid-rank-limpar aria-label="Limpar filtro"` +
    (temValor ? "" : " hidden") +
    `>×</button>` +
    `</div>`
  );
}

/** Estado vazio claro quando o filtro não encontra cidades. */
export function htmlVazioFiltroRankingCidadesExclusivos(): string {
  return (
    `<p class="exc-cid-rank-vazio" data-exc-cid-rank-vazio role="status">` +
    `${esc(MSG_VAZIO_FILTRO_RANKING_CIDADES_EXCLUSIVOS)}</p>`
  );
}

/**
 * Lista top N + “Ver mais” (posição = índice no ranking completo).
 * Usado sem filtro ativo.
 */
export function htmlListaPadraoRankingCidadesExclusivos(
  cidades: readonly CidadeRankingExclusivos[],
  opcoes: { limite?: number; expandido?: number } = {},
): string {
  if (!cidades.length) return "";
  const limite = opcoes.limite ?? TOP_CIDADES_RANKING_EXCLUSIVOS;
  const expandido =
    opcoes.expandido ?? TOP_EXPANDIDO_CIDADES_RANKING_EXCLUSIVOS;
  const teto = Math.max(limite, expandido);
  const cortadas = cidades.slice(0, teto);
  const visiveis = cortadas.slice(0, limite);
  const resto = cortadas.slice(limite);

  let corpo = htmlLista(visiveis, 0);
  if (resto.length) {
    corpo +=
      `<details class="exc-cid-rank-mais">` +
      `<summary>Ver mais (${formatarInteiro(resto.length + visiveis.length)})</summary>` +
      `<div class="exc-cid-rank-mais-corpo">${htmlLista(resto, visiveis.length)}</div>` +
      `</details>`;
  }
  return corpo;
}

/**
 * HTML do bloco de resultados (lista padrão, filtrada com posição oficial,
 * ou vazio). Contas/HTML puros — sem DOM.
 */
export function htmlResultadoFiltroRankingCidadesExclusivos(
  cidades: readonly CidadeRankingExclusivos[],
  consulta: string,
  opcoes: { limite?: number; expandido?: number } = {},
): string {
  const q = consulta.trim();
  if (!q) return htmlListaPadraoRankingCidadesExclusivos(cidades, opcoes);

  const filtradas = filtrarCidadesRankingExclusivos(
    comPosicaoRankingCidadesExclusivos(cidades),
    q,
  );
  if (!filtradas.length) return htmlVazioFiltroRankingCidadesExclusivos();
  return htmlListaComPosicoes(filtradas);
}

/**
 * HTML do bloco recolhível. `""` quando não há cidades (ou só genéricos).
 * Top {@link TOP_CIDADES_RANKING_EXCLUSIVOS} visíveis; resto sob “Ver mais”
 * até {@link TOP_EXPANDIDO_CIDADES_RANKING_EXCLUSIVOS}. Inclui filtro rápido
 * por cidade/UF (posição oficial preservada ao filtrar).
 */
export function htmlRankingCidadesExclusivos(
  cidades: readonly CidadeRankingExclusivos[],
  tipo: TipoExclusivo,
  opcoes: {
    limite?: number;
    expandido?: number;
    /** Valor inicial do campo de filtro (opcional). */
    busca?: string;
  } = {},
): string {
  if (!cidades.length) return "";

  const rotulo = rotuloRankingCidadesExclusivos(tipo);
  const grupo = ROTULO_GRUPO_EXCLUSIVOS[tipo].toLowerCase();
  const meta =
    cidades.length === 1
      ? "1 cidade"
      : `${formatarInteiro(cidades.length)} cidades`;
  const busca = opcoes.busca ?? "";

  return (
    `<details class="exc-cid-rank" data-exc-cidades-ranking>` +
    `<summary class="exc-cid-rank-resumo">` +
    `<span class="exc-cid-rank-resumo-titulo">${esc(rotulo)}</span>` +
    `<span class="exc-cid-rank-resumo-meta">${esc(meta)}</span>` +
    `</summary>` +
    `<div class="exc-cid-rank-corpo">` +
    `<p class="exc-cid-rank-criterio">${esc(CRITERIO_RANKING_CIDADES_EXCLUSIVOS)} ` +
    `Abre a ficha do município com a visão de ${esc(grupo)}.</p>` +
    htmlCampoFiltroRankingCidadesExclusivos(busca) +
    `<div class="exc-cid-rank-resultado" data-exc-cid-rank-resultado>` +
    htmlResultadoFiltroRankingCidadesExclusivos(cidades, busca, opcoes) +
    `</div>` +
    `</div>` +
    `</details>`
  );
}

/**
 * Liga o filtro rápido no bloco já montado. Re-pinta a lista preservando a
 * posição oficial `#N`. Opera só sobre a lista recebida (já restrita a
 * carros OU motos).
 */
export function ligarFiltroRankingCidadesExclusivos(
  raiz: ParentNode,
  cidades: readonly CidadeRankingExclusivos[],
  opcoes: { limite?: number; expandido?: number } = {},
): void {
  const bloco = raiz.querySelector<HTMLElement>("[data-exc-cidades-ranking]");
  if (!bloco) return;
  const input = bloco.querySelector<HTMLInputElement>(
    "[data-exc-cid-rank-busca]",
  );
  const limparBtn = bloco.querySelector<HTMLButtonElement>(
    "[data-exc-cid-rank-limpar]",
  );
  const destino = bloco.querySelector<HTMLElement>(
    "[data-exc-cid-rank-resultado]",
  );
  if (!input || !destino) return;

  const pintar = (consulta: string) => {
    const q = consulta.trim();
    if (limparBtn) limparBtn.hidden = !q;
    destino.innerHTML = htmlResultadoFiltroRankingCidadesExclusivos(
      cidades,
      consulta,
      opcoes,
    );
  };

  input.addEventListener("input", () => pintar(input.value));
  input.addEventListener("search", () => pintar(input.value));
  limparBtn?.addEventListener("click", () => {
    input.value = "";
    pintar("");
    input.focus({ preventScroll: true });
  });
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

/**
 * Monta o ranking e devolve HTML + lista (para ligar o filtro sem re-agregar).
 */
export function montarSecaoRankingCidadesExclusivos(
  dados: Pick<Dados, "municipios" | "frota">,
  indice: Pick<IndiceMM, "modelos">,
  arquivos: readonly ArquivoMarca[],
  tipo: TipoExclusivo,
  filtro: FiltroGeoRankingCidadesExclusivos = {},
): { html: string; cidades: CidadeRankingExclusivos[] } {
  const cidades = rankingCidadesExclusivos(dados, indice, arquivos, filtro);
  return {
    html: htmlRankingCidadesExclusivos(cidades, tipo),
    cidades,
  };
}
