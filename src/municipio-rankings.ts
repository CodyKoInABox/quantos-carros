/**
 * Bloco compacto "Posição nos rankings" na página `#/municipio/:ibge`:
 * posição oficial (empate determinístico) no Brasil e na UF, em frota total
 * e em motorização (veículos por 1.000 hab.), com percentil "Top X%" e
 * atalho para `#/ranking/municipios`.
 *
 * Contas puras a partir dos dados já carregados — sem requisição extra.
 */

import "./municipio-blocos-moderno.css";
import "./municipio-detalhes-ux-moderno.css";
import type { Dados } from "./dados";
import { valoresPorCodigo } from "./dados";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { porMilHabitantes } from "./selecao";

/** Hash do ranking completo de municípios (atalho do bloco). */
export const HASH_RANKING_MUNICIPIOS = "#/ranking/municipios";

/** Coluna SENATRAN da frota total (mesma métrica do KPI do município). */
export const COLUNA_FROTA_TOTAL = "TOTAL";

export interface CandidatoRankingMunicipio {
  codigo: string;
  nome: string;
  uf: string;
  valor: number;
}

export interface PosicaoEscopoMunicipio {
  /** Posição 1-based após ordenação oficial (valor desc, nome, IBGE). */
  posicao: number;
  /** Quantidade de municípios no escopo. */
  de: number;
  /** Ex.: "Top 12%". */
  topPct: string;
  /** Inteiro 1–100 usado em `topPct`. */
  topPctNumero: number;
  /** Largura 0–100 da mini-barra (maior = melhor posição). */
  barraPct: number;
}

export interface PosicoesMunicipio {
  codigo: string;
  uf: string;
  nomeUf: string;
  frotaTotal: {
    brasil: PosicaoEscopoMunicipio | null;
    uf: PosicaoEscopoMunicipio | null;
  };
  /** Veículos por 1.000 hab. (métrica oficial do KPI); null se sem pop. válida. */
  motorizacao: {
    brasil: PosicaoEscopoMunicipio | null;
    uf: PosicaoEscopoMunicipio | null;
  };
}

/**
 * Ordenação oficial do ranking de municípios: valor desc, depois nome A–Z
 * (pt-BR), depois código IBGE. Empates ficam determinísticos e com posição
 * única (como em `#/ranking/municipios`).
 */
export function compararCandidatosRankingMunicipio(
  a: CandidatoRankingMunicipio,
  b: CandidatoRankingMunicipio,
): number {
  return (
    b.valor - a.valor ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.codigo.localeCompare(b.codigo, "pt-BR")
  );
}

/**
 * Percentil "Top X%": `ceil(posicao / de * 100)`, limitado a 1…100.
 * #1 de 5.570 → "Top 1%"; último → "Top 100%".
 */
export function percentilTop(
  posicao: number,
  de: number,
): { texto: string; numero: number } {
  if (!(de > 0) || !(posicao >= 1) || !Number.isFinite(posicao)) {
    return { texto: "Top —", numero: 0 };
  }
  const numero = Math.min(100, Math.max(1, Math.ceil((posicao / de) * 100)));
  return { texto: `Top ${numero}%`, numero };
}

/** Largura da mini-barra: #1 = 100%, último ≈ 1/de. */
export function larguraBarraPosicao(posicao: number, de: number): number {
  if (!(de > 0) || !(posicao >= 1) || !Number.isFinite(posicao)) return 0;
  const pct = ((de - posicao + 1) / de) * 100;
  if (!Number.isFinite(pct) || pct <= 0) return 0;
  return Math.min(100, pct);
}

/**
 * Posição 1-based de `codigo` na lista já ranqueada (ordenada).
 * `null` se o município não estiver na lista.
 */
export function posicaoNaListaOrdenada(
  ordenados: readonly CandidatoRankingMunicipio[],
  codigo: string,
): PosicaoEscopoMunicipio | null {
  const idx = ordenados.findIndex((c) => c.codigo === codigo);
  if (idx < 0) return null;
  const posicao = idx + 1;
  const de = ordenados.length;
  const top = percentilTop(posicao, de);
  return {
    posicao,
    de,
    topPct: top.texto,
    topPctNumero: top.numero,
    barraPct: larguraBarraPosicao(posicao, de),
  };
}

/** Ordena candidatos com o critério oficial (não muta a entrada). */
export function ordenarCandidatosRanking(
  candidatos: readonly CandidatoRankingMunicipio[],
): CandidatoRankingMunicipio[] {
  return [...candidatos].sort(compararCandidatosRankingMunicipio);
}

function candidatosFrotaTotal(
  dados: Dados,
  coluna: string = COLUNA_FROTA_TOTAL,
): CandidatoRankingMunicipio[] {
  const totais = valoresPorCodigo(dados.frota, coluna);
  const out: CandidatoRankingMunicipio[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    out.push({
      codigo,
      nome: m.nome,
      uf: m.uf,
      valor: totais.get(codigo) ?? 0,
    });
  }
  return out;
}

/**
 * Candidatos de motorização (veículos / 1.000 hab.). Ignora municípios sem
 * população válida — mesma regra de `taxasPorMil` / KPI do município.
 */
export function candidatosMotorizacao(
  dados: Dados,
  coluna: string = COLUNA_FROTA_TOTAL,
): CandidatoRankingMunicipio[] {
  const totais = valoresPorCodigo(dados.frota, coluna);
  const out: CandidatoRankingMunicipio[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    const taxa = porMilHabitantes(totais.get(codigo) ?? 0, m.populacao);
    if (taxa === null) continue;
    out.push({
      codigo,
      nome: m.nome,
      uf: m.uf,
      valor: taxa,
    });
  }
  return out;
}

function filtrarUf(
  candidatos: readonly CandidatoRankingMunicipio[],
  uf: string,
): CandidatoRankingMunicipio[] {
  const u = uf.toUpperCase();
  return candidatos.filter((c) => c.uf.toUpperCase() === u);
}

/**
 * Calcula posições oficiais no Brasil e na UF (frota total + motorização).
 * `null` se o município não existir nos dados carregados.
 */
export function calcularPosicoesMunicipio(
  dados: Dados,
  codigo: string,
): PosicoesMunicipio | null {
  const m = dados.municipios[codigo];
  if (!m) return null;

  const frota = candidatosFrotaTotal(dados);
  const motor = candidatosMotorizacao(dados);
  const frotaBr = ordenarCandidatosRanking(frota);
  const frotaUf = ordenarCandidatosRanking(filtrarUf(frota, m.uf));
  const motorBr = ordenarCandidatosRanking(motor);
  const motorUf = ordenarCandidatosRanking(filtrarUf(motor, m.uf));

  return {
    codigo,
    uf: m.uf,
    nomeUf: dados.meta.ufs[m.uf] ?? m.uf,
    frotaTotal: {
      brasil: posicaoNaListaOrdenada(frotaBr, codigo),
      uf: posicaoNaListaOrdenada(frotaUf, codigo),
    },
    motorizacao: {
      brasil: posicaoNaListaOrdenada(motorBr, codigo),
      uf: posicaoNaListaOrdenada(motorUf, codigo),
    },
  };
}

function textoPosicaoHash(p: PosicaoEscopoMunicipio): string {
  return `#${formatarInteiro(p.posicao)} de ${formatarInteiro(p.de)}`;
}

function htmlLinhaEscopo(
  rotulo: string,
  p: PosicaoEscopoMunicipio | null,
): string {
  if (!p) {
    return (
      `<li class="mun-rk-linha mun-rk-linha-vazia">` +
      `<span class="mun-rk-escopo">${esc(rotulo)}</span>` +
      `<span class="mun-rk-pos">–</span>` +
      `<span class="mun-rk-top" aria-hidden="true">–</span>` +
      `<div class="mun-rk-barra-trilha" aria-hidden="true">` +
      `<span class="mun-rk-barra-preenchida" style="width:0%"></span>` +
      `</div>` +
      `</li>`
    );
  }
  const posTxt = textoPosicaoHash(p);
  const aria = `${rotulo}: ${posTxt}, ${p.topPct}`.replace(/\s+/g, " ").trim();
  return (
    `<li class="mun-rk-linha">` +
    `<span class="mun-rk-escopo">${esc(rotulo)}</span>` +
    `<span class="mun-rk-pos" aria-label="${esc(aria)}">${esc(posTxt)}</span>` +
    `<span class="mun-rk-top">${esc(p.topPct)}</span>` +
    `<div class="mun-rk-barra-trilha" aria-hidden="true">` +
    `<span class="mun-rk-barra-preenchida" style="width:${p.barraPct.toFixed(1)}%"></span>` +
    `</div>` +
    `</li>`
  );
}

function htmlCard(
  id: string,
  titulo: string,
  brasil: PosicaoEscopoMunicipio | null,
  uf: PosicaoEscopoMunicipio | null,
  rotuloUf: string,
): string {
  return (
    `<article class="mun-rk-card" aria-labelledby="${esc(id)}">` +
    `<h4 id="${esc(id)}" class="mun-rk-card-titulo">${esc(titulo)}</h4>` +
    `<ul class="mun-rk-lista">` +
    htmlLinhaEscopo("Brasil", brasil) +
    htmlLinhaEscopo(rotuloUf, uf) +
    `</ul>` +
    `</article>`
  );
}

/**
 * HTML do bloco compacto (2 cards). Vazio se não houver município ou
 * nenhuma posição calculável.
 */
export function htmlBlocoPosicoesMunicipio(
  dados: Dados,
  codigo: string,
): string {
  const pos = calcularPosicoesMunicipio(dados, codigo);
  if (!pos) return "";

  const temAlgo =
    pos.frotaTotal.brasil ||
    pos.frotaTotal.uf ||
    pos.motorizacao.brasil ||
    pos.motorizacao.uf;
  if (!temAlgo) return "";

  const rotuloUf = pos.uf;
  return (
    `<section class="secao mun-rankings mun-blocos-moderno mun-detalhes-ux" aria-labelledby="mun-rk-titulo">` +
    `<h3 id="mun-rk-titulo">Posição nos rankings</h3>` +
    `<div class="mun-rk-grade">` +
    htmlCard(
      "mun-rk-frota",
      "Frota total",
      pos.frotaTotal.brasil,
      pos.frotaTotal.uf,
      rotuloUf,
    ) +
    htmlCard(
      "mun-rk-motor",
      "Veículos por 1.000 hab.",
      pos.motorizacao.brasil,
      pos.motorizacao.uf,
      rotuloUf,
    ) +
    `</div>` +
    `<p class="mun-rk-acoes">` +
    `<a class="mun-rk-link" href="${HASH_RANKING_MUNICIPIOS}">Ver ranking completo →</a>` +
    `</p>` +
    `<details class="mun-blocos-mais mun-rk-metodologia">` +
    `<summary>Como a posição é calculada</summary>` +
    `<div class="mun-blocos-mais-corpo">` +
    `<p class="nota mun-rk-nota">Posição oficial: maior valor primeiro; empates desfeitos por nome e código IBGE. Motorização ignora municípios sem população IBGE válida.</p>` +
    `</div>` +
    `</details>` +
    `</section>`
  );
}
