/**
 * Botão "Compartilhar" / "Copiar link": usa Web Share quando disponível;
 * senão copia o endereço atual e mostra toast. Mantém aviso inline como
 * reforço acessível ao lado do botão quando a cópia é o caminho usado.
 */

import "./compartilhar-moderno.css";
import "./acoes-compartilhar-ux-moderno.css";
import { copiarTexto } from "./clipboard";
import {
  atualizarRotulosCompartilhar,
  compartilharRota,
  opcoesCompartilharPaginaAtual,
  rotuloBotaoCompartilhar,
  titleBotaoCompartilhar,
} from "./compartilhar";

export { copiarTexto };

export const TEXTO_COPIADO = "Link copiado!";
export const TEXTO_FALHOU = "Não foi possível copiar";
export const TEMPO_AVISO_MS = 2000;
export const ATTR_FEEDBACK_OK = "data-ok";
export const ATTR_FEEDBACK_ERRO = "data-erro";

/** HTML do botão e do aviso (lido por leitores de tela via aria-live). */
export function botaoCopiarLink(): string {
  const rotulo = rotuloBotaoCompartilhar();
  const title = titleBotaoCompartilhar();
  return (
    '<span class="copiar-link-area">' +
    `<button type="button" class="copiar-link" data-copiar-link ` +
    `aria-label="${title}" title="${title}">${rotulo}</button>` +
    '<span class="copiar-link-status" data-copiar-status role="status" ' +
    'aria-live="polite" aria-atomic="true"></span>' +
    "</span>"
  );
}

const temporizadores = new WeakMap<Element, ReturnType<typeof setTimeout>>();
const temporizadoresEstado = new WeakMap<
  Element,
  ReturnType<typeof setTimeout>
>();

/** Mostra a mensagem ao lado do botão e a apaga depois de 2 segundos. */
export function mostrarAviso(botao: Element, mensagem: string): void {
  const status = botao.parentElement?.querySelector("[data-copiar-status]");
  if (!status) return;
  status.textContent = mensagem;
  const anterior = temporizadores.get(status);
  if (anterior) clearTimeout(anterior);
  temporizadores.set(
    status,
    setTimeout(() => {
      status.textContent = "";
      temporizadores.delete(status);
    }, TEMPO_AVISO_MS),
  );
}

/**
 * Estado visual temporário (`data-ok` / `data-erro`) + aviso aria-live.
 * Não move nem prende o foco; limpa sozinho após `TEMPO_AVISO_MS`.
 */
export function mostrarFeedbackAcao(
  botao: Element,
  ok: boolean,
  mensagem: string,
): void {
  botao.removeAttribute(ATTR_FEEDBACK_OK);
  botao.removeAttribute(ATTR_FEEDBACK_ERRO);
  botao.setAttribute(ok ? ATTR_FEEDBACK_OK : ATTR_FEEDBACK_ERRO, "");
  mostrarAviso(botao, mensagem);
  const anterior = temporizadoresEstado.get(botao);
  if (anterior) clearTimeout(anterior);
  temporizadoresEstado.set(
    botao,
    setTimeout(() => {
      botao.removeAttribute(ATTR_FEEDBACK_OK);
      botao.removeAttribute(ATTR_FEEDBACK_ERRO);
      temporizadoresEstado.delete(botao);
    }, TEMPO_AVISO_MS),
  );
}

let ligado = false;

/** Verdadeiro se o elemento (e ancestrais) está visível na página. */
export function elementoVisivel(el: HTMLElement): boolean {
  if (el.hidden || el.closest("[hidden]")) return false;
  const comVisibilidade = el as HTMLElement & {
    checkVisibility?: (opcoes?: {
      checkOpacity?: boolean;
      checkVisibilityCSS?: boolean;
    }) => boolean;
  };
  if (typeof comVisibilidade.checkVisibility === "function") {
    try {
      return comVisibilidade.checkVisibility({
        checkOpacity: true,
        checkVisibilityCSS: true,
      });
    } catch {
      // Ambientes de teste sem implementação completa.
    }
  }
  return typeof el.getClientRects === "function"
    ? el.getClientRects().length > 0
    : true;
}

/**
 * Botões no menu "Mais ações" de `#/estado` / `#/regiao`: o popover pode
 * estar fechado, mas atalhos de teclado ainda devem alcançá-los.
 */
export function emMenuMaisAcoesLugar(el: Element): boolean {
  return el.closest("[data-lug-mais-acoes]") != null;
}

/**
 * Preferência: elemento visível; senão, item do menu Mais ações (estado/região).
 */
export function elementoAcionavelPorAtalho(el: HTMLElement): boolean {
  return elementoVisivel(el) || emMenuMaisAcoesLugar(el);
}

/** Primeiro botão `[data-copiar-link]` visível, ou null. */
export function botaoCopiarLinkVisivel(
  doc: Document = document,
): HTMLElement | null {
  let fallback: HTMLElement | null = null;
  for (const botao of doc.querySelectorAll<HTMLElement>("[data-copiar-link]")) {
    if (elementoVisivel(botao)) return botao;
    if (!fallback && emMenuMaisAcoesLugar(botao)) fallback = botao;
  }
  return fallback;
}

const ID_AVISO_DISCRETO = "qc-copiar-link-aviso";
let timerAvisoDiscreto: ReturnType<typeof setTimeout> | undefined;

/** Aviso acessível discreto (sr-only) quando a página não tem o botão. */
export function mostrarAvisoDiscreto(
  mensagem: string,
  doc: Document = document,
): void {
  let status = doc.getElementById(ID_AVISO_DISCRETO);
  if (!status) {
    status = doc.createElement("span");
    status.id = ID_AVISO_DISCRETO;
    status.className = "sr-only";
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    doc.body.appendChild(status);
  }
  status.textContent = "";
  status.textContent = mensagem;
  if (timerAvisoDiscreto !== undefined) clearTimeout(timerAvisoDiscreto);
  timerAvisoDiscreto = setTimeout(() => {
    status!.textContent = "";
    timerAvisoDiscreto = undefined;
  }, TEMPO_AVISO_MS);
}

/**
 * Aciona o botão de compartilhar/copiar visível (feedback no próprio botão)
 * ou compartilha `window.location.href` se a página não tiver o botão.
 */
export function acionarCopiarLink(doc: Document = document): void {
  const botao = botaoCopiarLinkVisivel(doc);
  if (botao) {
    botao.click();
    return;
  }
  void compartilharRota(opcoesCompartilharPaginaAtual());
}

/** Liga o clique em qualquer botão "Compartilhar"/"Copiar link" (uma vez só). */
export function ligarCopiarLink(doc: Document = document): void {
  if (ligado) return;
  ligado = true;
  atualizarRotulosCompartilhar(doc);
  doc.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    const botao = alvo?.closest?.("[data-copiar-link]");
    if (!botao) return;
    if (botao.getAttribute("aria-busy") === "true") return;
    botao.setAttribute("aria-busy", "true");
    void compartilharRota(opcoesCompartilharPaginaAtual())
      .then((resultado) => {
        if (resultado === "copiado")
          mostrarFeedbackAcao(botao, true, TEXTO_COPIADO);
        else if (resultado === "falhou")
          mostrarFeedbackAcao(botao, false, TEXTO_FALHOU);
      })
      .finally(() => {
        botao.removeAttribute("aria-busy");
      });
  });
}
