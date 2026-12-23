/**
 * Registro do Service Worker e aviso discreto de nova versão (waiting).
 * Estilos em `pwa-ui.css` + polimento em `pwa-offline-moderno.css`.
 * Sem dependências externas.
 */
import "./pwa-ui.css";
import "./pwa-offline-moderno.css";

export const TEXTO_ATUALIZACAO = "Nova versão disponível.";
export const ROTULO_ATUALIZAR = "Atualizar";
export const ROTULO_DISPENSAR_ATUALIZACAO = "Dispensar aviso de atualização";

export const ID_PWA_ATUALIZACAO = "qc-pwa-atualizacao";
export const CLASSE_PWA_ATUALIZACAO = "qc-pwa-atualizacao";
export const CLASSE_PWA_ATUALIZACAO_TEXTO = "qc-pwa-atualizacao-texto";
export const CLASSE_PWA_ATUALIZACAO_ACAO = "qc-pwa-atualizacao-acao";
export const CLASSE_PWA_ATUALIZACAO_FECHAR = "qc-pwa-atualizacao-fechar";

export const MSG_SKIP_WAITING = { type: "SKIP_WAITING" } as const;

export type DocPwa = {
  getElementById(id: string): HTMLElement | null;
  createElement(tag: string): HTMLElement;
  body: { appendChild(no: Node): Node };
};

export type ServiceWorkerLike = {
  state: string;
  postMessage(message: unknown): void;
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
};

export type ServiceWorkerRegistrationLike = {
  waiting: ServiceWorkerLike | null;
  installing: ServiceWorkerLike | null;
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
};

export type ServiceWorkerContainerLike = {
  controller: ServiceWorkerLike | null;
  register(
    scriptURL: string,
    options?: { scope?: string },
  ): Promise<ServiceWorkerRegistrationLike>;
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
};

export type JanelaPwa = {
  navigator: { serviceWorker?: ServiceWorkerContainerLike };
  location?: { reload(): void };
};

export type OpcoesPwa = {
  /** URL do script do SW (padrão: `${BASE_URL}sw.js`). */
  scriptUrl?: string;
  /** Recarrega a página após o novo SW assumir o controle. */
  recarregar?: () => void;
};

function docPadrao(): DocPwa | undefined {
  return typeof document !== "undefined" ? document : undefined;
}

function janelaPadrao(): JanelaPwa | undefined {
  return typeof window !== "undefined" ? window : undefined;
}

/** Monta a URL do SW a partir do BASE_URL do Vite (ex.: `/quantos-carros/sw.js`). */
export function urlSwPadrao(baseUrl?: string): string {
  const base =
    baseUrl ??
    (typeof import.meta !== "undefined" && import.meta.env?.BASE_URL
      ? String(import.meta.env.BASE_URL)
      : "/");
  const normalizada = base.endsWith("/") ? base : `${base}/`;
  // Concatenação simples: `new URL(rel, baseRelativa)` falha no browser.
  return `${normalizada}sw.js`;
}

/** Markup do aviso de atualização (role=status, aria-live=polite). */
export function markupPwaAtualizacao(): string {
  return (
    `<div id="${ID_PWA_ATUALIZACAO}" class="${CLASSE_PWA_ATUALIZACAO}"` +
    ` role="status" aria-live="polite" aria-atomic="true" hidden>` +
    `<p class="${CLASSE_PWA_ATUALIZACAO_TEXTO}">${TEXTO_ATUALIZACAO}</p>` +
    `<button type="button" class="${CLASSE_PWA_ATUALIZACAO_ACAO}">` +
    `${ROTULO_ATUALIZAR}</button>` +
    `<button type="button" class="${CLASSE_PWA_ATUALIZACAO_FECHAR}"` +
    ` aria-label="${ROTULO_DISPENSAR_ATUALIZACAO}"` +
    ` title="${ROTULO_DISPENSAR_ATUALIZACAO}">×</button>` +
    `</div>`
  );
}

function criarAviso(doc: DocPwa): HTMLElement {
  const aviso = doc.createElement("div");
  aviso.id = ID_PWA_ATUALIZACAO;
  aviso.className = CLASSE_PWA_ATUALIZACAO;
  aviso.setAttribute("role", "status");
  aviso.setAttribute("aria-live", "polite");
  aviso.setAttribute("aria-atomic", "true");
  aviso.hidden = true;

  const texto = doc.createElement("p");
  texto.className = CLASSE_PWA_ATUALIZACAO_TEXTO;
  texto.textContent = TEXTO_ATUALIZACAO;

  const acao = doc.createElement("button");
  acao.setAttribute("type", "button");
  acao.className = CLASSE_PWA_ATUALIZACAO_ACAO;
  acao.textContent = ROTULO_ATUALIZAR;

  const fechar = doc.createElement("button");
  fechar.setAttribute("type", "button");
  fechar.className = CLASSE_PWA_ATUALIZACAO_FECHAR;
  fechar.setAttribute("aria-label", ROTULO_DISPENSAR_ATUALIZACAO);
  fechar.setAttribute("title", ROTULO_DISPENSAR_ATUALIZACAO);
  fechar.textContent = "×";

  aviso.appendChild(texto);
  aviso.appendChild(acao);
  aviso.appendChild(fechar);
  return aviso;
}

function garantirAviso(doc: DocPwa): HTMLElement {
  const existente = doc.getElementById(ID_PWA_ATUALIZACAO);
  if (existente) return existente;
  const aviso = criarAviso(doc);
  doc.body.appendChild(aviso);
  return aviso;
}

function observarInstalling(
  worker: ServiceWorkerLike | null,
  temController: boolean,
  aoInstalado: (w: ServiceWorkerLike) => void,
  ativo: () => boolean,
): () => void {
  if (!worker) return () => {};

  const aoStateChange = () => {
    if (!ativo()) return;
    if (worker.state === "installed" && temController) {
      aoInstalado(worker);
    }
  };

  worker.addEventListener("statechange", aoStateChange);
  if (worker.state === "installed" && temController) {
    aoInstalado(worker);
  }

  return () => {
    worker.removeEventListener("statechange", aoStateChange);
  };
}

/**
 * Registra o Service Worker (quando disponível) e exibe um aviso discreto
 * quando há uma versão em `waiting`. Devolve teardown.
 */
export function ligarPwaAtualizacao(
  doc: DocPwa | undefined = docPadrao(),
  janela: JanelaPwa | undefined = janelaPadrao(),
  opcoes: OpcoesPwa = {},
): () => void {
  if (!doc?.body || !janela) return () => {};

  const sw = janela.navigator.serviceWorker;
  if (!sw || typeof sw.register !== "function") return () => {};

  const aviso = garantirAviso(doc);
  const botaoAtualizar =
    aviso.querySelector<HTMLButtonElement>(`.${CLASSE_PWA_ATUALIZACAO_ACAO}`) ??
    null;
  const botaoFechar =
    aviso.querySelector<HTMLButtonElement>(
      `.${CLASSE_PWA_ATUALIZACAO_FECHAR}`,
    ) ?? null;

  let ativo = true;
  let waiting: ServiceWorkerLike | null = null;
  let regAtual: ServiceWorkerRegistrationLike | null = null;
  let disposeInstalling: (() => void) | undefined;
  let aguardandoControllerChange = false;

  const recarregar =
    opcoes.recarregar ??
    (() => {
      janela.location?.reload();
    });

  const ocultar = () => {
    aviso.hidden = true;
  };

  const mostrar = (worker: ServiceWorkerLike) => {
    waiting = worker;
    aviso.hidden = false;
  };

  const estaAtivo = () => ativo;

  const ligarInstalling = (worker: ServiceWorkerLike | null) => {
    disposeInstalling?.();
    disposeInstalling = observarInstalling(
      worker,
      Boolean(sw.controller),
      mostrar,
      estaAtivo,
    );
  };

  const aoAtualizar = () => {
    if (!ativo || !waiting) return;
    aguardandoControllerChange = true;
    waiting.postMessage(MSG_SKIP_WAITING);
  };

  const aoDispensar = () => {
    waiting = null;
    ocultar();
  };

  const aoControllerChange = () => {
    if (!ativo || !aguardandoControllerChange) return;
    aguardandoControllerChange = false;
    recarregar();
  };

  const aoUpdateFound = () => {
    if (!ativo || !regAtual) return;
    ligarInstalling(regAtual.installing);
  };

  botaoAtualizar?.addEventListener("click", aoAtualizar);
  botaoFechar?.addEventListener("click", aoDispensar);
  sw.addEventListener("controllerchange", aoControllerChange);

  const scriptUrl = opcoes.scriptUrl ?? urlSwPadrao();

  void sw
    .register(scriptUrl)
    .then((reg) => {
      if (!ativo) return;
      regAtual = reg;
      if (reg.waiting && sw.controller) {
        mostrar(reg.waiting);
      }
      ligarInstalling(reg.installing);
      reg.addEventListener("updatefound", aoUpdateFound);
    })
    .catch(() => {
      // Registro falhou (HTTP, permissão, etc.) — UI permanece oculta.
    });

  return () => {
    ativo = false;
    waiting = null;
    disposeInstalling?.();
    botaoAtualizar?.removeEventListener("click", aoAtualizar);
    botaoFechar?.removeEventListener("click", aoDispensar);
    sw.removeEventListener("controllerchange", aoControllerChange);
    regAtual?.removeEventListener("updatefound", aoUpdateFound);
    ocultar();
  };
}
