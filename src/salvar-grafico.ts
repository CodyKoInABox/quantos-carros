/**
 * Botões "Salvar gráfico" / "Copiar imagem" e acabamento da exportação
 * SVG/PNG (fundo sólido por tema, escala HiDPI, nomes de arquivo e ARIA).
 * O raster PNG completo continua em `exportar-grafico-png.ts`.
 */

import { slug } from "./png-texto";

import "./salvar-grafico-moderno.css";
import "./graficos-export-ux-moderno.css";
import "./graficos-leitura-moderno.css";

export const TEXTO_BOTAO_SALVAR_GRAFICO = "Salvar gráfico";
export const TEXTO_BOTAO_COPIAR_GRAFICO = "Copiar imagem";
export const TEXTO_IMAGEM_COPIADA = "Imagem copiada";
export const TEXTO_IMAGEM_BAIXADA = "Imagem baixada";
export const TEMPO_FEEDBACK_GRAFICO_MS = 1800;

/** Rótulos acessíveis (pt-BR) — usados em `aria-label` e `title`. */
export const ARIA_SALVAR_GRAFICO = "Salvar o gráfico de evolução em PNG";
export const ARIA_COPIAR_GRAFICO =
  "Copiar o gráfico de evolução em PNG para a área de transferência";

/** Escala mínima HiDPI ao rasterizar o gráfico (pixels CSS × 2). */
export const ESCALA_EXPORTACAO_GRAFICO = 2;

export type TemaExportacaoGrafico = "claro" | "escuro";
export type FormatoExportacaoGrafico = "png" | "svg";

export interface CoresFundoGrafico {
  fundo: string;
  texto: string;
  textoSuave: string;
  borda: string;
}

/** Paleta sólida coerente com o tema da página (evita fundo transparente). */
export const CORES_FUNDO_GRAFICO: Record<
  TemaExportacaoGrafico,
  CoresFundoGrafico
> = {
  claro: {
    fundo: "#ffffff",
    texto: "#1f2328",
    textoSuave: "#57606a",
    borda: "#d0d7de",
  },
  escuro: {
    fundo: "#0f172a",
    texto: "#e2e8f0",
    textoSuave: "#a3b1c2",
    borda: "#334155",
  },
};

/** Lê `data-tema` do documento (`escuro` ou claro por omissão). */
export function temaGraficoDoDocumento(
  doc: Pick<Document, "documentElement"> = document,
): TemaExportacaoGrafico {
  return doc.documentElement.getAttribute("data-tema") === "escuro"
    ? "escuro"
    : "claro";
}

export function coresFundoDoTema(
  tema: TemaExportacaoGrafico,
): CoresFundoGrafico {
  return CORES_FUNDO_GRAFICO[tema];
}

/**
 * Substitui `var(--nome)` / `var(--nome, fallback)` usando o mapa de variáveis.
 * Garante cores de eixos/linhas/barras no SVG serializado fora da página.
 */
export function resolverVarsCss(
  valor: string,
  vars: Readonly<Record<string, string>>,
  profundidade = 0,
): string {
  if (!valor.includes("var(") || profundidade > 8) return valor;
  return valor.replace(
    /var\(\s*(--[\w-]+)\s*(?:,\s*((?:[^()]+|\([^()]*\))*))?\s*\)/g,
    (original, nome: string, fallback?: string) => {
      const v = vars[nome];
      if (v !== undefined && v !== "")
        return resolverVarsCss(v.trim(), vars, profundidade + 1);
      if (fallback !== undefined)
        return resolverVarsCss(fallback.trim(), vars, profundidade + 1);
      return original;
    },
  );
}

/**
 * Resolve `var(...)` restantes em atributos e no `style` inline do XML SVG.
 * Preserva o restante do markup (paths, textos, estrutura).
 */
export function resolverVarsNoSvgXml(
  svgXml: string,
  vars: Readonly<Record<string, string>>,
): string {
  if (!svgXml.includes("var(")) return svgXml;
  return svgXml.replace(
    /(style|fill|stroke|stop-color|flood-color|lighting-color|color)\s*=\s*("([^"]*)"|'([^']*)')/gi,
    (original, attr: string, quoted: string, d?: string, s?: string) => {
      const raw = d ?? s ?? "";
      if (!raw.includes("var(")) return original;
      const resolvido = resolverVarsCss(raw, vars);
      const q = quoted.startsWith("'") ? "'" : '"';
      return `${attr}=${q}${resolvido}${q}`;
    },
  );
}

/** Retângulo de fundo sólido para inserir no início do SVG. */
export function markupFundoSolidoSvg(fundo: string): string {
  const fill = fundo.replace(/"/g, "");
  return (
    `<rect data-export-fundo="" x="0" y="0" width="100%" height="100%" ` +
    `fill="${fill}"/>`
  );
}

/**
 * Injeta fundo sólido logo após a tag `<svg …>` (idempotente se já houver
 * `data-export-fundo`). Evita texto escuro sobre transparência ao abrir/compartilhar.
 */
export function injetarFundoSolidoSvgXml(
  svgXml: string,
  fundo: string,
): string {
  if (/data-export-fundo\s*=/.test(svgXml)) {
    return svgXml.replace(
      /<rect\b[^>]*data-export-fundo\b[^>]*\/?>/i,
      markupFundoSolidoSvg(fundo),
    );
  }
  return svgXml.replace(/<svg(\s[^>]*)?>/i, (abertura) => {
    return `${abertura}${markupFundoSolidoSvg(fundo)}`;
  });
}

/**
 * Acabamento do SVG serializado: fundo do tema + variáveis CSS resolvidas.
 * O conteúdo gráfico (paths, eixos, rótulos) é preservado.
 */
export function prepararSvgXmlParaExportacao(
  svgXml: string,
  tema: TemaExportacaoGrafico,
  vars: Readonly<Record<string, string>> = {},
): string {
  const { fundo } = coresFundoDoTema(tema);
  const comFundo = injetarFundoSolidoSvgXml(svgXml, fundo);
  return resolverVarsNoSvgXml(comFundo, vars);
}

/**
 * Mês de referência válido para nome de arquivo (`YYYY-MM`), ou null.
 * Aceita só o formato ISO curto; espaços nas pontas são ignorados.
 */
export function mesReferenciaParaArquivo(
  mes: string | undefined | null,
): string | null {
  const m = (mes ?? "").trim();
  return /^\d{4}-\d{2}$/.test(m) ? m : null;
}

/**
 * Nome limpo em português/ASCII: `quantos-carros-evolucao-<slug>[‑YYYY-MM].(png|svg)`.
 * Preserva o mês `YYYY-MM` quando fornecido; ignora texto longo de mês.
 */
export function nomeArquivoExportacaoGrafico(
  partes: readonly string[],
  opcoes: {
    mesReferencia?: string | null;
    formato?: FormatoExportacaoGrafico;
  } = {},
): string {
  const mes = mesReferenciaParaArquivo(opcoes.mesReferencia ?? undefined);
  const corpo = [...partes, mes]
    .filter((p): p is string => typeof p === "string" && p.trim() !== "")
    .map((p) => slug(p))
    .filter((p) => p.length > 0)
    .join("-")
    .slice(0, 120)
    .replace(/-+$/g, "");
  const formato = opcoes.formato ?? "png";
  return `quantos-carros-evolucao-${corpo || "grafico"}.${formato}`;
}

/** HTML do botão de download (mesmo estilo de "Copiar link" / "Baixar CSV"). */
export function botaoSoSalvarGrafico(): string {
  return (
    '<button type="button" class="copiar-link salvar-grafico ge-ux-png" data-salvar-grafico ' +
    `aria-label="${ARIA_SALVAR_GRAFICO}" title="${ARIA_SALVAR_GRAFICO}">` +
    `${TEXTO_BOTAO_SALVAR_GRAFICO}</button>`
  );
}

/** HTML do botão de cópia para a área de transferência. */
export function botaoCopiarGrafico(): string {
  return (
    '<button type="button" class="copiar-link copiar-grafico ge-ux-png" data-copiar-grafico ' +
    `aria-label="${ARIA_COPIAR_GRAFICO}" title="${ARIA_COPIAR_GRAFICO}">` +
    `${TEXTO_BOTAO_COPIAR_GRAFICO}</button>`
  );
}

/** HTML dos botões Salvar + Copiar (com status acessível). */
export function botaoSalvarGrafico(): string {
  return (
    `${botaoSoSalvarGrafico()} · ${botaoCopiarGrafico()}` +
    '<span class="sr-only" data-salvar-grafico-status role="status" aria-live="polite"></span>'
  );
}

/** Cabeçalho da seção de evolução com os botões à direita. */
export function cabecalhoEvolucao(titulo: string): string {
  return (
    `<div class="ev-cabecalho"><h3>${titulo}</h3>` +
    `<div class="ev-cabecalho-acoes">${botaoSalvarGrafico()}</div></div>`
  );
}
