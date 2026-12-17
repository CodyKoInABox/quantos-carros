/**
 * Cidades de porte semelhante: escolhe municípios pela menor diferença
 * absoluta de população e monta o HTML da seção na página do município.
 */

import { hashComparar } from "./comparar";
import { formatarInteiro, formatarPorMil } from "./format";
import { esc } from "./html";
import { hashMunicipio } from "./rotas";
import { porMilHabitantes } from "./selecao";

export const LIMITE_PADRAO = 5;

/** Entrada mínima para o ranking por porte demográfico. */
export interface MunicipioPorte {
  codigo: string;
  nome: string;
  uf: string;
  pop: number;
  total: number;
}

/** Município próximo em população, com métricas para a UI. */
export interface CidadeSemelhante {
  codigo: string;
  nome: string;
  uf: string;
  pop: number;
  total: number;
  porMil: number | null;
  /** Diferença de veículos/1.000 hab. vs a cidade atual (peer − atual). */
  diffPorMil: number | null;
}

/** População utilizável no ranking (`!pop || pop <= 0` → inválida). */
export function temPopulacaoValida(pop: number): boolean {
  return Number.isFinite(pop) && pop > 0;
}

/**
 * Ordena pela menor |pop − atual|, com desempate: maior frota total e,
 * depois, código IBGE crescente. Exclui a própria cidade e quem não tem
 * população válida. Sem população na atual, retorna [].
 */
export function encontrarCidadesSemelhantes(
  atual: MunicipioPorte,
  todas: readonly MunicipioPorte[],
  limite = LIMITE_PADRAO,
): CidadeSemelhante[] {
  if (!temPopulacaoValida(atual.pop)) return [];

  const porMilAtual = porMilHabitantes(atual.total, atual.pop);
  const n = Math.max(0, limite);

  const ranqueados = todas
    .filter((c) => c.codigo !== atual.codigo && temPopulacaoValida(c.pop))
    .map((c) => {
      const porMil = porMilHabitantes(c.total, c.pop);
      const diffPorMil =
        porMil !== null && porMilAtual !== null ? porMil - porMilAtual : null;
      const peer: CidadeSemelhante = {
        codigo: c.codigo,
        nome: c.nome,
        uf: c.uf,
        pop: c.pop,
        total: c.total,
        porMil,
        diffPorMil,
      };
      return { peer, diffPop: Math.abs(c.pop - atual.pop) };
    })
    .sort((a, b) => {
      if (a.diffPop !== b.diffPop) return a.diffPop - b.diffPop;
      if (a.peer.total !== b.peer.total) return b.peer.total - a.peer.total;
      return a.peer.codigo < b.peer.codigo
        ? -1
        : a.peer.codigo > b.peer.codigo
          ? 1
          : 0;
    });

  return ranqueados.slice(0, n).map((r) => r.peer);
}

/** Indicador discreto da diferença de veículos/1.000 hab. vs a cidade atual. */
function deltaPorMil(diff: number | null): string {
  if (diff === null) return "";
  if (Math.abs(diff) < 0.05) {
    return `<span class="pp-delta pp-delta-igual" title="Quase igual a esta cidade">≈</span>`;
  }
  const sinal = diff > 0 ? "+" : "−";
  const cls = diff > 0 ? "pp-delta-mais" : "pp-delta-menos";
  return (
    `<span class="pp-delta ${cls}" title="Diferença vs esta cidade">` +
    `${sinal}${esc(formatarPorMil(Math.abs(diff)))}` +
    `</span>`
  );
}

function cartaoSemelhante(
  p: CidadeSemelhante,
  codigoAtual: string,
  anoPop: number,
): string {
  const pop = formatarInteiro(p.pop);
  const frota = formatarInteiro(p.total);
  const porMil = p.porMil === null ? "–" : formatarPorMil(p.porMil);
  const hash = hashMunicipio(p.codigo, p.nome);
  const hashCmp = hashComparar([codigoAtual, p.codigo]);
  return (
    `<li class="pp-item">` +
    `<div class="pp-principal">` +
    `<a class="pp-nome" href="${esc(hash)}">${esc(p.nome)} <span class="pp-uf">${esc(p.uf)}</span></a>` +
    `<a class="pp-comparar" href="${esc(hashCmp)}">Comparar</a>` +
    `</div>` +
    `<dl class="pp-metas">` +
    `<div><dt>População (${anoPop})</dt><dd>${esc(pop)}</dd></div>` +
    `<div><dt>Frota total</dt><dd>${esc(frota)}</dd></div>` +
    `<div><dt>Veículos/1.000 hab.</dt><dd>${esc(porMil)}${deltaPorMil(p.diffPorMil)}</dd></div>` +
    `</dl>` +
    `</li>`
  );
}

export interface OpcoesRenderSemelhantes {
  /** Ano da estimativa populacional (IBGE), exibido nos cartões. */
  anoPopulacao?: number;
}

/**
 * HTML acessível da seção "Cidades de porte semelhante".
 * Retorna string vazia se não houver peers. Escapa textos e usa as rotas
 * canônicas do mapa e do comparador.
 */
export function renderizarCidadesSemelhantes(
  codigoAtual: string,
  semelhantes: readonly CidadeSemelhante[],
  opcoes: OpcoesRenderSemelhantes = {},
): string {
  if (semelhantes.length === 0) return "";

  const ano = opcoes.anoPopulacao ?? new Date().getFullYear();
  const top3 =
    semelhantes.length >= 2
      ? hashComparar([
          codigoAtual,
          semelhantes[0]!.codigo,
          semelhantes[1]!.codigo,
        ])
      : "";
  const botaoTop3 = top3
    ? `<a class="cmp-link-cidade pp-botao-top2" href="${esc(top3)}">Comparar top 3</a>`
    : "";

  return (
    `<section class="secao pp-secao" aria-labelledby="pp-titulo">` +
    `<div class="pp-cabecalho">` +
    `<div class="pp-titulos">` +
    `<h3 id="pp-titulo">Cidades de porte semelhante</h3>` +
    `<p class="pp-subtitulo">Municípios brasileiros com população parecida</p>` +
    `</div>${botaoTop3}</div>` +
    `<ul class="pp-lista">` +
    semelhantes.map((p) => cartaoSemelhante(p, codigoAtual, ano)).join("") +
    `</ul>` +
    `<p class="nota">Ordenado pela menor diferença absoluta de população. ` +
    `Clique em Comparar para abrir o comparador lado a lado.</p>` +
    `</section>`
  );
}
