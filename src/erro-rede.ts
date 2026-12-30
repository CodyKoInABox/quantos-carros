/**
 * Estado de erro de rede amigável com botão "Tentar novamente".
 * Usado nas páginas que carregam JSON assíncrono (mobile / rede instável).
 * Estilos base em style.css; polimento em offline-moderno.css +
 * feedback-ux-moderno.css + estados-feedback-ux-moderno.css +
 * feedback-toast-moderno.css (não editar style.css / main.ts).
 */

import "./offline-moderno.css";
import "./feedback-ux-moderno.css";
import "./estados-feedback-ux-moderno.css";
import "./feedback-toast-moderno.css";
import { esc } from "./html";

export const MENSAGEM_ERRO_REDE =
  "Não conseguimos carregar os dados agora. Verifique a conexão e tente de novo.";
export const ROTULO_TENTAR_NOVAMENTE = "Tentar novamente";
export const SELETOR_BOTAO_RETRY = "[data-erro-rede-retry]";

export interface OpcoesMarkupErroRede {
  /** Mensagem principal (padrão amigável em português). */
  mensagem?: string;
  /** Detalhe curto opcional (ex.: HTTP 503). */
  detalhe?: string;
  /** Classes extras no wrapper. */
  className?: string;
}

export type AoTentarNovamente = () => void | Promise<void>;

/** Markup acessível do estado de erro + botão de retry (≥ 44px via CSS). */
export function markupErroRede(opcoes: OpcoesMarkupErroRede = {}): string {
  const mensagem = (opcoes.mensagem ?? MENSAGEM_ERRO_REDE).trim();
  const detalhe = opcoes.detalhe?.trim();
  const cls = ["erro-rede", opcoes.className].filter(Boolean).join(" ");
  return (
    `<div class="${esc(cls)}" role="alert" aria-live="assertive" aria-atomic="true">` +
    `<span class="erro-rede-marca" aria-hidden="true"></span>` +
    `<div class="erro-rede-corpo">` +
    `<p class="erro-rede-mensagem">${esc(mensagem)}</p>` +
    (detalhe ? `<p class="erro-rede-detalhe">${esc(detalhe)}</p>` : "") +
    `<button type="button" class="erro-rede-retry" data-erro-rede-retry` +
    ` aria-label="${esc(ROTULO_TENTAR_NOVAMENTE)}">` +
    `${esc(ROTULO_TENTAR_NOVAMENTE)}</button>` +
    `</div>` +
    `</div>`
  );
}

/**
 * Seção com título + estado de erro (páginas com blocos lazy).
 */
export function markupSecaoErroRede(
  titulo: string,
  opcoes: OpcoesMarkupErroRede & { heading?: "h2" | "h3" } = {},
): string {
  const h = opcoes.heading ?? "h2";
  return (
    `<section class="secao"><${h}>${esc(titulo)}</${h}>` +
    `${markupErroRede(opcoes)}</section>`
  );
}

/**
 * Liga o botão "Tentar novamente" em `raiz`. Enquanto o callback roda,
 * o botão fica `disabled` + `aria-busy` para evitar clique concorrente.
 * Retorna função que remove o listener (no-op se não houver botão).
 */
export function ligarErroRede(
  raiz: ParentNode,
  aoTentar: AoTentarNovamente,
): () => void {
  const botao = raiz.querySelector<HTMLButtonElement>(SELETOR_BOTAO_RETRY);
  if (!botao) return () => {};

  let emCurso = false;
  const handler = (ev: Event) => {
    ev.preventDefault();
    if (emCurso || botao.disabled) return;
    emCurso = true;
    botao.disabled = true;
    botao.setAttribute("aria-busy", "true");
    // Dispara o retry na hora; o finally espera Promise se aoTentar devolver uma.
    void Promise.resolve(aoTentar())
      .catch((erro: unknown) => {
        console.error(erro);
      })
      .finally(() => {
        if (!botao.isConnected) return;
        emCurso = false;
        botao.disabled = false;
        botao.removeAttribute("aria-busy");
      });
  };

  botao.addEventListener("click", handler);
  return () => botao.removeEventListener("click", handler);
}

/**
 * Substitui o conteúdo de `el` pelo estado de erro e liga o retry.
 * `prefixoHtml` (já escapado pelo chamador) entra antes do bloco de erro
 * (ex.: botão voltar, abas).
 */
export function mostrarErroRede(
  el: HTMLElement,
  aoTentar: AoTentarNovamente,
  opcoes: OpcoesMarkupErroRede & { prefixoHtml?: string } = {},
): void {
  const { prefixoHtml = "", ...resto } = opcoes;
  el.innerHTML = prefixoHtml + markupErroRede(resto);
  ligarErroRede(el, aoTentar);
}
