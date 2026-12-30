/**
 * Hero, KPIs, ações rápidas e navegação por seções das páginas territoriais
 * (#/brasil, #/regiao/:slug, #/estado/:uf), no mesmo padrão visual de #/municipio.
 * Orientação do topo em estado/região: breadcrumb + faixa Explorar (descoberta).
 */

import "./territorio-nav-pills-moderno.css";
import "./territorio-ux-moderno.css";
import "./mais-acoes-menu-moderno.css";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import { linkMapaFoco } from "./foco-mapa";
import { botaoCopiarResumo } from "./copiar-resumo";
import { prefereMovimentoReduzido } from "./movimento";
import {
  botaoCartaoImagem,
  TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
} from "./cartao-imagem-botao";
import { hashComparar } from "./comparar";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";
import {
  criarBotaoFavorito,
  itemFavoritoEstado,
  itemFavoritoRegiao,
} from "./favoritos";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type LocalPesquisa,
} from "./pesquisa";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  hashExclusivosEstado,
  hashExclusivosRegiao,
  hashExclusivosUf,
  type TipoExclusivo,
} from "./exclusivos";
import {
  ESTADO_PADRAO as ESTADO_RANKING_MUN_PADRAO,
  hashRankingMunicipios,
} from "./ranking-municipios-estado";
import {
  HASH_BRASIL,
  hashEstado,
  hashRegiao,
  type TemaEstadoRegiao,
} from "./rotas";
import { porMil } from "./regiao-estado";
import type { AgregadoLugar } from "./regiao-estado";
import { regiaoDaUf } from "./regiao-estado-base";
import { pct } from "./municipio-mm";
import { rotuloBreadcrumbEstadoRegiaoTema } from "./seo-metadados";
import type { Tipo } from "./selecao";

/** Home / mapa (`#/`) — âncora do breadcrumb `Início`. */
export const HASH_INICIO_TERRITORIO = "#/";

/** Comparador de estados (descoberta em `#/estado/:uf`). */
export const HASH_COMPARAR_ESTADOS_DESCOBERTA = "#/comparar/estados";

/** Comparador de regiões (descoberta em `#/regiao/:slug`). */
export const HASH_COMPARAR_REGIOES_DESCOBERTA = "#/comparar/regioes";

/** Ranking de cidades / municípios. */
export const HASH_RANKING_MUNICIPIOS_DESCOBERTA = "#/ranking/municipios";

/** Ranking de estados. */
export const HASH_RANKING_ESTADOS_DESCOBERTA = "#/ranking/estados";

/** Classe do wrapper breadcrumb + Explorar. */
export const CLASSE_ORIENTACAO_LUGAR = "lug-orientacao";

/** Classe do breadcrumb territorial (reusa tipografia `.mun-breadcrumb`). */
export const CLASSE_BREADCRUMB_LUGAR = "mun-breadcrumb lug-breadcrumb";

/** Id estável da faixa de descoberta no topo de estado/região. */
export const ID_LUG_DESCOBERTA = "lug-descoberta-atalhos";

/** `aria-label` da trilha Início › Brasil › …. */
export const ARIA_BREADCRUMB_LUGAR = "Você está em";

/** `aria-label` da faixa Explorar em `#/estado/:uf`. */
export const ARIA_DESCOBERTA_ESTADO = "Explorar a partir deste estado";

/** `aria-label` da faixa Explorar em `#/regiao/:slug`. */
export const ARIA_DESCOBERTA_REGIAO = "Explorar a partir desta região";

/** Item da faixa de descoberta (estado ou região). */
export interface AtalhoDescobertaLugar {
  href: string;
  rotulo: string;
}

/** Link `#/ranking/municipios` filtrado por UF. */
function hashRankingsEstado(uf: string): string {
  return hashRankingMunicipios({
    ...ESTADO_RANKING_MUN_PADRAO,
    uf: uf.toUpperCase(),
    regiao: null,
  });
}

/** Link `#/ranking/municipios` filtrado por região. */
function hashRankingsRegiao(slug: string): string {
  return hashRankingMunicipios({
    ...ESTADO_RANKING_MUN_PADRAO,
    regiao: slug.toLowerCase(),
    uf: null,
  });
}

/**
 * Prefixo estável dos ids de seção (rolagem sem alterar o hash SPA).
 * Inclui `#exclusivos-estado` / `#exclusivos-regiao` (atalho Exclusivos).
 */
const PREFIXO_SECAO = /^(br|lug)-[a-z0-9-]+$|^exclusivos-(estado|regiao)$/i;

export type EscopoTerritorio = "brasil" | "regiao" | "estado";

/** Âncoras da navegação rápida por escopo. */
export function secoesNavTerritorio(
  escopo: EscopoTerritorio,
): readonly { id: string; rotulo: string }[] {
  const prefixo = escopo === "brasil" ? "br" : "lug";
  const lugares =
    escopo === "brasil"
      ? { id: `${prefixo}-lugares`, rotulo: "Municípios / Estados" }
      : escopo === "regiao"
        ? { id: `${prefixo}-municipios`, rotulo: "Municípios / Estados" }
        : { id: `${prefixo}-municipios`, rotulo: "Municípios" };
  /** Alvo `#exclusivos-estado` / `#exclusivos-regiao` (abre o painel pai). */
  const exclusivos =
    escopo === "estado"
      ? { id: "exclusivos-estado", rotulo: "Exclusivos" }
      : escopo === "regiao"
        ? { id: "exclusivos-regiao", rotulo: "Exclusivos" }
        : null;
  return [
    { id: `${prefixo}-visao`, rotulo: "Visão geral" },
    { id: `${prefixo}-tipos`, rotulo: "Tipos de veículo" },
    { id: `${prefixo}-cor-combustivel`, rotulo: "Cor e combustível" },
    { id: `${prefixo}-ano-potencia`, rotulo: "Ano e potência" },
    { id: `${prefixo}-marcas`, rotulo: "Marcas e modelos" },
    ...(exclusivos ? [exclusivos] : []),
    lugares,
    { id: `${prefixo}-evolucao`, rotulo: "Evolução" },
  ] as const;
}

/** Link `#/pesquisa` pré-filtrado para o local territorial. */
export function hashPesquisaLocal(local: LocalPesquisa): string {
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO, local });
}

export function hashPesquisaBrasil(): string {
  return hashPesquisaLocal({ tipo: "brasil" });
}

export function hashPesquisaRegiao(slug: string): string {
  return hashPesquisaLocal({ tipo: "regiao", slug });
}

export function hashPesquisaEstado(uf: string): string {
  return hashPesquisaLocal({ tipo: "uf", uf: uf.toUpperCase() });
}

/** Tipo de veículo (exceto TOTAL) com maior frota no agregado. */
export function tipoPredominanteLugar(
  frotaColunas: readonly string[],
  agregadoColunas: readonly number[],
  tipos: readonly Tipo[],
): { coluna: string; rotulo: string; qtd: number } | null {
  const idx = (c: string) => frotaColunas.indexOf(c);
  let melhor: { coluna: string; rotulo: string; qtd: number } | null = null;
  for (const t of tipos) {
    if (t.coluna === "TOTAL") continue;
    const i = idx(t.coluna);
    if (i < 0) continue;
    const qtd = agregadoColunas[i] ?? 0;
    if (!melhor || qtd > melhor.qtd)
      melhor = { coluna: t.coluna, rotulo: t.rotulo, qtd };
  }
  return melhor && melhor.qtd > 0 ? melhor : null;
}

/** Item do breadcrumb (`<li><a>…</a></li>`). */
function itemBreadcrumbLugar(
  href: string,
  rotulo: string,
  atual = false,
): string {
  const aria = atual ? ' aria-current="page"' : "";
  return `<li><a href="${esc(href)}"${aria}>${esc(rotulo)}</a></li>`;
}

/**
 * Deep-link `#/exclusivos` filtrado pela UF e pelo grupo (carros ≠ motos).
 * Carros: `#/exclusivos?uf=<uf>` · Motos: `#/exclusivos?cat=motos-exclusivas&uf=<uf>`.
 */
export function hashExclusivosUfLugar(
  uf: string,
  tipo: TipoExclusivo = "carros",
): string {
  const u = uf.trim().toUpperCase();
  if (tipo === "carros") return hashExclusivosUf(u);
  return hashExclusivosEstado({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    categoria: "motos-exclusivas",
    uf: u,
  });
}

/**
 * Deep-link `#/exclusivos` filtrado pela região e pelo grupo (carros ≠ motos).
 * Carros: `#/exclusivos?regiao=<slug>` ·
 * Motos: `#/exclusivos?cat=motos-exclusivas&regiao=<slug>`.
 */
export function hashExclusivosRegiaoLugar(
  slug: string,
  tipo: TipoExclusivo = "carros",
): string {
  const regiao = slug.trim().toLowerCase();
  if (tipo === "carros") return hashExclusivosRegiao(regiao);
  return hashExclusivosEstado({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    categoria: "motos-exclusivas",
    regiao,
  });
}

/**
 * Breadcrumb Início › Brasil › Região › Estado (página atual).
 * Com `tema`, o estado vira link para `#/estado/:uf` e o tema
 * (`Marcas`, `Combustível`, …) fecha a trilha com `aria-current="page"`.
 * Links reais: `#/`, `#/brasil`, `#/regiao/<regiao>`, `#/estado/<uf>`.
 */
export function htmlBreadcrumbEstado(
  uf: string,
  nomeEstado: string,
  tema?: TemaEstadoRegiao | null,
): string {
  const regiao = regiaoDaUf(uf);
  const ufNorm = uf.trim().toUpperCase();
  return (
    `<nav class="${CLASSE_BREADCRUMB_LUGAR}" data-lug-breadcrumb ` +
    `aria-label="${ARIA_BREADCRUMB_LUGAR}">` +
    `<ol>` +
    itemBreadcrumbLugar(HASH_INICIO_TERRITORIO, "Início") +
    itemBreadcrumbLugar(HASH_BRASIL, "Brasil") +
    (regiao ? itemBreadcrumbLugar(hashRegiao(regiao.slug), regiao.nome) : "") +
    itemBreadcrumbLugar(
      hashEstado(ufNorm),
      `${nomeEstado} (${ufNorm})`,
      !tema,
    ) +
    (tema
      ? itemBreadcrumbLugar(
          hashEstado(ufNorm, tema),
          rotuloBreadcrumbEstadoRegiaoTema(tema),
          true,
        )
      : "") +
    `</ol></nav>`
  );
}

/**
 * Breadcrumb Início › Brasil › Região (página atual).
 * Com `tema`, a região vira link para `#/regiao/:slug` e o tema
 * fecha a trilha com `aria-current="page"`.
 * Links reais: `#/`, `#/brasil`, `#/regiao/<slug>`.
 */
export function htmlBreadcrumbRegiao(
  slug: string,
  nome: string,
  tema?: TemaEstadoRegiao | null,
): string {
  return (
    `<nav class="${CLASSE_BREADCRUMB_LUGAR}" data-lug-breadcrumb ` +
    `aria-label="${ARIA_BREADCRUMB_LUGAR}">` +
    `<ol>` +
    itemBreadcrumbLugar(HASH_INICIO_TERRITORIO, "Início") +
    itemBreadcrumbLugar(HASH_BRASIL, "Brasil") +
    itemBreadcrumbLugar(hashRegiao(slug), nome, !tema) +
    (tema
      ? itemBreadcrumbLugar(
          hashRegiao(slug, tema),
          rotuloBreadcrumbEstadoRegiaoTema(tema),
          true,
        )
      : "") +
    `</ol></nav>`
  );
}

/**
 * Caminhos principais a partir de `#/estado/:uf`: comparar estados,
 * rankings (cidades / estados) e exclusivos (carros ≠ motos) filtrados pela UF.
 */
export function atalhosDescobertaEstado(
  uf: string,
): readonly AtalhoDescobertaLugar[] {
  const ufNorm = uf.trim().toUpperCase();
  return [
    {
      href: HASH_COMPARAR_ESTADOS_DESCOBERTA,
      rotulo: "Comparar este estado",
    },
    {
      href: HASH_RANKING_MUNICIPIOS_DESCOBERTA,
      rotulo: "Ranking de cidades",
    },
    {
      href: HASH_RANKING_ESTADOS_DESCOBERTA,
      rotulo: "Ranking de estados",
    },
    {
      href: hashExclusivosUfLugar(ufNorm, "carros"),
      rotulo: "Carros exclusivos",
    },
    {
      href: hashExclusivosUfLugar(ufNorm, "motos"),
      rotulo: "Motos exclusivas",
    },
  ];
}

/**
 * Caminhos principais a partir de `#/regiao/:slug`: comparar regiões,
 * rankings (cidades / estados) e exclusivos (carros ≠ motos) filtrados pela região.
 */
export function atalhosDescobertaRegiao(
  slug: string,
): readonly AtalhoDescobertaLugar[] {
  const regiao = slug.trim().toLowerCase();
  return [
    {
      href: HASH_COMPARAR_REGIOES_DESCOBERTA,
      rotulo: "Comparar esta região",
    },
    {
      href: HASH_RANKING_MUNICIPIOS_DESCOBERTA,
      rotulo: "Ranking de cidades",
    },
    {
      href: HASH_RANKING_ESTADOS_DESCOBERTA,
      rotulo: "Ranking de estados",
    },
    {
      href: hashExclusivosRegiaoLugar(regiao, "carros"),
      rotulo: "Carros exclusivos",
    },
    {
      href: hashExclusivosRegiaoLugar(regiao, "motos"),
      rotulo: "Motos exclusivas",
    },
  ];
}

/** Markup da faixa Explorar a partir de uma lista de atalhos. */
function htmlFaixaDescobertaLugar(
  itens: readonly AtalhoDescobertaLugar[],
  ariaLabel: string,
): string {
  const links = itens
    .map((a, i) => {
      const link =
        `<a class="lug-descoberta-atalho" href="${esc(a.href)}">` +
        `${esc(a.rotulo)}</a>`;
      if (i >= itens.length - 1) return link;
      return (
        link + ` <span class="lug-descoberta-sep" aria-hidden="true">·</span> `
      );
    })
    .join("");
  return (
    `<nav class="lug-descoberta" id="${ID_LUG_DESCOBERTA}" ` +
    `aria-label="${esc(ariaLabel)}">` +
    `<span class="lug-descoberta-rotulo">Explorar</span>` +
    `<span class="lug-descoberta-links">${links}</span>` +
    `</nav>`
  );
}

/**
 * Faixa enxuta de descoberta em `#/estado/:uf`.
 * Carros exclusivos e Motos exclusivas sempre separados (com `?uf=`).
 */
export function htmlDescobertaEstado(uf: string): string {
  return htmlFaixaDescobertaLugar(
    atalhosDescobertaEstado(uf),
    ARIA_DESCOBERTA_ESTADO,
  );
}

/**
 * Faixa enxuta de descoberta em `#/regiao/:slug`.
 * Carros exclusivos e Motos exclusivas sempre separados (com `?regiao=`).
 */
export function htmlDescobertaRegiao(slug: string): string {
  return htmlFaixaDescobertaLugar(
    atalhosDescobertaRegiao(slug),
    ARIA_DESCOBERTA_REGIAO,
  );
}

/**
 * Orientação do topo em estado: breadcrumb + Explorar.
 * Um bloco só — divulgação progressiva, coluna central de 64rem.
 * `tema` opcional espelha a sub-rota `#/estado/:uf/:tema` no breadcrumb.
 */
export function htmlOrientacaoEstado(
  uf: string,
  nomeEstado: string,
  tema?: TemaEstadoRegiao | null,
): string {
  return (
    `<div class="${CLASSE_ORIENTACAO_LUGAR}">` +
    htmlBreadcrumbEstado(uf, nomeEstado, tema) +
    htmlDescobertaEstado(uf) +
    `</div>`
  );
}

/**
 * Orientação do topo em região: breadcrumb + Explorar.
 * Um bloco só — divulgação progressiva, coluna central de 64rem.
 * `tema` opcional espelha a sub-rota `#/regiao/:slug/:tema` no breadcrumb.
 */
export function htmlOrientacaoRegiao(
  slug: string,
  nome: string,
  tema?: TemaEstadoRegiao | null,
): string {
  return (
    `<div class="${CLASSE_ORIENTACAO_LUGAR}">` +
    htmlBreadcrumbRegiao(slug, nome, tema) +
    htmlDescobertaRegiao(slug) +
    `</div>`
  );
}

/** Cabeçalho de painel nacional (sem migalha de território). */
export function htmlCabecalhoBrasil(
  mesSenatran: string,
  municipios: number,
): string {
  return (
    `<p class="municipio-sub mun-hero-meta">` +
    `<span class="sub-info">Painel nacional da frota · ${formatarInteiro(municipios)} municípios cobertos</span>` +
    `<span class="sep-acao"> · </span>` +
    `<span class="sub-data">Dados de ${esc(formatarMes(mesSenatran))} (SENATRAN)</span>` +
    `</p>`
  );
}

/** Grade de 4 KPIs do hero (Brasil). */
export function htmlKpisBrasil(
  agregado: AgregadoLugar,
  frotaColunas: readonly string[],
  tipos: readonly Tipo[],
): string {
  const taxaVeic = porMil(agregado.total, agregado.populacao);
  const pred = tipoPredominanteLugar(frotaColunas, agregado.colunas, tipos);
  return (
    `<dl class="resumo mun-kpis" aria-label="Indicadores da frota">` +
    `<div><dt>Frota total</dt><dd>${formatarInteiro(agregado.total)}</dd></div>` +
    `<div><dt>Veículos por 1.000 hab.</dt><dd>${taxaVeic === null ? "–" : formatarPorMil(taxaVeic)}</dd></div>` +
    `<div><dt>Municípios</dt><dd>${formatarInteiro(agregado.municipios)}</dd></div>` +
    `<div><dt>Tipo predominante</dt><dd>${pred ? esc(pred.rotulo) : "–"}</dd></div>` +
    `</dl>`
  );
}

/** Grade de 4 KPIs do hero (região ou estado). */
export function htmlKpisTerritorio(
  agregado: AgregadoLugar,
  brasil: AgregadoLugar,
  frotaColunas: readonly string[],
  tipos: readonly Tipo[],
): string {
  const taxaVeic = porMil(agregado.total, agregado.populacao);
  const pred = tipoPredominanteLugar(frotaColunas, agregado.colunas, tipos);
  const part = pct(agregado.total, brasil.total);
  return (
    `<dl class="resumo mun-kpis" aria-label="Indicadores da frota">` +
    `<div class="mun-kpi mun-kpi--frota"><dt>Frota total</dt>` +
    `<dd><span class="mun-kpi-valor">${formatarInteiro(agregado.total)}</span></dd></div>` +
    `<div class="mun-kpi mun-kpi--taxa"><dt>Veículos por 1.000 hab.</dt>` +
    `<dd><span class="mun-kpi-valor">${taxaVeic === null ? "–" : formatarPorMil(taxaVeic)}</span></dd></div>` +
    `<div class="mun-kpi mun-kpi--participacao"><dt>Participação no Brasil</dt>` +
    `<dd><span class="mun-kpi-valor">${part}</span>` +
    `<span class="mun-kpi-contexto">da frota nacional</span></dd></div>` +
    `<div class="mun-kpi mun-kpi--tipo"><dt>Tipo predominante</dt>` +
    `<dd><span class="mun-kpi-valor">${pred ? esc(pred.rotulo) : "–"}</span></dd></div>` +
    `</dl>`
  );
}

function botaoCopiarResumoAcao(): string {
  return botaoCopiarResumo().replace(
    'class="copiar-link"',
    'class="copiar-link mun-acao"',
  );
}

/** Id estável do popover "Mais ações" nas páginas de estado/região. */
export const ID_MAIS_ACOES_LUGAR = "lug-mais-acoes-menu";

/** Empacota um atalho como item do menu Mais ações. */
export function itemMaisAcoesLugar(html: string): string {
  const t = html.trim();
  return t ? `<div class="lug-mais-acoes-item">${t}</div>` : "";
}

/**
 * Menu overflow das páginas de estado/região. Usa Popover API (Esc + clique
 * fora nativos); ver {@link ligarMaisAcoesLugar} para fallback e aria.
 */
export function htmlMaisAcoesLugar(itens: readonly string[]): string {
  const corpo = itens.map(itemMaisAcoesLugar).filter(Boolean).join("");
  if (!corpo) return "";
  return (
    `<div class="lug-mais-acoes lug-ux-moderno">` +
    `<button type="button" class="mun-acao mun-acao-secundaria lug-mais-acoes-btn" ` +
    `popovertarget="${ID_MAIS_ACOES_LUGAR}" aria-expanded="false" ` +
    `aria-controls="${ID_MAIS_ACOES_LUGAR}" data-lug-mais-acoes-btn>` +
    `Mais ações</button>` +
    `<div id="${ID_MAIS_ACOES_LUGAR}" popover="auto" class="lug-mais-acoes-menu" ` +
    `data-lug-mais-acoes role="group" aria-label="Mais ações">` +
    corpo +
    `</div></div>`
  );
}

/**
 * Liga o menu Mais ações: sincroniza `aria-expanded`, posiciona o popover
 * perto do botão quando não há anchor positioning, e oferece fallback sem
 * Popover API (toggle + Escape + clique fora).
 */
export function ligarMaisAcoesLugar(container: HTMLElement): void {
  const btn = container.querySelector<HTMLButtonElement>(
    "[data-lug-mais-acoes-btn]",
  );
  const menu = container.querySelector<HTMLElement>("[data-lug-mais-acoes]");
  if (!btn || !menu) return;

  const sincronizarAria = (aberto: boolean) => {
    btn.setAttribute("aria-expanded", aberto ? "true" : "false");
  };

  const posicionarPertoDoBotao = () => {
    if (
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("anchor-name", "--qc-mais")
    ) {
      return;
    }
    const r = btn.getBoundingClientRect();
    const mw = menu.offsetWidth || 220;
    const mh = menu.offsetHeight || 160;
    const top = Math.min(r.bottom + 6, window.innerHeight - mh - 8);
    const left = Math.min(Math.max(8, r.left), window.innerWidth - mw - 8);
    menu.style.position = "fixed";
    menu.style.margin = "0";
    menu.style.inset = "auto";
    menu.style.top = `${Math.max(8, top)}px`;
    menu.style.left = `${left}px`;
  };

  const temPopover =
    typeof (menu as HTMLElement & { showPopover?: () => void }).showPopover ===
    "function";

  if (temPopover) {
    menu.addEventListener("toggle", (ev) => {
      const aberto =
        "newState" in ev
          ? (ev as ToggleEvent).newState === "open"
          : menu.matches(":popover-open");
      sincronizarAria(aberto);
      if (aberto) posicionarPertoDoBotao();
    });
    return;
  }

  // Fallback sem Popover API.
  menu.hidden = true;
  btn.removeAttribute("popovertarget");
  const fechar = () => {
    menu.hidden = true;
    sincronizarAria(false);
  };
  const abrir = () => {
    menu.hidden = false;
    sincronizarAria(true);
    posicionarPertoDoBotao();
  };
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (menu.hidden) abrir();
    else fechar();
  });
  document.addEventListener("pointerdown", (ev) => {
    if (menu.hidden) return;
    const t = ev.target as Node | null;
    if (t && (menu.contains(t) || btn.contains(t))) return;
    fechar();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || menu.hidden) return;
    fechar();
    btn.focus();
  });
}

/** Ações rápidas do Brasil. */
export function htmlAcoesRapidasBrasil(): string {
  return (
    `<div class="mun-acoes-rapidas" role="group" aria-label="Ações rápidas">` +
    `<a class="mun-acao" href="${esc(linkMapa())}" data-voltar>Ver no mapa</a>` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(hashPesquisaBrasil())}">Pesquisar neste local</a>` +
    `<a class="mun-acao" href="${esc(hashComparar([]))}">Comparar</a>` +
    botaoCopiarResumoAcao() +
    botaoCartaoImagem() +
    `</div>`
  );
}

/**
 * Ações do estado: 2 primárias visíveis (`Ver no mapa` / `Rankings`) +
 * overflow "Mais ações". `extras` entram no menu (CSV, imprimir, etc.).
 */
export function htmlAcoesRapidasEstado(
  uf: string,
  nome = "",
  extras: readonly string[] = [],
): string {
  const fav = criarBotaoFavorito(
    itemFavoritoEstado(uf, nome || uf),
    undefined,
    {
      classeExtra: "lug-mais-acoes-ctrl",
    },
  );
  const ufNorm = uf.trim().toUpperCase();
  const rotuloLugar = nome || ufNorm;
  const secundarias = [
    `<a class="lug-mais-acoes-ctrl" href="${esc(hashPesquisaEstado(ufNorm))}">Pesquisar neste local</a>`,
    `<a class="lug-mais-acoes-ctrl" href="${esc(hashCompararEstados([ufNorm]))}">Comparar</a>`,
    `<a class="lug-mais-acoes-ctrl" href="${esc(hashExclusivosUf(ufNorm))}">Carros exclusivos em ${esc(ufNorm)}</a>`,
    fav,
    botaoCopiarResumo().replace(
      'class="copiar-link"',
      'class="copiar-link lug-mais-acoes-ctrl"',
    ),
    botaoCartaoImagem(
      "copiar-link lug-mais-acoes-ctrl cartao-imagem",
      TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
      esc(`Baixar cartão PNG 1200×630 de ${rotuloLugar}`),
    ),
    ...extras,
  ];
  return (
    `<div class="mun-acoes-rapidas" role="group" aria-label="Ações rápidas">` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(linkMapaFoco({ tipo: "uf", uf: ufNorm }))}">Ver no mapa</a>` +
    `<a class="mun-acao" href="${esc(hashRankingsEstado(ufNorm))}">Rankings</a>` +
    htmlMaisAcoesLugar(secundarias) +
    `</div>`
  );
}

/**
 * Ações da região: 2 primárias visíveis (`Ver no mapa` / `Rankings`) +
 * overflow "Mais ações". `extras` entram no menu (CSV, imprimir, etc.).
 */
export function htmlAcoesRapidasRegiao(
  slug: string,
  nome = "",
  extras: readonly string[] = [],
): string {
  const fav = criarBotaoFavorito(
    itemFavoritoRegiao(slug, nome || slug),
    undefined,
    { classeExtra: "lug-mais-acoes-ctrl" },
  );
  const rotuloLugar = nome || slug;
  const secundarias = [
    `<a class="lug-mais-acoes-ctrl" href="${esc(hashPesquisaRegiao(slug))}">Pesquisar neste local</a>`,
    `<a class="lug-mais-acoes-ctrl" href="${esc(hashCompararRegioes([slug]))}">Comparar</a>`,
    fav,
    botaoCopiarResumo().replace(
      'class="copiar-link"',
      'class="copiar-link lug-mais-acoes-ctrl"',
    ),
    botaoCartaoImagem(
      "copiar-link lug-mais-acoes-ctrl cartao-imagem",
      TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
      esc(`Baixar cartão PNG 1200×630 da Região ${rotuloLugar}`),
    ),
    ...extras,
  ];
  return (
    `<div class="mun-acoes-rapidas" role="group" aria-label="Ações rápidas">` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(linkMapaFoco({ tipo: "regiao", slug }))}">Ver no mapa</a>` +
    `<a class="mun-acao" href="${esc(hashRankingsRegiao(slug))}">Rankings</a>` +
    htmlMaisAcoesLugar(secundarias) +
    `</div>`
  );
}

/**
 * Pills de navegação por seção. Usa `<button>` + `scrollIntoView` (nunca
 * `<a href="#…">`, que sobrescreveria o hash SPA). Estado ativo via
 * `aria-pressed` (botões); links de território usam `aria-current="page"`.
 */
export function htmlNavSecoesTerritorio(escopo: EscopoTerritorio): string {
  const pills = secoesNavTerritorio(escopo)
    .map(
      (s) =>
        `<button type="button" class="mun-nav-pill" data-lug-secao="${esc(s.id)}" aria-pressed="false">${esc(s.rotulo)}</button>`,
    )
    .join("");
  return (
    `<nav class="mun-nav-secoes lug-nav-secoes lug-ux-moderno" aria-label="Seções desta página">` +
    `<div class="mun-nav-secoes-rolagem">${pills}</div>` +
    `</nav>`
  );
}

/** Comportamento de rolagem suave, respeitando `prefers-reduced-motion`. */
export function opcoesScrollSecaoTerritorio(
  preferReducedMotion: boolean = prefereMovimentoReduzido(),
): ScrollIntoViewOptions {
  return {
    behavior: preferReducedMotion ? "auto" : "smooth",
    block: "start",
  };
}

/** Abre um `<details>` se o nó for um (sem depender de HTMLDetailsElement no ambiente de teste). */
function abrirDetailsSeHouver(el: Element | null): void {
  if (!el) return;
  const tag = (el as HTMLElement).tagName;
  if (typeof tag === "string" && tag.toUpperCase() === "DETAILS") {
    (el as HTMLDetailsElement).open = true;
  }
}

/**
 * Rola até a seção sem alterar `location.hash`. Devolve true se o alvo existia.
 * Abre `<details>` ancestrais (divulgação progressiva em estado/região).
 */
export function rolarParaSecaoTerritorio(
  container: ParentNode,
  id: string,
  preferReducedMotion: boolean = prefereMovimentoReduzido(),
): boolean {
  if (!PREFIXO_SECAO.test(id)) return false;
  const alvo = container.querySelector<HTMLElement>("#" + id);
  if (!alvo) return false;
  abrirDetailsSeHouver(alvo);
  let ancestral: HTMLElement | null = alvo.parentElement;
  while (ancestral && ancestral !== container) {
    abrirDetailsSeHouver(ancestral);
    ancestral = ancestral.parentElement;
  }
  alvo.scrollIntoView(opcoesScrollSecaoTerritorio(preferReducedMotion));
  return true;
}

/** Marca a pill de seção ativa com `aria-pressed` (uma por vez). */
export function marcarPillSecaoTerritorio(
  nav: ParentNode,
  idAtivo: string,
): void {
  nav.querySelectorAll("[data-lug-secao]").forEach((el) => {
    const ligado = el.getAttribute("data-lug-secao") === idAtivo;
    el.setAttribute("aria-pressed", ligado ? "true" : "false");
  });
}

/** Liga os cliques das pills de seção no container da página. */
export function ligarNavSecoesTerritorio(container: HTMLElement): void {
  const nav = container.querySelector(".mun-nav-secoes");
  if (!nav) return;
  nav.addEventListener("click", (ev) => {
    const btn = (ev.target as Element | null)?.closest?.("[data-lug-secao]");
    if (!btn) return;
    const id = btn.getAttribute("data-lug-secao") ?? "";
    if (!id) return;
    marcarPillSecaoTerritorio(nav, id);
    rolarParaSecaoTerritorio(container, id);
  });
}
