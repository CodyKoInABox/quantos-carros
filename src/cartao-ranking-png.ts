/**
 * Cartão PNG 1200×630 compartilhável para rankings (municípios, estados e
 * Marcas/Modelos). Mesma paleta light/dark, tipografia, escala 2× e exportação
 * blob/clipboard dos demais cartões. Dados e cache ficam em
 * `cartao-ranking-dados.ts` (reexportados daqui).
 */

import {
  canvasParaBlobPng,
  copiarCanvasPngOuBaixar,
  type ResultadoCopiaCartao,
} from "./cartao-clipboard";
import {
  lerCacheCartaoRanking,
  ehRotaCartaoRanking,
  textoFonteCartaoRanking,
  type DadosCartaoRanking,
} from "./cartao-ranking-dados";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  truncarTextoCanvas,
  type ResultadoCartaoPagina,
  type TemaExportacao,
} from "./cartao-resumo-png";
import type { Dados } from "./dados";
import { formatarInteiro } from "./format";
import { baixarBlob, CORES_EXPORTACAO } from "./exportar-mapa-png";

export type { TemaExportacao, ResultadoCartaoPagina, ResultadoCopiaCartao };

export {
  atualizarCacheCartaoRanking,
  ehRotaCartaoRanking,
  lerCacheCartaoRanking,
  limparCacheCartaoRanking,
  montarDadosCartaoRankingEstados,
  montarDadosCartaoRankingMM,
  montarDadosCartaoRankingMunicipios,
  nomeArquivoCartaoRanking,
  partesArquivoCartaoRankingEstados,
  partesArquivoCartaoRankingMM,
  partesArquivoCartaoRankingMunicipios,
  resumoCartaoRankingEstados,
  resumoCartaoRankingMM,
  resumoCartaoRankingMunicipios,
  subtituloCartaoRankingEstados,
  subtituloCartaoRankingMM,
  subtituloCartaoRankingMunicipios,
  textoFonteCartaoRanking,
  tituloCartaoRankingEstados,
  tituloCartaoRankingMM,
  tituloCartaoRankingMunicipios,
} from "./cartao-ranking-dados";
export type {
  CacheCartaoRanking,
  DadosCartaoRanking,
  ItemCartaoRanking,
  OpcoesCartaoRankingEstados,
  OpcoesCartaoRankingMM,
  OpcoesCartaoRankingMunicipios,
} from "./cartao-ranking-dados";

/** Cor da barra proporcional (alinhada ao azul do site / Top 5 MM). */
export const COR_BARRA_RANKING: Record<TemaExportacao, string> = {
  claro: "#1f6feb",
  escuro: "#58a6ff",
};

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

/**
 * Desenha o cartão de ranking (1200×630 lógicos × escala 2×).
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function desenharCartaoRanking(
  dados: DadosCartaoRanking,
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
  const corBarra = COR_BARRA_RANKING[tema];
  const fundoBarra = tema === "escuro" ? "#334155" : "#eaeef2";
  const margem = Math.round(40 * s);
  const util = W - margem * 2;
  const fonte = textoFonteCartaoRanking(dados.mes);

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

  // Selo
  ctx.font = fonteUi("600", Math.round(13 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  ctx.fillText("Quantos Carros · Ranking", margem, y);
  y += Math.round(22 * s);

  // Título
  ctx.font = fonteUi("700", Math.round(30 * s));
  ctx.fillStyle = cores.texto;
  ctx.fillText(truncarTextoCanvas(ctx, dados.titulo, util), margem, y);
  y += Math.round(38 * s);

  // Subtítulo
  ctx.font = fonteUi("400", Math.round(15 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.fillText(truncarTextoCanvas(ctx, dados.subtitulo, util), margem, y);
  y += Math.round(28 * s);

  // Resumo do recorte
  if (dados.resumo) {
    ctx.font = fonteUi("500", Math.round(14 * s));
    ctx.fillStyle = cores.texto;
    ctx.fillText(truncarTextoCanvas(ctx, dados.resumo, util), margem, y);
    y += Math.round(30 * s);
  }

  // Barras (top 5)
  const rotuloW = Math.round(340 * s);
  const valorW = Math.round(180 * s);
  const barraGap = Math.round(14 * s);
  const barraX = margem + rotuloW + barraGap;
  const barraW = util - rotuloW - valorW - barraGap * 2;
  const barraH = Math.round(18 * s);
  const linhaH = Math.round(44 * s);

  if (dados.itens.length === 0) {
    ctx.font = fonteUi("400", Math.round(14 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.fillText("Sem municípios neste recorte", margem, y);
  } else {
    for (const item of dados.itens) {
      const cy = y + barraH / 2;
      const rotuloBase = `${formatarInteiro(item.posicao)}. ${item.nome}`;
      const rotulo = item.detalhe
        ? `${rotuloBase} (${item.detalhe})`
        : rotuloBase;

      ctx.font = fonteUi("600", Math.round(15 * s));
      ctx.fillStyle = cores.texto;
      ctx.textBaseline = "middle";
      ctx.fillText(truncarTextoCanvas(ctx, rotulo, rotuloW), margem, cy);

      arredondarRet(ctx, barraX, y, barraW, barraH, Math.round(6 * s));
      ctx.fillStyle = fundoBarra;
      ctx.fill();

      const frac = Math.min(1, Math.max(0, item.fracao));
      const wFill = Math.max(
        frac > 0 ? Math.round(2 * s) : 0,
        Math.round(frac * barraW),
      );
      if (wFill > 0) {
        arredondarRet(ctx, barraX, y, wFill, barraH, Math.round(6 * s));
        ctx.fillStyle = corBarra;
        ctx.fill();
      }

      ctx.font = fonteUi("600", Math.round(15 * s));
      ctx.fillStyle = cores.texto;
      ctx.textAlign = "right";
      ctx.fillText(
        truncarTextoCanvas(ctx, item.valorTexto, valorW),
        margem + util,
        cy,
      );
      ctx.textAlign = "left";
      ctx.textBaseline = "top";

      y += linhaH;
    }
  }

  // Rodapé
  const rodapeY = H - margem - Math.round(2 * s);
  ctx.font = fonteUi("400", Math.round(12 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";
  ctx.fillText(truncarTextoCanvas(ctx, fonte, util), margem, rodapeY);

  return out;
}

/** Renderiza e dispara o download do PNG. Devolve o nome do arquivo. */
export async function baixarCartaoRanking(
  dados: DadosCartaoRanking,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = desenharCartaoRanking(dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  baixarBlob(blob, dados.arquivo, doc);
  return dados.arquivo;
}

/** Renderiza e copia o PNG (com fallback para download). */
export async function copiarCartaoRanking(
  dados: DadosCartaoRanking,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = desenharCartaoRanking(dados, tema);
  const resultado = await copiarCanvasPngOuBaixar(canvas, dados.arquivo, doc);
  return { nome: dados.arquivo, resultado };
}

/** Monta a partir do cache da página (municípios, estados ou MM). */
export function montarDadosCartaoRankingDaPagina(
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): DadosCartaoRanking | null {
  if (!ehRotaCartaoRanking(hash)) return null;
  return lerCacheCartaoRanking()?.dados ?? null;
}

/**
 * Se a rota for um ranking com cache, baixa o PNG; senão `null`.
 */
export async function tentarBaixarCartaoRanking(
  _dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<string | null> {
  const modelo = montarDadosCartaoRankingDaPagina(hash);
  if (!modelo) return null;
  return baixarCartaoRanking(modelo, tema, doc);
}

/**
 * Se a rota for um ranking com cache, copia o PNG; senão `null`.
 */
export async function tentarCopiarCartaoRanking(
  _dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<ResultadoCartaoPagina | null> {
  const modelo = montarDadosCartaoRankingDaPagina(hash);
  if (!modelo) return null;
  return copiarCartaoRanking(modelo, tema, doc);
}
