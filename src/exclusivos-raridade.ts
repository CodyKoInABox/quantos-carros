/**
 * Faixas de raridade e badges geográficos para exclusivos (marca/modelo).
 * Totais vêm do índice SENATRAN — nada é inventado aqui.
 */

import { esc } from "./html";
import "./exclusivos-detalhe-moderno.css";

/**
 * Filtro de faixa de unidades no Brasil (URL `?raridade=`).
 * Chips rápidos: `todos` | `unico` | `de2a5` | `de6a10` (limiar editorial 10).
 * Legado (ainda lido/escrito): `ate5` | `ate20` | `acima20`.
 */
export type FaixaRaridadeExclusivos =
  "todos" | "unico" | "de2a5" | "de6a10" | "ate5" | "ate20" | "acima20";

/** Nível de selo visual (só para totais ≤ 20). */
export type NivelRaridadeExclusivos = "unico" | "ultrararo" | "raro";

/**
 * Chips rápidos da listagem principal de `#/exclusivos`
 * (Todos · 1 único · 2 a 5 · 6 a 10 — alinhado ao limiar editorial de 10).
 */
export const CHIPS_RARIDADE_EXCLUSIVOS: readonly {
  valor: FaixaRaridadeExclusivos;
  rotulo: string;
}[] = [
  { valor: "todos", rotulo: "Todos" },
  { valor: "unico", rotulo: "1 único no Brasil" },
  { valor: "de2a5", rotulo: "2 a 5 unidades" },
  { valor: "de6a10", rotulo: "6 a 10 unidades" },
];

/** Todas as faixas válidas (chips + legado na URL). */
export const FAIXAS_RARIDADE_EXCLUSIVOS: readonly {
  valor: FaixaRaridadeExclusivos;
  rotulo: string;
}[] = [
  ...CHIPS_RARIDADE_EXCLUSIVOS,
  { valor: "ate5", rotulo: "Até 5 unidades" },
  { valor: "ate20", rotulo: "Até 20 unidades" },
  { valor: "acima20", rotulo: "Acima de 20" },
];

const SET_FAIXAS = new Set<string>(
  FAIXAS_RARIDADE_EXCLUSIVOS.map((f) => f.valor),
);

const SET_CHIPS = new Set<string>(
  CHIPS_RARIDADE_EXCLUSIVOS.map((f) => f.valor),
);

export function ehFaixaRaridadeExclusivos(
  v: string,
): v is FaixaRaridadeExclusivos {
  return SET_FAIXAS.has(v);
}

/** Valor usado nos chips rápidos (exclui legado `ate5`/`ate20`/`acima20`). */
export function ehChipRaridadeExclusivos(
  v: string,
): v is "todos" | "unico" | "de2a5" | "de6a10" {
  return SET_CHIPS.has(v);
}

/**
 * Selo de raridade pelo total nacional do modelo/marca.
 * 1 → Único no Brasil; 2–5 → Ultrarraro; 6–20 → Raro; demais → null.
 */
export function nivelRaridadeExclusivos(
  total: number,
): NivelRaridadeExclusivos | null {
  if (!(total > 0) || !Number.isFinite(total)) return null;
  if (total === 1) return "unico";
  if (total <= 5) return "ultrararo";
  if (total <= 20) return "raro";
  return null;
}

export function rotuloNivelRaridadeExclusivos(
  nivel: NivelRaridadeExclusivos,
): string {
  if (nivel === "unico") return "Único no Brasil";
  if (nivel === "ultrararo") return "Ultrarraro";
  return "Raro";
}

/** Badge pronto para UI (ou null se o total não for raro ≤ 20). */
export function badgeRaridadeExclusivos(
  total: number,
): { nivel: NivelRaridadeExclusivos; rotulo: string } | null {
  const nivel = nivelRaridadeExclusivos(total);
  if (!nivel) return null;
  return { nivel, rotulo: rotuloNivelRaridadeExclusivos(nivel) };
}

/** Classes CSS do selo de raridade (`exc-badge-raridade--unico`, …). */
export function classeBadgeRaridadeExclusivos(
  nivel: NivelRaridadeExclusivos,
): string {
  return `exc-badge-raridade exc-badge-raridade--${nivel}`;
}

/**
 * HTML do selo de raridade a partir do total nacional.
 * `""` se o total não for raro (≤ 20). Nunca inventa unidades.
 */
export function htmlBadgeRaridadeExclusivos(total: number): string {
  const badge = badgeRaridadeExclusivos(total);
  if (!badge) return "";
  return (
    `<span class="${classeBadgeRaridadeExclusivos(badge.nivel)}">` +
    `${esc(badge.rotulo)}</span>`
  );
}

/**
 * Legenda das faixas de raridade sob demanda (divulgação progressiva).
 * Texto editorial fixo — não mistura carros e motos.
 */
export function htmlLegendaRaridadeExclusivos(): string {
  const itens: { nivel: NivelRaridadeExclusivos; faixa: string }[] = [
    { nivel: "unico", faixa: "1 unidade no Brasil" },
    { nivel: "ultrararo", faixa: "2 a 5 unidades" },
    { nivel: "raro", faixa: "6 a 20 unidades" },
  ];
  const lis = itens
    .map(
      (i) =>
        `<li>` +
        `<span class="${classeBadgeRaridadeExclusivos(i.nivel)}">` +
        `${esc(rotuloNivelRaridadeExclusivos(i.nivel))}</span>` +
        `<span>${esc(i.faixa)}</span>` +
        `</li>`,
    )
    .join("");
  return (
    `<details class="exc-raridade-legenda">` +
    `<summary>O que significam os selos de raridade</summary>` +
    `<ul class="exc-raridade-legenda-lista" aria-label="Faixas de raridade">` +
    lis +
    `</ul></details>`
  );
}

/** O total passa no filtro de faixa? `"todos"` sempre passa. */
export function passaFaixaRaridadeExclusivos(
  total: number,
  faixa: FaixaRaridadeExclusivos,
): boolean {
  if (faixa === "todos") return true;
  if (!(total > 0) || !Number.isFinite(total)) return false;
  if (faixa === "unico") return total === 1;
  if (faixa === "de2a5") return total >= 2 && total <= 5;
  if (faixa === "de6a10") return total >= 6 && total <= 10;
  if (faixa === "ate5") return total <= 5;
  if (faixa === "ate20") return total <= 20;
  return total > 20;
}

export function rotuloFaixaRaridadeExclusivos(
  faixa: FaixaRaridadeExclusivos,
): string {
  return (
    FAIXAS_RARIDADE_EXCLUSIVOS.find((f) => f.valor === faixa)?.rotulo ?? faixa
  );
}

/**
 * Formata fração 0–1 como percentual pt-BR (1 casa).
 * Participações positivas abaixo de 0,1% viram "< 0,1%" (evita "0,0%" falso);
 * zero real permanece "0,0%". O texto já inclui "%".
 */
export function formatarPctConcentracao(pct: number): string {
  if (!(pct >= 0) || !Number.isFinite(pct)) return "";
  const p = pct * 100;
  if (p === 0) return "0,0%";
  if (p > 0 && p < 0.1) return "< 0,1%";
  return (
    p.toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + "%"
  );
}

/**
 * Texto da pegada geográfica (sem inventar cidade).
 * Ex.: `"Em 3 cidades · 2 UFs"`, `"Líder: São Paulo (SP)"`,
 * `"Líder: São Paulo (SP) — 42,5%"` quando `liderPct` (0–1) é informado.
 */
export function badgesPegadaGeografica(opts: {
  qtdCidades: number;
  qtdUfs: number;
  liderNome?: string | null;
  liderUf?: string | null;
  /** Fração 0–1 da concentração na cidade líder (opcional). */
  liderPct?: number | null;
}): string[] {
  const out: string[] = [];
  const cid = opts.qtdCidades;
  const ufs = opts.qtdUfs;
  if (cid > 0 && ufs > 0) {
    const tCid = cid === 1 ? "1 cidade" : `${cid} cidades`;
    const tUf = ufs === 1 ? "1 UF" : `${ufs} UFs`;
    out.push(`Em ${tCid} · ${tUf}`);
  }
  const nome = (opts.liderNome ?? "").trim();
  const uf = (opts.liderUf ?? "").trim().toUpperCase();
  if (nome && uf) {
    const pctTxt =
      opts.liderPct != null && opts.liderPct > 0
        ? formatarPctConcentracao(opts.liderPct)
        : "";
    out.push(
      pctTxt ? `Líder: ${nome} (${uf}) — ${pctTxt}` : `Líder: ${nome} (${uf})`,
    );
  }
  return out;
}

/**
 * Badge da UF líder com concentração (sem inventar).
 * Ex.: `"UF líder: São Paulo (SP) — 55,0%"`.
 */
export function badgeUfLiderConcentracao(opts: {
  nome?: string | null;
  uf?: string | null;
  pct?: number | null;
}): string | null {
  const nome = (opts.nome ?? "").trim();
  const uf = (opts.uf ?? "").trim().toUpperCase();
  if (!nome || !uf) return null;
  const pctTxt =
    opts.pct != null && opts.pct > 0 ? formatarPctConcentracao(opts.pct) : "";
  return pctTxt
    ? `UF líder: ${nome} (${uf}) — ${pctTxt}`
    : `UF líder: ${nome} (${uf})`;
}
