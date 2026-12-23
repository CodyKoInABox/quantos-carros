/**
 * Botão "Imprimir / PDF" das páginas de relatório: abre o diálogo nativo
 * (Ctrl+P / Salvar como PDF) e aproveita o stylesheet A4 em `@media print`.
 * O bloco `.so-impressao` só aparece no papel (marca, fonte, mês e URL).
 */

import "./atalhos-ux-moderno.css";
import { esc } from "./html";

/** Fonte citada no cabeçalho/rodapé só de impressão e nos cartões. */
export const FONTE_OFICIAL = "SENATRAN / IBGE";

/** Rótulo padrão do botão (visível). */
export const ROTULO_IMPRIMIR = "Imprimir / PDF";

/** aria-label estável (claro para leitores de tela). */
export const ARIA_IMPRIMIR = "Imprimir ou salvar esta página em PDF";

const ICONE =
  '<svg class="imprimir-icone" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor"' +
  ' stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/>' +
  '<path d="M6 14h12v8H6z"/></svg>';

/** HTML do botão discreto (mesmo tom de "Copiar link" / "Baixar CSV"). */
export function botaoImprimir(rotulo = ROTULO_IMPRIMIR): string {
  return (
    '<button type="button" class="copiar-link btn-imprimir" data-imprimir ' +
    `aria-label="${esc(ARIA_IMPRIMIR)}" ` +
    'title="Imprimir ou salvar em PDF (A4)">' +
    ICONE +
    '<span class="imprimir-rotulo">' +
    esc(rotulo) +
    "</span></button>"
  );
}

export type OpcoesSoImpressao = {
  /** Mês de referência já formatado (ex.: "outubro de 2026"). */
  mes: string;
  /** URL da página; padrão: `location.href` no browser. */
  url?: string;
};

/** URL atual da página (testável; vazio fora do browser). */
export function urlPaginaAtual(
  loc: Pick<Location, "href"> | undefined = typeof location !== "undefined"
    ? location
    : undefined,
): string {
  return loc?.href ?? "";
}

/**
 * Cabeçalho/rodapé só de impressão: marca, fonte oficial, mês e URL.
 * Fica oculto na tela (`.so-impressao { display: none }`) e visível em
 * `@media print`.
 */
export function htmlSoImpressao(o: OpcoesSoImpressao): string {
  const url = o.url ?? urlPaginaAtual();
  return (
    '<aside class="so-impressao" aria-hidden="true">' +
    '<p class="so-impressao-marca">Quantos Carros</p>' +
    `<p class="so-impressao-fonte">Fonte oficial: ${esc(FONTE_OFICIAL)}` +
    ` · Referência: ${esc(o.mes)}</p>` +
    (url ? `<p class="so-impressao-url">${esc(url)}</p>` : "") +
    "</aside>"
  );
}

/**
 * Prefixa o HTML da página com o bloco só de impressão (mês + URL atual).
 */
export function comCabecalhoImpressao(
  html: string,
  mes: string,
  url?: string,
): string {
  return htmlSoImpressao({ mes, url }) + html;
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
