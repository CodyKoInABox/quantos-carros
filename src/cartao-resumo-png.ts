/**
 * Cartão-resumo 1200×630 (PNG) para compartilhar a frota de um município,
 * estado, região ou do Brasil. Usa Canvas 2D e as mesmas cores/temas das
 * outras exportações PNG.
 */

import "./cartao-png-ui-moderno.css";
import {
  calcularComposicaoFrota,
  valoresPorTipoDeLinha,
  type FatiaComposicao,
  type IdGrupoComposicao,
} from "./composicao-frota";
import type { Dados } from "./dados";
import { valoresPorCodigo } from "./dados";
import { mesmaUf, posicao } from "./estatisticas";
import {
  canvasParaBlobPng,
  copiarCanvasPngOuBaixar,
  type ResultadoCopiaCartao,
} from "./cartao-clipboard";
import {
  baixarBlob,
  distribuirLegenda,
  periodoCurto,
  SITE,
  type TemaExportacao,
} from "./exportar-mapa-png";
import {
  formatarInteiro,
  formatarMes,
  formatarPercentual,
  formatarPorMil,
} from "./format";
import {
  arredondarRetangulo,
  desenharCabecalhoCartao,
  desenharHeroMetrica,
  desenharMetricasSecundarias,
  desenharRodapeCartao,
  desenharSubtituloCartao,
  desenharTituloCartao,
  fonteCartao,
  iniciarCartaoVisual,
  truncarTextoCartao,
} from "./cartao-visual";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  carregarUfHistorico,
  seriesDoMunicipio,
} from "./historico";
import {
  agregarLugar,
  crescimentoSerie,
  lugarEstado,
  lugarRegiao,
  posicaoEntre,
  regiaoDaUf,
  regiaoPorSlug,
  resumoPorUf,
  type Lugar,
} from "./regiao-estado";
import { porMilHabitantes } from "./selecao";
import {
  aplicarFeedbackBotaoCartao,
  definirEstadoBotaoCartaoPng,
  TEXTO_GERANDO_CARTAO,
  type EstadoBotaoCartaoPng,
} from "./cartao-png-estado";
import {
  ARIA_BAIXAR_CARTAO,
  ARIA_COPIAR_CARTAO,
  TEMPO_ERRO_CARTAO_MS,
  TEMPO_FEEDBACK_CARTAO_MS,
  TEXTO_BOTAO_CARTAO,
  TEXTO_BOTAO_COPIAR_CARTAO,
  TEXTO_CARTAO_BAIXADO,
  TEXTO_ERRO_BAIXAR_CARTAO,
  TEXTO_ERRO_COPIAR_CARTAO,
  TEXTO_IMAGEM_COPIADA,
  botaoBaixarCartao,
  botaoCopiarCartao,
} from "./cartao-resumo-botao";
import { nomeArquivoCartao } from "./png-texto";

export { nomeArquivoCartao };

export type { TemaExportacao, ResultadoCopiaCartao, EstadoBotaoCartaoPng };
export {
  ARIA_BAIXAR_CARTAO,
  ARIA_COPIAR_CARTAO,
  TEMPO_ERRO_CARTAO_MS,
  TEMPO_FEEDBACK_CARTAO_MS,
  TEXTO_BOTAO_CARTAO,
  TEXTO_BOTAO_COPIAR_CARTAO,
  TEXTO_CARTAO_BAIXADO,
  TEXTO_ERRO_BAIXAR_CARTAO,
  TEXTO_ERRO_COPIAR_CARTAO,
  TEXTO_GERANDO_CARTAO,
  TEXTO_IMAGEM_COPIADA,
  aplicarFeedbackBotaoCartao,
  botaoBaixarCartao,
  botaoCopiarCartao,
  canvasParaBlobPng,
  copiarCanvasPngOuBaixar,
  definirEstadoBotaoCartaoPng,
};

/** Largura lógica do cartão (OG / redes). */
export const LARGURA_CARTAO = 1200;
/** Altura lógica do cartão. */
export const ALTURA_CARTAO = 630;
/** Escala de renderização (2× = nítido em telas retina / share). */
export const ESCALA_CARTAO = 2;

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Cores dos 5 grupos SENATRAN (espelham `--composicao-*` do CSS). */
export const CORES_COMPOSICAO_CARTAO: Record<
  TemaExportacao,
  Record<IdGrupoComposicao, string>
> = {
  claro: {
    automoveis: "#0072b2",
    motos: "#e69f00",
    caminhonetes: "#009e73",
    caminhoes: "#d55e00",
    outros: "#cc79a7",
  },
  escuro: {
    automoveis: "#56b4e9",
    motos: "#e69f00",
    caminhonetes: "#33b88a",
    caminhoes: "#ee8249",
    outros: "#d99bbd",
  },
};

/** Rótulos curtos da legenda do cartão (cabem em 1–2 linhas). */
export const ROTULOS_CURTOS_COMPOSICAO: Record<IdGrupoComposicao, string> = {
  automoveis: "Automóveis",
  motos: "Motos",
  caminhonetes: "Caminhonetes",
  caminhoes: "Pesados e ônibus",
  outros: "Outros",
};

export interface KpiCartao {
  rotulo: string;
  valor: string;
  detalhe?: string;
}

export interface CrescimentoCartao {
  percentual: number;
  anoDe: number;
  anoPara: number;
}

export interface DadosCartaoResumo {
  titulo: string;
  subtitulo: string;
  kpis: readonly [KpiCartao, KpiCartao, KpiCartao, KpiCartao];
  composicao: readonly FatiaComposicao[];
  fonte: string;
  /** Partes do nome do arquivo (já sem prefixo). */
  partesArquivo: readonly string[];
}

export interface SegmentoLegendaCartao {
  id: IdGrupoComposicao;
  rotulo: string;
  percentual: number;
  quantidade: number;
  cor: string;
  texto: string;
  largura: number;
}

/** Rodapé do cartão: `SENATRAN + IBGE · out/2026 · site`. */
export function textoFonteCartao(mesReferencia: string): string {
  const mes = periodoCurto(mesReferencia);
  return `SENATRAN + IBGE${mes ? ` · ${mes}` : ""} · ${SITE}`;
}

/** Trunca com reticências quando o texto não cabe na largura. */
export function truncarTextoCanvas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  larguraMax: number,
): string {
  return truncarTextoCartao(ctx, texto, larguraMax);
}

/** Fatias visíveis (quantidade > 0) com rótulo curto e cor do tema. */
export function segmentosComposicaoCartao(
  fatias: readonly FatiaComposicao[],
  tema: TemaExportacao,
): SegmentoLegendaCartao[] {
  const cores = CORES_COMPOSICAO_CARTAO[tema];
  return fatias
    .filter((f) => f.quantidade > 0)
    .map((f) => {
      const rotulo = ROTULOS_CURTOS_COMPOSICAO[f.id] ?? f.rotulo;
      return {
        id: f.id,
        rotulo,
        percentual: f.percentual,
        quantidade: f.quantidade,
        cor: cores[f.id],
        texto: `${rotulo} ${formatarPercentual(f.percentual)}`,
        largura: 0,
      };
    });
}

function anoDeMes(mes: string): number | null {
  const m = /^(\d{4})/.exec(mes);
  return m ? Number(m[1]) : null;
}

/** Formata o 4º KPI de crescimento: `+42,1% (2013→2026)`. */
export function formatarKpiCrescimento(c: CrescimentoCartao): KpiCartao {
  const sinal = c.percentual > 0 ? "+" : c.percentual < 0 ? "−" : "";
  return {
    rotulo: "Crescimento",
    valor: `${sinal}${pct1.format(Math.abs(c.percentual))}%`,
    detalhe: `(${c.anoDe}→${c.anoPara})`,
  };
}

/** Fallback do 4º KPI: destaque de automóveis / motos na composição. */
export function kpiDestaqueComposicao(
  fatias: readonly FatiaComposicao[],
  autosPorMil: number | null,
  motosPorMil: number | null,
): KpiCartao {
  const auto = fatias.find((f) => f.id === "automoveis");
  const moto = fatias.find((f) => f.id === "motos");
  if (
    auto &&
    moto &&
    moto.percentual > auto.percentual &&
    moto.quantidade > 0
  ) {
    return {
      rotulo: "Motos",
      valor: `${formatarPercentual(moto.percentual)} da frota`,
      detalhe:
        motosPorMil !== null
          ? `${formatarPorMil(motosPorMil)} / 1.000`
          : undefined,
    };
  }
  if (auto && auto.quantidade > 0) {
    return {
      rotulo: "Automóveis",
      valor: `${formatarPercentual(auto.percentual)} da frota`,
      detalhe:
        autosPorMil !== null
          ? `${formatarPorMil(autosPorMil)} / 1.000`
          : undefined,
    };
  }
  return { rotulo: "Composição", valor: "–" };
}

function kpiFrota(total: number): KpiCartao {
  return { rotulo: "Frota total", valor: formatarInteiro(total) };
}

function kpiPorMil(porMil: number | null): KpiCartao {
  return {
    rotulo: "Veículos / 1.000 hab.",
    valor: porMil === null ? "–" : formatarPorMil(porMil),
  };
}

function quartoKpi(
  crescimento: CrescimentoCartao | null | undefined,
  fatias: readonly FatiaComposicao[],
  autosPorMil: number | null,
  motosPorMil: number | null,
): KpiCartao {
  if (crescimento && Number.isFinite(crescimento.percentual))
    return formatarKpiCrescimento(crescimento);
  return kpiDestaqueComposicao(fatias, autosPorMil, motosPorMil);
}

export interface OpcoesMontagemCartao {
  /** Quando disponível (série histórica); senão cai no destaque autos/motos. */
  crescimento?: CrescimentoCartao | null;
}

/** Monta o modelo do cartão de um município (puro, sem DOM). */
export function montarDadosCartaoMunicipio(
  dados: Dados,
  codigo: string,
  opcoes: OpcoesMontagemCartao = {},
): DadosCartaoResumo | null {
  const m = dados.municipios[codigo];
  if (!m) return null;
  const linha = dados.frota.municipios[codigo] ?? [];
  const valores = valoresPorTipoDeLinha(dados.frota.colunas, linha);
  const totalMap = valoresPorCodigo(dados.frota, "TOTAL");
  const total = totalMap.get(codigo) ?? 0;
  const fatias = calcularComposicaoFrota(valores, total);
  const porMil = porMilHabitantes(total, m.populacao);
  const iAuto = dados.frota.colunas.indexOf("AUTOMOVEL");
  const iMoto = dados.frota.colunas.indexOf("MOTOCICLETA");
  const autosPorMil = porMilHabitantes(linha[iAuto] ?? 0, m.populacao);
  const motosPorMil = porMilHabitantes(linha[iMoto] ?? 0, m.populacao);

  const posBr = posicao(totalMap, codigo);
  const posUf = posicao(totalMap, codigo, mesmaUf(codigo));
  const nomeEstado = dados.meta.ufs[m.uf] ?? m.uf;
  const regiao = regiaoDaUf(m.uf);
  const subtitulo = [
    nomeEstado,
    regiao ? `Região ${regiao.nome}` : "",
    m.populacao > 0 ? `${formatarInteiro(m.populacao)} hab.` : "",
  ]
    .filter(Boolean)
    .join(" · ");

  const kpi3: KpiCartao = posBr
    ? {
        rotulo: "Posição no Brasil",
        valor: `${formatarInteiro(posBr.posicao)}º`,
        detalhe: posUf
          ? `de ${formatarInteiro(posBr.de)} · ${formatarInteiro(posUf.posicao)}º em ${m.uf}`
          : `de ${formatarInteiro(posBr.de)}`,
      }
    : { rotulo: "Posição no Brasil", valor: "–" };

  return {
    titulo: `${m.nome} — ${m.uf}`,
    subtitulo,
    kpis: [
      kpiFrota(total),
      kpiPorMil(porMil),
      kpi3,
      quartoKpi(opcoes.crescimento, fatias, autosPorMil, motosPorMil),
    ],
    composicao: fatias,
    fonte: textoFonteCartao(formatarMes(dados.frota.mes)),
    partesArquivo: [m.nome, m.uf],
  };
}

/** Monta o modelo do cartão de estado, região ou Brasil. */
export function montarDadosCartaoLugar(
  dados: Dados,
  lugar: Lugar,
  opcoes: OpcoesMontagemCartao = {},
): DadosCartaoResumo {
  const a = agregarLugar(dados, lugar.tipo === "brasil" ? null : lugar.ufs);
  const valores = valoresPorTipoDeLinha(dados.frota.colunas, a.colunas);
  const fatias = calcularComposicaoFrota(valores, a.total);
  const porMil = porMilHabitantes(a.total, a.populacao);
  const iAuto = dados.frota.colunas.indexOf("AUTOMOVEL");
  const iMoto = dados.frota.colunas.indexOf("MOTOCICLETA");
  const autosPorMil = porMilHabitantes(a.colunas[iAuto] ?? 0, a.populacao);
  const motosPorMil = porMilHabitantes(a.colunas[iMoto] ?? 0, a.populacao);

  let titulo: string;
  let subtitulo: string;
  let partesArquivo: string[];
  let kpi3: KpiCartao;

  if (lugar.tipo === "brasil") {
    const estados = new Set(Object.values(dados.municipios).map((x) => x.uf))
      .size;
    titulo = "Brasil";
    subtitulo = [
      `${formatarInteiro(a.municipios)} municípios`,
      `${estados} estados`,
      a.populacao > 0 ? `${formatarInteiro(a.populacao)} hab.` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    partesArquivo = ["brasil"];
    kpi3 = {
      rotulo: "Municípios",
      valor: formatarInteiro(a.municipios),
      detalhe: `${estados} estados (${estados - 1} + DF)`,
    };
  } else if (lugar.tipo === "estado") {
    const reg = regiaoDaUf(lugar.chave);
    titulo = `${lugar.nome} (${lugar.chave})`;
    subtitulo = [
      reg ? `Região ${reg.nome}` : "",
      `${formatarInteiro(a.municipios)} municípios`,
      a.populacao > 0 ? `${formatarInteiro(a.populacao)} hab.` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    partesArquivo = [lugar.chave];
    const porUf = resumoPorUf(dados);
    const pTotal = posicaoEntre(
      new Map([...porUf].map(([u, r]) => [u, r.total as number | null])),
      lugar.chave,
    );
    kpi3 = {
      rotulo: "Municípios",
      valor: formatarInteiro(a.municipios),
      detalhe: pTotal
        ? `${formatarInteiro(pTotal.posicao)}º de ${pTotal.de} estados`
        : undefined,
    };
  } else {
    titulo = `Região ${lugar.nome}`;
    subtitulo = [
      `${lugar.ufs.length} estados`,
      `${formatarInteiro(a.municipios)} municípios`,
      a.populacao > 0 ? `${formatarInteiro(a.populacao)} hab.` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    partesArquivo = [lugar.chave];
    kpi3 = {
      rotulo: "Municípios",
      valor: formatarInteiro(a.municipios),
      detalhe: `${lugar.ufs.length} estados`,
    };
  }

  return {
    titulo,
    subtitulo,
    kpis: [
      kpiFrota(a.total),
      kpiPorMil(porMil),
      kpi3,
      quartoKpi(opcoes.crescimento, fatias, autosPorMil, motosPorMil),
    ],
    composicao: fatias,
    fonte: textoFonteCartao(formatarMes(dados.frota.mes)),
    partesArquivo,
  };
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

async function crescimentoMunicipio(
  dados: Dados,
  codigo: string,
): Promise<CrescimentoCartao | null> {
  const m = dados.municipios[codigo];
  if (!m) return null;
  try {
    const [meta, uf] = await Promise.all([
      carregarMetaHistorico(),
      carregarUfHistorico(m.uf),
    ]);
    const serie = seriesDoMunicipio(uf, codigo)?.TOTAL;
    return crescimentoDeSerie(meta.meses, serie);
  } catch {
    return null;
  }
}

async function crescimentoLugar(
  lugar: Lugar,
): Promise<CrescimentoCartao | null> {
  try {
    const nac = await carregarNacionalHistorico();
    const serie = nac.series[lugar.chaveHistorico]?.TOTAL;
    return crescimentoDeSerie(nac.meses, serie);
  } catch {
    return null;
  }
}

function lugarDaRota(dados: Dados, hash: string): Lugar | null {
  const caminho = hash.split("?")[0] ?? "";
  if (/^#\/brasil\/?$/.test(caminho))
    return {
      tipo: "brasil",
      chave: "BR",
      chaveHistorico: "BR",
      nome: "Brasil",
      ufs: Object.keys(dados.meta.ufs),
    };
  const e = /^#\/estado\/([A-Za-z]{2})\/?$/.exec(caminho);
  if (e) {
    const uf = e[1]!.toUpperCase();
    return dados.meta.ufs[uf] ? lugarEstado(uf, dados.meta.ufs) : null;
  }
  const r = /^#\/regiao\/([a-z-]+)\/?$/.exec(caminho);
  if (r) {
    const reg = regiaoPorSlug(r[1]!);
    return reg ? lugarRegiao(reg) : null;
  }
  return null;
}

/** Monta os dados do cartão da rota atual (com crescimento sob demanda). */
export async function montarDadosCartaoDaPagina(
  dados: Dados,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): Promise<DadosCartaoResumo | null> {
  const cidade = /^#\/municipio\/(\d{7})/.exec(hash);
  if (cidade) {
    const codigo = cidade[1]!;
    if (!dados.municipios[codigo]) return null;
    const crescimento = await crescimentoMunicipio(dados, codigo);
    return montarDadosCartaoMunicipio(dados, codigo, { crescimento });
  }
  const lugar = lugarDaRota(dados, hash);
  if (!lugar) return null;
  const crescimento = await crescimentoLugar(lugar);
  return montarDadosCartaoLugar(dados, lugar, { crescimento });
}

/**
 * Desenha o cartão no canvas (1200×630 lógicos × escala).
 * Hierarquia editorial: 1 KPI protagonista + até 3 secundários + composição.
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function renderizarCartaoResumoCanvas(
  canvas: HTMLCanvasElement | null,
  dados: DadosCartaoResumo,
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

  const area = iniciarCartaoVisual(ctx, tema, W, H, s);
  const { x: margem, util, cores } = area;
  let y = area.y0;

  y = desenharCabecalhoCartao(ctx, area, y, "Resumo");
  y = desenharTituloCartao(ctx, area, y, dados.titulo, 34, 2);
  y = desenharSubtituloCartao(ctx, area, y, dados.subtitulo, 1);
  y += Math.round(4 * s);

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
    48,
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
  y += Math.round(6 * s);

  ctx.font = fonteCartao("600", Math.round(13 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  ctx.fillText("Composição da frota", margem, y);
  y += Math.round(20 * s);

  const segmentos = segmentosComposicaoCartao(dados.composicao, tema);
  const barraH = Math.round(16 * s);
  const barraR = Math.round(barraH / 2);

  if (segmentos.length) {
    arredondarRetangulo(ctx, margem, y, util, barraH, barraR);
    ctx.fillStyle = cores.barraTrilha;
    ctx.fill();

    ctx.save();
    arredondarRetangulo(ctx, margem, y, util, barraH, barraR);
    ctx.clip();
    const totalQtd = segmentos.reduce((a, sgm) => a + sgm.quantidade, 0);
    let x = margem;
    for (const sgm of segmentos) {
      const w = totalQtd > 0 ? (sgm.quantidade / totalQtd) * util : 0;
      if (w <= 0) continue;
      ctx.fillStyle = sgm.cor;
      ctx.fillRect(x, y, w + 0.5, barraH);
      x += w;
    }
    ctx.restore();

    y += barraH + Math.round(12 * s);

    const ponto = Math.round(7 * s);
    const gapPonto = Math.round(5 * s);
    const espacoItens = Math.round(16 * s);
    const legPx = Math.round(12 * s);
    ctx.font = fonteCartao("400", legPx);
    const medidos = segmentos.map((sgm) => {
      const texto = sgm.texto;
      const largura =
        ponto + gapPonto + Math.ceil(ctx.measureText(texto).width);
      return { ...sgm, texto, largura, rotulo: texto, cor: sgm.cor };
    });
    const linhas = distribuirLegenda(medidos, util, espacoItens);
    const altLinha = Math.round(legPx * 1.55);

    ctx.textBaseline = "middle";
    let yLeg = y;
    for (const linha of linhas.slice(0, 2)) {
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
        ctx.fillStyle = cores.textoSuave;
        ctx.fillText(item.rotulo, xLeg + ponto + gapPonto, yc);
        xLeg += item.largura + espacoItens;
      }
      yLeg += altLinha;
    }
    ctx.textBaseline = "top";
  } else {
    ctx.font = fonteCartao("400", Math.round(13 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.fillText("Sem dados de composição", margem, y);
  }

  desenharRodapeCartao(ctx, area, dados.fonte);

  return out;
}

export interface ResultadoCartaoPagina {
  nome: string;
  resultado: ResultadoCopiaCartao;
}

/** Renderiza e dispara o download do PNG. Devolve o nome do arquivo. */
export async function baixarCartaoResumoPng(
  dados: DadosCartaoResumo,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = renderizarCartaoResumoCanvas(null, dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  const nome = nomeArquivoCartao(...dados.partesArquivo);
  baixarBlob(blob, nome, doc);
  return nome;
}

/** Renderiza e copia o PNG (com fallback para download). */
export async function copiarCartaoResumoPng(
  dados: DadosCartaoResumo,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = renderizarCartaoResumoCanvas(null, dados, tema);
  const nome = nomeArquivoCartao(...dados.partesArquivo);
  const resultado = await copiarCanvasPngOuBaixar(canvas, nome, doc);
  return { nome, resultado };
}

/**
 * Monta o cartão da página atual e baixa o PNG.
 * Devolve o nome do arquivo, ou `null` se a rota não for município/estado/região/Brasil,
 * marca/modelo, nem comparador (geográfico ou Marcas/Modelos) com ≥ 2 itens.
 */
export async function baixarCartaoDaPagina(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<string | null> {
  const dst = await import("./cartao-destaques-png");
  const nomeDst = await dst.tentarBaixarCartaoDestaques(dados, tema, hash, doc);
  if (nomeDst) return nomeDst;
  const exc = await import("./cartao-exclusivos-png");
  const nomeExc = await exc.tentarBaixarCartaoExclusivos(
    dados,
    tema,
    hash,
    doc,
  );
  if (nomeExc) return nomeExc;
  const cmp = await import("./cartao-comparacao-png");
  const nomeCmp = await cmp.tentarBaixarCartaoComparacao(
    dados,
    tema,
    hash,
    doc,
  );
  if (nomeCmp) return nomeCmp;
  const cmpMm = await import("./cartao-comparacao-mm-png");
  const nomeCmpMm = await cmpMm.tentarBaixarCartaoComparacaoMM(
    dados,
    tema,
    hash,
    doc,
  );
  if (nomeCmpMm) return nomeCmpMm;
  const mm = await import("./cartao-mm-png");
  const nomeMm = await mm.tentarBaixarCartaoMM(dados, tema, hash, doc);
  if (nomeMm) return nomeMm;
  const rk = await import("./cartao-ranking-png");
  const nomeRk = await rk.tentarBaixarCartaoRanking(dados, tema, hash, doc);
  if (nomeRk) return nomeRk;
  const modelo = await montarDadosCartaoDaPagina(dados, hash);
  if (!modelo) return null;
  return baixarCartaoResumoPng(modelo, tema, doc);
}

/**
 * Monta o cartão da página atual e copia o PNG (fallback: download).
 * Devolve `{ nome, resultado }` ou `null` se a rota não tiver cartão.
 */
export async function copiarCartaoDaPagina(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<ResultadoCartaoPagina | null> {
  const dst = await import("./cartao-destaques-png");
  const rDst = await dst.tentarCopiarCartaoDestaques(dados, tema, hash, doc);
  if (rDst) return rDst;
  const exc = await import("./cartao-exclusivos-png");
  const rExc = await exc.tentarCopiarCartaoExclusivos(dados, tema, hash, doc);
  if (rExc) return rExc;
  const cmp = await import("./cartao-comparacao-png");
  const rCmp = await cmp.tentarCopiarCartaoComparacao(dados, tema, hash, doc);
  if (rCmp) return rCmp;
  const cmpMm = await import("./cartao-comparacao-mm-png");
  const rCmpMm = await cmpMm.tentarCopiarCartaoComparacaoMM(
    dados,
    tema,
    hash,
    doc,
  );
  if (rCmpMm) return rCmpMm;
  const mm = await import("./cartao-mm-png");
  const rMm = await mm.tentarCopiarCartaoMM(dados, tema, hash, doc);
  if (rMm) return rMm;
  const rk = await import("./cartao-ranking-png");
  const rRk = await rk.tentarCopiarCartaoRanking(dados, tema, hash, doc);
  if (rRk) return rRk;
  const modelo = await montarDadosCartaoDaPagina(dados, hash);
  if (!modelo) return null;
  return copiarCartaoResumoPng(modelo, tema, doc);
}
