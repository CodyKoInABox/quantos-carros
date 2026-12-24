/**
 * Filtro por porte populacional (faixas IBGE) no ranking de municípios.
 * Contas puras + markup do `<select>` recolhível; estilos base em
 * `ranking-porte.css` e polimento em `ranking-territorio-moderno.css` /
 * `ranking-estados-ux-moderno.css`.
 */

import "./ranking-territorio-moderno.css";
import "./ranking-estados-ux-moderno.css";

import { esc } from "./html";
import type {
  EstadoRankingMunicipios,
  PorteMunicipio,
} from "./ranking-municipios-estado";

export type { PorteMunicipio };

/** Classe do `<details>` de porte (divulgação progressiva). */
export const CLASSE_PORTE_RECOLHIVEL = "reux-porte";

/**
 * Recorte de porte / população mínima / UF / região ativo?
 * Usado para estado vazio com ação "Limpar filtros" (ex.: AC + 500k+).
 */
export function recortePorteOuGeoAtivo(
  e: Pick<EstadoRankingMunicipios, "porte" | "uf" | "pop" | "regiao">,
): boolean {
  return !!e.porte || !!e.uf || e.pop > 0 || !!e.regiao;
}

/**
 * Faixas sem sobreposição (limite superior exclusivo, exceto 500k+).
 * Slug canônico na URL: `acima-500k` (alias de leitura: `500k+`).
 */
export const FAIXAS_PORTE: readonly {
  slug: PorteMunicipio;
  rotulo: string;
}[] = [
  { slug: "", rotulo: "Todos os portes" },
  { slug: "ate-20k", rotulo: "Até 20 mil hab." },
  { slug: "20k-100k", rotulo: "20 mil a 100 mil hab." },
  { slug: "100k-500k", rotulo: "100 mil a 500 mil hab." },
  { slug: "acima-500k", rotulo: "Acima de 500 mil hab." },
];

const PORTES_NUMERICOS: readonly Exclude<PorteMunicipio, "">[] = [
  "ate-20k",
  "20k-100k",
  "100k-500k",
  "acima-500k",
];

/** Alias legível → slug canônico escrito na URL. */
const ALIASES_PORTE: Readonly<Record<string, Exclude<PorteMunicipio, "">>> = {
  "500k+": "acima-500k",
  "acima-500k": "acima-500k",
  "ate-20k": "ate-20k",
  "20k-100k": "20k-100k",
  "100k-500k": "100k-500k",
};

/**
 * Porte da população. `null` quando `pop <= 0` / ausente — não entra em
 * nenhuma faixa numérica.
 */
export function porteDaPopulacao(
  pop: number,
): Exclude<PorteMunicipio, ""> | null {
  if (!(pop > 0)) return null;
  if (pop < 20_000) return "ate-20k";
  if (pop < 100_000) return "20k-100k";
  if (pop < 500_000) return "100k-500k";
  return "acima-500k";
}

/** O município passa no filtro de porte? `porte === ""` aceita todos. */
export function municipioNoPorte(pop: number, porte: PorteMunicipio): boolean {
  if (!porte) return true;
  return porteDaPopulacao(pop) === porte;
}

/**
 * Lê `?porte=` da query. Aceita slugs canônicos e o alias `500k+`
 * (`500k%2B` ou `500k+` — este último vira `"500k "` via URLSearchParams).
 * Valor inválido / ausente → todos os portes (`""`).
 */
export function lerPorteQuery(v: string | null | undefined): PorteMunicipio {
  if (v == null || v === "") return "";
  // "+" na query vira espaço; "500k%2B" chega intacto.
  if (v === "500k " || v.trim() === "500k+") return "acima-500k";
  const alias = ALIASES_PORTE[v];
  if (alias) return alias;
  return PORTES_NUMERICOS.includes(v as Exclude<PorteMunicipio, "">)
    ? (v as PorteMunicipio)
    : "";
}

/** Rótulo amigável do porte ativo, ou `null` quando é o padrão. */
export function rotuloPorte(porte: PorteMunicipio): string | null {
  if (!porte) return null;
  return FAIXAS_PORTE.find((f) => f.slug === porte)?.rotulo ?? porte;
}

/**
 * Porte populacional em `<details>` leve: fechado no padrão, aberto quando
 * há faixa ativa — sem poluir o topo do painel de filtros.
 * `id` padrão: `rm-porte` (ranking de municípios).
 */
export function htmlSelectPorteRanking(opcoes: {
  id?: string;
  valor: PorteMunicipio;
  ariaLabel?: string;
  className?: string;
}): string {
  const id = opcoes.id ?? "rm-porte";
  const aria = opcoes.ariaLabel ?? "Filtrar por porte populacional";
  const classeLabel = opcoes.className
    ? `rm-porte-filtro ${opcoes.className}`
    : "rm-porte-filtro";
  const sel = (v: boolean) => (v ? " selected" : "");
  const ativo = !!opcoes.valor;
  const resumo = rotuloPorte(opcoes.valor) ?? "Todos os portes";
  return (
    `<details class="${CLASSE_PORTE_RECOLHIVEL}"` +
    (ativo ? " open" : "") +
    ` data-reux-porte>` +
    `<summary class="reux-porte-sumario">` +
    `<span class="rm-porte-filtro-rotulo">Porte</span>` +
    `<span class="reux-porte-resumo">${esc(resumo)}</span>` +
    `</summary>` +
    `<div class="reux-porte-corpo">` +
    `<label class="${esc(classeLabel)}" for="${esc(id)}">` +
    `<span class="sr-only">${esc(aria)}</span> ` +
    `<select id="${esc(id)}" aria-label="${esc(aria)}">` +
    FAIXAS_PORTE.map(
      (f) =>
        `<option value="${esc(f.slug)}"${sel(f.slug === opcoes.valor)}>` +
        `${esc(f.rotulo)}</option>`,
    ).join("") +
    `</select></label></div></details>`
  );
}
