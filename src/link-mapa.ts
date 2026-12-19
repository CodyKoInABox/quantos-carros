/** Link "Voltar ao mapa", separado da página do município para ser carregado leve. */

import { buscaMapaParaLinks } from "./memoria-mapa";

/** Link para voltar ao mapa mantendo os filtros da query. */
export function linkMapa(): string {
  // Nas páginas por hash a URL não tem os parâmetros do mapa: usa o último estado guardado.
  const busca = buscaMapaParaLinks(window.location.search);
  return `${window.location.pathname}${busca}`;
}
