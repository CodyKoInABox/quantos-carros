/** Barra empilhada compacta da composição da frota por grupos de tipos. */

import { formatarInteiro } from "./format";
import { esc } from "./html";

/** Chaves exatas das colunas em `frota.json` / `meta.tipos` (exceto TOTAL). */
export const COLUNAS_FROTA_SEM_TOTAL = [
  "AUTOMOVEL",
  "BONDE",
  "CAMINHAO",
  "CAMINHAO TRATOR",
  "CAMINHONETE",
  "CAMIONETA",
  "CHASSI PLATAF",
  "CICLOMOTOR",
  "MICRO-ONIBUS",
  "MOTOCICLETA",
  "MOTONETA",
  "ONIBUS",
  "QUADRICICLO",
  "REBOQUE",
  "SEMI-REBOQUE",
  "SIDE-CAR",
  "OUTROS",
  "TRATOR ESTEI",
  "TRATOR RODAS",
  "TRICICLO",
  "UTILITARIO",
] as const;

export type IdGrupoComposicao =
  "automoveis" | "motos" | "caminhonetes" | "caminhoes" | "outros";

export interface GrupoComposicaoDef {
  id: IdGrupoComposicao;
  rotulo: string;
  /** Colunas somadas no grupo; vazio em "outros" (resto do TOTAL). */
  colunas: readonly string[];
}

/**
 * Cinco grupos fixos. "Outros" cobre o restante do TOTAL para a soma fechar
 * em 100% sem contar duas vezes as colunas dos quatro primeiros grupos.
 */
export const GRUPOS_COMPOSICAO: readonly GrupoComposicaoDef[] = [
  { id: "automoveis", rotulo: "Automóveis", colunas: ["AUTOMOVEL"] },
  {
    id: "motos",
    rotulo: "Motos e motonetas",
    colunas: [
      "MOTOCICLETA",
      "MOTONETA",
      "CICLOMOTOR",
      "TRICICLO",
      "QUADRICICLO",
    ],
  },
  {
    id: "caminhonetes",
    rotulo: "Caminhonetes e utilitários",
    colunas: ["CAMINHONETE", "CAMIONETA", "UTILITARIO"],
  },
  {
    id: "caminhoes",
    rotulo: "Caminhões e ônibus",
    colunas: ["CAMINHAO", "CAMINHAO TRATOR", "ONIBUS", "MICRO-ONIBUS"],
  },
  {
    id: "outros",
    rotulo: "Outros",
    colunas: [
      "REBOQUE",
      "SEMI-REBOQUE",
      "OUTROS",
      "BONDE",
      "CHASSI PLATAF",
      "SIDE-CAR",
      "TRATOR ESTEI",
      "TRATOR RODAS",
    ],
  },
];

export interface FatiaComposicao {
  id: IdGrupoComposicao;
  rotulo: string;
  quantidade: number;
  percentual: number;
}

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function somaColunas(
  valores: Readonly<Record<string, number>>,
  colunas: readonly string[],
): number {
  let s = 0;
  for (const c of colunas) s += valores[c] ?? 0;
  return s;
}

/** Monta o mapa coluna → quantidade a partir de `frota.colunas` e uma linha. */
export function valoresPorTipoDeLinha(
  colunas: readonly string[],
  linha: readonly number[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (let i = 0; i < colunas.length; i++) {
    const nome = colunas[i]!;
    if (nome === "TOTAL") continue;
    out[nome] = linha[i] ?? 0;
  }
  return out;
}

/**
 * Agrupa os tipos em 5 faixas. "Outros" = `total − soma(4 grupos)`, ≥ 0.
 * Com `total <= 0`, devolve `[]`.
 */
export function calcularComposicaoFrota(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
): FatiaComposicao[] {
  if (!(total > 0)) return [];

  const principais = GRUPOS_COMPOSICAO.slice(0, 4);
  let somaPrincipais = 0;
  const fatias: FatiaComposicao[] = principais.map((g) => {
    const quantidade = somaColunas(valoresPorTipo, g.colunas);
    somaPrincipais += quantidade;
    return {
      id: g.id,
      rotulo: g.rotulo,
      quantidade,
      percentual: (quantidade / total) * 100,
    };
  });

  const outrosQtd = Math.max(0, total - somaPrincipais);
  const outros = GRUPOS_COMPOSICAO[4]!;
  fatias.push({
    id: outros.id,
    rotulo: outros.rotulo,
    quantidade: outrosQtd,
    percentual: (outrosQtd / total) * 100,
  });

  return fatias;
}

function formatarPct(p: number): string {
  return `${pct1.format(p)}%`;
}

function rotuloTooltip(f: FatiaComposicao): string {
  return `${f.rotulo}: ${formatarInteiro(f.quantidade)} (${formatarPct(f.percentual)})`;
}

/** HTML da barra empilhada + legenda compacta (omite faixas com 0 veículos). */
export function renderizarComposicaoFrota(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
): string {
  const todas = calcularComposicaoFrota(valoresPorTipo, total);
  const visiveis = todas.filter((f) => f.quantidade > 0);
  if (!visiveis.length) return "";

  const aria = `Composição da frota: ${visiveis
    .map((f) => `${f.rotulo} ${formatarPct(f.percentual)}`)
    .join("; ")}`;

  const segmentos = visiveis
    .map(
      (f) =>
        `<span class="composicao-seg composicao-seg--${f.id}" style="flex-grow:${f.quantidade}" title="${esc(rotuloTooltip(f))}"></span>`,
    )
    .join("");

  const itensLegenda = visiveis
    .map(
      (f) =>
        `<li class="composicao-item">` +
        `<span class="composicao-ponto composicao-ponto--${f.id}" aria-hidden="true"></span>` +
        `<span class="composicao-rotulo">${esc(f.rotulo)}</span>` +
        `<span class="composicao-pct">${esc(formatarPct(f.percentual))}</span>` +
        `<span class="composicao-qtd">${esc(formatarInteiro(f.quantidade))}</span>` +
        `</li>`,
    )
    .join("");

  return (
    `<div class="composicao-frota">` +
    `<h4 class="composicao-titulo">Composição da frota</h4>` +
    `<div class="composicao-barra" role="img" aria-label="${esc(aria)}">${segmentos}</div>` +
    `<ul class="composicao-legenda">${itensLegenda}</ul>` +
    `</div>`
  );
}
