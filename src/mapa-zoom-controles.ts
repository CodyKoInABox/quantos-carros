/**
 * Controles de zoom do mapa principal (Aproximar / Afastar / Centralizar Brasil):
 * HTML acessível, estado disabled em min/max, atalhos de teclado e anúncio
 * aria-live. Sem trabalho em mousemove — só reage a clique, tecla e zoomend.
 */

import {
  ehCampoDeTexto,
  temModificadorAtalho,
  type AlvoTecla,
  type TeclaAtalho,
} from "./atalhos";
import "./mapa-controles-moderno.css";
import "./mapa-zoom-moderno.css";
import "./mapa-controles-flutuantes-moderno.css";

/** Limites alinhados a `criarMapa` em mapa.ts. */
export const ZOOM_MIN_MAPA = 2;
export const ZOOM_MAX_MAPA = 10;

/** Duração padrão do zoomIn/zoomOut (ms); 0 com prefers-reduced-motion. */
export const DURACAO_ZOOM_PASSO_MS = 300;

/** Rótulos acessíveis (pt-BR) — title inclui o atalho de teclado. */
export const ROTULO_GRUPO_ZOOM = "Controles de zoom do mapa";
export const ROTULO_APROXIMAR = "Aproximar o mapa";
export const TITLE_APROXIMAR = "Aproximar o mapa (+)";
export const ROTULO_AFASTAR = "Afastar o mapa";
export const TITLE_AFASTAR = "Afastar o mapa (−)";
export const ROTULO_CENTRALIZAR = "Centralizar no Brasil";
export const TITLE_CENTRALIZAR = "Centralizar no Brasil (0)";
export const ROTULO_VISIVEL_CENTRALIZAR = "Brasil";

export type AcaoZoomControle = "aproximar" | "afastar" | "resetar";

export interface EstadoBotoesZoom {
  aproximarDisabled: boolean;
  afastarDisabled: boolean;
}

/** True se ainda dá para aproximar (abaixo do máximo). */
export function podeAproximar(
  zoom: number,
  maxZoom: number = ZOOM_MAX_MAPA,
): boolean {
  return zoom < maxZoom - 1e-6;
}

/** True se ainda dá para afastar (acima do mínimo). */
export function podeAfastar(
  zoom: number,
  minZoom: number = ZOOM_MIN_MAPA,
): boolean {
  return zoom > minZoom + 1e-6;
}

/** Estado `disabled` dos botões +/− a partir do zoom atual. */
export function estadoBotoesZoom(
  zoom: number,
  minZoom: number = ZOOM_MIN_MAPA,
  maxZoom: number = ZOOM_MAX_MAPA,
): EstadoBotoesZoom {
  return {
    aproximarDisabled: !podeAproximar(zoom, maxZoom),
    afastarDisabled: !podeAfastar(zoom, minZoom),
  };
}

/** Texto discreto para leitores de tela após a ação. */
export function anuncioAcaoZoom(acao: AcaoZoomControle): string {
  switch (acao) {
    case "aproximar":
      return "Mapa aproximado";
    case "afastar":
      return "Mapa afastado";
    case "resetar":
      return "Visão do Brasil restaurada";
  }
}

/**
 * Atalhos do mapa: `+`/`=` aproximar, `-` afastar, `0` resetar Brasil.
 * Ignora campos de texto, modificadores e acorde "g" pendente.
 * `mapaAtivo === false` desliga (página fora do mapa).
 */
export function acaoAtalhoZoomMapa(
  ev: TeclaAtalho,
  alvo: AlvoTecla | null | undefined,
  opcoes: { mapaAtivo?: boolean; acordeGPendente?: boolean } = {},
): AcaoZoomControle | null {
  if (opcoes.mapaAtivo === false) return null;
  if (opcoes.acordeGPendente) return null;
  if (ev.defaultPrevented || ev.isComposing) return null;
  if (temModificadorAtalho(ev) || ev.shiftKey) return null;
  if (ehCampoDeTexto(alvo)) return null;

  const k = ev.key;
  if (k === "+" || k === "=") return "aproximar";
  if (k === "-") return "afastar";
  if (k === "0") return "resetar";
  return null;
}

/** Duração do passo de zoom respeitando prefers-reduced-motion. */
export function duracaoZoomPasso(
  reduzirMovimento: boolean,
  ms: number = DURACAO_ZOOM_PASSO_MS,
): number {
  return reduzirMovimento ? 0 : ms;
}

/** Markup dos três botões + região aria-live. */
export function htmlControlesZoomMapa(): string {
  return (
    `<div class="mapa-zoom-controles" role="group" ` +
    `aria-label="${ROTULO_GRUPO_ZOOM}">` +
    `<button type="button" class="mapa-zoom-btn" data-zoom-acao="aproximar" ` +
    `aria-label="${ROTULO_APROXIMAR}" title="${TITLE_APROXIMAR}">+</button>` +
    `<button type="button" class="mapa-zoom-btn" data-zoom-acao="afastar" ` +
    `aria-label="${ROTULO_AFASTAR}" title="${TITLE_AFASTAR}">−</button>` +
    `<button type="button" class="mapa-zoom-btn mapa-zoom-btn--reset" ` +
    `data-zoom-acao="resetar" aria-label="${ROTULO_CENTRALIZAR}" ` +
    `title="${TITLE_CENTRALIZAR}">${ROTULO_VISIVEL_CENTRALIZAR}</button>` +
    `<span class="sr-only" data-zoom-anuncio role="status" ` +
    `aria-live="polite" aria-atomic="true"></span>` +
    `</div>`
  );
}

function ehAcaoZoom(v: string): v is AcaoZoomControle {
  return v === "aproximar" || v === "afastar" || v === "resetar";
}

/** Controle devolvido por `montarControlesZoomMapa`. */
export interface ControleZoomMapaUi {
  /** Atualiza `disabled` de +/− conforme o zoom. */
  sincronizar(zoom: number, minZoom?: number, maxZoom?: number): void;
  /** Anuncia a ação na região aria-live. */
  anunciar(acao: AcaoZoomControle): void;
  /** Remove listeners de teclado/clique. */
  destruir(): void;
}

export interface OpcoesMontarZoomControles {
  /** Documento para keydown (padrão: document). */
  doc?: Document;
  /** Se false, atalhos de teclado não disparam. */
  mapaAtivo?: () => boolean;
  /** false desliga o listener de teclado (útil em testes). */
  ligarTeclado?: boolean;
}

/**
 * Monta os controles em `raiz` e liga clique + teclado.
 * `aoAcao` aplica zoom/reset no mapa (o caller valida min/max se quiser).
 */
export function montarControlesZoomMapa(
  raiz: HTMLElement,
  aoAcao: (acao: AcaoZoomControle) => void,
  opcoes: OpcoesMontarZoomControles = {},
): ControleZoomMapaUi {
  raiz.innerHTML = htmlControlesZoomMapa();

  const btnAprox = raiz.querySelector<HTMLButtonElement>(
    '[data-zoom-acao="aproximar"]',
  );
  const btnAfast = raiz.querySelector<HTMLButtonElement>(
    '[data-zoom-acao="afastar"]',
  );
  const anuncio = raiz.querySelector<HTMLElement>("[data-zoom-anuncio]");
  const doc = opcoes.doc ?? (typeof document !== "undefined" ? document : null);

  const sincronizar = (
    zoom: number,
    minZoom: number = ZOOM_MIN_MAPA,
    maxZoom: number = ZOOM_MAX_MAPA,
  ): void => {
    const e = estadoBotoesZoom(zoom, minZoom, maxZoom);
    if (btnAprox) btnAprox.disabled = e.aproximarDisabled;
    if (btnAfast) btnAfast.disabled = e.afastarDisabled;
  };

  const anunciar = (acao: AcaoZoomControle): void => {
    if (!anuncio) return;
    // Troca o texto para garantir que o leitor de tela reanuncie.
    anuncio.textContent = "";
    anuncio.textContent = anuncioAcaoZoom(acao);
  };

  const aoClique = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (!alvo || typeof alvo.closest !== "function") return;
    const btn = alvo.closest<HTMLButtonElement>("[data-zoom-acao]");
    if (!btn || !raiz.contains(btn) || btn.disabled) return;
    const acao = btn.dataset.zoomAcao ?? "";
    if (!ehAcaoZoom(acao)) return;
    aoAcao(acao);
  };

  raiz.addEventListener("click", aoClique);

  let onKeyDown: ((ev: KeyboardEvent) => void) | null = null;
  if (opcoes.ligarTeclado !== false && doc) {
    onKeyDown = (ev: KeyboardEvent) => {
      if (opcoes.mapaAtivo && !opcoes.mapaAtivo()) return;
      const acao = acaoAtalhoZoomMapa(ev, ev.target as AlvoTecla | null);
      if (!acao) return;
      // Não aproxima/afasta se o botão correspondente está disabled.
      if (acao === "aproximar" && btnAprox?.disabled) return;
      if (acao === "afastar" && btnAfast?.disabled) return;
      ev.preventDefault();
      aoAcao(acao);
    };
    doc.addEventListener("keydown", onKeyDown);
  }

  const destruir = (): void => {
    raiz.removeEventListener("click", aoClique);
    if (onKeyDown && doc) doc.removeEventListener("keydown", onKeyDown);
    onKeyDown = null;
    raiz.innerHTML = "";
  };

  return { sincronizar, anunciar, destruir };
}
