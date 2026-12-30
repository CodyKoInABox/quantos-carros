/**
 * Botões discretos "Baixar cartão PNG" / "Copiar imagem" das páginas com cartão.
 * O PNG em si é montado sob demanda em `cartao-resumo-png.ts` (e geradores).
 *
 * CSS / estado de feedback ficam nos módulos lazy (`cartao-resumo-png`,
 * `cartao-clipboard`, `cartao-imagem-botao`): este arquivo entra no chunk
 * inicial via `main.ts` (`acionarBaixarCartao`).
 */

import { elementoAcionavelPorAtalho, elementoVisivel } from "./copiar-link";

export const TEXTO_BOTAO_CARTAO = "Baixar cartão PNG";
export const TEXTO_BOTAO_COPIAR_CARTAO = "Copiar imagem";
export const TEXTO_CARTAO_BAIXADO = "Cartão baixado";
export const TEXTO_IMAGEM_COPIADA = "Imagem copiada";
export const TEXTO_ERRO_BAIXAR_CARTAO = "Erro ao baixar";
export const TEXTO_ERRO_COPIAR_CARTAO = "Erro ao copiar";
export const TEMPO_FEEDBACK_CARTAO_MS = 1800;
export const TEMPO_ERRO_CARTAO_MS = 2500;

/** Rótulos acessíveis (pt-BR) — usados em `aria-label` e `title`. */
export const ARIA_BAIXAR_CARTAO =
  "Baixar um cartão PNG 1200×630 para compartilhar";
export const ARIA_COPIAR_CARTAO =
  "Copiar o cartão PNG 1200×630 para colar no WhatsApp, Discord, X, Slack etc.";

/** HTML do botão de download (mesmo estilo de "Copiar link" / "Baixar CSV"). */
export function botaoSoBaixarCartao(): string {
  return (
    '<button type="button" class="copiar-link baixar-cartao" data-baixar-cartao ' +
    `aria-label="${ARIA_BAIXAR_CARTAO}" title="${ARIA_BAIXAR_CARTAO}">` +
    `${TEXTO_BOTAO_CARTAO}</button>`
  );
}

/** HTML do botão de cópia para a área de transferência. */
export function botaoCopiarCartao(): string {
  return (
    '<button type="button" class="copiar-link copiar-cartao" data-copiar-cartao ' +
    `aria-label="${ARIA_COPIAR_CARTAO}" title="${ARIA_COPIAR_CARTAO}">` +
    `${TEXTO_BOTAO_COPIAR_CARTAO}</button>`
  );
}

/**
 * Par Baixar + Copiar (usado automaticamente em todas as páginas com cartão).
 * Separados por " · " como os demais atalhos da barra de ações.
 * Inclui status acessível (sr-only) para anunciar Gerando… / sucesso / erro.
 */
export function botaoBaixarCartao(): string {
  return (
    `${botaoSoBaixarCartao()} · ${botaoCopiarCartao()}` +
    '<span class="sr-only" data-cartao-png-status role="status" aria-live="polite"></span>'
  );
}

/** Primeiro botão `[data-baixar-cartao]` visível e habilitado, ou null. */
export function botaoBaixarCartaoVisivel(
  doc: Document = document,
): HTMLElement | null {
  let fallback: HTMLElement | null = null;
  for (const botao of doc.querySelectorAll<HTMLElement>(
    "[data-baixar-cartao]",
  )) {
    const el = botao as HTMLButtonElement;
    const ariaDisabled =
      typeof el.getAttribute === "function"
        ? el.getAttribute("aria-disabled") === "true"
        : false;
    const desabilitado = Boolean(el.disabled) || ariaDisabled;
    if (desabilitado) continue;
    if (elementoVisivel(botao)) return botao;
    if (!fallback && elementoAcionavelPorAtalho(botao)) fallback = botao;
  }
  return fallback;
}

/**
 * Aciona o botão "Baixar cartão PNG" visível da visão atual. Se não houver
 * botão visível e habilitado, não faz nada.
 */
export function acionarBaixarCartao(doc: Document = document): void {
  const botao = botaoBaixarCartaoVisivel(doc);
  if (!botao) return;
  botao.click();
}
