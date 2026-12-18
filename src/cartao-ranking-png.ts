/**
 * Cartão PNG 1200×630 compartilhável para rankings (municípios, estados e
 * Marcas/Modelos). Mesma paleta light/dark, tipografia, escala 2× e exportação
 * blob/clipboard dos demais cartões.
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
  baixarBlob,
  CORES_EXPORTACAO,
  periodoCurto,
} from "./exportar-mapa-png";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { regiaoPorSlug } from "./regiao-estado";
import {
  ehRotaRankingEstados,
  infoIndicadorEstados,
  resumirLinhasEstados,
  type EstadoRankingEstados,
  type LinhaRankingEstado,
} from "./ranking-estados";
import {
  minimoEfetivo,
  rotuloFiltroExclusivasMM,
  rotuloOrdemAtivaMM,
  slugOrdemArquivoMM,
  sufixoArquivoExclusivasMM,
  ufDaRotaRankingMM,
  type EstadoRankingMM,
  type LinhaRankingMM,
  type ResumoRankingMM,
  type TipoRankingMM,
} from "./ranking-mm";
import {
  FAIXAS_PORTE,
  ehRotaRankingMunicipios,
  infoIndicadorEstado,
  resumirLinhasRanking,
  rotuloTipo,
  type EstadoRankingMunicipios,
  type LinhaRankingMunicipio,
} from "./ranking-municipios";
import { slugTipo, type Tipo } from "./selecao";

export type { TemaExportacao, ResultadoCartaoPagina, ResultadoCopiaCartao };

/** Cor da barra proporcional (alinhada ao azul do site / Top 5 MM). */
export const COR_BARRA_RANKING: Record<TemaExportacao, string> = {
  claro: "#1f6feb",
  escuro: "#58a6ff",
};

const TOP_N = 5;

const pct2 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
const pctUmaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Um item da lista (até 5) no cartão de ranking. */
export interface ItemCartaoRanking {
  posicao: number;
  nome: string;
  /** Ex.: UF do município (`"SC"`). */
  detalhe?: string;
  valorTexto: string;
  /** Proporção da barra horizontal, entre `0` e `1`. */
  fracao: number;
}

/**
 * Modelo genérico reutilizável para cartões de ranking
 * (municípios, estados, marcas/modelos).
 */
export interface DadosCartaoRanking {
  /** Ex.: `"Ranking de municípios — Automóveis por 1.000 hab."`. */
  titulo: string;
  /** Ex.: `"SC · ≥ 10.000 hab. · maiores"` ou `"Brasil · maiores"`. */
  subtitulo: string;
  itens: readonly ItemCartaoRanking[];
  /** Ex.: `"295 municípios · 6.234.567 veículos no recorte"`. */
  resumo?: string;
  /** Mês de referência da frota (já formatado ou curto). */
  mes: string;
  /** Nome do arquivo `.png`. */
  arquivo: string;
}

/** Opções locais (busca / favoritas) que não vão na URL. */
export interface OpcoesCartaoRankingMunicipios {
  termoBusca?: string;
  soFavoritas?: boolean;
  tipos?: readonly Tipo[];
  /** Mês já formatado; senão usa `dados.frota.mes`. */
  mes?: string;
}

/** Cache da página de ranking (municípios / estados / MM) para download/cópia. */
export interface CacheCartaoRanking {
  dados: DadosCartaoRanking;
}

let cachePagina: CacheCartaoRanking | null = null;

/** Atualiza o cache após cada redesenho do ranking ativo. */
export function atualizarCacheCartaoRanking(cache: CacheCartaoRanking): void {
  cachePagina = cache;
}

/** Lê o cache (testes / download). */
export function lerCacheCartaoRanking(): CacheCartaoRanking | null {
  return cachePagina;
}

/** Limpa o cache (testes / recorte vazio). */
export function limparCacheCartaoRanking(): void {
  cachePagina = null;
}

/**
 * Nome seguro `quantos-carros-<prefixo>-<partes>.png`.
 * Reaproveita o slug dos demais cartões.
 */
export function nomeArquivoCartaoRanking(
  prefixo: string,
  partes: readonly string[],
): string {
  return nomeArquivoCartao(prefixo, ...partes);
}

/** Rodapé: `Quantos Carros · SENATRAN / IBGE · out/2026`. */
export function textoFonteCartaoRanking(mesReferencia: string): string {
  const mes = periodoCurto(mesReferencia.trim());
  return `Quantos Carros · SENATRAN / IBGE${mes ? ` · ${mes}` : ""}`;
}

/** Título: indicador ativo (rótulo dinâmico com tipo SENATRAN). */
export function tituloCartaoRankingMunicipios(
  estado: EstadoRankingMunicipios,
  tipos: readonly Tipo[] = [],
): string {
  const info = infoIndicadorEstado(estado, tipos);
  return `Ranking de municípios — ${info.rotulo}`;
}

/**
 * Subtítulo com filtros ativos: UF/região/Brasil, porte, pop, busca,
 * favoritas e ordem (`maiores` / `menores`).
 */
export function subtituloCartaoRankingMunicipios(
  estado: EstadoRankingMunicipios,
  opcoes: Pick<
    OpcoesCartaoRankingMunicipios,
    "termoBusca" | "soFavoritas"
  > = {},
): string {
  const partes: string[] = [];
  if (estado.uf) partes.push(estado.uf);
  else if (estado.regiao) {
    const reg = regiaoPorSlug(estado.regiao);
    partes.push(reg?.nome ?? estado.regiao);
  } else partes.push("Brasil");

  if (estado.porte) {
    const faixa = FAIXAS_PORTE.find((f) => f.slug === estado.porte);
    if (faixa?.rotulo) partes.push(faixa.rotulo);
  }
  if (estado.pop > 0) partes.push(`≥ ${formatarInteiro(estado.pop)} hab.`);

  const busca = opcoes.termoBusca?.trim();
  if (busca) partes.push(`busca “${busca}”`);
  if (opcoes.soFavoritas) partes.push("só favoritas");

  const ordem = estado.ordem;
  const crescente =
    typeof ordem === "object" ? !!ordem.crescente : ordem === "asc";
  partes.push(crescente ? "menores" : "maiores");
  return partes.join(" · ");
}

function nomeTipoResumo(tipo: string, tipos: readonly Tipo[]): string {
  if (tipo === "TOTAL") return "veículos";
  const base = rotuloTipo(tipo, tipos).toLowerCase();
  if (base.endsWith("ão")) return base.slice(0, -2) + "ões";
  if (base.endsWith("óvel")) return base.slice(0, -4) + "óveis";
  if (base.endsWith("l")) return base.slice(0, -1) + "is";
  if (base.endsWith("s") || base.endsWith("x")) return base;
  return base + "s";
}

/** Resumo curto do recorte filtrado. */
export function resumoCartaoRankingMunicipios(
  linhas: readonly LinhaRankingMunicipio[],
  dados: Dados,
  estado: EstadoRankingMunicipios,
  tipos: readonly Tipo[] = [],
): string {
  const r = resumirLinhasRanking(linhas, dados, estado.tipo);
  const nMun =
    formatarInteiro(r.municipios) +
    (r.municipios === 1 ? " município" : " municípios");
  if (estado.tipo === "TOTAL") {
    return `${nMun} · ${formatarInteiro(r.frotaTotal)} veículos no recorte`;
  }
  const nome = nomeTipoResumo(estado.tipo, tipos);
  return `${nMun} · ${formatarInteiro(r.frotaTipo)} ${nome} no recorte`;
}

function formatarValorLinha(
  valor: number,
  estado: EstadoRankingMunicipios,
  tipos: readonly Tipo[],
): string {
  switch (infoIndicadorEstado(estado, tipos).formato) {
    case "inteiro":
      return formatarInteiro(valor);
    case "por-mil":
      return formatarPorMil(valor);
    case "pct":
      return pct2.format(valor) + "%";
    case "pct-variacao":
      return pct1.format(valor) + "%";
  }
}

/** Partes do nome do PNG a partir do estado (sem busca/favoritas). */
export function partesArquivoCartaoRankingMunicipios(
  estado: EstadoRankingMunicipios,
): string[] {
  const { tipo, indicador } = estado;
  return [
    indicador,
    tipo !== "TOTAL" ? slugTipo(tipo) : "",
    estado.uf
      ? estado.uf.toLowerCase()
      : estado.regiao
        ? estado.regiao
        : "brasil",
    estado.pop > 0 ? "pop-" + estado.pop : "",
    estado.porte ? "porte-" + estado.porte : "",
    (() => {
      const ordem = estado.ordem;
      const crescente =
        typeof ordem === "object" ? !!ordem.crescente : ordem === "asc";
      return crescente ? "menores" : "";
    })(),
  ].filter((p) => p.length > 0);
}

/**
 * Monta o modelo do cartão a partir do ranking filtrado (já ordenado).
 * Top 5 com barras proporcionais; `null` se não houver linhas.
 */
export function montarDadosCartaoRankingMunicipios(
  estado: EstadoRankingMunicipios,
  linhas: readonly LinhaRankingMunicipio[],
  dados: Dados,
  opcoes: OpcoesCartaoRankingMunicipios = {},
): DadosCartaoRanking | null {
  if (linhas.length === 0) return null;
  const tipos = opcoes.tipos ?? [];
  const top = linhas.slice(0, TOP_N);
  const max = Math.max(0, ...top.map((l) => l.valor ?? 0));
  const itens: ItemCartaoRanking[] = top.map((l) => {
    const valor = l.valor ?? 0;
    const fracao = max > 0 ? Math.min(1, Math.max(0, valor / max)) : 0;
    return {
      posicao: l.posicao,
      nome: l.nome,
      detalhe: l.uf,
      valorTexto: formatarValorLinha(valor, estado, tipos),
      fracao,
    };
  });

  const mesFmt = opcoes.mes?.trim() || formatarMes(dados.frota.mes);
  return {
    titulo: tituloCartaoRankingMunicipios(estado, tipos),
    subtitulo: subtituloCartaoRankingMunicipios(estado, opcoes),
    itens,
    resumo: resumoCartaoRankingMunicipios(linhas, dados, estado, tipos),
    mes: mesFmt,
    arquivo: nomeArquivoCartaoRanking(
      "ranking-municipios",
      partesArquivoCartaoRankingMunicipios(estado),
    ),
  };
}

/** Opções locais do cartão de estados (busca não vai na URL hoje). */
export interface OpcoesCartaoRankingEstados {
  termoBusca?: string;
  tipos?: readonly Tipo[];
  /** Mês já formatado; senão usa `dados.frota.mes`. */
  mes?: string;
}

/** Título: indicador ativo (rótulo dinâmico com tipo SENATRAN). */
export function tituloCartaoRankingEstados(
  estado: EstadoRankingEstados,
  tipos: readonly Tipo[] = [],
): string {
  const info = infoIndicadorEstados(estado, tipos);
  return `Ranking de estados — ${info.rotulo}`;
}

/**
 * Subtítulo: região/Brasil, busca (se houver) e ordem (`maiores` / `menores`).
 */
export function subtituloCartaoRankingEstados(
  estado: EstadoRankingEstados,
  opcoes: Pick<OpcoesCartaoRankingEstados, "termoBusca"> = {},
): string {
  const partes: string[] = [];
  if (estado.regiao) {
    const reg = regiaoPorSlug(estado.regiao);
    partes.push(reg?.nome ?? estado.regiao);
  } else partes.push("Brasil");

  const busca = opcoes.termoBusca?.trim();
  if (busca) partes.push(`busca “${busca}”`);

  partes.push(estado.ordem === "asc" ? "menores" : "maiores");
  return partes.join(" · ");
}

/** Resumo curto do recorte filtrado de estados. */
export function resumoCartaoRankingEstados(
  linhas: readonly LinhaRankingEstado[],
  dados: Dados,
  estado: EstadoRankingEstados,
  tipos: readonly Tipo[] = [],
): string {
  const r = resumirLinhasEstados(linhas, dados, estado.tipo);
  const nEst =
    formatarInteiro(r.estados) + (r.estados === 1 ? " estado" : " estados");
  if (estado.tipo === "TOTAL") {
    return `${nEst} · ${formatarInteiro(r.frotaTotal)} veículos no recorte`;
  }
  const nome = nomeTipoResumo(estado.tipo, tipos);
  return `${nEst} · ${formatarInteiro(r.frotaTipo)} ${nome} no recorte`;
}

function formatarValorLinhaEstado(
  valor: number,
  estado: EstadoRankingEstados,
  tipos: readonly Tipo[],
): string {
  switch (infoIndicadorEstados(estado, tipos).formato) {
    case "inteiro":
      return formatarInteiro(valor);
    case "por-mil":
      return formatarPorMil(valor);
    case "pct":
      return pct2.format(valor) + "%";
    case "pct-variacao":
      return pct1.format(valor) + "%";
  }
}

/** Partes do nome do PNG a partir do estado. */
export function partesArquivoCartaoRankingEstados(
  estado: EstadoRankingEstados,
): string[] {
  const { tipo, indicador } = estado;
  return [
    indicador,
    tipo !== "TOTAL" ? slugTipo(tipo) : "",
    estado.regiao ? estado.regiao : "brasil",
    estado.ordem === "asc" ? "menores" : "",
  ].filter((p) => p.length > 0);
}

/**
 * Monta o modelo do cartão a partir do ranking de estados (já filtrado/ordenado).
 * Top 5 com barras proporcionais; `null` se não houver linhas.
 */
export function montarDadosCartaoRankingEstados(
  estado: EstadoRankingEstados,
  linhas: readonly LinhaRankingEstado[],
  dados: Dados,
  opcoes: OpcoesCartaoRankingEstados = {},
): DadosCartaoRanking | null {
  if (linhas.length === 0) return null;
  const tipos = opcoes.tipos ?? [];
  const top = linhas.slice(0, TOP_N);
  const max = Math.max(0, ...top.map((l) => l.valor ?? 0));
  const itens: ItemCartaoRanking[] = top.map((l) => {
    const valor = l.valor ?? 0;
    const fracao = max > 0 ? Math.min(1, Math.max(0, valor / max)) : 0;
    return {
      posicao: l.posicao,
      nome: l.nome,
      detalhe: l.uf,
      valorTexto: formatarValorLinhaEstado(valor, estado, tipos),
      fracao,
    };
  });

  const mesFmt = opcoes.mes?.trim() || formatarMes(dados.frota.mes);
  return {
    titulo: tituloCartaoRankingEstados(estado, tipos),
    subtitulo: subtituloCartaoRankingEstados(estado, opcoes),
    itens,
    resumo: resumoCartaoRankingEstados(linhas, dados, estado, tipos),
    mes: mesFmt,
    arquivo: nomeArquivoCartaoRanking(
      "ranking-estados",
      partesArquivoCartaoRankingEstados(estado),
    ),
  };
}

/** Opções do cartão de marcas/modelos (UF, resumo e marca filtrada). */
export interface OpcoesCartaoRankingMM {
  /** Mês já formatado (obrigatório — a página MM usa o mês do índice RENAVAM). */
  mes: string;
  /** Sigla da UF (`"SP"`) ou `null`/`undefined` para Brasil. */
  uf?: string | null;
  /** Rótulo do lugar (ex.: `"São Paulo (SP)"`); senão `"Brasil"` ou a UF. */
  ufNome?: string | null;
  /** Totais do recorte (`resumirRankingMM`). */
  resumo: ResumoRankingMM;
  /** Marca filtrada na UI (se houver). */
  marcaFiltrada?: string;
}

/** Título: marcas ou modelos + rótulo da ordem. */
export function tituloCartaoRankingMM(estado: EstadoRankingMM): string | null {
  if (estado.tipo === null) return null;
  const rotulo = rotuloOrdemAtivaMM(estado);
  const quem = estado.tipo === "marcas" ? "marcas" : "modelos";
  return `Ranking de ${quem} — ${rotulo}`;
}

/**
 * Subtítulo: Brasil/UF, marca filtrada, piso mínimo e busca.
 */
export function subtituloCartaoRankingMM(
  estado: EstadoRankingMM,
  opcoes: Pick<OpcoesCartaoRankingMM, "uf" | "ufNome" | "marcaFiltrada"> = {},
): string {
  const partes: string[] = [];
  const nome =
    opcoes.ufNome?.trim() ||
    (opcoes.uf ? opcoes.uf.toUpperCase() : "") ||
    "Brasil";
  partes.push(nome);

  const marca = opcoes.marcaFiltrada?.trim();
  if (marca) partes.push(marca);

  const min = minimoEfetivo(estado);
  if (min > 0) partes.push(`≥ ${formatarInteiro(min)} veículos`);

  const exc = rotuloFiltroExclusivasMM(estado.exclusivas);
  if (exc) partes.push(exc);

  if (estado.comModelo && estado.tipo === "modelos")
    partes.push("só com modelo informado");

  const busca = estado.q.trim();
  if (busca) partes.push(`busca “${busca}”`);

  return partes.join(" · ");
}

/** Resumo curto do recorte filtrado de marcas/modelos. */
export function resumoCartaoRankingMM(
  resumo: ResumoRankingMM,
  tipo: TipoRankingMM,
): string {
  const n = formatarInteiro(resumo.itens);
  const rotulo =
    tipo === "marcas"
      ? resumo.itens === 1
        ? "marca"
        : "marcas"
      : resumo.itens === 1
        ? "modelo"
        : "modelos";
  return `${n} ${rotulo} · ${formatarInteiro(resumo.veiculos)} veículos no recorte`;
}

function formatarValorLinhaMM(
  estado: Pick<EstadoRankingMM, "ordenarPor">,
  valor: number,
): string {
  switch (estado.ordenarPor) {
    case "nome":
    case "qtd":
      return formatarInteiro(valor);
    case "idade":
      return `${umaCasa.format(valor)} anos`;
    case "importados":
      return pctUmaCasa.format(valor * 100) + "%";
    case "municipios":
      return formatarInteiro(valor);
  }
}

/** Partes do nome do PNG a partir do estado MM e da UF. */
export function partesArquivoCartaoRankingMM(
  estado: EstadoRankingMM,
  uf: string | null = null,
): string[] {
  const tipo = estado.tipo ?? "modelos";
  const min = minimoEfetivo(estado);
  return [
    tipo,
    uf ? uf.toLowerCase() : "brasil",
    slugOrdemArquivoMM(estado),
    min > 0 ? "min-" + min : "",
    sufixoArquivoExclusivasMM(estado.exclusivas) ?? "",
    estado.comModelo ? "com-modelo" : "",
  ].filter((p) => p.length > 0);
}

/**
 * Monta o modelo do cartão a partir do ranking MM (já filtrado/ordenado).
 * Top 5 com barras proporcionais; `null` se não houver linhas ou visão geral.
 */
export function montarDadosCartaoRankingMM(
  estado: EstadoRankingMM,
  linhas: readonly LinhaRankingMM[],
  opcoes: OpcoesCartaoRankingMM,
): DadosCartaoRanking | null {
  if (estado.tipo === null || linhas.length === 0) return null;
  const tipo = estado.tipo;
  const top = linhas.slice(0, TOP_N);
  const max = Math.max(0, ...top.map((l) => l.valor ?? 0));
  const itens: ItemCartaoRanking[] = top.map((l) => {
    const valor = l.valor ?? 0;
    const fracao = max > 0 ? Math.min(1, Math.max(0, valor / max)) : 0;
    return {
      posicao: l.pos,
      nome: l.nome,
      valorTexto: formatarValorLinhaMM(estado, valor),
      fracao,
    };
  });

  const titulo = tituloCartaoRankingMM(estado);
  if (!titulo) return null;

  const uf = opcoes.uf ?? null;
  return {
    titulo,
    subtitulo: subtituloCartaoRankingMM(estado, opcoes),
    itens,
    resumo: resumoCartaoRankingMM(opcoes.resumo, tipo),
    mes: opcoes.mes.trim() || "",
    arquivo: nomeArquivoCartaoRanking(
      "ranking-mm",
      partesArquivoCartaoRankingMM(estado, uf),
    ),
  };
}

/** A rota atual tem cartão de ranking (municípios, estados ou MM)? */
export function ehRotaCartaoRanking(hash: string): boolean {
  if (ehRotaRankingMunicipios(hash)) return true;
  if (ehRotaRankingEstados(hash)) return true;
  return ufDaRotaRankingMM(hash) !== undefined;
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
  return cachePagina?.dados ?? null;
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
