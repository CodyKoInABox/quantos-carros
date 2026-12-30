/**
 * Compatibilidade: anúncio de rota SPA vive em `acessibilidade.ts`.
 * Reexporta para não alterar `main.ts` nem os imports existentes.
 * CSS UX/a11y de `#/sobre` + foco de rota: `sobre-a11y-ux-moderno.css`.
 */

import "./sobre-a11y-ux-moderno.css";

export {
  CLASSE_ANUNCIO_ROTA,
  ID_ANUNCIO_ROTA,
  PREFIXO_ANUNCIO_ROTA,
  anunciarTituloRota,
  carregarAjudaAtalhosTeclado,
  garantirRegiaoAnuncioRota,
  reiniciarAnuncioRota,
  textoAnuncioTrocaRota,
  ultimoTituloRotaAnunciado,
} from "./acessibilidade";
export type { DocAnuncioRota } from "./acessibilidade";
