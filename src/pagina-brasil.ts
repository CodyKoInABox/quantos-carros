/** Página de visão geral do Brasil (#/brasil), carregada sob demanda. */

import "./brasil-moderno.css";
import "./pagina-brasil-cat-moderno.css";
import "./brasil-dimensoes-moderno.css";
import "./mais-acoes-menu-moderno.css";

import type { Dados } from "./dados";
import {
  formatarData,
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
  formatarVariacaoPct,
} from "./format";
import { ligarErroRede, markupSecaoErroRede } from "./erro-rede";
import { esc } from "./html";
import { gruposCombustivel, hashComparar, topItens } from "./comparar";
import {
  HASH_DESTAQUES,
  HASH_EXCLUSIVOS,
  HASH_PESQUISA,
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRegiao,
} from "./rotas";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoBrasil } from "./copiar-resumo-paginas";
import { rotuloBreadcrumbBrasilTema } from "./seo-metadados";
import { baixarCsv, botaoBaixarCsv } from "./csv";
import {
  botaoBaixarCartao,
  botaoCopiarCartao,
  botaoSoBaixarCartao,
} from "./cartao-resumo-botao";
import { botaoCartaoImagem, ligarCartaoImagem } from "./cartao-imagem-botao";
import { botaoImprimir, comCabecalhoImpressao } from "./imprimir";
import { cabecalhoEvolucao } from "./salvar-grafico";
import { renderizarSkeletonLista } from "./skeleton";
import { tituloPagina } from "./titulos";
import { ordenarTipos, type Tipo } from "./selecao";
import { linkMapa } from "./link-mapa";
import {
  hashPesquisaBrasil,
  htmlNavSecoesTerritorio,
  rolarParaSecaoTerritorio,
} from "./territorio-ux";
import {
  desativarEstadoScrollSubrotaTema,
  ENTRADA_TEMA_SCROLL_INSTANTANEO,
  focarSecaoAposRolagemTema,
  prepararScrollSubrotaTema,
} from "./foco-secao-tema";
import {
  calcularKpisCatBrasil,
  htmlBreadcrumbBrasil,
  htmlComCatTiposMais,
  htmlKpisCatBrasil,
  htmlSecaoDistribuicaoUfBrasil,
  htmlSeletorCatBrasil,
  lerCatBrasil,
  ligarSeletorCatBrasil,
  partirCatTiposVisivel,
} from "./pagina-brasil-cat";
import {
  renderizarComposicaoFrota,
  valoresPorTipoDeLinha,
} from "./composicao-frota";
import { hrefRankingTipoVeiculo } from "./ranking-municipios";
import {
  agregarLugar,
  coluna,
  distribuicaoTipos,
  topMunicipios,
} from "./regiao-estado";
import {
  botaoMunicipioAleatorio,
  sortearMunicipioAleatorio,
} from "./municipio-aleatorio";
import {
  ORDEM_MM_BR_PADRAO,
  ORDEM_REGIOES_BR_PADRAO,
  ORDEM_TIPOS_BR_PADRAO,
  ORDENS_ESTADOS,
  atalhoCompararTopEstadosBrasil,
  botaoEstadoAleatorioBrasil,
  botaoRegiaoAleatoriaBrasil,
  botaoSortearDueloEstadosBrasil,
  botaoSortearDueloRegioesBrasil,
  cardsRegioesBrasil,
  crescimentoDesdeInicio,
  crescimentoUltimos12,
  crescimentosDoHistorico,
  csvEstadosBrasil,
  csvMmBrasil,
  csvRegioesBrasil,
  csvTiposBrasil,
  ehColunaOrdemMmBr,
  ehColunaOrdemRegioesBr,
  ehColunaOrdemTiposBr,
  ehOrdemEstados,
  filtrarEstadosBrasil,
  htmlCardsRegioesBrasil,
  idSecaoTemaBrasil,
  lerBuscaBrasil,
  lerOrdBrasil,
  linkCompararTopRegioesBrasil,
  linhasEstados,
  linhasRegioes,
  nomeArquivoCsvEstadosBrasil,
  nomeArquivoCsvMmBrasil,
  nomeArquivoCsvRegioesBrasil,
  nomeArquivoCsvTiposBrasil,
  ordenarEstados,
  ordenarMmBrasil,
  ordenarRegioesBrasil,
  ordenarTiposBrasil,
  proximaOrdemMmBr,
  proximaOrdemRegioesBr,
  proximaOrdemTiposBr,
  sincronizarUrlBrasil,
  sortearDueloEstadosBrasil,
  sortearDueloRegioesBrasil,
  sortearEstadoBrasil,
  sortearRegiaoBrasil,
  temaRotaBrasil,
  type TemaBrasil,
  temEstadosParaAleatoriaBrasil,
  temEstadosParaDueloBrasil,
  temRegioesParaAleatoriaBrasil,
  temRegioesParaDueloBrasil,
  textoContagemEstadosBrasil,
} from "./brasil";
import { calcularRetratoBrasil, htmlRetratoBrasil } from "./brasil-retrato";
import type {
  ColunaOrdemMmBr,
  ColunaOrdemRegioesBr,
  ColunaOrdemTiposBr,
  Crescimentos,
  EstadoOrdemMmBr,
  EstadoOrdemRegioesBr,
  EstadoOrdemTiposBr,
  LinhaEstadoBr,
  LinhaMmBrasil,
  OrdemEstados,
} from "./brasil";
import { eModeloSemInformacao, lerComModeloDoHash } from "./dados-mm";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  indicesDaVisao,
  mesCurto,
} from "./historico";
import type {
  MetaHistorico,
  NacionalHistorico,
  ValorSerie,
  VisaoEvolucao,
} from "./historico";
import {
  fatiarPorJanela,
  htmlBarraControlesEvolucao,
  htmlResumoVariacaoPeriodo,
  htmlTooltipEvolucao,
  ligarInteracaoGrafico,
} from "./grafico-interativo";
import { marcasEixo } from "./municipio-historico";
import { carregarIndice } from "./mm";
import type { IndiceMM } from "./mm";
import { linkCompararTopMM } from "./ranking-mm";
import { aplicarFotos, chaveModelo } from "./fotos";
import { pct } from "./municipio-mm";
import {
  exclusivosDoBrasil,
  renderizarSecoesExclusivosLugar,
} from "./exclusivos";
import {
  carregarMetaDim,
  carregarNacionalDim,
  csvPerfilFrota,
  decodificarDimensoes,
  idadeMediaAnos,
  linhasPerfilFrotaCsv,
  nomeArquivoCsvPerfilFrota,
  resumirAnosDim,
  soma,
} from "./dim";
import type { DimensoesMunicipio, MetaDim } from "./dim";
import {
  classesLinhaDim,
  htmlAmostraCor,
  htmlBarraDim,
  htmlCabecalhoExplorar,
  htmlCelulaExplorarDimensao,
  htmlComDimMais,
  htmlResumoIdadePilulas,
  localPesquisaTerritorio,
  partirDimVisivel,
  resumirIdadeFrota,
  type DimPesquisa,
} from "./dim-visual";

let renderAtual = 0;

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const compacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const pctTxt = (v: number | null) => (v === null ? "–" : pct(v, 100));
const taxa = (v: number | null) => (v === null ? "–" : formatarPorMil(v));
const crescTxt = (v: number | null | undefined, carregado: boolean) =>
  !carregado ? "…" : esc(formatarVariacaoPct(v ?? null));

const COR_BRASIL = "#1f6feb";
const TIPOS_GRAFICO = [
  "TOTAL",
  "AUTOMOVEL",
  "MOTOCICLETA",
  "CAMINHAO",
  "ONIBUS",
];

function cartao(dt: string, dd: string, sub = ""): string {
  return `<div><dt>${dt}</dt><dd>${dd}${sub ? `<span class="sub">${sub}</span>` : ""}</dd></div>`;
}

function linkCidade(m: { codigo: string; nome: string }): string {
  return `<a href="${esc(hashMunicipio(m.codigo, m.nome))}">${esc(m.nome)}</a>`;
}

function linkEstado(uf: string, nome: string): string {
  return `<a href="${esc(hashEstado(uf))}">${esc(nome)}</a>`;
}

function linkRegiao(slug: string, nome: string): string {
  return `<a href="${esc(hashRegiao(slug))}">${esc(nome)}</a>`;
}

// ---------- hero / visão geral ----------

/** Home / mapa do Brasil. */
export const HASH_MAPA_BRASIL = "#/";

/** Rankings (visão geral). */
export const HASH_RANKING_BRASIL = "#/ranking";

/** Catálogo de carros exclusivos (sem misturar motos). */
export const HASH_BRASIL_EXCLUSIVOS_CARROS = HASH_EXCLUSIVOS;

/** Catálogo de motos exclusivas (estritamente separado dos carros). */
export const HASH_BRASIL_EXCLUSIVOS_MOTOS = `${HASH_EXCLUSIVOS}?cat=motos-exclusivas`;

/** Id estável da faixa de descoberta no topo de `#/brasil`. */
export const ID_BR_DESCOBERTA = "br-descoberta";

/** `aria-label` da faixa de caminhos de descoberta. */
export const ARIA_DESCOBERTA_BRASIL = "Explorar a partir do panorama nacional";

/** Item da faixa de descoberta. */
export interface AtalhoDescobertaBrasil {
  href: string;
  rotulo: string;
}

/**
 * Caminhos principais a partir de `#/brasil` (Mapa, Rankings, exclusivos
 * carros ≠ motos, Comparar, Pesquisar). Ordem fixa e escaneável.
 */
export function atalhosDescobertaBrasil(): readonly AtalhoDescobertaBrasil[] {
  return [
    { href: HASH_MAPA_BRASIL, rotulo: "Mapa do Brasil" },
    { href: HASH_RANKING_BRASIL, rotulo: "Rankings" },
    { href: HASH_BRASIL_EXCLUSIVOS_CARROS, rotulo: "Carros exclusivos" },
    { href: HASH_BRASIL_EXCLUSIVOS_MOTOS, rotulo: "Motos exclusivas" },
    { href: hashComparar([]), rotulo: "Comparar" },
    { href: HASH_PESQUISA, rotulo: "Pesquisar" },
  ];
}

/**
 * Faixa enxuta de descoberta no topo: links claros, divulgação progressiva
 * (sem empilhar blocos). Carros exclusivos e Motos exclusivas separados.
 */
export function htmlDescobertaBrasil(): string {
  const itens = atalhosDescobertaBrasil();
  const links = itens
    .map((a, i) => {
      const link =
        `<a class="br-descoberta-link" href="${esc(a.href)}">` +
        `${esc(a.rotulo)}</a>`;
      if (i >= itens.length - 1) return link;
      return (
        link + ` <span class="br-descoberta-sep" aria-hidden="true">·</span> `
      );
    })
    .join("");
  return (
    `<nav class="br-descoberta" id="${ID_BR_DESCOBERTA}" ` +
    `aria-label="${ARIA_DESCOBERTA_BRASIL}">` +
    `<span class="br-descoberta-rotulo">Explorar</span>` +
    `<span class="br-descoberta-links">${links}</span>` +
    `</nav>`
  );
}

/**
 * Orientação do topo: breadcrumb (Início › Brasil [› Categoria|Tema]) +
 * faixa de descoberta. Um bloco só — sem painéis pesados.
 * Com `#/brasil/<tema>`, a migalha termina no rótulo do tema.
 */
export function htmlOrientacaoBrasil(
  colunaCat: string,
  tipos: readonly Tipo[],
  tema: TemaBrasil | null = null,
): string {
  return (
    `<div class="br-orientacao">` +
    htmlBreadcrumbBrasil(colunaCat, tipos, tema) +
    htmlDescobertaBrasil() +
    `</div>`
  );
}

/**
 * Atalhos do panorama nacional (alias da faixa de descoberta).
 * Mantido para compatibilidade com testes / imports existentes.
 */
export function htmlAtalhosPanoramaBrasil(): string {
  return htmlDescobertaBrasil();
}

/** Id estável do popover "Mais ações" em `#/brasil`. */
export const ID_MAIS_ACOES_BRASIL = "br-mais-acoes-menu";

/** Empacota um atalho como item do menu Mais ações. */
export function itemMaisAcoesBrasil(html: string): string {
  const t = html.trim();
  return t ? `<div class="br-mais-acoes-item">${t}</div>` : "";
}

/**
 * Menu overflow do hero nacional. Popover API (Esc + clique fora nativos);
 * ver {@link ligarMaisAcoesBrasil} para fallback e aria.
 */
export function htmlMaisAcoesBrasil(itens: readonly string[]): string {
  const corpo = itens.map(itemMaisAcoesBrasil).filter(Boolean).join("");
  if (!corpo) return "";
  return (
    `<div class="br-mais-acoes">` +
    `<button type="button" class="mun-acao br-mais-acoes-btn" ` +
    `popovertarget="${ID_MAIS_ACOES_BRASIL}" aria-expanded="false" ` +
    `aria-haspopup="true" aria-controls="${ID_MAIS_ACOES_BRASIL}" ` +
    `data-br-mais-acoes-btn>Mais ações</button>` +
    `<div id="${ID_MAIS_ACOES_BRASIL}" popover="auto" class="br-mais-acoes-menu" ` +
    `data-br-mais-acoes role="group" aria-label="Mais ações">` +
    corpo +
    `</div></div>`
  );
}

/**
 * Liga o menu Mais ações: `aria-expanded`, posicionamento sem anchor, e
 * fallback sem Popover API (toggle + Escape + clique fora).
 */
export function ligarMaisAcoesBrasil(container: HTMLElement): void {
  const btn = container.querySelector<HTMLButtonElement>(
    "[data-br-mais-acoes-btn]",
  );
  const menu = container.querySelector<HTMLElement>("[data-br-mais-acoes]");
  if (!btn || !menu) return;
  if (btn.dataset.brMaisLigado === "1") return;
  btn.dataset.brMaisLigado = "1";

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

/**
 * Painel com divulgação progressiva (`<details>`). Aberto = conteúdo
 * imediato; fechado = bloco analítico complementar.
 */
export function painelBrasil(
  id: string,
  titulo: string,
  resumo: string,
  corpo: string,
  aberto = false,
): string {
  return (
    `<details class="br-painel mun-secao-alvo" id="${esc(id)}"${aberto ? " open" : ""}>` +
    `<summary class="br-painel-sumario">` +
    `<span class="br-painel-titulo">${esc(titulo)}</span>` +
    (resumo ? `<span class="br-painel-resumo">${esc(resumo)}</span>` : "") +
    `</summary>` +
    `<div class="br-painel-corpo">${corpo}</div>` +
    `</details>`
  );
}

/** Classe extra nos controles reutilizados dentro do menu Mais ações. */
function comClasseMaisAcoesBrasil(html: string): string {
  return html
    .replace(/class="copiar-link"/g, 'class="copiar-link br-mais-acoes-ctrl"')
    .replace(/class="copiar-link /g, 'class="copiar-link br-mais-acoes-ctrl ');
}

/**
 * Ações do hero: 2 principais visíveis (`Ver no mapa` / `Rankings`) +
 * overflow "Mais ações". `extras` entram no menu (CSV, imprimir, etc.).
 */
export function htmlAcoesHeroBrasil(extras: readonly string[] = []): string {
  const secundarias = [
    `<a class="br-mais-acoes-ctrl" href="${esc(hashPesquisaBrasil())}">Pesquisar no Brasil</a>`,
    `<a class="br-mais-acoes-ctrl" href="${esc(hashComparar([]))}">Comparar regiões</a>`,
    `<a class="br-mais-acoes-ctrl" href="${HASH_DESTAQUES}">Ver destaques e recordes</a>`,
    comClasseMaisAcoesBrasil(botaoCopiarResumo()),
    comClasseMaisAcoesBrasil(botaoCartaoImagem()),
    ...extras.map(comClasseMaisAcoesBrasil),
  ];
  return (
    `<div class="mun-acoes-rapidas br-acoes-hero" role="group" aria-label="Ações do panorama nacional">` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(linkMapa())}" data-voltar>Ver no mapa</a>` +
    `<a class="mun-acao" href="#/ranking/estados">Rankings</a>` +
    htmlMaisAcoesBrasil(secundarias) +
    `</div>`
  );
}

/**
 * Na impressão, abre os painéis `<details>` para o conteúdo útil sair no
 * papel e esconde o menu "Mais ações".
 */
export function ligarPaineisImpressaoBrasil(container: HTMLElement): void {
  const abrir = () => {
    for (const el of container.querySelectorAll<HTMLDetailsElement>(
      "details.br-painel",
    )) {
      el.open = true;
    }
  };
  const mql = window.matchMedia("print");
  const onChange = () => {
    if (mql.matches) abrir();
  };
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", onChange);
  } else {
    mql.addListener(onChange);
  }
  window.addEventListener("beforeprint", abrir);
}

/** Reexport dos cards de regiões (markup em `brasil.ts`). */
export { htmlCardsRegioesBrasil };

/** Subtítulo discreto no padrão Município: “N municípios · mês de AAAA”. */
export function htmlSubtituloBrasil(mes: string, municipios: number): string {
  return (
    `<p class="municipio-sub mun-hero-meta br-hero-meta">` +
    `<span class="sub-info">${formatarInteiro(municipios)} municípios</span>` +
    `<span class="sep-acao" aria-hidden="true"> · </span>` +
    `<span class="sub-data">${esc(formatarMes(mes))}</span>` +
    `</p>`
  );
}

function secaoHeroBrasil(
  dados: Dados,
  extrasAcoes: readonly string[],
  colunaCat: string,
  tema: TemaBrasil | null = null,
): string {
  const br = agregarLugar(dados, null);
  const tipos = ordenarTipos(dados.meta.tipos);
  const kpis = calcularKpisCatBrasil(dados, colunaCat, tipos);
  return (
    htmlOrientacaoBrasil(colunaCat, tipos, tema) +
    `<header class="municipio-cabecalho mun-hero br-hero">` +
    `<div class="mun-hero-topo br-hero-topo">` +
    `<div class="mun-hero-identidade br-hero-identidade">` +
    `<h1 class="municipio-titulo">Brasil</h1>` +
    htmlSubtituloBrasil(dados.frota.mes, br.municipios) +
    `</div>` +
    htmlAcoesHeroBrasil(extrasAcoes) +
    `</div>` +
    htmlKpisCatBrasil(kpis) +
    htmlSeletorCatBrasil(dados.frota.colunas, tipos, colunaCat) +
    `</header>` +
    // Fora do <header>: sticky só funciona no bloco contendo (.pagina).
    htmlNavSecoesTerritorio("brasil")
  );
}

/** Retrato em números — seção icônica aberta de imediato. */
function secaoRetratoBrasil(dados: Dados): string {
  return (
    `<section id="br-retrato" class="secao br-secao-aberta mun-secao-alvo">` +
    htmlRetratoBrasil(calcularRetratoBrasil(dados)) +
    `</section>`
  );
}

/** Indicadores extras + "Em resumo" (divulgação progressiva). */
function secaoVisaoGeralBrasil(dados: Dados): string {
  const br = agregarLugar(dados, null);
  const ano = dados.meta.populacao.ano;
  const estados = new Set(Object.values(dados.municipios).map((m) => m.uf))
    .size;
  const pm = (n: number) =>
    br.populacao > 0 ? (n / br.populacao) * 1000 : null;
  const corpo =
    `<dl class="resumo resumo-lugar br-resumo br-estados-ux">` +
    cartao(`População (${ano})`, formatarInteiro(br.populacao)) +
    cartao(
      "Automóveis por 1.000 hab.",
      taxa(pm(coluna(dados.frota, br, "AUTOMOVEL"))),
    ) +
    cartao(
      "Motocicletas por 1.000 hab.",
      taxa(pm(coluna(dados.frota, br, "MOTOCICLETA"))),
    ) +
    cartao("Estados", formatarInteiro(estados), `${estados - 1} + DF`) +
    `</dl>` +
    `<div class="lug-resumo-texto" data-resumo><h3 class="lug-resumo-titulo">Em resumo</h3><ul class="destaques">${frasesBrasil(
      dados,
      null,
      null,
    ).join("")}</ul></div>`;
  return painelBrasil(
    "br-visao",
    "Visão geral",
    "População, taxas e texto-resumo",
    corpo,
    false,
  );
}

export interface HistoricoResumo {
  crescimento: number | null;
  desde: string;
  ate: string;
}

export interface PerfilResumo {
  idadeMedia: number | null;
  eletricos: number | null;
}

const frase = (html: string) => `<li>${html}</li>`;

/** "o "/"a " antes do nome do estado ("a Bahia", "o Paraná"; sem artigo para os demais). */
function artigo(e: { uf: string; nome: string }): string {
  if (["BA", "PB"].includes(e.uf)) return "a ";
  if (
    /^(Rio|Espírito|Acre|Amapá|Amazonas|Ceará|Maranhão|Pará|Paraná|Piauí|Tocantins|Distrito)/.test(
      e.nome,
    )
  )
    return "o ";
  return "";
}

/** Frases "Em resumo". `hist` e `perfil` entram quando os arquivos já foram carregados. */
export function frasesBrasil(
  dados: Dados,
  hist: HistoricoResumo | null,
  perfil: PerfilResumo | null,
): string[] {
  const br = agregarLugar(dados, null);
  const out: string[] = [];
  const regioes = [...linhasRegioes(dados, null)].sort(
    (a, b) => b.total - a.total,
  );
  const estados = [...linhasEstados(dados, null)].sort(
    (a, b) => b.total - a.total,
  );
  const r1 = regioes[0];
  const e1 = estados[0];
  if (r1 && e1)
    out.push(
      frase(
        `O Brasil tem <strong>${formatarInteiro(br.total)}</strong> veículos registrados. A região com mais veículos é o <strong>${linkRegiao(r1.slug, r1.nome)}</strong>, com ${pctTxt(r1.pct)} da frota, e o estado com mais é <strong>${linkEstado(e1.uf, e1.nome)}</strong>, com ${pctTxt(e1.pct)}.`,
      ),
    );
  const porMilUf = estados
    .filter((e) => e.porMil !== null)
    .sort((a, b) => b.porMil! - a.porMil!);
  const maior = porMilUf[0];
  const menor = porMilUf[porMilUf.length - 1];
  if (maior && menor && br.populacao > 0)
    out.push(
      frase(
        `São <strong>${formatarPorMil((br.total / br.populacao) * 1000)}</strong> veículos por 1.000 habitantes. Entre os estados, <strong>${artigo(maior)}${linkEstado(maior.uf, maior.nome)}</strong> tem a maior taxa (${formatarPorMil(maior.porMil!)}) e <strong>${artigo(menor)}${linkEstado(menor.uf, menor.nome)}</strong> a menor (${formatarPorMil(menor.porMil!)}).`,
      ),
    );
  const autos = coluna(dados.frota, br, "AUTOMOVEL");
  const motos = coluna(dados.frota, br, "MOTOCICLETA");
  if (br.total > 0)
    out.push(
      frase(
        `Os automóveis são <strong>${pctTxt((autos / br.total) * 100)}</strong> da frota e as motocicletas, <strong>${pctTxt((motos / br.total) * 100)}</strong>` +
          (autos > 0
            ? ` (cerca de ${umaCasa.format((motos / autos) * 10)} motos para cada 10 automóveis)`
            : "") +
          ".",
      ),
    );
  const top = topMunicipios(br.lista, "total", 10);
  if (top.length && br.total > 0) {
    const s10 = top.reduce((s, m) => s + m.total, 0);
    const top3 = top.slice(0, 3).map((m) => m.codigo);
    out.push(
      frase(
        `Os 10 municípios com mais veículos, liderados por <strong>${linkCidade(top[0]!)}</strong> (${esc(top[0]!.uf)}), somam ${pctTxt((s10 / br.total) * 100)} da frota.` +
          (top3.length >= 2
            ? ` <a href="${esc(hashComparar(top3))}">Comparar os 3 maiores</a>.`
            : ""),
      ),
    );
  }
  if (hist && hist.crescimento !== null)
    out.push(
      frase(
        `De ${esc(hist.desde)} a ${esc(hist.ate)}, a frota brasileira ${hist.crescimento >= 0 ? "cresceu" : "diminuiu"} <strong>${umaCasa.format(Math.abs(hist.crescimento))}%</strong>.`,
      ),
    );
  if (perfil) {
    const partes: string[] = [];
    if (perfil.idadeMedia !== null)
      partes.push(
        `idade média de <strong>${formatarDecimal(perfil.idadeMedia)} anos</strong>`,
      );
    if (perfil.eletricos !== null)
      partes.push(
        `<strong>${pctTxt(perfil.eletricos)}</strong> da frota é elétrica ou híbrida`,
      );
    if (partes.length === 2)
      out.push(frase(`A frota tem ${partes[0]}, e ${partes[1]}.`));
    else if (partes.length === 1)
      out.push(
        frase(
          perfil.idadeMedia !== null
            ? `A frota tem ${partes[0]}.`
            : `${partes[0]![0]!.toUpperCase()}${partes[0]!.slice(1)}.`,
        ),
      );
  }
  return out;
}

// ---------- regiões e estados ----------

function botaoOrdemColuna(
  coluna: string,
  ativo: boolean,
  direcao: "asc" | "desc" | null,
  rotulo: string,
  dataAttr: string,
  numerico = true,
): string {
  const aria = ativo
    ? direcao === "asc"
      ? "ascending"
      : "descending"
    : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar${numerico ? "" : " lug-mun-ordenar-nome"}${ativo ? " ativo" : ""}" ${dataAttr}="${esc(coluna)}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${direcao === "asc" ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function botaoOrdemRegiao(
  coluna: ColunaOrdemRegioesBr,
  atual: EstadoOrdemRegioesBr,
  rotulo: string,
  numerico = true,
): string {
  const ativo = atual.coluna === coluna;
  return botaoOrdemColuna(
    coluna,
    ativo,
    ativo ? atual.direcao : null,
    rotulo,
    "data-br-reg-ordem",
    numerico,
  );
}

function tabelaRegioes(
  dados: Dados,
  cresc: Crescimentos | null,
  ordem: EstadoOrdemRegioesBr = ORDEM_REGIOES_BR_PADRAO,
): string {
  const linhas = ordenarRegioesBrasil(linhasRegioes(dados, cresc), ordem);
  const corpo = linhas
    .map(
      (r) =>
        `<tr><th scope="row">${linkRegiao(r.slug, r.nome)}</th>` +
        `<td class="num">${formatarInteiro(r.total)}</td>` +
        `<td class="num" data-rotulo="% do Brasil">${pctTxt(r.pct)}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${taxa(r.porMil)}</td>` +
        `<td class="num" data-rotulo="População">${formatarInteiro(r.populacao)}</td>` +
        `<td class="num" data-rotulo="Estados">${r.estados}</td>` +
        `<td class="num br-cresc" data-rotulo="Crescimento 2013–2026">${crescTxt(r.crescimento, cresc !== null)}</td></tr>`,
    )
    .join("");
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes br-tabela-regioes">` +
    `<thead><tr>` +
    botaoOrdemRegiao("nome", ordem, "Região", false) +
    botaoOrdemRegiao("total", ordem, "Veículos") +
    botaoOrdemRegiao("pct", ordem, "% do Brasil") +
    botaoOrdemRegiao("porMil", ordem, "Por 1.000 hab.") +
    botaoOrdemRegiao("populacao", ordem, "População") +
    botaoOrdemRegiao("estados", ordem, "Estados") +
    botaoOrdemRegiao("crescimento", ordem, "Crescimento 2013–2026") +
    `</tr></thead><tbody>${corpo}</tbody></table></div>`
  );
}

function botaoOrdem(
  ordem: OrdemEstados,
  atual: OrdemEstados,
  rotulo: string,
): string {
  const ativo = ordem === atual;
  return (
    `<th scope="col" class="num" aria-sort="${ativo ? "descending" : "none"}">` +
    `<button type="button" class="br-ordenar${ativo ? " ativo" : ""}" data-ordem="${ordem}">${esc(rotulo)}${ativo ? ' <span aria-hidden="true">▼</span>' : ""}</button></th>`
  );
}

export function tabelaEstadosBrasil(
  dados: Dados,
  cresc: Crescimentos | null,
  ordem: OrdemEstados,
  consulta: string = "",
): string {
  const todas = linhasEstados(dados, cresc);
  const linhas = ordenarEstados(filtrarEstadosBrasil(todas, consulta), ordem);
  const filtrando = !!consulta.trim();
  if (filtrando && linhas.length === 0) {
    return (
      `<p class="rm-vazio">Nenhum estado corresponde a este filtro. ` +
      `<button type="button" class="filtro-limpar" data-br-estados-limpar>Limpar filtro</button></p>`
    );
  }
  const corpo = linhas
    .map(
      (e: LinhaEstadoBr, i) =>
        `<tr><th scope="row">${i + 1}. ${linkEstado(e.uf, e.nome)} <span class="busca-uf">${esc(e.uf)}</span></th>` +
        `<td data-rotulo="Região">${e.regiaoSlug ? linkRegiao(e.regiaoSlug, e.regiao) : "–"}</td>` +
        `<td class="num">${formatarInteiro(e.total)}</td>` +
        `<td class="num" data-rotulo="% do Brasil">${pctTxt(e.pct)}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${taxa(e.porMil)}</td>` +
        `<td class="num" data-rotulo="População">${formatarInteiro(e.populacao)}</td>` +
        `<td class="num br-cresc" data-rotulo="Crescimento 2013–2026">${crescTxt(e.crescimento, cresc !== null)}</td></tr>`,
    )
    .join("");
  const br = agregarLugar(dados, null);
  const rodape = filtrando
    ? ""
    : `<tfoot><tr><th scope="row">Brasil</th><td data-rotulo="Regiões">5 regiões</td><td class="num">${formatarInteiro(br.total)}</td>` +
      `<td class="num" data-rotulo="% do Brasil">100%</td><td class="num" data-rotulo="Por 1.000 hab.">${taxa(br.populacao > 0 ? (br.total / br.populacao) * 1000 : null)}</td>` +
      `<td class="num" data-rotulo="População">${formatarInteiro(br.populacao)}</td>` +
      `<td class="num br-cresc-br" data-rotulo="Crescimento 2013–2026">${crescTxt(cresc?.get("BR"), cresc !== null)}</td></tr></tfoot>`;
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes br-tabela-estados">` +
    `<thead><tr><th scope="col">Estado</th><th scope="col">Região</th>` +
    botaoOrdem("total", ordem, "Veículos") +
    `<th scope="col" class="num">% do Brasil</th>` +
    botaoOrdem("porMil", ordem, "Por 1.000 hab.") +
    botaoOrdem("populacao", ordem, "População") +
    botaoOrdem("crescimento", ordem, "Crescimento 2013–2026") +
    `</tr></thead><tbody>${corpo}</tbody>` +
    rodape +
    `</table></div>`
  );
}

function seletorOrdem(ordem: OrdemEstados): string {
  return (
    `<label class="controle br-ordem-seletor"><span>Ordenar estados por</span><select class="br-ordem">` +
    ORDENS_ESTADOS.map(
      (o) =>
        `<option value="${o.valor}"${o.valor === ordem ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    ).join("") +
    `</select></label>`
  );
}

function botaoCsvTabela(attr: string): string {
  return `<button type="button" class="cmp-link-cidade rm-csv" ${attr}>Baixar CSV</button>`;
}

/** Cards das 5 regiões — seção icônica aberta. */
function secaoCardsRegioesBrasil(dados: Dados): string {
  const cards = cardsRegioesBrasil(linhasRegioes(dados, null));
  return (
    `<section id="br-lugares" class="secao br-lugares br-secao-aberta mun-secao-alvo">` +
    `<h2 class="mun-secao-titulo">Regiões</h2>` +
    `<p class="nota br-cards-regioes-intro">As 5 Grandes Regiões, ordenadas pela frota total. Clique para abrir a página da região.</p>` +
    htmlCardsRegioesBrasil(cards) +
    `</section>`
  );
}

/** Tabelas de regiões e dos 27 estados (divulgação progressiva). */
function secaoTabelasLugaresBrasil(dados: Dados): string {
  const ordemReg = ORDEM_REGIOES_BR_PADRAO;
  const regioesBase = linhasRegioes(dados, null);
  const regioesIniciais = ordenarRegioesBrasil(regioesBase, ordemReg);
  const cmpRegioes = linkCompararTopRegioesBrasil(regioesIniciais);
  const botaoRegAleatoria = botaoRegiaoAleatoriaBrasil(regioesIniciais);
  const botaoRegDuelo = botaoSortearDueloRegioesBrasil(regioesIniciais);
  const estadosIniciais = ordenarEstados(linhasEstados(dados, null), "total");
  const cmpEstados = atalhoCompararTopEstadosBrasil(estadosIniciais);
  const botaoAleatorio = botaoEstadoAleatorioBrasil(estadosIniciais);
  const botaoDuelo = botaoSortearDueloEstadosBrasil(estadosIniciais);
  const corpo =
    `<div class="rm-acoes lug-comparar br-comparar-regioes">` +
    (cmpRegioes
      ? `<a class="cmp-link-cidade" data-br-comparar-regioes href="${esc(cmpRegioes.href)}">Comparar top 3 regiões</a>`
      : `<a class="cmp-link-cidade" data-br-comparar-regioes hidden href="#"></a>`) +
    botaoRegAleatoria +
    botaoRegDuelo +
    botaoCsvTabela("data-br-regioes-csv") +
    `</div>` +
    `<div data-regioes>${tabelaRegioes(dados, null, ordemReg)}</div>` +
    `<h3 class="br-estados-titulo">Os 27 estados</h3>` +
    `<div class="lista-controles br-estados-controles">` +
    `<label class="sr-only" for="br-estados-busca">Filtrar estado, UF ou região</label>` +
    `<input type="search" id="br-estados-busca" placeholder="Filtrar estado, UF ou região..." aria-label="Filtrar estado, UF ou região" autocomplete="off" />` +
    seletorOrdem("total") +
    (cmpEstados
      ? `<a class="cmp-link-cidade" data-br-comparar-estados href="${esc(cmpEstados.href)}">${esc(cmpEstados.rotulo)}</a>`
      : `<a class="cmp-link-cidade" data-br-comparar-estados hidden href="#"></a>`) +
    botaoAleatorio +
    botaoDuelo +
    botaoCsvTabela("data-br-estados-csv") +
    `</div>` +
    `<p class="nota br-estados-contagem" aria-live="polite" hidden></p>` +
    `<div data-estados>${tabelaEstadosBrasil(dados, null, "total")}</div>` +
    `<p class="nota">Clique na região ou no estado para abrir a página dele. Clique no título de uma coluna para ordenar (de novo para inverter). Nos estados, o seletor e o filtro também funcionam. Comparar top, Região aleatória, Estado aleatório, Sortear duelo e o CSV acompanham o filtro e a ordem ativos. Crescimento da frota total desde dezembro de 2013.</p>`;
  return painelBrasil(
    "br-lugares-tabelas",
    "Tabelas de regiões e estados",
    "27 UFs, filtros, CSV e comparar top",
    corpo,
    false,
  );
}

// ---------- tipos ----------

function botaoOrdemTipo(
  coluna: ColunaOrdemTiposBr,
  atual: EstadoOrdemTiposBr,
  rotulo: string,
  numerico = true,
): string {
  const ativo = atual.coluna === coluna;
  return botaoOrdemColuna(
    coluna,
    ativo,
    ativo ? atual.direcao : null,
    rotulo,
    "data-br-tipo-ordem",
    numerico,
  );
}

function tabelaTiposBrasil(
  dados: Dados,
  ordem: EstadoOrdemTiposBr = ORDEM_TIPOS_BR_PADRAO,
): string {
  const br = agregarLugar(dados, null);
  const linhas = ordenarTiposBrasil(
    distribuicaoTipos(dados.frota, ordenarTipos(dados.meta.tipos), br, br),
    ordem,
  );
  const max = Math.max(0, ...linhas.map((l) => l.pct ?? 0));
  const montar = (recorte: typeof linhas, comRodape: boolean): string => {
    const corpo = recorte
      .map((l) => {
        const href = hrefRankingTipoVeiculo(l.coluna);
        const title = `Ver ranking de municípios por ${l.rotulo}`;
        const largura =
          max > 0 && l.pct !== null ? ((l.pct / max) * 100).toFixed(1) : "0.0";
        return (
          `<tr><th scope="row"><a href="${esc(href)}" class="tabela-posicao-link" title="${esc(title)}">${esc(l.rotulo)}</a></th>` +
          `<td class="num">${formatarInteiro(l.qtd)}</td>` +
          `<td class="num" data-rotulo="% da frota">${pctTxt(l.pct)}</td>` +
          `<td class="barra-celula" aria-hidden="true">` +
          `<span class="barra-trilha"><span class="barra" style="width:${largura}%"></span></span>` +
          `</td></tr>`
        );
      })
      .join("");
    return (
      `<div class="tabela-rolagem"><table class="tabela tabela-cartoes br-tipos">` +
      `<thead><tr>` +
      botaoOrdemTipo("nome", ordem, "Tipo", false) +
      botaoOrdemTipo("qtd", ordem, "Quantidade") +
      botaoOrdemTipo("pct", ordem, "% da frota") +
      `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
      `</tr></thead>` +
      `<tbody>${corpo}</tbody>` +
      (comRodape
        ? `<tfoot><tr><th scope="row">Total</th><td class="num">${formatarInteiro(br.total)}</td><td class="num">100%</td><td></td></tr></tfoot>`
        : "") +
      `</table></div>`
    );
  };
  const { visiveis, resto } = partirCatTiposVisivel(linhas);
  return (
    `<div class="br-tipos-wrap" data-br-tipos-wrap>` +
    htmlComCatTiposMais(
      montar(visiveis, true),
      resto.length > 0 ? montar(resto, false) : null,
      `Ver todos (${formatarInteiro(linhas.length)})`,
    ) +
    `</div>`
  );
}

/** Composição da frota — seção icônica aberta. */
function secaoComposicaoBrasil(dados: Dados): string {
  const br = agregarLugar(dados, null);
  const valores = valoresPorTipoDeLinha(dados.frota.colunas, br.colunas);
  return (
    `<section id="br-tipos" class="secao br-secao-aberta mun-secao-alvo">` +
    `<h2 class="mun-secao-titulo">Composição da frota</h2>` +
    renderizarComposicaoFrota(valores, br.total) +
    `</section>`
  );
}

/** Tabela completa dos tipos SENATRAN (divulgação progressiva). */
function secaoTabelaTiposBrasil(dados: Dados): string {
  const br = agregarLugar(dados, null);
  const nTipos = distribuicaoTipos(
    dados.frota,
    ordenarTipos(dados.meta.tipos),
    br,
    br,
  ).length;
  const corpo =
    `<div class="mm-subcabecalho"><h3 class="br-painel-subtitulo">Distribuição por tipo</h3>${botaoCsvTabela("data-br-tipos-csv")}</div>` +
    `<div data-tipos>${tabelaTiposBrasil(dados)}</div>` +
    `<p class="nota">Os ${nTipos} tipos de veículo da SENATRAN. Clique no título de uma coluna para ordenar (de novo para inverter).</p>`;
  return painelBrasil(
    "br-tipos-tabela",
    "Tipos de veículo em detalhe",
    "Tabela ordenável e CSV",
    corpo,
    false,
  );
}

// ---------- evolução ----------

interface EstadoGrafico {
  visao: VisaoEvolucao;
  coluna: string;
}

function svgEvolucao(
  meses: string[],
  indices: number[],
  serie: ValorSerie[],
  g: EstadoGrafico,
  largura: number,
): string {
  const L = Math.max(240, Math.round(largura));
  const A = L < 420 ? 230 : 300;
  const esq = L < 420 ? 46 : 62;
  const dir = 16;
  const topo = 12;
  const baixo = 36;
  const vals = indices.map((i) => serie[i] ?? null);
  const todos = vals.filter((v): v is number => v !== null);
  const marcas = marcasEixo(Math.max(0, ...todos));
  const ymax = marcas[marcas.length - 1]!;
  const ymin = todos.length ? Math.min(...todos) : 0;
  const passo = marcas.length > 1 ? marcas[1]! - marcas[0]! : 1;
  // Começa abaixo do menor valor, para a variação aparecer melhor.
  let base = Math.max(0, Math.floor(ymin / passo) * passo);
  if (base >= ymin) base = Math.max(0, base - passo);
  if (ymax <= base) base = 0;
  const n = indices.length;
  const x = (k: number) =>
    n <= 1 ? esq + (L - esq - dir) / 2 : esq + (k * (L - esq - dir)) / (n - 1);
  const y = (v: number) =>
    topo + (1 - (v - base) / (ymax - base)) * (A - topo - baixo);
  const yBase = y(base).toFixed(1);
  const eixos =
    `<line class="ev-eixo-y" x1="${esq}" x2="${esq}" y1="${topo}" y2="${yBase}"/>` +
    `<line class="ev-eixo-x" x1="${esq}" x2="${L - dir}" y1="${yBase}" y2="${yBase}"/>`;
  const grade = marcas
    .filter((m) => m >= base)
    .map(
      (m) =>
        `<line class="ev-grade" x1="${esq}" x2="${L - dir}" y1="${y(m).toFixed(1)}" y2="${y(m).toFixed(1)}"/>` +
        `<text class="ev-rotulo-y" x="${esq - 6}" y="${(y(m) + 4).toFixed(1)}" text-anchor="end">${esc(compacto.format(m))}</text>`,
    )
    .join("");
  const espaco = L < 420 ? 46 : 52;
  const cabem = Math.max(2, Math.floor((L - esq - dir) / espaco));
  const salto = Math.max(1, Math.ceil(n / cabem));
  const eixoX = indices
    .map((idx, k) => {
      const ultimo = k === n - 1;
      if (!ultimo && ((n - 1 - k) % salto !== 0 || n - 1 - k < salto))
        return "";
      const mes = meses[idx]!;
      const rot =
        g.visao === "anual" && mes.endsWith("-12")
          ? mes.slice(0, 4)
          : mesCurto(mes).replace("/20", "/");
      const ancora = k === 0 ? "start" : ultimo ? "end" : "middle";
      const dx = k === 0 ? -4 : ultimo ? 4 : 0;
      return `<text class="ev-rotulo-x" x="${(x(k) + dx).toFixed(1)}" y="${A - baixo + 18}" text-anchor="${ancora}">${esc(rot)}</text>`;
    })
    .join("");
  const pts = vals
    .map((v, k) => (v === null ? null : { k, v }))
    .filter((p): p is { k: number; v: number } => p !== null);
  const d = pts
    .map((p, j) => `${j ? "L" : "M"}${x(p.k).toFixed(1)},${y(p.v).toFixed(1)}`)
    .join("");
  const linha =
    (pts.length > 1
      ? `<path class="cmp-linha" style="stroke:${COR_BRASIL}" d="${d}"/>`
      : "") +
    pts
      .map(
        (p) =>
          `<circle class="cmp-ponto" data-k="${p.k}" cx="${x(p.k).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="2.6" fill="${COR_BRASIL}"/>`,
      )
      .join("");
  const larg = n > 1 ? (L - esq - dir) / (n - 1) : L;
  const alvos = indices
    .map(
      (_i, k) =>
        `<rect class="ev-alvo" data-k="${k}" x="${(x(k) - larg / 2).toFixed(1)}" y="${topo}" width="${larg.toFixed(1)}" height="${A - topo - baixo}"/>`,
    )
    .join("");
  return (
    `<svg class="ev-svg cmp-svg br-svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}" role="img" tabindex="0" ` +
    `aria-label="Evolução da frota brasileira. Use as setas para percorrer os pontos.">` +
    eixos +
    grade +
    eixoX +
    linha +
    `<line class="ev-guia" x1="0" x2="0" y1="${topo}" y2="${yBase}" hidden/>` +
    alvos +
    `</svg>`
  );
}

function montarEvolucao(
  el: HTMLElement,
  meta: MetaHistorico,
  nac: NacionalHistorico,
  tipos: { coluna: string; rotulo: string }[],
): void {
  const series = nac.series.BR ?? {};
  const disponiveis = TIPOS_GRAFICO.map((c) =>
    tipos.find((t) => t.coluna === c),
  ).filter(
    (t): t is { coluna: string; rotulo: string } => !!t && !!series[t.coluna],
  );
  const g: EstadoGrafico = { visao: "anual", coluna: "TOTAL" };
  el.innerHTML =
    `<section class="secao evolucao">${cabecalhoEvolucao("Evolução").replace("<h3>", "<h2>").replace("</h3>", "</h2>")}` +
    (disponiveis.length
      ? htmlBarraControlesEvolucao({
          nameVisao: "br-visao",
          visao: g.visao,
          tipos: disponiveis,
          coluna: g.coluna,
          classeSelect: "br-coluna",
        }) +
        `<div class="ev-grafico"><div class="ev-dica" role="status" aria-live="polite" hidden></div></div>` +
        `<dl class="resumo resumo-evolucao br-crescimento"></dl>` +
        `<p class="nota">Frota registrada em dezembro de cada ano, de 2013 a 2025, e no mês mais recente. "Últimos 12 meses" mostra os recortes mensais disponíveis. O eixo vertical começa abaixo do menor valor. Fonte: SENATRAN.</p>`
      : `<p>Sem série histórica para o Brasil.</p>`) +
    `</section>`;
  el.removeAttribute("aria-busy");
  if (!disponiveis.length) return;

  const area = el.querySelector<HTMLElement>(".ev-grafico")!;
  const dica = el.querySelector<HTMLElement>(".ev-dica")!;
  let indices: number[] = [];
  const serie = () => series[g.coluna] ?? [];
  const indicesVisao = () => indicesDaVisao(meta.meses, g.visao, meta.recortes);
  const valoresVisao = () => indices.map((i) => serie()[i] ?? null);
  const interacao = ligarInteracaoGrafico(area, {
    dica,
    totalPontos: () => indices.length,
    classesSvg: ["ev-svg", "br-svg", "cmp-svg"],
    conteudo: (k) => {
      const idx = indices[k]!;
      return htmlTooltipEvolucao({
        mes: meta.meses[idx]!,
        meses: indices.map((i) => meta.meses[i]!),
        indice: k,
        mostrarDiferenca: false,
        series: [
          { nome: "", valor: serie()[idx] ?? null, serie: valoresVisao() },
        ],
      });
    },
    janelaTemporal: {
      totalCompleto: () => indicesVisao().length,
      resumoHtml: (j) => {
        const base = indicesVisao();
        const fatia = fatiarPorJanela(base, j);
        return htmlResumoVariacaoPeriodo(
          fatia.map((i) => meta.meses[i]!),
          [{ nome: "", valores: fatia.map((i) => serie()[i] ?? null) }],
        );
      },
      aoMudar: () => desenhar(),
    },
  });

  const desenhar = () => {
    indices = fatiarPorJanela(indicesVisao(), interacao.janela());
    area.querySelector("svg")?.remove();
    area.insertAdjacentHTML(
      "afterbegin",
      svgEvolucao(meta.meses, indices, serie(), g, area.clientWidth || 600),
    );
    interacao.esconder();
    interacao.atualizarJanela();
  };

  const crescimento = () => {
    const s = series[g.coluna];
    const total = crescimentoDesdeInicio(meta.meses, s);
    const recente = crescimentoUltimos12(
      meta.meses,
      s,
      indicesDaVisao(meta.meses, "mensal", meta.recortes),
    );
    const c = (titulo: string, v: typeof total) =>
      `<div><dt>${esc(titulo)}</dt><dd>${esc(formatarVariacaoPct(v?.pct ?? null))}` +
      (v
        ? `<span class="sub">${formatarInteiro(v.de)} → ${formatarInteiro(v.para)}</span>`
        : "") +
      `</dd></div>`;
    el.querySelector(".br-crescimento")!.innerHTML =
      c(
        total
          ? `Crescimento ${mesCurto(total.mesDe)} → ${mesCurto(total.mesPara)}`
          : "Crescimento desde 2013",
        total,
      ) +
      c(
        recente
          ? `Últimos 12 meses (${mesCurto(recente.mesDe)} → ${mesCurto(recente.mesPara)})`
          : "Últimos 12 meses",
        recente,
      );
  };

  el.querySelectorAll<HTMLInputElement>('input[name="br-visao"]').forEach((r) =>
    r.addEventListener("change", () => {
      if (!r.checked) return;
      g.visao = r.value as VisaoEvolucao;
      desenhar();
    }),
  );
  el.querySelector<HTMLSelectElement>(".br-coluna")!.addEventListener(
    "change",
    (ev) => {
      g.coluna = (ev.target as HTMLSelectElement).value;
      desenhar();
      crescimento();
    },
  );
  desenhar();
  crescimento();
  if (typeof ResizeObserver !== "undefined") {
    let ultima = area.clientWidth;
    new ResizeObserver(() => {
      if (!area.isConnected) return;
      if (Math.abs(area.clientWidth - ultima) > 2) {
        ultima = area.clientWidth;
        desenhar();
      }
    }).observe(area);
  }
}

// ---------- marcas e modelos ----------

const ehVeiculo = (grupo: string | undefined) => grupo === "veiculo";

/**
 * Top 10 marcas e modelos do Brasil, pelos totais nacionais do índice
 * (mm/indice.json). Com `comModelo` (ex.: `?com_modelo=1`), omite entradas
 * `"Sem modelo informado"` nos modelos e no total de referência deles.
 */
export function topsNacionais(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  opcoes: { comModelo?: boolean } = {},
): {
  marcas: { id: number; qtd: number }[];
  modelos: { id: number; qtd: number }[];
  /** Soma dos veículos (grupo veiculo) usada no % das marcas. */
  totalMarcas: number;
  /**
   * Soma usada no % dos modelos: com `comModelo`, exclui
   * `"Sem modelo informado"`.
   */
  totalModelos: number;
} {
  const porQtd = (a: { qtd: number }, b: { qtd: number }) => b.qtd - a.qtd;
  const marcas = indice.marcas.filter((m) => ehVeiculo(m.grupo));
  let modelos = indice.modelos.filter((m) => ehVeiculo(m.grupo));
  if (opcoes.comModelo)
    modelos = modelos.filter((m) => !eModeloSemInformacao(m));
  const totalMarcas = marcas.reduce((a, m) => a + m.total, 0);
  const totalModelos = modelos.reduce((a, m) => a + m.total, 0);
  return {
    marcas: marcas
      .map((m) => ({ id: m.id, qtd: m.total }))
      .sort(porQtd)
      .slice(0, 10),
    modelos: modelos
      .map((m) => ({ id: m.id, qtd: m.total }))
      .sort(porQtd)
      .slice(0, 10),
    totalMarcas,
    totalModelos,
  };
}

/** Linhas prontas para ordenar / CSV das tabelas Top marcas e Top modelos. */
export function linhasMmBrasil(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  tipo: "marca" | "modelo",
  itens: readonly { id: number; qtd: number }[],
  total: number,
): LinhaMmBrasil[] {
  return itens.map((l) => {
    let nome: string;
    if (tipo === "marca") {
      nome = indice.marcas[l.id]!.nome;
    } else {
      const m = indice.modelos[l.id]!;
      nome = `${indice.marcas[m.marca]!.nome} ${m.nome}`;
    }
    return {
      id: l.id,
      nome,
      qtd: l.qtd,
      pct: total > 0 ? (l.qtd / total) * 100 : null,
    };
  });
}

function botaoOrdemMm(
  coluna: ColunaOrdemMmBr,
  atual: EstadoOrdemMmBr,
  rotulo: string,
  dataAttr: string,
  numerico = true,
): string {
  const ativo = atual.coluna === coluna;
  return botaoOrdemColuna(
    coluna,
    ativo,
    ativo ? atual.direcao : null,
    rotulo,
    dataAttr,
    numerico,
  );
}

function tabelaMM(
  indice: IndiceMM,
  tipo: "marca" | "modelo",
  itens: { id: number; qtd: number }[],
  total: number,
  ordem: EstadoOrdemMmBr = ORDEM_MM_BR_PADRAO,
): string {
  const linhas = ordenarMmBrasil(
    linhasMmBrasil(indice, tipo, itens, total),
    ordem,
  );
  const max = Math.max(0, ...linhas.map((l) => l.qtd));
  const cmp = linkCompararTopMM(
    indice,
    tipo,
    linhas.map((l) => ({ id: l.id, qtd: l.qtd })),
  );
  const corpo = linhas
    .map((l, i) => {
      let nome: string;
      if (tipo === "marca") {
        const m = indice.marcas[l.id]!;
        nome = `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>`;
      } else {
        const m = indice.modelos[l.id]!;
        const marca = indice.marcas[m.marca]!;
        nome = `<span data-foto-mini="${esc(chaveModelo(indice, l.id))}"></span><a href="${esc(hashModelo(marca.slug, m.slug))}">${esc(`${marca.nome} ${m.nome}`)}</a>`;
      }
      return (
        `<tr><th scope="row">${i + 1}. ${nome}</th>` +
        `<td class="num">${formatarInteiro(l.qtd)}</td>` +
        `<td class="num" data-rotulo="% do Brasil">${pct(l.qtd, total)}</td>` +
        `<td class="barra-celula"><span class="barra" style="width:${max > 0 ? ((l.qtd / max) * 100).toFixed(1) : 0}%"></span></td></tr>`
      );
    })
    .join("");
  const attrCsv =
    tipo === "marca" ? "data-br-marcas-csv" : "data-br-modelos-csv";
  const dataOrdem =
    tipo === "marca" ? "data-br-marca-ordem" : "data-br-modelo-ordem";
  const rotuloNome = tipo === "marca" ? "Marca" : "Modelo";
  return (
    `<div data-br-mm-bloco="${tipo}"><div class="mm-subcabecalho"><h3>${tipo === "marca" ? "Marcas" : "Modelos"} mais comuns</h3>` +
    (cmp
      ? `<a class="cmp-link-cidade" data-br-mm-comparar="${tipo}" href="${esc(cmp.href)}">Comparar top ${cmp.n}</a>`
      : `<a class="cmp-link-cidade" data-br-mm-comparar="${tipo}" hidden href="#"></a>`) +
    (itens.length ? botaoCsvTabela(attrCsv) : "") +
    `</div>` +
    `<div class="tabela-rolagem" data-br-mm-tabela="${tipo}"><table class="tabela tabela-cartoes">` +
    `<thead><tr>` +
    botaoOrdemMm("nome", ordem, rotuloNome, dataOrdem, false) +
    botaoOrdemMm("qtd", ordem, "Quantidade", dataOrdem) +
    botaoOrdemMm("pct", ordem, "% do Brasil", dataOrdem) +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead>` +
    `<tbody>${corpo || `<tr><td colspan="4">Sem dados.</td></tr>`}</tbody></table></div></div>`
  );
}

async function preencherMM(raiz: HTMLElement, id: number): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".br-mm");
  if (!el) return;
  try {
    const indice = await carregarIndice();
    if (id !== renderAtual || !el.isConnected) return;
    const comModelo = lerComModeloDoHash(window.location.hash);
    const tops = topsNacionais(indice, { comModelo });
    let ordemMarcas: EstadoOrdemMmBr = { ...ORDEM_MM_BR_PADRAO };
    let ordemModelos: EstadoOrdemMmBr = { ...ORDEM_MM_BR_PADRAO };

    const htmlTabelas = () =>
      tabelaMM(indice, "marca", tops.marcas, tops.totalMarcas, ordemMarcas) +
      tabelaMM(indice, "modelo", tops.modelos, tops.totalModelos, ordemModelos);

    el.innerHTML =
      `<section class="secao" data-br-mm-secao><h2>Marcas e modelos</h2>` +
      `<div class="lug-mm-colunas" data-br-mm-colunas>${htmlTabelas()}</div>` +
      `<p class="nota">Sem contar reboques e máquinas. Porcentagem sobre os veículos com marca e modelo de veículo` +
      (comModelo ? ` (ignorando &quot;Sem modelo informado&quot;)` : "") +
      `. Clique no título de uma coluna para ordenar (de novo para inverter). RENAVAM, ${esc(formatarMes(indice.mes))}.</p>` +
      `<p class="nota"><a href="#/ranking">Ver o ranking completo de marcas e modelos do Brasil</a></p>` +
      `</section>` +
      renderizarSecoesExclusivosLugar(exclusivosDoBrasil(indice), {
        lugar: "no Brasil",
        complemento: "no país",
      });
    el.removeAttribute("aria-busy");

    const redesenharMm = (
      tipo: "marca" | "modelo",
      manterFoco?: ColunaOrdemMmBr,
    ) => {
      const colunas = el.querySelector<HTMLElement>("[data-br-mm-colunas]");
      if (colunas) colunas.innerHTML = htmlTabelas();
      if (manterFoco) {
        const attr =
          tipo === "marca" ? "data-br-marca-ordem" : "data-br-modelo-ordem";
        el.querySelector<HTMLButtonElement>(`[${attr}="${manterFoco}"]`)?.focus(
          { preventScroll: true },
        );
      }
      void aplicarFotos(el, () => id === renderAtual);
    };

    const baixarMm = (tipo: "marca" | "modelo") => {
      const itens = tipo === "marca" ? tops.marcas : tops.modelos;
      if (!itens.length) return;
      const total = tipo === "marca" ? tops.totalMarcas : tops.totalModelos;
      const ordem = tipo === "marca" ? ordemMarcas : ordemModelos;
      baixarCsv(
        nomeArquivoCsvMmBrasil(tipo),
        csvMmBrasil(
          tipo,
          ordenarMmBrasil(linhasMmBrasil(indice, tipo, itens, total), ordem),
        ),
      );
    };

    el.addEventListener("click", (ev) => {
      const t = (ev.target as Element | null)?.closest?.(
        "[data-br-marcas-csv], [data-br-modelos-csv], [data-br-marca-ordem], [data-br-modelo-ordem]",
      );
      if (!t || !el.contains(t)) return;
      if (t.matches("[data-br-marcas-csv]")) {
        baixarMm("marca");
        return;
      }
      if (t.matches("[data-br-modelos-csv]")) {
        baixarMm("modelo");
        return;
      }
      const colMarca = t.getAttribute("data-br-marca-ordem") ?? "";
      if (ehColunaOrdemMmBr(colMarca)) {
        ordemMarcas = proximaOrdemMmBr(ordemMarcas, colMarca);
        redesenharMm("marca", colMarca);
        return;
      }
      const colModelo = t.getAttribute("data-br-modelo-ordem") ?? "";
      if (ehColunaOrdemMmBr(colModelo)) {
        ordemModelos = proximaOrdemMmBr(ordemModelos, colModelo);
        redesenharMm("modelo", colModelo);
      }
    });
    void aplicarFotos(el, () => id === renderAtual);
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede("Marcas e modelos");
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherMM(raiz, id));
    }
  }
}

// ---------- perfil da frota ----------

interface LinhaPerfil {
  rotulo: string;
  qtd: number;
  pct: number | null;
  slug?: string;
}

const LOCAL_BRASIL = localPesquisaTerritorio({ tipo: "brasil" });

function categorias(
  meta: MetaDim,
  dim: string,
  valores: Map<string, number> | undefined,
  opcoes: {
    excluir?: string[];
    n?: number;
    base?: number;
    ordemOriginal?: boolean;
  } = {},
): LinhaPerfil[] {
  if (!valores) return [];
  const excluir = opcoes.excluir ?? [];
  const cats = meta.dimensoes[dim]?.categorias ?? [];
  const total = opcoes.base ?? soma(valores.values());
  const itens = cats
    .filter((c) => !excluir.includes(c.slug))
    .map((c) => ({
      chave: c.slug,
      rotulo: c.rotulo,
      qtd: valores.get(c.slug) ?? 0,
    }));
  if (opcoes.ordemOriginal)
    return itens
      .filter((i) => i.qtd > 0)
      .map((i) => ({
        slug: i.chave,
        rotulo: i.rotulo,
        qtd: i.qtd,
        pct: total > 0 ? (i.qtd / total) * 100 : null,
      }));
  // Sem teto: a divulgação progressiva em tabelaPerfil mostra o topo e
  // recolhe a cauda em <details> (mesma dimensão, sem cruzar planilhas).
  return topItens(itens, total, opcoes.n ?? Number.POSITIVE_INFINITY).map(
    (t) => ({
      slug: t.chave,
      rotulo: t.rotulo,
      qtd: t.qtd,
      pct: t.pct,
    }),
  );
}

function tabelaPerfil(
  titulo: string,
  linhas: LinhaPerfil[],
  nota = "",
  op: {
    cores?: boolean;
    dim?: DimPesquisa;
    progressiva?: boolean;
    /** Âncora do sub-bloco (ex.: `#br-cores` para a sub-rota `/cores`). */
    id?: string;
  } = {},
): string {
  const max = Math.max(0, ...linhas.map((l) => l.pct ?? 0));
  const explorar = Boolean(op.dim);
  const montar = (recorte: LinhaPerfil[], topoAbsoluto = false): string => {
    const corpo = recorte
      .map((l, i) => {
        const th =
          `<th scope="row">` +
          (op.cores && l.slug ? htmlAmostraCor(l.slug) : "") +
          `${esc(l.rotulo)}</th>`;
        const expl =
          explorar && op.dim && l.slug
            ? htmlCelulaExplorarDimensao(
                LOCAL_BRASIL,
                op.dim,
                l.slug,
                titulo,
                l.rotulo,
              )
            : explorar
              ? `<td class="dim-explorar-celula"></td>`
              : "";
        const cls = classesLinhaDim({ topo: topoAbsoluto && i === 0 });
        return (
          `<tr${cls}>${th}` +
          `<td class="num">${pctTxt(l.pct)}</td>` +
          `<td class="num" data-rotulo="Quantidade">${formatarInteiro(l.qtd)}</td>` +
          htmlBarraDim(max > 0 && l.pct !== null ? (l.pct / max) * 100 : 0) +
          expl +
          `</tr>`
        );
      })
      .join("");
    return (
      `<div class="tabela-rolagem"><table class="tabela tabela-cartoes tabela-dim">` +
      `<thead><tr><th scope="col">${esc(titulo)}</th><th scope="col" class="num">% da frota</th><th scope="col" class="num">Quantidade</th><th scope="col"><span class="sr-only">Gráfico</span></th>` +
      (explorar ? htmlCabecalhoExplorar() : "") +
      `</tr></thead>` +
      `<tbody>${corpo}</tbody></table></div>`
    );
  };
  const { visiveis, resto } =
    op.progressiva === false
      ? { visiveis: linhas, resto: [] as LinhaPerfil[] }
      : partirDimVisivel(linhas);
  const idAttr = op.id
    ? ` id="${esc(op.id)}" class="subsecao mun-secao-alvo"`
    : ` class="subsecao"`;
  return (
    `<div${idAttr}><h4>${esc(titulo)}</h4>` +
    htmlComDimMais(
      montar(visiveis, true),
      resto.length > 0 ? montar(resto) : null,
      `Ver todos (${formatarInteiro(linhas.length)})`,
    ) +
    `${nota ? `<p class="nota">${nota}</p>` : ""}</div>`
  );
}

export function perfilResumo(
  meta: MetaDim,
  br: DimensoesMunicipio,
): PerfilResumo {
  const anoRef = Number(meta.mes.slice(0, 4));
  const comb = br.categorias.combustivel;
  const elet = gruposCombustivel(comb).find(
    (g) => g.rotulo === "Elétrico / híbrido",
  );
  return {
    idadeMedia: idadeMediaAnos(br.anos.ano_fabricacao, anoRef),
    eletricos: comb && elet ? elet.pct : null,
  };
}

export function secaoPerfil(
  meta: MetaDim,
  br: DimensoesMunicipio | null,
  frotaTotal: number,
): string {
  if (!br)
    return (
      `<div id="br-cor-combustivel" class="mun-secao-alvo"><section class="secao"><h2>Cor e combustível</h2><p>Sem dados de perfil.</p></section></div>` +
      `<div id="br-ano-potencia" class="mun-secao-alvo"><section class="secao"><h2>Ano e potência</h2><p>Sem dados de perfil.</p></section></div>`
    );
  const anoRef = Number(meta.mes.slice(0, 4));
  const comb = br.categorias.combustivel;
  const totalComb = comb ? soma(comb.values()) : 0;
  const linhasComb = gruposCombustivel(comb).map((g) => ({
    rotulo: g.rotulo,
    qtd: g.qtd,
    pct: totalComb > 0 ? g.pct : null,
  }));
  const cores = categorias(meta, "cor", br.categorias.cor, {
    excluir: ["sem-informacao", "nao-identificado"],
  });
  const potencia = categorias(meta, "potencia", br.categorias.potencia, {
    ordemOriginal: true,
  });
  const especie = categorias(meta, "especie", br.categorias.especie);
  // Mesma ordem da página do município (ordem das categorias, incluindo "Não informado").
  const eixos = categorias(meta, "eixos", br.categorias.eixos, {
    ordemOriginal: true,
  });
  const restr = categorias(meta, "restricao", br.categorias.restricao, {
    excluir: ["sem-restricao"],
    base: frotaTotal,
  });
  const anos = br.anos.ano_fabricacao;
  const resumoAnos = resumirAnosDim(anos);
  const idade = idadeMediaAnos(anos, anoRef);
  const idadeFrota = resumirIdadeFrota(anos, anoRef);
  const faixa = (teste: (i: number) => boolean) => {
    if (!anos) return null;
    let n = 0;
    let t = 0;
    for (const [a, q] of anos) {
      if (a <= 0) continue;
      t += q;
      if (teste(anoRef - a)) n += q;
    }
    return t > 0 ? (n / t) * 100 : null;
  };
  const linhaIdade = (rotulo: string, v: string) =>
    `<tr><th scope="row">${rotulo}</th><td class="num">${v}</td></tr>`;
  const csv = botaoCsvTabela("data-br-perfil-csv");
  return (
    `<div id="br-cor-combustivel" class="mun-secao-alvo"><section class="secao"><div class="mm-subcabecalho"><h2>Cor e combustível</h2>${csv}</div>` +
    `<div class="pagina-colunas">` +
    tabelaPerfil(
      "Combustível",
      linhasComb,
      `"Elétrico / híbrido" soma os combustíveis elétricos e híbridos.`,
    ) +
    tabelaPerfil("Cor", cores, "", {
      cores: true,
      dim: "cor",
      id: "br-cores",
    }) +
    `</div></section></div>` +
    `<div id="br-ano-potencia" class="mun-secao-alvo"><section class="secao"><h2>Ano e potência</h2>` +
    `<div class="pagina-colunas">` +
    `<div class="subsecao"><h4>Idade (ano de fabricação)</h4>` +
    htmlResumoIdadePilulas(idadeFrota) +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead><tr><th scope="col">Indicador</th><th scope="col" class="num">Brasil</th></tr></thead><tbody>` +
    linhaIdade(
      "Idade média",
      idade === null ? "–" : `${formatarDecimal(idade)} anos`,
    ) +
    linhaIdade(
      "Ano mediano de fabricação",
      resumoAnos.mediana === null ? "–" : String(resumoAnos.mediana),
    ) +
    linhaIdade("Com até 5 anos", pctTxt(faixa((i) => i <= 5))) +
    linhaIdade("Com mais de 20 anos", pctTxt(faixa((i) => i > 20))) +
    `</tbody></table></div></div>` +
    tabelaPerfil(
      "Potência",
      potencia,
      "Potência em cv. A cilindrada não está nos dados abertos usados aqui.",
      { dim: "potencia", progressiva: false },
    ) +
    `</div>` +
    `<details class="br-dim-secundarias">` +
    `<summary>Espécie, eixos e restrições</summary>` +
    `<div class="br-dim-secundarias-corpo">` +
    `<div class="pagina-colunas">` +
    tabelaPerfil("Espécie", especie, "", { dim: "especie" }) +
    tabelaPerfil("Eixos", eixos, "", { dim: "eixos", progressiva: false }) +
    `</div>` +
    `<div class="pagina-colunas">` +
    tabelaPerfil(
      "Restrições",
      restr,
      `Um veículo pode ter mais de uma restrição. As porcentagens usam a frota como base; "Sem restrição" não é mostrada.`,
      { dim: "restricao" },
    ) +
    `</div>` +
    `</div></details>` +
    `<p class="nota">Idade com referência em ${anoRef}. Fonte: SENATRAN, ${esc(formatarMes(meta.mes))}.</p>` +
    `</section></div>`
  );
}

// ---------- carregamento ----------

interface EstadoPagina {
  ordem: OrdemEstados;
  ordemRegioes: EstadoOrdemRegioesBr;
  ordemTipos: EstadoOrdemTiposBr;
  /** Filtro da tabela de estados (nome, UF ou região). */
  consulta: string;
  cresc: Crescimentos | null;
  hist: HistoricoResumo | null;
  perfil: PerfilResumo | null;
}

/** Estados filtrados e ordenados conforme o estado da página. */
function linhasEstadosVisiveis(
  dados: Dados,
  estado: EstadoPagina,
): LinhaEstadoBr[] {
  return ordenarEstados(
    filtrarEstadosBrasil(linhasEstados(dados, estado.cresc), estado.consulta),
    estado.ordem,
  );
}

function atualizarResumo(
  raiz: HTMLElement,
  dados: Dados,
  estado: EstadoPagina,
): void {
  const r = raiz.querySelector<HTMLElement>("[data-resumo]");
  if (r)
    r.innerHTML = `<h3 class="lug-resumo-titulo">Em resumo</h3><ul class="destaques">${frasesBrasil(dados, estado.hist, estado.perfil).join("")}</ul>`;
}

function redesenharRegioes(
  raiz: HTMLElement,
  dados: Dados,
  estado: EstadoPagina,
  manterFoco?: ColunaOrdemRegioesBr,
): void {
  const el = raiz.querySelector<HTMLElement>("[data-regioes]");
  if (el)
    el.innerHTML = tabelaRegioes(dados, estado.cresc, estado.ordemRegioes);
  const linhas = ordenarRegioesBrasil(
    linhasRegioes(dados, estado.cresc),
    estado.ordemRegioes,
  );
  const link = raiz.querySelector<HTMLAnchorElement>(
    "[data-br-comparar-regioes]",
  );
  if (link) {
    const cmp = linkCompararTopRegioesBrasil(linhas);
    if (cmp) {
      link.href = cmp.href;
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  }
  const qtdReg = linhas.length;
  const btnAleatorio = raiz.querySelector<HTMLButtonElement>(
    "[data-br-reg-aleatorio]",
  );
  if (btnAleatorio)
    btnAleatorio.hidden = !temRegioesParaAleatoriaBrasil(qtdReg);
  const btnDuelo = raiz.querySelector<HTMLButtonElement>("[data-br-reg-duelo]");
  if (btnDuelo) btnDuelo.hidden = !temRegioesParaDueloBrasil(qtdReg);
  if (manterFoco)
    raiz
      .querySelector<HTMLButtonElement>(`[data-br-reg-ordem="${manterFoco}"]`)
      ?.focus({ preventScroll: true });
}

function redesenharTipos(
  raiz: HTMLElement,
  dados: Dados,
  estado: EstadoPagina,
  manterFoco?: ColunaOrdemTiposBr,
): void {
  const el = raiz.querySelector<HTMLElement>("[data-tipos]");
  if (el) el.innerHTML = tabelaTiposBrasil(dados, estado.ordemTipos);
  if (manterFoco)
    raiz
      .querySelector<HTMLButtonElement>(`[data-br-tipo-ordem="${manterFoco}"]`)
      ?.focus({ preventScroll: true });
}

function redesenharEstados(
  raiz: HTMLElement,
  dados: Dados,
  estado: EstadoPagina,
  manterFoco?: OrdemEstados,
): void {
  const todas = linhasEstados(dados, estado.cresc);
  const filtradas = linhasEstadosVisiveis(dados, estado);
  const filtrando = !!estado.consulta.trim();
  const contagem = raiz.querySelector<HTMLElement>(".br-estados-contagem");
  if (contagem) {
    // Só exibe ao vivo com filtro ativo — o título já diz "Os 27 estados".
    if (filtrando) {
      contagem.textContent = textoContagemEstadosBrasil(
        filtradas.length,
        todas.length,
        true,
      );
      contagem.hidden = false;
    } else {
      contagem.textContent = "";
      contagem.hidden = true;
    }
  }
  const el = raiz.querySelector<HTMLElement>("[data-estados]");
  if (el)
    el.innerHTML = tabelaEstadosBrasil(
      dados,
      estado.cresc,
      estado.ordem,
      estado.consulta,
    );
  const sel = raiz.querySelector<HTMLSelectElement>(".br-ordem");
  if (sel) sel.value = estado.ordem;
  const csv = raiz.querySelector<HTMLButtonElement>("[data-br-estados-csv]");
  if (csv) csv.disabled = filtradas.length === 0;
  const link = raiz.querySelector<HTMLAnchorElement>(
    "[data-br-comparar-estados]",
  );
  if (link) {
    const cmp = atalhoCompararTopEstadosBrasil(filtradas);
    if (cmp) {
      link.href = cmp.href;
      link.textContent = cmp.rotulo;
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  }
  const qtdUfs = filtradas.length;
  const btnAleatorio = raiz.querySelector<HTMLButtonElement>(
    "[data-br-est-aleatorio]",
  );
  if (btnAleatorio)
    btnAleatorio.hidden = !temEstadosParaAleatoriaBrasil(qtdUfs);
  const btnDuelo = raiz.querySelector<HTMLButtonElement>("[data-br-est-duelo]");
  if (btnDuelo) btnDuelo.hidden = !temEstadosParaDueloBrasil(qtdUfs);
  if (manterFoco)
    raiz
      .querySelector<HTMLButtonElement>(
        `.br-ordenar[data-ordem="${manterFoco}"]`,
      )
      ?.focus({ preventScroll: true });
}

async function preencherHistorico(
  raiz: HTMLElement,
  dados: Dados,
  id: number,
  estado: EstadoPagina,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".br-evolucao");
  try {
    const [meta, nac] = await Promise.all([
      carregarMetaHistorico(),
      carregarNacionalHistorico(),
    ]);
    if (id !== renderAtual || !raiz.isConnected) return;
    if (el) montarEvolucao(el, meta, nac, ordenarTipos(dados.meta.tipos));
    const cresc = crescimentosDoHistorico(nac.series);
    estado.cresc = cresc;
    redesenharRegioes(raiz, dados, estado);
    redesenharEstados(raiz, dados, estado);
    const c = crescimentoDesdeInicio(meta.meses, nac.series.BR?.TOTAL);
    estado.hist = c
      ? {
          crescimento: c.pct,
          desde: mesCurto(c.mesDe),
          ate: mesCurto(c.mesPara),
        }
      : null;
    atualizarResumo(raiz, dados, estado);
  } catch (erro) {
    console.error(erro);
    if (id !== renderAtual) return;
    if (el?.isConnected) {
      el.innerHTML = markupSecaoErroRede("Evolução");
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherHistorico(raiz, dados, id, estado));
    }
    raiz
      .querySelectorAll<HTMLElement>(".br-cresc, .br-cresc-br")
      .forEach((td) => (td.textContent = "–"));
  }
}

async function preencherPerfil(
  raiz: HTMLElement,
  dados: Dados,
  id: number,
  estado: EstadoPagina,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".br-perfil");
  if (!el) return;
  try {
    const [meta, nac] = await Promise.all([
      carregarMetaDim(),
      carregarNacionalDim(),
    ]);
    if (id !== renderAtual || !el.isConnected) return;
    const br = decodificarDimensoes(meta, nac.brasil);
    el.innerHTML = secaoPerfil(meta, br, agregarLugar(dados, null).total);
    el.removeAttribute("aria-busy");
    el.querySelector("[data-br-perfil-csv]")?.addEventListener("click", () => {
      baixarCsv(
        nomeArquivoCsvPerfilFrota({ tipo: "brasil" }),
        csvPerfilFrota(
          linhasPerfilFrotaCsv(meta, br, {
            frotaTotal: agregarLugar(dados, null).total,
          }),
        ),
      );
    });
    if (br) {
      estado.perfil = perfilResumo(meta, br);
      atualizarResumo(raiz, dados, estado);
    }
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML =
        `<div id="br-cor-combustivel" class="mun-secao-alvo">${markupSecaoErroRede("Cor e combustível")}</div>` +
        `<div id="br-ano-potencia" class="mun-secao-alvo">${markupSecaoErroRede("Ano e potência")}</div>`;
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherPerfil(raiz, dados, id, estado));
    }
  }
}

// ---------- página ----------

/**
 * Rola até a seção de `#/brasil/<tema>` (Ctrl+K / busca da Home) depois do
 * DOM local. O `main` remonta a página no `hashchange` de tema; interações
 * internas (`?q=`, `?ord=`, `?cat=`) usam `replaceState` e não re-rolam.
 * Sempre instantâneo (`ENTRADA_TEMA_SCROLL_INSTANTANEO`): `smooth` perde
 * o alvo quando painéis assíncronos acima ainda crescem a página.
 */
function rolarParaTemaBrasilSeHouver(
  container: HTMLElement,
  idRender: number,
  hash: string,
): void {
  const tema = temaRotaBrasil(hash);
  if (!tema) {
    desativarEstadoScrollSubrotaTema();
    return;
  }
  const secaoId = idSecaoTemaBrasil(tema);
  const tentar = () => {
    if (idRender !== renderAtual || !container.isConnected) return;
    // Layout real dos blocos com content-visibility:auto antes do scroll.
    prepararScrollSubrotaTema();
    if (
      rolarParaSecaoTerritorio(
        container,
        secaoId,
        ENTRADA_TEMA_SCROLL_INSTANTANEO,
      )
    ) {
      focarSecaoAposRolagemTema(
        container.querySelector<HTMLElement>("#" + secaoId),
      );
      return;
    }
    // Sub-bloco de Cores pode ainda não existir (esqueleto / vazio).
    if (tema === "cores") {
      if (
        rolarParaSecaoTerritorio(
          container,
          "br-cor-combustivel",
          ENTRADA_TEMA_SCROLL_INSTANTANEO,
        )
      ) {
        focarSecaoAposRolagemTema(
          container.querySelector<HTMLElement>("#br-cor-combustivel"),
        );
      }
    }
  };
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(tentar);
  } else {
    tentar();
  }
}

function fontes(dados: Dados): string {
  const { meta } = dados;
  const publicado = meta.senatran.modificado_em
    ? `, modificado em ${formatarData(meta.senatran.modificado_em)}`
    : "";
  return (
    `<section class="secao fontes"><h2>Fontes</h2><p>` +
    `<a href="${esc(meta.senatran.url)}" rel="noopener">SENATRAN – frota por município e tipo, ${esc(formatarMes(meta.mes_referencia))}</a>${publicado}. ` +
    `População: <a href="https://sidra.ibge.gov.br/tabela/6579" rel="noopener">IBGE, estimativas ${meta.populacao.ano}</a>. ` +
    `Os totais são a soma dos municípios; veículos sem município informado ficam de fora.</p></section>`
  );
}

export function renderizarBrasil(container: HTMLElement, dados: Dados): void {
  const id = ++renderAtual;
  const hashInicial = window.location.hash;
  const tiposCat = ordenarTipos(dados.meta.tipos);
  const colunaCat = lerCatBrasil(hashInicial, tiposCat);
  const temaBr = temaRotaBrasil(hashInicial);
  const estado: EstadoPagina = {
    // Carregamento inicial: ordenação da tabela de estados a partir de ?ord=.
    ordem: lerOrdBrasil(hashInicial),
    ordemRegioes: ORDEM_REGIOES_BR_PADRAO,
    ordemTipos: ORDEM_TIPOS_BR_PADRAO,
    // Carregamento inicial: preenche o campo a partir de ?q=.
    consulta: lerBuscaBrasil(hashInicial),
    cresc: null,
    hist: null,
    perfil: null,
  };
  const br = agregarLugar(dados, null);
  const botaoAleatorio = botaoMunicipioAleatorio(
    br.municipios,
    "data-br-municipio-aleatorio",
    "Abrir um município aleatório do Brasil",
  );
  const extrasAcoes = [
    botaoCopiarLink(),
    botaoBaixarCsv(),
    botaoSoBaixarCartao(),
    botaoCopiarCartao(),
    botaoBaixarCartao(),
    botaoImprimir(),
    botaoAleatorio,
  ].filter((s) => !!s && s.trim());
  container.classList.add("br-moderno");
  container.innerHTML = comCabecalhoImpressao(
    secaoHeroBrasil(dados, extrasAcoes, colunaCat, temaBr) +
      htmlSecaoDistribuicaoUfBrasil(dados, colunaCat, tiposCat) +
      secaoRetratoBrasil(dados) +
      secaoCardsRegioesBrasil(dados) +
      secaoComposicaoBrasil(dados) +
      secaoVisaoGeralBrasil(dados) +
      secaoTabelaTiposBrasil(dados) +
      secaoTabelasLugaresBrasil(dados) +
      painelBrasil(
        "br-perfil-painel",
        "Cor, combustível, ano e potência",
        "Perfil oficial da frota",
        `<div class="br-perfil" aria-busy="true">` +
          `<div id="br-cor-combustivel" class="mun-secao-alvo"><section class="secao"><h2>Cor e combustível</h2>${renderizarSkeletonLista(5)}</section></div>` +
          `<div id="br-ano-potencia" class="mun-secao-alvo"><section class="secao"><h2>Ano e potência</h2>${renderizarSkeletonLista(4)}</section></div>` +
          `</div>`,
        false,
      ) +
      painelBrasil(
        "br-marcas",
        "Marcas e modelos",
        "Mais comuns e exclusivos",
        `<div class="br-mm" aria-busy="true"><section class="secao"><h2>Marcas e modelos</h2>${renderizarSkeletonLista(6)}</section></div>`,
        false,
      ) +
      painelBrasil(
        "br-evolucao",
        "Evolução",
        "Série histórica da frota",
        `<div class="br-evolucao" aria-busy="true"><section class="secao"><h2>Evolução</h2>${renderizarSkeletonLista(4)}</section></div>`,
        false,
      ) +
      fontes(dados),
    formatarMes(dados.frota.mes),
  );
  document.title = tituloPagina("Brasil");
  // Nav por pills: abre `<details>` ancestrais antes de rolar (sem alterar hash).
  container
    .querySelector(".mun-nav-secoes")
    ?.addEventListener("click", (ev) => {
      const btn = (ev.target as Element | null)?.closest?.("[data-lug-secao]");
      if (!btn) return;
      const id = btn.getAttribute("data-lug-secao") ?? "";
      if (!id) return;
      if (id === "br-cor-combustivel" || id === "br-ano-potencia") {
        const perfil =
          container.querySelector<HTMLDetailsElement>("#br-perfil-painel");
        if (perfil && !perfil.open) perfil.open = true;
      }
      const alvo = container.querySelector<HTMLElement>("#" + id);
      if (alvo) {
        const painel =
          typeof alvo.closest === "function"
            ? (alvo.closest("details.br-painel") as HTMLDetailsElement | null)
            : null;
        if (painel && !painel.open) painel.open = true;
        if (
          typeof HTMLDetailsElement !== "undefined" &&
          alvo instanceof HTMLDetailsElement &&
          !alvo.open
        ) {
          alvo.open = true;
        }
      }
      rolarParaSecaoTerritorio(container, id);
    });
  ligarMaisAcoesBrasil(container);
  ligarPaineisImpressaoBrasil(container);
  ligarSeletorCatBrasil(container, dados, { colunaInicial: colunaCat });
  container
    .querySelector("[data-br-municipio-aleatorio]")
    ?.addEventListener("click", () => {
      const sorteado = sortearMunicipioAleatorio(br.lista);
      if (!sorteado) return;
      window.location.hash = hashMunicipio(sorteado.codigo, sorteado.nome);
    });

  conectarCopiarResumo(container, () => {
    const pop = br.populacao;
    const pm = (n: number) => (pop > 0 ? (n / pop) * 1000 : null);
    const tema = temaRotaBrasil(window.location.hash);
    return resumoTextoBrasil({
      mes: dados.frota.mes,
      total: br.total,
      populacao: pop,
      municipios: br.municipios,
      porMil: pm(br.total),
      autosPorMil: pm(coluna(dados.frota, br, "AUTOMOVEL")),
      motosPorMil: pm(coluna(dados.frota, br, "MOTOCICLETA")),
      ...(tema ? { tema: rotuloBreadcrumbBrasilTema(tema) } : {}),
      url: window.location.href,
    });
  });
  ligarCartaoImagem(container, async (api) => {
    const payload = api.montarPayloadDaRota(dados, "#/brasil");
    if (!payload) return "falhou";
    return api.gerarECompartilharCartao(payload);
  });

  const campoBuscaEstados =
    container.querySelector<HTMLInputElement>("#br-estados-busca");
  if (campoBuscaEstados && estado.consulta)
    campoBuscaEstados.value = estado.consulta;

  const sincronizarUrl = () =>
    sincronizarUrlBrasil(estado.consulta, { ord: estado.ordem });

  const aoBuscarEstados = () => {
    const busca =
      container.querySelector<HTMLInputElement>("#br-estados-busca");
    estado.consulta = busca?.value ?? "";
    sincronizarUrl();
    redesenharEstados(container, dados, estado);
  };
  const limparFiltroEstados = () => {
    estado.consulta = "";
    const busca =
      container.querySelector<HTMLInputElement>("#br-estados-busca");
    if (busca) busca.value = "";
    sincronizarUrl();
    redesenharEstados(container, dados, estado);
    busca?.focus({ preventScroll: true });
  };

  container.addEventListener("input", (ev) => {
    const t = ev.target as HTMLElement | null;
    if (t?.id === "br-estados-busca") aoBuscarEstados();
  });
  container.addEventListener("search", (ev) => {
    const t = ev.target as HTMLElement | null;
    if (t?.id === "br-estados-busca") aoBuscarEstados();
  });

  container.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    if (alvo?.closest?.("[data-br-reg-aleatorio]")) {
      const hash = sortearRegiaoBrasil(
        ordenarRegioesBrasil(
          linhasRegioes(dados, estado.cresc),
          estado.ordemRegioes,
        ),
      );
      if (hash) window.location.hash = hash;
      return;
    }
    if (alvo?.closest?.("[data-br-reg-duelo]")) {
      const hash = sortearDueloRegioesBrasil(
        ordenarRegioesBrasil(
          linhasRegioes(dados, estado.cresc),
          estado.ordemRegioes,
        ),
      );
      if (hash) window.location.hash = hash;
      return;
    }
    if (alvo?.closest?.("[data-br-est-aleatorio]")) {
      const hash = sortearEstadoBrasil(linhasEstadosVisiveis(dados, estado));
      if (hash) window.location.hash = hash;
      return;
    }
    if (alvo?.closest?.("[data-br-est-duelo]")) {
      const hash = sortearDueloEstadosBrasil(
        linhasEstadosVisiveis(dados, estado),
      );
      if (hash) window.location.hash = hash;
      return;
    }
    const t = alvo?.closest?.(
      "[data-br-regioes-csv], [data-br-estados-csv], [data-br-tipos-csv], [data-br-reg-ordem], [data-br-tipo-ordem], [data-br-estados-limpar], .br-ordenar[data-ordem]",
    );
    if (!t) return;
    if (t.matches("[data-br-estados-limpar]")) {
      limparFiltroEstados();
      return;
    }
    if (t.matches("[data-br-regioes-csv]")) {
      baixarCsv(
        nomeArquivoCsvRegioesBrasil(),
        csvRegioesBrasil(
          ordenarRegioesBrasil(
            linhasRegioes(dados, estado.cresc),
            estado.ordemRegioes,
          ),
        ),
      );
      return;
    }
    if (t.matches("[data-br-estados-csv]")) {
      const linhas = linhasEstadosVisiveis(dados, estado);
      if (!linhas.length) return;
      baixarCsv(
        nomeArquivoCsvEstadosBrasil(estado.consulta),
        csvEstadosBrasil(linhas),
      );
      return;
    }
    if (t.matches("[data-br-tipos-csv]")) {
      const lugar = agregarLugar(dados, null);
      baixarCsv(
        nomeArquivoCsvTiposBrasil(),
        csvTiposBrasil(
          ordenarTiposBrasil(
            distribuicaoTipos(
              dados.frota,
              ordenarTipos(dados.meta.tipos),
              lugar,
              lugar,
            ),
            estado.ordemTipos,
          ),
        ),
      );
      return;
    }
    const colReg = t.getAttribute("data-br-reg-ordem") ?? "";
    if (ehColunaOrdemRegioesBr(colReg)) {
      estado.ordemRegioes = proximaOrdemRegioesBr(estado.ordemRegioes, colReg);
      redesenharRegioes(container, dados, estado, colReg);
      return;
    }
    const colTipo = t.getAttribute("data-br-tipo-ordem") ?? "";
    if (ehColunaOrdemTiposBr(colTipo)) {
      estado.ordemTipos = proximaOrdemTiposBr(estado.ordemTipos, colTipo);
      redesenharTipos(container, dados, estado, colTipo);
      return;
    }
    const v = t.getAttribute("data-ordem") ?? "";
    if (!ehOrdemEstados(v)) return;
    estado.ordem = v;
    sincronizarUrl();
    redesenharEstados(container, dados, estado, v);
  });
  container.addEventListener("change", (ev) => {
    const s = ev.target as HTMLSelectElement | null;
    if (!s?.classList?.contains("br-ordem") || !ehOrdemEstados(s.value)) return;
    estado.ordem = s.value;
    sincronizarUrl();
    redesenharEstados(container, dados, estado);
  });

  redesenharEstados(container, dados, estado);
  const hashAtual = window.location.hash;
  const temaAtivoScroll = temaRotaBrasil(hashAtual);
  const hist = preencherHistorico(container, dados, id, estado);
  void preencherMM(container, id);
  void preencherPerfil(container, dados, id, estado);

  // Ctrl+K / busca da Home: `#/brasil/<tema>` cai na seção correspondente.
  // Histórico pode re-rolar após a série assíncrona (mesmo padrão de
  // estado/região).
  rolarParaTemaBrasilSeHouver(container, id, hashAtual);
  if (temaAtivoScroll === "historico") {
    void hist.then(() => {
      if (id !== renderAtual || !container.isConnected) return;
      rolarParaTemaBrasilSeHouver(container, id, window.location.hash);
    });
  } else {
    void hist;
  }
}
