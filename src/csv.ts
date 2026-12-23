/**
 * CSV para abrir no Excel em português: UTF-8 com BOM, separador ";" e fim de linha "\r\n".
 * Módulo pequeno e sem dependências, usado pelos rankings e pelas páginas.
 */

import { elementoAcionavelPorAtalho, elementoVisivel } from "./copiar-link";
import { mostrarToast } from "./toast";

export const BOM_UTF8 = "\uFEFF";

export type CelulaCsv = string | number | null | undefined;

/** Escapa uma célula do CSV (separador ";"), no estilo RFC 4180. */
export function escaparCelulaCsv(v: CelulaCsv): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/** Monta o CSV com cabeçalho e linhas. */
export function gerarCsv(
  colunas: readonly CelulaCsv[],
  linhas: readonly (readonly CelulaCsv[])[],
): string {
  const out = [colunas, ...linhas].map((l) =>
    l.map(escaparCelulaCsv).join(";"),
  );
  return BOM_UTF8 + out.join("\r\n") + "\r\n";
}

/** Número com vírgula decimal (Excel em português); vazio se não houver valor. */
export function numeroCsv(v: number | null | undefined, casas: number): string {
  return v === null || v === undefined || !Number.isFinite(v)
    ? ""
    : v.toFixed(casas).replace(".", ",");
}

/** Dispara o download do CSV no navegador. */
export function baixarCsv(nomeArquivo: string, conteudo: string): void {
  const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  if (typeof document !== "undefined") {
    mostrarToast("CSV baixado");
  }
}

/** HTML do botão discreto "Baixar CSV" (mesmo estilo do "Copiar link"). */
export function botaoBaixarCsv(): string {
  return (
    '<button type="button" class="copiar-link baixar-csv" data-baixar-csv ' +
    'title="Baixar os dados desta página em CSV (para Excel)">Baixar CSV</button>'
  );
}

/** Primeiro botão `[data-baixar-csv]` visível e habilitado, ou null. */
export function botaoBaixarCsvVisivel(
  doc: Document = document,
): HTMLElement | null {
  let fallback: HTMLElement | null = null;
  for (const botao of doc.querySelectorAll<HTMLElement>("[data-baixar-csv]")) {
    const desabilitado = (botao as HTMLButtonElement).disabled;
    if (desabilitado) continue;
    if (elementoVisivel(botao)) return botao;
    if (!fallback && elementoAcionavelPorAtalho(botao)) fallback = botao;
  }
  return fallback;
}

/**
 * Aciona o botão "Baixar CSV" visível da visão atual. Se não houver botão
 * visível e habilitado, não faz nada.
 */
export function acionarBaixarCsv(doc: Document = document): void {
  const botao = botaoBaixarCsvVisivel(doc);
  if (!botao) return;
  botao.click();
}
