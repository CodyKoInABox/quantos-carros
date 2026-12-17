/**
 * Botões discretos "Salvar gráfico" / "Copiar imagem" do cabeçalho dos
 * gráficos de evolução. O PNG em si é montado sob demanda em
 * `exportar-grafico-png.ts`.
 */

export const TEXTO_BOTAO_SALVAR_GRAFICO = "Salvar gráfico";
export const TEXTO_BOTAO_COPIAR_GRAFICO = "Copiar imagem";
export const TEXTO_IMAGEM_COPIADA = "Imagem copiada";
export const TEXTO_IMAGEM_BAIXADA = "Imagem baixada";
export const TEMPO_FEEDBACK_GRAFICO_MS = 1800;

/** HTML do botão de download (mesmo estilo de "Copiar link" / "Baixar CSV"). */
export function botaoSoSalvarGrafico(): string {
  return (
    '<button type="button" class="copiar-link salvar-grafico" data-salvar-grafico ' +
    `title="Salvar o gráfico de evolução em PNG">${TEXTO_BOTAO_SALVAR_GRAFICO}</button>`
  );
}

/** HTML do botão de cópia para a área de transferência. */
export function botaoCopiarGrafico(): string {
  return (
    '<button type="button" class="copiar-link copiar-grafico" data-copiar-grafico ' +
    `title="Copiar o gráfico de evolução em PNG para colar no WhatsApp, Discord, X, Slack etc.">${TEXTO_BOTAO_COPIAR_GRAFICO}</button>`
  );
}

/** HTML dos botões Salvar + Copiar (com status acessível). */
export function botaoSalvarGrafico(): string {
  return (
    `${botaoSoSalvarGrafico()} · ${botaoCopiarGrafico()}` +
    '<span class="sr-only" data-salvar-grafico-status role="status" aria-live="polite"></span>'
  );
}

/** Cabeçalho da seção de evolução com os botões à direita. */
export function cabecalhoEvolucao(titulo: string): string {
  return (
    `<div class="ev-cabecalho"><h3>${titulo}</h3>` +
    `<div class="ev-cabecalho-acoes">${botaoSalvarGrafico()}</div></div>`
  );
}
