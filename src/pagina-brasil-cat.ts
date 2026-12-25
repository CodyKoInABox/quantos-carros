/**
 * Seletor de categoria de veículo em `#/brasil` (`?cat=`).
 * Atualiza KPIs nacionais, cartograma das 27 UFs e top UFs sem reload.
 * CSS isolado em `pagina-brasil-cat.css` + polimento em
 * `pagina-brasil-cat-moderno.css` (não edita `style.css` / `main.ts`).
 */

import "./pagina-brasil-cat.css";
import "./pagina-brasil-cat-moderno.css";

import {
  ehRotaBrasil,
  hashBrasil,
  temaRotaBrasil,
  type TemaBrasil,
} from "./brasil";
import type { Dados } from "./dados";
import { formatarInteiro, formatarPorMil } from "./format";
import { esc } from "./html";
import {
  htmlCartogramaUf,
  ligarCartogramaUf,
  normalizarTotaisPorUf,
  totalNacionalUf,
  type ControleCartogramaUf,
} from "./mapa-uf-cartograma";
import { pct } from "./municipio-mm";
import { agregarLugar, coluna, porMil } from "./regiao-estado";
import { HASH_BRASIL, hashEstado } from "./rotas";
import { prefereMovimentoReduzido } from "./movimento";
import { ordenarTipos, slugTipo } from "./selecao";
import type { Tipo } from "./selecao";
import { hashBrasilTema, rotuloBreadcrumbBrasilTema } from "./seo-metadados";
import { tipoPredominanteLugar } from "./territorio-ux";

/** Query param canônico (`#/brasil?cat=automovel`). */
export const PARAM_CAT_BRASIL = "cat";

/** Home / mapa (`#/`). */
export const HASH_INICIO_BRASIL = "#/";

/** Classe do breadcrumb nacional (reusa tipografia `.mun-breadcrumb`). */
export const CLASSE_BREADCRUMB_BRASIL = "mun-breadcrumb br-breadcrumb";

/** `aria-label` da trilha Início › Brasil › Categoria. */
export const ARIA_BREADCRUMB_BRASIL = "Você está em";

/** Quantidade padrão do ranking “Top UFs”. */
export const TOP_UFS_BRASIL = 5;

/**
 * Quantas linhas da distribuição por tipo ficam visíveis antes do
 * `<details class="br-cat-tipos-mais">` (divulgação progressiva).
 */
export const LIMITE_CAT_TIPOS_VISIVEL = 8;

/**
 * Categorias com pill visível no hero (as demais ficam no `<select>`).
 * Ordem fixa de destaque; filtrada pelas colunas reais da frota.
 */
export const CAT_PILLS_DESTAQUE_BRASIL = [
  "TOTAL",
  "AUTOMOVEL",
  "MOTOCICLETA",
  "MOTONETA",
  "CAMINHONETE",
  "UTILITARIO",
] as const;

export interface KpisCatBrasil {
  coluna: string;
  rotuloFrota: string;
  frota: number;
  porMilHab: number | null;
  /** Municípios cobertos (TOTAL) ou com a categoria > 0. */
  municipios: number;
  /** Rótulo do 3º KPI. */
  rotuloTerciario: string;
  /** Valor do 3º KPI (já formatado ou “–”). */
  valorTerciario: string;
  /** Rótulo do 4º KPI. */
  rotuloQuaternario: string;
  /** Valor do 4º KPI (HTML seguro já escapado quando tem link). */
  valorQuaternarioHtml: string;
}

export interface TopUfBrasil {
  uf: string;
  nome: string;
  qtd: number;
  /** Participação no total nacional da categoria (0–100). */
  pct: number | null;
  porMil: number | null;
}

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * Categorias reais: tipos de `meta.tipos` presentes em `frota.colunas`,
 * na ordem canônica do projeto (`ordenarTipos`).
 */
export function categoriasFrotaBrasil(
  frotaColunas: readonly string[],
  tipos: readonly Tipo[],
): Tipo[] {
  const set = new Set(frotaColunas);
  return ordenarTipos([...tipos]).filter((t) => set.has(t.coluna));
}

/** Resolve slug `?cat=` → coluna SENATRAN; inválido/ausente → TOTAL. */
export function colunaDeCatSlug(
  slug: string | null | undefined,
  tipos: readonly Tipo[],
): string {
  const s = (slug ?? "").trim().toLowerCase();
  if (!s || s === "total") return "TOTAL";
  const hit = tipos.find((t) => slugTipo(t.coluna) === s);
  return hit?.coluna ?? "TOTAL";
}

/** Lê `?cat=` do hash de `#/brasil`. Fora da rota → TOTAL. */
export function lerCatBrasil(hash: string, tipos: readonly Tipo[]): string {
  if (!ehRotaBrasil(hash)) return "TOTAL";
  const p = new URLSearchParams(partesHash(hash)[1]);
  return colunaDeCatSlug(p.get(PARAM_CAT_BRASIL), tipos);
}

/**
 * Hash canônico de `#/brasil` com `?cat=` (omitido no TOTAL).
 * Preserva `q`, `ord` e demais params já presentes em `#/brasil`.
 */
export function hashBrasilComCat(
  coluna: string,
  hashAtual: string = "",
  tipos: readonly Tipo[] = [],
): string {
  const base = hashBrasil(
    ehRotaBrasil(hashAtual)
      ? (new URLSearchParams(partesHash(hashAtual)[1]).get("q") ?? "")
      : "",
    hashAtual,
  );
  const [path, qs] = partesHash(base);
  const p = new URLSearchParams(qs);
  const conhecida =
    coluna === "TOTAL" || tipos.some((t) => t.coluna === coluna);
  const efetiva = conhecida ? coluna : "TOTAL";
  if (efetiva === "TOTAL") p.delete(PARAM_CAT_BRASIL);
  else p.set(PARAM_CAT_BRASIL, slugTipo(efetiva));
  const out = p.toString().replace(/\+/g, "%20");
  return path + (out ? "?" + out : "");
}

/**
 * Atualiza `?cat=` via `history.replaceState` (não polui o histórico).
 * Retorna o hash canônico.
 */
export function sincronizarCatBrasil(
  coluna: string,
  deps: {
    hashAtual?: string;
    tipos?: readonly Tipo[];
    replaceState?: (data: unknown, unused: string, url: string) => void;
  } = {},
): string {
  const hashAtual =
    deps.hashAtual ?? (typeof location !== "undefined" ? location.hash : "");
  const replaceState =
    deps.replaceState ??
    ((data, unused, url) => {
      history.replaceState(data, unused, url);
    });
  const tipos = deps.tipos ?? [];
  const novo = hashBrasilComCat(coluna, hashAtual, tipos);
  if (novo !== hashAtual) replaceState(null, "", novo);
  return novo;
}

/** Totais por UF para a coluna SENATRAN (27 UFs). */
export function totaisUfPorCategoria(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
  colunaNome: string,
): Map<string, number> {
  const bruto: Record<string, number> = {};
  for (const uf of Object.keys(dados.meta.ufs)) {
    const a = agregarLugar(dados, [uf]);
    bruto[uf] =
      colunaNome === "TOTAL" ? a.total : coluna(dados.frota, a, colunaNome);
  }
  return normalizarTotaisPorUf(bruto);
}

/** Top N UFs pela quantidade da categoria (empate: nome pt-BR). */
export function topUfsPorCategoria(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
  colunaNome: string,
  n: number = TOP_UFS_BRASIL,
): TopUfBrasil[] {
  const totais = totaisUfPorCategoria(dados, colunaNome);
  const totalNac = totalNacionalUf(totais);
  const linhas: TopUfBrasil[] = [];
  for (const [uf, qtd] of totais) {
    if (!(qtd > 0)) continue;
    const a = agregarLugar(dados, [uf]);
    linhas.push({
      uf,
      nome: dados.meta.ufs[uf] ?? uf,
      qtd,
      pct: totalNac > 0 ? (qtd / totalNac) * 100 : null,
      porMil: porMil(qtd, a.populacao),
    });
  }
  linhas.sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"));
  return linhas.slice(0, Math.max(0, n));
}

function rotuloTipo(colunaNome: string, tipos: readonly Tipo[]): string {
  if (colunaNome === "TOTAL") return "Frota total";
  return tipos.find((t) => t.coluna === colunaNome)?.rotulo ?? colunaNome;
}

/** Rótulo curto da categoria para breadcrumb (TOTAL → ausente). */
export function rotuloBreadcrumbCatBrasil(
  colunaNome: string,
  tipos: readonly Tipo[],
): string | null {
  if (colunaNome === "TOTAL") return null;
  const hit = tipos.find((t) => t.coluna === colunaNome);
  return hit?.rotulo ?? null;
}

function itemBreadcrumbBrasil(
  href: string,
  rotulo: string,
  atual = false,
): string {
  const aria = atual ? ' aria-current="page"' : "";
  return `<li><a href="${esc(href)}"${aria}>${esc(rotulo)}</a></li>`;
}

/**
 * Trilha clara: Início › Brasil (hub), Início › Brasil › &lt;Categoria&gt;
 * (`?cat=`) ou Início › Brasil › &lt;Tema&gt; (`#/brasil/<tema>`).
 * Com tema ativo, Brasil volta a `#/brasil`; a folha tem `aria-current="page"`.
 */
export function htmlBreadcrumbBrasil(
  colunaNome: string,
  tipos: readonly Tipo[],
  tema: TemaBrasil | null = null,
): string {
  const rotuloTema = tema ? rotuloBreadcrumbBrasilTema(tema) : null;
  // Tema de `#/brasil/<tema>` tem prioridade sobre `?cat=` na migalha.
  const rotuloCat = rotuloTema
    ? null
    : rotuloBreadcrumbCatBrasil(colunaNome, tipos);
  const naFolha = !!(rotuloTema || rotuloCat);
  let itens =
    itemBreadcrumbBrasil(HASH_INICIO_BRASIL, "Início") +
    itemBreadcrumbBrasil(HASH_BRASIL, "Brasil", !naFolha);
  if (rotuloTema && tema) {
    itens += itemBreadcrumbBrasil(hashBrasilTema(tema), rotuloTema, true);
  } else if (rotuloCat) {
    itens += itemBreadcrumbBrasil(
      hashBrasilComCat(colunaNome, "", tipos),
      rotuloCat,
      true,
    );
  }
  return (
    `<nav class="${CLASSE_BREADCRUMB_BRASIL}" data-br-breadcrumb ` +
    `aria-label="${ARIA_BREADCRUMB_BRASIL}">` +
    `<ol>${itens}</ol></nav>`
  );
}

/** KPIs nacionais reativos à categoria. */
export function calcularKpisCatBrasil(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
  colunaNome: string,
  tipos: readonly Tipo[],
): KpisCatBrasil {
  const br = agregarLugar(dados, null);
  const frota =
    colunaNome === "TOTAL" ? br.total : coluna(dados.frota, br, colunaNome);
  const porMilHab = porMil(frota, br.populacao);
  const rotuloFrota = rotuloTipo(colunaNome, tipos);

  if (colunaNome === "TOTAL") {
    const pred = tipoPredominanteLugar(dados.frota.colunas, br.colunas, tipos);
    return {
      coluna: "TOTAL",
      rotuloFrota,
      frota,
      porMilHab,
      municipios: br.municipios,
      rotuloTerciario: "Municípios",
      valorTerciario: formatarInteiro(br.municipios),
      rotuloQuaternario: "Tipo predominante",
      valorQuaternarioHtml: pred ? esc(pred.rotulo) : "–",
    };
  }

  const idx = dados.frota.colunas.indexOf(colunaNome);
  let munComCat = 0;
  if (idx >= 0) {
    for (const codigo of Object.keys(dados.municipios)) {
      const linha = dados.frota.municipios[codigo] ?? [];
      if ((linha[idx] ?? 0) > 0) munComCat += 1;
    }
  }

  const top = topUfsPorCategoria(dados, colunaNome, 1)[0];
  const pctFrota =
    br.total > 0 && Number.isFinite(frota) ? (frota / br.total) * 100 : null;

  return {
    coluna: colunaNome,
    rotuloFrota,
    frota,
    porMilHab,
    municipios: munComCat,
    rotuloTerciario: "% da frota",
    valorTerciario: pctFrota === null ? "–" : pct(pctFrota, 100),
    rotuloQuaternario: "UF líder",
    valorQuaternarioHtml: top
      ? `<a class="mun-kpi-link" href="${esc(hashEstado(top.uf))}">${esc(top.nome)} (${esc(top.uf)})</a>`
      : "–",
  };
}

/** Markup dos 4 KPIs (valores em `tabular-nums`). */
export function htmlKpisCatBrasil(k: KpisCatBrasil): string {
  const taxa = k.porMilHab === null ? "–" : formatarPorMil(k.porMilHab);
  return (
    `<dl class="resumo mun-kpis" data-br-kpis aria-label="Indicadores da frota">` +
    `<div><dt>${esc(k.rotuloFrota)}</dt><dd class="br-cat-num">${esc(formatarInteiro(k.frota))}</dd></div>` +
    `<div><dt>Veículos por 1.000 hab.</dt><dd class="br-cat-num">${esc(taxa)}</dd></div>` +
    `<div><dt>${esc(k.rotuloTerciario)}</dt><dd class="br-cat-num">${esc(k.valorTerciario)}</dd></div>` +
    `<div><dt>${esc(k.rotuloQuaternario)}</dt><dd class="br-cat-num">${k.valorQuaternarioHtml}</dd></div>` +
    `</dl>`
  );
}

/** Pills em destaque presentes na frota (máx. 6), na ordem canônica de destaque. */
export function categoriasDestaqueBrasil(
  frotaColunas: readonly string[],
  tipos: readonly Tipo[],
): Tipo[] {
  const porColuna = new Map(
    categoriasFrotaBrasil(frotaColunas, tipos).map((t) => [t.coluna, t]),
  );
  const pills: Tipo[] = [];
  for (const col of CAT_PILLS_DESTAQUE_BRASIL) {
    const t = porColuna.get(col);
    if (t) pills.push(t);
  }
  return pills;
}

/** Parte tipos em destaque + cauda longa (recolhida sob demanda). */
export function partirCatTiposVisivel<T>(
  itens: readonly T[],
  limite = LIMITE_CAT_TIPOS_VISIVEL,
): { visiveis: T[]; resto: T[] } {
  if (itens.length <= limite) return { visiveis: [...itens], resto: [] };
  return {
    visiveis: itens.slice(0, limite) as T[],
    resto: itens.slice(limite) as T[],
  };
}

/**
 * Concatena a tabela principal com `<details class="br-cat-tipos-mais">`
 * quando há tipos além do limite. `summary` é texto curto controlado.
 */
export function htmlComCatTiposMais(
  htmlPrincipal: string,
  htmlResto: string | null,
  summary: string,
): string {
  if (!htmlResto) return htmlPrincipal;
  return (
    htmlPrincipal +
    `<details class="br-cat-tipos-mais">` +
    `<summary>${esc(summary)}</summary>` +
    `<div class="br-cat-tipos-mais-corpo">${htmlResto}</div>` +
    `</details>`
  );
}

/** Barra compacta: pills das categorias comuns + `<select>` com todas (SENATRAN). */
export function htmlSeletorCatBrasil(
  frotaColunas: readonly string[],
  tipos: readonly Tipo[],
  ativo: string,
): string {
  const cats = categoriasFrotaBrasil(frotaColunas, tipos);
  // Garante TOTAL primeiro mesmo se a lista vier sem ele.
  const lista = cats.some((t) => t.coluna === "TOTAL")
    ? cats
    : [{ coluna: "TOTAL", rotulo: "Total" }, ...cats];
  const pillsLista = categoriasDestaqueBrasil(frotaColunas, tipos);
  const temPillAtiva = pillsLista.some((t) => t.coluna === ativo);

  const botoes = pillsLista
    .map((t) => {
      const on = t.coluna === ativo;
      const slug = slugTipo(t.coluna);
      // Roving tabindex: foco inicial na ativa, ou na primeira se a ativa
      // estiver só no <select>.
      const foco = on || (!temPillAtiva && t === pillsLista[0]) ? "0" : "-1";
      return (
        `<button type="button" class="br-cat-pill${on ? " br-cat-pill--ativo" : ""}" ` +
        `role="tab" id="br-cat-${esc(slug)}" ` +
        `data-br-cat="${esc(t.coluna)}" data-br-cat-slug="${esc(slug)}" ` +
        `aria-pressed="${on ? "true" : "false"}" ` +
        `aria-selected="${on ? "true" : "false"}" ` +
        `tabindex="${foco}">` +
        `${esc(t.rotulo)}` +
        `</button>`
      );
    })
    .join("");

  const opcoes = lista
    .map((t) => {
      const sel = t.coluna === ativo ? " selected" : "";
      return (
        `<option value="${esc(t.coluna)}" data-br-cat-slug="${esc(slugTipo(t.coluna))}"${sel}>` +
        `${esc(t.rotulo)}` +
        `</option>`
      );
    })
    .join("");

  return (
    `<div class="br-cat" data-br-cat-wrap>` +
    `<div class="br-cat-barra">` +
    `<div class="br-cat-seletor" role="tablist" aria-label="Categorias em destaque">` +
    botoes +
    `</div>` +
    `<label class="br-cat-mais">` +
    `<span class="br-cat-mais-rotulo" aria-hidden="true">Mais</span>` +
    `<span class="sr-only">Mais categorias</span>` +
    `<select class="br-cat-mais-select" data-br-cat-select ` +
    `aria-label="Todas as categorias de veículo">` +
    opcoes +
    `</select>` +
    `</label>` +
    `</div>` +
    `</div>`
  );
}

/** Lista compacta do top UFs (cartões com barra proporcional). */
export function htmlTopUfsBrasil(
  top: readonly TopUfBrasil[],
  rotuloCat: string,
): string {
  if (!top.length) {
    return (
      `<div class="br-top-ufs" data-br-top-ufs>` +
      `<h3 class="br-top-ufs-titulo">Top UFs</h3>` +
      `<p class="nota">Nenhuma UF com ${esc(rotuloCat.toLowerCase())} neste recorte.</p>` +
      `</div>`
    );
  }
  const maxQtd = Math.max(0, ...top.map((u) => u.qtd));
  const itens = top
    .map((u, i) => {
      const part = u.pct === null ? "–" : pct(u.pct, 100);
      const barra =
        maxQtd > 0 && Number.isFinite(u.qtd)
          ? Math.min(100, Math.max(0, (u.qtd / maxQtd) * 100)).toFixed(1)
          : "0.0";
      return (
        `<li class="br-top-ufs-item">` +
        `<span class="br-top-ufs-pos br-cat-num" aria-hidden="true">${i + 1}</span>` +
        `<a class="br-top-ufs-nome" href="${esc(hashEstado(u.uf))}">` +
        `${esc(u.nome)} <span class="br-top-ufs-sigla">(${esc(u.uf)})</span>` +
        `</a>` +
        `<span class="br-top-ufs-qtd br-cat-num">${esc(formatarInteiro(u.qtd))}</span>` +
        `<span class="br-top-ufs-pct br-cat-num">${part}</span>` +
        `<span class="br-top-ufs-barra" aria-hidden="true">` +
        `<span style="width:${barra}%"></span>` +
        `</span>` +
        `</li>`
      );
    })
    .join("");
  return (
    `<div class="br-top-ufs" data-br-top-ufs>` +
    `<h3 class="br-top-ufs-titulo">Top UFs · ${esc(rotuloCat)}</h3>` +
    `<ol class="br-top-ufs-lista" aria-label="Estados com mais ${esc(rotuloCat.toLowerCase())}">` +
    itens +
    `</ol>` +
    `</div>`
  );
}

/** Cartograma HTML para a categoria (sem listeners). */
export function htmlCartogramaCatBrasil(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
  colunaNome: string,
  rotuloCat: string,
): string {
  const totais = totaisUfPorCategoria(dados, colunaNome);
  return htmlCartogramaUf({
    totais,
    nomes: dados.meta.ufs,
    idPrefixo: "br-cat-cartouf",
    titulo: `Concentração por UF · ${rotuloCat}`,
    ariaLabel: `Cartograma das 27 UFs do Brasil — ${rotuloCat}`,
    statusSemFiltro:
      "Toque numa UF para abrir a página do estado. Total nacional desta categoria abaixo.",
    acaoFiltro: "Clique para abrir a página deste estado.",
    semUnidades: "Sem unidades desta categoria neste estado.",
  });
}

/** Seção aberta: cartograma + top UFs. */
export function htmlSecaoDistribuicaoUfBrasil(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
  colunaNome: string,
  tipos: readonly Tipo[],
): string {
  const rotulo =
    colunaNome === "TOTAL"
      ? "Total"
      : (tipos.find((t) => t.coluna === colunaNome)?.rotulo ?? colunaNome);
  const top = topUfsPorCategoria(dados, colunaNome, TOP_UFS_BRASIL);
  return (
    `<section id="br-distribuicao-uf" class="secao br-secao-aberta mun-secao-alvo br-dist-uf" data-br-dist-uf>` +
    `<h2 class="mun-secao-titulo">Distribuição por UF</h2>` +
    `<p class="nota br-dist-uf-intro">Frota nacional por estado para a categoria selecionada. Clique numa UF no mapa ou no ranking para abrir a página dela.</p>` +
    `<div class="br-dist-uf-grade">` +
    `<div class="br-dist-uf-carto" data-br-cartograma>` +
    htmlCartogramaCatBrasil(dados, colunaNome, rotulo) +
    `</div>` +
    htmlTopUfsBrasil(top, rotulo) +
    `</div>` +
    `</section>`
  );
}

export interface ControleCatBrasil {
  coluna: () => string;
  setColuna: (coluna: string) => void;
  destruir: () => void;
}

/**
 * Liga o seletor: clique / teclado atualiza URL, KPIs, cartograma e top UFs.
 * `selection by activation` (Enter/Espaço) — setas só movem o foco.
 */
export function ligarSeletorCatBrasil(
  raiz: HTMLElement,
  dados: Dados,
  deps: {
    colunaInicial?: string;
    onColuna?: (coluna: string) => void;
  } = {},
): ControleCatBrasil {
  const tipos = ordenarTipos(dados.meta.tipos);
  let atual =
    deps.colunaInicial ??
    lerCatBrasil(
      typeof location !== "undefined" ? location.hash : "#/brasil",
      tipos,
    );
  if (!tipos.some((t) => t.coluna === atual)) atual = "TOTAL";

  let cartouf: ControleCartogramaUf | null = null;

  const seletor = () => raiz.querySelector<HTMLElement>(".br-cat-seletor");
  const selectCat = () =>
    raiz.querySelector<HTMLSelectElement>("[data-br-cat-select]");
  const pills = () => [
    ...(seletor()?.querySelectorAll<HTMLButtonElement>("[data-br-cat]") ?? []),
  ];

  const marcarOverflowSeletor = () => {
    const el = seletor();
    if (!el) return;
    const overflow = el.scrollWidth > el.clientWidth + 1;
    el.classList.toggle("br-cat-seletor--overflow", overflow);
  };

  const ligarCartograma = () => {
    cartouf?.destruir();
    cartouf = null;
    const host = raiz.querySelector<HTMLElement>("[data-br-cartograma]");
    if (!host) return;
    cartouf = ligarCartogramaUf(host, {
      onFiltro: (uf) => {
        if (!uf) return;
        if (typeof location !== "undefined") location.hash = hashEstado(uf);
      },
      acaoFiltro: "Clique para abrir a página deste estado.",
      statusSemFiltro:
        "Toque numa UF para abrir a página do estado. Total nacional desta categoria abaixo.",
    });
  };

  const pintarSeletor = () => {
    const lista = pills();
    const temPillAtiva = lista.some(
      (b) => b.getAttribute("data-br-cat") === atual,
    );
    for (const [i, btn] of lista.entries()) {
      const col = btn.getAttribute("data-br-cat") ?? "";
      const on = col === atual;
      btn.classList.toggle("br-cat-pill--ativo", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on || (!temPillAtiva && i === 0) ? 0 : -1;
    }
    const sel = selectCat();
    if (sel && sel.value !== atual) sel.value = atual;
    marcarOverflowSeletor();
  };

  const redesenharPainel = () => {
    const k = calcularKpisCatBrasil(dados, atual, tipos);
    const kpisHost =
      raiz.querySelector<HTMLElement>("[data-br-kpis]") ??
      raiz.querySelector<HTMLElement>(".mun-kpis");
    if (kpisHost) {
      const html = htmlKpisCatBrasil(k);
      // Substitui o <dl> inteiro para manter data-br-kpis.
      kpisHost.outerHTML = html;
    }

    const bcHost = raiz.querySelector<HTMLElement>("[data-br-breadcrumb]");
    if (bcHost) {
      const hash = typeof location !== "undefined" ? location.hash : "#/brasil";
      bcHost.outerHTML = htmlBreadcrumbBrasil(
        atual,
        tipos,
        temaRotaBrasil(hash),
      );
    }

    const rotulo =
      atual === "TOTAL"
        ? "Total"
        : (tipos.find((t) => t.coluna === atual)?.rotulo ?? atual);

    const cartoHost = raiz.querySelector<HTMLElement>("[data-br-cartograma]");
    if (cartoHost) {
      cartouf?.destruir();
      cartouf = null;
      cartoHost.innerHTML = htmlCartogramaCatBrasil(dados, atual, rotulo);
      ligarCartograma();
    }

    const topHost = raiz.querySelector<HTMLElement>("[data-br-top-ufs]");
    if (topHost) {
      topHost.outerHTML = htmlTopUfsBrasil(
        topUfsPorCategoria(dados, atual, TOP_UFS_BRASIL),
        rotulo,
      );
    }

    pintarSeletor();
  };

  const setColuna = (colunaNome: string) => {
    const prox = tipos.some((t) => t.coluna === colunaNome)
      ? colunaNome
      : "TOTAL";
    if (prox === atual) {
      pintarSeletor();
      return;
    }
    atual = prox;
    sincronizarCatBrasil(atual, { tipos });
    redesenharPainel();
    deps.onColuna?.(atual);
    const ativo = pills().find((b) => b.getAttribute("data-br-cat") === atual);
    ativo?.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: prefereMovimentoReduzido() ? "auto" : "smooth",
    });
  };

  const onClick = (ev: Event) => {
    const t = ev.target as Element | null;
    const btn = t?.closest?.("button[data-br-cat]") as HTMLButtonElement | null;
    if (!btn || !raiz.contains(btn)) return;
    const col = btn.getAttribute("data-br-cat") ?? "TOTAL";
    setColuna(col);
  };

  const onChangeSelect = (ev: Event) => {
    const t = ev.target as Element | null;
    if (!t?.matches?.("[data-br-cat-select]")) return;
    const sel = t as HTMLSelectElement;
    setColuna(sel.value || "TOTAL");
  };

  const onKey = (ev: KeyboardEvent) => {
    const t = ev.target as HTMLElement | null;
    if (!t?.matches?.("button[data-br-cat]")) return;
    const lista = pills();
    if (!lista.length) return;
    const i = lista.indexOf(t as HTMLButtonElement);
    if (i < 0) return;
    let prox: number | null = null;
    if (ev.key === "ArrowRight" || ev.key === "ArrowDown")
      prox = (i + 1) % lista.length;
    else if (ev.key === "ArrowLeft" || ev.key === "ArrowUp")
      prox = (i - 1 + lista.length) % lista.length;
    else if (ev.key === "Home") prox = 0;
    else if (ev.key === "End") prox = lista.length - 1;
    if (prox === null) return;
    ev.preventDefault();
    lista[prox]?.focus({ preventScroll: true });
    lista[prox]?.scrollIntoView({ block: "nearest", inline: "nearest" });
  };

  const onResize = () => marcarOverflowSeletor();

  raiz.addEventListener("click", onClick);
  raiz.addEventListener("change", onChangeSelect);
  raiz.addEventListener("keydown", onKey);
  if (typeof window !== "undefined") {
    window.addEventListener("resize", onResize, { passive: true });
  }
  ligarCartograma();
  pintarSeletor();

  return {
    coluna: () => atual,
    setColuna,
    destruir: () => {
      raiz.removeEventListener("click", onClick);
      raiz.removeEventListener("change", onChangeSelect);
      raiz.removeEventListener("keydown", onKey);
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", onResize);
      }
      cartouf?.destruir();
      cartouf = null;
    },
  };
}
