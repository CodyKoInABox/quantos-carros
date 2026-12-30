/**
 * Recentes da busca do topo e sugestões rápidas quando o campo está vazio.
 * Persistidos em localStorage; erros (modo privado, cota, JSON inválido) são ignorados.
 * Markup/CSS moderno: `recentes-busca-moderno.css` (isolado de style.css).
 */

import { esc } from "./html";
import "./busca-global-moderno.css";
import "./recentes-busca-moderno.css";

export const CHAVE_RECENTES = "qc-busca-recentes";
export const MAX_RECENTES = 6;

/** Rótulo acessível do botão Limpar (só aparece com histórico). */
export const ARIA_LIMPAR_RECENTES = "Limpar buscas recentes";
/** Nome acessível da faixa de chips de recentes. */
export const ARIA_FAIXA_RECENTES = "Buscas recentes";
/** Nome acessível da faixa de chips de sugestões. */
export const ARIA_FAIXA_SUGESTOES = "Sugestões rápidas";

export type TipoRecente =
  | "cidade"
  | "marca"
  | "modelo"
  | "estado"
  | "regiao"
  | "brasil"
  | "destaques"
  | "exclusivos";

export interface ItemRecente {
  tipo: TipoRecente;
  nome: string;
  detalhe: string;
  /** Hash da rota, ex.: "#/municipio/3550308-sao-paulo". */
  href: string;
}

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const TIPOS = new Set<string>([
  "cidade",
  "marca",
  "modelo",
  "estado",
  "regiao",
  "brasil",
  "destaques",
  "exclusivos",
]);

function itemValido(v: unknown): v is ItemRecente {
  if (!v || typeof v !== "object") return false;
  const x = v as Record<string, unknown>;
  return (
    typeof x.nome === "string" &&
    x.nome.trim().length > 0 &&
    typeof x.detalhe === "string" &&
    typeof x.href === "string" &&
    x.href.startsWith("#/") &&
    typeof x.tipo === "string" &&
    TIPOS.has(x.tipo)
  );
}

/** Lê os recentes; devolve [] se não houver, estiver corrompido ou o armazenamento falhar. */
export function lerRecentes(
  armazem: Armazem | null = armazemPadrao(),
): ItemRecente[] {
  try {
    const raw = armazem?.getItem(CHAVE_RECENTES);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: ItemRecente[] = [];
    const vistos = new Set<string>();
    for (const it of parsed) {
      if (!itemValido(it) || vistos.has(it.href)) continue;
      vistos.add(it.href);
      out.push({
        tipo: it.tipo,
        nome: it.nome.trim(),
        detalhe: it.detalhe,
        href: it.href,
      });
      if (out.length >= MAX_RECENTES) break;
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Insere o item no topo, remove duplicata pelo `href` e corta em {@link MAX_RECENTES}.
 * Devolve a lista resultante (mesmo se o armazenamento falhar).
 */
export function adicionarRecente(
  item: ItemRecente,
  armazem: Armazem | null = armazemPadrao(),
): ItemRecente[] {
  if (!itemValido(item)) return lerRecentes(armazem);
  const limpo: ItemRecente = {
    tipo: item.tipo,
    nome: item.nome.trim(),
    detalhe: item.detalhe,
    href: item.href,
  };
  const next = [
    limpo,
    ...lerRecentes(armazem).filter((r) => r.href !== limpo.href),
  ].slice(0, MAX_RECENTES);
  try {
    armazem?.setItem(CHAVE_RECENTES, JSON.stringify(next));
  } catch {
    // cota cheia, modo privado etc.
  }
  return next;
}

/** Apaga o histórico local. */
export function limparRecentes(
  armazem: Armazem | null = armazemPadrao(),
): void {
  try {
    armazem?.removeItem(CHAVE_RECENTES);
  } catch {
    // ignore
  }
}

/** Atalhos curados exibidos quando o campo está vazio e sem recentes. */
export const SUGESTOES_RAPIDAS: readonly ItemRecente[] = [
  {
    tipo: "cidade",
    nome: "São Paulo",
    detalhe: "SP",
    href: "#/municipio/3550308-sao-paulo",
  },
  {
    tipo: "estado",
    nome: "Estado de Minas Gerais",
    detalhe: "MG",
    href: "#/estado/MG",
  },
  {
    tipo: "modelo",
    nome: "Volkswagen Gol",
    detalhe: "modelo",
    href: "#/modelo/volkswagen/gol",
  },
  {
    tipo: "marca",
    nome: "BYD",
    detalhe: "marca",
    href: "#/marca/byd",
  },
  {
    tipo: "destaques",
    nome: "Destaques e recordes",
    detalhe: "página",
    href: "#/destaques",
  },
];

/** Nome acessível do chip (nome + detalhe, pt-BR). */
export function rotuloAriaChipRecente(
  item: Pick<ItemRecente, "nome" | "detalhe">,
): string {
  const detalhe = item.detalhe.trim();
  return detalhe ? `${item.nome.trim()} — ${detalhe}` : item.nome.trim();
}

/**
 * Botão discreto "Limpar" do histórico de recentes.
 * Só deve ser renderizado quando houver itens (divulgação progressiva).
 */
export function htmlBotaoLimparRecentes(): string {
  return (
    `<button type="button" class="busca-limpar rb-limpar" data-busca-limpar ` +
    `aria-label="${esc(ARIA_LIMPAR_RECENTES)}">Limpar</button>`
  );
}

/** Cabeçalho "Recentes" (+ Limpar só com histórico). */
export function htmlCabecalhoRecentes(comLimpar = true): string {
  return (
    `<li class="busca-cabecalho rb-cabecalho" role="presentation">` +
    `<span class="rb-titulo">Recentes</span>` +
    (comLimpar ? htmlBotaoLimparRecentes() : "") +
    `</li>`
  );
}

/** Cabeçalho "Sugestões rápidas" (sem Limpar). */
export function htmlCabecalhoSugestoes(): string {
  return (
    `<li class="busca-cabecalho rb-cabecalho" role="presentation">` +
    `<span class="rb-titulo">Sugestões rápidas</span>` +
    `</li>`
  );
}

/**
 * Chip enxuto de recente/sugestão (`role="option"` do combobox).
 * Truncamento visual no nome; `aria-label` e `title` guardam o texto completo.
 */
export function htmlChipRecente(
  item: ItemRecente,
  i: number,
  id = "busca-cidades",
): string {
  const aria = rotuloAriaChipRecente(item);
  const nome = item.nome.trim();
  return (
    `<li id="${esc(id)}-op-${i}" role="option" aria-selected="false" ` +
    `class="rb-chip" data-i="${i}" data-tipo="${esc(item.tipo)}" data-rb-chip ` +
    `aria-label="${esc(aria)}" title="${esc(nome)}">` +
    `<span class="rb-chip-nome">${esc(nome)}</span>` +
    `<span class="rb-chip-detalhe">${esc(item.detalhe)}</span>` +
    `</li>`
  );
}

export type OpcoesFaixaRecentes = {
  /** Prefixo de id das opções (padrão "busca-cidades"). */
  id?: string;
  /** Índice inicial dos `data-i` / ids (padrão 0). */
  indiceInicial?: number;
  /** Inclui botão Limpar no cabeçalho (padrão: true se houver itens). */
  comLimpar?: boolean;
};

/**
 * Faixa completa: cabeçalho + chips de recentes.
 * Devolve string vazia se `itens` estiver vazio (não polui o painel).
 */
export function htmlFaixaRecentes(
  itens: readonly ItemRecente[],
  opcoes: OpcoesFaixaRecentes = {},
): string {
  if (!itens.length) return "";
  const id = opcoes.id ?? "busca-cidades";
  const base = opcoes.indiceInicial ?? 0;
  const comLimpar = opcoes.comLimpar ?? true;
  const chips = itens
    .map((item, j) => htmlChipRecente(item, base + j, id))
    .join("");
  return htmlCabecalhoRecentes(comLimpar) + chips;
}

/**
 * Faixa de sugestões rápidas (cabeçalho + chips curados).
 * Usada quando não há recentes no painel vazio.
 */
export function htmlFaixaSugestoesRapidas(
  opcoes: Omit<OpcoesFaixaRecentes, "comLimpar"> = {},
): string {
  const id = opcoes.id ?? "busca-cidades";
  const base = opcoes.indiceInicial ?? 0;
  const chips = SUGESTOES_RAPIDAS.map((item, j) =>
    htmlChipRecente(item, base + j, id),
  ).join("");
  return htmlCabecalhoSugestoes() + chips;
}
