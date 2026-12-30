/**
 * Formatação dos valores da legenda e do balão do mapa, além do estado
 * recolhível no mobile (persistência local com fallback seguro).
 */

import "./mapa-leitura-moderno.css";
import "./mapa-leitura-ux-moderno.css";
import "./mapa-controles-flutuantes-moderno.css";

import { formatarInteiro, formatarPorMil } from "./format";
import { esc } from "./html";
import type { Metrica } from "./selecao";

/** Chave do localStorage com a preferência expandida/recolhida. */
export const CHAVE_LEGENDA_RECOLHIDA = "qc-legenda-recolhida";

/** Largura máxima (px) em que a legenda vira pílula recolhível. */
export const LARGURA_LEGENDA_COMPACTA_PX = 768;

/** Classe no container `#legenda` quando o corpo está oculto no mobile. */
export const CLASSE_LEGENDA_RECOLHIDA = "legenda--recolhida";

/** Id do painel controlado pelo botão (`aria-controls`). */
export const ID_LEGENDA_CORPO = "legenda-corpo";

/** Rótulo visível da pílula compacta. */
export const ROTULO_LEGENDA_PILULA = "Legenda";

/** aria-label / title do botão quando a legenda está expandida. */
export const ROTULO_RECOLHER_LEGENDA = "Recolher legenda";

/** aria-label / title do botão quando a legenda está recolhida. */
export const ROTULO_EXPANDIR_LEGENDA = "Expandir legenda";

/** Nota padrão para municípios sem valor no período. */
export const TEXTO_SEM_DADOS_LEGENDA = "Sem dados neste período";

type Armazem = Pick<Storage, "getItem" | "setItem">;

/** Preferência em memória quando o localStorage não está disponível. */
let preferenciaNaSessao: boolean | null = null;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Quebra da escala: inteiro, por 1.000 hab. ou porcentagem ("12,5%", "45%"). */
export function formatarValorLegenda(metrica: Metrica, valor: number): string {
  if (metrica === "total") return formatarInteiro(valor);
  if (metrica === "por1000") return formatarPorMil(valor);
  return `${formatarPorMil(valor)}%`;
}

/**
 * Texto do balão/sidebar: "64,2% da frota".
 * Escala 0–100. Participações positivas menores que 0,01% viram "< 0,01% da frota"
 * (evita falsa impressão de zero; alinhado a `#/pesquisa`); zero real permanece
 * "0% da frota". O texto já inclui "%"; não concatenar outro.
 */
export function formatarPctDaFrota(valor: number): string {
  if (valor > 0 && valor < 0.01) return "< 0,01% da frota";
  return `${formatarPorMil(valor)}% da frota`;
}

/**
 * Rótulo limpo de uma faixa da legenda (pt-BR): "12.345 – 45.678" ou um
 * único valor quando min e max coincidem.
 */
export function formatarRotuloFaixa(minFmt: string, maxFmt: string): string {
  const a = minFmt.trim();
  const b = maxFmt.trim();
  if (!a && !b) return "";
  if (!a) return b;
  if (!b || a === b) return a;
  return `${a} – ${b}`;
}

/** Extremos da escala para o resumo compacto (mesmo formato de faixa). */
export function formatarExtremaLegenda(minFmt: string, maxFmt: string): string {
  return formatarRotuloFaixa(minFmt, maxFmt);
}

/** CSS `linear-gradient` horizontal a partir das cores da escala. */
export function gradienteCssLegenda(cores: readonly string[]): string {
  const limpas = cores.map((c) => c.trim()).filter((c) => c.length > 0);
  if (limpas.length === 0) return "transparent";
  if (limpas.length === 1) return limpas[0]!;
  return `linear-gradient(90deg, ${limpas.join(", ")})`;
}

/** Lê se a legenda deve começar expandida; null se não houver preferência. */
export function lerPreferenciaLegendaExpandida(
  armazem: Armazem | null = armazemPadrao(),
): boolean | null {
  if (preferenciaNaSessao !== null) return preferenciaNaSessao;
  try {
    const v = armazem?.getItem(CHAVE_LEGENDA_RECOLHIDA);
    if (v === "1") return false;
    if (v === "0") return true;
    return null;
  } catch {
    return null;
  }
}

/**
 * Persiste a preferência. Com armazenamento indisponível, vale só na sessão.
 * `expandida === true` grava "0" (não recolhida); false grava "1".
 */
export function salvarPreferenciaLegendaExpandida(
  expandida: boolean,
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  preferenciaNaSessao = expandida;
  try {
    if (!armazem) return false;
    armazem.setItem(CHAVE_LEGENDA_RECOLHIDA, expandida ? "0" : "1");
    return true;
  } catch {
    return false;
  }
}

/** Só para testes: limpa a preferência em memória. */
export function reiniciarPreferenciaLegendaSessao(): void {
  preferenciaNaSessao = null;
}

/**
 * Estado inicial: preferência salva vence; sem preferência, recolhida em
 * telas compactas (≤768px) e expandida no desktop.
 */
export function deveIniciarLegendaExpandida(
  larguraPx: number,
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  const salva = lerPreferenciaLegendaExpandida(armazem);
  if (salva !== null) return salva;
  return larguraPx > LARGURA_LEGENDA_COMPACTA_PX;
}

export interface BotaoLegendaAlvo {
  getAttribute(nome: string): string | null;
  setAttribute(nome: string, valor: string): void;
}

export interface AlvoLegenda {
  classList: {
    toggle(token: string, force?: boolean): boolean;
    contains(token: string): boolean;
  };
  querySelector(sel: string): BotaoLegendaAlvo | null;
}

/** Aplica classe + ARIA do botão sem remontar o HTML. */
export function aplicarEstadoLegenda(
  raiz: AlvoLegenda,
  expandida: boolean,
): void {
  raiz.classList.toggle(CLASSE_LEGENDA_RECOLHIDA, !expandida);
  const botao = raiz.querySelector(".legenda-toggle");
  if (!botao) return;
  const rotulo = expandida ? ROTULO_RECOLHER_LEGENDA : ROTULO_EXPANDIR_LEGENDA;
  botao.setAttribute("aria-expanded", expandida ? "true" : "false");
  botao.setAttribute("aria-label", rotulo);
  botao.setAttribute("title", rotulo);
}

/** Alterna recolhido/expandido, persiste e devolve o novo estado expandida. */
export function alternarEstadoLegenda(
  raiz: AlvoLegenda,
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  const expandida = raiz.classList.contains(CLASSE_LEGENDA_RECOLHIDA);
  aplicarEstadoLegenda(raiz, expandida);
  salvarPreferenciaLegendaExpandida(expandida, armazem);
  return expandida;
}

/** Lê se o DOM atual está expandido (aria ou ausência da classe). */
export function legendaEstaExpandida(raiz: AlvoLegenda): boolean {
  const botao = raiz.querySelector(".legenda-toggle");
  const aria = botao?.getAttribute("aria-expanded");
  if (aria === "true") return true;
  if (aria === "false") return false;
  return !raiz.classList.contains(CLASSE_LEGENDA_RECOLHIDA);
}

/**
 * Item de faixa da escala (amostra + rótulo tabular). A amostra fica
 * `aria-hidden` — o texto da faixa basta para leitores de tela.
 */
export function htmlItemFaixaLegenda(cor: string, rotulo: string): string {
  return (
    `<li>` +
    `<span class="cor" style="background:${esc(cor)}" aria-hidden="true"></span>` +
    `<span class="legenda-faixa-rotulo">${esc(rotulo)}</span>` +
    `</li>`
  );
}

/** Cabeçalho com título, unidade, pílula (gradiente + "Legenda") e toggle. */
export function htmlCabecalhoLegenda(
  titulo: string,
  unidade: string,
  extrema: string,
  expandida: boolean,
  coresGradiente: readonly string[] = [],
): string {
  const gradiente = gradienteCssLegenda(coresGradiente);
  const rotuloToggle = expandida
    ? ROTULO_RECOLHER_LEGENDA
    : ROTULO_EXPANDIR_LEGENDA;
  return (
    `<div class="legenda-cabecalho">` +
    `<div class="legenda-titulos">` +
    `<h2 class="legenda-titulo">${esc(titulo)}</h2>` +
    `<p class="legenda-unidade">${esc(unidade)}` +
    (extrema ? ` <span class="legenda-extrema">${esc(extrema)}</span>` : "") +
    `</p>` +
    `</div>` +
    `<button type="button" class="legenda-toggle" aria-expanded="${expandida ? "true" : "false"}" aria-controls="${ID_LEGENDA_CORPO}" aria-label="${rotuloToggle}" title="${rotuloToggle}">` +
    `<span class="legenda-pilula" aria-hidden="true">` +
    `<span class="legenda-gradiente" style="background:${esc(gradiente)}"></span>` +
    `<span class="legenda-pilula-rotulo">${ROTULO_LEGENDA_PILULA}</span>` +
    `</span>` +
    `<span class="legenda-toggle-icone" aria-hidden="true">▾</span>` +
    `</button>` +
    `</div>`
  );
}

/** Corpo (faixas + sem dados) + nota de período. */
export function htmlCorpoLegenda(opcoes: {
  itensHtml: string;
  nota: string;
  semDados?: boolean;
  corSemDados?: string;
}): string {
  const semDados =
    opcoes.semDados && opcoes.corSemDados
      ? `<ul class="legenda-sem-dados"><li><span class="cor" style="background:${esc(opcoes.corSemDados)}" aria-hidden="true"></span><span class="legenda-faixa-rotulo">${TEXTO_SEM_DADOS_LEGENDA}</span></li></ul>`
      : "";
  return (
    `<div id="${ID_LEGENDA_CORPO}" class="legenda-corpo"><ul>${opcoes.itensHtml}</ul>` +
    semDados +
    `</div>` +
    `<div class="legenda-nota">${esc(opcoes.nota)}</div>`
  );
}

/**
 * Garante rótulo acessível na raiz `#legenda` (region + aria-label).
 * Idempotente — seguro chamar a cada remontagem do HTML interno.
 */
export function prepararRaizLegenda(
  raiz: Pick<HTMLElement, "setAttribute" | "getAttribute">,
): void {
  raiz.setAttribute("role", "region");
  if (!raiz.getAttribute("aria-label")) {
    raiz.setAttribute("aria-label", ROTULO_LEGENDA_PILULA);
  }
}
