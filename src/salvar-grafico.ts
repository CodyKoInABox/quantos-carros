/**
 * Botão discreto "Salvar gráfico" do cabeçalho dos gráficos de evolução.
 * O PNG em si é montado sob demanda em `exportar-grafico-png.ts`.
 */

/** HTML do botão (mesmo estilo de "Copiar link" / "Baixar CSV"). */
export function botaoSalvarGrafico(): string {
  return (
    '<button type="button" class="copiar-link salvar-grafico" data-salvar-grafico ' +
    'title="Salvar o gráfico de evolução em PNG">Salvar gráfico</button>' +
    '<span class="sr-only" data-salvar-grafico-status role="status" aria-live="polite"></span>'
  );
}

/** Cabeçalho da seção de evolução com o botão à direita. */
export function cabecalhoEvolucao(titulo: string): string {
  return (
    `<div class="ev-cabecalho"><h3>${titulo}</h3>` +
    `<div class="ev-cabecalho-acoes">${botaoSalvarGrafico()}</div></div>`
  );
}
