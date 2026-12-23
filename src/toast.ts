/**
 * Toast leve e acessível: uma mensagem por vez, canto inferior,
 * aria-live polite. Sem dependências externas.
 */

export const TEMPO_TOAST_MS = 2800;
export const ID_REGIAO_TOAST = "qc-toast-regiao";
export const CLASSE_REGIAO_TOAST = "qc-toast-regiao";
export const CLASSE_TOAST = "qc-toast";

let timerToast: ReturnType<typeof setTimeout> | undefined;

export type DocToast = {
  getElementById(id: string): HTMLElement | null;
  createElement(tag: string): HTMLElement;
  body: { appendChild(no: Node): Node };
};

function docPadrao(): DocToast | undefined {
  return typeof document !== "undefined" ? document : undefined;
}

function esvaziar(el: HTMLElement): void {
  if (typeof el.replaceChildren === "function") {
    el.replaceChildren();
  } else {
    el.textContent = "";
  }
}

/** Garante a região de notificações (role=status, aria-live=polite). */
export function garantirRegiaoToast(doc: DocToast): HTMLElement {
  let regiao = doc.getElementById(ID_REGIAO_TOAST);
  if (regiao) return regiao;

  regiao = doc.createElement("div");
  regiao.id = ID_REGIAO_TOAST;
  regiao.className = CLASSE_REGIAO_TOAST;
  regiao.setAttribute("role", "status");
  regiao.setAttribute("aria-live", "polite");
  regiao.setAttribute("aria-atomic", "true");
  regiao.setAttribute("aria-relevant", "additions text");
  doc.body.appendChild(regiao);
  return regiao;
}

/** Remove o toast atual (se houver) e cancela o auto-dismiss. */
export function limparToast(doc: DocToast | undefined = docPadrao()): void {
  if (timerToast !== undefined) {
    clearTimeout(timerToast);
    timerToast = undefined;
  }
  if (!doc) return;
  const regiao = doc.getElementById(ID_REGIAO_TOAST);
  if (!regiao) return;
  esvaziar(regiao);
}

/**
 * Exibe uma mensagem curta no canto inferior. Substitui qualquer toast
 * anterior (não empilha). Auto-dismiss após `TEMPO_TOAST_MS`.
 * No-op se não houver `document` (ex.: testes em Node).
 */
export function mostrarToast(
  mensagem: string,
  doc: DocToast | undefined = docPadrao(),
  duracaoMs: number = TEMPO_TOAST_MS,
): void {
  const texto = mensagem.trim();
  if (!texto || !doc?.body) return;

  const regiao = garantirRegiaoToast(doc);
  if (timerToast !== undefined) {
    clearTimeout(timerToast);
    timerToast = undefined;
  }

  // Substituição limpa: remove o toast anterior antes de inserir o novo.
  esvaziar(regiao);

  const toast = doc.createElement("div");
  toast.className = CLASSE_TOAST;
  toast.textContent = texto;
  regiao.appendChild(toast);

  timerToast = setTimeout(() => {
    limparToast(doc);
  }, duracaoMs);
}
