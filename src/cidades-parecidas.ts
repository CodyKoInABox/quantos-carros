/**
 * Cidades de porte parecido: escolhe até 4 municípios próximos em população
 * (ou frota, se a cidade atual não tiver população) a partir dos dados já
 * carregados. Inclui o HTML do nome + estrela compacta nos cartões da
 * página `#/municipio/<ibge>`.
 */

import "./parecidas-moderno.css";
import "./composicao-parecidas-moderno.css";
import "./barras-sparklines";
import { hashComparar } from "./comparar";
import type { Dados, Municipio, Municipios } from "./dados";
import { valoresPorCodigo } from "./dados";
import { botaoFavorito } from "./favoritos";
import { esc } from "./html";
import { hashMunicipio } from "./rotas";
import { porMilHabitantes } from "./selecao";

export const MAX_PARECIDAS = 4;

export interface CidadeParecida {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number | null;
  porMil: number | null;
  /** Distância usada no ranking (menor = mais parecida). */
  distancia: number;
  /** Link para a página do município. */
  hash: string;
  /** Comparar só esta cidade com a atual. */
  hashComparar: string;
}

export type EscopoParecidas = "uf" | "brasil";

export interface CidadesParecidas {
  peers: CidadeParecida[];
  escopo: EscopoParecidas;
  /** Ex.: "Mesmo porte em SP" ou "Mesmo porte no Brasil". */
  subtitulo: string;
  /** Comparar a atual com as 2 peers mais próximas (se houver). */
  hashCompararTop2: string;
}

export interface EntradaParecida {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number | null;
}

/** População válida para ranking por porte demográfico. */
export function temPopulacaoValida(populacao: number): boolean {
  return Number.isFinite(populacao) && populacao > 0;
}

/** Frota total utilizável no fallback sem população. */
export function temFrotaValida(total: number | null): boolean {
  return total !== null && Number.isFinite(total) && total > 0;
}

/**
 * Distância relativa por log (boa para 500k ≈ 400k–600k).
 * Sem valores positivos, usa diferença absoluta; sem ambos finitos, infinito.
 */
export function distanciaPorte(a: number, b: number): number {
  if (!(a > 0) || !(b > 0) || !Number.isFinite(a) || !Number.isFinite(b)) {
    if (!Number.isFinite(a) || !Number.isFinite(b))
      return Number.POSITIVE_INFINITY;
    return Math.abs(a - b);
  }
  return Math.abs(Math.log(a / b));
}

/** Critério de ordenação: distância, depois código (estável). */
function compararCandidatos(
  a: { codigo: string; distancia: number },
  b: { codigo: string; distancia: number },
): number {
  if (a.distancia !== b.distancia) return a.distancia - b.distancia;
  return a.codigo.localeCompare(b.codigo);
}

function entradasDe(
  municipios: Municipios,
  totais: Map<string, number>,
): EntradaParecida[] {
  const out: EntradaParecida[] = [];
  for (const [codigo, m] of Object.entries(municipios)) {
    out.push({
      codigo,
      nome: m.nome,
      uf: m.uf,
      populacao: m.populacao,
      total: totais.has(codigo) ? (totais.get(codigo) ?? null) : null,
    });
  }
  return out;
}

function distanciaEntre(atual: EntradaParecida, c: EntradaParecida): number {
  if (temPopulacaoValida(atual.populacao)) {
    return distanciaPorte(c.populacao, atual.populacao);
  }
  return distanciaPorte(c.total ?? 0, atual.total ?? 0);
}

/** Candidatos elegíveis: população > 0 se a atual tem pop; senão frota > 0. */
export function elegivel(
  atual: EntradaParecida,
  candidato: EntradaParecida,
): boolean {
  if (candidato.codigo === atual.codigo) return false;
  if (temPopulacaoValida(atual.populacao)) {
    return temPopulacaoValida(candidato.populacao);
  }
  return temFrotaValida(candidato.total);
}

/**
 * Seleciona até `limite` peers excluindo a cidade atual.
 * Com população válida na atual, ordena por população; senão, por frota total.
 */
export function selecionarParecidas(
  atual: EntradaParecida,
  candidatos: readonly EntradaParecida[],
  limite = MAX_PARECIDAS,
): Array<EntradaParecida & { distancia: number }> {
  return candidatos
    .filter((c) => elegivel(atual, c))
    .map((c) => ({ ...c, distancia: distanciaEntre(atual, c) }))
    .filter((c) => Number.isFinite(c.distancia))
    .sort(compararCandidatos)
    .slice(0, Math.max(0, limite));
}

function montarPeer(
  atualCodigo: string,
  e: EntradaParecida & { distancia: number },
): CidadeParecida {
  return {
    codigo: e.codigo,
    nome: e.nome,
    uf: e.uf,
    populacao: e.populacao,
    total: e.total,
    porMil: e.total === null ? null : porMilHabitantes(e.total, e.populacao),
    distancia: e.distancia,
    hash: hashMunicipio(e.codigo, e.nome),
    hashComparar: hashComparar([atualCodigo, e.codigo]),
  };
}

/**
 * Calcula peers de porte parecido para um município.
 * Prefere a mesma UF; se houver menos de 4 elegíveis na UF, usa o Brasil.
 */
export function calcularCidadesParecidas(
  dados: Dados,
  codigo: string,
): CidadesParecidas | null {
  const m: Municipio | undefined = dados.municipios[codigo];
  if (!m) return null;

  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  const atual: EntradaParecida = {
    codigo,
    nome: m.nome,
    uf: m.uf,
    populacao: m.populacao,
    total: totais.has(codigo) ? (totais.get(codigo) ?? null) : null,
  };

  // Sem população nem frota, não há como ranquear porte.
  if (!temPopulacaoValida(atual.populacao) && !temFrotaValida(atual.total)) {
    return {
      peers: [],
      escopo: "brasil",
      subtitulo: "Mesmo porte no Brasil",
      hashCompararTop2: hashComparar([codigo]),
    };
  }

  const todos = entradasDe(dados.municipios, totais);
  const mesmaUf = todos.filter((c) => c.uf === atual.uf);
  const elegiveisUf = mesmaUf.filter((c) => elegivel(atual, c));
  const usarBrasil = elegiveisUf.length < MAX_PARECIDAS;
  const pool = usarBrasil ? todos : mesmaUf;
  const escopo: EscopoParecidas = usarBrasil ? "brasil" : "uf";

  const escolhidos = selecionarParecidas(atual, pool, MAX_PARECIDAS);
  const peers = escolhidos.map((e) => montarPeer(codigo, e));

  const top2 = peers.slice(0, 2).map((p) => p.codigo);
  const hashCompararTop2 =
    top2.length > 0 ? hashComparar([codigo, ...top2]) : hashComparar([codigo]);

  const subtitulo =
    escopo === "uf" ? `Mesmo porte em ${atual.uf}` : "Mesmo porte no Brasil";

  return { peers, escopo, subtitulo, hashCompararTop2 };
}

/**
 * Nome + UF + estrela compacta no cartão de "Cidades de porte parecido"
 * em `#/municipio/<ibge>`. Reutiliza `botaoFavorito` (`soIcone`); o listener
 * global `ligarBotoesFavorito` sincroniza cliques sem recarregar a página.
 */
export function htmlNomeCidadeParecida(
  p: Pick<CidadeParecida, "codigo" | "nome" | "uf" | "hash">,
  opcoes: {
    armazem?: Parameters<typeof botaoFavorito>[1];
  } = {},
): string {
  return (
    `<span class="pp-nome-fav">` +
    `<a class="pp-nome" href="${esc(p.hash)}">${esc(p.nome)} ` +
    `<span class="pp-uf">${esc(p.uf)}</span></a> ` +
    botaoFavorito(p.codigo, opcoes.armazem, {
      nome: p.nome,
      uf: p.uf,
      soIcone: true,
    }) +
    `</span>`
  );
}

const pctInteiroPorte = new Intl.NumberFormat("pt-BR", {
  maximumFractionDigits: 0,
});

/** Classe visual da diferença percentual vs a cidade atual. */
export type ClasseDiffPorte = "mais" | "menos" | "igual" | "nulo";

export interface DiffPercentualPorte {
  /** (peer/atual − 1) × 100; null se não dá para calcular. */
  pct: number | null;
  /** Ex.: "+4%", "−2%", "mesmo porte", "–". */
  rotulo: string;
  classe: ClasseDiffPorte;
}

/**
 * Diferença percentual do peer frente ao valor da cidade atual.
 * Divisão por zero / valores inválidos → `classe: "nulo"` e rótulo "–".
 * |Δ| &lt; limiar → "mesmo porte".
 */
export function diferencaPercentualPorte(
  peer: number | null | undefined,
  atual: number | null | undefined,
  limiarPct = 0.5,
): DiffPercentualPorte {
  if (
    peer == null ||
    atual == null ||
    !Number.isFinite(peer) ||
    !Number.isFinite(atual) ||
    !(atual > 0)
  ) {
    return { pct: null, rotulo: "–", classe: "nulo" };
  }
  const pct = ((peer - atual) / atual) * 100;
  if (!Number.isFinite(pct)) {
    return { pct: null, rotulo: "–", classe: "nulo" };
  }
  if (Math.abs(pct) < limiarPct) {
    return { pct, rotulo: "mesmo porte", classe: "igual" };
  }
  const sinal = pct > 0 ? "+" : "−";
  return {
    pct,
    rotulo: `${sinal}${pctInteiroPorte.format(Math.abs(pct))}%`,
    classe: pct > 0 ? "mais" : "menos",
  };
}

/**
 * Largura (0–100) da mini barra proporcional ao maior valor do conjunto.
 * Valor inválido, zero ou max ≤ 0 → 0.
 */
export function larguraBarraProporcional(
  valor: number | null | undefined,
  maxValor: number,
): number {
  if (
    valor == null ||
    !(maxValor > 0) ||
    !Number.isFinite(valor) ||
    !Number.isFinite(maxValor) ||
    valor <= 0
  ) {
    return 0;
  }
  return Math.min(100, (valor / maxValor) * 100);
}

/** Aria-label do botão 1-clique Comparar (ex.: "Comparar São Paulo com Rio de Janeiro"). */
export function rotuloAriaComparar(
  nomeAtual: string,
  nomePeer: string,
): string {
  return `Comparar ${nomeAtual} com ${nomePeer}`;
}

/** Hash `#/comparar?cidades=<atual>,<peer>` (ou `#/comparar` se inválido). */
export function hashCompararMunicipios(
  codigoAtual: string,
  codigoPeer: string,
): string {
  return hashComparar([codigoAtual, codigoPeer]);
}

/** Badge de diferença percentual (ou "mesmo porte") vs a cidade atual. */
export function htmlDeltaPorte(
  peer: number | null | undefined,
  atual: number | null | undefined,
): string {
  const d = diferencaPercentualPorte(peer, atual);
  const cls =
    d.classe === "mais"
      ? "pp-delta pp-delta-mais"
      : d.classe === "menos"
        ? "pp-delta pp-delta-menos"
        : d.classe === "igual"
          ? "pp-delta pp-delta-igual"
          : "pp-delta pp-delta-nulo";
  const titulo =
    d.classe === "igual"
      ? "Mesmo porte desta cidade"
      : d.classe === "nulo"
        ? "Diferença indisponível"
        : "Diferença percentual vs esta cidade";
  return `<span class="${cls}" title="${esc(titulo)}">${esc(d.rotulo)}</span>`;
}

/** Mini barra proporcional (0–100%) da frota frente ao maior do conjunto. */
export function htmlMiniBarraPorte(
  valor: number | null,
  maxFrota: number,
): string {
  const w = larguraBarraProporcional(valor, maxFrota);
  return (
    `<div class="pp-barra-trilha" aria-hidden="true">` +
    `<span class="pp-barra-preenchida" style="width:${w.toFixed(1)}%"></span>` +
    `</div>`
  );
}

/**
 * Metas secundárias (população, veículos/1.000) em `<details>` —
 * divulgação progressiva no cartão.
 */
export function htmlMetasSecundariasParecida(
  itens: readonly { rotulo: string; valor: string }[],
): string {
  if (itens.length === 0) return "";
  const linhas = itens
    .map((i) => `<div><dt>${esc(i.rotulo)}</dt><dd>${esc(i.valor)}</dd></div>`)
    .join("");
  return (
    `<details class="pp-mais">` +
    `<summary>Mais números</summary>` +
    `<dl class="pp-metas">${linhas}</dl>` +
    `</details>`
  );
}
