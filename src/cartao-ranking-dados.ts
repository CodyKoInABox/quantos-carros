/**
 * Dados e cache do cartão PNG de rankings (municípios, estados e
 * Marcas/Modelos): modelos de texto, nomes de arquivo e o cache da página
 * preenchido a cada redesenho. Sem Canvas, para que as páginas de ranking
 * preparem o cartão sem carregar os geradores de PNG, que só entram sob
 * demanda no clique em "Baixar cartão PNG" / "Copiar imagem"
 * (`cartao-ranking-png.ts`).
 */

import type { Dados } from "./dados";
import {
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPct,
  formatarPorMil,
} from "./format";
import { nomeArquivoCartao, periodoCurto } from "./png-texto";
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

const TOP_N = 5;

/** Variação com sinal tipográfico (+/−); não aplica piso de participação. */
const pctVariacao = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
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

/** Formata valor do cartão de municípios (participação via `formatarPct`). */
export function formatarValorLinha(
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
      return formatarPct(valor, 2);
    case "pct-variacao":
      return pctVariacao.format(valor) + "%";
    case "anos":
      return formatarDecimal(valor) + " anos";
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

/** Formata valor do cartão de estados (participação via `formatarPct`). */
export function formatarValorLinhaEstado(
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
      return formatarPct(valor, 2);
    case "pct-variacao":
      return pctVariacao.format(valor) + "%";
    case "anos":
      return formatarDecimal(valor) + " anos";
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

/** Formata valor do cartão MM (`importados` é fração 0–1 → participação %). */
export function formatarValorLinhaMM(
  estado: Pick<EstadoRankingMM, "ordenarPor">,
  valor: number,
): string {
  switch (estado.ordenarPor) {
    case "nome":
    case "qtd":
    case "modelos":
      return formatarInteiro(valor);
    case "idade":
      return `${umaCasa.format(valor)} anos`;
    case "importados":
      return formatarPct(valor * 100, 1);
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
