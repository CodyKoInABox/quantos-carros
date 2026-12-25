/**
 * Página do Brasil (#/brasil): regiões, estados, ordenação, crescimento e
 * markup dos cards de regiões (CSS em `./brasil-estados-ux-moderno.css`).
 */

import "./brasil-estados-ux-moderno.css";

import { normalizar } from "./busca";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";
import { gerarCsv, numeroCsv } from "./csv";
import type { Dados } from "./dados";
import { formatarInteiro, formatarPorMil } from "./format";
import type { ValorSerie } from "./historico";
import { esc } from "./html";
import { pct } from "./municipio-mm";
import {
  aplicarOrdEmParams,
  formatarOrdUrl,
  lerOrdDoHash,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import {
  REGIOES,
  agregarLugar,
  crescimentoSerie,
  porMil,
  resumoPorUf,
} from "./regiao-estado";
import type { LinhaTipo } from "./regiao-estado";
import { HASH_BRASIL, hashEstado, hashRegiao, slugNome } from "./rotas";

/** Limite da busca textual na URL (mesmo teto de destaques / rankings). */
export const MAX_BUSCA_BRASIL = 80;

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * Slugs temáticos de `#/brasil/<tema>` (espelham `/brasil/<slug>/` do SEO
 * estático e as intenções do Ctrl+K / busca da Home).
 * `historico` é só SPA (seção `#br-evolucao`); canonical aponta para `/brasil/`.
 */
export type TemaBrasil =
  | "combustivel"
  | "cores"
  | "ano-fabricacao"
  | "tipos-de-veiculos"
  | "historico";

const TEMAS_BRASIL = [
  "combustivel",
  "cores",
  "ano-fabricacao",
  "tipos-de-veiculos",
  "historico",
] as const satisfies readonly TemaBrasil[];

const TEMAS_BRASIL_SET: ReadonlySet<string> = new Set(TEMAS_BRASIL);

const RE_ROTA_BRASIL =
  /^#\/brasil(?:\/(combustivel|cores|ano-fabricacao|tipos-de-veiculos|historico))?\/?$/i;

/** O hash é a página `#/brasil`? Ignora query (`?q=`, `?com_modelo=1`, …). */
export function ehRotaBrasil(hash: string): boolean {
  return RE_ROTA_BRASIL.test(partesHash(hash)[0]);
}

/**
 * Tema da sub-rota `#/brasil/<tema>`, ou `null` em `#/brasil` (e fora dela).
 * Case-insensitive; query (`?q=`, …) é ignorada no caminho.
 */
export function temaRotaBrasil(hash: string): TemaBrasil | null {
  const m = RE_ROTA_BRASIL.exec(partesHash(hash)[0]);
  if (!m?.[1]) return null;
  const slug = m[1].toLowerCase();
  return TEMAS_BRASIL_SET.has(slug) ? (slug as TemaBrasil) : null;
}

/**
 * Id da seção em `#/brasil` para o tema (alvo de `scrollIntoView`).
 * Combustível → início de `#br-cor-combustivel` (bloco de combustível primeiro);
 * cores → sub-bloco `#br-cores` (com fallback para a seção pai no scroll).
 */
export function idSecaoTemaBrasil(tema: TemaBrasil): string {
  switch (tema) {
    case "combustivel":
      return "br-cor-combustivel";
    case "cores":
      return "br-cores";
    case "ano-fabricacao":
      return "br-ano-potencia";
    case "tipos-de-veiculos":
      return "br-tipos";
    case "historico":
      return "br-evolucao";
  }
}

/**
 * Lê a busca textual do hash (`?q=`). Trim de espaços; vazia quando ausente
 * ou só whitespace. Fora de `#/brasil`, devolve `""`.
 */
export function lerBuscaBrasil(hash: string): string {
  if (!ehRotaBrasil(hash)) return "";
  return (new URLSearchParams(partesHash(hash)[1]).get("q") ?? "")
    .trim()
    .slice(0, MAX_BUSCA_BRASIL);
}

/** Ordenação padrão da tabela de estados em `#/brasil` (mais veículos). */
export const ORD_ESTADOS_BR_PADRAO: EstadoOrdUrl<OrdemEstados> = {
  coluna: "total",
  direcao: "desc",
};

const COLUNAS_ORD_ESTADOS_BR: readonly OrdemEstados[] = [
  "total",
  "porMil",
  "populacao",
  "crescimento",
];

/**
 * Lê a ordenação da tabela de estados (`?ord=`). Coluna inválida → padrão
 * (`total` desc). Fora de `#/brasil`, devolve o padrão. A tabela de estados
 * ordena sempre decrescente; a direção na URL é normalizada para `desc`.
 */
export function lerOrdBrasil(hash: string): OrdemEstados {
  if (!ehRotaBrasil(hash)) return ORD_ESTADOS_BR_PADRAO.coluna;
  return lerOrdDoHash(hash, COLUNAS_ORD_ESTADOS_BR, ORD_ESTADOS_BR_PADRAO)
    .coluna;
}

/**
 * Hash canônico de `#/brasil` (ou `#/brasil/<tema>`) com busca textual
 * opcional (`?q=` omitido quando vazio após trim) e ordenação opcional
 * (`?ord=` omitido no padrão). Preserva o tema e os demais query params de
 * `hashAtual` quando ele também for `#/brasil` (ex.: `?com_modelo=1`). Com
 * `ord` indefinido, mantém `?ord=` já presente em `hashAtual`.
 */
export function hashBrasil(
  q: string = "",
  hashAtual: string = "",
  ord?: OrdemEstados,
): string {
  const p = new URLSearchParams(
    ehRotaBrasil(hashAtual) ? partesHash(hashAtual)[1] : "",
  );
  const busca = q.trim().slice(0, MAX_BUSCA_BRASIL);
  if (busca) p.set("q", busca);
  else p.delete("q");
  if (ord !== undefined) {
    const coluna = ehOrdemEstados(ord) ? ord : ORD_ESTADOS_BR_PADRAO.coluna;
    aplicarOrdEmParams(
      p,
      formatarOrdUrl({ coluna, direcao: "desc" }, ORD_ESTADOS_BR_PADRAO),
    );
  }
  const qs = p.toString().replace(/\+/g, "%20");
  const tema = ehRotaBrasil(hashAtual) ? temaRotaBrasil(hashAtual) : null;
  const caminho = tema ? `${HASH_BRASIL}/${tema}` : HASH_BRASIL;
  return caminho + (qs ? "?" + qs : "");
}

/**
 * Atualiza o hash de `#/brasil` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 * `deps.ord` atualiza `?ord=`; omitido preserva o valor atual da URL.
 */
export function sincronizarUrlBrasil(
  q: string,
  deps: {
    hashAtual?: string;
    replaceState?: (data: unknown, unused: string, url: string) => void;
    ord?: OrdemEstados;
  } = {},
): string {
  const hashAtual =
    deps.hashAtual ?? (typeof location !== "undefined" ? location.hash : "");
  const replaceState =
    deps.replaceState ??
    ((data, unused, url) => {
      history.replaceState(data, unused, url);
    });
  const novo = hashBrasil(q, hashAtual, deps.ord);
  if (novo !== hashAtual) replaceState(null, "", novo);
  return novo;
}

export interface LinhaRegiao {
  slug: string;
  nome: string;
  estados: number;
  municipios: number;
  total: number;
  /** Participação na frota do Brasil, em %. */
  pct: number | null;
  populacao: number;
  porMil: number | null;
  crescimento: number | null;
}

export interface LinhaEstadoBr {
  uf: string;
  nome: string;
  regiaoSlug: string;
  regiao: string;
  municipios: number;
  total: number;
  pct: number | null;
  populacao: number;
  porMil: number | null;
  crescimento: number | null;
}

export type OrdemEstados = "total" | "porMil" | "populacao" | "crescimento";

export const ORDENS_ESTADOS: { valor: OrdemEstados; rotulo: string }[] = [
  { valor: "total", rotulo: "Total de veículos" },
  { valor: "porMil", rotulo: "Por 1.000 hab." },
  { valor: "populacao", rotulo: "População" },
  { valor: "crescimento", rotulo: "Crescimento 2013–2026" },
];

export function ehOrdemEstados(v: string): v is OrdemEstados {
  return ORDENS_ESTADOS.some((o) => o.valor === v);
}

/** Séries de historico/nacional.json usadas aqui: chave (BR, slug da região ou UF) → série do total. */
export type Crescimentos = Map<string, number | null>;

/** Crescimento do total de cada série de historico/nacional.json. */
export function crescimentosDoHistorico(
  series: Record<string, Record<string, ValorSerie[]>>,
): Crescimentos {
  const out: Crescimentos = new Map();
  for (const [chave, s] of Object.entries(series))
    out.set(chave, crescimentoSerie(s.TOTAL));
  return out;
}

const parte = (a: number, b: number) => (b > 0 ? (a / b) * 100 : null);

/** As 5 regiões com frota, participação, taxa e crescimento (null enquanto a série não chegou). */
export function linhasRegioes(
  dados: Pick<Dados, "frota" | "municipios">,
  cresc: Crescimentos | null,
): LinhaRegiao[] {
  const br = agregarLugar(dados, null);
  return REGIOES.map((r) => {
    const a = agregarLugar(dados, r.ufs);
    return {
      slug: r.slug,
      nome: r.nome,
      estados: r.ufs.length,
      municipios: a.municipios,
      total: a.total,
      pct: parte(a.total, br.total),
      populacao: a.populacao,
      porMil: porMil(a.total, a.populacao),
      crescimento: cresc ? (cresc.get(r.slug) ?? null) : null,
    };
  });
}

/** Os 27 estados (26 + DF). */
export function linhasEstados(
  dados: Pick<Dados, "frota" | "municipios" | "meta">,
  cresc: Crescimentos | null,
): LinhaEstadoBr[] {
  const br = agregarLugar(dados, null);
  return [...resumoPorUf(dados).values()].map((r) => {
    const reg = REGIOES.find((x) => x.ufs.includes(r.uf));
    return {
      uf: r.uf,
      nome: r.nome,
      regiaoSlug: reg?.slug ?? "",
      regiao: reg?.nome ?? "",
      municipios: r.municipios,
      total: r.total,
      pct: parte(r.total, br.total),
      populacao: r.populacao,
      porMil: r.porMil,
      crescimento: cresc ? (cresc.get(r.uf) ?? null) : null,
    };
  });
}

/** Ordena do maior para o menor; valores ausentes (null) ficam no fim. Empate: nome. */
export function ordenarEstados(
  linhas: readonly LinhaEstadoBr[],
  ordem: OrdemEstados,
): LinhaEstadoBr[] {
  const v = (l: LinhaEstadoBr): number | null => l[ordem];
  return [...linhas].sort((a, b) => {
    const va = v(a);
    const vb = v(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    return (vb ?? 0) - (va ?? 0) || a.nome.localeCompare(b.nome, "pt-BR");
  });
}

/**
 * Filtra estados já montados sem reordenar.
 * A consulta casa com nome, UF ou região (ex.: "santa catarina", "SC", "sul");
 * com mais de um termo, cada token precisa aparecer em nome+UF+região
 * (ex.: "rio grande sul" acha Rio Grande do Sul).
 */
export function filtrarEstadosBrasil(
  linhas: readonly LinhaEstadoBr[],
  consulta: string = "",
): LinhaEstadoBr[] {
  const q = normalizar(consulta);
  if (!q) return [...linhas];
  const tokens = q.split(" ").filter(Boolean);
  return linhas.filter((l) => {
    const alvo = normalizar(l.nome + " " + l.uf + " " + l.regiao);
    if (alvo.includes(q)) return true;
    return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
  });
}

/**
 * Contagem ao vivo da tabela de estados em #/brasil.
 * Com filtro ativo: `"Mostrando X de Y estados"`; sem matches: mensagem clara;
 * sem filtro: `"Y estados"` / `"1 estado"`.
 */
export function textoContagemEstadosBrasil(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhum estado corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "estado" : "estados";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return n(total) + (total === 1 ? " estado" : " estados");
}

// ---------- Ordenação clicável: Regiões e Tipos ----------

export type DirecaoOrdemBr = "asc" | "desc";

/**
 * Colunas clicáveis da tabela de regiões em #/brasil.
 * `nome` = Região; demais batem com os campos de `LinhaRegiao`.
 */
export type ColunaOrdemRegioesBr =
  "nome" | "total" | "pct" | "porMil" | "populacao" | "estados" | "crescimento";

export interface EstadoOrdemRegioesBr {
  coluna: ColunaOrdemRegioesBr;
  direcao: DirecaoOrdemBr;
}

/** Padrão: mais veículos primeiro (Sudeste costuma liderar). */
export const ORDEM_REGIOES_BR_PADRAO: EstadoOrdemRegioesBr = {
  coluna: "total",
  direcao: "desc",
};

export function ehColunaOrdemRegioesBr(v: string): v is ColunaOrdemRegioesBr {
  return (
    v === "nome" ||
    v === "total" ||
    v === "pct" ||
    v === "porMil" ||
    v === "populacao" ||
    v === "estados" ||
    v === "crescimento"
  );
}

/** Texto → A–Z; numérico → maior → menor. */
export function direcaoPadraoColunaRegioesBr(
  coluna: ColunaOrdemRegioesBr,
): DirecaoOrdemBr {
  return coluna === "nome" ? "asc" : "desc";
}

/**
 * Primeiro clique numa coluna usa a direção padrão; novo clique na mesma
 * inverte. Trocar de coluna reinicia na direção padrão.
 */
export function proximaOrdemRegioesBr(
  atual: EstadoOrdemRegioesBr,
  coluna: ColunaOrdemRegioesBr,
): EstadoOrdemRegioesBr {
  if (atual.coluna === coluna) {
    return {
      coluna,
      direcao: atual.direcao === "asc" ? "desc" : "asc",
    };
  }
  return { coluna, direcao: direcaoPadraoColunaRegioesBr(coluna) };
}

/**
 * Ordenação estável por coluna. Nulls no fim. Empate: total desc, depois slug.
 * Não muta a lista original.
 */
export function ordenarRegioesBrasil(
  linhas: readonly LinhaRegiao[],
  ordem: EstadoOrdemRegioesBr,
): LinhaRegiao[] {
  const fator = ordem.direcao === "asc" ? 1 : -1;
  return [...linhas].sort((a, b) => {
    if (ordem.coluna === "nome") {
      const c = a.nome.localeCompare(b.nome, "pt-BR");
      return (
        fator * c || b.total - a.total || a.slug.localeCompare(b.slug, "pt-BR")
      );
    }
    const va = a[ordem.coluna];
    const vb = b[ordem.coluna];
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null)
      return b.total - a.total || a.slug.localeCompare(b.slug, "pt-BR");
    if (va !== vb) return fator * ((va as number) - (vb as number));
    return b.total - a.total || a.slug.localeCompare(b.slug, "pt-BR");
  });
}

/**
 * Largura percentual (0–100) da barra do card de região em relação à líder.
 * Valor inválido / ≤ 0 ou líder ≤ 0 → 0%; empate com a líder → 100%.
 */
export function larguraBarraRegiaoBrasil(
  total: number,
  maxLider: number,
): number {
  if (
    !Number.isFinite(total) ||
    total <= 0 ||
    !Number.isFinite(maxLider) ||
    maxLider <= 0
  ) {
    return 0;
  }
  return Math.min(100, Math.max(0, (total / maxLider) * 100));
}

/** Dados prontos para os cards clicáveis das 5 Grandes Regiões em #/brasil. */
export interface CardRegiaoBrasil {
  slug: string;
  nome: string;
  total: number;
  /** Participação na frota do Brasil, em %; null se total nacional 0. */
  pct: number | null;
  porMil: number | null;
  /** 0–100 relativo à região com maior frota. */
  barraPct: number;
}

/**
 * Ordena as regiões por frota total decrescente e calcula a barra
 * proporcional à líder. Não muta a lista original.
 */
export function cardsRegioesBrasil(
  linhas: readonly LinhaRegiao[],
): CardRegiaoBrasil[] {
  const ordenadas = [...linhas].sort(
    (a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const max = Math.max(0, ...ordenadas.map((r) => r.total));
  return ordenadas.map((r) => ({
    slug: r.slug,
    nome: r.nome,
    total: r.total,
    pct: r.pct,
    porMil: r.porMil,
    barraPct: larguraBarraRegiaoBrasil(r.total, max),
  }));
}

/**
 * Grade de cards clicáveis das 5 Grandes Regiões (frota desc.).
 * Métrica-chave (frota + barra) visível; participação e motorização sob
 * `<details>` (divulgação progressiva). Classe `br-estados-ux`.
 */
export function htmlCardsRegioesBrasil(
  cards: readonly CardRegiaoBrasil[],
): string {
  if (!cards.length) return "";
  const itens = cards
    .map((c) => {
      const barra = Number.isFinite(c.barraPct)
        ? Math.min(100, Math.max(0, c.barraPct)).toFixed(1)
        : "0.0";
      const frota = `${formatarInteiro(c.total)} veículos`;
      const part = c.pct === null ? "–" : pct(c.pct, 100);
      const motorizacao =
        c.porMil === null
          ? "– por 1.000 hab."
          : `${formatarPorMil(c.porMil)} por 1.000 hab.`;
      return (
        `<li class="br-card-regiao-item">` +
        `<a class="br-card-regiao" href="${esc(hashRegiao(c.slug))}">` +
        `<span class="br-card-regiao-nome">${esc(c.nome)}</span>` +
        `<span class="br-card-regiao-frota">${esc(frota)}</span>` +
        `<span class="br-card-regiao-barra" aria-hidden="true">` +
        `<span class="barra" style="width:${barra}%"></span>` +
        `</span>` +
        `</a>` +
        `<details class="br-card-regiao-mais">` +
        `<summary>Participação e motorização</summary>` +
        `<span class="br-card-regiao-meta">` +
        `<span class="br-card-regiao-pct">${part} do Brasil</span>` +
        `<span class="br-card-regiao-sep" aria-hidden="true"> · </span>` +
        `<span class="br-card-regiao-taxa">${esc(motorizacao)}</span>` +
        `</span>` +
        `</details>` +
        `</li>`
      );
    })
    .join("");
  return (
    `<ul class="br-cards-regioes br-estados-ux" aria-label="Grandes Regiões por frota">` +
    itens +
    `</ul>`
  );
}

/** Colunas clicáveis da tabela de tipos de veículo em #/brasil. */
export type ColunaOrdemTiposBr = "nome" | "qtd" | "pct";

export interface EstadoOrdemTiposBr {
  coluna: ColunaOrdemTiposBr;
  direcao: DirecaoOrdemBr;
}

/** Padrão: mais veículos primeiro (Automóvel costuma liderar). */
export const ORDEM_TIPOS_BR_PADRAO: EstadoOrdemTiposBr = {
  coluna: "qtd",
  direcao: "desc",
};

export function ehColunaOrdemTiposBr(v: string): v is ColunaOrdemTiposBr {
  return v === "nome" || v === "qtd" || v === "pct";
}

/** Texto → A–Z; numérico → maior → menor. */
export function direcaoPadraoColunaTiposBr(
  coluna: ColunaOrdemTiposBr,
): DirecaoOrdemBr {
  return coluna === "nome" ? "asc" : "desc";
}

/**
 * Primeiro clique numa coluna usa a direção padrão; novo clique na mesma
 * inverte. Trocar de coluna reinicia na direção padrão.
 */
export function proximaOrdemTiposBr(
  atual: EstadoOrdemTiposBr,
  coluna: ColunaOrdemTiposBr,
): EstadoOrdemTiposBr {
  if (atual.coluna === coluna) {
    return {
      coluna,
      direcao: atual.direcao === "asc" ? "desc" : "asc",
    };
  }
  return { coluna, direcao: direcaoPadraoColunaTiposBr(coluna) };
}

/**
 * Ordenação estável por coluna. Nulls no fim. Empate: qtd desc, depois coluna.
 * `nome` ordena por `rotulo`. Não muta a lista original.
 */
export function ordenarTiposBrasil(
  linhas: readonly LinhaTipo[],
  ordem: EstadoOrdemTiposBr,
): LinhaTipo[] {
  const fator = ordem.direcao === "asc" ? 1 : -1;
  return [...linhas].sort((a, b) => {
    if (ordem.coluna === "nome") {
      const c = a.rotulo.localeCompare(b.rotulo, "pt-BR");
      return (
        fator * c || b.qtd - a.qtd || a.coluna.localeCompare(b.coluna, "pt-BR")
      );
    }
    const va = a[ordem.coluna];
    const vb = b[ordem.coluna];
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null)
      return b.qtd - a.qtd || a.coluna.localeCompare(b.coluna, "pt-BR");
    if (va !== vb) return fator * ((va as number) - (vb as number));
    return b.qtd - a.qtd || a.coluna.localeCompare(b.coluna, "pt-BR");
  });
}

// ---------- Ordenação clicável: Top marcas / Top modelos ----------

/**
 * Colunas clicáveis das tabelas Marcas/Modelos mais comuns em #/brasil.
 * `nome` = Marca ou Modelo; `qtd` / `pct` batem com a linha da tabela/CSV.
 */
export type ColunaOrdemMmBr = "nome" | "qtd" | "pct";

export interface EstadoOrdemMmBr {
  coluna: ColunaOrdemMmBr;
  direcao: DirecaoOrdemBr;
}

/** Padrão: mais veículos primeiro. */
export const ORDEM_MM_BR_PADRAO: EstadoOrdemMmBr = {
  coluna: "qtd",
  direcao: "desc",
};

export function ehColunaOrdemMmBr(v: string): v is ColunaOrdemMmBr {
  return v === "nome" || v === "qtd" || v === "pct";
}

/** Texto → A–Z; numérico → maior → menor. */
export function direcaoPadraoColunaMmBr(
  coluna: ColunaOrdemMmBr,
): DirecaoOrdemBr {
  return coluna === "nome" ? "asc" : "desc";
}

/**
 * Primeiro clique numa coluna usa a direção padrão; novo clique na mesma
 * inverte. Trocar de coluna reinicia na direção padrão.
 */
export function proximaOrdemMmBr(
  atual: EstadoOrdemMmBr,
  coluna: ColunaOrdemMmBr,
): EstadoOrdemMmBr {
  if (atual.coluna === coluna) {
    return {
      coluna,
      direcao: atual.direcao === "asc" ? "desc" : "asc",
    };
  }
  return { coluna, direcao: direcaoPadraoColunaMmBr(coluna) };
}

/** Linha normalizada das tabelas Top marcas / Top modelos (e do CSV). */
export interface LinhaMmBrasil {
  /** Id estável no índice MM (desempate). */
  id: number;
  nome: string;
  qtd: number;
  /** Participação no total de referência, em %; null se total 0. */
  pct: number | null;
}

/**
 * Ordenação estável por coluna. Nulls (`pct`) no fim. Empate: qtd desc,
 * depois id. Não muta a lista original.
 */
export function ordenarMmBrasil(
  linhas: readonly LinhaMmBrasil[],
  ordem: EstadoOrdemMmBr,
): LinhaMmBrasil[] {
  const fator = ordem.direcao === "asc" ? 1 : -1;
  const desempate = (a: LinhaMmBrasil, b: LinhaMmBrasil) =>
    b.qtd - a.qtd || a.id - b.id;
  return [...linhas].sort((a, b) => {
    if (ordem.coluna === "nome") {
      const c = a.nome.localeCompare(b.nome, "pt-BR");
      return fator * c || desempate(a, b);
    }
    const va = a[ordem.coluna];
    const vb = b[ordem.coluna];
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (va !== vb) return fator * ((va as number) - (vb as number));
    return desempate(a, b);
  });
}

/**
 * Link do comparador de regiões com os até 3 primeiros slugs (ordem já recebida).
 * Precisa de pelo menos 2 slugs não vazios.
 */
export function linkCompararTopRegioesBrasil(
  linhas: readonly Pick<LinhaRegiao, "slug">[],
): { href: string; n: number } | null {
  const top: string[] = [];
  for (const l of linhas) {
    const s = l.slug.trim();
    if (!s) continue;
    top.push(s);
    if (top.length >= 3) break;
  }
  if (top.length < 2) return null;
  return { href: hashCompararRegioes(top), n: top.length };
}

/**
 * Link do comparador de estados com os até 3 primeiros UFs (ordem já recebida).
 * Precisa de pelo menos 2 estados.
 */
export function linkCompararTopEstadosBrasil(
  linhas: readonly Pick<LinhaEstadoBr, "uf">[],
): { href: string; n: number } | null {
  const top = linhas
    .slice(0, 3)
    .map((l) => l.uf.trim().toUpperCase())
    .filter((u) => u.length > 0);
  if (top.length < 2) return null;
  return { href: hashCompararEstados(top), n: top.length };
}

/** Rótulo: "Comparar top 3 estados" ou "Comparar top 2 estados". */
export function rotuloCompararTopEstadosBrasil(n: number): string {
  return n >= 3 ? "Comparar top 3 estados" : "Comparar top 2 estados";
}

/**
 * Atalho Comparar top 2/3 estados na ordem já recebida (filtro + ordenação).
 * Precisa de pelo menos 2 linhas; com 0 ou 1 devolve `null` (ocultar o link).
 * `?com_modelo=1` na URL de `#/brasil` não altera esta tabela (só marcas/modelos).
 */
export function atalhoCompararTopEstadosBrasil(
  linhas: readonly { uf: string }[],
): { href: string; rotulo: string } | null {
  const cmp = linkCompararTopEstadosBrasil(linhas);
  if (!cmp) return null;
  return { href: cmp.href, rotulo: rotuloCompararTopEstadosBrasil(cmp.n) };
}

/** Mínimo de UFs distintas no filtro para o duelo fazer sentido. */
export const MIN_ESTADOS_DUELO_BRASIL = 2;

function clamparRngEstadosBrasil(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceEstadosBrasil(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngEstadosBrasil(rng) * n));
}

/**
 * UFs distintas do recorte filtrado (trim + maiúsculas), ordem preservada.
 * Ignora siglas vazias e duplicatas. Aceita strings ou `{ uf }`.
 */
export function ufsDistintasEstadosBrasil(
  ufs: readonly string[] | readonly Pick<LinhaEstadoBr, "uf">[],
): string[] {
  const out: string[] = [];
  for (const item of ufs) {
    const raw = typeof item === "string" ? item : item.uf;
    const uf = raw.trim().toUpperCase();
    if (!uf || out.includes(uf)) continue;
    out.push(uf);
  }
  return out;
}

/**
 * Sorteia um estado da lista filtrada atual e devolve `#/estado/<UF>`
 * (via {@link hashEstado}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se a lista filtrada estiver vazia.
 */
export function sortearEstadoBrasil(
  ufs: readonly string[] | readonly Pick<LinhaEstadoBr, "uf">[],
  rng: () => number = Math.random,
): string | null {
  const lista = ufsDistintasEstadosBrasil(ufs);
  if (lista.length < 1) return null;
  const i = escolherIndiceEstadosBrasil(lista.length, rng);
  const uf = lista[i];
  if (!uf) return null;
  return hashEstado(uf);
}

/**
 * Sorteia 2 estados distintos da lista filtrada atual e devolve
 * `#/comparar/estados?itens=<UF1>,<UF2>` (via {@link hashCompararEstados}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se houver menos de {@link MIN_ESTADOS_DUELO_BRASIL} UFs.
 */
export function sortearDueloEstadosBrasil(
  ufs: readonly string[] | readonly Pick<LinhaEstadoBr, "uf">[],
  rng: () => number = Math.random,
): string | null {
  const lista = ufsDistintasEstadosBrasil(ufs);
  if (lista.length < MIN_ESTADOS_DUELO_BRASIL) return null;

  const i = escolherIndiceEstadosBrasil(lista.length, rng);
  const primeiro = lista[i]!;
  const resto = lista.filter((_, j) => j !== i);
  const j = escolherIndiceEstadosBrasil(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashCompararEstados([primeiro, segundo]);
}

/** Só exibe "Estado aleatório" com pelo menos 1 UF na lista filtrada. */
export function temEstadosParaAleatoriaBrasil(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= 1;
}

/** Só exibe "Sortear duelo" com pelo menos 2 UFs distintas na lista filtrada. */
export function temEstadosParaDueloBrasil(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_ESTADOS_DUELO_BRASIL;
}

/**
 * Botão discreto "Estado aleatório" (estilo Copiar link).
 * Devolve string vazia se a lista filtrada tiver menos de 1 estado.
 * Atributo: `data-br-est-aleatorio`.
 */
export function botaoEstadoAleatorioBrasil(
  ufs: readonly string[] | readonly Pick<LinhaEstadoBr, "uf">[],
): string {
  const qtd = ufsDistintasEstadosBrasil(ufs).length;
  if (!temEstadosParaAleatoriaBrasil(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-br-est-aleatorio ` +
    `title="${esc("Abrir um estado aleatório deste recorte")}" ` +
    `aria-label="${esc("Estado aleatório deste recorte")}">` +
    `Estado aleatório</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 UFs distintas.
 * Inclui `data-sortear-duelo` para o atalho de teclado <kbd>s</kbd>.
 * Atributo: `data-br-est-duelo`.
 */
export function botaoSortearDueloEstadosBrasil(
  ufs: readonly string[] | readonly Pick<LinhaEstadoBr, "uf">[],
): string {
  const qtd = ufsDistintasEstadosBrasil(ufs).length;
  if (!temEstadosParaDueloBrasil(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-br-est-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear dois estados distintos deste recorte para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre dois estados")}">` +
    `Sortear duelo</button>`
  );
}

/** Mínimo de regiões distintas para o duelo fazer sentido. */
export const MIN_REGIOES_DUELO_BRASIL = 2;

function clamparRngRegioesBrasil(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceRegioesBrasil(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngRegioesBrasil(rng) * n));
}

/**
 * Slugs distintos das regiões (trim + minúsculas), ordem preservada.
 * Ignora vazios e duplicatas. Aceita strings ou `{ slug }`.
 */
export function slugsDistintosRegioesBrasil(
  slugs: readonly string[] | readonly Pick<LinhaRegiao, "slug">[],
): string[] {
  const out: string[] = [];
  for (const item of slugs) {
    const raw = typeof item === "string" ? item : item.slug;
    const slug = raw.trim().toLowerCase();
    if (!slug || out.includes(slug)) continue;
    out.push(slug);
  }
  return out;
}

/**
 * Sorteia uma região da lista atual e devolve `#/regiao/<slug>`
 * (via {@link hashRegiao}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se a lista estiver vazia.
 */
export function sortearRegiaoBrasil(
  slugs: readonly string[] | readonly Pick<LinhaRegiao, "slug">[],
  rng: () => number = Math.random,
): string | null {
  const lista = slugsDistintosRegioesBrasil(slugs);
  if (lista.length < 1) return null;
  const i = escolherIndiceRegioesBrasil(lista.length, rng);
  const slug = lista[i];
  if (!slug) return null;
  return hashRegiao(slug);
}

/**
 * Sorteia 2 regiões distintas da lista atual e devolve
 * `#/comparar/regioes?itens=<slug1>,<slug2>` (via {@link hashCompararRegioes}).
 * `rng` deve devolver `[0, 1)` (padrão `Math.random`).
 * `null` se houver menos de {@link MIN_REGIOES_DUELO_BRASIL} regiões.
 */
export function sortearDueloRegioesBrasil(
  slugs: readonly string[] | readonly Pick<LinhaRegiao, "slug">[],
  rng: () => number = Math.random,
): string | null {
  const lista = slugsDistintosRegioesBrasil(slugs);
  if (lista.length < MIN_REGIOES_DUELO_BRASIL) return null;

  const i = escolherIndiceRegioesBrasil(lista.length, rng);
  const primeiro = lista[i]!;
  const resto = lista.filter((_, j) => j !== i);
  const j = escolherIndiceRegioesBrasil(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashCompararRegioes([primeiro, segundo]);
}

/** Só exibe "Região aleatória" com pelo menos 1 região na lista. */
export function temRegioesParaAleatoriaBrasil(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= 1;
}

/** Só exibe "Sortear duelo" com pelo menos 2 regiões distintas na lista. */
export function temRegioesParaDueloBrasil(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_REGIOES_DUELO_BRASIL;
}

/**
 * Botão discreto "Região aleatória" (estilo Copiar link).
 * Devolve string vazia se a lista tiver menos de 1 região.
 * Atributo: `data-br-reg-aleatorio`.
 */
export function botaoRegiaoAleatoriaBrasil(
  slugs: readonly string[] | readonly Pick<LinhaRegiao, "slug">[],
): string {
  const qtd = slugsDistintosRegioesBrasil(slugs).length;
  if (!temRegioesParaAleatoriaBrasil(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-br-reg-aleatorio ` +
    `title="${esc("Abrir uma região aleatória desta lista")}" ` +
    `aria-label="${esc("Região aleatória desta lista")}">` +
    `Região aleatória</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 regiões distintas.
 * Inclui `data-sortear-duelo` para o atalho de teclado <kbd>s</kbd>.
 * Atributo: `data-br-reg-duelo`.
 */
export function botaoSortearDueloRegioesBrasil(
  slugs: readonly string[] | readonly Pick<LinhaRegiao, "slug">[],
): string {
  const qtd = slugsDistintosRegioesBrasil(slugs).length;
  if (!temRegioesParaDueloBrasil(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-br-reg-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear duas regiões distintas desta lista para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre duas regiões")}">` +
    `Sortear duelo</button>`
  );
}

export interface CrescimentoPeriodo {
  de: number;
  para: number;
  mesDe: string;
  mesPara: string;
  pct: number | null;
}

function crescimentoEntre(
  meses: readonly string[],
  serie: readonly ValorSerie[] | undefined,
  i0: number,
  i1: number,
): CrescimentoPeriodo | null {
  if (!serie || i0 < 0 || i1 < 0 || i1 >= serie.length || i0 >= i1) return null;
  const de = serie[i0];
  const para = serie[i1];
  if (de === null || de === undefined || para === null || para === undefined)
    return null;
  return {
    de,
    para,
    mesDe: meses[i0] ?? "",
    mesPara: meses[i1] ?? "",
    pct: de > 0 ? ((para - de) / de) * 100 : null,
  };
}

/** Crescimento do primeiro recorte com dados até o último. */
export function crescimentoDesdeInicio(
  meses: readonly string[],
  serie: readonly ValorSerie[] | undefined,
): CrescimentoPeriodo | null {
  if (!serie) return null;
  const i0 = serie.findIndex((v) => v !== null);
  return crescimentoEntre(meses, serie, i0, serie.length - 1);
}

/** Crescimento nos últimos 12 meses: do primeiro recorte mensal até o último (mesmo critério da página da cidade). */
export function crescimentoUltimos12(
  meses: readonly string[],
  serie: readonly ValorSerie[] | undefined,
  indicesMensais: readonly number[],
): CrescimentoPeriodo | null {
  if (!indicesMensais.length) return null;
  return crescimentoEntre(
    meses,
    serie,
    indicesMensais[0]!,
    indicesMensais[indicesMensais.length - 1]!,
  );
}

// ---------- CSV das tabelas de #/brasil ----------

/** CSV das 5 regiões (ordem recebida, em geral frota desc). */
export function csvRegioesBrasil(linhas: readonly LinhaRegiao[]): string {
  return gerarCsv(
    [
      "Região",
      "Veículos",
      "% do Brasil",
      "Por 1.000 hab.",
      "População",
      "Estados",
      "Crescimento 2013–2026 (%)",
    ],
    linhas.map((r) => [
      r.nome,
      r.total,
      numeroCsv(r.pct, 1),
      numeroCsv(r.porMil, 1),
      r.populacao,
      r.estados,
      numeroCsv(r.crescimento, 1),
    ]),
  );
}

/** CSV dos 27 estados na ordem mostrada na tabela. */
export function csvEstadosBrasil(linhas: readonly LinhaEstadoBr[]): string {
  return gerarCsv(
    [
      "Posição",
      "UF",
      "Estado",
      "Região",
      "Veículos",
      "% do Brasil",
      "Por 1.000 hab.",
      "População",
      "Municípios",
      "Crescimento 2013–2026 (%)",
    ],
    linhas.map((e, i) => [
      i + 1,
      e.uf,
      e.nome,
      e.regiao,
      e.total,
      numeroCsv(e.pct, 1),
      numeroCsv(e.porMil, 1),
      e.populacao,
      e.municipios,
      numeroCsv(e.crescimento, 1),
    ]),
  );
}

/** CSV da distribuição por tipo de veículo (ordem da tabela). */
export function csvTiposBrasil(
  linhas: readonly Pick<LinhaTipo, "rotulo" | "qtd" | "pct">[],
): string {
  return gerarCsv(
    ["Tipo", "Quantidade", "% da frota"],
    linhas.map((l) => [l.rotulo, l.qtd, numeroCsv(l.pct, 1)]),
  );
}

/** Top marcas ou modelos do Brasil (respeita a ordem recebida / ativa). */
export function csvMmBrasil(
  tipo: "marca" | "modelo",
  itens: readonly Pick<LinhaMmBrasil, "nome" | "qtd" | "pct">[],
): string {
  const rotulo = tipo === "marca" ? "Marca" : "Modelo";
  return gerarCsv(
    [rotulo, "Quantidade", "% do Brasil"],
    itens.map((l) => [l.nome, l.qtd, numeroCsv(l.pct, 1)]),
  );
}

export function nomeArquivoCsvRegioesBrasil(): string {
  return "quantos-carros-brasil-regioes.csv";
}

/**
 * Slug seguro/curto da busca textual para nomes de arquivo CSV.
 * Vazio quando a consulta está em branco. Ex.: `"São Paulo"` → `"sao-paulo"`.
 */
export function slugBuscaBrasil(consulta: string, maxLen = 40): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/**
 * Nome do arquivo CSV da tabela de estados em `#/brasil`.
 * Com busca (`?q=`), acrescenta o slug (ex.: `…-estados-sul.csv`).
 * Sem busca (omitida/vazia): `quantos-carros-brasil-estados.csv`.
 */
export function nomeArquivoCsvEstadosBrasil(busca = ""): string {
  const partes = ["quantos-carros-brasil-estados"];
  const slug = slugBuscaBrasil(busca);
  if (slug) partes.push(slug);
  return partes.join("-") + ".csv";
}

export function nomeArquivoCsvTiposBrasil(): string {
  return "quantos-carros-brasil-tipos.csv";
}

export function nomeArquivoCsvMmBrasil(tipo: "marca" | "modelo"): string {
  return tipo === "marca"
    ? "quantos-carros-brasil-marcas.csv"
    : "quantos-carros-brasil-modelos.csv";
}
