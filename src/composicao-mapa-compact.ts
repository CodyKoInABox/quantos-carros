/**
 * Mini composição da frota no cartão rápido do mapa (3 faixas).
 * Separada de `municipio-composicao.ts` para não puxar `#/pesquisa` no index.
 */

import "./composicao-parecidas-moderno.css";
import "./mapa-leitura-ux-moderno.css";
import {
  calcularComposicaoFrota,
  type IdGrupoComposicao,
  valoresPorTipoDeLinha,
} from "./composicao-frota";
import { formatarInteiro } from "./format";
import { esc } from "./html";

export { valoresPorTipoDeLinha };

/** Três grupos da mini barra do painel/cartão do mapa. */
export type IdGrupoComposicaoMapa = "automoveis" | "motos" | "pesados";

/** Fatia compacta (Automóveis / Motos / Pesados/Outros). */
export interface FatiaComposicaoMapa {
  id: IdGrupoComposicaoMapa;
  rotulo: string;
  quantidade: number;
  percentual: number;
}

const GRUPOS_MAPA: readonly {
  id: IdGrupoComposicaoMapa;
  rotulo: string;
  de: readonly IdGrupoComposicao[];
}[] = [
  { id: "automoveis", rotulo: "Automóveis", de: ["automoveis"] },
  { id: "motos", rotulo: "Motos", de: ["motos"] },
  {
    id: "pesados",
    rotulo: "Pesados/Outros",
    de: ["caminhonetes", "caminhoes", "outros"],
  },
];

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function formatarPct(p: number): string {
  return `${pct1.format(p)}%`;
}

/**
 * Agrupa a composição em 3 faixas para o painel do mapa.
 * Com `total <= 0`, devolve `[]`. A soma das quantidades fecha em `total`.
 */
export function calcularComposicaoMapaCompacta(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
): FatiaComposicaoMapa[] {
  const base = calcularComposicaoFrota(valoresPorTipo, total);
  if (!base.length) return [];
  const porId = new Map(base.map((f) => [f.id, f]));
  return GRUPOS_MAPA.map((g) => {
    let quantidade = 0;
    for (const id of g.de) quantidade += porId.get(id)?.quantidade ?? 0;
    return {
      id: g.id,
      rotulo: g.rotulo,
      quantidade,
      percentual: total > 0 ? (quantidade / total) * 100 : 0,
    };
  });
}

function ariaBarraMapa(visiveis: readonly FatiaComposicaoMapa[]): string {
  return `Composição da frota: ${visiveis
    .map((f) => `${f.rotulo} ${formatarPct(f.percentual)}`)
    .join("; ")}`;
}

/**
 * Mini barra empilhada + legenda em 1 linha (Automóveis, Motos, Pesados/Outros)
 * para o painel / bottom-sheet do mapa. `""` se a frota for vazia.
 */
export function renderizarComposicaoMapaCompacta(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
): string {
  const todas = calcularComposicaoMapaCompacta(valoresPorTipo, total);
  const visiveis = todas.filter((f) => f.quantidade > 0);
  if (!visiveis.length) return "";

  const segmentos = visiveis
    .map((f) => {
      const tip = `${f.rotulo}: ${formatarInteiro(f.quantidade)} (${formatarPct(f.percentual)})`;
      return (
        `<span class="composicao-seg composicao-seg--${f.id}" ` +
        `style="flex-grow:${f.quantidade}" title="${esc(tip)}"></span>`
      );
    })
    .join("");

  const itensLegenda = visiveis
    .map(
      (f) =>
        `<span class="info-composicao-item">` +
        `<span class="composicao-ponto composicao-ponto--${f.id}" aria-hidden="true"></span>` +
        `<span class="info-composicao-rotulo">${esc(f.rotulo)}</span>` +
        `<span class="info-composicao-pct">${esc(formatarPct(f.percentual))}</span>` +
        `</span>`,
    )
    .join('<span class="info-composicao-sep" aria-hidden="true">·</span>');

  return (
    `<div class="info-composicao composicao-frota composicao-frota--mapa cp-moderno" aria-live="polite">` +
    `<div class="composicao-barra info-composicao-barra" role="img" ` +
    `aria-label="${esc(ariaBarraMapa(visiveis))}">${segmentos}</div>` +
    `<p class="info-composicao-legenda">${itensLegenda}</p>` +
    `</div>`
  );
}
