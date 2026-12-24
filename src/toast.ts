/**
 * Toast leve e acessível: uma mensagem por vez, canto inferior,
 * aria-live polite. Sem dependências externas.
 * Polimento: feedback-ux-moderno.css + estados-feedback-ux-moderno.css
 * + feedback-toast-moderno.css (não editar style.css / main.ts).
 */
import "./feedback-ui.css";
import "./feedback-moderno.css";
import "./feedback-ux-moderno.css";
import "./estados-feedback-ux-moderno.css";
import "./feedback-toast-moderno.css";

export const TEMPO_TOAST_MS = 2800;
export const ID_REGIAO_TOAST = "qc-toast-regiao";
export const CLASSE_REGIAO_TOAST = "qc-toast-regiao";
export const CLASSE_TOAST = "qc-toast";
export const CLASSE_TOAST_ICONE = "qc-toast-icone";
export const CLASSE_TOAST_MENSAGEM = "qc-toast-mensagem";
export const CLASSE_TOAST_FECHAR = "qc-toast-fechar";
export const ROTULO_FECHAR_TOAST = "Fechar notificação";
export const ROTULO_REGIAO_TOAST = "Notificações";

export type TipoToast = "info" | "sucesso" | "erro";

export type OpcoesToast = {
  tipo?: TipoToast;
  duracaoMs?: number;
};

let timerToast: ReturnType<typeof setTimeout> | undefined;
let toastComFoco = false;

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

function normalizarOpcoes(
  duracaoOuOpcoes: number | OpcoesToast | undefined,
): Required<OpcoesToast> {
  if (typeof duracaoOuOpcoes === "number") {
    return { tipo: "info", duracaoMs: duracaoOuOpcoes };
  }
  return {
    tipo: duracaoOuOpcoes?.tipo ?? "info",
    duracaoMs: duracaoOuOpcoes?.duracaoMs ?? TEMPO_TOAST_MS,
  };
}

function agendarDismiss(doc: DocToast, duracaoMs: number): void {
  if (timerToast !== undefined) {
    clearTimeout(timerToast);
    timerToast = undefined;
  }
  timerToast = setTimeout(() => {
    if (toastComFoco) {
      agendarDismiss(doc, 800);
      return;
    }
    limparToast(doc);
  }, duracaoMs);
}

/**
 * Ajusta role / aria-live da região: polite para info/sucesso,
 * assertive para erros (anúncio urgente sem cobrir o fluxo).
 */
export function configurarUrgenciaToast(
  regiao: HTMLElement,
  tipo: TipoToast,
): void {
  if (tipo === "erro") {
    regiao.setAttribute("role", "alert");
    regiao.setAttribute("aria-live", "assertive");
  } else {
    regiao.setAttribute("role", "status");
    regiao.setAttribute("aria-live", "polite");
  }
}

/** Garante a região de notificações (role=status, aria-live=polite por padrão). */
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
  regiao.setAttribute("aria-label", ROTULO_REGIAO_TOAST);
  doc.body.appendChild(regiao);
  return regiao;
}

/** Remove o toast atual (se houver) e cancela o auto-dismiss. */
export function limparToast(doc: DocToast | undefined = docPadrao()): void {
  if (timerToast !== undefined) {
    clearTimeout(timerToast);
    timerToast = undefined;
  }
  toastComFoco = false;
  if (!doc) return;
  const regiao = doc.getElementById(ID_REGIAO_TOAST);
  if (!regiao) return;
  esvaziar(regiao);
}

/**
 * Exibe uma mensagem curta no canto inferior. Substitui qualquer toast
 * anterior (não empilha). Auto-dismiss após `TEMPO_TOAST_MS` (ou
 * `duracaoMs` nas opções). No-op se não houver `document` (ex.: testes em Node).
 *
 * Terceiro argumento: duração em ms (compatível) ou `{ tipo, duracaoMs }`.
 */
export function mostrarToast(
  mensagem: string,
  doc: DocToast | undefined = docPadrao(),
  duracaoOuOpcoes: number | OpcoesToast = TEMPO_TOAST_MS,
): void {
  const texto = mensagem.trim();
  if (!texto || !doc?.body) return;

  const { tipo, duracaoMs } = normalizarOpcoes(duracaoOuOpcoes);
  const regiao = garantirRegiaoToast(doc);
  configurarUrgenciaToast(regiao, tipo);
  toastComFoco = false;
  if (timerToast !== undefined) {
    clearTimeout(timerToast);
    timerToast = undefined;
  }

  // Substituição limpa: remove o toast anterior antes de inserir o novo.
  esvaziar(regiao);

  const toast = doc.createElement("div");
  toast.className = `${CLASSE_TOAST} ${CLASSE_TOAST}--${tipo}`;

  const icone = doc.createElement("span");
  icone.className = CLASSE_TOAST_ICONE;
  icone.setAttribute("aria-hidden", "true");

  const msg = doc.createElement("p");
  msg.className = CLASSE_TOAST_MENSAGEM;
  msg.textContent = texto;

  const fechar = doc.createElement("button");
  fechar.setAttribute("type", "button");
  fechar.className = CLASSE_TOAST_FECHAR;
  fechar.setAttribute("aria-label", ROTULO_FECHAR_TOAST);
  fechar.setAttribute("title", ROTULO_FECHAR_TOAST);
  fechar.textContent = "×";
  // Fakes de teste podem omitir addEventListener; no browser o botão fecha o toast.
  if (typeof fechar.addEventListener === "function") {
    fechar.addEventListener("click", () => {
      limparToast(doc);
    });
  }
  if (typeof toast.addEventListener === "function") {
    toast.addEventListener("focusin", () => {
      toastComFoco = true;
    });
    toast.addEventListener("focusout", () => {
      toastComFoco = false;
    });
  }

  toast.appendChild(icone);
  toast.appendChild(msg);
  toast.appendChild(fechar);
  regiao.appendChild(toast);

  agendarDismiss(doc, duracaoMs);
}
