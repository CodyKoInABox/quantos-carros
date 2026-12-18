/**
 * Cartão PNG 1200×630 das cidades favoritas (painel da busca).
 * KPIs combinados + lista ordenada por frota (top 8); reaproveita paleta
 * claro/escuro, tipografia, escala 2× e helpers dos demais cartões.
 */

import {
  canvasParaBlobPng,
  copiarCanvasPngOuBaixar,
  type ResultadoCopiaCartao,
} from "./cartao-clipboard";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  nomeArquivoCartao,
  textoFonteCartao,
  truncarTextoCanvas,
  type KpiCartao,
  type ResultadoCartaoPagina,
  type TemaExportacao,
} from "./cartao-resumo-png";
import type { ItemResumoFavorita } from "./copiar-resumo";
import { baixarBlob, CORES_EXPORTACAO } from "./exportar-mapa-png";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";

export type { TemaExportacao, ResultadoCartaoPagina, ResultadoCopiaCartao };

/** Cor da barra proporcional (alinhada ao azul do ranking / site). */
export const COR_BARRA_FAVORITAS: Record<TemaExportacao, string> = {
  claro: "#1f6feb",
  escuro: "#58a6ff",
};

/** Máximo de cidades desenhadas com barra (o restante vira “+X outras”). */
export const TOP_N_FAVORITAS = 8;

/** Um item da lista (até {@link TOP_N_FAVORITAS}) no cartão. */
export interface ItemCartaoFavoritas {
  posicao: number;
  nome: string;
  uf: string;
  frota: number;
  frotaTexto: string;
  /** Taxa formatada sem sufixo; `null` se não houver população. */
  porMilTexto: string | null;
  /** Proporção da barra horizontal, entre `0` e `1`. */
  fracao: number;
}

/** Modelo puro do cartão de cidades favoritas. */
export interface DadosCartaoFavoritas {
  /** Ex.: `Quantos Carros · Cidades favoritas (3 cidades)`. */
  cabecalho: string;
  /** Ex.: `outubro de 2026`. */
  subtitulo: string;
  kpis: readonly [KpiCartao, KpiCartao, KpiCartao];
  itens: readonly ItemCartaoFavoritas[];
  /** Quantidade além do top 8 (`0` = sem nota “+X outras”). */
  outras: number;
  fonte: string;
  arquivo: string;
}

/** Rótulo de contagem: `1 cidade` / `N cidades`. */
export function rotuloContagemFavoritas(n: number): string {
  return n === 1 ? "1 cidade" : `${formatarInteiro(n)} cidades`;
}

/** Cabeçalho do cartão com a contagem. */
export function cabecalhoCartaoFavoritas(n: number): string {
  return `Quantos Carros · Cidades favoritas (${rotuloContagemFavoritas(n)})`;
}

/**
 * Nome do PNG: `quantos-carros-favoritas.png`
 * (competência fica no rodapé, como nos demais cartões).
 */
export function nomeArquivoCartaoFavoritasPng(): string {
  return nomeArquivoCartao("favoritas");
}

/** Totais combinados (frota, população e taxa) das favoritas. */
export function totaisCombinadosFavoritas(
  cidades: readonly ItemResumoFavorita[],
): { frota: number; populacao: number; porMil: number | null } {
  let frota = 0;
  let populacao = 0;
  for (const c of cidades) {
    frota += c.total;
    const pop = c.populacao && c.populacao > 0 ? c.populacao : 0;
    if (pop > 0) populacao += pop;
  }
  const porMil = populacao > 0 ? (frota / populacao) * 1000 : null;
  return { frota, populacao, porMil };
}

/**
 * Prepara o modelo puro do cartão.
 * Ordena por frota (desc); top 8 com barras; `null` se não houver cidades.
 */
export function prepararCartaoFavoritasPng(
  cidades: readonly ItemResumoFavorita[],
  mes: string,
): DadosCartaoFavoritas | null {
  if (cidades.length === 0) return null;

  const ordenadas = cidades
    .slice()
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"));
  const top = ordenadas.slice(0, TOP_N_FAVORITAS);
  const max = Math.max(0, ...top.map((c) => c.total));
  const itens: ItemCartaoFavoritas[] = top.map((c, i) => {
    const frota = c.total;
    const fracao = max > 0 ? Math.min(1, Math.max(0, frota / max)) : 0;
    const porMil =
      c.porMil != null
        ? c.porMil
        : c.populacao && c.populacao > 0
          ? (c.total / c.populacao) * 1000
          : null;
    return {
      posicao: i + 1,
      nome: c.nome,
      uf: c.uf,
      frota,
      frotaTexto: formatarInteiro(frota),
      porMilTexto: porMil != null ? formatarPorMil(porMil) : null,
      fracao,
    };
  });

  const totais = totaisCombinadosFavoritas(cidades);
  const mesFmt = (() => {
    const m = mes.trim();
    if (!m) return "";
    try {
      return formatarMes(m);
    } catch {
      return m;
    }
  })();

  const kpis: [KpiCartao, KpiCartao, KpiCartao] = [
    {
      rotulo: "Frota combinada",
      valor: formatarInteiro(totais.frota),
      detalhe: "veículos",
    },
    {
      rotulo: "População combinada",
      valor: totais.populacao > 0 ? formatarInteiro(totais.populacao) : "–",
      detalhe: totais.populacao > 0 ? "habitantes" : "sem dados",
    },
    {
      rotulo: "Veículos / 1.000 hab.",
      valor: totais.porMil != null ? formatarPorMil(totais.porMil) : "–",
      detalhe: totais.porMil != null ? "combinado" : "sem população",
    },
  ];

  return {
    cabecalho: cabecalhoCartaoFavoritas(cidades.length),
    subtitulo: mesFmt,
    kpis,
    itens,
    outras: Math.max(0, ordenadas.length - TOP_N_FAVORITAS),
    fonte: textoFonteCartao(mesFmt),
    arquivo: nomeArquivoCartaoFavoritasPng(),
  };
}

type Ctx = CanvasRenderingContext2D;

function fonteUi(peso: string, px: number): string {
  return `${peso} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
}

function arredondarRet(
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

function textoValorItem(item: ItemCartaoFavoritas): string {
  if (item.porMilTexto) return `${item.frotaTexto} · ${item.porMilTexto}/1.000`;
  return item.frotaTexto;
}

/**
 * Desenha o cartão de favoritas (1200×630 lógicos × escala 2×).
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function desenharCartaoFavoritas(
  dados: DadosCartaoFavoritas,
  tema: TemaExportacao,
  canvas: HTMLCanvasElement | null = null,
): HTMLCanvasElement {
  const s = ESCALA_CARTAO;
  const W = LARGURA_CARTAO * s;
  const H = ALTURA_CARTAO * s;
  const out = canvas ?? document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

  const cores = CORES_EXPORTACAO[tema];
  const corBarra = COR_BARRA_FAVORITAS[tema];
  const fundoCard = tema === "escuro" ? "#1e293b" : "#f6f8fa";
  const fundoBarra = tema === "escuro" ? "#334155" : "#eaeef2";
  const margem = Math.round(36 * s);
  const util = W - margem * 2;

  ctx.fillStyle = cores.fundo;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = Math.max(1, Math.round(s));
  ctx.strokeRect(
    Math.round(12 * s) + 0.5,
    Math.round(12 * s) + 0.5,
    W - Math.round(24 * s),
    H - Math.round(24 * s),
  );

  let y = margem;

  // Cabeçalho
  ctx.font = fonteUi("700", Math.round(22 * s));
  ctx.fillStyle = cores.texto;
  ctx.textBaseline = "top";
  ctx.fillText(truncarTextoCanvas(ctx, dados.cabecalho, util), margem, y);
  y += Math.round(30 * s);

  if (dados.subtitulo) {
    ctx.font = fonteUi("400", Math.round(14 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.fillText(truncarTextoCanvas(ctx, dados.subtitulo, util), margem, y);
    y += Math.round(24 * s);
  }

  // Grid 3 KPIs
  const gap = Math.round(12 * s);
  const kpiW = Math.floor((util - gap * 2) / 3);
  const kpiH = Math.round(78 * s);
  const kpiY = y;

  for (let i = 0; i < 3; i++) {
    const kpi = dados.kpis[i]!;
    const x = margem + i * (kpiW + gap);
    arredondarRet(ctx, x, kpiY, kpiW, kpiH, Math.round(8 * s));
    ctx.fillStyle = fundoCard;
    ctx.fill();
    ctx.strokeStyle = cores.borda;
    ctx.lineWidth = Math.max(1, Math.round(s * 0.75));
    ctx.stroke();

    const pad = Math.round(12 * s);
    ctx.font = fonteUi("500", Math.round(11 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textBaseline = "top";
    ctx.fillText(
      truncarTextoCanvas(ctx, kpi.rotulo, kpiW - pad * 2),
      x + pad,
      kpiY + pad,
    );

    ctx.font = fonteUi("700", Math.round(22 * s));
    ctx.fillStyle = cores.texto;
    const valorY = kpiY + Math.round(30 * s);
    ctx.fillText(
      truncarTextoCanvas(ctx, kpi.valor, kpiW - pad * 2),
      x + pad,
      valorY,
    );

    if (kpi.detalhe) {
      ctx.font = fonteUi("400", Math.round(11 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(
        truncarTextoCanvas(ctx, kpi.detalhe, kpiW - pad * 2),
        x + pad,
        valorY + Math.round(26 * s),
      );
    }
  }
  y = kpiY + kpiH + Math.round(18 * s);

  // Lista ordenada por frota
  const rotuloW = Math.round(300 * s);
  const valorW = Math.round(240 * s);
  const barraGap = Math.round(12 * s);
  const barraX = margem + rotuloW + barraGap;
  const barraW = util - rotuloW - valorW - barraGap * 2;
  const barraH = Math.round(12 * s);
  const linhaH = Math.round(32 * s);

  for (const item of dados.itens) {
    const cy = y + barraH / 2;
    const rotulo = `${formatarInteiro(item.posicao)}. ${item.nome} (${item.uf})`;

    ctx.font = fonteUi("600", Math.round(13 * s));
    ctx.fillStyle = cores.texto;
    ctx.textBaseline = "middle";
    ctx.fillText(truncarTextoCanvas(ctx, rotulo, rotuloW), margem, cy);

    arredondarRet(ctx, barraX, y, barraW, barraH, Math.round(5 * s));
    ctx.fillStyle = fundoBarra;
    ctx.fill();

    const frac = Math.min(1, Math.max(0, item.fracao));
    const wFill = Math.max(
      frac > 0 ? Math.round(2 * s) : 0,
      Math.round(frac * barraW),
    );
    if (wFill > 0) {
      arredondarRet(ctx, barraX, y, wFill, barraH, Math.round(5 * s));
      ctx.fillStyle = corBarra;
      ctx.fill();
    }

    ctx.font = fonteUi("600", Math.round(12 * s));
    ctx.fillStyle = cores.texto;
    ctx.textAlign = "right";
    ctx.fillText(
      truncarTextoCanvas(ctx, textoValorItem(item), valorW),
      margem + util,
      cy,
    );
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    y += linhaH;
  }

  if (dados.outras > 0) {
    ctx.font = fonteUi("500", Math.round(12 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textBaseline = "top";
    const nota =
      dados.outras === 1
        ? "+1 outra"
        : `+${formatarInteiro(dados.outras)} outras`;
    ctx.fillText(nota, margem, y);
  }

  // Rodapé
  const rodapeY = H - margem - Math.round(2 * s);
  ctx.font = fonteUi("400", Math.round(11 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";
  ctx.fillText(truncarTextoCanvas(ctx, dados.fonte, util), margem, rodapeY);

  return out;
}

/** Renderiza e dispara o download do PNG. Devolve o nome do arquivo. */
export async function baixarCartaoFavoritasPng(
  dados: DadosCartaoFavoritas,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = desenharCartaoFavoritas(dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  baixarBlob(blob, dados.arquivo, doc);
  return dados.arquivo;
}

/** Renderiza e copia o PNG (com fallback para download). */
export async function copiarCartaoFavoritasPng(
  dados: DadosCartaoFavoritas,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = desenharCartaoFavoritas(dados, tema);
  const resultado = await copiarCanvasPngOuBaixar(canvas, dados.arquivo, doc);
  return { nome: dados.arquivo, resultado };
}
