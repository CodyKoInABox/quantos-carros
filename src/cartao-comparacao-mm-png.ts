/**
 * Cartão PNG 1200×630 comparativo (2 ou 3 itens) para as abas Marcas e
 * Modelos do Comparador. Reaproveita paleta, tipografia, escala 2× e helpers
 * de `cartao-resumo-png.ts`, `cartao-comparacao-png.ts` e `cartao-mm-png.ts`.
 */

import {
  CORES_SERIE_COMPARACAO,
  partesArquivoComparacao,
  tituloComparacao,
} from "./cartao-comparacao-png";
import { proporcaoBarraTop, textoFonteCartaoMM } from "./cartao-mm-png";
import { canvasParaBlobPng, copiarCanvasPngOuBaixar } from "./cartao-clipboard";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  nomeArquivoCartao,
  truncarTextoCanvas,
  type ResultadoCartaoPagina,
  type TemaExportacao,
} from "./cartao-resumo-png";
import {
  dadosDoItem,
  montarGeo,
  resolverItens,
  topEstados,
  totaisMarcaComModelo,
  type ItemMM,
} from "./comparar-mm";
import { abaComparar, lerItensComparar, type AbaMM } from "./comparar-mm-rotas";
import type { Dados } from "./dados";
import { lerComModeloDoHash } from "./dados-mm";
import { baixarBlob, CORES_EXPORTACAO } from "./exportar-mapa-png";
import { formatarInteiro, formatarMes } from "./format";
import { carregarIndice, carregarMarca, type IndiceMM } from "./mm";
import type { Geografia } from "./mm-geo";
import { pct } from "./municipio-mm";

const ROTULO_ESCOPO: Record<AbaMM, string> = {
  marcas: "Marcas",
  modelos: "Modelos",
};

export interface ItemCartaoComparacaoMM {
  /** Nome completo no card (ex.: "Volkswagen", "Volkswagen Gol"). */
  nome: string;
  /** Rótulo curto à esquerda da barra. */
  nomeCurto: string;
  /** Linha sob o nome (ex. marca pai nos modelos). */
  subtitulo: string;
  /** Cor da série no Comparador. */
  cor: string;
  frotaTotal: number;
  /** Participação nacional já formatada (`12,3%`). */
  participacao: string;
  /** Posição no ranking (1 = mais comum). */
  posicao: number;
  /** UF líder, se disponível. */
  ufLider: string | null;
  /** Parte do nome do arquivo (slugável). */
  parteArquivo: string;
}

export interface DadosCartaoComparacaoMM {
  titulo: string;
  escopo: AbaMM;
  itens: readonly ItemCartaoComparacaoMM[];
  fonte: string;
  /** Partes do nome: `comparacao`, `marcas`|`modelos`, item, `vs`, item… */
  partesArquivo: readonly string[];
}

export interface OpcoesMontagemComparacaoMM {
  geo?: Geografia;
  /** UF líder por item (mesmo índice); `null` se desconhecida. */
  ufsLider?: readonly (string | null)[];
  /**
   * Na aba marcas, totais sem `"Sem modelo informado"` (`?com_modelo=1`).
   */
  comModelo?: boolean;
}

/** Monta as partes do arquivo: comparacao-marcas-a-vs-b[-vs-c][-com-modelo]. */
export function partesArquivoComparacaoMM(
  aba: AbaMM,
  partesItens: readonly string[],
  opcoes: { comModelo?: boolean } = {},
): string[] {
  const base = partesArquivoComparacao(partesItens);
  // ["comparacao", a, "vs", b, ...] → ["comparacao", aba, a, "vs", b, ...]
  const partes = [base[0]!, aba, ...base.slice(1)];
  if (aba === "marcas" && opcoes.comModelo) partes.push("com-modelo");
  return partes;
}

/** Texto `#N` da posição no ranking. */
export function textoPosicaoRanking(posicao: number): string {
  return `#${formatarInteiro(posicao)}`;
}

/** Parte de arquivo a partir da chave da URL (`volkswagen` ou `volkswagen/gol`). */
export function parteArquivoDaChave(chave: string): string {
  return chave.replace(/\//g, "-");
}

function frotaBrasilRef(indice: IndiceMM, geo: Geografia): number {
  const fonte = indice.fonte.total_municipios;
  if (fonte > 0) return fonte;
  return geo.frota.reduce((a, b) => a + b, 0);
}

function nomeCurtoItem(aba: AbaMM, item: ItemMM): string {
  if (aba === "marcas") return item.nome;
  // Modelo: só o nome do modelo (sem a marca) para caber na barra.
  const prefixo = item.marcaNome + " ";
  if (item.nome.startsWith(prefixo)) return item.nome.slice(prefixo.length);
  return item.nome;
}

function subtituloItem(aba: AbaMM, item: ItemMM): string {
  if (aba === "modelos") return item.marcaNome;
  return "";
}

/** Montagem pura (sem I/O) do cartão comparativo Marcas/Modelos. */
export function montarDadosCartaoComparacaoMM(
  dados: Dados,
  indice: IndiceMM,
  aba: AbaMM,
  chaves: readonly string[],
  opcoes: OpcoesMontagemComparacaoMM = {},
): DadosCartaoComparacaoMM | null {
  const itensResolvidos = resolverItens(indice, aba, chaves);
  if (itensResolvidos.length < 2) return null;

  const geo = opcoes.geo ?? montarGeo(dados);
  const frotaBr = frotaBrasilRef(indice, geo);
  const ufs = opcoes.ufsLider ?? [];
  const comModelo = aba === "marcas" && !!opcoes.comModelo;

  const itens: ItemCartaoComparacaoMM[] = itensResolvidos.map((item, i) => {
    const total = comModelo
      ? totaisMarcaComModelo(indice, item.marca).total
      : item.total;
    return {
      nome: item.nome,
      nomeCurto: nomeCurtoItem(aba, item),
      subtitulo: subtituloItem(aba, item),
      cor: CORES_SERIE_COMPARACAO[i % CORES_SERIE_COMPARACAO.length]!,
      frotaTotal: total,
      participacao: pct(total, frotaBr),
      posicao: item.posicao,
      ufLider: ufs[i] ?? null,
      parteArquivo: parteArquivoDaChave(item.chave),
    };
  });

  return {
    titulo: tituloComparacao(itens.map((it) => it.nome)),
    escopo: aba,
    itens,
    fonte: textoFonteCartaoMM(formatarMes(indice.mes)),
    partesArquivo: partesArquivoComparacaoMM(
      aba,
      itens.map((it) => it.parteArquivo),
      { comModelo },
    ),
  };
}

async function ufsLiderDosItens(
  dados: Dados,
  indice: IndiceMM,
  itens: readonly ItemMM[],
  comModelo = false,
): Promise<(string | null)[]> {
  try {
    const geo = montarGeo(dados);
    const anoRef = Number(indice.mes.slice(0, 4));
    const arquivos = await Promise.all(
      itens.map((i) => carregarMarca(indice, i.marca)),
    );
    const opcoes = comModelo ? { comModelo: true as const, indice } : {};
    return itens.map((it, i) => {
      const d = dadosDoItem(it, arquivos[i]!, anoRef, opcoes);
      const top = topEstados(geo, d, dados.meta.ufs, 1);
      return top[0]?.uf ?? null;
    });
  } catch {
    return itens.map(() => null);
  }
}

/**
 * Monta o cartão da rota atual do comparador Marcas/Modelos (≥ 2 itens).
 * Devolve `null` se a aba não for marcas/modelos ou houver menos de 2 itens.
 */
export async function montarDadosCartaoComparacaoMMDaPagina(
  dados: Dados,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): Promise<DadosCartaoComparacaoMM | null> {
  const aba = abaComparar(hash);
  if (aba !== "marcas" && aba !== "modelos") return null;
  const indice = await carregarIndice();
  const chaves = lerItensComparar(hash, aba);
  const itens = resolverItens(indice, aba, chaves);
  if (itens.length < 2) return null;
  const comModelo = aba === "marcas" && lerComModeloDoHash(hash);
  const ufsLider = await ufsLiderDosItens(dados, indice, itens, comModelo);
  return montarDadosCartaoComparacaoMM(dados, indice, aba, chaves, {
    ufsLider,
    comModelo,
  });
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

/**
 * Desenha o cartão comparativo MM (1200×630 lógicos × escala 2×).
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function renderizarCartaoComparacaoMMCanvas(
  canvas: HTMLCanvasElement | null,
  dados: DadosCartaoComparacaoMM,
  tema: TemaExportacao,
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
  const margem = Math.round(36 * s);
  const util = W - margem * 2;
  const n = dados.itens.length;
  const fundoCard = tema === "escuro" ? "#1e293b" : "#f6f8fa";
  const fundoBarra = tema === "escuro" ? "#334155" : "#eaeef2";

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
  ctx.fillText("Quantos Carros · Comparação", margem, y);
  y += Math.round(22 * s);

  // Título
  const tituloPx = n >= 3 ? Math.round(26 * s) : Math.round(30 * s);
  ctx.font = fonteUi("700", tituloPx);
  ctx.fillStyle = cores.texto;
  ctx.fillText(truncarTextoCanvas(ctx, dados.titulo, util), margem, y);
  y += Math.round(n >= 3 ? 34 * s : 38 * s);

  // Escopo
  ctx.font = fonteUi("400", Math.round(15 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.fillText(ROTULO_ESCOPO[dados.escopo], margem, y);
  y += Math.round(26 * s);

  // Cards lado a lado
  const gap = Math.round(12 * s);
  const cardW = Math.floor((util - gap * (n - 1)) / n);
  const cardH = Math.round(178 * s);
  const cardY = y;
  const faixa = Math.round(6 * s);
  const pad = Math.round(12 * s);

  for (let i = 0; i < n; i++) {
    const item = dados.itens[i]!;
    const x = margem + i * (cardW + gap);

    arredondarRet(ctx, x, cardY, cardW, cardH, Math.round(10 * s));
    ctx.fillStyle = fundoCard;
    ctx.fill();
    ctx.strokeStyle = cores.borda;
    ctx.lineWidth = Math.max(1, Math.round(s * 0.75));
    ctx.stroke();

    // Indicador de cor da série no topo
    ctx.save();
    arredondarRet(
      ctx,
      x,
      cardY,
      cardW,
      faixa + Math.round(4 * s),
      Math.round(10 * s),
    );
    ctx.clip();
    ctx.fillStyle = item.cor;
    ctx.fillRect(x, cardY, cardW, faixa);
    ctx.restore();
    ctx.fillStyle = item.cor;
    ctx.fillRect(x, cardY + faixa - 1, cardW, Math.round(2 * s));

    let cy = cardY + faixa + Math.round(10 * s);
    const largTxt = cardW - pad * 2;

    ctx.font = fonteUi("700", Math.round(15 * s));
    ctx.fillStyle = cores.texto;
    ctx.textBaseline = "top";
    ctx.fillText(truncarTextoCanvas(ctx, item.nome, largTxt), x + pad, cy);
    cy += Math.round(20 * s);

    if (item.subtitulo) {
      ctx.font = fonteUi("400", Math.round(11 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(
        truncarTextoCanvas(ctx, item.subtitulo, largTxt),
        x + pad,
        cy,
      );
      cy += Math.round(16 * s);
    } else {
      cy += Math.round(4 * s);
    }

    const posTxt = textoPosicaoRanking(item.posicao);
    const rankingValor = item.ufLider
      ? `${posTxt} · UF líder ${item.ufLider}`
      : posTxt;

    const linhasKpi: { rotulo: string; valor: string }[] = [
      { rotulo: "Frota no Brasil", valor: formatarInteiro(item.frotaTotal) },
      { rotulo: "Participação nacional", valor: item.participacao },
      { rotulo: "Posição no ranking", valor: rankingValor },
    ];

    for (const linha of linhasKpi) {
      ctx.font = fonteUi("500", Math.round(10 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(truncarTextoCanvas(ctx, linha.rotulo, largTxt), x + pad, cy);
      cy += Math.round(13 * s);
      ctx.font = fonteUi("700", Math.round(14 * s));
      ctx.fillStyle = cores.texto;
      ctx.fillText(truncarTextoCanvas(ctx, linha.valor, largTxt), x + pad, cy);
      cy += Math.round(20 * s);
    }
  }
  y = cardY + cardH + Math.round(18 * s);

  // Barras proporcionais da frota
  ctx.font = fonteUi("600", Math.round(14 * s));
  ctx.fillStyle = cores.texto;
  ctx.textBaseline = "top";
  ctx.fillText("Frota no Brasil", margem, y);
  y += Math.round(22 * s);

  const rotuloW = Math.round(n >= 3 ? 150 * s : 180 * s);
  const valorW = Math.round(n >= 3 ? 200 * s : 220 * s);
  const barraGap = Math.round(10 * s);
  const barraX = margem + rotuloW + barraGap;
  const barraW = util - rotuloW - valorW - barraGap * 2;
  const barraH = Math.round(16 * s);
  const linhaH = Math.round(n >= 3 ? 28 * s : 32 * s);
  const maxFrota = Math.max(0, ...dados.itens.map((it) => it.frotaTotal));
  const somaFrota = dados.itens.reduce((a, it) => a + it.frotaTotal, 0);

  for (const item of dados.itens) {
    const cy = y + barraH / 2;

    ctx.font = fonteUi("600", Math.round(12 * s));
    ctx.fillStyle = cores.texto;
    ctx.textBaseline = "middle";
    ctx.fillText(truncarTextoCanvas(ctx, item.nomeCurto, rotuloW), margem, cy);

    arredondarRet(ctx, barraX, y, barraW, barraH, Math.round(5 * s));
    ctx.fillStyle = fundoBarra;
    ctx.fill();

    const frac = proporcaoBarraTop(item.frotaTotal, maxFrota);
    const wFill = Math.max(
      frac > 0 ? Math.round(2 * s) : 0,
      Math.round(frac * barraW),
    );
    if (wFill > 0) {
      arredondarRet(ctx, barraX, y, wFill, barraH, Math.round(5 * s));
      ctx.fillStyle = item.cor;
      ctx.fill();
    }

    const pctEntre =
      somaFrota > 0 ? pct(item.frotaTotal, somaFrota) : item.participacao;
    const textoValor = `${formatarInteiro(item.frotaTotal)} · ${pctEntre}`;
    ctx.font = fonteUi("500", Math.round(12 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textAlign = "right";
    ctx.fillText(
      truncarTextoCanvas(ctx, textoValor, valorW),
      margem + util,
      cy,
    );
    ctx.textAlign = "left";
    ctx.textBaseline = "top";

    y += linhaH;
  }

  // Rodapé
  const rodapeY = H - margem - Math.round(2 * s);
  ctx.font = fonteUi("400", Math.round(11 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";
  ctx.fillText(truncarTextoCanvas(ctx, dados.fonte, util), margem, rodapeY);

  return out;
}

/** Renderiza e dispara o download do PNG comparativo MM. */
export async function baixarCartaoComparacaoMMPng(
  dados: DadosCartaoComparacaoMM,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = renderizarCartaoComparacaoMMCanvas(null, dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  const nome = nomeArquivoCartao(...dados.partesArquivo);
  baixarBlob(blob, nome, doc);
  return nome;
}

/** Renderiza e copia o PNG comparativo MM (fallback: download). */
export async function copiarCartaoComparacaoMMPng(
  dados: DadosCartaoComparacaoMM,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = renderizarCartaoComparacaoMMCanvas(null, dados, tema);
  const nome = nomeArquivoCartao(...dados.partesArquivo);
  const resultado = await copiarCanvasPngOuBaixar(canvas, nome, doc);
  return { nome, resultado };
}

/**
 * Se a rota for comparador Marcas/Modelos com ≥ 2 itens, baixa o PNG e
 * devolve o nome do arquivo; senão devolve `null`.
 */
export async function tentarBaixarCartaoComparacaoMM(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<string | null> {
  const modelo = await montarDadosCartaoComparacaoMMDaPagina(dados, hash);
  if (!modelo) return null;
  return baixarCartaoComparacaoMMPng(modelo, tema, doc);
}

/**
 * Se a rota for comparador Marcas/Modelos com ≥ 2 itens, copia o PNG (ou
 * baixa) e devolve o resultado; senão devolve `null`.
 */
export async function tentarCopiarCartaoComparacaoMM(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<ResultadoCartaoPagina | null> {
  const modelo = await montarDadosCartaoComparacaoMMDaPagina(dados, hash);
  if (!modelo) return null;
  return copiarCartaoComparacaoMMPng(modelo, tema, doc);
}
