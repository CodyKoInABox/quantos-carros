/**
 * Cartão PNG 1200×630 para a página `#/destaques` (Brasil, região ou UF).
 * Grid 2×2 com os principais recordes; reaproveita paleta, tipografia, escala 2×
 * e helpers de canvas das outras exportações PNG.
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
  truncarTextoCanvas,
  type ResultadoCartaoPagina,
  type TemaExportacao,
} from "./cartao-resumo-png";
import type { Dados } from "./dados";
import {
  FILTRO_DESTAQUES_PADRAO,
  POP_MINIMA_DESTAQUES,
  ehRotaDestaques,
  lerFiltroDestaques,
  montarDestaques,
  rotuloRecorteDestaques,
  temRecorteDestaques,
  type DestaquesCalculados,
  type FiltroDestaques,
  type RecordeMunicipio,
} from "./destaques";
import {
  baixarBlob,
  CORES_EXPORTACAO,
  periodoCurto,
} from "./exportar-mapa-png";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";

export type { TemaExportacao, ResultadoCartaoPagina, ResultadoCopiaCartao };

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctVar = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/** Um dos 4 blocos do grid 2×2. */
export interface BlocoCartaoDestaques {
  rotulo: string;
  /** Ex.: `São Paulo (SP)`. */
  cidade: string;
  /** Ex.: `9.736.932 veículos` ou `+118,4%`. */
  valor: string;
}

export interface DadosCartaoDestaques {
  titulo: string;
  subtitulo: string;
  blocos: readonly [
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
  ];
  fonte: string;
  filtro: FiltroDestaques;
}

/** Estado da página `#/destaques` para o cartão refletir o que já foi carregado. */
export interface CacheCartaoDestaques {
  filtro: FiltroDestaques;
  destaques: DestaquesCalculados;
  mes: string;
  ufs: Record<string, string>;
}

let cachePagina: CacheCartaoDestaques | null = null;

function filtrosIguais(a: FiltroDestaques, b: FiltroDestaques): boolean {
  return a.uf === b.uf && a.regiao === b.regiao;
}

/** Atualiza o cache após cada render/redesenho de `#/destaques`. */
export function atualizarCacheCartaoDestaques(
  cache: CacheCartaoDestaques,
): void {
  cachePagina = cache;
}

/** Lê o cache (testes / download). */
export function lerCacheCartaoDestaques(): CacheCartaoDestaques | null {
  return cachePagina;
}

/** Limpa o cache (testes). */
export function limparCacheCartaoDestaques(): void {
  cachePagina = null;
}

/** Título do cartão conforme o recorte ativo. */
export function tituloCartaoDestaques(
  filtro: FiltroDestaques,
  ufs: Record<string, string>,
): string {
  if (filtro.uf) return `Destaques — ${ufs[filtro.uf] ?? filtro.uf}`;
  if (filtro.regiao) {
    const rotulo = rotuloRecorteDestaques(filtro, ufs);
    return rotulo ? `Destaques — ${rotulo}` : "Destaques do Brasil";
  }
  return "Destaques do Brasil";
}

/**
 * Subtítulo: mês de referência + nota do recorte (ou piso de população no
 * Brasil inteiro).
 */
export function subtituloCartaoDestaques(
  mesReferencia: string,
  filtro: FiltroDestaques,
  ufs: Record<string, string>,
): string {
  const mes = mesReferencia.trim();
  if (temRecorteDestaques(filtro)) {
    const rotulo = rotuloRecorteDestaques(filtro, ufs) ?? "recorte";
    return `${mes} · Recorte: ${rotulo}`;
  }
  return `${mes} · Municípios ≥ ${formatarInteiro(POP_MINIMA_DESTAQUES)} hab.`;
}

/** Rodapé: `SENATRAN • IBGE • Quantos Carros · out/2026`. */
export function textoFonteCartaoDestaques(mesReferencia: string): string {
  const mes = periodoCurto(mesReferencia);
  return `SENATRAN • IBGE • Quantos Carros${mes ? ` · ${mes}` : ""}`;
}

/**
 * Nome do PNG: `quantos-carros-destaques-brasil.png`,
 * `…-destaques-pr.png`, `…-destaques-regiao-nordeste.png`.
 */
export function nomeArquivoCartaoDestaques(
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  if (filtro.uf) return nomeArquivoCartao("destaques", filtro.uf.toLowerCase());
  if (filtro.regiao)
    return nomeArquivoCartao("destaques", "regiao", filtro.regiao);
  return nomeArquivoCartao("destaques", "brasil");
}

function nomeCidadeUf(r: RecordeMunicipio): string {
  return `${r.nome} (${r.uf})`;
}

function blocoVazio(rotulo: string): BlocoCartaoDestaques {
  return { rotulo, cidade: "–", valor: "–" };
}

function blocoDe(
  rotulo: string,
  r: RecordeMunicipio | null | undefined,
  formatar: (r: RecordeMunicipio) => string,
): BlocoCartaoDestaques {
  if (!r) return blocoVazio(rotulo);
  return { rotulo, cidade: nomeCidadeUf(r), valor: formatar(r) };
}

function fmtFrota(r: RecordeMunicipio): string {
  return `${formatarInteiro(r.valor)} veículos`;
}

function fmtPorMil(r: RecordeMunicipio): string {
  return `${formatarPorMil(r.valor)} / 1.000 hab.`;
}

function fmtPct(r: RecordeMunicipio): string {
  return `${pct1.format(r.valor)}%`;
}

function fmtCrescimento(r: RecordeMunicipio): string {
  return `${pctVar.format(r.valor)}%`;
}

/**
 * Monta até 4 blocos do grid 2×2 a partir dos destaques já calculados.
 * Fallbacks: motos % → motos/mil → menor frota; crescimento → elétricos →
 * menor frota.
 */
export function montarDadosCartaoDestaques(
  titulo: string,
  subtitulo: string,
  d: DestaquesCalculados,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  mesReferencia = "",
): DadosCartaoDestaques {
  const autos = d.autosPorMil[0] ?? d.autosPorMilGeral;

  let bloco3: BlocoCartaoDestaques;
  if (d.motosPct[0]) {
    bloco3 = blocoDe("Maior % de motocicletas", d.motosPct[0], fmtPct);
  } else if (d.motosPorMil[0]) {
    bloco3 = blocoDe("Mais motos / 1.000 hab.", d.motosPorMil[0], fmtPorMil);
  } else {
    bloco3 = blocoDe("Menor frota", d.menorFrota, fmtFrota);
  }

  let bloco4: BlocoCartaoDestaques;
  if (d.crescimento[0]) {
    bloco4 = blocoDe(
      "Maior crescimento (2013→2026)",
      d.crescimento[0],
      fmtCrescimento,
    );
  } else if (d.eletricos[0]) {
    bloco4 = blocoDe("Mais elétricos", d.eletricos[0], fmtPct);
  } else {
    bloco4 = blocoDe("Menor frota", d.menorFrota, fmtFrota);
  }

  const fonteMes =
    mesReferencia ||
    (subtitulo.includes(" · ") ? (subtitulo.split(" · ")[0] ?? "") : subtitulo);

  return {
    titulo,
    subtitulo,
    blocos: [
      blocoDe("Maior frota", d.maiorFrota, fmtFrota),
      blocoDe("Mais carros / 1.000 hab.", autos, fmtPorMil),
      bloco3,
      bloco4,
    ],
    fonte: textoFonteCartaoDestaques(fonteMes),
    filtro: { regiao: filtro.regiao, uf: filtro.uf },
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

/**
 * Desenha o cartão de destaques (1200×630 lógicos × escala 2×).
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function desenharCartaoDestaques(
  dados: DadosCartaoDestaques,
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
  const margem = Math.round(40 * s);
  const util = W - margem * 2;
  const fundoCard = tema === "escuro" ? "#1e293b" : "#f6f8fa";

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
  ctx.fillText("Quantos Carros · Destaques", margem, y);
  y += Math.round(22 * s);

  // Título
  const tituloPx = Math.round(34 * s);
  ctx.font = fonteUi("700", tituloPx);
  ctx.fillStyle = cores.texto;
  ctx.fillText(truncarTextoCanvas(ctx, dados.titulo, util), margem, y);
  y += Math.round(42 * s);

  // Subtítulo
  ctx.font = fonteUi("400", Math.round(15 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.fillText(truncarTextoCanvas(ctx, dados.subtitulo, util), margem, y);
  y += Math.round(32 * s);

  // Grid 2×2
  const gap = Math.round(14 * s);
  const cardW = Math.floor((util - gap) / 2);
  const cardH = Math.round(168 * s);
  const pad = Math.round(16 * s);

  for (let i = 0; i < 4; i++) {
    const bloco = dados.blocos[i]!;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margem + col * (cardW + gap);
    const cy = y + row * (cardH + gap);

    arredondarRet(ctx, x, cy, cardW, cardH, Math.round(10 * s));
    ctx.fillStyle = fundoCard;
    ctx.fill();
    ctx.strokeStyle = cores.borda;
    ctx.lineWidth = Math.max(1, Math.round(s * 0.75));
    ctx.stroke();

    const textoW = cardW - pad * 2;

    ctx.font = fonteUi("500", Math.round(13 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textBaseline = "top";
    ctx.fillText(
      truncarTextoCanvas(ctx, bloco.rotulo, textoW),
      x + pad,
      cy + pad,
    );

    ctx.font = fonteUi("700", Math.round(22 * s));
    ctx.fillStyle = cores.texto;
    ctx.fillText(
      truncarTextoCanvas(ctx, bloco.cidade, textoW),
      x + pad,
      cy + pad + Math.round(34 * s),
    );

    ctx.font = fonteUi("600", Math.round(20 * s));
    ctx.fillStyle = cores.texto;
    ctx.fillText(
      truncarTextoCanvas(ctx, bloco.valor, textoW),
      x + pad,
      cy + pad + Math.round(78 * s),
    );
  }

  // Rodapé
  const rodapeY = H - margem - Math.round(2 * s);
  ctx.font = fonteUi("400", Math.round(12 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";
  ctx.fillText(truncarTextoCanvas(ctx, dados.fonte, util), margem, rodapeY);

  return out;
}

/** Renderiza e dispara o download do PNG. Devolve o nome do arquivo. */
export async function baixarCartaoDestaques(
  dados: DadosCartaoDestaques,
  arquivo: string,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = desenharCartaoDestaques(dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  baixarBlob(blob, arquivo, doc);
  return arquivo;
}

/** Renderiza e copia o PNG (com fallback para download). */
export async function copiarCartaoDestaques(
  dados: DadosCartaoDestaques,
  arquivo: string,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = desenharCartaoDestaques(dados, tema);
  const resultado = await copiarCanvasPngOuBaixar(canvas, arquivo, doc);
  return { nome: arquivo, resultado };
}

/** Monta o modelo a partir do cache da página ou recalcula o básico. */
export function montarDadosCartaoDestaquesDaPagina(
  dados: Dados,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): DadosCartaoDestaques | null {
  if (!ehRotaDestaques(hash)) return null;
  const filtro = lerFiltroDestaques(hash);
  const cache = cachePagina;
  const d =
    cache && filtrosIguais(cache.filtro, filtro)
      ? cache.destaques
      : montarDestaques(dados, {}, filtro);
  const ufs = cache?.ufs ?? dados.meta.ufs;
  const mes = cache?.mes ?? dados.frota.mes;
  const mesFmt = formatarMes(mes);
  return montarDadosCartaoDestaques(
    tituloCartaoDestaques(filtro, ufs),
    subtituloCartaoDestaques(mesFmt, filtro, ufs),
    d,
    filtro,
    mesFmt,
  );
}

/**
 * Se a rota for `#/destaques`, baixa o PNG e devolve o nome; senão `null`.
 */
export async function tentarBaixarCartaoDestaques(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<string | null> {
  const modelo = montarDadosCartaoDestaquesDaPagina(dados, hash);
  if (!modelo) return null;
  return baixarCartaoDestaques(
    modelo,
    nomeArquivoCartaoDestaques(modelo.filtro),
    tema,
    doc,
  );
}

/**
 * Se a rota for `#/destaques`, copia o PNG (ou baixa) e devolve o resultado;
 * senão `null`.
 */
export async function tentarCopiarCartaoDestaques(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<ResultadoCartaoPagina | null> {
  const modelo = montarDadosCartaoDestaquesDaPagina(dados, hash);
  if (!modelo) return null;
  return copiarCartaoDestaques(
    modelo,
    nomeArquivoCartaoDestaques(modelo.filtro),
    tema,
    doc,
  );
}
