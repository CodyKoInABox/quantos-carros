/**
 * Primitivas visuais compartilhadas pelos cartões PNG 1200×630 (Canvas 2D).
 * Layout editorial limpo: gradiente discreto, painel central com respiro,
 * tipografia em hierarquia forte, badge sutil e rodapé SENATRAN/IBGE.
 */

import "./fotos-ux-moderno.css";

export type TemaCartaoVisual = "claro" | "escuro";

export interface CoresCartaoVisual {
  /** Cor inicial do gradiente de fundo. */
  gradiente0: string;
  /** Cor final do gradiente de fundo. */
  gradiente1: string;
  /** Painel central. */
  painel: string;
  /** Sombra suave do painel (rgba). */
  sombra: string;
  texto: string;
  textoSuave: string;
  acento: string;
  badgeFundo: string;
  badgeTexto: string;
  borda: string;
  divisor: string;
  barraTrilha: string;
  barraPreenchimento: string;
}

export const CORES_CARTAO_VISUAL: Record<TemaCartaoVisual, CoresCartaoVisual> =
  {
    claro: {
      // Alinhado a --cor-fundo / --ds-card-* do design-system (AA ≥ 4,5:1).
      gradiente0: "#e8eef5",
      gradiente1: "#f8fafc",
      painel: "#ffffff",
      sombra: "rgba(15, 23, 42, 0.05)",
      texto: "#0f172a",
      textoSuave: "#475569",
      acento: "#0369a1",
      badgeFundo: "#e0f2fe",
      badgeTexto: "#0c4a6e",
      borda: "rgba(15, 23, 42, 0.08)",
      divisor: "#e2e8f0",
      barraTrilha: "#e2e8f0",
      barraPreenchimento: "#0284c7",
    },
    escuro: {
      gradiente0: "#0b1120",
      gradiente1: "#0f172a",
      painel: "#111827",
      sombra: "rgba(0, 0, 0, 0.36)",
      texto: "#f1f5f9",
      // #a3b1c2 sobre #111827 ≥ AA (alinhar a contraste.ts / tema escuro).
      textoSuave: "#a3b1c2",
      acento: "#38bdf8",
      badgeFundo: "#0c4a6e",
      badgeTexto: "#e0f2fe",
      borda: "rgba(255, 255, 255, 0.1)",
      divisor: "#1e293b",
      barraTrilha: "#1e293b",
      barraPreenchimento: "#38bdf8",
    },
  };
type Ctx = CanvasRenderingContext2D;

/** Tipografia neutra e legível em redes sociais (sem deps de fonte). */
export function fonteCartao(peso: string, px: number): string {
  return `${peso} ${px}px "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif`;
}

export function arredondarRetangulo(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

/** Trunca com reticências quando o texto não cabe na largura. */
export function truncarTextoCartao(
  ctx: Pick<CanvasRenderingContext2D, "measureText">,
  texto: string,
  larguraMax: number,
): string {
  if (larguraMax <= 0) return "";
  if (ctx.measureText(texto).width <= larguraMax) return texto;
  const ellipsis = "…";
  let lo = 0;
  let hi = texto.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const tentativa = texto.slice(0, mid).trimEnd() + ellipsis;
    if (ctx.measureText(tentativa).width <= larguraMax) lo = mid;
    else hi = mid - 1;
  }
  if (lo <= 0) return ellipsis;
  return texto.slice(0, lo).trimEnd() + ellipsis;
}

/**
 * Quebra título longo em até `maxLinhas`, com reticências na última se
 * ainda não couber. Usa `measureText` do Canvas.
 */
export function quebrarLinhasCartao(
  ctx: Pick<CanvasRenderingContext2D, "measureText">,
  texto: string,
  larguraMax: number,
  maxLinhas = 2,
): string[] {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (!limpo || larguraMax <= 0 || maxLinhas < 1) return [];
  if (ctx.measureText(limpo).width <= larguraMax) return [limpo];

  const palavras = limpo.split(" ");
  const linhas: string[] = [];
  let atual = "";
  const cabe = (t: string) => ctx.measureText(t).width <= larguraMax;

  const flushUltimaComResto = (resto: string) => {
    const base = linhas.length > 0 ? linhas[linhas.length - 1]! : "";
    const junto = [base, resto].filter(Boolean).join(" ").trim();
    const truncado = truncarTextoCartao(ctx, junto, larguraMax);
    if (linhas.length > 0) linhas[linhas.length - 1] = truncado;
    else linhas.push(truncado);
  };

  for (let i = 0; i < palavras.length; i++) {
    const palavra = palavras[i]!;
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (cabe(tentativa)) {
      atual = tentativa;
      continue;
    }

    if (atual) {
      linhas.push(atual);
      atual = palavra;
    } else {
      linhas.push(truncarTextoCartao(ctx, palavra, larguraMax));
      atual = "";
    }

    if (linhas.length === maxLinhas) {
      const resto = [atual, ...palavras.slice(i + 1)].filter(Boolean).join(" ");
      if (resto) flushUltimaComResto(resto);
      return linhas.slice(0, maxLinhas);
    }
  }

  if (atual) linhas.push(atual);
  if (linhas.length <= maxLinhas) return linhas;

  const cabeca = linhas.slice(0, maxLinhas - 1);
  const cauda = linhas.slice(maxLinhas - 1).join(" ");
  return [...cabeca, truncarTextoCartao(ctx, cauda, larguraMax)];
}

/** Resultado de {@link ajustarTextoCartao}. */
export interface TextoAjustadoCartao {
  /** Linhas já quebradas / truncadas com `…` se necessário. */
  linhas: string[];
  /** Tamanho de fonte (px) efetivamente usado. */
  px: number;
}

export interface OpcoesAjusteTextoCartao {
  /** Peso CSS da fonte (padrão `"700"`). */
  peso?: string;
  /** Tamanho máximo em px. */
  pxMax: number;
  /** Tamanho mínimo em px (padrão: ~62% de `pxMax`, piso 12). */
  pxMin?: number;
  /** Máximo de linhas antes de truncar (padrão 2). */
  maxLinhas?: number;
  /** Decremento de fonte a cada tentativa (padrão 2). */
  passo?: number;
}

/**
 * Reduz a fonte até o texto caber em `maxLinhas` sem reticências; se ainda
 * assim extrapolar no `pxMin`, devolve a quebra com truncamento limpo (`…`).
 * Ideal para municípios longos (`São José do Vale do Rio Preto — RJ`) e
 * nomes longos de marca/modelo sem invadir badge, números ou rodapé.
 */
export function ajustarTextoCartao(
  ctx: Pick<CanvasRenderingContext2D, "measureText"> & { font: string },
  texto: string,
  larguraMax: number,
  opcoes: OpcoesAjusteTextoCartao,
): TextoAjustadoCartao {
  const peso = opcoes.peso ?? "700";
  const pxMax = Math.max(1, Math.round(opcoes.pxMax));
  const pxMinPadrao = Math.max(12, Math.round(pxMax * 0.62));
  const pxMin = Math.max(1, Math.round(opcoes.pxMin ?? pxMinPadrao));
  const maxLinhas = opcoes.maxLinhas ?? 2;
  const passo = Math.max(1, Math.round(opcoes.passo ?? 2));
  const limpo = texto.replace(/\s+/g, " ").trim();

  if (!limpo || larguraMax <= 0 || maxLinhas < 1) {
    return { linhas: [], px: pxMax };
  }

  let melhor: TextoAjustadoCartao = { linhas: [limpo], px: pxMax };
  const piso = Math.min(pxMin, pxMax);

  for (let px = pxMax; px >= piso; px -= passo) {
    ctx.font = fonteCartao(peso, px);
    const linhas = quebrarLinhasCartao(ctx, limpo, larguraMax, maxLinhas);
    melhor = { linhas, px };
    const completo =
      linhas.length > 0 &&
      linhas.every(
        (l) => !l.endsWith("…") && ctx.measureText(l).width <= larguraMax,
      );
    if (completo) return melhor;
  }

  // Garante fonte final alinhada ao tamanho escolhido (último / mínimo).
  ctx.font = fonteCartao(peso, melhor.px);
  return melhor;
}

export interface AreaPainelCartao {
  /** Escala de renderização (geralmente 2). */
  s: number;
  /** Largura total do canvas. */
  W: number;
  /** Altura total do canvas. */
  H: number;
  /** Margem externa (gradiente visível). */
  margemExterna: number;
  /** Padding interno do painel. */
  pad: number;
  /** Área útil de conteúdo (x). */
  x: number;
  /** Área útil de conteúdo (y inicial). */
  y0: number;
  /** Largura útil de conteúdo. */
  util: number;
  /** Y máximo do conteúdo (acima do rodapé). */
  yMaxConteudo: number;
  /** Y da linha de base do rodapé. */
  rodapeY: number;
  cores: CoresCartaoVisual;
}

/**
 * Pinta gradiente de fundo + painel central com sombra suave.
 * Devolve as medidas da área útil de conteúdo.
 */
export function iniciarCartaoVisual(
  ctx: Ctx,
  tema: TemaCartaoVisual,
  W: number,
  H: number,
  s: number,
): AreaPainelCartao {
  const cores = CORES_CARTAO_VISUAL[tema];
  if (typeof ctx.createLinearGradient === "function") {
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, cores.gradiente0);
    grad.addColorStop(1, cores.gradiente1);
    ctx.fillStyle = grad;
  } else {
    ctx.fillStyle = cores.gradiente1;
  }
  ctx.fillRect(0, 0, W, H);

  const margemExterna = Math.round(28 * s);
  const painelX = margemExterna;
  const painelY = margemExterna;
  const painelW = W - margemExterna * 2;
  const painelH = H - margemExterna * 2;
  const raio = Math.round(18 * s);

  // Sombra discreta (ignorada em mocks sem save/restore)
  const temSombra =
    typeof ctx.save === "function" && typeof ctx.restore === "function";
  if (temSombra) {
    ctx.save();
    ctx.shadowColor = cores.sombra;
    ctx.shadowBlur = Math.round(20 * s);
    ctx.shadowOffsetY = Math.round(5 * s);
  }
  arredondarRetangulo(ctx, painelX, painelY, painelW, painelH, raio);
  ctx.fillStyle = cores.painel;
  ctx.fill();
  if (temSombra) ctx.restore();

  // Contorno fino
  arredondarRetangulo(ctx, painelX, painelY, painelW, painelH, raio);
  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = Math.max(1, Math.round(s * 0.7));
  ctx.stroke();

  // Padding generoso: mais respiro interno sem esmagar o conteúdo útil.
  const pad = Math.round(48 * s);
  const x = painelX + pad;
  const y0 = painelY + pad;
  const util = painelW - pad * 2;
  const rodapeY = painelY + painelH - Math.round(32 * s);
  const yMaxConteudo = rodapeY - Math.round(28 * s);

  return {
    s,
    W,
    H,
    margemExterna,
    pad,
    x,
    y0,
    util,
    yMaxConteudo,
    rodapeY,
    cores,
  };
}

/** Badge arredondado discreto (categoria / UF). Devolve a largura usada. */
export function desenharBadgeCartao(
  ctx: Ctx,
  texto: string,
  x: number,
  y: number,
  cores: CoresCartaoVisual,
  s: number,
  maxW?: number,
): number {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (!limpo) return 0;
  const padX = Math.round(11 * s);
  const padY = Math.round(5 * s);
  const fontePx = Math.round(12 * s);
  ctx.font = fonteCartao("600", fontePx);
  const label = truncarTextoCartao(
    ctx,
    limpo,
    maxW !== undefined
      ? Math.max(0, maxW - padX * 2)
      : Number.POSITIVE_INFINITY,
  );
  const tw = ctx.measureText(label).width;
  const bw = tw + padX * 2;
  const bh = fontePx + padY * 2;
  arredondarRetangulo(ctx, x, y, bw, bh, Math.round(bh / 2));
  ctx.fillStyle = cores.badgeFundo;
  ctx.fill();
  ctx.fillStyle = cores.badgeTexto;
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + padX, y + bh / 2);
  ctx.textBaseline = "top";
  return bw;
}

/**
 * Cabeçalho: marca à esquerda + badge de categoria à direita.
 * Devolve o Y seguinte ao bloco.
 */
export function desenharCabecalhoCartao(
  ctx: Ctx,
  area: AreaPainelCartao,
  y: number,
  categoria: string,
): number {
  const { x, util, cores, s } = area;
  const marca = "Quantos Carros";
  ctx.font = fonteCartao("700", Math.round(13 * s));
  ctx.fillStyle = cores.acento;
  ctx.textBaseline = "top";
  ctx.fillText(marca, x, y);
  const marcaW = ctx.measureText(marca).width;

  const cat = categoria.replace(/\s+/g, " ").trim();
  if (cat) {
    const gap = Math.round(16 * s);
    const badgeMax = util - marcaW - gap;
    if (badgeMax > Math.round(48 * s)) {
      const padX = Math.round(11 * s);
      ctx.font = fonteCartao("600", Math.round(11 * s));
      const label = truncarTextoCartao(ctx, cat, badgeMax - padX * 2);
      const tw = ctx.measureText(label).width;
      const bw = tw + padX * 2;
      desenharBadgeCartao(
        ctx,
        cat,
        x + util - bw,
        y - Math.round(1 * s),
        cores,
        s,
        bw,
      );
    }
  }
  return y + Math.round(40 * s);
}

/** Título com quebra + redução adaptativa de fonte. Devolve Y seguinte. */
export function desenharTituloCartao(
  ctx: Ctx,
  area: AreaPainelCartao,
  y: number,
  titulo: string,
  px = 38,
  maxLinhas = 2,
): number {
  const { x, util, cores, s } = area;
  const tamanhoMax = Math.round(px * s);
  const tamanhoMin = Math.round(Math.max(16, px * 0.62) * s);
  const ajustado = ajustarTextoCartao(ctx, titulo, util, {
    peso: "700",
    pxMax: tamanhoMax,
    pxMin: tamanhoMin,
    maxLinhas,
  });
  ctx.font = fonteCartao("700", ajustado.px);
  ctx.fillStyle = cores.texto;
  ctx.textBaseline = "top";
  const leading = Math.round(ajustado.px * 1.14);
  for (const linha of ajustado.linhas) {
    ctx.fillText(linha, x, y);
    y += leading;
  }
  return y + Math.round(8 * s);
}

/** Subtítulo suave (1–2 linhas). Devolve Y seguinte. */
export function desenharSubtituloCartao(
  ctx: Ctx,
  area: AreaPainelCartao,
  y: number,
  subtitulo: string,
  maxLinhas = 2,
): number {
  const limpo = subtitulo.replace(/\s+/g, " ").trim();
  if (!limpo) return y;
  const { x, util, cores, s } = area;
  const px = Math.round(14 * s);
  ctx.font = fonteCartao("400", px);
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  const linhas = quebrarLinhasCartao(ctx, limpo, util, maxLinhas);
  const leading = Math.round(20 * s);
  for (const linha of linhas) {
    ctx.fillText(linha, x, y);
    y += leading;
  }
  return y + Math.round(16 * s);
}

export interface MetricaVisual {
  rotulo: string;
  valor: string;
  detalhe?: string;
}

/**
 * Número protagonista: rótulo suave + valor bem grande.
 * `tamanhoValor` é o tamanho lógico (sem escala); padrão 68.
 * Devolve Y seguinte.
 */
export function desenharHeroMetrica(
  ctx: Ctx,
  area: AreaPainelCartao,
  y: number,
  metrica: MetricaVisual,
  tamanhoValor = 68,
): number {
  const { x, util, cores, s } = area;
  // Rótulo secundário: peso médio e cor suave — não compete com o número.
  ctx.font = fonteCartao("500", Math.round(12 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  ctx.fillText(truncarTextoCartao(ctx, metrica.rotulo, util), x, y);
  y += Math.round(22 * s);

  const valorPx = Math.round(tamanhoValor * s);
  ctx.font = fonteCartao("700", valorPx);
  ctx.fillStyle = cores.texto;
  const valorLinhas = quebrarLinhasCartao(ctx, metrica.valor, util, 1);
  for (const linha of valorLinhas) {
    ctx.fillText(linha, x, y);
    y += Math.round(valorPx * 1.02);
  }

  if (metrica.detalhe) {
    ctx.font = fonteCartao("400", Math.round(12 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.fillText(truncarTextoCartao(ctx, metrica.detalhe, util), x, y);
    y += Math.round(18 * s);
  }
  return y + Math.round(14 * s);
}

/**
 * Até 3 métricas secundárias em colunas bem espaçadas (sem caixas apertadas).
 * Devolve Y seguinte.
 */
export function desenharMetricasSecundarias(
  ctx: Ctx,
  area: AreaPainelCartao,
  y: number,
  metricas: readonly MetricaVisual[],
): number {
  const validas = metricas
    .filter((m) => m.rotulo.trim() && m.valor.trim())
    .slice(0, 3);
  if (validas.length === 0) return y;

  const { x, util, cores, s } = area;
  // Divisor sutil
  ctx.fillStyle = cores.divisor;
  ctx.fillRect(x, y, util, Math.max(1, Math.round(s * 0.7)));
  y += Math.round(28 * s);

  const n = validas.length;
  const gap = Math.round(36 * s);
  const colW = Math.floor((util - gap * (n - 1)) / n);
  let maxBottom = y;

  for (let i = 0; i < n; i++) {
    const m = validas[i]!;
    const cx = x + i * (colW + gap);
    let cy = y;

    ctx.font = fonteCartao("500", Math.round(11 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textBaseline = "top";
    ctx.fillText(truncarTextoCartao(ctx, m.rotulo, colW), cx, cy);
    cy += Math.round(18 * s);

    ctx.font = fonteCartao("700", Math.round(26 * s));
    ctx.fillStyle = cores.texto;
    const linhas = quebrarLinhasCartao(ctx, m.valor, colW, 2);
    for (const linha of linhas) {
      ctx.fillText(linha, cx, cy);
      cy += Math.round(30 * s);
    }

    if (m.detalhe) {
      ctx.font = fonteCartao("400", Math.round(11 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(truncarTextoCartao(ctx, m.detalhe, colW), cx, cy);
      cy += Math.round(16 * s);
    }
    maxBottom = Math.max(maxBottom, cy);
  }
  return maxBottom + Math.round(12 * s);
}

/**
 * Rodapé editorial: fonte SENATRAN/IBGE (ou RENAVAM) · mês, discretos;
 * site opcional à direita. Reduz a fonte até caber; só então trunca com `…`.
 */
export function desenharRodapeCartao(
  ctx: Ctx,
  area: AreaPainelCartao,
  esquerda: string,
  direita?: string,
): void {
  const { x, util, cores, s, rodapeY } = area;
  const esq = esquerda.replace(/\s+/g, " ").trim();
  const dir = (direita ?? "").replace(/\s+/g, " ").trim();
  if (!esq && !dir) return;

  // Divisor sutil acima do rodapé — separa conteúdo da atribuição.
  const divisorY = rodapeY - Math.round(16 * s);
  ctx.fillStyle = cores.divisor;
  ctx.fillRect(x, divisorY, util, Math.max(1, Math.round(s * 0.7)));

  const pxMax = Math.round(11 * s);
  const pxMin = Math.round(9 * s);
  const gap = Math.round(28 * s);
  let pxUsado = pxMax;
  let esqTxt = esq;
  let dirTxt = dir;

  for (let px = pxMax; px >= pxMin; px -= 1) {
    ctx.font = fonteCartao("400", px);
    pxUsado = px;
    if (dir) {
      const dirMax = util * 0.42;
      dirTxt = truncarTextoCartao(ctx, dir, dirMax);
      const dirW = ctx.measureText(dirTxt).width;
      const esqMax = Math.max(0, util - dirW - gap);
      esqTxt = truncarTextoCartao(ctx, esq, esqMax);
      const cabe =
        !esqTxt.endsWith("…") &&
        !dirTxt.endsWith("…") &&
        ctx.measureText(esqTxt).width + dirW + gap <= util;
      if (cabe || px === pxMin) break;
    } else {
      esqTxt = truncarTextoCartao(ctx, esq, util);
      if (!esqTxt.endsWith("…") || px === pxMin) break;
    }
  }

  ctx.font = fonteCartao("400", pxUsado);
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";

  if (dir) {
    const dirW = ctx.measureText(dirTxt).width;
    ctx.fillText(dirTxt, x + util - dirW, rodapeY);
    ctx.fillText(esqTxt, x, rodapeY);
  } else {
    ctx.fillText(esqTxt, x, rodapeY);
  }
}

/**
 * Rótulo de linha de lista (ranking, exclusivos, favoritas, MM):
 * reduz a fonte antes de truncar com `…`. Alinha ao centro vertical `cy`.
 * Devolve o texto efetivamente desenhado.
 */
export function desenharRotuloListaCartao(
  ctx: Ctx,
  texto: string,
  x: number,
  cy: number,
  larguraMax: number,
  cores: CoresCartaoVisual,
  s: number,
  pxLogico = 14,
): string {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (!limpo || larguraMax <= 0) return "";
  const pxMax = Math.round(pxLogico * s);
  const pxMin = Math.round(Math.max(10, pxLogico * 0.78) * s);
  const ajustado = ajustarTextoCartao(ctx, limpo, larguraMax, {
    peso: "600",
    pxMax,
    pxMin,
    maxLinhas: 1,
    passo: 1,
  });
  const linha = ajustado.linhas[0] ?? "";
  ctx.font = fonteCartao("600", ajustado.px);
  ctx.fillStyle = cores.texto;
  ctx.textBaseline = "middle";
  ctx.fillText(linha, x, cy);
  return linha;
}

/** Barra horizontal arredondada (trilha + preenchimento proporcional). */
export function desenharBarraCartao(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fracao: number,
  cores: CoresCartaoVisual,
  s: number,
  corPreenchimento?: string,
): void {
  const r = Math.round(h / 2);
  arredondarRetangulo(ctx, x, y, w, h, r);
  ctx.fillStyle = cores.barraTrilha;
  ctx.fill();

  const frac = Math.min(1, Math.max(0, fracao));
  const wFill = Math.max(
    frac > 0 ? Math.round(2 * s) : 0,
    Math.round(frac * w),
  );
  if (wFill > 0) {
    arredondarRetangulo(ctx, x, y, wFill, h, r);
    ctx.fillStyle = corPreenchimento ?? cores.barraPreenchimento;
    ctx.fill();
  }
}
