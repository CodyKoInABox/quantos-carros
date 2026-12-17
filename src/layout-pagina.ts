import type { Rota } from "./rotas";

/** True quando a rota mostra `#pagina-municipio` (conteúdo rolável), não o mapa. */
export function rotaEmPagina(rota: Pick<Rota, "pagina">): boolean {
  return rota.pagina !== "mapa";
}

/**
 * Alterna `body.em-pagina` para o CSS liberar a altura do documento.
 * Sem isso, `html, body { height: 100% }` trava o rodapé na viewport e ele
 * atravessa o meio das páginas longas ao rolar.
 */
export function aplicarClasseEmPagina(
  body: { classList: { toggle: (token: string, force?: boolean) => boolean } },
  emPagina: boolean,
): void {
  body.classList.toggle("em-pagina", emPagina);
}
