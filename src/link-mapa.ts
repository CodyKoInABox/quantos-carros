/** Link "Voltar ao mapa", separado da página do município para ser carregado leve. */

import "./pagina-regiao-ux-moderno.css";
import { buscaMapaParaLinks } from "./memoria-mapa";

/** Classe CSS do atalho Ver/Voltar ao mapa (polimento UX isolado). */
export const CLASSE_LINK_MAPA_UX = "link-mapa-ux";

/** Link para voltar ao mapa mantendo os filtros da query. */
export function linkMapa(): string {
  // Nas páginas por hash a URL não tem os parâmetros do mapa: usa o último estado guardado.
  const busca = buscaMapaParaLinks(window.location.search);
  return `${window.location.pathname}${busca}`;
}

/**
 * Href + classe UX para atalhos "Ver no mapa" / "Voltar ao mapa".
 * Observável nos testes e no markup das páginas territoriais.
 */
export function attrsLinkMapaUx(classeExtra = ""): {
  href: string;
  className: string;
} {
  const extra = classeExtra.trim();
  return {
    href: linkMapa(),
    className: extra ? `${CLASSE_LINK_MAPA_UX} ${extra}` : CLASSE_LINK_MAPA_UX,
  };
}
