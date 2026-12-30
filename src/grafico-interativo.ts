/**
 * Interatividade unificada dos gráficos SVG de evolução: tooltip, linha guia,
 * toque (sem travar scroll vertical), navegação por teclado e janela temporal
 * (6 meses / 12 meses / todo o período) com resumo de variação.
 */

import "./graficos-ui.css";
import "./evolucao-moderno.css";
import "./grafico-interativo-moderno.css";
import "./graficos-export-ux-moderno.css";
import "./graficos-leitura-moderno.css";

import { marcarSvgSparkline } from "./barras-sparklines";
import { formatarInteiro, formatarMes, formatarVariacaoPct } from "./format";
import { esc } from "./html";
import {
  mesCurto,
  primeiroComDados,
  variacao,
  type ValorSerie,
  type Variacao,
  type VisaoEvolucao,
} from "./historico";

/** Contador para ids únicos de `<linearGradient>` (documento HTML). */
let seqGradienteArea = 0;

/** Recorte temporal do gráfico mensal/anual exibido. */
export type JanelaTemporal = "6m" | "12m" | "tudo";

const ROTULOS_JANELA: Record<JanelaTemporal, { curto: string; longo: string }> =
  {
    "6m": { curto: "6 meses", longo: "Últimos 6 meses" },
    "12m": { curto: "12 meses", longo: "Últimos 12 meses" },
    tudo: { curto: "Tudo", longo: "Todo o período" },
  };

/** Quantos pontos finais cada janela mantém (`tudo` = série inteira). */
export function tamanhoJanela(janela: JanelaTemporal): number | null {
  if (janela === "6m") return 6;
  if (janela === "12m") return 12;
  return null;
}

/**
 * Índices do recorte na série completa (0-based).
 * `6m` / `12m` pegam os últimos N pontos; `tudo` devolve todos.
 */
export function indicesDaJanela(
  nPontos: number,
  janela: JanelaTemporal,
): number[] {
  if (nPontos <= 0) return [];
  const tam = tamanhoJanela(janela);
  if (tam === null || nPontos <= tam) {
    return Array.from({ length: nPontos }, (_, i) => i);
  }
  const inicio = nPontos - tam;
  return Array.from({ length: tam }, (_, i) => inicio + i);
}

/** Fatia um array alinhado à série conforme a janela. */
export function fatiarPorJanela<T>(
  itens: readonly T[],
  janela: JanelaTemporal,
): T[] {
  return indicesDaJanela(itens.length, janela).map((i) => itens[i]!);
}

/**
 * Janelas oferecidas nas pílulas. Vazio quando há ≤ 6 pontos (sem seletor).
 * `12m` só aparece com mais de 12 pontos.
 */
export function janelasDisponiveis(nPontos: number): JanelaTemporal[] {
  if (nPontos <= 6) return [];
  const out: JanelaTemporal[] = ["6m"];
  if (nPontos > 12) out.push("12m");
  out.push("tudo");
  return out;
}

/** Garante uma janela válida para o tamanho atual da série. */
export function normalizarJanela(
  nPontos: number,
  janela: JanelaTemporal,
): JanelaTemporal {
  const disponiveis = janelasDisponiveis(nPontos);
  if (disponiveis.length === 0) return "tudo";
  return disponiveis.includes(janela) ? janela : "tudo";
}

export function ehJanelaTemporal(v: string): v is JanelaTemporal {
  return v === "6m" || v === "12m" || v === "tudo";
}

export function rotuloJanela(
  janela: JanelaTemporal,
  forma: "curto" | "longo" = "curto",
): string {
  return ROTULOS_JANELA[janela][forma];
}

/** Série nomeada para o resumo de variação do período (A × B). */
export interface SerieResumoPeriodo {
  /** Vazio = série única (não prefixa o nome). */
  nome: string;
  valores: readonly ValorSerie[];
}

/**
 * Variação do primeiro valor não-nulo ao último na série (já recortada).
 * Null se não houver pelo menos dois pontos com dados.
 */
export function variacaoDoPeriodo(
  valores: readonly ValorSerie[],
): Variacao | null {
  const i0 = primeiroComDados(valores);
  if (i0 < 0) return null;
  let i1 = -1;
  for (let i = valores.length - 1; i > i0; i--) {
    if (valores[i] !== null && valores[i] !== undefined) {
      i1 = i;
      break;
    }
  }
  if (i1 < 0) return null;
  return variacao(valores[i0], valores[i1]);
}

/**
 * Corpo da variação no resumo: `+12.450 veículos (+2,40%)`
 * (unidade entre absoluto e percentual; sem unidade em séries nomeadas A×B).
 */
function corpoVariacaoResumo(
  v: Variacao,
  comUnidade: boolean,
  unidade: string,
): string {
  const abs = formatarVariacaoAbs(v.absoluta);
  const meio = comUnidade ? ` ${unidade}` : "";
  if (v.percentual === null) return `${abs}${meio}`;
  return `${abs}${meio} (${formatarVariacaoPct(v.percentual)})`;
}

/**
 * Texto pt-BR do resumo do recorte, ex.:
 * `De mai/2026 a out/2026: +12.450 veículos (+2,40%)`.
 * Com 2+ séries nomeadas, lista a variação de cada uma.
 */
export function textoResumoVariacaoPeriodo(
  meses: readonly string[],
  series: readonly SerieResumoPeriodo[],
  unidade = "veículos",
): string {
  if (meses.length === 0 || series.length === 0) return "";
  const mesDe = meses[0]!;
  const mesPara = meses[meses.length - 1]!;
  const cabeca = `De ${mesCurto(mesDe)} a ${mesCurto(mesPara)}`;

  const partes: string[] = [];
  for (const s of series) {
    const v = variacaoDoPeriodo(s.valores);
    if (!v) {
      if (s.nome) partes.push(`${s.nome}: sem dados`);
      continue;
    }
    const comUnidade = series.length === 1 || !s.nome;
    const corpo = corpoVariacaoResumo(v, comUnidade, unidade);
    partes.push(s.nome ? `${s.nome} ${corpo}` : corpo);
  }
  if (!partes.length) return `${cabeca}: sem variação calculável`;
  return `${cabeca}: ${partes.join("; ")}`;
}

/** HTML do resumo com classes sobe/desce (texto escapado). */
export function htmlResumoVariacaoPeriodo(
  meses: readonly string[],
  series: readonly SerieResumoPeriodo[],
  unidade = "veículos",
): string {
  if (meses.length === 0 || series.length === 0) return "";
  const mesDe = meses[0]!;
  const mesPara = meses[meses.length - 1]!;
  const cabeca = `De ${esc(mesCurto(mesDe))} a ${esc(mesCurto(mesPara))}`;

  const partes: string[] = [];
  for (const s of series) {
    const v = variacaoDoPeriodo(s.valores);
    if (!v) {
      if (s.nome) partes.push(`${esc(s.nome)}: sem dados`);
      continue;
    }
    const comUnidade = series.length === 1 || !s.nome;
    const corpo = `<span class="ev-var${classeVariacao(v)}">${esc(corpoVariacaoResumo(v, comUnidade, unidade))}</span>`;
    partes.push(s.nome ? `${esc(s.nome)} ${corpo}` : corpo);
  }
  if (!partes.length) return `${cabeca}: sem variação calculável`;
  return `${cabeca}: ${partes.join("; ")}`;
}

/** Miolo das pílulas + resumo (sem o wrapper `.ev-janela`). */
export function htmlMioloJanela(
  nPontos: number,
  ativa: JanelaTemporal,
  resumoHtml = "",
): string {
  const disponiveis = janelasDisponiveis(nPontos);
  const janela = normalizarJanela(nPontos, ativa);
  const pilulas =
    disponiveis.length === 0
      ? ""
      : `<div class="ev-janela-pilulas" role="group" aria-label="Janela temporal do gráfico">` +
        disponiveis
          .map((j) => {
            const pressed = j === janela ? "true" : "false";
            return (
              `<button type="button" class="ev-janela-pilula" data-janela="${j}" ` +
              `aria-pressed="${pressed}" aria-label="${esc(rotuloJanela(j, "longo"))}">` +
              `${esc(rotuloJanela(j, "curto"))}</button>`
            );
          })
          .join("") +
        `</div>`;
  const resumo = resumoHtml
    ? `<p class="ev-janela-resumo" aria-live="polite">${resumoHtml}</p>`
    : `<p class="ev-janela-resumo" aria-live="polite" hidden></p>`;
  return `${pilulas}${resumo}`;
}

/** Markup completo das pílulas + resumo (sem listeners). */
export function htmlControlesJanela(
  nPontos: number,
  ativa: JanelaTemporal,
  resumoHtml = "",
): string {
  return `<div class="ev-janela">${htmlMioloJanela(nPontos, ativa, resumoHtml)}</div>`;
}

/** Opções da barra enxuta (visão + divulgação progressiva de categorias). */
export interface OpcoesBarraControlesEvolucao {
  /** `name` único dos radios de visão na página. */
  nameVisao: string;
  visao: VisaoEvolucao;
  /** Categorias no select (ex.: Total, Automóvel…). */
  tipos: readonly { coluna: string; rotulo: string }[];
  coluna: string;
  /** Classes extras no `<select>` (ex.: `br-coluna`, `lug-coluna`). */
  classeSelect?: string;
  /** HTML na faixa primária (ex.: Total vs Índice). */
  primariaExtra?: string;
  /** HTML extra dentro de “Mais opções”. */
  maisExtra?: string;
  /** Rótulo do `<summary>` da divulgação progressiva. */
  rotuloMais?: string;
}

/**
 * Barra de controles da evolução: visão (Anual / 12 meses) visível e
 * categorias/extras em `<details>` (divulgação progressiva).
 */
export function htmlBarraControlesEvolucao(
  o: OpcoesBarraControlesEvolucao,
): string {
  const visao = (v: VisaoEvolucao, rotulo: string) =>
    `<label><input type="radio" name="${esc(o.nameVisao)}" value="${v}"${
      o.visao === v ? " checked" : ""
    } /> ${rotulo}</label>`;
  const classeSelect = o.classeSelect
    ? `ev-coluna ${o.classeSelect}`
    : "ev-coluna";
  const select =
    `<label class="controle ev-tipo"><span>Veículos</span>` +
    `<select class="${esc(classeSelect)}">` +
    o.tipos
      .map(
        (t) =>
          `<option value="${esc(t.coluna)}"${
            t.coluna === o.coluna ? " selected" : ""
          }>${esc(t.rotulo)}</option>`,
      )
      .join("") +
    `</select></label>`;
  const rotuloMais = o.rotuloMais ?? "Mais opções";
  return (
    `<div class="ev-controles ev-barra">` +
    `<div class="ev-barra-primaria">` +
    `<fieldset class="controle metrica ev-visao"><legend class="sr-only">Período do gráfico</legend>` +
    visao("anual", "Anual") +
    visao("mensal", "Últimos 12 meses") +
    `</fieldset>` +
    (o.primariaExtra ?? "") +
    `</div>` +
    `<details class="ev-mais">` +
    `<summary>${esc(rotuloMais)}</summary>` +
    `<div class="ev-mais-corpo">${select}${o.maisExtra ?? ""}</div>` +
    `</details>` +
    `</div>`
  );
}

/** "+1.234" / "−10" / "0". */
export function formatarVariacaoAbs(v: number): string {
  const sinal = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sinal}${formatarInteiro(Math.abs(v))}`;
}

export function classeVariacao(v: Variacao | null): string {
  if (!v || v.absoluta === 0) return "";
  return v.absoluta > 0 ? " sobe" : " desce";
}

/** Ex.: "+1.234 (+0,40%)"; sem % quando a base é zero. */
export function formatarVariacaoCompleta(v: Variacao): string {
  const abs = formatarVariacaoAbs(v.absoluta);
  if (v.percentual === null) return abs;
  return `${abs} (${formatarVariacaoPct(v.percentual)})`;
}

/** Variação entre o ponto `k` e o anterior na série do gráfico. */
export function variacaoMesAMes(
  valores: readonly ValorSerie[],
  k: number,
): Variacao | null {
  if (k <= 0) return null;
  return variacao(valores[k - 1], valores[k]);
}

/**
 * Variação acumulada desde o primeiro valor não-nulo da série até o ponto `k`.
 * Null se `k` for o próprio início ou se não houver dados.
 */
export function variacaoAcumulada(
  valores: readonly ValorSerie[],
  k: number,
): Variacao | null {
  const i0 = primeiroComDados(valores);
  if (i0 < 0 || i0 >= k) return null;
  return variacao(valores[i0], valores[k]);
}

/**
 * Clampa a posição do tooltip nos 4 lados do container (útil em telas ~360px).
 * Com `viewport`, também evita estourar a largura da tela quando o gráfico
 * não ocupa 100% do viewport (padding da página, etc.).
 */
export function clampPosicao(
  left: number,
  top: number,
  tipW: number,
  tipH: number,
  containerW: number,
  containerH: number,
  margem = 4,
  viewport?: { containerLeft: number; viewportW: number },
): { left: number; top: number } {
  let l = left;
  if (viewport && Number.isFinite(viewport.viewportW)) {
    const { containerLeft, viewportW } = viewport;
    const minL = margem - containerLeft;
    const maxLViewport = viewportW - tipW - margem - containerLeft;
    l = Math.min(Math.max(minL, l), Math.max(minL, maxLViewport));
  }
  const maxL = Math.max(margem, containerW - tipW - margem);
  const maxT = Math.max(margem, containerH - tipH - margem);
  return {
    left: Math.min(Math.max(margem, l), maxL),
    top: Math.min(Math.max(margem, top), maxT),
  };
}

/**
 * Injeta `<linearGradient>` suave sob a curva e afina rótulos do eixo X
 * que se encavalariam (ex.: 360px). Idempotente por SVG.
 */
export function aprimorarSvgEvolucao(svg: SVGElement): void {
  const doc = svg.ownerDocument;
  if (!doc?.createElementNS) return;

  marcarSvgSparkline(svg);
  garantirGradienteArea(svg, doc);
  afinarRotulosEixoX(svg);
  svg.setAttribute("data-ev-polido", "1");
}

/** Garante um gradiente vertical único neste SVG e aplica em `.ev-area`. */
export function garantirGradienteArea(
  svg: SVGElement,
  doc: Document = svg.ownerDocument!,
): string {
  const NS = "http://www.w3.org/2000/svg";
  let id = svg.getAttribute("data-ev-grad-id");
  if (!id) {
    seqGradienteArea += 1;
    id = `ev-area-g${seqGradienteArea}`;
    svg.setAttribute("data-ev-grad-id", id);
  }

  let defs = svg.querySelector(":scope > defs.ev-defs");
  if (!defs) {
    defs = doc.createElementNS(NS, "defs");
    defs.classList.add("ev-defs");
    svg.insertBefore(defs, svg.firstChild);
  }

  const idSel =
    typeof CSS !== "undefined" && typeof CSS.escape === "function"
      ? CSS.escape(id)
      : id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!defs.querySelector(`#${idSel}`)) {
    const grad = doc.createElementNS(NS, "linearGradient");
    grad.setAttribute("id", id);
    grad.setAttribute("x1", "0");
    grad.setAttribute("y1", "0");
    grad.setAttribute("x2", "0");
    grad.setAttribute("y2", "1");
    const s0 = doc.createElementNS(NS, "stop");
    s0.setAttribute("offset", "0%");
    s0.setAttribute("style", "stop-color:var(--cor-acento);stop-opacity:0.28");
    const s1 = doc.createElementNS(NS, "stop");
    s1.setAttribute("offset", "100%");
    s1.setAttribute("style", "stop-color:var(--cor-acento);stop-opacity:0.03");
    grad.append(s0, s1);
    defs.appendChild(grad);
  }

  svg.querySelectorAll(".ev-area").forEach((p) => {
    p.setAttribute("fill", `url(#${id})`);
  });
  return id;
}

/**
 * Oculta rótulos intermediários do eixo X que se sobrepõem, mantendo
 * sempre o primeiro e o último. No-op se `getBBox` não estiver disponível.
 */
export function afinarRotulosEixoX(svg: SVGElement, gapMin = 6): void {
  const todos = [...svg.querySelectorAll<SVGTextElement>(".ev-rotulo-x")];
  if (todos.length <= 2) return;
  // Reexibe todos antes de recalcular (redesenho / resize).
  for (const el of todos) el.removeAttribute("visibility");

  let boxes: { el: SVGTextElement; x: number; w: number }[];
  try {
    boxes = todos.map((el) => {
      const b = el.getBBox();
      return { el, x: b.x, w: b.width };
    });
  } catch {
    return;
  }
  if (boxes.some((b) => !Number.isFinite(b.x) || !Number.isFinite(b.w))) return;

  const ultimo = boxes[boxes.length - 1]!;
  let prev = boxes[0]!;
  for (let i = 1; i < boxes.length - 1; i++) {
    const cur = boxes[i]!;
    const colideAnterior = cur.x < prev.x + prev.w + gapMin;
    const colideUltimo = cur.x + cur.w + gapMin > ultimo.x;
    if (colideAnterior || colideUltimo) {
      cur.el.setAttribute("visibility", "hidden");
    } else {
      prev = cur;
    }
  }
}

export interface LinhaSerieTooltip {
  /** Vazio = não prefixa o nome (série única). */
  nome: string;
  valor: ValorSerie;
  /** HTML já seguro (amostra de cor da legenda). */
  prefixoHtml?: string;
  /** Texto livre após o valor (ex.: " (índice 112,3)"). */
  sufixo?: string;
  /**
   * Valores alinhados aos pontos do gráfico (mesmo índice `indice` do tooltip).
   * Quando presente, calcula variação mês a mês e acumulada.
   */
  serie?: readonly ValorSerie[];
}

export interface OpcoesHtmlTooltip {
  /** Mês ISO `YYYY-MM`. */
  mes: string;
  /** Meses ISO alinhados aos pontos (para rótulos "desde …"). */
  meses?: readonly string[];
  formatoMes?: "curto" | "longo";
  series: readonly LinhaSerieTooltip[];
  /** Índice do ponto ativo na série do gráfico. */
  indice: number;
  /** Com exatamente 2 séries numéricas, mostra A − B. */
  mostrarDiferenca?: boolean;
  unidade?: string;
}

function rotuloMes(mes: string, formato: "curto" | "longo"): string {
  return formato === "longo" ? formatarMes(mes) : mesCurto(mes);
}

/** HTML do tooltip flutuante (pt-BR). */
export function htmlTooltipEvolucao(o: OpcoesHtmlTooltip): string {
  const formato = o.formatoMes ?? "curto";
  const unidade = o.unidade ?? " veículos";
  const mostrarDif = o.mostrarDiferenca !== false;
  const linhas = [`<strong>${esc(rotuloMes(o.mes, formato))}</strong>`];

  for (const s of o.series) {
    const prefix = s.prefixoHtml ?? "";
    if (s.valor === null || s.valor === undefined) {
      linhas.push(
        s.nome
          ? `${prefix}${esc(s.nome)}: sem dados`
          : `${prefix}Sem dados neste período`,
      );
    } else {
      const valorTxt =
        `<span class="ge-ux-num">${formatarInteiro(s.valor)}${unidade}` +
        `${s.sufixo ?? ""}</span>`;
      linhas.push(
        s.nome
          ? `${prefix}${esc(s.nome)}: ${valorTxt}`
          : `${prefix}${valorTxt}`,
      );
    }

    if (s.serie) {
      const mom = variacaoMesAMes(s.serie, o.indice);
      if (mom) {
        const mesAnt = o.meses?.[o.indice - 1];
        const desde = mesAnt
          ? `desde ${esc(rotuloMes(mesAnt, formato))}`
          : "vs período anterior";
        linhas.push(
          `<span class="ev-var${classeVariacao(mom)}">${esc(formatarVariacaoCompleta(mom))}</span> ${desde}`,
        );
      }
      const acum = variacaoAcumulada(s.serie, o.indice);
      if (acum) {
        const i0 = primeiroComDados(s.serie);
        const mesIni = i0 >= 0 ? o.meses?.[i0] : undefined;
        const desde = mesIni
          ? `desde ${esc(rotuloMes(mesIni, formato))} (acumulado)`
          : "acumulado desde o início";
        linhas.push(
          `<span class="ev-var${classeVariacao(acum)}">${esc(formatarVariacaoCompleta(acum))}</span> ${desde}`,
        );
      }
    }
  }

  if (mostrarDif && o.series.length === 2) {
    const a = o.series[0]!.valor;
    const b = o.series[1]!.valor;
    if (a !== null && a !== undefined && b !== null && b !== undefined) {
      const d = a - b;
      const cls = d > 0 ? " sobe" : d < 0 ? " desce" : "";
      const nomeA = o.series[0]!.nome || "A";
      const nomeB = o.series[1]!.nome || "B";
      linhas.push(
        `Diferença (${esc(nomeA)} − ${esc(nomeB)}): <span class="ev-var${cls}">${esc(formatarVariacaoAbs(d))}</span>`,
      );
    }
  }

  return linhas.join("<br>");
}

/** Classe CSS que deixa o tooltip visível (fade-in/out). */
export const CLASSE_DICA_ABERTA = "ev-dica--aberta";

/** Duração do fade-out do tooltip (ms); 0 com `prefers-reduced-motion`. */
export const DICA_FADE_MS = 160;

/** `true` quando o usuário pediu menos animação. */
export function reduzirMovimento(
  media: { matches: boolean } | null = null,
): boolean {
  if (media) return media.matches;
  if (typeof globalThis === "undefined" || !("matchMedia" in globalThis)) {
    return false;
  }
  try {
    return Boolean(
      (
        globalThis as { matchMedia?: (q: string) => { matches: boolean } }
      ).matchMedia?.("(prefers-reduced-motion: reduce)")?.matches,
    );
  } catch {
    return false;
  }
}

/** Garante role/aria-live e classes do tooltip (inclui tipografia UX). */
export function prepararDica(dica: HTMLElement): void {
  dica.classList.add("ev-dica", "ge-ux-dica");
  dica.setAttribute("role", "status");
  dica.setAttribute("aria-live", "polite");
  dica.setAttribute("aria-atomic", "true");
}

/**
 * Seletor 6m / 12m / Tudo + resumo de variação do recorte.
 * O caller redesenha o SVG em `aoMudar` com a série já fatiada.
 */
export interface OpcoesJanelaTemporal {
  /** Pontos da série completa (antes do recorte de janela). */
  totalCompleto: () => number;
  /** HTML do resumo para a janela informada (já escapado se necessário). */
  resumoHtml: (janela: JanelaTemporal) => string;
  /** Após o usuário (ou normalização) mudar a janela. */
  aoMudar: (janela: JanelaTemporal) => void;
  /** Janela inicial; padrão `tudo`. */
  inicial?: JanelaTemporal;
}

export interface OpcoesInteracaoGrafico {
  dica: HTMLElement;
  totalPontos: () => number;
  conteudo: (k: number) => string;
  /** Classes do SVG que aceitam foco/teclado. */
  classesSvg?: readonly string[];
  /** Quando presente, injeta pílulas e resumo acima do SVG. */
  janelaTemporal?: OpcoesJanelaTemporal;
}

export interface ControleInteracaoGrafico {
  ativo: () => number;
  mostrar: (k: number) => void;
  esconder: () => void;
  limpar: () => void;
  /** Janela temporal ativa (`tudo` se o seletor não estiver ligado). */
  janela: () => JanelaTemporal;
  /**
   * Reaplica pílulas/resumo após o caller mudar a série base (visão, coluna…).
   * Normaliza a janela se o novo tamanho não a comportar.
   */
  atualizarJanela: () => void;
}

function ehSvgDoGrafico(
  el: Element | null,
  classes: readonly string[],
): boolean {
  if (!el?.classList) return false;
  return classes.some((c) => el.classList.contains(c));
}

function indiceDoEvento(ev: Event): number {
  const alvo = (ev.target as Element | null)?.closest?.("[data-k]");
  if (!alvo) return -1;
  const k = Number(alvo.getAttribute("data-k"));
  return Number.isFinite(k) ? k : -1;
}

/**
 * Garante o container `.ev-janela` imediatamente antes do SVG (acima do
 * gráfico). Reposiciona após cada redesenho (callers usam afterbegin/beforeend).
 */
function garantirBarraJanela(area: HTMLElement): HTMLElement {
  let barra = area.querySelector<HTMLElement>(":scope > .ev-janela");
  if (!barra) {
    const doc =
      area.ownerDocument ?? (typeof document !== "undefined" ? document : null);
    if (!doc) {
      throw new Error("ev-janela: documento indisponível");
    }
    barra = doc.createElement("div");
    barra.className = "ev-janela";
  }
  const svg = area.querySelector(":scope > svg");
  if (svg) {
    if (barra.nextElementSibling !== svg) area.insertBefore(barra, svg);
  } else if (!barra.isConnected) {
    const dica = area.querySelector(":scope > .ev-dica");
    if (dica?.nextSibling) area.insertBefore(barra, dica.nextSibling);
    else area.appendChild(barra);
  }
  return barra;
}

/**
 * Liga hover/toque/teclado na área do gráfico. `touch-action: pan-y` no CSS
 * do `.ev-svg` preserva o scroll vertical da página.
 * Com `janelaTemporal`, injeta pílulas 6m/12m/Tudo e o resumo do período.
 */
function polirSvgNaArea(area: HTMLElement): void {
  const svg = area.querySelector<SVGElement>(
    "svg.ev-svg, svg.cmp-svg, svg.br-svg, svg.lug-svg, :scope > svg",
  );
  if (!svg) return;
  aprimorarSvgEvolucao(svg);
}

export function ligarInteracaoGrafico(
  area: HTMLElement,
  opcoes: OpcoesInteracaoGrafico,
): ControleInteracaoGrafico {
  prepararDica(opcoes.dica);
  const classesSvg = opcoes.classesSvg ?? ["ev-svg"];
  let ativo = -1;
  const cfgJanela = opcoes.janelaTemporal;
  let janela: JanelaTemporal = cfgJanela?.inicial ?? "tudo";
  let timerEsconderDica: ReturnType<typeof setTimeout> | null = null;

  const cancelarEsconderDica = () => {
    if (timerEsconderDica !== null) {
      clearTimeout(timerEsconderDica);
      timerEsconderDica = null;
    }
  };

  const esconderGuiaEPontos = () => {
    area.querySelector(".ev-guia")?.setAttribute("hidden", "");
    area
      .querySelectorAll(".ev-ponto.ativo, .cmp-ponto.ativo")
      .forEach((p) => p.classList.remove("ativo"));
  };

  const esconder = () => {
    cancelarEsconderDica();
    opcoes.dica.classList.remove(CLASSE_DICA_ABERTA);
    opcoes.dica.setAttribute("aria-hidden", "true");
    ativo = -1;
    esconderGuiaEPontos();
    const delay = reduzirMovimento() ? 0 : DICA_FADE_MS;
    if (delay <= 0) {
      opcoes.dica.hidden = true;
      return;
    }
    timerEsconderDica = setTimeout(() => {
      timerEsconderDica = null;
      opcoes.dica.hidden = true;
    }, delay);
  };

  const mostrar = (k: number) => {
    const n = opcoes.totalPontos();
    if (k < 0 || k >= n) return;
    const alvo = area.querySelector<SVGRectElement>(`.ev-alvo[data-k="${k}"]`);
    if (!alvo) return;

    cancelarEsconderDica();
    ativo = k;
    opcoes.dica.innerHTML = opcoes.conteudo(k);
    opcoes.dica.hidden = false;
    opcoes.dica.removeAttribute("aria-hidden");
    opcoes.dica.classList.add(CLASSE_DICA_ABERTA);

    const guia = area.querySelector<SVGLineElement>(".ev-guia");
    const cxSvg =
      Number(alvo.getAttribute("x")) + Number(alvo.getAttribute("width")) / 2;
    if (guia && Number.isFinite(cxSvg)) {
      guia.setAttribute("x1", cxSvg.toFixed(1));
      guia.setAttribute("x2", cxSvg.toFixed(1));
      guia.removeAttribute("hidden");
    }

    const pontos = area.querySelectorAll<SVGCircleElement>(
      `.ev-ponto[data-k], .cmp-ponto[data-k]`,
    );
    pontos.forEach((p) => {
      p.classList.toggle("ativo", p.getAttribute("data-k") === String(k));
    });

    const svg = area.querySelector("svg");
    const ar = area.getBoundingClientRect();
    const vbW = svg?.viewBox?.baseVal?.width || 0;
    const svgW = svg?.getBoundingClientRect().width || ar.width;
    const escala = vbW > 0 ? svgW / vbW : 1;
    const cx = cxSvg * escala;

    const ponto = area.querySelector<SVGCircleElement>(
      `.ev-ponto[data-k="${k}"], .cmp-ponto[data-k="${k}"]`,
    );
    const tipW = opcoes.dica.offsetWidth || 0;
    const tipH = opcoes.dica.offsetHeight || 0;
    let preferY = 4;
    if (ponto) {
      const pr = ponto.getBoundingClientRect();
      preferY = pr.top - ar.top - tipH - 10;
    }
    const viewportW =
      typeof globalThis !== "undefined" &&
      typeof (globalThis as { innerWidth?: number }).innerWidth === "number"
        ? (globalThis as { innerWidth: number }).innerWidth
        : ar.width;
    const pos = clampPosicao(
      cx - tipW / 2,
      preferY,
      tipW,
      tipH,
      ar.width || area.clientWidth,
      ar.height || area.clientHeight,
      4,
      { containerLeft: ar.left, viewportW },
    );
    opcoes.dica.style.left = `${pos.left}px`;
    opcoes.dica.style.top = `${pos.top}px`;
  };

  const pintarJanela = () => {
    if (!cfgJanela) return;
    const n = cfgJanela.totalCompleto();
    janela = normalizarJanela(n, janela);
    const barra = garantirBarraJanela(area);
    barra.innerHTML = htmlMioloJanela(n, janela, cfgJanela.resumoHtml(janela));
  };

  const aplicarJanela = (proxima: JanelaTemporal, notificar: boolean) => {
    if (!cfgJanela) return;
    const n = cfgJanela.totalCompleto();
    const normalizada = normalizarJanela(n, proxima);
    const mudou = normalizada !== janela;
    janela = normalizada;
    pintarJanela();
    if (notificar && mudou) {
      esconder();
      cfgJanela.aoMudar(janela);
    }
  };

  const atualizarJanela = () => {
    if (!cfgJanela) return;
    const n = cfgJanela.totalCompleto();
    const normalizada = normalizarJanela(n, janela);
    const mudou = normalizada !== janela;
    janela = normalizada;
    pintarJanela();
    polirSvgNaArea(area);
    if (mudou) {
      esconder();
      cfgJanela.aoMudar(janela);
    }
  };

  const onPointer = (ev: Event) => {
    const k = indiceDoEvento(ev);
    if (k >= 0) mostrar(k);
  };

  /**
   * Em toque, o `pointerleave` dispara ao soltar o dedo e apagava o tooltip
   * imediatamente. Só esconde automaticamente no ponteiro do mouse.
   */
  const onLeave = (ev: Event) => {
    const pe = ev as PointerEvent;
    if (pe.pointerType && pe.pointerType !== "mouse") return;
    esconder();
  };

  /**
   * Em mobile o tooltip permanece após o toque; um toque fora da área
   * (ou Escape / foco) fecha. Ignora mouse — já coberto por pointerleave.
   */
  const onPointerFora = (ev: Event) => {
    if (ativo < 0) return;
    const pe = ev as PointerEvent;
    if (pe.pointerType === "mouse") return;
    const alvo = ev.target as Node | null;
    if (alvo && area.contains(alvo)) return;
    esconder();
  };

  const onFocusIn = (ev: Event) => {
    if (!ehSvgDoGrafico(ev.target as Element, classesSvg)) return;
    const n = opcoes.totalPontos();
    if (n <= 0) return;
    mostrar(ativo >= 0 ? ativo : n - 1);
  };

  const onFocusOut = (ev: FocusEvent) => {
    const prox = ev.relatedTarget as Node | null;
    if (prox && area.contains(prox)) return;
    esconder();
  };

  const onKey = (ev: Event) => {
    const ke = ev as KeyboardEvent;
    if (!ehSvgDoGrafico(ke.target as Element, classesSvg)) return;
    const n = opcoes.totalPontos();
    if (n <= 0) return;
    if (ke.key === "ArrowLeft" || ke.key === "ArrowRight") {
      ke.preventDefault();
      const passo = ke.key === "ArrowLeft" ? -1 : 1;
      const base = ativo < 0 ? n - 1 : ativo;
      mostrar(Math.min(n - 1, Math.max(0, base + passo)));
    } else if (ke.key === "Escape") {
      esconder();
    }
  };

  const onClickJanela = (ev: Event) => {
    if (!cfgJanela) return;
    const alvo = (ev.target as Element | null)?.closest?.("[data-janela]");
    if (!alvo || !area.contains(alvo)) return;
    const v = alvo.getAttribute("data-janela") ?? "";
    if (!ehJanelaTemporal(v)) return;
    aplicarJanela(v, true);
  };

  const onKeyJanela = (ev: Event) => {
    if (!cfgJanela) return;
    const ke = ev as KeyboardEvent;
    const alvo = (ke.target as Element | null)?.closest?.("[data-janela]");
    if (!alvo || !area.contains(alvo)) return;
    const disponiveis = janelasDisponiveis(cfgJanela.totalCompleto());
    if (disponiveis.length === 0) return;
    const atual = alvo.getAttribute("data-janela") ?? "";
    const i = disponiveis.indexOf(atual as JanelaTemporal);
    if (ke.key === "ArrowLeft" || ke.key === "ArrowRight") {
      ke.preventDefault();
      if (i < 0) return;
      const passo = ke.key === "ArrowLeft" ? -1 : 1;
      const prox =
        disponiveis[Math.min(disponiveis.length - 1, Math.max(0, i + passo))]!;
      aplicarJanela(prox, true);
      area
        .querySelector<HTMLButtonElement>(`[data-janela="${prox}"]`)
        ?.focus({ preventScroll: true });
    } else if (ke.key === "Home") {
      ke.preventDefault();
      aplicarJanela(disponiveis[0]!, true);
      area
        .querySelector<HTMLButtonElement>(`[data-janela="${disponiveis[0]}"]`)
        ?.focus({ preventScroll: true });
    } else if (ke.key === "End") {
      ke.preventDefault();
      const ult = disponiveis[disponiveis.length - 1]!;
      aplicarJanela(ult, true);
      area
        .querySelector<HTMLButtonElement>(`[data-janela="${ult}"]`)
        ?.focus({ preventScroll: true });
    }
  };

  area.addEventListener("pointermove", onPointer);
  area.addEventListener("pointerdown", onPointer);
  area.addEventListener("pointerleave", onLeave);
  area.addEventListener("focusin", onFocusIn);
  area.addEventListener("focusout", onFocusOut);
  area.addEventListener("keydown", onKey);
  const raizDoc =
    area.ownerDocument ?? (typeof document !== "undefined" ? document : null);
  raizDoc?.addEventListener?.("pointerdown", onPointerFora, true);
  if (cfgJanela) {
    area.addEventListener("click", onClickJanela);
    area.addEventListener("keydown", onKeyJanela);
    pintarJanela();
  }

  polirSvgNaArea(area);
  let observador: MutationObserver | null = null;
  if (typeof MutationObserver !== "undefined") {
    observador = new MutationObserver(() => polirSvgNaArea(area));
    observador.observe(area, { childList: true, subtree: false });
  }

  return {
    ativo: () => ativo,
    mostrar,
    esconder,
    limpar: () => {
      observador?.disconnect();
      observador = null;
      area.removeEventListener("pointermove", onPointer);
      area.removeEventListener("pointerdown", onPointer);
      area.removeEventListener("pointerleave", onLeave);
      area.removeEventListener("focusin", onFocusIn);
      area.removeEventListener("focusout", onFocusOut);
      area.removeEventListener("keydown", onKey);
      raizDoc?.removeEventListener?.("pointerdown", onPointerFora, true);
      if (cfgJanela) {
        area.removeEventListener("click", onClickJanela);
        area.removeEventListener("keydown", onKeyJanela);
        area.querySelector(":scope > .ev-janela")?.remove();
      }
      cancelarEsconderDica();
      opcoes.dica.classList.remove(CLASSE_DICA_ABERTA);
      opcoes.dica.setAttribute("aria-hidden", "true");
      opcoes.dica.hidden = true;
      ativo = -1;
      esconderGuiaEPontos();
    },
    janela: () => janela,
    atualizarJanela,
  };
}
