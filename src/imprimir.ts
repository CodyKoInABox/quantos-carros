/**
 * Botão "Imprimir / PDF" das páginas de relatório: abre o diálogo nativo
 * (Ctrl+P / Salvar como PDF) e aproveita o stylesheet A4 em `@media print`.
 */

import { esc } from "./html";

const ICONE =
  '<svg class="imprimir-icone" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"' +
  ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>' +
  '<path d="M6 14h12v8H6z"/></svg>';

/** HTML do botão discreto (mesmo estilo de "Copiar link" / "Baixar CSV"). */
export function botaoImprimir(rotulo = "Imprimir / PDF"): string {
  return (
    '<button type="button" class="copiar-link btn-imprimir" data-imprimir ' +
    'title="Imprimir ou salvar em PDF (A4)">' +
    ICONE +
    "<span>" +
    esc(rotulo) +
    "</span></button>"
  );
}

/**
 * Liga o clique em qualquer botão "Imprimir / PDF" dentro de `raiz`
 * (delegação). Devolve uma função que desfaz o binding.
 */
export function ligarBotoesImprimir(
  raiz: ParentNode = document,
  imprimir: () => void = () => window.print(),
): () => void {
  const aoClicar = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (!alvo?.closest?.("[data-imprimir]")) return;
    imprimir();
  };
  raiz.addEventListener("click", aoClicar);
  return () => raiz.removeEventListener("click", aoClicar);
}
