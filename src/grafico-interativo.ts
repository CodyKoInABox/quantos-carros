/**
 * Interatividade unificada dos gráficos SVG de evolução: tooltip, linha guia,
 * toque (sem travar scroll vertical) e navegação por teclado.
 */

import { formatarInteiro, formatarMes, formatarVariacaoPct } from "./format";
import { esc } from "./html";
import {
  mesCurto,
  primeiroComDados,
  variacao,
  type ValorSerie,
  type Variacao,
} from "./historico";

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
 */
export function clampPosicao(
  left: number,
  top: number,
  tipW: number,
  tipH: number,
  containerW: number,
  containerH: number,
  margem = 4,
): { left: number; top: number } {
  const maxL = Math.max(margem, containerW - tipW - margem);
  const maxT = Math.max(margem, containerH - tipH - margem);
  return {
    left: Math.min(Math.max(margem, left), maxL),
    top: Math.min(Math.max(margem, top), maxT),
  };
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
      const valorTxt = `${formatarInteiro(s.valor)}${unidade}${s.sufixo ?? ""}`;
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

/** Garante role/aria-live e classe do tooltip. */
export function prepararDica(dica: HTMLElement): void {
  dica.classList.add("ev-dica");
  dica.setAttribute("role", "status");
  dica.setAttribute("aria-live", "polite");
}

export interface OpcoesInteracaoGrafico {
  dica: HTMLElement;
  totalPontos: () => number;
  conteudo: (k: number) => string;
  /** Classes do SVG que aceitam foco/teclado. */
  classesSvg?: readonly string[];
}

export interface ControleInteracaoGrafico {
  ativo: () => number;
  mostrar: (k: number) => void;
  esconder: () => void;
  limpar: () => void;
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
 * Liga hover/toque/teclado na área do gráfico. `touch-action: pan-y` no CSS
 * do `.ev-svg` preserva o scroll vertical da página.
 */
export function ligarInteracaoGrafico(
  area: HTMLElement,
  opcoes: OpcoesInteracaoGrafico,
): ControleInteracaoGrafico {
  prepararDica(opcoes.dica);
  const classesSvg = opcoes.classesSvg ?? ["ev-svg"];
  let ativo = -1;

  const esconder = () => {
    opcoes.dica.hidden = true;
    ativo = -1;
    area.querySelector(".ev-guia")?.setAttribute("hidden", "");
    area
      .querySelectorAll(".ev-ponto.ativo, .cmp-ponto.ativo")
      .forEach((p) => p.classList.remove("ativo"));
  };

  const mostrar = (k: number) => {
    const n = opcoes.totalPontos();
    if (k < 0 || k >= n) return;
    const alvo = area.querySelector<SVGRectElement>(`.ev-alvo[data-k="${k}"]`);
    if (!alvo) return;

    ativo = k;
    opcoes.dica.innerHTML = opcoes.conteudo(k);
    opcoes.dica.hidden = false;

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
    const pos = clampPosicao(
      cx - tipW / 2,
      preferY,
      tipW,
      tipH,
      ar.width || area.clientWidth,
      ar.height || area.clientHeight,
    );
    opcoes.dica.style.left = `${pos.left}px`;
    opcoes.dica.style.top = `${pos.top}px`;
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

  area.addEventListener("pointermove", onPointer);
  area.addEventListener("pointerdown", onPointer);
  area.addEventListener("pointerleave", onLeave);
  area.addEventListener("focusin", onFocusIn);
  area.addEventListener("focusout", onFocusOut);
  area.addEventListener("keydown", onKey);

  return {
    ativo: () => ativo,
    mostrar,
    esconder,
    limpar: () => {
      area.removeEventListener("pointermove", onPointer);
      area.removeEventListener("pointerdown", onPointer);
      area.removeEventListener("pointerleave", onLeave);
      area.removeEventListener("focusin", onFocusIn);
      area.removeEventListener("focusout", onFocusOut);
      area.removeEventListener("keydown", onKey);
      esconder();
    },
  };
}
