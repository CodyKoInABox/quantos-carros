/**
 * Reexporta o modal de atalhos (`atalhos-teclado.ts`) para compatibilidade
 * com imports estáticos de testes e nomes legados.
 */
export {
  GRUPOS_AJUDA,
  LINHAS_AJUDA,
  SELETOR_FOCAVEL_AJUDA,
  criarAjudaAtalhos,
  focaveisNoDialog,
  markupAjudaAtalhos,
  prenderFocoNoTab,
  type ControleAjudaAtalhos,
  type DialogoAjuda,
  type GrupoAjudaAtalhos,
  type LinhaAjudaAtalhos,
} from "./atalhos-teclado";
