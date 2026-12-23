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
import { baixarBlob } from "./exportar-mapa-png";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import {
  desenharBarraCartao,
  desenharCabecalhoCartao,
  desenharHeroMetrica,
  desenharMetricasSecundarias,
  desenharRodapeCartao,
  desenharSubtituloCartao,
  fonteCartao,
  iniciarCartaoVisual,
  truncarTextoCartao,
} from "./cartao-visual";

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

  const area = iniciarCartaoVisual(ctx, tema, W, H, s);
  const { x: margem, util, cores } = area;
  const corBarra = COR_BARRA_FAVORITAS[tema];
  let y = area.y0;

  y = desenharCabecalhoCartao(ctx, area, y, "Favoritas");
  // Cabeçalho legado (conta de cidades) permanece legível.
  ctx.font = fonteCartao("700", Math.round(20 * s));
  ctx.fillStyle = cores.texto;
  ctx.textBaseline = "top";
  ctx.fillText(truncarTextoCartao(ctx, dados.cabecalho, util), margem, y);
  y += Math.round(28 * s);

  y = desenharSubtituloCartao(ctx, area, y, dados.subtitulo ?? "", 1);

  const [hero, ...secundarias] = dados.kpis;
  y = desenharHeroMetrica(
    ctx,
    area,
    y,
    {
      rotulo: hero!.rotulo,
      valor: hero!.valor,
      detalhe: hero!.detalhe,
    },
    40,
  );
  y = desenharMetricasSecundarias(
    ctx,
    area,
    y,
    secundarias.map((k) => ({
      rotulo: k.rotulo,
      valor: k.valor,
      detalhe: k.detalhe,
    })),
  );
  y += Math.round(4 * s);

  const rotuloW = Math.round(280 * s);
  const valorW = Math.round(230 * s);
  const barraGap = Math.round(12 * s);
  const barraX = margem + rotuloW + barraGap;
  const barraW = util - rotuloW - valorW - barraGap * 2;
  const barraH = Math.round(10 * s);
  const linhaH = Math.round(28 * s);

  for (const item of dados.itens) {
    const cy = y + linhaH / 2;
    const rotulo = `${formatarInteiro(item.posicao)}. ${item.nome} (${item.uf})`;

    ctx.font = fonteCartao("600", Math.round(13 * s));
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

    ctx.font = fonteCartao("600", Math.round(12 * s));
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
    ctx.font = fonteCartao("500", Math.round(12 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textBaseline = "top";
    const nota =
      dados.outras === 1
        ? "+1 outra"
        : `+${formatarInteiro(dados.outras)} outras`;
    ctx.fillText(nota, margem, y);
  }

  desenharRodapeCartao(ctx, area, dados.fonte);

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
