/**
 * Camada visual compartilhada das dimensões SENATRAN (cor, idade da frota,
 * links para #/pesquisa) usada em município, estado, região, Brasil e exclusivos.
 */

import "./dimensoes-moderno.css";
import "./dim-visual-moderno.css";
import "./dimensoes-frota-moderno.css";
import { htmlBarraProporcionalSparklines } from "./barras-sparklines";
import { esc } from "./html";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type LocalPesquisa,
} from "./pesquisa";

/** Dimensões densas com filtro direto em `#/pesquisa`. */
export type DimPesquisa =
  "cor" | "combustivel" | "potencia" | "especie" | "eixos" | "restricao";

/** Quantas linhas ficam visíveis antes do `<details>` "Ver todos". */
export const LIMITE_DIM_VISIVEL = 8;

/** Slugs de cor com amostra visual óbvia (de `dim/meta.json`). */
export const AMOSTRAS_COR: Readonly<Record<string, string>> = {
  branca: "#f8f8f8",
  preta: "#1c1c1c",
  prata: "#c0c0c0",
  vermelha: "#c62828",
  cinza: "#7a7a7a",
  azul: "#1f5fbf",
  verde: "#2e7d32",
  bege: "#d9c7a3",
  amarela: "#f2c200",
  marrom: "#6d4c41",
  laranja: "#ef6c00",
  roxa: "#6a1b9a",
  dourada: "#c9a227",
  rosa: "#e58bb5",
  grena: "#6b1f2b",
};

/** Cores sem amostra sólida (rótulo só; bolinha tracejada). */
export const CORES_SEM_AMOSTRA = new Set([
  "sem-informacao",
  "nao-identificado",
]);

/**
 * Cores claras: classe `.amostra-clara` reforça a borda no fundo claro e no
 * escuro (branco/prata/bege/amarelo/dourado).
 */
export const CORES_CLARAS = new Set([
  "branca",
  "prata",
  "bege",
  "amarela",
  "dourada",
]);

/** Slug com gradiente discreto em CSS (`.amostra-fantasia`). */
export const SLUG_COR_FANTASIA = "fantasia";

export type EstiloAmostraCor =
  { tipo: "solida"; cor: string } | { tipo: "fantasia" } | { tipo: "vazia" };

/** Resolve o estilo visual da bolinha a partir do slug oficial. */
export function estiloAmostraCor(slug: string): EstiloAmostraCor {
  if (slug === SLUG_COR_FANTASIA) return { tipo: "fantasia" };
  const cor = AMOSTRAS_COR[slug];
  if (cor) return { tipo: "solida", cor };
  return { tipo: "vazia" };
}

/**
 * HTML da bolinha decorativa (`aria-hidden`). Contraste da borda vem de
 * `--cor-borda-amostra-forte` e, em cores claras, de `.amostra-clara`.
 */
export function htmlAmostraCor(slug: string): string {
  const estilo = estiloAmostraCor(slug);
  if (estilo.tipo === "fantasia") {
    return `<span class="amostra-cor amostra-fantasia" aria-hidden="true"></span>`;
  }
  if (estilo.tipo === "solida") {
    const clara = CORES_CLARAS.has(slug) ? " amostra-clara" : "";
    return `<span class="amostra-cor${clara}" style="background:${estilo.cor}" aria-hidden="true"></span>`;
  }
  return `<span class="amostra-cor amostra-vazia" aria-hidden="true"></span>`;
}

/**
 * Célula de categoria com rótulo truncável (ellipsis no CSS) e amostra
 * opcional. `title` repetido para tooltip quando o texto é cortado.
 */
export function htmlCategoriaDim(
  rotulo: string,
  op: { amostraSlug?: string } = {},
): string {
  const amostra = op.amostraSlug ? htmlAmostraCor(op.amostraSlug) : "";
  return (
    `<span class="dim-cat">` +
    amostra +
    `<span class="dim-rotulo" title="${esc(rotulo)}">${esc(rotulo)}</span>` +
    `</span>`
  );
}

/**
 * Classes da linha: destaque explícito + topo do ranking (principal).
 */
export function classesLinhaDim(op: {
  destaque?: boolean;
  topo?: boolean;
}): string {
  const partes: string[] = [];
  if (op.destaque) partes.push("destaque");
  if (op.topo) partes.push("dim-topo");
  return partes.length > 0 ? ` class="${partes.join(" ")}"` : "";
}

/** Parte itens em visíveis + cauda longa (recolhida sob demanda). */
export function partirDimVisivel<T>(
  itens: readonly T[],
  limite = LIMITE_DIM_VISIVEL,
): { visiveis: T[]; resto: T[] } {
  if (itens.length <= limite) return { visiveis: [...itens], resto: [] };
  return {
    visiveis: itens.slice(0, limite) as T[],
    resto: itens.slice(limite) as T[],
  };
}

/**
 * Concatena a tabela principal com `<details class="dim-mais">` quando há
 * categorias além do limite. `summary` é texto curto controlado (escapado).
 * `classeExtra` acrescenta classes no `<details>` (ex.: legenda de potência).
 */
export function htmlComDimMais(
  htmlPrincipal: string,
  htmlResto: string | null,
  summary: string,
  classeExtra = "",
): string {
  if (!htmlResto) return htmlPrincipal;
  const classes = ["dim-mais", classeExtra.trim()].filter(Boolean).join(" ");
  return (
    htmlPrincipal +
    `<details class="${classes}">` +
    `<summary>${esc(summary)}</summary>` +
    `<div class="dim-mais-corpo">${htmlResto}</div>` +
    `</details>`
  );
}

/** Cor CSS da bolinha, se houver amostra sólida (exclusivos / KPIs). */
export function corCssAmostra(slug: string): string | undefined {
  return AMOSTRAS_COR[slug];
}

/**
 * Célula com trilha + barra proporcional (`pctLargura` 0–100).
 * A trilha fica em `.barra-trilha` (não no `td`) para não virar pílula alta.
 */
export function htmlBarraDim(pctLargura: number): string {
  return (
    `<td class="barra-celula" aria-hidden="true">` +
    htmlBarraProporcionalSparklines(pctLargura) +
    `</td>`
  );
}

export interface FaixaIdadeResumo {
  qtd: number;
  /** Percentual 0–100 sobre o total com ano informado; null se total = 0. */
  pct: number | null;
}

/** Resumo escaneável da idade a partir de `f_ano_fab_mod` (anos reais). */
export interface ResumoIdadeFrota {
  /** Veículos com ano de fabricação informado (> 0). */
  total: number;
  /** Idade ≤ 5 anos (referência = ano do mês oficial). */
  recente: FaixaIdadeResumo;
  /** Idade de 6 a 14 anos. */
  intermediaria: FaixaIdadeResumo;
  /** Idade ≥ 15 anos. */
  antiga: FaixaIdadeResumo;
}

function faixa(qtd: number, total: number): FaixaIdadeResumo {
  return {
    qtd,
    pct: total > 0 ? (qtd / total) * 100 : null,
  };
}

/**
 * Calcula % recente / intermediária / antiga só com anos reais presentes no
 * mapa (ano ≤ 0 fica de fora). `anoRef` = ano do mês em `dim/meta.json`.
 */
export function resumirIdadeFrota(
  anos: Map<number, number> | undefined,
  anoRef: number,
): ResumoIdadeFrota {
  let recente = 0;
  let intermediaria = 0;
  let antiga = 0;
  let total = 0;
  if (anos) {
    for (const [ano, q] of anos) {
      if (ano <= 0 || q <= 0) continue;
      total += q;
      const idade = anoRef - ano;
      if (idade <= 5) recente += q;
      else if (idade >= 15) antiga += q;
      else intermediaria += q;
    }
  }
  return {
    total,
    recente: faixa(recente, total),
    intermediaria: faixa(intermediaria, total),
    antiga: faixa(antiga, total),
  };
}

const pctUmaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const pctDuasCasas = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Percentual de participação 0–100 em pt-BR.
 * Frações positivas abaixo da casa decimal exibida viram "< 0,1%" / "< 0,01%"
 * (evita "0,0%" / "0,00%" falso); zero real permanece "0,0%" / "0,00%";
 * null → "–". O texto já inclui "%"; não concatenar outro.
 */
export function formatarPctParticipacao(
  pct: number | null,
  casas: 1 | 2 = 1,
): string {
  if (pct === null) return "–";
  if (pct === 0) return casas === 1 ? "0,0%" : "0,00%";
  const limiar = casas === 1 ? 0.1 : 0.01;
  if (pct > 0 && pct < limiar) return casas === 1 ? "< 0,1%" : "< 0,01%";
  const fmt = casas === 1 ? pctUmaCasa : pctDuasCasas;
  return `${fmt.format(pct)}%`;
}

/** Formata percentual 0–100 no padrão das tabelas de perfil (1 casa). */
export function formatarPctIdade(pct: number | null): string {
  return formatarPctParticipacao(pct, 1);
}

/** Pílulas/KPIs curtos acima das barras de ano. */
export function htmlResumoIdadePilulas(resumo: ResumoIdadeFrota): string {
  const item = (rotulo: string, f: FaixaIdadeResumo) =>
    `<li><span class="dim-idade-rotulo">${esc(rotulo)}</span>` +
    `<span class="dim-idade-valor">${esc(formatarPctIdade(f.pct))}</span></li>`;
  return (
    `<ul class="dim-idade-pilulas" aria-label="Resumo da idade da frota">` +
    item("Recente (até 5 anos)", resumo.recente) +
    item("Intermediária (6–14 anos)", resumo.intermediaria) +
    item("Mais antiga (15+ anos)", resumo.antiga) +
    `</ul>`
  );
}

/** Campos de `EstadoPesquisa` alinhados a cada dimensão densa. */
const CAMPO_DIM: Record<DimPesquisa, DimPesquisa> = {
  cor: "cor",
  combustivel: "combustivel",
  potencia: "potencia",
  especie: "especie",
  eixos: "eixos",
  restricao: "restricao",
};

/** `#/pesquisa` com local + categoria (parâmetros reais de `pesquisa.ts`). */
export function hashPesquisaDimensao(
  local: LocalPesquisa,
  dim: DimPesquisa,
  slug: string,
): string {
  const campo = CAMPO_DIM[dim];
  return hashPesquisa({
    ...ESTADO_PESQUISA_PADRAO,
    local,
    [campo]: slug,
  });
}

/** Converte escopo territorial das páginas de perfil em `LocalPesquisa`. */
export function localPesquisaTerritorio(
  escopo:
    | { tipo: "brasil" }
    | { tipo: "regiao"; slug: string }
    | { tipo: "estado"; uf: string }
    | { tipo: "uf"; uf: string }
    | { tipo: "municipio"; codigo: string },
): LocalPesquisa {
  if (escopo.tipo === "brasil") return { tipo: "brasil" };
  if (escopo.tipo === "regiao") return { tipo: "regiao", slug: escopo.slug };
  if (escopo.tipo === "municipio")
    return { tipo: "municipio", codigo: escopo.codigo };
  return { tipo: "uf", uf: escopo.uf.toUpperCase() };
}

/**
 * Célula com link acessível para explorar a categoria em `#/pesquisa`.
 * Fica na última coluna para não deslocar índices das células numéricas.
 */
export function htmlCelulaExplorarDimensao(
  local: LocalPesquisa,
  dim: DimPesquisa,
  slug: string,
  rotuloDim: string,
  rotuloCat: string,
): string {
  const href = hashPesquisaDimensao(local, dim, slug);
  return (
    `<td class="dim-explorar-celula">` +
    `<a class="dim-explorar" href="${esc(href)}">Pesquisar` +
    `<span class="sr-only">: ${esc(rotuloDim)} ${esc(rotuloCat)}</span></a>` +
    `</td>`
  );
}

/** Cabeçalho da coluna "Pesquisar" (só leitores de tela). */
export function htmlCabecalhoExplorar(): string {
  return `<th scope="col"><span class="sr-only">Pesquisar</span></th>`;
}
