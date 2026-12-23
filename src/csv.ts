/**
 * CSV para abrir no Excel em português: UTF-8 com BOM, separador ";" e fim de linha "\r\n".
 * Escape no estilo RFC 4180, proteção contra formula injection e nomes de arquivo limpos.
 * Módulo pequeno e sem dependências, usado pelos rankings e pelas páginas.
 */

import { elementoAcionavelPorAtalho, elementoVisivel } from "./copiar-link";
import { mostrarToast } from "./toast";

export const BOM_UTF8 = "\uFEFF";

export type CelulaCsv = string | number | null | undefined;

/** Prefixo perigoso no Excel/Sheets (=, +, -, @, tab, CR). */
const FORMULA_PERIGOSA = /^[=+\-@\t\r]/;

/**
 * Literal numérico seguro (inclui negativos com `.` ou `,` decimal).
 * Ex.: `-12`, `-12,5`, `3.14` — não devem receber o prefixo `'` anti-fórmula.
 */
const NUMERO_LITERAL = /^-?\d+([.,]\d+)?$/;

/**
 * Protege strings de texto contra CSV formula injection.
 * Números tipados e vazios passam intactos; textos que começam com `= + - @`
 * (ou tab/CR) ganham `'`, exceto literais numéricos negativos reais.
 */
export function protegerFormulaCsv(v: CelulaCsv): CelulaCsv {
  if (v === null || v === undefined) return v;
  if (typeof v === "number") return v;
  const s = String(v);
  if (!s || !FORMULA_PERIGOSA.test(s)) return s;
  if (NUMERO_LITERAL.test(s)) return s;
  return "'" + s;
}

/** Escapa uma célula do CSV (separador ";"), no estilo RFC 4180. */
export function escaparCelulaCsv(v: CelulaCsv): string {
  const s = v === null || v === undefined ? "" : String(v);
  return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/** Escapa no estilo RFC 4180 após sanitizar fórmulas em texto. */
export function campoCsv(v: CelulaCsv): string {
  return escaparCelulaCsv(protegerFormulaCsv(v));
}

/** Monta o CSV com cabeçalho e linhas (BOM UTF-8, `;`, `\r\n`). */
export function gerarCsv(
  colunas: readonly CelulaCsv[],
  linhas: readonly (readonly CelulaCsv[])[],
): string {
  const out = [colunas, ...linhas].map((l) => l.map(campoCsv).join(";"));
  return BOM_UTF8 + out.join("\r\n") + "\r\n";
}

/** Número com vírgula decimal (Excel em português); vazio se não houver valor. */
export function numeroCsv(v: number | null | undefined, casas: number): string {
  return v === null || v === undefined || !Number.isFinite(v)
    ? ""
    : v.toFixed(casas).replace(".", ",");
}

/**
 * Mês de referência válido para nome de arquivo (`YYYY-MM`), ou null.
 * Aceita só o formato ISO curto; espaços nas pontas são ignorados.
 */
export function mesReferenciaArquivo(mes: string | undefined): string | null {
  const m = (mes ?? "").trim();
  return /^\d{4}-\d{2}$/.test(m) ? m : null;
}

/**
 * Monta um nome de arquivo CSV a partir de partes (ignora vazios/nulos).
 * Ex.: `montarNomeArquivoCsv(["quantos-carros", "municipio", "sao-paulo", mes])`.
 */
export function montarNomeArquivoCsv(
  partes: readonly (string | null | undefined | false)[],
): string {
  return (
    partes
      .filter((p): p is string => typeof p === "string" && p !== "")
      .join("-") + ".csv"
  );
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
