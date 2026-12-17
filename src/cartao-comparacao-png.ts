/**
 * Cartão PNG 1200×630 comparativo (2 ou 3 itens) para as abas geográficas do
 * Comparador: Cidades, Estados e Regiões. Reaproveita paleta, tipografia,
 * escala 2× e helpers de `cartao-resumo-png.ts` / `exportar-mapa-png.ts`.
 */

import {
  calcularComposicaoFrota,
  valoresPorTipoDeLinha,
  type FatiaComposicao,
} from "./composicao-frota";
import type { Dados } from "./dados";
import { valoresPorCodigo } from "./dados";
import { lerCidadesComparar } from "./comparar";
import { lerEstadosComparar, lerRegioesComparar } from "./comparar-mm-rotas";
import { canvasParaBlobPng, copiarCanvasPngOuBaixar } from "./cartao-clipboard";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  nomeArquivoCartao,
  segmentosComposicaoCartao,
  textoFonteCartao,
  truncarTextoCanvas,
  type CrescimentoCartao,
  type ResultadoCartaoPagina,
  type TemaExportacao,
} from "./cartao-resumo-png";
import {
  baixarBlob,
  CORES_EXPORTACAO,
  distribuirLegenda,
} from "./exportar-mapa-png";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  carregarUfHistorico,
  seriesDoMunicipio,
} from "./historico";
import {
  agregarLugar,
  crescimentoSerie,
  regiaoDaUf,
  regiaoPorSlug,
} from "./regiao-estado";
import { porMilHabitantes } from "./selecao";

/** Cores de série do Comparador (azul, laranja, roxo). */
export const CORES_SERIE_COMPARACAO = [
  "#1f6feb",
  "#d9480f",
  "#8250df",
] as const;

export type EscopoComparacao = "cidades" | "estados" | "regioes";

const ROTULO_ESCOPO: Record<EscopoComparacao, string> = {
  cidades: "Cidades",
  estados: "Estados",
  regioes: "Regiões",
};

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export interface ItemCartaoComparacao {
  /** Nome completo no card (ex.: "São Paulo", "São Paulo (SP)", "Sudeste"). */
  nome: string;
  /** Rótulo curto à esquerda da barra de composição. */
  nomeCurto: string;
  /** Linha sob o nome (UF / população / nº de estados). */
  subtitulo: string;
  /** Cor da série no Comparador. */
  cor: string;
  frotaTotal: number;
  porMil: number | null;
  crescimento: CrescimentoCartao | null;
  composicao: readonly FatiaComposicao[];
  /** Parte do nome do arquivo (já legível; slug aplicado depois). */
  parteArquivo: string;
}

export interface DadosCartaoComparacao {
  titulo: string;
  escopo: EscopoComparacao;
  itens: readonly ItemCartaoComparacao[];
  fonte: string;
  /** Partes do nome: `comparacao`, item, `vs`, item… */
  partesArquivo: readonly string[];
}

/** `+42,1% (2013 → 2026)` — uma linha para o card comparativo. */
export function textoCrescimentoComparacao(c: CrescimentoCartao): string {
  const sinal = c.percentual > 0 ? "+" : c.percentual < 0 ? "−" : "";
  return `${sinal}${pct1.format(Math.abs(c.percentual))}% (${c.anoDe} → ${c.anoPara})`;
}

/** Monta as partes do arquivo: comparacao-a-vs-b[-vs-c]. */
export function partesArquivoComparacao(
  partesItens: readonly string[],
): string[] {
  const out: string[] = ["comparacao"];
  for (let i = 0; i < partesItens.length; i++) {
    if (i > 0) out.push("vs");
    out.push(partesItens[i]!);
  }
  return out;
}

/** Título `A × B × C` (truncamento fica para o canvas). */
export function tituloComparacao(nomes: readonly string[]): string {
  return nomes.join(" × ");
}

function anoDeMes(mes: string): number | null {
  const m = /^(\d{4})/.exec(mes);
  return m ? Number(m[1]) : null;
}

function crescimentoDeSerie(
  meses: readonly string[],
  serie: readonly (number | null)[] | undefined,
): CrescimentoCartao | null {
  if (!serie || !meses.length) return null;
  const pct = crescimentoSerie(serie);
  if (pct === null || !Number.isFinite(pct)) return null;
  const i0 = serie.findIndex((v) => v !== null && v !== undefined);
  if (i0 < 0) return null;
  const anoDe = anoDeMes(meses[i0] ?? "");
  const anoPara = anoDeMes(meses[meses.length - 1] ?? "");
  if (anoDe === null || anoPara === null) return null;
  return { percentual: pct, anoDe, anoPara };
}

function frotaMunicipio(dados: Dados, codigo: string): Record<string, number> {
  const linha = dados.frota.municipios[codigo] ?? [];
  const frota = valoresPorTipoDeLinha(dados.frota.colunas, linha);
  const iTotal = dados.frota.colunas.indexOf("TOTAL");
  if (iTotal >= 0) frota.TOTAL = linha[iTotal] ?? 0;
  return frota;
}

function frotaLugar(
  dados: Dados,
  ufs: readonly string[],
): Record<string, number> {
  const a = agregarLugar(dados, ufs);
  const frota = valoresPorTipoDeLinha(dados.frota.colunas, a.colunas);
  frota.TOTAL = a.total;
  return frota;
}

/** Montagem pura (sem histórico) do cartão de cidades. */
export function montarDadosCartaoComparacaoCidades(
  dados: Dados,
  codigos: readonly string[],
  crescimentos: readonly (CrescimentoCartao | null)[] = [],
): DadosCartaoComparacao | null {
  const validos = codigos.filter((c) => dados.municipios[c]);
  if (validos.length < 2) return null;
  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  const itens: ItemCartaoComparacao[] = validos.map((codigo, i) => {
    const m = dados.municipios[codigo]!;
    const total = totais.get(codigo) ?? 0;
    const frota = frotaMunicipio(dados, codigo);
    const fatias = calcularComposicaoFrota(frota, total);
    const pop = m.populacao > 0 ? `${formatarInteiro(m.populacao)} hab.` : "";
    return {
      nome: m.nome,
      nomeCurto: m.nome,
      subtitulo: [m.uf, pop].filter(Boolean).join(" · "),
      cor: CORES_SERIE_COMPARACAO[i % CORES_SERIE_COMPARACAO.length]!,
      frotaTotal: total,
      porMil: porMilHabitantes(total, m.populacao),
      crescimento: crescimentos[i] ?? null,
      composicao: fatias,
      parteArquivo: m.nome,
    };
  });
  return {
    titulo: tituloComparacao(itens.map((it) => it.nome)),
    escopo: "cidades",
    itens,
    fonte: textoFonteCartao(formatarMes(dados.frota.mes)),
    partesArquivo: partesArquivoComparacao(itens.map((it) => it.parteArquivo)),
  };
}

/** Montagem pura do cartão de estados. */
export function montarDadosCartaoComparacaoEstados(
  dados: Dados,
  ufs: readonly string[],
  crescimentos: readonly (CrescimentoCartao | null)[] = [],
): DadosCartaoComparacao | null {
  const validos = ufs
    .map((u) => u.toUpperCase())
    .filter((u) => dados.meta.ufs[u]);
  if (validos.length < 2) return null;
  const itens: ItemCartaoComparacao[] = validos.map((uf, i) => {
    const a = agregarLugar(dados, [uf]);
    const frota = frotaLugar(dados, [uf]);
    const fatias = calcularComposicaoFrota(frota, a.total);
    const reg = regiaoDaUf(uf);
    const nome = dados.meta.ufs[uf]!;
    return {
      nome: `${nome} (${uf})`,
      nomeCurto: uf,
      subtitulo: [
        reg ? `Região ${reg.nome}` : "",
        a.populacao > 0 ? `${formatarInteiro(a.populacao)} hab.` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      cor: CORES_SERIE_COMPARACAO[i % CORES_SERIE_COMPARACAO.length]!,
      frotaTotal: a.total,
      porMil: porMilHabitantes(a.total, a.populacao),
      crescimento: crescimentos[i] ?? null,
      composicao: fatias,
      parteArquivo: uf,
    };
  });
  return {
    titulo: tituloComparacao(itens.map((it) => it.nomeCurto)),
    escopo: "estados",
    itens,
    fonte: textoFonteCartao(formatarMes(dados.frota.mes)),
    partesArquivo: partesArquivoComparacao(itens.map((it) => it.parteArquivo)),
  };
}

/** Montagem pura do cartão de regiões. */
export function montarDadosCartaoComparacaoRegioes(
  dados: Dados,
  slugs: readonly string[],
  crescimentos: readonly (CrescimentoCartao | null)[] = [],
): DadosCartaoComparacao | null {
  const validos = slugs
    .map((s) => s.toLowerCase())
    .filter((s) => regiaoPorSlug(s));
  if (validos.length < 2) return null;
  const itens: ItemCartaoComparacao[] = validos.map((slug, i) => {
    const r = regiaoPorSlug(slug)!;
    const a = agregarLugar(dados, r.ufs);
    const frota = frotaLugar(dados, r.ufs);
    const fatias = calcularComposicaoFrota(frota, a.total);
    return {
      nome: r.nome,
      nomeCurto: r.nome,
      subtitulo: [
        `${r.ufs.length} estados`,
        a.populacao > 0 ? `${formatarInteiro(a.populacao)} hab.` : "",
      ]
        .filter(Boolean)
        .join(" · "),
      cor: CORES_SERIE_COMPARACAO[i % CORES_SERIE_COMPARACAO.length]!,
      frotaTotal: a.total,
      porMil: porMilHabitantes(a.total, a.populacao),
      crescimento: crescimentos[i] ?? null,
      composicao: fatias,
      parteArquivo: r.slug,
    };
  });
  return {
    titulo: tituloComparacao(itens.map((it) => it.nome)),
    escopo: "regioes",
    itens,
    fonte: textoFonteCartao(formatarMes(dados.frota.mes)),
    partesArquivo: partesArquivoComparacao(itens.map((it) => it.parteArquivo)),
  };
}

async function crescimentosCidades(
  dados: Dados,
  codigos: readonly string[],
): Promise<(CrescimentoCartao | null)[]> {
  try {
    const meta = await carregarMetaHistorico();
    const porUf = new Map<
      string,
      Awaited<ReturnType<typeof carregarUfHistorico>>
    >();
    const ufs = [
      ...new Set(
        codigos
          .map((c) => dados.municipios[c]?.uf)
          .filter((u): u is string => Boolean(u)),
      ),
    ];
    await Promise.all(
      ufs.map(async (uf) => {
        porUf.set(uf, await carregarUfHistorico(uf));
      }),
    );
    return codigos.map((codigo) => {
      const m = dados.municipios[codigo];
      if (!m) return null;
      const ufHist = porUf.get(m.uf);
      const serie = ufHist
        ? seriesDoMunicipio(ufHist, codigo)?.TOTAL
        : undefined;
      return crescimentoDeSerie(meta.meses, serie);
    });
  } catch {
    return codigos.map(() => null);
  }
}

async function crescimentosChavesHistorico(
  chaves: readonly string[],
): Promise<(CrescimentoCartao | null)[]> {
  try {
    const nac = await carregarNacionalHistorico();
    return chaves.map((chave) =>
      crescimentoDeSerie(nac.meses, nac.series[chave]?.TOTAL),
    );
  } catch {
    return chaves.map(() => null);
  }
}

/**
 * Monta o cartão comparativo da rota atual (com crescimento sob demanda).
 * Devolve `null` se não for aba geográfica com ≥ 2 itens.
 */
export async function montarDadosCartaoComparacaoDaPagina(
  dados: Dados,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): Promise<DadosCartaoComparacao | null> {
  const cidades = lerCidadesComparar(hash, (c) => Boolean(dados.municipios[c]));
  if (cidades.length >= 2) {
    const cresc = await crescimentosCidades(dados, cidades);
    return montarDadosCartaoComparacaoCidades(dados, cidades, cresc);
  }
  const estados = lerEstadosComparar(hash, (u) => Boolean(dados.meta.ufs[u]));
  if (estados.length >= 2) {
    const cresc = await crescimentosChavesHistorico(estados);
    return montarDadosCartaoComparacaoEstados(dados, estados, cresc);
  }
  const regioes = lerRegioesComparar(hash, (s) => Boolean(regiaoPorSlug(s)));
  if (regioes.length >= 2) {
    // Chave em historico/nacional.json = slug da região.
    const cresc = await crescimentosChavesHistorico(regioes);
    return montarDadosCartaoComparacaoRegioes(dados, regioes, cresc);
  }
  return null;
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
 * Desenha o cartão comparativo (1200×630 lógicos × escala 2×).
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function renderizarCartaoComparacaoCanvas(
  canvas: HTMLCanvasElement | null,
  dados: DadosCartaoComparacao,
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
  const tituloPx = n >= 3 ? Math.round(28 * s) : Math.round(32 * s);
  ctx.font = fonteUi("700", tituloPx);
  ctx.fillStyle = cores.texto;
  ctx.fillText(truncarTextoCanvas(ctx, dados.titulo, util), margem, y);
  y += Math.round(n >= 3 ? 36 * s : 40 * s);

  // Escopo
  ctx.font = fonteUi("400", Math.round(15 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.fillText(ROTULO_ESCOPO[dados.escopo], margem, y);
  y += Math.round(28 * s);

  // Cards lado a lado
  const gap = Math.round(12 * s);
  const cardW = Math.floor((util - gap * (n - 1)) / n);
  const cardH = Math.round(168 * s);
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

    ctx.font = fonteUi("700", Math.round(16 * s));
    ctx.fillStyle = cores.texto;
    ctx.textBaseline = "top";
    ctx.fillText(truncarTextoCanvas(ctx, item.nome, largTxt), x + pad, cy);
    cy += Math.round(22 * s);

    ctx.font = fonteUi("400", Math.round(11 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.fillText(truncarTextoCanvas(ctx, item.subtitulo, largTxt), x + pad, cy);
    cy += Math.round(20 * s);

    const linhasKpi: { rotulo: string; valor: string }[] = [
      { rotulo: "Frota total", valor: formatarInteiro(item.frotaTotal) },
      {
        rotulo: "Veículos / 1.000 hab.",
        valor: item.porMil === null ? "–" : formatarPorMil(item.porMil),
      },
      {
        rotulo: "Crescimento",
        valor: item.crescimento
          ? textoCrescimentoComparacao(item.crescimento)
          : "–",
      },
    ];

    for (const linha of linhasKpi) {
      ctx.font = fonteUi("500", Math.round(10 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(truncarTextoCanvas(ctx, linha.rotulo, largTxt), x + pad, cy);
      cy += Math.round(14 * s);
      ctx.font = fonteUi("700", Math.round(15 * s));
      ctx.fillStyle = cores.texto;
      ctx.fillText(truncarTextoCanvas(ctx, linha.valor, largTxt), x + pad, cy);
      cy += Math.round(22 * s);
    }
  }
  y = cardY + cardH + Math.round(20 * s);

  // Composição comparativa
  ctx.font = fonteUi("600", Math.round(14 * s));
  ctx.fillStyle = cores.texto;
  ctx.fillText("Composição da frota", margem, y);
  y += Math.round(22 * s);

  const rotuloBarraW = Math.round(n >= 3 ? 110 * s : 130 * s);
  const barraGap = Math.round(10 * s);
  const barraX = margem + rotuloBarraW + barraGap;
  const barraW = util - rotuloBarraW - barraGap;
  const barraH = Math.round(16 * s);
  const barraR = Math.round(5 * s);
  const linhaGap = Math.round(8 * s);

  for (const item of dados.itens) {
    ctx.font = fonteUi("600", Math.round(12 * s));
    ctx.fillStyle = cores.texto;
    ctx.textBaseline = "middle";
    ctx.fillText(
      truncarTextoCanvas(ctx, item.nomeCurto, rotuloBarraW),
      margem,
      y + barraH / 2,
    );
    ctx.textBaseline = "top";

    arredondarRet(ctx, barraX, y, barraW, barraH, barraR);
    ctx.fillStyle = fundoBarra;
    ctx.fill();

    const segmentos = segmentosComposicaoCartao(item.composicao, tema);
    if (segmentos.length) {
      ctx.save();
      arredondarRet(ctx, barraX, y, barraW, barraH, barraR);
      ctx.clip();
      const totalQtd = segmentos.reduce((a, sgm) => a + sgm.quantidade, 0);
      let x = barraX;
      for (const sgm of segmentos) {
        const w = totalQtd > 0 ? (sgm.quantidade / totalQtd) * barraW : 0;
        if (w <= 0) continue;
        ctx.fillStyle = sgm.cor;
        ctx.fillRect(x, y, w + 0.5, barraH);
        x += w;
      }
      ctx.restore();
    }

    y += barraH + linhaGap;
  }

  // Legenda compartilhada (união das fatias presentes em qualquer item)
  const idsVistos = new Set<string>();
  const legendaBase: FatiaComposicao[] = [];
  for (const item of dados.itens) {
    for (const f of item.composicao) {
      if (f.quantidade <= 0 || idsVistos.has(f.id)) continue;
      idsVistos.add(f.id);
      legendaBase.push(f);
    }
  }
  // Ordem estável dos 5 grupos SENATRAN
  const ordem = ["automoveis", "motos", "caminhonetes", "caminhoes", "outros"];
  legendaBase.sort((a, b) => ordem.indexOf(a.id) - ordem.indexOf(b.id));
  const segmentosLegenda = segmentosComposicaoCartao(legendaBase, tema);

  if (segmentosLegenda.length) {
    y += Math.round(4 * s);
    const ponto = Math.round(8 * s);
    const gapPonto = Math.round(6 * s);
    const espacoItens = Math.round(16 * s);
    const legPx = Math.round(12 * s);
    ctx.font = fonteUi("400", legPx);
    const medidos = segmentosLegenda.map((sgm) => {
      const texto = sgm.rotulo;
      const largura =
        ponto + gapPonto + Math.ceil(ctx.measureText(texto).width);
      return { ...sgm, texto, largura, rotulo: texto, cor: sgm.cor };
    });
    const linhas = distribuirLegenda(medidos, util, espacoItens);
    const altLinha = Math.round(legPx * 1.65);
    ctx.textBaseline = "middle";
    let yLeg = y;
    for (const linha of linhas) {
      const total =
        linha.reduce((a, i) => a + i.largura, 0) +
        espacoItens * Math.max(0, linha.length - 1);
      let xLeg = margem + Math.max(0, (util - total) / 2);
      const yc = yLeg + altLinha / 2;
      for (const item of linha) {
        ctx.fillStyle = item.cor;
        ctx.beginPath();
        ctx.arc(xLeg + ponto / 2, yc, ponto / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = cores.texto;
        ctx.fillText(item.rotulo, xLeg + ponto + gapPonto, yc);
        xLeg += item.largura + espacoItens;
      }
      yLeg += altLinha;
    }
    ctx.textBaseline = "top";
  }

  // Rodapé
  const rodapeY = H - margem - Math.round(2 * s);
  ctx.font = fonteUi("400", Math.round(11 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";
  ctx.fillText(truncarTextoCanvas(ctx, dados.fonte, util), margem, rodapeY);

  return out;
}

/** Renderiza e dispara o download do PNG comparativo. */
export async function baixarCartaoComparacaoPng(
  dados: DadosCartaoComparacao,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = renderizarCartaoComparacaoCanvas(null, dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  const nome = nomeArquivoCartao(...dados.partesArquivo);
  baixarBlob(blob, nome, doc);
  return nome;
}

/** Renderiza e copia o PNG comparativo (fallback: download). */
export async function copiarCartaoComparacaoPng(
  dados: DadosCartaoComparacao,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = renderizarCartaoComparacaoCanvas(null, dados, tema);
  const nome = nomeArquivoCartao(...dados.partesArquivo);
  const resultado = await copiarCanvasPngOuBaixar(canvas, nome, doc);
  return { nome, resultado };
}

/**
 * Se a rota for comparador geográfico com ≥ 2 itens, baixa o PNG e devolve
 * o nome do arquivo; senão devolve `null`.
 */
export async function tentarBaixarCartaoComparacao(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<string | null> {
  const modelo = await montarDadosCartaoComparacaoDaPagina(dados, hash);
  if (!modelo) return null;
  return baixarCartaoComparacaoPng(modelo, tema, doc);
}

/**
 * Se a rota for comparador geográfico com ≥ 2 itens, copia o PNG (ou baixa)
 * e devolve o resultado; senão devolve `null`.
 */
export async function tentarCopiarCartaoComparacao(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<ResultadoCartaoPagina | null> {
  const modelo = await montarDadosCartaoComparacaoDaPagina(dados, hash);
  if (!modelo) return null;
  return copiarCartaoComparacaoPng(modelo, tema, doc);
}
