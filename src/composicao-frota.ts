/** Barra empilhada compacta da composição da frota por grupos de tipos. */

import "./composicao-parecidas-moderno.css";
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

/**
 * Grupos principais (carros × motos) — sempre visíveis na legenda quando a
 * divulgação progressiva está ativa. Demais grupos vão sob `<details>`.
 */
export const GRUPOS_LEGENDA_PRINCIPAIS: ReadonlySet<IdGrupoComposicao> =
  new Set(["automoveis", "motos"]);

/** Summary do `<details>` com os grupos secundários da composição. */
export function rotuloVerMaisGrupos(n: number): string {
  return n === 1 ? "Ver mais 1 grupo" : `Ver mais ${n} grupos`;
}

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

/**
 * Rótulo do grupo com maior quantidade na composição (ex.: `"Automóveis"`).
 * Empate: o primeiro na ordem de `GRUPOS_COMPOSICAO`. Null se a frota for vazia.
 */
export function tipoDominanteFrota(
  valoresPorTipo: Readonly<Record<string, number>>,
  total: number,
): string | null {
  const fatias = calcularComposicaoFrota(valoresPorTipo, total).filter(
    (f) => f.quantidade > 0,
  );
  if (!fatias.length) return null;
  let melhor = fatias[0]!;
  for (let i = 1; i < fatias.length; i++) {
    const f = fatias[i]!;
    if (f.quantidade > melhor.quantidade) melhor = f;
  }
  return melhor.rotulo;
}

function formatarPct(p: number): string {
  return `${pct1.format(p)}%`;
}

function rotuloTooltip(f: FatiaComposicao): string {
  return `${f.rotulo}: ${formatarInteiro(f.quantidade)} (${formatarPct(f.percentual)})`;
}

/** Item de legenda (rótulo + % + quantidade). */
function htmlItemLegenda(f: FatiaComposicao): string {
  return (
    `<li class="composicao-item">` +
    `<span class="composicao-ponto composicao-ponto--${f.id}" aria-hidden="true"></span>` +
    `<span class="composicao-rotulo">${esc(f.rotulo)}</span>` +
    `<span class="composicao-pct">${esc(formatarPct(f.percentual))}</span>` +
    `<span class="composicao-qtd">${esc(formatarInteiro(f.quantidade))}</span>` +
    `</li>`
  );
}

/**
 * Parte a legenda em principais (carros/motos) + secundários.
 * Sem principais ou sem secundários → tudo em `visiveis` (sem cauda).
 */
export function partirLegendaComposicao(fatias: readonly FatiaComposicao[]): {
  visiveis: FatiaComposicao[];
  resto: FatiaComposicao[];
} {
  const principais = fatias.filter((f) => GRUPOS_LEGENDA_PRINCIPAIS.has(f.id));
  const secundarios = fatias.filter(
    (f) => !GRUPOS_LEGENDA_PRINCIPAIS.has(f.id),
  );
  if (!principais.length || !secundarios.length) {
    return { visiveis: [...fatias], resto: [] };
  }
  return { visiveis: principais, resto: secundarios };
}

/** Legenda completa ou com tipos secundários sob `<details>`. */
function htmlLegendaProgressiva(visiveis: readonly FatiaComposicao[]): string {
  const { visiveis: legVis, resto: legResto } =
    partirLegendaComposicao(visiveis);
  const listaPrincipal =
    `<ul class="composicao-legenda">` +
    legVis.map(htmlItemLegenda).join("") +
    `</ul>`;
  if (!legResto.length) return listaPrincipal;
  const summary = rotuloVerMaisGrupos(legResto.length);
  return (
    listaPrincipal +
    `<details class="cp-mais">` +
    `<summary>${esc(summary)}</summary>` +
    `<div class="cp-mais-corpo">` +
    `<ul class="composicao-legenda">` +
    legResto.map(htmlItemLegenda).join("") +
    `</ul>` +
    `</div>` +
    `</details>`
  );
}

/**
 * HTML da barra empilhada + legenda compacta (omite faixas com 0 veículos).
 * Legenda com divulgação progressiva: automóveis/motos à vista; demais sob
 * “Ver mais N grupos”. A barra empilhada continua completa.
 */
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

  return (
    `<div class="composicao-frota cp-moderno">` +
    `<h4 class="composicao-titulo">Composição da frota</h4>` +
    `<div class="composicao-barra" role="img" aria-label="${esc(aria)}">${segmentos}</div>` +
    htmlLegendaProgressiva(visiveis) +
    `</div>`
  );
}

export interface ItemComposicaoComparativa {
  rotulo: string;
  /** Quantidades por coluna SENATRAN; `TOTAL` opcional (senão soma as demais). */
  frota: Readonly<Record<string, number>>;
  /** Cor do item no comparador (ponto ao lado do rótulo). */
  cor?: string;
}

/** Total da frota: usa `TOTAL` se existir; senão soma as demais chaves. */
export function totalDaFrota(frota: Readonly<Record<string, number>>): number {
  if (Object.prototype.hasOwnProperty.call(frota, "TOTAL")) {
    return frota.TOTAL ?? 0;
  }
  let s = 0;
  for (const v of Object.values(frota)) s += v || 0;
  return s;
}

function segmentosBarra(visiveis: readonly FatiaComposicao[]): string {
  return visiveis
    .map(
      (f) =>
        `<span class="composicao-seg composicao-seg--${f.id}" style="flex-grow:${f.quantidade}" title="${esc(rotuloTooltip(f))}"></span>`,
    )
    .join("");
}

function ariaComposicao(
  prefixo: string,
  visiveis: readonly FatiaComposicao[],
): string {
  return `${prefixo}: ${visiveis
    .map((f) => `${f.rotulo} ${formatarPct(f.percentual)}`)
    .join("; ")}`;
}

/**
 * Barras empilhadas lado a lado para o Comparador (cidades/estados/regiões).
 * Uma barra por item + legenda compartilhada. `""` se nenhum item tiver frota > 0.
 */
export function renderizarComposicaoComparativa(
  itens: ReadonlyArray<ItemComposicaoComparativa>,
): string {
  if (!itens.length) return "";

  type Linha = {
    rotulo: string;
    cor?: string;
    total: number;
    visiveis: FatiaComposicao[];
  };

  const linhas: Linha[] = [];
  const idsLegenda = new Set<IdGrupoComposicao>();

  for (const item of itens) {
    const total = totalDaFrota(item.frota);
    if (!(total > 0)) continue;
    const visiveis = calcularComposicaoFrota(item.frota, total).filter(
      (f) => f.quantidade > 0,
    );
    if (!visiveis.length) continue;
    for (const f of visiveis) idsLegenda.add(f.id);
    linhas.push({
      rotulo: item.rotulo,
      cor: item.cor,
      total,
      visiveis,
    });
  }

  if (!linhas.length) return "";

  const barras = linhas
    .map((l) => {
      const ponto =
        l.cor !== undefined
          ? `<span class="composicao-cmp-cor" style="--cmp-cor:${l.cor}" aria-hidden="true"></span>`
          : "";
      const aria = ariaComposicao(
        `Composição da frota de ${l.rotulo}`,
        l.visiveis,
      );
      return (
        `<li class="composicao-cmp-linha">` +
        `<div class="composicao-cmp-meta">` +
        ponto +
        `<span class="composicao-cmp-rotulo">${esc(l.rotulo)}</span>` +
        `<span class="composicao-cmp-total">${esc(formatarInteiro(l.total))}</span>` +
        `</div>` +
        `<div class="composicao-barra" role="img" aria-label="${esc(aria)}">${segmentosBarra(l.visiveis)}</div>` +
        `</li>`
      );
    })
    .join("");

  const itensLegenda = GRUPOS_COMPOSICAO.filter((g) => idsLegenda.has(g.id))
    .map(
      (g) =>
        `<li class="composicao-item">` +
        `<span class="composicao-ponto composicao-ponto--${g.id}" aria-hidden="true"></span>` +
        `<span class="composicao-rotulo">${esc(g.rotulo)}</span>` +
        `</li>`,
    )
    .join("");

  return (
    `<div class="composicao-frota composicao-frota--comparativa cp-moderno">` +
    `<h4 class="composicao-titulo">Composição da frota</h4>` +
    `<p class="composicao-sub">Participação dos grupos de tipos em cada lugar.</p>` +
    `<ul class="composicao-cmp-lista">${barras}</ul>` +
    `<ul class="composicao-legenda">${itensLegenda}</ul>` +
    `</div>`
  );
}
