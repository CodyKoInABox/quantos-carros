/**
 * Banner discreto de status offline / reconexão (pílula flutuante).
 * Ouve `offline`/`online` na `window` e `navigator.onLine` no boot.
 * Estilos em `pwa-ui.css` + `offline-moderno.css` + `pwa-offline-moderno.css`.
 * Também liga o aviso de atualização do SW.
 */
import "./pwa-ui.css";
import "./offline-moderno.css";
import "./pwa-offline-moderno.css";
import { ligarPwaAtualizacao, type JanelaPwa } from "./pwa";

export const TEXTO_OFFLINE =
  "Sem conexão — o que já está aberto segue disponível.";
export const TEXTO_ONLINE = "Conexão restabelecida.";
export const TEMPO_ONLINE_MS = 3000;

export const ID_OFFLINE_BANNER = "qc-offline-banner";
export const CLASSE_OFFLINE_BANNER = "qc-offline-banner";
export const CLASSE_OFFLINE_BANNER_ONLINE = "qc-offline-banner--online";
export const CLASSE_OFFLINE_BANNER_TEXTO = "qc-offline-banner-texto";
export const CLASSE_OFFLINE_BANNER_FECHAR = "qc-offline-banner-fechar";
export const ROTULO_DISPENSAR = "Dispensar aviso de conexão";

export type DocOfflineBanner = {
  getElementById(id: string): HTMLElement | null;
  createElement(tag: string): HTMLElement;
  body: { appendChild(no: Node): Node };
};

export type JanelaOfflineBanner = {
  navigator: { onLine: boolean; serviceWorker?: unknown };
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
  setTimeout(handler: () => void, timeout: number): number;
  clearTimeout(id: number): void;
  location?: { reload(): void };
};

function docPadrao(): DocOfflineBanner | undefined {
  return typeof document !== "undefined" ? document : undefined;
}

function janelaPadrao(): JanelaOfflineBanner | undefined {
  return typeof window !== "undefined" ? window : undefined;
}

/** Markup do banner (role=status, aria-live=polite). */
export function markupOfflineBanner(): string {
  return (
    `<div id="${ID_OFFLINE_BANNER}" class="${CLASSE_OFFLINE_BANNER}"` +
    ` role="status" aria-live="polite" aria-atomic="true" hidden>` +
    `<p class="${CLASSE_OFFLINE_BANNER_TEXTO}"></p>` +
    `<button type="button" class="${CLASSE_OFFLINE_BANNER_FECHAR}"` +
    ` aria-label="${ROTULO_DISPENSAR}" title="${ROTULO_DISPENSAR}">×</button>` +
    `</div>`
  );
}

function criarBanner(doc: DocOfflineBanner): HTMLElement {
  const banner = doc.createElement("div");
  banner.id = ID_OFFLINE_BANNER;
  banner.className = CLASSE_OFFLINE_BANNER;
  banner.setAttribute("role", "status");
  banner.setAttribute("aria-live", "polite");
  banner.setAttribute("aria-atomic", "true");
  banner.hidden = true;

  const texto = doc.createElement("p");
  texto.className = CLASSE_OFFLINE_BANNER_TEXTO;

  const fechar = doc.createElement("button");
  fechar.setAttribute("type", "button");
  fechar.className = CLASSE_OFFLINE_BANNER_FECHAR;
  fechar.setAttribute("aria-label", ROTULO_DISPENSAR);
  fechar.setAttribute("title", ROTULO_DISPENSAR);
  fechar.textContent = "×";

  banner.appendChild(texto);
  banner.appendChild(fechar);
  return banner;
}

function garantirBanner(doc: DocOfflineBanner): HTMLElement {
  const existente = doc.getElementById(ID_OFFLINE_BANNER);
  if (existente) return existente;

  const banner = criarBanner(doc);
  doc.body.appendChild(banner);
  return banner;
}

/**
 * Liga o banner de offline/reconexão e o aviso PWA de atualização.
 * Devolve teardown (remove listeners, cancela timers e esconde avisos).
 */
export function ligarOfflineBanner(
  doc: DocOfflineBanner | undefined = docPadrao(),
  janela: JanelaOfflineBanner | undefined = janelaPadrao(),
): () => void {
  if (!doc?.body || !janela) return () => {};

  const disposePwa = ligarPwaAtualizacao(doc, janela as JanelaPwa);

  const banner = garantirBanner(doc);
  const texto =
    banner.querySelector<HTMLElement>(`.${CLASSE_OFFLINE_BANNER_TEXTO}`) ??
    null;
  const fechar =
    banner.querySelector<HTMLButtonElement>(
      `.${CLASSE_OFFLINE_BANNER_FECHAR}`,
    ) ?? null;

  let timerOnline: number | undefined;
  /** True após um estado offline nesta sessão (dispara a mensagem de reconexão). */
  let esteveOffline = false;
  let dispensado = false;
  let ativo = true;

  const limparTimer = () => {
    if (timerOnline !== undefined) {
      janela.clearTimeout(timerOnline);
      timerOnline = undefined;
    }
  };

  const ocultar = () => {
    limparTimer();
    banner.hidden = true;
    banner.classList.remove(CLASSE_OFFLINE_BANNER_ONLINE);
    if (texto) texto.textContent = "";
  };

  const mostrarOffline = () => {
    limparTimer();
    esteveOffline = true;
    dispensado = false;
    banner.classList.remove(CLASSE_OFFLINE_BANNER_ONLINE);
    if (texto) texto.textContent = TEXTO_OFFLINE;
    if (fechar) fechar.hidden = false;
    banner.hidden = false;
  };

  const mostrarOnlineBreve = () => {
    limparTimer();
    if (!esteveOffline) {
      ocultar();
      return;
    }
    esteveOffline = false;
    if (dispensado) {
      ocultar();
      dispensado = false;
      return;
    }
    banner.classList.add(CLASSE_OFFLINE_BANNER_ONLINE);
    if (texto) texto.textContent = TEXTO_ONLINE;
    if (fechar) fechar.hidden = false;
    banner.hidden = false;
    timerOnline = janela.setTimeout(() => {
      timerOnline = undefined;
      if (!ativo) return;
      ocultar();
    }, TEMPO_ONLINE_MS);
  };

  const aoOffline = () => {
    if (!ativo) return;
    mostrarOffline();
  };

  const aoOnline = () => {
    if (!ativo) return;
    mostrarOnlineBreve();
  };

  const aoDispensar = () => {
    dispensado = true;
    ocultar();
  };

  janela.addEventListener("offline", aoOffline);
  janela.addEventListener("online", aoOnline);
  fechar?.addEventListener("click", aoDispensar);

  // Boot: respeita navigator.onLine === false.
  if (janela.navigator.onLine === false) {
    mostrarOffline();
  } else {
    ocultar();
  }

  return () => {
    ativo = false;
    limparTimer();
    janela.removeEventListener("offline", aoOffline);
    janela.removeEventListener("online", aoOnline);
    fechar?.removeEventListener("click", aoDispensar);
    ocultar();
    disposePwa();
  };
}
