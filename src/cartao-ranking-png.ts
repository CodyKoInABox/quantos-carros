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
import { baixarBlob } from "./exportar-mapa-png";
import {
  desenharBarraCartao,
  desenharCabecalhoCartao,
  desenharRodapeCartao,
  desenharSubtituloCartao,
  desenharTituloCartao,
  fonteCartao,
  iniciarCartaoVisual,
  truncarTextoCartao,
} from "./cartao-visual";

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

  const area = iniciarCartaoVisual(ctx, tema, W, H, s);
  const { x: margem, util, cores } = area;
  const corBarra = COR_BARRA_RANKING[tema];
  const fonte = textoFonteCartaoRanking(dados.mes);
  let y = area.y0;

  y = desenharCabecalhoCartao(ctx, area, y, "Ranking");
  y = desenharTituloCartao(ctx, area, y, dados.titulo, 28, 2);
  y = desenharSubtituloCartao(ctx, area, y, dados.subtitulo, 1);

  if (dados.resumo) {
    ctx.font = fonteCartao("500", Math.round(14 * s));
    ctx.fillStyle = cores.texto;
    ctx.textBaseline = "top";
    ctx.fillText(truncarTextoCartao(ctx, dados.resumo, util), margem, y);
    y += Math.round(28 * s);
  } else {
    y += Math.round(6 * s);
  }

  const rotuloW = Math.round(320 * s);
  const valorW = Math.round(170 * s);
  const barraGap = Math.round(16 * s);
  const barraX = margem + rotuloW + barraGap;
  const barraW = util - rotuloW - valorW - barraGap * 2;
  const barraH = Math.round(14 * s);
  const linhaH = Math.round(46 * s);

  if (dados.itens.length === 0) {
    ctx.font = fonteCartao("400", Math.round(14 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.fillText("Sem municípios neste recorte", margem, y);
  } else {
    for (const item of dados.itens) {
      const cy = y + linhaH / 2;
      const rotuloBase = `${formatarInteiro(item.posicao)}. ${item.nome}`;
      const rotulo = item.detalhe
        ? `${rotuloBase} (${item.detalhe})`
        : rotuloBase;

      ctx.font = fonteCartao("600", Math.round(15 * s));
      ctx.fillStyle = cores.texto;
      ctx.textBaseline = "middle";
      ctx.fillText(truncarTextoCanvas(ctx, rotulo, rotuloW), margem, cy);

      desenharBarraCartao(
        ctx,
        barraX,
        cy - barraH / 2,
        barraW,
        barraH,
        item.fracao,
        cores,
        s,
        corBarra,
      );

      ctx.font = fonteCartao("600", Math.round(15 * s));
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

  desenharRodapeCartao(ctx, area, fonte);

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
