/** Página de um município, montada em seções independentes. */

import "./municipio-moderno.css";
import "./minha-cidade-moderno.css";
import {
  formatarData,
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
} from "./format";
import { porMilHabitantes, ordenarTipos } from "./selecao";
import {
  hashRankingMunicipios,
  hrefRankingTipoVeiculo,
} from "./ranking-municipios";
import {
  agregar,
  mesmaUf,
  posicao,
  taxaPorMil,
  taxasPorMil,
} from "./estatisticas";
import { svgLocalizador } from "./localizador";
import { escaparHtml } from "./html";
import { linkMapa } from "./link-mapa";
import { linkMapaFoco } from "./foco-mapa";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoMunicipio } from "./copiar-resumo-paginas";
import { baixarCsv, botaoBaixarCsv, gerarCsv, numeroCsv } from "./csv";
import { botaoCopiarCartao, botaoSoBaixarCartao } from "./cartao-resumo-botao";
import { botaoCartaoImagem, ligarCartaoImagem } from "./cartao-imagem-botao";
import { botaoFavorito } from "./favoritos";
import { botaoImprimir, comCabecalhoImpressao } from "./imprimir";
import { tituloMunicipio, tituloPagina } from "./titulos";
import {
  aplicarBreadcrumbJsonLd,
  aplicarMetaSeo,
  breadcrumbPorRota,
  metaPorRota,
} from "./seo-meta";
import { valoresPorCodigo } from "./dados";
import {
  renderizarComposicaoMunicipio,
  valoresPorTipoDeLinha,
} from "./municipio-composicao";
import {
  preencherMarcasModelos,
  secaoMarcasModelosPlaceholder,
} from "./municipio-mm";
import {
  preencherDimensoes,
  secaoAnosPlaceholder,
  secaoDimensoesPlaceholder,
} from "./municipio-dim";
import {
  preencherEvolucao,
  secaoEvolucaoPlaceholder,
} from "./municipio-historico";
import { hashComparar } from "./comparar";
import { hashExclusivosCidade } from "./exclusivos";
import {
  calcularCidadesParecidas,
  diferencaPercentualPorte,
  hashCompararMunicipios,
  htmlNomeCidadeParecida,
  larguraBarraProporcional,
  rotuloAriaComparar,
  type CidadeParecida,
  type CidadesParecidas,
} from "./cidades-parecidas";
import { htmlBlocoContextoMunicipio } from "./municipio-contexto";
import { htmlBlocoPosicoesMunicipio } from "./municipio-rankings";
import {
  municipiosParecidosNoEstado,
  type MunicipioFrotaEstado,
} from "./municipios-parecidos-estado";
import { sortearMunicipioAleatorio } from "./municipio-aleatorio";
import {
  HASH_BRASIL,
  HASH_PESQUISA,
  hashEstado,
  hashMunicipio,
  hashRegiao,
  slugNome,
} from "./rotas";
import type { Dados, MunicipioFeature, Municipios } from "./dados";
import type { Tipo } from "./selecao";

const REGIOES: Record<string, string> = {
  "1": "Norte",
  "2": "Nordeste",
  "3": "Sudeste",
  "4": "Sul",
  "5": "Centro-Oeste",
};

/** Região do Brasil pelo primeiro dígito do código IBGE. */
export function regiaoDoCodigo(codigo: string): string {
  return REGIOES[codigo[0] ?? ""] ?? "";
}

// Helpers leves reexportados para manter a API de `municipio.ts`.
export { escaparHtml } from "./html";
export { linkMapa } from "./link-mapa";

const esc = escaparHtml;
const pct = (parte: number, total: number) =>
  total > 0 ? `${formatarDecimal((parte / total) * 100)}%` : "–";
const taxa = (v: number | null) => (v === null ? "–" : formatarPorMil(v));

interface Contexto {
  dados: Dados;
  codigo: string;
  geo: MunicipioFeature;
  tipos: Tipo[];
}

/** Âncoras da navegação rápida (ids estáveis; rolagem via botão, sem alterar o hash SPA). */
export const SECOES_NAV_MUNICIPIO = [
  { id: "mun-tipos", rotulo: "Tipos" },
  { id: "mun-evolucao", rotulo: "Evolução" },
  { id: "mun-visao", rotulo: "Rankings" },
  { id: "mun-cor-combustivel", rotulo: "Cor e combustível" },
  { id: "mun-ano-potencia", rotulo: "Ano e potência" },
  { id: "mun-marcas", rotulo: "Marcas e modelos" },
  { id: "mun-parecidas", rotulo: "Parecidas" },
] as const;

export type IdSecaoNavMunicipio = (typeof SECOES_NAV_MUNICIPIO)[number]["id"];

/**
 * Bloco recolhível (`<details>`) para análises secundárias.
 * Em impressão, o conteúdo é forçado a abrir (ver `ligarImpressaoBlocos`).
 */
export function htmlBlocoRecolhivelMunicipio(opcoes: {
  id?: string;
  titulo: string;
  resumo: string;
  corpo: string;
  aberto?: boolean;
}): string {
  const idAttr = opcoes.id ? ` id="${esc(opcoes.id)}"` : "";
  return (
    `<details class="mun-bloco mun-secao-alvo"${idAttr}${opcoes.aberto ? " open" : ""}>` +
    `<summary class="mun-bloco-summary">` +
    `<span class="mun-bloco-summary-texto">` +
    `<span class="mun-bloco-titulo">${esc(opcoes.titulo)}</span>` +
    `<span class="mun-bloco-resumo">${esc(opcoes.resumo)}</span>` +
    `</span>` +
    `<span class="mun-bloco-chevron" aria-hidden="true"></span>` +
    `</summary>` +
    `<div class="mun-bloco-corpo">${opcoes.corpo}</div>` +
    `</details>`
  );
}

/** Seções da página, na ordem. Primárias abertas; secundárias em `<details>`. */
const SECOES: ((ctx: Contexto) => string)[] = [
  secaoCabecalho,
  secaoTipos,
  ({ codigo }) => secaoEvolucaoPlaceholder(codigo),
  secaoVisaoGeral,
  ({ codigo }) =>
    htmlBlocoRecolhivelMunicipio({
      id: "mun-cor-combustivel",
      titulo: "Cor e combustível",
      resumo: "Cores, combustíveis e demais dimensões SENATRAN",
      corpo: secaoDimensoesPlaceholder(codigo),
    }),
  ({ codigo }) =>
    htmlBlocoRecolhivelMunicipio({
      id: "mun-ano-potencia",
      titulo: "Ano e potência",
      resumo: "Idade da frota, ano de fabricação e potência",
      corpo: secaoAnosPlaceholder(codigo),
    }),
  ({ codigo }) =>
    htmlBlocoRecolhivelMunicipio({
      id: "mun-marcas",
      titulo: "Marcas e modelos",
      resumo: "Marcas e modelos mais comuns nesta cidade",
      corpo: secaoMarcasModelosPlaceholder(codigo),
    }),
  secaoParecidas,
  secaoFontes,
];

function nomeUf(dados: Dados, codigo: string): string {
  const uf = dados.municipios[codigo]?.uf ?? "";
  return dados.meta.ufs[uf] ?? uf;
}

/** Link `#/pesquisa?local=municipio:<ibge>` pré-filtrado para a cidade. */
export function hashPesquisaMunicipio(codigo: string): string {
  if (!/^\d{7}$/.test(codigo)) return HASH_PESQUISA;
  return HASH_PESQUISA + "?local=" + encodeURIComponent("municipio:" + codigo);
}

/**
 * Chave do localStorage da "Minha cidade" (espelha `CHAVE_MINHA_CIDADE` em
 * `minha-cidade.ts`). Lida aqui sem import estático — o módulo de geo fica
 * só no chunk lazy `import("./minha-cidade")`.
 */
export const CHAVE_MINHA_CIDADE_MUNICIPIO = "qc-minha-cidade";

/** Atalho "Comparar com \<Minha cidade\>" quando ela está salva e é outra. */
export type AtalhoCompararMinhaCidade = {
  codigo: string;
  nome: string;
  uf: string;
  /** `#/comparar?cidades=<atual>,<minha>`. */
  hash: string;
};

type ArmazemMinhaCidade = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function armazemMinhaCidadePadrao(): ArmazemMinhaCidade | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Lê o código IBGE de "Minha cidade" sem puxar o módulo de geolocalização. */
export function lerMinhaCidadeSalva(
  armazem: ArmazemMinhaCidade | null = armazemMinhaCidadePadrao(),
): string | null {
  try {
    const bruto = armazem?.getItem(CHAVE_MINHA_CIDADE_MUNICIPIO);
    return typeof bruto === "string" && /^\d{7}$/.test(bruto) ? bruto : null;
  } catch {
    return null;
  }
}

/**
 * Se há "Minha cidade" salva e diferente do município atual, devolve o
 * atalho para `#/comparar` com os dois códigos. Caso contrário, `null`.
 */
export function atalhoCompararComMinhaCidade(
  codigoAtual: string,
  municipios: Municipios,
  armazem?: ArmazemMinhaCidade | null,
): AtalhoCompararMinhaCidade | null {
  if (!/^\d{7}$/.test(codigoAtual)) return null;
  const minha =
    armazem === undefined
      ? lerMinhaCidadeSalva()
      : lerMinhaCidadeSalva(armazem);
  if (!minha || minha === codigoAtual) return null;
  const m = municipios[minha];
  if (!m) return null;
  return {
    codigo: minha,
    nome: m.nome,
    uf: m.uf,
    hash: hashComparar([codigoAtual, minha]),
  };
}

/** Markup do link discreto "Comparar com \<Nome\>". */
export function htmlCompararComMinhaCidade(
  atalho: AtalhoCompararMinhaCidade,
): string {
  const rotulo = `Comparar com ${atalho.nome}`;
  return (
    `<a class="mun-acao mun-acao-minha-cidade" href="${esc(atalho.hash)}"` +
    ` data-mun-comparar-minha-cidade="${esc(atalho.codigo)}"` +
    ` title="${esc(rotulo)}" aria-label="${esc(rotulo)}">${esc(rotulo)}</a>`
  );
}

/** Tipo de veículo (exceto TOTAL) com maior frota no município. */
export function tipoPredominanteMunicipio(
  dados: Dados,
  codigo: string,
  tipos: readonly Tipo[],
): { coluna: string; rotulo: string; qtd: number } | null {
  const linha = dados.frota.municipios[codigo] ?? [];
  const idx = (c: string) => dados.frota.colunas.indexOf(c);
  let melhor: { coluna: string; rotulo: string; qtd: number } | null = null;
  for (const t of tipos) {
    if (t.coluna === "TOTAL") continue;
    const i = idx(t.coluna);
    if (i < 0) continue;
    const qtd = linha[i] ?? 0;
    if (!melhor || qtd > melhor.qtd)
      melhor = { coluna: t.coluna, rotulo: t.rotulo, qtd };
  }
  return melhor && melhor.qtd > 0 ? melhor : null;
}

/** Breadcrumb Brasil → Região → Estado → Município (página atual). */
export function htmlBreadcrumbMunicipio(dados: Dados, codigo: string): string {
  const m = dados.municipios[codigo];
  if (!m) return "";
  const regiao = regiaoDoCodigo(codigo);
  const slugRegiao = slugNome(regiao);
  const nomeEstado = nomeUf(dados, codigo);
  return (
    `<nav class="mun-breadcrumb" aria-label="Você está em">` +
    `<ol>` +
    `<li><a href="${HASH_BRASIL}">Brasil</a></li>` +
    `<li><a href="${esc(hashRegiao(slugRegiao))}">${esc(regiao)}</a></li>` +
    `<li><a href="${esc(hashEstado(m.uf))}">${esc(nomeEstado)} (${esc(m.uf)})</a></li>` +
    `<li><a href="${esc(hashMunicipio(codigo, m.nome))}" aria-current="page">${esc(m.nome)}</a></li>` +
    `</ol></nav>`
  );
}

/** Grade de KPIs do hero (4 indicadores principais, tipografia forte). */
export function htmlKpisMunicipio(
  dados: Dados,
  codigo: string,
  tipos: readonly Tipo[],
): string {
  const m = dados.municipios[codigo];
  if (!m) return "";
  const totalMap = valoresPorCodigo(dados.frota, "TOTAL");
  const total = totalMap.get(codigo);
  const porMil =
    total === undefined ? null : porMilHabitantes(total, m.populacao);
  const posEst = posicao(totalMap, codigo, mesmaUf(codigo));
  const posBr = posicao(totalMap, codigo);
  const pred = tipoPredominanteMunicipio(dados, codigo, tipos);
  const linkPos = (
    p: ReturnType<typeof posicao>,
    indicador: IndicadorPosicaoRanking,
    ufColuna: string | null,
    escopo: string,
  ) =>
    p
      ? `<div class="mun-kpi-pos">` +
        `<a class="mun-kpi-link" href="${esc(hrefPosicaoRankingMunicipio(indicador, ufColuna))}" title="Abrir ranking correspondente">` +
        `<span class="mun-kpi-pos-valor">${formatarInteiro(p.posicao)}º</span>` +
        `<span class="mun-kpi-escopo">${esc(escopo)}</span>` +
        `</a>` +
        `<span class="mun-kpi-de">de ${formatarInteiro(p.de)}</span>` +
        `</div>`
      : `<div class="mun-kpi-pos"><span class="mun-kpi-vazio">–</span></div>`;
  const posicoes =
    `<div class="mun-kpi-posicoes">` +
    linkPos(posBr, "total", null, "Brasil") +
    linkPos(posEst, "total", m.uf, m.uf) +
    `</div>`;
  const tipoDd = pred
    ? `${esc(pred.rotulo)}<span class="mun-kpi-de">${formatarInteiro(pred.qtd)} veículos</span>`
    : "–";
  return (
    `<dl class="resumo mun-kpis" aria-label="Indicadores da frota">` +
    `<div><dt>Frota total</dt><dd>${total === undefined ? "sem dados" : formatarInteiro(total)}</dd></div>` +
    `<div><dt>Veículos/1.000 hab.</dt><dd>${taxa(porMil)}</dd></div>` +
    `<div><dt>Posição Brasil / UF</dt><dd>${posicoes}</dd></div>` +
    `<div><dt>Principal tipo</dt><dd>${tipoDd}</dd></div>` +
    `</dl>`
  );
}

/** Classe extra nos botões reutilizados dentro do menu "Mais ações". */
function comClasseMenu(html: string): string {
  return html
    .replace(
      /class="copiar-link-area"/g,
      'class="copiar-link-area" role="none"',
    )
    .replace(/<(button|a)(\s)/g, '<$1 role="menuitem" tabindex="-1"$2')
    .replace(/\bclass="([^"]*)"/g, (_m, classes: string) => {
      if (
        classes.includes("copiar-link-status") ||
        classes.includes("copiar-link-area") ||
        classes.includes("mun-mais-item")
      ) {
        return `class="${classes}"`;
      }
      return `class="${classes} mun-mais-item"`;
    });
}

/** Menu "Mais ações": secundárias agrupadas (popover nativo + teclado). */
export function htmlMaisAcoesMunicipio(codigo: string): string {
  const itens =
    `<a class="mun-mais-item" role="menuitem" tabindex="-1" href="${esc(hashPesquisaMunicipio(codigo))}">Pesquisar nesta cidade</a>` +
    `<a class="mun-mais-item" role="menuitem" tabindex="-1" href="${esc(hashExclusivosCidade(codigo))}">Carros exclusivos aqui</a>` +
    comClasseMenu(botaoCopiarResumo()) +
    comClasseMenu(botaoCartaoImagem("copiar-link cartao-imagem")) +
    comClasseMenu(botaoBaixarCsv()) +
    comClasseMenu(botaoSoBaixarCartao()) +
    comClasseMenu(botaoCopiarCartao()) +
    comClasseMenu(botaoImprimir("Imprimir / PDF")) +
    comClasseMenu(botaoCopiarLink()) +
    `<button type="button" class="mun-mais-item" role="menuitem" tabindex="-1" data-mun-aleatorio title="Abrir outro município aleatório do Brasil">Outro município</button>` +
    `<a class="mun-mais-item" role="menuitem" tabindex="-1" href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a>`;
  return (
    `<div class="mun-mais-wrap">` +
    `<button type="button" class="mun-acao mun-mais-trigger" data-mun-mais-acoes ` +
    `aria-haspopup="menu" aria-expanded="false" aria-controls="mun-mais-menu" ` +
    `popovertarget="mun-mais-menu" popovertargetaction="toggle">Mais ações</button>` +
    `<div id="mun-mais-menu" class="mun-mais-menu" popover="auto" data-mun-mais-menu>` +
    `<div class="mun-mais-lista" role="menu" aria-label="Mais ações">${itens}</div>` +
    `</div></div>`
  );
}

/** Barra de ações do hero: 2–3 principais + menu "Mais ações". */
export function htmlAcoesRapidasMunicipio(
  codigo: string,
  nome = "",
  uf = "",
  opcoes?: {
    /** Atalho "Comparar com Minha cidade" (omitido / null = não renderiza). */
    compararMinhaCidade?: AtalhoCompararMinhaCidade | null;
  },
): string {
  const fav = botaoFavorito(codigo, undefined, {
    nome: nome || undefined,
    uf: uf || undefined,
    classeExtra: "mun-acao mun-acao-primaria",
  });
  const compararMinha = opcoes?.compararMinhaCidade
    ? htmlCompararComMinhaCidade(opcoes.compararMinhaCidade)
    : "";
  return (
    `<div class="mun-acoes-rapidas" role="group" aria-label="Ações da cidade">` +
    fav +
    `<a class="mun-acao mun-acao-destaque" href="${esc(linkMapaFoco({ tipo: "municipio", codigo }))}">Ver no mapa</a>` +
    `<a class="mun-acao" href="${esc(hashComparar([codigo]))}">Comparar</a>` +
    compararMinha +
    htmlMaisAcoesMunicipio(codigo) +
    `</div>`
  );
}
/**
 * Pills de navegação por seção. Usa `<button>` + `scrollIntoView` (nunca
 * `<a href="#…">`, que sobrescreveria o hash SPA `#/municipio/…`).
 */
export function htmlNavSecoesMunicipio(): string {
  const pills = SECOES_NAV_MUNICIPIO.map(
    (s) =>
      `<button type="button" class="mun-nav-pill" data-mun-secao="${esc(s.id)}">${esc(s.rotulo)}</button>`,
  ).join("");
  return (
    `<nav class="mun-nav-secoes" aria-label="Seções desta página">` +
    `<div class="mun-nav-secoes-rolagem">${pills}</div>` +
    `</nav>`
  );
}

/** Comportamento de rolagem suave, respeitando `prefers-reduced-motion`. */
export function opcoesScrollSecaoMunicipio(
  preferReducedMotion: boolean,
): ScrollIntoViewOptions {
  return {
    behavior: preferReducedMotion ? "auto" : "smooth",
    block: "start",
  };
}

/**
 * Rola até a seção sem alterar `location.hash`. Devolve true se o alvo existia.
 * Abre `<details>` ancestral (ou o próprio alvo) para a seção ficar visível.
 */
export function rolarParaSecaoMunicipio(
  container: ParentNode,
  id: string,
  preferReducedMotion: boolean = false,
): boolean {
  // IDs da nav são controlados (`mun-…`); evita CSS.escape (indisponível em alguns testes).
  if (!/^mun-[a-z0-9-]+$/i.test(id)) return false;
  const alvo = container.querySelector<HTMLElement>("#" + id);
  if (!alvo) return false;
  const ehDetails =
    typeof HTMLDetailsElement !== "undefined" &&
    alvo instanceof HTMLDetailsElement;
  const details: HTMLDetailsElement | null = ehDetails
    ? (alvo as HTMLDetailsElement)
    : typeof alvo.closest === "function"
      ? alvo.closest("details.mun-bloco")
      : null;
  if (details && !details.open) details.open = true;
  alvo.scrollIntoView(opcoesScrollSecaoMunicipio(preferReducedMotion));
  return true;
}

function ligarNavSecoes(container: HTMLElement): void {
  const nav = container.querySelector(".mun-nav-secoes");
  if (!nav) return;
  nav.addEventListener("click", (ev) => {
    const btn = (ev.target as Element | null)?.closest?.("[data-mun-secao]");
    if (!btn) return;
    const id = btn.getAttribute("data-mun-secao") ?? "";
    if (!id) return;
    const reduzir = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    rolarParaSecaoMunicipio(container, id, reduzir);
  });
}

/** Itens focáveis do menu "Mais ações". */
function itensMenuMaisAcoes(menu: HTMLElement): HTMLElement[] {
  return [
    ...menu.querySelectorAll<HTMLElement>(
      '[role="menuitem"]:not([disabled]):not([aria-disabled="true"])',
    ),
  ];
}

/**
 * Popover "Mais ações": Escape/clique fora (nativo), setas no menu,
 * sincroniza `aria-expanded` e fecha após comando.
 */
export function ligarMaisAcoesMunicipio(container: HTMLElement): void {
  const trigger = container.querySelector<HTMLButtonElement>(
    "[data-mun-mais-acoes]",
  );
  const menu = container.querySelector<HTMLElement>("[data-mun-mais-menu]");
  if (!trigger || !menu) return;
  if (trigger.dataset.munMaisLigado === "1") return;
  trigger.dataset.munMaisLigado = "1";

  const syncExpanded = () => {
    const aberto =
      typeof menu.matches === "function" && menu.matches(":popover-open");
    trigger.setAttribute("aria-expanded", aberto ? "true" : "false");
  };

  menu.addEventListener("toggle", (ev) => {
    syncExpanded();
    const te = ev as ToggleEvent;
    if (te.newState !== "open") return;
    // Abertura por teclado (ArrowDown): foca o 1º item.
    if (trigger.dataset.munMaisTeclado === "1") {
      trigger.dataset.munMaisTeclado = "";
      itensMenuMaisAcoes(menu)[0]?.focus();
    }
  });

  trigger.addEventListener("keydown", (ev) => {
    if (ev.key !== "ArrowDown") return;
    ev.preventDefault();
    trigger.dataset.munMaisTeclado = "1";
    if (!menu.matches(":popover-open")) {
      try {
        menu.showPopover();
      } catch {
        trigger.click();
      }
    } else {
      itensMenuMaisAcoes(menu)[0]?.focus();
    }
  });

  menu.addEventListener("keydown", (ev) => {
    const items = itensMenuMaisAcoes(menu);
    if (!items.length) return;
    const atual = document.activeElement as HTMLElement | null;
    const i = atual ? items.indexOf(atual) : -1;
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (ev.key === "Home") {
      ev.preventDefault();
      items[0]?.focus();
    } else if (ev.key === "End") {
      ev.preventDefault();
      items[items.length - 1]?.focus();
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      try {
        menu.hidePopover();
      } catch {
        /* popover indisponível */
      }
      trigger.focus();
    }
  });

  menu.addEventListener("click", (ev) => {
    const item = (ev.target as Element | null)?.closest?.('[role="menuitem"]');
    if (!item || item.tagName !== "BUTTON") return;
    queueMicrotask(() => {
      try {
        menu.hidePopover();
      } catch {
        /* ignore */
      }
      trigger.setAttribute("aria-expanded", "false");
    });
  });
}

/** Em `@media print`, abre os blocos recolhíveis e restaura depois. */
export function ligarImpressaoBlocosMunicipio(container: HTMLElement): void {
  if (container.dataset.munPrintLigado === "1") return;
  container.dataset.munPrintLigado = "1";
  const abrir = () => {
    for (const d of container.querySelectorAll<HTMLDetailsElement>(
      "details.mun-bloco",
    )) {
      d.dataset.munPrintWasOpen = d.open ? "1" : "0";
      d.open = true;
    }
  };
  const restaurar = () => {
    for (const d of container.querySelectorAll<HTMLDetailsElement>(
      "details.mun-bloco",
    )) {
      if (d.dataset.munPrintWasOpen === "0") d.open = false;
      delete d.dataset.munPrintWasOpen;
    }
  };
  window.addEventListener("beforeprint", abrir);
  window.addEventListener("afterprint", restaurar);
}

function secaoCabecalho({ dados, codigo, tipos }: Contexto): string {
  const m = dados.municipios[codigo]!;
  const anoPop = dados.meta.populacao.ano;
  const regiao = regiaoDoCodigo(codigo);
  const compararMinha = atalhoCompararComMinhaCidade(codigo, dados.municipios);
  const ehMinhaCidade = lerMinhaCidadeSalva() === codigo;
  return (
    `<header class="municipio-cabecalho mun-hero">` +
    htmlBreadcrumbMunicipio(dados, codigo) +
    `<div class="mun-hero-topo">` +
    `<div class="mun-hero-identidade">` +
    `<h2 class="municipio-titulo">${esc(m.nome)} <span class="mun-hero-uf">${esc(m.uf)}</span>` +
    (ehMinhaCidade
      ? ` <span class="mc-ref-chip" data-mc-ref-chip>Sua cidade</span>`
      : "") +
    `</h2>` +
    `<p class="municipio-sub mun-hero-meta">` +
    (regiao ? `<span class="mun-hero-regiao">${esc(regiao)}</span>` : "") +
    `<span class="sub-info">Pop. IBGE ${anoPop}: ${formatarInteiro(m.populacao)}</span>` +
    `<span class="sub-data">SENATRAN ${esc(formatarMes(dados.frota.mes))}</span>` +
    `</p>` +
    `</div>` +
    htmlAcoesRapidasMunicipio(codigo, m.nome, m.uf, {
      compararMinhaCidade: compararMinha,
    }) +
    `</div>` +
    htmlKpisMunicipio(dados, codigo, tipos) +
    htmlNavSecoesMunicipio() +
    `</header>`
  );
}

/** Rankings, benchmark e comparação (recolhíveis). */
function secaoVisaoGeral(ctx: Contexto): string {
  const contexto = htmlBlocoContextoMunicipio(ctx.dados, ctx.codigo);
  const posicoes = htmlBlocoPosicoesMunicipio(ctx.dados, ctx.codigo);
  const rankings = secaoRankingsELocalizacao(ctx);
  const comparacoes = secaoComparacoes(ctx);
  return (
    `<div id="mun-visao" class="mun-visao-grupo mun-secao-alvo">` +
    htmlBlocoRecolhivelMunicipio({
      titulo: "Rankings e localização",
      resumo: "Posições no estado e no Brasil · mapa da UF",
      corpo: posicoes + rankings,
    }) +
    (contexto
      ? htmlBlocoRecolhivelMunicipio({
          titulo: "Benchmark de motorização",
          resumo: "Município × média da UF × média do Brasil",
          corpo: contexto,
        })
      : "") +
    htmlBlocoRecolhivelMunicipio({
      titulo: "Comparação por tipo",
      resumo: "Veículos por 1.000 hab. vs estado e Brasil",
      corpo: comparacoes,
    }) +
    `</div>`
  );
}

/** Frota parecida no estado + cidades de porte parecido. */
function secaoParecidas(ctx: Contexto): string {
  const frota = secaoFrotaParecidaEstado(ctx);
  const porte = secaoCidadesParecidas(ctx);
  if (!frota && !porte) return "";
  return htmlBlocoRecolhivelMunicipio({
    id: "mun-parecidas",
    titulo: "Cidades parecidas",
    resumo: "Vizinhos de frota no estado e porte semelhante",
    corpo: frota + porte,
  });
}

function botaoCsvTabela(attr: string): string {
  return `<button type="button" class="cmp-link-cidade rm-csv" ${attr}>Baixar CSV</button>`;
}

/** Linha da tabela "Veículos por tipo" (e do CSV correspondente). */
export interface LinhaTipoMunCsv {
  /** Coluna SENATRAN (ex.: AUTOMOVEL), para o link do ranking. */
  coluna: string;
  rotulo: string;
  qtd: number;
  /** Percentual 0–100 da frota total; null se o total for 0. */
  pct: number | null;
  porMil: number | null;
}

/** Colunas ordenáveis da tabela Veículos por tipo. */
export type ColunaOrdemTiposMun = "tipo" | "qtd" | "pct" | "porMil";

export type EstadoOrdemTiposMun = {
  coluna: ColunaOrdemTiposMun;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_TIPOS_MUNICIPIO: {
  valor: ColunaOrdemTiposMun;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "qtd", rotulo: "Quantidade", crescente: false },
  { valor: "pct", rotulo: "% do total", crescente: false },
  { valor: "porMil", rotulo: "Por 1.000 hab.", crescente: false },
  { valor: "tipo", rotulo: "Tipo (A–Z)", crescente: true },
];

/** Padrão da tabela: quantidade decrescente. */
export const ORDEM_PADRAO_TIPOS_MUNICIPIO: EstadoOrdemTiposMun = {
  coluna: "qtd",
  crescente: false,
};

export function ehColunaOrdemTiposMun(v: string): v is ColunaOrdemTiposMun {
  return ORDENS_TIPOS_MUNICIPIO.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico: desc; Tipo: A–Z). */
export function direcaoInicialOrdemTiposMun(
  coluna: ColunaOrdemTiposMun,
): boolean {
  return (
    ORDENS_TIPOS_MUNICIPIO.find((o) => o.valor === coluna)?.crescente ?? false
  );
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemTiposMunicipio(
  atual: EstadoOrdemTiposMun,
  clicada: ColunaOrdemTiposMun,
): EstadoOrdemTiposMun {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemTiposMun(clicada),
  };
}

/**
 * Ordena as linhas por qualquer coluna. Nulls (pct / porMil) ficam no fim.
 * Desempate: rótulo A–Z, depois coluna SENATRAN.
 */
export function ordenarLinhasTiposMunicipio(
  linhas: readonly LinhaTipoMunCsv[],
  estado: EstadoOrdemTiposMun,
): LinhaTipoMunCsv[] {
  const { coluna, crescente } = estado;
  const valor = (l: LinhaTipoMunCsv): number | string | null => {
    if (coluna === "tipo") return l.rotulo;
    if (coluna === "qtd") return l.qtd;
    if (coluna === "pct") return l.pct;
    return l.porMil;
  };
  const desempate = (a: LinhaTipoMunCsv, b: LinhaTipoMunCsv) =>
    a.rotulo.localeCompare(b.rotulo, "pt-BR") ||
    a.coluna.localeCompare(b.coluna, "pt-BR");
  return [...linhas].sort((a, b) => {
    const va = valor(a);
    const vb = valor(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (typeof va === "string" && typeof vb === "string") {
      const c = va.localeCompare(vb, "pt-BR");
      return (crescente ? c : -c) || desempate(a, b);
    }
    const primario = crescente
      ? (va as number) - (vb as number)
      : (vb as number) - (va as number);
    return primario || desempate(a, b);
  });
}

/** Tipos do município (sem TOTAL), sem ordenar — use `ordenarLinhasTiposMunicipio`. */
export function linhasTiposMunicipio(
  dados: Dados,
  codigo: string,
  tipos: readonly Tipo[],
): LinhaTipoMunCsv[] {
  const m = dados.municipios[codigo];
  if (!m) return [];
  const linha = dados.frota.municipios[codigo] ?? [];
  const idx = (c: string) => dados.frota.colunas.indexOf(c);
  const total = linha[idx("TOTAL")] ?? 0;
  return tipos
    .filter((t) => t.coluna !== "TOTAL" && idx(t.coluna) >= 0)
    .map((t) => {
      const qtd = linha[idx(t.coluna)] ?? 0;
      return {
        coluna: t.coluna,
        rotulo: t.rotulo,
        qtd,
        pct: total > 0 ? (qtd / total) * 100 : null,
        porMil: porMilHabitantes(qtd, m.populacao),
      };
    });
}

/** CSV da composição por tipo de veículo (respeita a ordem recebida). */
export function csvTiposMunicipio(linhas: readonly LinhaTipoMunCsv[]): string {
  return gerarCsv(
    ["Tipo", "Quantidade", "% do total", "Por 1.000 hab."],
    linhas.map((l) => [
      l.rotulo,
      l.qtd,
      numeroCsv(l.pct, 1),
      numeroCsv(l.porMil, 1),
    ]),
  );
}

export function nomeArquivoCsvTiposMunicipio(slug: string, uf: string): string {
  return "quantos-carros-" + slug + "-" + uf.toLowerCase() + "-tipos.csv";
}

function botaoOrdemTipos(
  coluna: ColunaOrdemTiposMun,
  atual: EstadoOrdemTiposMun,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === atual.coluna;
  const aria = ativo ? (atual.crescente ? "ascending" : "descending") : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar mun-tipos-ordenar${numerico ? "" : " mun-tipos-ordenar-nome"}${ativo ? " ativo" : ""}" data-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.crescente ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function seletorOrdemTipos(ordem: EstadoOrdemTiposMun): string {
  return (
    `<label class="controle br-ordem-seletor mun-tipos-ordem-seletor"><span>Ordenar por</span><select class="mun-tipos-ordem" aria-label="Ordenar veículos por tipo">` +
    ORDENS_TIPOS_MUNICIPIO.map(
      (o) =>
        `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    ).join("") +
    `</select></label>`
  );
}

function corpoTabelaTiposMunicipio(
  linhas: readonly LinhaTipoMunCsv[],
  uf: string,
): string {
  const maior = Math.max(1, ...linhas.map((l) => l.qtd));
  return linhas
    .map((l) => {
      const href = hrefRankingTipoVeiculo(l.coluna, { uf });
      const title = `Ver ranking de municípios por ${l.rotulo}`;
      return (
        `<tr><th scope="row"><a href="${esc(href)}" class="tabela-posicao-link" title="${esc(title)}">${esc(l.rotulo)}</a></th>` +
        `<td class="num">${formatarInteiro(l.qtd)}</td>` +
        `<td class="num" data-rotulo="% do total">${l.pct === null ? "–" : `${formatarDecimal(l.pct)}%`}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${taxa(l.porMil)}</td>` +
        `<td class="barra-celula"><span class="barra" style="width:${((l.qtd / maior) * 100).toFixed(1)}%"></span></td></tr>`
      );
    })
    .join("");
}

export function tabelaTiposMunicipioHtml(
  linhas: readonly LinhaTipoMunCsv[],
  ordem: EstadoOrdemTiposMun,
  total: number,
  populacao: number,
  uf: string,
): string {
  const ordenadas = ordenarLinhasTiposMunicipio(linhas, ordem);
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes mun-tabela-tipos">` +
    `<thead><tr>` +
    botaoOrdemTipos("tipo", ordem, "Tipo", false) +
    botaoOrdemTipos("qtd", ordem, "Quantidade") +
    botaoOrdemTipos("pct", ordem, "% do total") +
    botaoOrdemTipos("porMil", ordem, "Por 1.000 hab.") +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead>` +
    `<tbody>${corpoTabelaTiposMunicipio(ordenadas, uf)}</tbody>` +
    `<tfoot><tr><th scope="row">Total</th><td class="num">${formatarInteiro(total)}</td><td class="num">${pct(total, total)}</td><td class="num">${taxa(porMilHabitantes(total, populacao))}</td><td></td></tr></tfoot>` +
    `</table></div>`
  );
}

function secaoTipos({ dados, codigo, tipos }: Contexto): string {
  const m = dados.municipios[codigo]!;
  const linha = dados.frota.municipios[codigo] ?? [];
  const idx = (c: string) => dados.frota.colunas.indexOf(c);
  const total = linha[idx("TOTAL")] ?? 0;
  const itens = linhasTiposMunicipio(dados, codigo, tipos);
  const valores = valoresPorTipoDeLinha(dados.frota.colunas, linha);
  return (
    `<section id="mun-tipos" class="secao mun-secao-alvo" data-mun-tipos-secao>` +
    `<div class="mm-subcabecalho"><h2>Veículos por tipo</h2>${botaoCsvTabela("data-mun-tipos-csv")}</div>` +
    renderizarComposicaoMunicipio(valores, total, codigo) +
    `<div class="lista-controles mun-tipos-controles">${seletorOrdemTipos(ORDEM_PADRAO_TIPOS_MUNICIPIO)}</div>` +
    `<div data-mun-tipos>${tabelaTiposMunicipioHtml(itens, ORDEM_PADRAO_TIPOS_MUNICIPIO, total, m.populacao, m.uf)}</div>` +
    `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use o seletor). O CSV acompanha a ordem ativa.</p></section>`
  );
}

function secaoComparacoes({ dados, codigo, tipos }: Contexto): string {
  const m = dados.municipios[codigo]!;
  const linha = dados.frota.municipios[codigo] ?? [];
  const uf = agregar(dados.frota, dados.municipios, mesmaUf(codigo));
  const br = agregar(dados.frota, dados.municipios);
  const linhas = tipos
    .filter((t) => dados.frota.colunas.includes(t.coluna))
    .map((t) => {
      const i = dados.frota.colunas.indexOf(t.coluna);
      const cidade = porMilHabitantes(linha[i] ?? 0, m.populacao);
      const e = taxaPorMil(uf[i]!);
      const b = taxaPorMil(br[i]!);
      const cmp =
        cidade !== null && b !== null && b > 0
          ? `${cidade >= b ? "+" : "−"}${formatarDecimal(Math.abs(cidade / b - 1) * 100)}%`
          : "–";
      return (
        `<tr${t.coluna === "TOTAL" ? ' class="destaque"' : ""}><th scope="row">${esc(t.rotulo)}</th>` +
        `<td class="num" data-rotulo="Município">${taxa(cidade)}</td><td class="num" data-rotulo="Estado (${esc(m.uf)})">${taxa(e)}</td>` +
        `<td class="num" data-rotulo="Brasil">${taxa(b)}</td><td class="num" data-rotulo="vs. Brasil">${cmp}</td></tr>`
      );
    })
    .join("");
  return (
    `<section class="secao"><h3 class="mun-titulo-interno">Comparação por tipo (por 1.000 hab.)</h3>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Tipo</th><th scope="col" class="num">Município</th><th scope="col" class="num">Estado (${esc(dados.municipios[codigo]!.uf)})</th><th scope="col" class="num">Brasil</th><th scope="col" class="num">Município vs. Brasil</th></tr></thead>` +
    `<tbody>${linhas}</tbody></table></div>` +
    `<p class="nota">Detalhamento por tipo de veículo. As médias usam a mesma regra do bloco acima (soma da frota ÷ soma da população).</p></section>`
  );
}

/** Indicadores da tabela "Posição no ranking" com link para `#/ranking/municipios`. */
export type IndicadorPosicaoRanking =
  "total" | "por-mil" | "automoveis-por-mil";

/**
 * Hash do ranking de municípios para a posição clicável.
 * `pop: 0` garante que qualquer município (mesmo pequeno) aparece no ranking.
 */
export function hrefPosicaoRankingMunicipio(
  indicador: IndicadorPosicaoRanking,
  uf: string | null,
): string {
  return hashRankingMunicipios({
    indicador,
    tipo: "TOTAL",
    regiao: null,
    uf: uf ? uf.toUpperCase() : null,
    pop: 0,
    porte: "",
    ordem: { coluna: "valor", crescente: false },
    q: "",
  });
}

function secaoRankings({ dados, codigo }: Contexto): string {
  const total = valoresPorCodigo(dados.frota, "TOTAL");
  const taxas = taxasPorMil(total, dados.municipios);
  const automoveis = valoresPorCodigo(dados.frota, "AUTOMOVEL");
  const taxasAutos = taxasPorMil(automoveis, dados.municipios);
  const filtroUf = mesmaUf(codigo);
  const ufSigla = dados.municipios[codigo]!.uf;
  const nomeEstado = nomeUf(dados, codigo);
  const cel = (
    p: ReturnType<typeof posicao>,
    indicador: IndicadorPosicaoRanking,
    ufColuna: string | null,
  ) =>
    p
      ? `<a href="${esc(hrefPosicaoRankingMunicipio(indicador, ufColuna))}" title="Abrir ranking correspondente">${formatarInteiro(p.posicao)}º de ${formatarInteiro(p.de)}</a>`
      : "–";
  const linha = (
    rotulo: string,
    v: Map<string, number>,
    indicador: IndicadorPosicaoRanking,
  ) =>
    `<tr><th scope="row">${rotulo}</th>` +
    `<td class="num">${cel(posicao(v, codigo, filtroUf), indicador, ufSigla)}</td>` +
    `<td class="num">${cel(posicao(v, codigo), indicador, null)}</td></tr>`;
  return (
    `<section class="secao"><h3>Posição no ranking</h3>` +
    `<div class="tabela-rolagem"><table class="tabela">` +
    `<thead><tr><th scope="col">Critério</th><th scope="col" class="num">Em ${esc(nomeEstado)}</th><th scope="col" class="num">No Brasil</th></tr></thead>` +
    `<tbody>` +
    `${linha("Total de veículos", total, "total")}` +
    `${linha("Veículos por 1.000 hab.", taxas, "por-mil")}` +
    `${linha("Automóveis por 1.000 hab.", taxasAutos, "automoveis-por-mil")}` +
    `</tbody></table></div>` +
    `<p class="nota">1º = maior valor. Municípios empatados recebem a mesma posição.</p></section>`
  );
}

/** Ranking e mapa lado a lado em telas largas. */
function secaoRankingsELocalizacao(ctx: Contexto): string {
  return `<div class="pagina-colunas">${secaoRankings(ctx)}${secaoLocalizacao(ctx)}</div>`;
}

/** Legenda do mapa de localização, sem repetir o nome quando a cidade tem o nome do estado. */
export function legendaLocalizador(
  nome: string,
  uf: string,
  nomeEstado: string,
): string {
  if (uf === "DF") return `Localização de ${nome} no Distrito Federal.`;
  if (nome === nomeEstado) return `${nome} em destaque no mapa do estado.`;
  return `Localização de ${nome} no estado: ${nomeEstado}.`;
}

function secaoLocalizacao({ dados, codigo, geo }: Contexto): string {
  const svg = svgLocalizador(geo, codigo);
  if (!svg) return "";
  return (
    `<section class="secao"><h3>Localização</h3><figure class="localizador-figura">${svg}` +
    `<figcaption>${esc(legendaLocalizador(dados.municipios[codigo]!.nome, dados.municipios[codigo]!.uf, nomeUf(dados, codigo)))}</figcaption></figure></section>`
  );
}

/** Badge de diferença percentual (ou "mesmo porte") vs a cidade atual. */
function htmlDeltaPorte(
  peer: number | null | undefined,
  atual: number | null | undefined,
): string {
  const d = diferencaPercentualPorte(peer, atual);
  const cls =
    d.classe === "mais"
      ? "pp-delta pp-delta-mais"
      : d.classe === "menos"
        ? "pp-delta pp-delta-menos"
        : d.classe === "igual"
          ? "pp-delta pp-delta-igual"
          : "pp-delta pp-delta-nulo";
  const titulo =
    d.classe === "igual"
      ? "Mesmo porte desta cidade"
      : d.classe === "nulo"
        ? "Diferença indisponível"
        : "Diferença percentual vs esta cidade";
  return `<span class="${cls}" title="${esc(titulo)}">${esc(d.rotulo)}</span>`;
}

/** Mini barra proporcional (0–100%) da frota frente ao maior do conjunto. */
function htmlMiniBarraPorte(valor: number | null, maxFrota: number): string {
  const w = larguraBarraProporcional(valor, maxFrota);
  return (
    `<div class="pp-barra-trilha" aria-hidden="true">` +
    `<span class="pp-barra-preenchida" style="width:${w.toFixed(1)}%"></span>` +
    `</div>`
  );
}

function cartaoParecida(
  p: CidadeParecida,
  opcoes: {
    nomeAtual: string;
    totalAtual: number | null;
    porMilAtual: number | null;
    maxFrota: number;
    anoPop: number;
  },
): string {
  const pop = p.populacao > 0 ? formatarInteiro(p.populacao) : "sem dados";
  const frota = p.total === null ? "sem dados" : formatarInteiro(p.total);
  const porMil = p.porMil === null ? "–" : formatarPorMil(p.porMil);
  // Prefere veículos/1.000 hab. quando ambos existem; senão frota total.
  const metricPeer =
    p.porMil !== null && opcoes.porMilAtual !== null ? p.porMil : p.total;
  const metricAtual =
    p.porMil !== null && opcoes.porMilAtual !== null
      ? opcoes.porMilAtual
      : opcoes.totalAtual;
  const aria = rotuloAriaComparar(opcoes.nomeAtual, p.nome);
  return (
    `<li class="pp-item">` +
    `<div class="pp-principal">` +
    // Estrela compacta ao lado do link (btn-favorito soIcone); oculta em @media print.
    htmlNomeCidadeParecida(p) +
    `<a class="pp-comparar" href="${esc(p.hashComparar)}" aria-label="${esc(aria)}" title="${esc(aria)}">Comparar</a>` +
    `</div>` +
    `<div class="pp-comparativo">` +
    `<div class="pp-comparativo-topo">` +
    `<span class="pp-frota-rotulo">Frota total <strong>${frota}</strong></span>` +
    htmlDeltaPorte(metricPeer, metricAtual) +
    `</div>` +
    htmlMiniBarraPorte(p.total, opcoes.maxFrota) +
    `</div>` +
    `<dl class="pp-metas">` +
    `<div><dt>População (${opcoes.anoPop})</dt><dd>${pop}</dd></div>` +
    `<div><dt>Veículos/1.000 hab.</dt><dd>${porMil}</dd></div>` +
    `</dl>` +
    `</li>`
  );
}

/** Cartão de vizinho de frota no mesmo estado (sem estrela). */
function cartaoFrotaParecidaEstado(
  v: MunicipioFrotaEstado,
  opcoes: {
    codigoAtual: string;
    nomeAtual: string;
    totalAtual: number;
    maxFrota: number;
  },
): string {
  const frota = formatarInteiro(v.total);
  const aria = rotuloAriaComparar(opcoes.nomeAtual, v.nome);
  const href = hashCompararMunicipios(opcoes.codigoAtual, v.codigo);
  return (
    `<li class="pp-item">` +
    `<div class="pp-principal">` +
    `<a class="pp-nome" href="${esc(hashMunicipio(v.codigo, v.nome))}">${esc(v.nome)} ` +
    `<span class="pp-uf">${esc(v.uf)}</span></a>` +
    `<a class="pp-comparar" href="${esc(href)}" aria-label="${esc(aria)}" title="${esc(aria)}">Comparar</a>` +
    `</div>` +
    `<div class="pp-comparativo">` +
    `<div class="pp-comparativo-topo">` +
    `<span class="pp-frota-rotulo">Frota total <strong>${frota}</strong></span>` +
    htmlDeltaPorte(v.total, opcoes.totalAtual) +
    `</div>` +
    htmlMiniBarraPorte(v.total, opcoes.maxFrota) +
    `</div>` +
    `</li>`
  );
}

/** Entradas com frota TOTAL da mesma UF (e demais) para o helper puro. */
function entradasFrotaEstado(dados: Dados): MunicipioFrotaEstado[] {
  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  const out: MunicipioFrotaEstado[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    const total = totais.get(codigo);
    if (total === undefined || !Number.isFinite(total)) continue;
    out.push({ codigo, nome: m.nome, uf: m.uf, total });
  }
  return out;
}

/** Linhas de municípios vizinhos no ranking estadual por frota. */
function secaoFrotaParecidaEstado({ dados, codigo }: Contexto): string {
  const m = dados.municipios[codigo];
  if (!m) return "";
  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  const totalAtual = totais.get(codigo);
  if (totalAtual === undefined || !Number.isFinite(totalAtual)) return "";

  const atual: MunicipioFrotaEstado = {
    codigo,
    nome: m.nome,
    uf: m.uf,
    total: totalAtual,
  };
  const r = municipiosParecidosNoEstado(atual, entradasFrotaEstado(dados));
  if (!r.vizinhas.length) return "";

  const nomeEstado = dados.meta.ufs[m.uf] ?? m.uf;
  const maxFrota = Math.max(
    totalAtual,
    ...r.vizinhas
      .map((v) => v.total)
      .filter((t) => Number.isFinite(t) && t > 0),
  );
  const cards = r.vizinhas
    .map((v) =>
      cartaoFrotaParecidaEstado(v, {
        codigoAtual: codigo,
        nomeAtual: m.nome,
        totalAtual,
        maxFrota,
      }),
    )
    .join("");
  const comparar = r.compararSemelhantes
    ? `<a class="cmp-link-cidade pp-botao-top2" href="${esc(r.compararSemelhantes)}">Comparar com semelhantes</a>`
    : "";
  return (
    `<section class="secao pp-secao" aria-labelledby="fp-titulo">` +
    `<div class="pp-cabecalho">` +
    `<div class="pp-titulos">` +
    `<h3 id="fp-titulo">Frota parecida em ${esc(nomeEstado)}</h3>` +
    `<p class="pp-subtitulo">Vizinhos no ranking estadual por frota total</p>` +
    `</div>${comparar}</div>` +
    `<ul class="pp-lista">${cards}</ul>` +
    `<p class="nota">Diferença percentual frente a ${esc(m.nome)}. ` +
    `Clique em Comparar para abrir o comparador lado a lado.</p>` +
    `</section>`
  );
}

function secaoCidadesParecidas({ dados, codigo }: Contexto): string {
  const r: CidadesParecidas | null = calcularCidadesParecidas(dados, codigo);
  if (!r || r.peers.length === 0) return "";
  const m = dados.municipios[codigo]!;
  const totalRaw = valoresPorCodigo(dados.frota, "TOTAL").get(codigo);
  const totalAtual =
    totalRaw === undefined || !Number.isFinite(totalRaw) ? null : totalRaw;
  const porMilAtual =
    totalAtual === null ? null : porMilHabitantes(totalAtual, m.populacao);
  const maxFrota = Math.max(
    totalAtual ?? 0,
    ...r.peers
      .map((p) => p.total)
      .filter((t): t is number => t !== null && Number.isFinite(t) && t > 0),
  );
  const ano = dados.meta.populacao.ano;
  const botaoTop2 =
    r.peers.length >= 2
      ? `<a class="cmp-link-cidade pp-botao-top2" href="${esc(r.hashCompararTop2)}">Comparar com as 2 mais próximas</a>`
      : "";
  return (
    `<section class="secao pp-secao" aria-labelledby="pp-titulo">` +
    `<div class="pp-cabecalho">` +
    `<div class="pp-titulos">` +
    `<h3 id="pp-titulo">Cidades de porte parecido</h3>` +
    `<p class="pp-subtitulo">${esc(r.subtitulo)}</p>` +
    `</div>${botaoTop2}</div>` +
    `<ul class="pp-lista">` +
    r.peers
      .map((p) =>
        cartaoParecida(p, {
          nomeAtual: m.nome,
          totalAtual,
          porMilAtual,
          maxFrota,
          anoPop: ano,
        }),
      )
      .join("") +
    `</ul>` +
    `<p class="nota">Ordenado pela proximidade de população` +
    (m.populacao > 0 ? "" : " (frota total, sem população nesta cidade)") +
    `. Clique em Comparar para abrir o comparador lado a lado.</p>` +
    `</section>`
  );
}

function secaoFontes({ dados }: Contexto): string {
  const { meta } = dados;
  const publicado = meta.senatran.modificado_em
    ? `, modificado em ${formatarData(meta.senatran.modificado_em)}`
    : "";
  return (
    `<section class="secao fontes"><h2>Fontes</h2><p>` +
    `<a href="${esc(meta.senatran.url)}" rel="noopener">SENATRAN – frota por município e tipo, ${esc(formatarMes(meta.mes_referencia))}</a>${publicado}. ` +
    `População: <a href="https://sidra.ibge.gov.br/tabela/6579" rel="noopener">IBGE, estimativas ${meta.populacao.ano}</a>. ` +
    `Malha e nomes: IBGE.</p></section>`
  );
}

export function renderizarMunicipio(
  container: HTMLElement,
  dados: Dados,
  codigo: string,
  geo: MunicipioFeature,
): void {
  const mesRef = formatarMes(dados.frota.mes);
  const voltar = `<p class="mun-voltar"><a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a> · ${botaoCopiarLink()} · ${botaoImprimir()}</p>`;
  const m = dados.municipios[codigo];
  if (!m) {
    container.innerHTML = comCabecalhoImpressao(
      `${voltar}<h2>Município não encontrado</h2><p>Não há dados para o código ${esc(codigo)}.</p>`,
      mesRef,
    );
    document.title = tituloPagina("Município não encontrado");
    return;
  }
  const ctx: Contexto = {
    dados,
    codigo,
    geo,
    tipos: ordenarTipos(dados.meta.tipos),
  };
  container.innerHTML = comCabecalhoImpressao(
    SECOES.map((s) => s(ctx)).join(""),
    mesRef,
  );
  document.title = tituloMunicipio(m.nome, m.uf);
  const rotuloMun = `${m.nome} (${m.uf})`;
  const metaBase = metaPorRota({ pagina: "municipio", codigo });
  aplicarMetaSeo({
    ...metaBase,
    titulo: document.title,
    descricao: `Ficha de ${rotuloMun}: tipos, marcas, modelos, perfil da frota e comparação com o estado e o Brasil (SENATRAN e IBGE).`,
  });
  aplicarBreadcrumbJsonLd(
    breadcrumbPorRota(
      { pagina: "municipio", codigo },
      { rotuloMunicipio: rotuloMun },
    ),
  );
  container
    .querySelector("[data-mun-aleatorio]")
    ?.addEventListener("click", () => {
      const pool = Object.entries(dados.municipios).map(([c, mun]) => ({
        codigo: c,
        nome: mun.nome,
      }));
      const sorteado = sortearMunicipioAleatorio(pool, codigo);
      if (!sorteado) return;
      window.location.hash = hashMunicipio(sorteado.codigo, sorteado.nome);
    });
  conectarCopiarResumo(container, () => {
    const totalMap = valoresPorCodigo(dados.frota, "TOTAL");
    const total = totalMap.get(codigo) ?? 0;
    const pred = tipoPredominanteMunicipio(dados, codigo, ctx.tipos);
    return resumoTextoMunicipio({
      nome: m.nome,
      uf: m.uf,
      mes: dados.frota.mes,
      total,
      porMil: porMilHabitantes(total, m.populacao),
      tipoLider: pred?.rotulo ?? null,
      url: window.location.href,
    });
  });
  ligarCartaoImagem(container, async (api) => {
    const payload = api.montarPayloadMunicipio(dados, codigo);
    if (!payload) return "falhou";
    return api.gerarECompartilharCartao(payload);
  });
  ligarMaisAcoesMunicipio(container);
  ligarImpressaoBlocosMunicipio(container);
  ligarNavSecoes(container);
  ligarOrdenacaoTipos(container, dados, codigo, ctx.tipos);
  void preencherMarcasModelos(container, dados, codigo);
  void preencherDimensoes(container, dados, codigo);
  void preencherEvolucao(container, dados, codigo);
}

/** Ordenação clicável + CSV na ordem ativa da tabela Veículos por tipo. */
function ligarOrdenacaoTipos(
  container: HTMLElement,
  dados: Dados,
  codigo: string,
  tipos: readonly Tipo[],
): void {
  const secao = container.querySelector<HTMLElement>("[data-mun-tipos-secao]");
  if (!secao) return;
  const m = dados.municipios[codigo];
  if (!m) return;
  const linha = dados.frota.municipios[codigo] ?? [];
  const total = linha[dados.frota.colunas.indexOf("TOTAL")] ?? 0;
  const base = linhasTiposMunicipio(dados, codigo, tipos);
  let ordem: EstadoOrdemTiposMun = { ...ORDEM_PADRAO_TIPOS_MUNICIPIO };

  const redesenhar = (manterFoco?: string) => {
    const area = secao.querySelector<HTMLElement>("[data-mun-tipos]");
    if (area) {
      area.innerHTML = tabelaTiposMunicipioHtml(
        base,
        ordem,
        total,
        m.populacao,
        m.uf,
      );
    }
    const sel = secao.querySelector<HTMLSelectElement>(".mun-tipos-ordem");
    if (sel) sel.value = ordem.coluna;
    if (manterFoco) {
      secao
        .querySelector<HTMLButtonElement>(
          `.mun-tipos-ordenar[data-ordem="${manterFoco}"]`,
        )
        ?.focus({ preventScroll: true });
    }
  };

  secao.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-mun-tipos-csv]")) {
      baixarCsv(
        nomeArquivoCsvTiposMunicipio(slugNome(m.nome), m.uf),
        csvTiposMunicipio(ordenarLinhasTiposMunicipio(base, ordem)),
      );
      return;
    }
    const b = t?.closest?.(".mun-tipos-ordenar");
    if (!b) return;
    const v = b.getAttribute("data-ordem") ?? "";
    if (!ehColunaOrdemTiposMun(v)) return;
    ordem = proximaOrdemTiposMunicipio(ordem, v);
    redesenhar(v);
  });

  secao
    .querySelector<HTMLSelectElement>(".mun-tipos-ordem")
    ?.addEventListener("change", (ev) => {
      const v = (ev.target as HTMLSelectElement).value;
      if (!ehColunaOrdemTiposMun(v)) return;
      ordem = {
        coluna: v,
        crescente: direcaoInicialOrdemTiposMun(v),
      };
      redesenhar();
    });
}
