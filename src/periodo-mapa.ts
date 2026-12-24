/**
 * Período do mapa na URL (?mes= / ?comparar=) e constantes da linha do tempo.
 * Sem dependência de `historico.ts` — fica no chunk inicial; a matemática das
 * séries históricas fica em `linha-tempo.ts` (carregada sob demanda).
 *
 * CSS moderno isolado: `linha-tempo-moderno.css` + `timeline-home-moderno.css`
 * + `mapa-atalhos-moderno.css` + `graficos-leitura-moderno.css`
 * (não editar style.css / main.ts).
 */

import "./linha-tempo-moderno.css";
import "./timeline-home-moderno.css";
import "./mapa-atalhos-moderno.css";
import "./graficos-leitura-moderno.css";

/** Tipos com arquivo histórico por município (historico/tipo/<slug>.json). */
export const TIPOS_LINHA_TEMPO: Record<string, string> = {
  TOTAL: "total",
  AUTOMOVEL: "automovel",
  MOTOCICLETA: "motocicleta",
  CAMINHAO: "caminhao",
  ONIBUS: "onibus",
};

export type Periodo =
  | { modo: "atual" }
  /** Frota registrada no recorte `mes`. */
  | { modo: "mes"; mes: string }
  /** Crescimento em % de `de` até o recorte mais recente. */
  | { modo: "crescimento"; de: string };

export const PERIODO_ATUAL: Periodo = { modo: "atual" };

const MES = /^\d{4}-\d{2}$/;

const MESES_LONGOS = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

/** Ritmo padrão da animação ano a ano (ms). */
export const INTERVALO_ANIMACAO_MS = 1100;

/** Ritmo mais lento quando o usuário pede menos movimento. */
export const INTERVALO_ANIMACAO_REDUZIDO_MS = 2200;

/** Rótulos ARIA dos controles (pt-BR). */
export const ARIA_REPRODUZIR = "Reproduzir linha do tempo";
export const ARIA_PAUSAR = "Pausar linha do tempo";
export const ARIA_PASSO_ANTERIOR = "Mês anterior";
export const ARIA_PASSO_PROXIMO = "Próximo mês";
export const ARIA_SLIDER = "Mês do mapa";
export const ARIA_VELOCIDADE = "Velocidade da animação";

/** Fatores de velocidade da animação ano a ano (rótulo → multiplicador). */
export const VELOCIDADES_LINHA_TEMPO = [
  { valor: "0.5", rotulo: "0,5×", fator: 0.5 },
  { valor: "1", rotulo: "1×", fator: 1 },
  { valor: "2", rotulo: "2×", fator: 2 },
] as const;

export type VelocidadeLinhaTempo =
  (typeof VELOCIDADES_LINHA_TEMPO)[number]["valor"];

/**
 * Lê ?mes=AAAA-MM ou ?comparar=AAAA-MM. Meses fora da série são ignorados;
 * o último recorte em ?mes equivale ao mapa atual.
 */
export function lerPeriodo(busca: string, meses: readonly string[]): Periodo {
  const p = new URLSearchParams(busca);
  const comparar = p.get("comparar");
  if (comparar && MES.test(comparar) && meses.includes(comparar)) {
    if (comparar !== meses[meses.length - 1])
      return { modo: "crescimento", de: comparar };
    return PERIODO_ATUAL;
  }
  const mes = p.get("mes");
  if (mes && MES.test(mes) && meses.includes(mes)) {
    if (mes === meses[meses.length - 1]) return PERIODO_ATUAL;
    return { modo: "mes", mes };
  }
  return PERIODO_ATUAL;
}

/** Grava o período na query, mantendo os outros parâmetros. */
export function escreverPeriodo(periodo: Periodo, buscaAtual = ""): string {
  const p = new URLSearchParams(buscaAtual);
  p.delete("mes");
  p.delete("comparar");
  if (periodo.modo === "mes") p.set("mes", periodo.mes);
  if (periodo.modo === "crescimento") p.set("comparar", periodo.de);
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function mesmoPeriodo(a: Periodo, b: Periodo): boolean {
  if (a.modo !== b.modo) return false;
  if (a.modo === "mes" && b.modo === "mes") return a.mes === b.mes;
  if (a.modo === "crescimento" && b.modo === "crescimento")
    return a.de === b.de;
  return true;
}

/** Recortes da animação: dezembros e o recorte mais recente. */
export function passosAnimacao(meses: readonly string[]): string[] {
  const ultimo = meses.length - 1;
  return meses.filter((m, i) => m.endsWith("-12") || i === ultimo);
}

/** "2026-10" → "Outubro de 2026" (pt-BR, para aria-valuetext). */
export function mesPorExtenso(mes: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(mes);
  const nome = m ? MESES_LONGOS[Number(m[2]) - 1] : undefined;
  if (!m || !nome) return mes;
  return `${nome[0]!.toUpperCase()}${nome.slice(1)} de ${m[1]}`;
}

/** Converte rótulo curto ("out/2026") de volta para AAAA-MM. */
export function mesDeCurto(curto: string): string | null {
  const m =
    /^(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\/(\d{4})$/i.exec(
      curto.trim(),
    );
  if (!m) return null;
  const idx = MESES_CURTOS.indexOf(
    m[1]!.toLowerCase() as (typeof MESES_CURTOS)[number],
  );
  if (idx < 0) return null;
  return `${m[2]}-${String(idx + 1).padStart(2, "0")}`;
}

/** Texto falado do slider / status do período. */
export function textoAriaValorPeriodo(
  periodo: Periodo,
  meses: readonly string[],
): string {
  if (periodo.modo === "crescimento") {
    const fim = meses[meses.length - 1];
    if (!fim) return `Crescimento desde ${mesPorExtenso(periodo.de)}`;
    return `Crescimento de ${mesPorExtenso(periodo.de)} a ${mesPorExtenso(fim)}`;
  }
  if (periodo.modo === "mes") return mesPorExtenso(periodo.mes);
  const atual = meses[meses.length - 1];
  return atual ? mesPorExtenso(atual) : "Período atual";
}

/**
 * Intervalo da animação: mais lento com `prefers-reduced-motion: reduce`.
 * `preferReducedMotion` força o resultado nos testes.
 */
export function intervaloAnimacaoMs(
  preferReducedMotion?: boolean,
  matchMediaFn?: (query: string) => { matches: boolean },
): number {
  let reduzido = preferReducedMotion;
  if (reduzido === undefined) {
    const mm =
      matchMediaFn ??
      (typeof globalThis.matchMedia === "function"
        ? globalThis.matchMedia.bind(globalThis)
        : undefined);
    reduzido = mm?.("(prefers-reduced-motion: reduce)").matches ?? false;
  }
  return reduzido ? INTERVALO_ANIMACAO_REDUZIDO_MS : INTERVALO_ANIMACAO_MS;
}

/** Normaliza o fator de velocidade (0,5 / 1 / 2). */
export function fatorVelocidadeLinhaTempo(
  valor: string | number | null | undefined,
): number {
  const n = typeof valor === "number" ? valor : Number(valor);
  if (n === 0.5 || n === 2) return n;
  return 1;
}

/**
 * Intervalo efetivo da animação com seletor de velocidade.
 * Fator > 1 acelera (intervalo menor); fator < 1 desacelera.
 */
export function intervaloAnimacaoComVelocidade(
  velocidade: string | number | null | undefined,
  preferReducedMotion?: boolean,
  matchMediaFn?: (query: string) => { matches: boolean },
): number {
  const base = intervaloAnimacaoMs(preferReducedMotion, matchMediaFn);
  const fator = fatorVelocidadeLinhaTempo(velocidade);
  return Math.max(320, Math.round(base / fator));
}

/** Índice do slider correspondente ao período. */
export function indiceDoPeriodo(
  periodo: Periodo,
  meses: readonly string[],
): number {
  const ultimo = Math.max(0, meses.length - 1);
  if (periodo.modo === "mes") {
    const i = meses.indexOf(periodo.mes);
    return i >= 0 ? i : ultimo;
  }
  if (periodo.modo === "crescimento") {
    const i = meses.indexOf(periodo.de);
    return i >= 0 ? i : 0;
  }
  return ultimo;
}

/** Período a partir do índice do slider (último = mapa atual). */
export function periodoDoIndice(
  indice: number,
  meses: readonly string[],
): Periodo {
  if (meses.length === 0) return PERIODO_ATUAL;
  const i = Math.min(meses.length - 1, Math.max(0, indice));
  const mes = meses[i]!;
  if (i === meses.length - 1) return PERIODO_ATUAL;
  return { modo: "mes", mes };
}

/** Avança ou volta um passo no slider, limitado à série. */
export function deslocarIndicePeriodo(
  indice: number,
  delta: number,
  meses: readonly string[],
): number {
  if (meses.length === 0) return 0;
  return Math.min(meses.length - 1, Math.max(0, indice + delta));
}

/** Atributos ARIA do `<input type="range">` do período. */
export function atributosAriaSlider(
  periodo: Periodo,
  meses: readonly string[],
): { "aria-label": string; "aria-valuetext": string } {
  return {
    "aria-label": ARIA_SLIDER,
    "aria-valuetext": textoAriaValorPeriodo(periodo, meses),
  };
}

/** `aria-label` do botão reproduzir/pausar. */
export function rotuloAriaPlay(animando: boolean): string {
  return animando ? ARIA_PAUSAR : ARIA_REPRODUZIR;
}

/**
 * Expande o texto do `<output>` (curto ou crescimento) para aria-valuetext.
 * Aceita "out/2026" ou "dez/2013 → out/2026".
 */
export function textoAriaDeRotulo(rotulo: string): string | null {
  const t = rotulo.trim();
  if (!t) return null;
  const partes = t.split(/\s*→\s*|\s*->\s*/);
  if (partes.length === 2) {
    const de = mesDeCurto(partes[0]!);
    const ate = mesDeCurto(partes[1]!);
    if (de && ate)
      return `Crescimento de ${mesPorExtenso(de)} a ${mesPorExtenso(ate)}`;
  }
  const mes = mesDeCurto(t);
  return mes ? mesPorExtenso(mes) : null;
}

/** Aplica aria-label / aria-valuetext nos controles já montados. */
export function aplicarAriaControlesLinhaTempo(
  els: {
    slider: HTMLInputElement;
    play: HTMLButtonElement;
    rotulo?: HTMLElement | null;
  },
  opcoes: {
    periodo?: Periodo;
    meses?: readonly string[];
    animando?: boolean;
  } = {},
): void {
  const { slider, play, rotulo } = els;
  const { periodo, meses, animando = false } = opcoes;

  play.setAttribute("aria-label", rotuloAriaPlay(animando));
  slider.setAttribute("aria-label", ARIA_SLIDER);

  if (periodo && meses && meses.length > 0) {
    slider.setAttribute(
      "aria-valuetext",
      textoAriaValorPeriodo(periodo, meses),
    );
    return;
  }

  const texto = rotulo?.textContent ?? "";
  const expandido = textoAriaDeRotulo(texto);
  if (expandido) slider.setAttribute("aria-valuetext", expandido);
}

function criarBotaoPasso(
  doc: Document,
  id: string,
  classe: string,
  aria: string,
  simbolo: string,
): HTMLButtonElement {
  const btn = doc.createElement("button");
  btn.type = "button";
  btn.id = id;
  btn.className = `lt-passo ${classe}`;
  btn.textContent = simbolo;
  btn.setAttribute("aria-label", aria);
  btn.title = aria;
  return btn;
}

function deslocarSlider(slider: HTMLInputElement, delta: number): void {
  if (slider.disabled) return;
  const min = Number(slider.min) || 0;
  const max = Number(slider.max) || 0;
  const atual = Number(slider.value) || 0;
  const prox = Math.min(max, Math.max(min, atual + delta));
  if (prox === atual) return;
  slider.value = String(prox);
  slider.dispatchEvent(new Event("input", { bubbles: true, cancelable: true }));
}

function sincronizarValorTexto(
  slider: HTMLInputElement,
  rotulo: HTMLElement | null,
): void {
  const expandido = textoAriaDeRotulo(rotulo?.textContent ?? "");
  if (expandido) slider.setAttribute("aria-valuetext", expandido);
}

/** Sincroniza variáveis CSS do slider (trilha preenchida no WebKit). */
export function sincronizarProgressoSlider(slider: HTMLInputElement): void {
  const min = slider.min === "" ? "0" : slider.min;
  const max = slider.max === "" ? "100" : slider.max;
  const valor = slider.value === "" ? min : slider.value;
  slider.style.setProperty("--th-attr-min", min);
  slider.style.setProperty("--th-attr-max", max);
  slider.style.setProperty("--th-control-value", valor);
}

function criarSeletorVelocidade(doc: Document): HTMLSelectElement {
  const sel = doc.createElement("select");
  sel.id = "lt-velocidade";
  sel.className = "lt-velocidade";
  sel.setAttribute("aria-label", ARIA_VELOCIDADE);
  sel.title = ARIA_VELOCIDADE;
  for (const op of VELOCIDADES_LINHA_TEMPO) {
    const opt = doc.createElement("option");
    opt.value = op.valor;
    opt.textContent = op.rotulo;
    if (op.valor === "1") opt.selected = true;
    sel.appendChild(opt);
  }
  return sel;
}

function instalarGanchoIntervaloVelocidade(caixa: HTMLElement): void {
  const g = globalThis as typeof globalThis & {
    __thLtIntervalHook?: boolean;
  };
  if (g.__thLtIntervalHook) return;
  if (typeof g.setInterval !== "function") return;

  type SetIntervalFn = (
    handler: TimerHandler,
    timeout?: number,
    ...args: unknown[]
  ) => number;
  const original = g.setInterval.bind(g) as unknown as SetIntervalFn;
  g.setInterval = ((
    handler: TimerHandler,
    timeout?: number,
    ...args: unknown[]
  ) => {
    let ms = timeout;
    const play = caixa.querySelector?.("#lt-play");
    const aria =
      play && "getAttribute" in play
        ? (play as HTMLElement).getAttribute("aria-label")
        : null;
    const animando = aria === ARIA_PAUSAR || aria === "Pausar animação";
    if (
      animando &&
      caixa.isConnected !== false &&
      (ms === INTERVALO_ANIMACAO_MS || ms === 1100)
    ) {
      ms = intervaloAnimacaoComVelocidade(caixa.dataset.ltVelocidade ?? "1");
    }
    return original(handler, ms, ...args);
  }) as unknown as typeof setInterval;
  g.__thLtIntervalHook = true;
}

function normalizarAriaPlay(play: HTMLButtonElement): void {
  const atual = play.getAttribute("aria-label") ?? "";
  if (atual === "Animar ano a ano" || atual === ARIA_REPRODUZIR) {
    if (atual !== ARIA_REPRODUZIR)
      play.setAttribute("aria-label", ARIA_REPRODUZIR);
    play.removeAttribute("aria-pressed");
    return;
  }
  if (atual === "Pausar animação" || atual === ARIA_PAUSAR) {
    if (atual !== ARIA_PAUSAR) play.setAttribute("aria-label", ARIA_PAUSAR);
    play.setAttribute("aria-pressed", "true");
  }
}

/**
 * Aprimora os controles existentes da linha do tempo (classe moderna, passos
 * anterior/próximo, ARIA). Idempotente; não empilha blocos novos na Home.
 */
export function aprimorarControlesLinhaTempo(
  raiz: ParentNode = typeof document !== "undefined"
    ? document
    : (undefined as unknown as ParentNode),
): HTMLElement | null {
  if (!raiz?.querySelector) return null;
  const caixa = raiz.querySelector<HTMLElement>("#linha-tempo");
  if (!caixa) return null;
  if (caixa.dataset.ltModerno === "1") return caixa;

  const doc = caixa.ownerDocument;
  if (!doc) return null;

  caixa.dataset.ltModerno = "1";
  caixa.classList.add("linha-tempo-moderna");
  caixa.classList.add("th-moderna");

  const corpo = caixa.querySelector(".linha-tempo-corpo");
  const play = caixa.querySelector<HTMLButtonElement>("#lt-play");
  const slider = caixa.querySelector<HTMLInputElement>("#lt-slider");
  const rotulo = caixa.querySelector<HTMLElement>("#lt-rotulo");
  if (!corpo || !play || !slider) return caixa;

  let controles = corpo.querySelector<HTMLElement>(".lt-controles");
  if (!controles) {
    controles = doc.createElement("div");
    controles.className = "lt-controles";
    corpo.insertBefore(controles, play);
    controles.appendChild(play);
  } else if (play.parentElement !== controles) {
    controles.appendChild(play);
  }

  let anterior = caixa.querySelector<HTMLButtonElement>("#lt-anterior");
  if (!anterior) {
    anterior = criarBotaoPasso(
      doc,
      "lt-anterior",
      "lt-anterior",
      ARIA_PASSO_ANTERIOR,
      "‹",
    );
    controles.insertBefore(anterior, play);
  } else {
    anterior.setAttribute("aria-label", ARIA_PASSO_ANTERIOR);
    anterior.title = ARIA_PASSO_ANTERIOR;
    if (anterior.parentElement !== controles) {
      controles.insertBefore(anterior, play);
    }
  }

  let proximo = caixa.querySelector<HTMLButtonElement>("#lt-proximo");
  if (!proximo) {
    proximo = criarBotaoPasso(
      doc,
      "lt-proximo",
      "lt-proximo",
      ARIA_PASSO_PROXIMO,
      "›",
    );
    if (play.nextSibling) controles.insertBefore(proximo, play.nextSibling);
    else controles.appendChild(proximo);
  } else {
    proximo.setAttribute("aria-label", ARIA_PASSO_PROXIMO);
    proximo.title = ARIA_PASSO_PROXIMO;
    if (proximo.parentElement !== controles) {
      if (play.nextSibling) controles.insertBefore(proximo, play.nextSibling);
      else controles.appendChild(proximo);
    }
  }

  let velocidade = caixa.querySelector<HTMLSelectElement>("#lt-velocidade");
  if (!velocidade) {
    velocidade = criarSeletorVelocidade(doc);
    if (proximo.nextSibling)
      controles.insertBefore(velocidade, proximo.nextSibling);
    else controles.appendChild(velocidade);
  } else {
    velocidade.setAttribute("aria-label", ARIA_VELOCIDADE);
    velocidade.title = ARIA_VELOCIDADE;
    if (velocidade.parentElement !== controles) {
      if (proximo.nextSibling)
        controles.insertBefore(velocidade, proximo.nextSibling);
      else controles.appendChild(velocidade);
    }
  }
  caixa.dataset.ltVelocidade = fatorVelocidadeLinhaTempo(
    velocidade.value,
  ).toString();
  velocidade.addEventListener("change", () => {
    const fator = fatorVelocidadeLinhaTempo(velocidade!.value);
    velocidade!.value = String(fator);
    caixa.dataset.ltVelocidade = String(fator);
  });
  instalarGanchoIntervaloVelocidade(caixa);

  aplicarAriaControlesLinhaTempo({ slider, play, rotulo });

  anterior.addEventListener("click", () => deslocarSlider(slider, -1));
  proximo.addEventListener("click", () => deslocarSlider(slider, 1));

  const syncPassos = () => {
    const desabilitado = slider.disabled;
    anterior!.disabled =
      desabilitado || Number(slider.value) <= Number(slider.min || 0);
    proximo!.disabled =
      desabilitado || Number(slider.value) >= Number(slider.max || 0);
    velocidade!.disabled = desabilitado;
    sincronizarValorTexto(slider, rotulo);
    sincronizarProgressoSlider(slider);
  };
  slider.addEventListener("input", syncPassos);
  syncPassos();

  if (rotulo && typeof MutationObserver === "function") {
    new MutationObserver(() => {
      sincronizarValorTexto(slider, rotulo);
      syncPassos();
    }).observe(rotulo, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  if (typeof MutationObserver === "function") {
    new MutationObserver(() => normalizarAriaPlay(play)).observe(play, {
      attributes: true,
      attributeFilter: ["aria-label"],
    });
  }
  normalizarAriaPlay(play);

  return caixa;
}

/** Agenda o aprimoramento assim que o DOM estiver pronto (browser). */
export function agendarAprimoramentoLinhaTempo(
  doc: Document | null = typeof document !== "undefined" ? document : null,
): void {
  if (!doc) return;
  const run = () => {
    aprimorarControlesLinhaTempo(doc);
  };
  if (doc.readyState === "loading") {
    doc.addEventListener("DOMContentLoaded", run, { once: true });
  } else {
    queueMicrotask(run);
  }
}

agendarAprimoramentoLinhaTempo();
