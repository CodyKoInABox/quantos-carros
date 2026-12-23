/**
 * Preferência de movimento reduzido (`prefers-reduced-motion`) e
 * comportamento de rolagem suave compartilhado entre módulos de UI.
 */

/**
 * True quando o usuário pediu menos movimento.
 * Fallback seguro (`false`) em SSR, jsdom sem `matchMedia` ou erros.
 */
export function prefereMovimentoReduzido(): boolean {
  try {
    return (
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false
    );
  } catch {
    return false;
  }
}

/**
 * `"auto"` com movimento reduzido ativo; `"smooth"` caso contrário.
 */
export function comportamentoScrollSuave(): ScrollBehavior {
  return prefereMovimentoReduzido() ? "auto" : "smooth";
}
