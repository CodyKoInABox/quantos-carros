/**
 * Botão discreto "Baixar cartão PNG" das páginas geográficas.
 * O PNG em si é montado sob demanda em `cartao-resumo-png.ts`.
 */

export const TEXTO_BOTAO_CARTAO = "Baixar cartão PNG";
export const TEXTO_CARTAO_BAIXADO = "Cartão baixado";
export const TEMPO_FEEDBACK_CARTAO_MS = 1800;

/** HTML do botão (mesmo estilo de "Copiar link" / "Baixar CSV"). */
export function botaoBaixarCartao(): string {
  return (
    '<button type="button" class="copiar-link baixar-cartao" data-baixar-cartao ' +
    `title="Baixar um cartão PNG 1200×630 para compartilhar">${TEXTO_BOTAO_CARTAO}</button>`
  );
}
