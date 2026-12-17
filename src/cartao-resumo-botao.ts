/**
 * Botões discretos "Baixar cartão PNG" / "Copiar imagem" das páginas com cartão.
 * O PNG em si é montado sob demanda em `cartao-resumo-png.ts` (e geradores).
 */

export const TEXTO_BOTAO_CARTAO = "Baixar cartão PNG";
export const TEXTO_BOTAO_COPIAR_CARTAO = "Copiar imagem";
export const TEXTO_CARTAO_BAIXADO = "Cartão baixado";
export const TEXTO_IMAGEM_COPIADA = "Imagem copiada";
export const TEMPO_FEEDBACK_CARTAO_MS = 1800;

/** HTML do botão de download (mesmo estilo de "Copiar link" / "Baixar CSV"). */
export function botaoSoBaixarCartao(): string {
  return (
    '<button type="button" class="copiar-link baixar-cartao" data-baixar-cartao ' +
    `title="Baixar um cartão PNG 1200×630 para compartilhar">${TEXTO_BOTAO_CARTAO}</button>`
  );
}

/** HTML do botão de cópia para a área de transferência. */
export function botaoCopiarCartao(): string {
  return (
    '<button type="button" class="copiar-link copiar-cartao" data-copiar-cartao ' +
    `title="Copiar o cartão PNG 1200×630 para colar no WhatsApp, Discord, X, Slack etc.">${TEXTO_BOTAO_COPIAR_CARTAO}</button>`
  );
}

/**
 * Par Baixar + Copiar (usado automaticamente em todas as páginas com cartão).
 * Separados por " · " como os demais atalhos da barra de ações.
 */
export function botaoBaixarCartao(): string {
  return `${botaoSoBaixarCartao()} · ${botaoCopiarCartao()}`;
}
