/**
 * Compatibilidade: anúncio de rota SPA vive em `acessibilidade.ts`.
 * Reexporta para não alterar `main.ts` nem os imports existentes.
 */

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
