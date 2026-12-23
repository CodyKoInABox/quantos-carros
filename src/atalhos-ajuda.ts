/**
 * Reexporta o modal de atalhos (`atalhos-teclado.ts`) para compatibilidade
 * com imports estáticos de testes e nomes legados.
 */
export {
  criarAjudaAtalhos,
  markupAjudaAtalhos,
  type ControleAjudaAtalhos,
  type DialogoAjuda,
} from "./atalhos-teclado";
