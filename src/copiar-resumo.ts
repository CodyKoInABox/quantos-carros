/**
 * Botão "Copiar resumo": monta um texto curto (números + link) para colar
 * no WhatsApp/X/Slack e mostra "Resumo copiado!" por 2 segundos.
 *
 * Reutiliza o estilo, a acessibilidade e o fallback de cópia de `copiar-link.ts`.
 */

import "./acoes-dados-moderno.css";
import { hashComparar } from "./comparar";
import {
  TEMPO_AVISO_MS,
  copiarTexto,
  elementoAcionavelPorAtalho,
  elementoVisivel,
  mostrarAviso,
  TEXTO_FALHOU,
} from "./copiar-link";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { hashMunicipio } from "./rotas";

export { TEXTO_FALHOU, TEMPO_AVISO_MS };
export const TEXTO_RESUMO_COPIADO = "Resumo copiado!";
export const TITLE_COPIAR_RESUMO =
  "Copiar um resumo em texto para colar no WhatsApp, X ou Slack";
export const ATTR_FEEDBACK_OK = "data-ok";
export const ATTR_FEEDBACK_ERRO = "data-erro";

const temporizadoresEstado = new WeakMap<
  Element,
  ReturnType<typeof setTimeout>
>();

/**
 * Estado visual temporário (`data-ok` / `data-erro`) + aviso aria-live.
 * Não move nem prende o foco; limpa sozinho após `TEMPO_AVISO_MS`.
 */
export function mostrarFeedbackAcao(
  botao: Element,
  ok: boolean,
  mensagem: string,
): void {
  botao.removeAttribute(ATTR_FEEDBACK_OK);
  botao.removeAttribute(ATTR_FEEDBACK_ERRO);
  botao.setAttribute(ok ? ATTR_FEEDBACK_OK : ATTR_FEEDBACK_ERRO, "");
  mostrarAviso(botao, mensagem);
  const anterior = temporizadoresEstado.get(botao);
  if (anterior) clearTimeout(anterior);
  temporizadoresEstado.set(
    botao,
    setTimeout(() => {
      botao.removeAttribute(ATTR_FEEDBACK_OK);
      botao.removeAttribute(ATTR_FEEDBACK_ERRO);
      temporizadoresEstado.delete(botao);
    }, TEMPO_AVISO_MS),
  );
}

/** HTML do botão e do aviso (lido por leitores de tela via aria-live). */
export function botaoCopiarResumo(): string {
  return (
    '<span class="copiar-link-area">' +
    `<button type="button" class="copiar-link" data-copiar-resumo ` +
    `aria-label="${TITLE_COPIAR_RESUMO}" title="${TITLE_COPIAR_RESUMO}">` +
    "Copiar resumo</button>" +
    '<span class="copiar-link-status" data-copiar-status role="status" ' +
    'aria-live="polite" aria-atomic="true"></span>' +
    "</span>"
  );
}

/**
 * Liga o clique do botão "Copiar resumo" dentro de `container`.
 * `montarTexto` é chamado a cada clique (números e URL atuais).
 */
export function conectarCopiarResumo(
  container: ParentNode,
  montarTexto: () => string,
): void {
  const botao = container.querySelector("[data-copiar-resumo]");
  if (!botao) return;
  botao.addEventListener("click", () => {
    void copiarTexto(montarTexto()).then((ok) =>
      mostrarFeedbackAcao(botao, ok, ok ? TEXTO_RESUMO_COPIADO : TEXTO_FALHOU),
    );
  });
}

/** Primeiro botão `[data-copiar-resumo]` visível e habilitado, ou null. */
export function botaoCopiarResumoVisivel(
  doc: Document = document,
): HTMLElement | null {
  let fallback: HTMLElement | null = null;
  for (const botao of doc.querySelectorAll<HTMLElement>(
    "[data-copiar-resumo]",
  )) {
    const desabilitado = (botao as HTMLButtonElement).disabled;
    if (desabilitado) continue;
    if (elementoVisivel(botao)) return botao;
    if (!fallback && elementoAcionavelPorAtalho(botao)) fallback = botao;
  }
  return fallback;
}

/**
 * Aciona o botão "Copiar resumo" visível (feedback no próprio botão / live
 * region). Se não houver botão visível e habilitado, não faz nada.
 */
export function acionarCopiarResumo(doc: Document = document): void {
  const botao = botaoCopiarResumoVisivel(doc);
  if (!botao) return;
  botao.click();
}

export interface DestaqueCamadaMapa {
  /** Ex.: `"Caminhões (%)"`, `"Elétricos e híbridos"`. */
  rotulo: string;
  /** Valor já formatado (ex.: `"4,2%"`, `"1,8%"`, `"+45,2%"`). */
  valor: string;
}

export interface DadosResumoSelecaoMapa {
  nome: string;
  uf: string;
  /** Mês de referência SENATRAN (`YYYY-MM`). */
  mes: string;
  /** Frota total do município (coluna TOTAL). */
  total: number;
  /** Veículos por 1.000 hab.; null = omitir. */
  porMil?: number | null;
  /**
   * Camada/métrica ativa quando diferente da frota total.
   * null/omitido = só frota (preset padrão).
   */
  camadaAtiva?: DestaqueCamadaMapa | null;
  /** URL completa da vista atual do mapa (com hash e query). */
  url: string;
}

/**
 * Texto plano do resumo do município selecionado no mapa (4–5 linhas)
 * para colar em apps. Inclui a camada ativa quando ela não é a frota total.
 */
export function resumoTextoSelecaoMapa(d: DadosResumoSelecaoMapa): string {
  const linhas: string[] = [];
  linhas.push(`${d.nome} (${d.uf}) — ${formatarMes(d.mes)}`);

  const partes: string[] = [`${formatarInteiro(d.total)} veículos`];
  if (d.porMil != null)
    partes.push(`${formatarPorMil(d.porMil)} por 1.000 hab.`);
  linhas.push(partes.join(" · "));

  if (d.camadaAtiva)
    linhas.push(`${d.camadaAtiva.rotulo}: ${d.camadaAtiva.valor}`);

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}

export interface ItemResumoFavorita {
  /** Código IBGE de 7 dígitos. */
  codigo: string;
  nome: string;
  uf: string;
  /** Frota total (coluna TOTAL). */
  total: number;
  /** População IBGE; 0/omitido = sem taxa por habitante nesta cidade. */
  populacao?: number;
  /** Veículos por 1.000 hab.; null/omitido = omitir na linha. */
  porMil?: number | null;
}

export interface DadosResumoFavoritas {
  /** Mês de referência SENATRAN (`YYYY-MM`). */
  mes: string;
  /** Cidades já resolvidas, na ordem das favoritas. */
  cidades: readonly ItemResumoFavorita[];
  /**
   * URL completa opcional. Se omitida, o formatador monta o hash
   * `#/municipio/…` (1 cidade) ou `#/comparar?cidades=…` (2 ou 3).
   * Com 0 ou mais de 3 cidades, nenhum link é incluído.
   */
  url?: string;
}

/**
 * Texto plano do resumo das cidades favoritas para colar em apps.
 * Cabeçalho com totais + lista numerada + fonte SENATRAN/IBGE + link (1–3).
 */
export function gerarResumoFavoritas(d: DadosResumoFavoritas): string {
  const cidades = d.cidades;
  if (cidades.length === 0) return "";

  const n = cidades.length;
  const rotuloN = n === 1 ? "1 cidade" : `${formatarInteiro(n)} cidades`;
  const linhas: string[] = [`Cidades favoritas — Quantos Carros (${rotuloN})`];

  let frota = 0;
  let populacao = 0;
  for (const c of cidades) {
    frota += c.total;
    const pop = c.populacao && c.populacao > 0 ? c.populacao : 0;
    if (pop > 0) populacao += pop;
  }

  const partesTotais: string[] = [`${formatarInteiro(frota)} veículos`];
  const porMilCombinado = populacao > 0 ? (frota / populacao) * 1000 : null;
  if (porMilCombinado != null)
    partesTotais.push(`${formatarPorMil(porMilCombinado)} por 1.000 hab.`);
  linhas.push(partesTotais.join(" · "));

  if (populacao > 0)
    linhas.push(`População IBGE: ${formatarInteiro(populacao)}`);

  linhas.push("");
  for (let i = 0; i < cidades.length; i++) {
    const c = cidades[i]!;
    const partes: string[] = [`${formatarInteiro(c.total)} veículos`];
    if (c.porMil != null) partes.push(`${formatarPorMil(c.porMil)}/1.000 hab.`);
    linhas.push(`${i + 1}. ${c.nome} (${c.uf}): ${partes.join(" · ")}`);
  }

  linhas.push("");
  linhas.push(`Fonte: SENATRAN + IBGE · ${formatarMes(d.mes)}`);

  const link = linkResumoFavoritas(cidades, d.url);
  if (link) {
    linhas.push("");
    linhas.push(link);
  }

  return linhas.join("\n");
}

/** Link absoluto (se `url` veio) ou hash `#/municipio` / `#/comparar` (1–3). */
function linkResumoFavoritas(
  cidades: readonly ItemResumoFavorita[],
  url?: string,
): string | null {
  const fornecida = url?.trim();
  if (fornecida) return fornecida;
  if (cidades.length === 1) {
    const c = cidades[0]!;
    return hashMunicipio(c.codigo, c.nome);
  }
  if (cidades.length === 2 || cidades.length === 3)
    return hashComparar(cidades.map((c) => c.codigo));
  return null;
}
