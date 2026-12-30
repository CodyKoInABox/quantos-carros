/**
 * Agregações geográficas (município → UF → região → Brasil) para marcas e
 * modelos. Puras + helpers de divulgação progressiva das tabelas geo.
 * Estilos: `mm-detalhe-moderno.css` (não editar style.css / main.ts).
 */

import "./mm-detalhe-moderno.css";

import { normalizar } from "./busca";
import { hashComparar } from "./comparar";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";
import { gerarCsv, numeroCsv } from "./csv";
import type { Geografia } from "./mm-geo-base";
import { eModeloSemInformacao } from "./dados-mm";
import { botaoFavorito } from "./favoritos";
import { esc } from "./html";
import {
  PARAM_ORD,
  aplicarOrdEmParams,
  formatarOrdUrl,
  lerOrdDoHash,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import {
  REGIOES as REGIOES_UF,
  regiaoDaUf,
  type Regiao,
} from "./regiao-estado";
import {
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  slugNome,
} from "./rotas";

/** Escopo da URL da lista completa de cidades (`#/marca` ou `#/modelo`). */
export type EscopoUrlMmCidades =
  | { tipo: "marca"; marca: string }
  | { tipo: "modelo"; marca: string; modelo: string };

/** Limite da busca textual na URL (mesmo teto de destaques / rankings). */
export const MAX_BUSCA_MM_CIDADES = 80;

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/** Path canônico (`#/marca/<slug>` ou `#/modelo/<marca>/<modelo>`) a partir do escopo. */
export function pathMmCidades(escopo: EscopoUrlMmCidades): string {
  return escopo.tipo === "marca"
    ? hashMarca(escopo.marca)
    : hashModelo(escopo.marca, escopo.modelo);
}

/** O hash é `#/marca/<slug>`? Ignora query. */
export function ehRotaMmMarca(hash: string): boolean {
  return /^#\/marca\/[a-z0-9-]+\/?$/i.test(partesHash(hash)[0]);
}

/** O hash é `#/modelo/<marca>/<modelo>`? Ignora query. */
export function ehRotaMmModelo(hash: string): boolean {
  return /^#\/modelo\/[a-z0-9-]+\/[a-z0-9-]+\/?$/i.test(partesHash(hash)[0]);
}

/**
 * O hash é `#/marca/<slug>` ou `#/modelo/<marca>/<modelo>`? Ignora query
 * (`?q=`, `?com_modelo=1`, `?ord=`, …).
 */
export function ehRotaMmCidades(hash: string): boolean {
  return ehRotaMmMarca(hash) || ehRotaMmModelo(hash);
}

/**
 * Lê a busca textual do hash (`?q=`). Trim de espaços; vazia quando ausente
 * ou só whitespace. Fora de `#/marca` / `#/modelo`, devolve `""`.
 */
export function lerBuscaMmCidades(hash: string): string {
  if (!ehRotaMmCidades(hash)) return "";
  return (new URLSearchParams(partesHash(hash)[1]).get("q") ?? "")
    .trim()
    .slice(0, MAX_BUSCA_MM_CIDADES);
}

/**
 * Hash canônico de `#/marca/<slug>` ou `#/modelo/<marca>/<modelo>` com busca
 * textual opcional (`?q=` omitido quando vazio após trim) e ordenação
 * opcional (`?ord=`). Preserva os demais query params de `hashAtual` quando
 * o path for o mesmo (ex.: `?com_modelo=1`). Com `ord` indefinido, mantém
 * `?ord=` já presente em `hashAtual`; `string` define; `null` remove.
 */
export function hashMmCidades(
  escopo: EscopoUrlMmCidades,
  q: string = "",
  hashAtual: string = "",
  ord?: string | null,
): string {
  const base = pathMmCidades(escopo);
  const pathAtual = partesHash(hashAtual)[0].replace(/\/$/, "");
  const mesmaRota = pathAtual.toLowerCase() === base.toLowerCase();
  const p = new URLSearchParams(mesmaRota ? partesHash(hashAtual)[1] : "");
  const busca = q.trim().slice(0, MAX_BUSCA_MM_CIDADES);
  if (busca) p.set("q", busca);
  else p.delete("q");
  aplicarOrdEmParams(p, ord);
  const qs = p.toString().replace(/\+/g, "%20");
  return base + (qs ? "?" + qs : "");
}

/**
 * Atualiza o hash de `#/marca` / `#/modelo` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 * `deps.ord` atualiza `?ord=` (`string` | `null`); omitido preserva o valor
 * atual da URL.
 */
export function sincronizarUrlMmCidades(
  escopo: EscopoUrlMmCidades,
  q: string,
  deps: {
    hashAtual?: string;
    replaceState?: (data: unknown, unused: string, url: string) => void;
    ord?: string | null;
  } = {},
): string {
  const hashAtual =
    deps.hashAtual ?? (typeof location !== "undefined" ? location.hash : "");
  const replaceState =
    deps.replaceState ??
    ((data, unused, url) => {
      history.replaceState(data, unused, url);
    });
  const novo = hashMmCidades(escopo, q, hashAtual, deps.ord);
  if (novo !== hashAtual) replaceState(null, "", novo);
  return novo;
}

export const REGIOES: Record<string, string> = {
  "1": "Norte",
  "2": "Nordeste",
  "3": "Sudeste",
  "4": "Sul",
  "5": "Centro-Oeste",
};

export { montarGeografia, somarCidades } from "./mm-geo-base";
export type { Geografia };

export interface Grupo {
  chave: string;
  qtd: number;
  /** Frota total do grupo (todos os municípios dele, tendo ou não a marca). */
  frota: number;
  populacao: number;
  /** Municípios do grupo com pelo menos 1 veículo. */
  comVeiculo: number;
}

/** Agrupa por UF ou região. Inclui grupos sem nenhum veículo. Ordena pela quantidade. */
export function agrupar(
  geo: Geografia,
  porPosicao: Map<number, number>,
  chaveDe: (posicao: number) => string,
): Grupo[] {
  const grupos = new Map<string, Grupo>();
  geo.codigos.forEach((_, p) => {
    const chave = chaveDe(p);
    let g = grupos.get(chave);
    if (!g) {
      g = { chave, qtd: 0, frota: 0, populacao: 0, comVeiculo: 0 };
      grupos.set(chave, g);
    }
    g.frota += geo.frota[p]!;
    g.populacao += geo.populacao[p]!;
    const q = porPosicao.get(p) ?? 0;
    g.qtd += q;
    if (q > 0) g.comVeiculo++;
  });
  return [...grupos.values()].sort((a, b) => b.qtd - a.qtd);
}

export const porUf = (geo: Geografia) => (p: number) => geo.ufs[p]!;
export const porRegiao = (geo: Geografia) => (p: number) =>
  REGIOES[geo.codigos[p]![0]!] ?? "";

export interface CidadeNoRanking {
  posicao: number;
  codigo: string;
  nome: string;
  uf: string;
  qtd: number;
  porMil: number;
  /** Fração da frota do município. */
  participacao: number;
}

export function cidadesDoRanking(
  geo: Geografia,
  porPosicao: Map<number, number>,
): CidadeNoRanking[] {
  return [...porPosicao].map(([p, qtd]) => ({
    posicao: p,
    codigo: geo.codigos[p]!,
    nome: geo.nomes[p]!,
    uf: geo.ufs[p]!,
    qtd,
    porMil: geo.populacao[p]! > 0 ? (qtd / geo.populacao[p]!) * 1000 : 0,
    participacao: geo.frota[p]! > 0 ? qtd / geo.frota[p]! : 0,
  }));
}

// ---------- Ordenação clicável: lista completa de cidades ----------

/**
 * Colunas clicáveis da lista "Ver todas as N cidades" em `#/marca` e `#/modelo`.
 * `porMil` pode ser null (sem população) — vai sempre para o fim.
 */
export type ColunaOrdemCidadesMM = "nome" | "uf" | "qtd" | "porMil" | "pct";

export type DirecaoOrdemCidadesMM = "asc" | "desc";

export interface EstadoOrdemCidadesMM {
  coluna: ColunaOrdemCidadesMM;
  direcao: DirecaoOrdemCidadesMM;
}

/** Opções do seletor mobile "Ordenar por". */
export const ORDENS_CIDADES_MM: readonly {
  valor: ColunaOrdemCidadesMM;
  rotulo: string;
}[] = [
  { valor: "qtd", rotulo: "Veículos" },
  { valor: "porMil", rotulo: "Por 1.000 hab." },
  { valor: "pct", rotulo: "% da frota" },
  { valor: "nome", rotulo: "Município (A–Z)" },
  { valor: "uf", rotulo: "UF (A–Z)" },
];

/** Padrão: mais veículos primeiro. */
export const ORDEM_CIDADES_MM_PADRAO: EstadoOrdemCidadesMM = {
  coluna: "qtd",
  direcao: "desc",
};

/** Colunas válidas de `?ord=` na lista de cidades (`#/modelo/...`). */
export const COLUNAS_ORD_CIDADES_MM: readonly ColunaOrdemCidadesMM[] = [
  "nome",
  "uf",
  "qtd",
  "porMil",
  "pct",
];

export function ehColunaOrdemCidadesMM(v: string): v is ColunaOrdemCidadesMM {
  return (
    v === "nome" || v === "uf" || v === "qtd" || v === "porMil" || v === "pct"
  );
}

/** Texto → A–Z; numérico → maior → menor. */
export function direcaoPadraoColunaCidadesMM(
  coluna: ColunaOrdemCidadesMM,
): DirecaoOrdemCidadesMM {
  return coluna === "nome" || coluna === "uf" ? "asc" : "desc";
}

/**
 * Lê a ordenação da lista de cidades em `#/modelo/...` (`?ord=`).
 * Coluna inválida → padrão (qtd desc). Fora de `#/modelo/...`, devolve o padrão.
 */
export function lerOrdMmCidades(hash: string): EstadoOrdemCidadesMM {
  if (!ehRotaMmModelo(hash)) return { ...ORDEM_CIDADES_MM_PADRAO };
  return lerOrdDoHash(
    hash,
    COLUNAS_ORD_CIDADES_MM,
    ORDEM_CIDADES_MM_PADRAO,
    direcaoPadraoColunaCidadesMM,
  );
}

/**
 * Há `?ord=` com coluna válida em `#/modelo/...`? Usado para abrir a lista
 * completa de cidades no carregamento (como `?q=`). Inválido / ausente → false.
 */
export function temOrdMmCidadesValido(hash: string): boolean {
  if (!ehRotaMmModelo(hash)) return false;
  const raw = (
    new URLSearchParams(partesHash(hash)[1]).get(PARAM_ORD) ?? ""
  ).trim();
  if (!raw) return false;
  const m = /^(.*)-(asc|desc)$/i.exec(raw);
  if (m) return ehColunaOrdemCidadesMM(m[1]!);
  return ehColunaOrdemCidadesMM(raw);
}

/** Serializa ordenação de cidades para `?ord=` (null = omitir / padrão). */
export function formatarOrdMmCidades(
  estado: EstadoOrdUrl<ColunaOrdemCidadesMM>,
): string | null {
  return formatarOrdUrl(
    estado,
    ORDEM_CIDADES_MM_PADRAO,
    direcaoPadraoColunaCidadesMM,
  );
}

/**
 * Primeiro clique numa coluna usa a direção padrão; novo clique na mesma
 * inverte. Trocar de coluna reinicia na direção padrão.
 */
export function proximaOrdemCidadesMM(
  atual: EstadoOrdemCidadesMM,
  coluna: ColunaOrdemCidadesMM,
): EstadoOrdemCidadesMM {
  if (atual.coluna === coluna) {
    return {
      coluna,
      direcao: atual.direcao === "asc" ? "desc" : "asc",
    };
  }
  return { coluna, direcao: direcaoPadraoColunaCidadesMM(coluna) };
}

/**
 * Linha normalizada para ordenar a lista completa de cidades.
 * `porMil` null = sem população (fica no fim em qualquer direção).
 */
export interface LinhaCidadeMM {
  /** Código IBGE estável para desempate. */
  id: string;
  nome: string;
  uf: string;
  qtd: number;
  porMil: number | null;
  /** Fração da frota do município (0–1). */
  pct: number;
}

/**
 * Converte cidade do ranking + população do geo em linha ordenável.
 * Sem população → `porMil` null.
 */
export function linhaCidadeMM(
  c: Pick<
    CidadeNoRanking,
    "codigo" | "nome" | "uf" | "qtd" | "porMil" | "participacao"
  >,
  populacao: number,
): LinhaCidadeMM {
  return {
    id: c.codigo,
    nome: c.nome,
    uf: c.uf,
    qtd: c.qtd,
    porMil: populacao > 0 ? c.porMil : null,
    pct: c.participacao,
  };
}

/**
 * Ordenação estável por coluna. Nulls (`porMil`) no fim em qualquer direção.
 * Empate: qtd desc, nome A–Z, uf A–Z, id A–Z. Não muta a lista original.
 */
export function ordenarCidadesMM(
  linhas: readonly LinhaCidadeMM[],
  ordem: EstadoOrdemCidadesMM,
): LinhaCidadeMM[] {
  const fator = ordem.direcao === "asc" ? 1 : -1;
  const desempate = (a: LinhaCidadeMM, b: LinhaCidadeMM) =>
    b.qtd - a.qtd ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.uf.localeCompare(b.uf, "pt-BR") ||
    a.id.localeCompare(b.id, "pt-BR");
  return [...linhas].sort((a, b) => {
    if (ordem.coluna === "nome" || ordem.coluna === "uf") {
      const va = ordem.coluna === "uf" ? a.uf : a.nome;
      const vb = ordem.coluna === "uf" ? b.uf : b.nome;
      const c = va.localeCompare(vb, "pt-BR");
      return fator * c || desempate(a, b);
    }
    const va = a[ordem.coluna];
    const vb = b[ordem.coluna];
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (va !== vb) return fator * ((va as number) < (vb as number) ? -1 : 1);
    return desempate(a, b);
  });
}

/**
 * Interpreta `aria-sort` + coluna do DOM como estado de ordem.
 * Inválido / ausente → padrão (qtd desc).
 */
export function ordemCidadesMMDeAria(
  coluna: string,
  ariaSort: string | null | undefined,
): EstadoOrdemCidadesMM {
  if (!ehColunaOrdemCidadesMM(coluna)) return ORDEM_CIDADES_MM_PADRAO;
  if (ariaSort === "ascending") return { coluna, direcao: "asc" };
  if (ariaSort === "descending") return { coluna, direcao: "desc" };
  return { coluna, direcao: direcaoPadraoColunaCidadesMM(coluna) };
}

const COLUNAS_CSV_CIDADES_MM = [
  "Município",
  "UF",
  "Veículos",
  "Por 1.000 hab.",
  "% da frota",
] as const;

/**
 * Normaliza consulta cidade/UF: tira vírgulas (`Curitiba, SP` → `curitiba sp`),
 * acentos e caixa — alinhado ao filtro rápido da seção de cidades da marca.
 */
export function normalizarBuscaCidadesMM(texto: string): string {
  return normalizar(
    texto
      .replace(/[?!¿¡]+/g, " ")
      .replace(/[.,;:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/**
 * Filtro instantâneo por município e/ou UF (lista "Ver todas as N cidades").
 * Insensível a maiúsculas e acentos (NFD). Casa nome, sigla ou combinações
 * como `"Curitiba PR"` / `"Curitiba, SP"` / `"SC"`. Texto vazio = tudo (cópia rasa).
 */
export function filtrarCidadesMM<T extends { nome: string; uf: string }>(
  linhas: readonly T[],
  texto: string,
): T[] {
  const q = normalizarBuscaCidadesMM(texto);
  if (!q) return [...linhas];
  return linhas.filter((l) => {
    const nome = normalizar(l.nome);
    const uf = normalizar(l.uf);
    if (nome.includes(q) || uf.includes(q)) return true;
    return normalizar(`${l.nome} ${l.uf}`).includes(q);
  });
}

/**
 * Contagem ao vivo da lista completa de cidades.
 * Com filtro ativo: `"Mostrando X de Y cidades"`; sem matches: mensagem clara;
 * sem filtro: `"Y no total"`.
 */
export function textoContagemCidadesMM(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhuma cidade corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "cidade" : "cidades";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return `${n(total)} no total`;
}

/**
 * Mínimo de cidades para o filtro rápido enxuto (busca / UF) — mais de 8.
 * Mantido alinhado a {@link MIN_ITENS_FILTRO_RAPIDO_MM} em `mm-detalhe-ui`.
 */
export const MIN_ITENS_FILTRO_RAPIDO_CIDADES_MM = 9;

/** Busca/UF enxutos só quando a lista interna justifica o campo. */
export function temFiltroRapidoCidadesMM(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_ITENS_FILTRO_RAPIDO_CIDADES_MM;
}

/**
 * Campo de busca + botão Limpar do filtro rápido de cidades.
 * String vazia se a lista tiver poucos itens. O select de UF fica a cargo
 * da página (já existe no bloco de controles).
 */
export function htmlFiltroRapidoBuscaCidadesMM(
  qtd: number,
  opcoes: { id?: string; valor?: string } = {},
): string {
  if (!temFiltroRapidoCidadesMM(qtd)) return "";
  const id = opcoes.id ?? "lista-cidades-busca";
  const valor = opcoes.valor ?? "";
  const filtrando = Boolean(valor.trim());
  return (
    `<label class="sr-only" for="${esc(id)}">Buscar cidade ou UF</label>` +
    `<input id="${esc(id)}" type="search" class="mm-cidades-busca mm-filtro-rapido-busca" ` +
    `placeholder="Buscar cidade ou UF (ex.: Curitiba, SP)..." autocomplete="off" spellcheck="false" ` +
    `aria-label="Buscar cidade ou UF" value="${esc(valor)}" />` +
    `<button type="button" class="filtro-limpar mm-cidades-limpar mm-filtro-rapido-limpar" ` +
    `data-mm-cidades-limpar${filtrando ? "" : " hidden"}>Limpar</button>`
  );
}

/**
 * CSV da lista completa de cidades (UTF-8 com BOM, separador `;`).
 * Uma linha por município, na ordem já recebida (filtro + ordenação ativos).
 */
export function csvCidadesMM(linhas: readonly LinhaCidadeMM[]): string {
  const rows = linhas.map((c) => [
    c.nome,
    c.uf,
    c.qtd,
    numeroCsv(c.porMil, 1),
    numeroCsv(c.pct * 100, 1),
  ]);
  return gerarCsv(COLUNAS_CSV_CIDADES_MM, rows);
}

/**
 * Slug seguro/curto da busca textual para nomes de arquivo CSV.
 * Vazio quando a consulta está em branco. Ex.: `"São José"` → `"sao-jose"`.
 */
export function slugBuscaMmCidades(consulta: string, maxLen = 40): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/**
 * Nome do arquivo CSV da lista de cidades (marca ou modelo).
 * Com busca (`?q=`), acrescenta o slug no final (ex.: `…-cidades-campinas.csv`).
 * Sem busca (omitida/vazia): comportamento idêntico ao anterior.
 */
export function nomeArquivoCsvCidadesMM(opcoes: {
  tipo: "marca" | "modelo";
  marcaSlug: string;
  modeloSlug?: string;
  comModelo?: boolean;
  busca?: string;
}): string {
  const marca = slugNome(opcoes.marcaSlug);
  const sufixo = opcoes.comModelo ? "-com-modelo" : "";
  const slugBusca = slugBuscaMmCidades(opcoes.busca ?? "");
  const sufixoBusca = slugBusca ? `-${slugBusca}` : "";
  if (opcoes.tipo === "marca")
    return `quantos-carros-marca-${marca}-cidades${sufixo}${sufixoBusca}.csv`;
  return (
    `quantos-carros-modelo-${marca}-` +
    slugNome(opcoes.modeloSlug ?? "") +
    `-cidades${sufixo}${sufixoBusca}.csv`
  );
}

/**
 * Mínimo de linhas geográficas (UFs / regiões / cidades) para recolher a
 * cauda sob `<details class="mm-geo-mais">`. Equivale a “mais de 8”.
 */
export const LIMITE_GEO_VISIVEL = 8;

/** Parte itens em visíveis + cauda longa (divulgação progressiva). */
export function partirGeoVisivel<T>(
  itens: readonly T[],
  limite = LIMITE_GEO_VISIVEL,
): { visiveis: T[]; resto: T[] } {
  if (itens.length <= limite) return { visiveis: [...itens], resto: [] };
  return {
    visiveis: itens.slice(0, limite) as T[],
    resto: itens.slice(limite) as T[],
  };
}

/**
 * Concatena o bloco principal com `<details class="mm-geo-mais">` quando há
 * linhas além do limite. `summary` é texto curto controlado (escapado).
 */
export function htmlComGeoMais(
  htmlPrincipal: string,
  htmlResto: string | null,
  summary: string,
): string {
  if (!htmlResto) return htmlPrincipal;
  return (
    htmlPrincipal +
    `<details class="mm-geo-mais">` +
    `<summary><span class="mm-geo-mais-contagem">${esc(summary)}</span></summary>` +
    `<div class="mm-geo-mais-corpo">${htmlResto}</div>` +
    `</details>`
  );
}

/**
 * Rótulo do summary da cauda geográfica.
 * Ex.: `"Ver mais 19 estados"`, `"Ver mais 2 regiões"`.
 */
export function rotuloGeoMais(
  resto: number,
  tipo: "estados" | "regiões" | "cidades",
): string {
  if (!(resto > 0)) return "";
  const n = resto.toLocaleString("pt-BR");
  if (tipo === "estados") {
    return resto === 1 ? "Ver mais 1 estado" : `Ver mais ${n} estados`;
  }
  if (tipo === "regiões") {
    return resto === 1 ? "Ver mais 1 região" : `Ver mais ${n} regiões`;
  }
  return resto === 1 ? "Ver mais 1 cidade" : `Ver mais ${n} cidades`;
}

/**
 * Filtra grupos/linhas geográficas com quantidade > 0.
 * Útil ao montar tabelas sob `?com_modelo=1` (já recalculadas a montante).
 */
export function gruposComRegistroGeoMM<
  T extends { qtd?: number; total?: number },
>(grupos: readonly T[]): T[] {
  return grupos.filter((g) => {
    const v = g.qtd ?? g.total ?? 0;
    return Number.isFinite(v) && v > 0;
  });
}

/** Ordenação interativa da tabela "Por estado" (marca/modelo). */
export type OrdemGruposMM =
  "qtd" | "pct-frota" | "por-mil" | "vs-brasil" | "nome";

export const ORDENS_GRUPOS_MM: readonly {
  valor: OrdemGruposMM;
  rotulo: string;
}[] = [
  { valor: "qtd", rotulo: "Quantidade" },
  { valor: "pct-frota", rotulo: "% da frota local" },
  { valor: "por-mil", rotulo: "Por 100 mil hab." },
  { valor: "vs-brasil", rotulo: "vs. Brasil" },
  { valor: "nome", rotulo: "Estado (A–Z)" },
];

/**
 * Colunas clicáveis das tabelas geográficas (Por estado / Por região).
 * `por100k` ordena por veículos por 100 mil hab. (mesma ordem que por 1.000).
 */
export type ColunaOrdemGeoMM = "nome" | "total" | "pct" | "por100k";

export type DirecaoOrdemGeoMM = "asc" | "desc";

export interface EstadoOrdemGeoMM {
  coluna: ColunaOrdemGeoMM;
  direcao: DirecaoOrdemGeoMM;
}

/** Padrão: mais veículos primeiro (SP costuma liderar). */
export const ORDEM_GEO_MM_PADRAO: EstadoOrdemGeoMM = {
  coluna: "total",
  direcao: "desc",
};

export function ehColunaOrdemGeoMM(v: string): v is ColunaOrdemGeoMM {
  return v === "nome" || v === "total" || v === "pct" || v === "por100k";
}

/** Texto → A–Z; numérico → maior → menor. */
export function direcaoPadraoColunaGeoMM(
  coluna: ColunaOrdemGeoMM,
): DirecaoOrdemGeoMM {
  return coluna === "nome" ? "asc" : "desc";
}

/**
 * Primeiro clique numa coluna usa a direção padrão; novo clique na mesma
 * inverte. Trocar de coluna reinicia na direção padrão.
 */
export function proximaOrdemGeoMM(
  atual: EstadoOrdemGeoMM,
  coluna: ColunaOrdemGeoMM,
): EstadoOrdemGeoMM {
  if (atual.coluna === coluna) {
    return {
      coluna,
      direcao: atual.direcao === "asc" ? "desc" : "asc",
    };
  }
  return { coluna, direcao: direcaoPadraoColunaGeoMM(coluna) };
}

/** Linha normalizada para ordenar estados ou regiões pelas mesmas colunas. */
export interface LinhaGeoMM {
  /** Identificador estável (UF ou slug da região) para desempate. */
  id: string;
  nome: string;
  total: number;
  /** Fração do total da marca/modelo (0–1). */
  pct: number;
  /** Veículos por 100 mil habitantes. */
  por100k: number;
}

export function linhaGeoDeGrupo(
  g: Grupo,
  nome: string,
  totalAlvo: number,
): LinhaGeoMM {
  return {
    id: g.chave,
    nome,
    total: g.qtd,
    pct: totalAlvo > 0 ? g.qtd / totalAlvo : 0,
    por100k: g.populacao > 0 ? (g.qtd / g.populacao) * 100_000 : 0,
  };
}

export function linhaGeoDeRegiao(r: RegiaoMM): LinhaGeoMM {
  return {
    id: r.slug,
    nome: r.nome,
    total: r.total,
    pct: r.pct,
    por100k: r.por100Mil,
  };
}

/**
 * Ordenação estável por coluna. Empate: total desc, depois `id` A–Z.
 * Não muta a lista original.
 */
export function ordenarLinhasGeoMM(
  linhas: readonly LinhaGeoMM[],
  ordem: EstadoOrdemGeoMM,
): LinhaGeoMM[] {
  const fator = ordem.direcao === "asc" ? 1 : -1;
  return [...linhas].sort((a, b) => {
    if (ordem.coluna === "nome") {
      const c = a.nome.localeCompare(b.nome, "pt-BR");
      return (
        fator * c || b.total - a.total || a.id.localeCompare(b.id, "pt-BR")
      );
    }
    const va = a[ordem.coluna];
    const vb = b[ordem.coluna];
    if (va !== vb) return fator * (va < vb ? -1 : va > vb ? 1 : 0);
    return b.total - a.total || a.id.localeCompare(b.id, "pt-BR");
  });
}

/** Ordena grupos (UFs) pelas colunas geográficas clicáveis. */
export function ordenarGruposPorGeoMM(
  grupos: readonly Grupo[],
  ordem: EstadoOrdemGeoMM,
  totalAlvo: number,
  nome: (chave: string) => string,
): Grupo[] {
  const porId = new Map(grupos.map((g) => [g.chave, g]));
  return ordenarLinhasGeoMM(
    grupos.map((g) => linhaGeoDeGrupo(g, nome(g.chave), totalAlvo)),
    ordem,
  ).map((l) => porId.get(l.id)!);
}

/** Ordena regiões pelas colunas geográficas clicáveis. */
export function ordenarRegioesPorGeoMM(
  regioes: readonly RegiaoMM[],
  ordem: EstadoOrdemGeoMM,
): RegiaoMM[] {
  const porId = new Map(regioes.map((r) => [r.slug, r]));
  return ordenarLinhasGeoMM(regioes.map(linhaGeoDeRegiao), ordem).map((l) =>
    porId.get(l.id)!,
  );
}

/** Valor da barra proporcional conforme a coluna geográfica ativa. */
export function valorBarraGeoMM(
  linha: LinhaGeoMM,
  coluna: ColunaOrdemGeoMM,
): number {
  if (coluna === "nome") return linha.total;
  return linha[coluna];
}

/**
 * Mapeia a ordem geográfica para a ordem do seletor legado (Comparar top 3 /
 * barras no modo avançado). `pct` e `total` equivalem a quantidade.
 */
export function ordemGruposDeGeoMM(ordem: EstadoOrdemGeoMM): OrdemGruposMM {
  if (ordem.coluna === "nome") return "nome";
  if (ordem.coluna === "por100k") return "por-mil";
  return "qtd";
}

// ---------- Ordenação clicável: Modelos da marca ----------

/**
 * Colunas clicáveis da tabela Modelos da marca em `#/marca/<slug>`.
 * `idade` / `ano` podem ser null (sem histograma) — vão sempre para o fim.
 */
export type ColunaOrdemModelosMM = "nome" | "qtd" | "pct" | "idade" | "ano";

export type DirecaoOrdemModelosMM = "asc" | "desc";

export interface EstadoOrdemModelosMM {
  coluna: ColunaOrdemModelosMM;
  direcao: DirecaoOrdemModelosMM;
}

/** Padrão: mais veículos primeiro. */
export const ORDEM_MODELOS_MM_PADRAO: EstadoOrdemModelosMM = {
  coluna: "qtd",
  direcao: "desc",
};

/** Colunas válidas de `?ord=` na tabela de modelos (`#/marca/...`). */
export const COLUNAS_ORD_MODELOS_MM: readonly ColunaOrdemModelosMM[] = [
  "nome",
  "qtd",
  "pct",
  "idade",
  "ano",
];

export function ehColunaOrdemModelosMM(v: string): v is ColunaOrdemModelosMM {
  return (
    v === "nome" || v === "qtd" || v === "pct" || v === "idade" || v === "ano"
  );
}

/** Texto → A–Z; numérico → maior → menor. */
export function direcaoPadraoColunaModelosMM(
  coluna: ColunaOrdemModelosMM,
): DirecaoOrdemModelosMM {
  return coluna === "nome" ? "asc" : "desc";
}

/**
 * Lê a ordenação da tabela de modelos em `#/marca/...` (`?ord=`).
 * Coluna inválida → padrão (qtd desc). Fora de `#/marca/...`, devolve o padrão.
 */
export function lerOrdMmModelos(hash: string): EstadoOrdemModelosMM {
  if (!ehRotaMmMarca(hash)) return { ...ORDEM_MODELOS_MM_PADRAO };
  return lerOrdDoHash(
    hash,
    COLUNAS_ORD_MODELOS_MM,
    ORDEM_MODELOS_MM_PADRAO,
    direcaoPadraoColunaModelosMM,
  );
}

/** Serializa ordenação de modelos para `?ord=` (null = omitir / padrão). */
export function formatarOrdMmModelos(
  estado: EstadoOrdUrl<ColunaOrdemModelosMM>,
): string | null {
  return formatarOrdUrl(
    estado,
    ORDEM_MODELOS_MM_PADRAO,
    direcaoPadraoColunaModelosMM,
  );
}

/**
 * Primeiro clique numa coluna usa a direção padrão; novo clique na mesma
 * inverte. Trocar de coluna reinicia na direção padrão.
 */
export function proximaOrdemModelosMM(
  atual: EstadoOrdemModelosMM,
  coluna: ColunaOrdemModelosMM,
): EstadoOrdemModelosMM {
  if (atual.coluna === coluna) {
    return {
      coluna,
      direcao: atual.direcao === "asc" ? "desc" : "asc",
    };
  }
  return { coluna, direcao: direcaoPadraoColunaModelosMM(coluna) };
}

/** Linha normalizada para ordenar os modelos da marca. */
export interface LinhaModeloMarcaMM {
  /** Slug estável para desempate. */
  id: string;
  nome: string;
  qtd: number;
  /** Fração do total da marca no recorte (0–1). */
  pct: number;
  /** Idade média em anos; null se sem histograma. */
  idade: number | null;
  /** Ano de fabricação mais comum; null se sem histograma. */
  ano: number | null;
}

/**
 * Ordenação estável por coluna. Nulls (`idade` / `ano`) no fim em qualquer
 * direção. Empate: qtd desc, depois `id` A–Z. Não muta a lista original.
 */
export function ordenarLinhasModelosMM(
  linhas: readonly LinhaModeloMarcaMM[],
  ordem: EstadoOrdemModelosMM,
): LinhaModeloMarcaMM[] {
  const fator = ordem.direcao === "asc" ? 1 : -1;
  const desempate = (a: LinhaModeloMarcaMM, b: LinhaModeloMarcaMM) =>
    b.qtd - a.qtd || a.id.localeCompare(b.id, "pt-BR");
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
    if (va !== vb) return fator * ((va as number) < (vb as number) ? -1 : 1);
    return desempate(a, b);
  });
}

/**
 * Interpreta `aria-sort` + coluna do DOM (ou atributos) como estado de ordem.
 * Inválido / ausente → padrão (qtd desc).
 */
export function ordemModelosMMDeAria(
  coluna: string,
  ariaSort: string | null | undefined,
): EstadoOrdemModelosMM {
  if (!ehColunaOrdemModelosMM(coluna)) return ORDEM_MODELOS_MM_PADRAO;
  if (ariaSort === "ascending") return { coluna, direcao: "asc" };
  if (ariaSort === "descending") return { coluna, direcao: "desc" };
  return { coluna, direcao: direcaoPadraoColunaModelosMM(coluna) };
}

export interface ContextoOrdenarGruposMM {
  /** Participação do alvo na frota do Brasil (qtd / frotaBr). */
  shareBr: number;
  /** Nome exibido do grupo (para ordem alfabética). */
  nome: (chave: string) => string;
}

/** Métrica numérica da ordem; `null` = sem base (vai para o fim). */
function metricaGrupoMM(
  g: Grupo,
  ordem: OrdemGruposMM,
  shareBr: number,
): number | null {
  if (ordem === "qtd" || ordem === "nome") return g.qtd;
  if (ordem === "pct-frota") return g.frota > 0 ? g.qtd / g.frota : null;
  if (ordem === "por-mil")
    return g.populacao > 0 ? (g.qtd / g.populacao) * 1000 : null;
  // vs-brasil
  return g.frota > 0 && shareBr > 0 ? g.qtd / g.frota / shareBr : null;
}

/**
 * Ordena grupos pela métrica pedida. Valores sem frota/população (ou vs. Brasil
 * nulo) ficam no fim. Desempate: quantidade decrescente, depois chave.
 */
export function ordenarGruposMM(
  grupos: readonly Grupo[],
  ordem: OrdemGruposMM,
  contexto: ContextoOrdenarGruposMM,
): Grupo[] {
  return [...grupos].sort((a, b) => {
    if (ordem === "nome") {
      const c = contexto
        .nome(a.chave)
        .localeCompare(contexto.nome(b.chave), "pt-BR");
      return c || b.qtd - a.qtd || a.chave.localeCompare(b.chave, "pt-BR");
    }
    const va = metricaGrupoMM(a, ordem, contexto.shareBr);
    const vb = metricaGrupoMM(b, ordem, contexto.shareBr);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va !== null && vb !== null && va !== vb) return vb - va;
    return b.qtd - a.qtd || a.chave.localeCompare(b.chave, "pt-BR");
  });
}

/**
 * Valor da barra proporcional da última coluna conforme a métrica ativa.
 * Em ordem por nome (ou quantidade), usa a quantidade.
 */
export function valorBarraGrupoMM(
  g: Grupo,
  ordem: OrdemGruposMM,
  shareBr: number,
): number {
  return metricaGrupoMM(g, ordem, shareBr) ?? 0;
}

/**
 * Link do comparador com os 2 ou 3 primeiros modelos da marca (já ordenados).
 * Precisa de pelo menos 2 modelos.
 */
export function linkCompararTopModelos(
  marcaSlug: string,
  modelos: readonly { slug: string }[],
): string | null {
  if (modelos.length < 2) return null;
  return hashCompararMM(
    "modelos",
    modelos.slice(0, 3).map((m) => `${marcaSlug}/${m.slug}`),
  );
}

/** Rótulo do atalho: "Comparar top 3 modelos" ou "Comparar 2 modelos". */
export function rotuloCompararTopModelos(n: number): string {
  return n >= 3 ? "Comparar top 3 modelos" : "Comparar 2 modelos";
}

/**
 * Link do comparador de estados com os 2 ou 3 primeiros da ordenação ativa.
 * Precisa de pelo menos 2 estados.
 */
export function linkCompararTopEstadosMM(
  ufs: readonly Grupo[],
  ordem: OrdemGruposMM,
  alvoTotal: number,
  frotaBr: number,
  nome: (chave: string) => string = (k) => k,
): { href: string; n: number } | null {
  const shareBr = frotaBr > 0 ? alvoTotal / frotaBr : 0;
  const top = ordenarGruposMM(ufs, ordem, { shareBr, nome })
    .slice(0, 3)
    .map((g) => g.chave);
  if (top.length < 2) return null;
  return { href: hashCompararEstados(top), n: top.length };
}

/** Rótulo: "Comparar top 3 estados" ou "Comparar top 2 estados". */
export function rotuloCompararTopEstadosMM(n: number): string {
  return n >= 3 ? "Comparar top 3 estados" : "Comparar top 2 estados";
}

/** Região agregada a partir dos totais por UF (marca/modelo). */
export interface RegiaoMM {
  nome: string;
  /** Slug de rota (`regiao.slug`), alinhado a `hashRegiao`. */
  slug: string;
  total: number;
  populacao: number;
  /** Frota total SENATRAN da região (todos os municípios). */
  frota: number;
  /** (total / população) × 100.000; 0 se população for 0. */
  por100Mil: number;
  /** Fração do total da marca/modelo no Brasil (0–1). */
  pct: number;
  /** Quantidade de UFs da região com pelo menos 1 veículo do alvo. */
  ufsComRegistro: number;
}

function regioesBase(): Map<string, { meta: Regiao; g: Grupo }> {
  const out = new Map<string, { meta: Regiao; g: Grupo }>();
  for (const r of REGIOES_UF) {
    out.set(r.slug, {
      meta: r,
      g: { chave: r.slug, qtd: 0, frota: 0, populacao: 0, comVeiculo: 0 },
    });
  }
  return out;
}

/**
 * Agrega os grupos por UF nas 5 grandes regiões do IBGE.
 * Sempre devolve as 5 (inclusive com total 0), ordenadas por total decrescente
 * (desempate por nome). População e frota vêm da soma dos estados já carregados.
 */
export function agregarRegioesDeUfs(
  ufs: readonly Grupo[],
  totalAlvo: number,
): RegiaoMM[] {
  const porSlug = regioesBase();
  for (const u of ufs) {
    const reg = regiaoDaUf(u.chave);
    if (!reg) continue;
    const slot = porSlug.get(reg.slug);
    if (!slot) continue;
    slot.g.qtd += u.qtd;
    slot.g.frota += u.frota;
    slot.g.populacao += u.populacao;
    if (u.qtd > 0) slot.g.comVeiculo += 1;
  }
  return [...porSlug.values()]
    .map(({ meta, g }) => {
      const populacao = g.populacao;
      return {
        nome: meta.nome,
        slug: meta.slug,
        total: g.qtd,
        populacao,
        frota: g.frota,
        por100Mil: populacao > 0 ? (g.qtd / populacao) * 100_000 : 0,
        pct: totalAlvo > 0 ? g.qtd / totalAlvo : 0,
        ufsComRegistro: g.comVeiculo,
      };
    })
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"));
}

const COLUNAS_CSV_REGIOES_MM = [
  "Região",
  "Veículos",
  "% do total",
  "Por 100 mil hab.",
  "UFs com registro",
] as const;

/**
 * CSV da distribuição por região (UTF-8 com BOM, separador `;`).
 * Uma linha por região, na ordem já recebida (ex.: ordenação ativa da UI).
 */
export function csvRegioesMM(regioes: readonly RegiaoMM[]): string {
  const linhas = regioes.map((r) => [
    r.nome,
    r.total,
    numeroCsv(r.pct * 100, 1),
    numeroCsv(r.por100Mil, 2),
    r.ufsComRegistro,
  ]);
  return gerarCsv(COLUNAS_CSV_REGIOES_MM, linhas);
}

/** Nome do arquivo CSV da seção Por região (marca ou modelo). */
export function nomeArquivoCsvRegioesMM(opcoes: {
  tipo: "marca" | "modelo";
  marcaSlug: string;
  modeloSlug?: string;
  comModelo?: boolean;
}): string {
  const marca = slugNome(opcoes.marcaSlug);
  const sufixo = opcoes.comModelo ? "-com-modelo" : "";
  if (opcoes.tipo === "marca")
    return `quantos-carros-marca-${marca}-regioes${sufixo}.csv`;
  return (
    `quantos-carros-modelo-${marca}-` +
    slugNome(opcoes.modeloSlug ?? "") +
    `-regioes${sufixo}.csv`
  );
}

/** Converte região agregada em `Grupo` para reutilizar ordenação/barra. */
function grupoDeRegiaoMM(r: RegiaoMM): Grupo {
  return {
    chave: r.slug,
    qtd: r.total,
    frota: r.frota,
    populacao: r.populacao,
    comVeiculo: r.total > 0 ? 1 : 0,
  };
}

/**
 * Ordena regiões pela mesma métrica da tabela "Por estado"
 * (`OrdemGruposMM`).
 */
export function ordenarRegioesMM(
  regioes: readonly RegiaoMM[],
  ordem: OrdemGruposMM,
  shareBr: number,
): RegiaoMM[] {
  const porSlug = new Map(regioes.map((r) => [r.slug, r]));
  return ordenarGruposMM(regioes.map(grupoDeRegiaoMM), ordem, {
    shareBr,
    nome: (slug) => porSlug.get(slug)?.nome ?? slug,
  }).map((g) => porSlug.get(g.chave)!);
}

/** Valor da barra proporcional conforme a métrica ativa (espelha estados). */
export function valorBarraRegiaoMM(
  r: RegiaoMM,
  ordem: OrdemGruposMM,
  shareBr: number,
): number {
  return valorBarraGrupoMM(grupoDeRegiaoMM(r), ordem, shareBr);
}

/**
 * Link do comparador de regiões com as 2 ou 3 primeiras (ordenação ativa),
 * só entre regiões com total > 0. Precisa de pelo menos 2.
 */
export function linkCompararTopRegioesMM(
  regioes: readonly RegiaoMM[],
  ordem: OrdemGruposMM = "qtd",
  alvoTotal = 0,
  frotaBr = 0,
): { href: string; n: number } | null {
  const shareBr = frotaBr > 0 ? alvoTotal / frotaBr : 0;
  const top = ordenarRegioesMM(regioes, ordem, shareBr)
    .filter((r) => r.total > 0)
    .slice(0, 3);
  if (top.length < 2) return null;
  return { href: hashCompararRegioes(top.map((r) => r.slug)), n: top.length };
}

/** Rótulo: "Comparar top 3 regiões" ou "Comparar top 2 regiões". */
export function rotuloCompararTopRegioesMM(n: number): string {
  return n >= 3 ? "Comparar top 3 regiões" : "Comparar top 2 regiões";
}

/**
 * Conteúdo da célula Município nas tabelas de cidades de `#/marca/<slug>`
 * e `#/modelo/<slug>`: link + estrela compacta (+ posição e UF opcionais).
 * Reutiliza `botaoFavorito` (`soIcone`); o listener global
 * `ligarBotoesFavorito` sincroniza cliques sem recarregar a página.
 */
export function htmlNomeMunicipioMm(
  m: Pick<CidadeNoRanking, "codigo" | "nome" | "uf">,
  opcoes: {
    posicao?: number;
    mostrarUf?: boolean;
    armazem?: Parameters<typeof botaoFavorito>[1];
  } = {},
): string {
  return (
    (opcoes.posicao !== undefined ? opcoes.posicao + ". " : "") +
    `<a href="${esc(hashMunicipio(m.codigo, m.nome))}">${esc(m.nome)}</a> ` +
    botaoFavorito(m.codigo, opcoes.armazem, {
      nome: m.nome,
      uf: m.uf,
      soIcone: true,
    }) +
    (opcoes.mostrarUf ? ` <span class="busca-uf">${esc(m.uf)}</span>` : "")
  );
}

/**
 * Link do comparador de cidades com os 2 ou 3 primeiros (ordem já recebida).
 * Precisa de pelo menos 2 cidades.
 */
export function linkCompararTopCidadesMM(
  cidades: readonly Pick<CidadeNoRanking, "codigo">[],
): { href: string; n: number } | null {
  const top = cidades.slice(0, 3).map((c) => c.codigo);
  if (top.length < 2) return null;
  return { href: hashComparar(top), n: top.length };
}

/** Rótulo: "Comparar top 3 cidades" ou "Comparar top 2 cidades". */
export function rotuloCompararTopCidadesMM(n: number): string {
  return n >= 3 ? "Comparar top 3 cidades" : "Comparar top 2 cidades";
}

/**
 * Atalho Comparar top 2/3 cidades na ordem já recebida (filtro + ordenação).
 * Aceita `id` ({@link LinhaCidadeMM}) ou `codigo` ({@link CidadeNoRanking}).
 * Precisa de pelo menos 2 linhas; com 0 ou 1 devolve `null` (ocultar o link).
 * A lista deve já refletir `?com_modelo=1` quando ativo na página de marca.
 */
export function atalhoCompararTopCidadesMM(
  linhas: readonly { id?: string; codigo?: string }[],
): { href: string; rotulo: string } | null {
  const codigos = linhas
    .slice(0, 3)
    .map((l) => l.id ?? l.codigo ?? "")
    .filter((c) => c.length > 0);
  if (codigos.length < 2) return null;
  return {
    href: hashComparar(codigos),
    rotulo: rotuloCompararTopCidadesMM(codigos.length),
  };
}

/** Mínimo de municípios para "Cidade aleatória" em marca/modelo. */
export const MIN_CIDADE_ALEATORIA_MM = 1;

/** Mínimo de municípios distintos para "Sortear duelo" em marca/modelo. */
export const MIN_DUELO_CIDADES_MM = 2;

/** Linha mínima para sorteio (aceita `id` de {@link LinhaCidadeMM} ou `codigo`). */
export type LinhaSorteioCidadeMM = {
  id?: string;
  codigo?: string;
  nome?: string;
};

function codigoLinhaSorteioCidadeMM(l: LinhaSorteioCidadeMM): string {
  return (l.id ?? l.codigo ?? "").trim();
}

function clamparRngCidadesMM(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceCidadesMM(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngCidadesMM(rng) * n));
}

/**
 * Municípios elegíveis ao sorteio: código IBGE não vazio, sem duplicatas
 * (preserva a primeira ocorrência / ordem do recorte filtrado).
 */
export function cidadesElegiveisSorteioMM(
  linhas: readonly LinhaSorteioCidadeMM[],
): { codigo: string; nome: string }[] {
  const out: { codigo: string; nome: string }[] = [];
  const vistos = new Set<string>();
  for (const l of linhas) {
    const codigo = codigoLinhaSorteioCidadeMM(l);
    if (!codigo || vistos.has(codigo)) continue;
    vistos.add(codigo);
    out.push({ codigo, nome: l.nome ?? "" });
  }
  return out;
}

/**
 * Sorteia uma cidade do recorte filtrado atual de `#/marca` / `#/modelo` e
 * devolve `#/municipio/<ibge>` (com slug quando o nome é conhecido).
 * `null` se o recorte estiver vazio.
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 */
export function sortearCidadeMM(
  linhas: readonly LinhaSorteioCidadeMM[],
  rng: () => number = Math.random,
): string | null {
  const elegiveis = cidadesElegiveisSorteioMM(linhas);
  if (elegiveis.length < MIN_CIDADE_ALEATORIA_MM) return null;
  const i = escolherIndiceCidadesMM(elegiveis.length, rng);
  const escolhido = elegiveis[i];
  if (!escolhido) return null;
  return hashMunicipio(escolhido.codigo, escolhido.nome || undefined);
}

/**
 * Sorteia 2 cidades distintas do recorte filtrado atual e devolve
 * `#/comparar?cidades=<ibge1>,<ibge2>` (via {@link hashComparar}).
 * `null` se houver menos de {@link MIN_DUELO_CIDADES_MM} elegíveis.
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 */
export function sortearDueloCidadesMM(
  linhas: readonly LinhaSorteioCidadeMM[],
  rng: () => number = Math.random,
): string | null {
  const elegiveis = cidadesElegiveisSorteioMM(linhas);
  if (elegiveis.length < MIN_DUELO_CIDADES_MM) return null;

  const i = escolherIndiceCidadesMM(elegiveis.length, rng);
  const primeiro = elegiveis[i]!;
  const resto = elegiveis.filter((_, j) => j !== i);
  const j = escolherIndiceCidadesMM(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashComparar([primeiro.codigo, segundo.codigo]);
}

/** Só exibe "Cidade aleatória" com pelo menos 1 município no recorte. */
export function temCidadesParaAleatoriaMM(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_CIDADE_ALEATORIA_MM;
}

/** Só exibe "Sortear duelo" com pelo menos 2 municípios distintos. */
export function temCidadesParaDueloMM(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_DUELO_CIDADES_MM;
}

/**
 * Botão discreto "Cidade aleatória" (estilo Copiar link).
 * Devolve string vazia se o recorte filtrado tiver menos de 1 município.
 */
export function botaoCidadeAleatoriaMM(
  linhas: readonly LinhaSorteioCidadeMM[],
): string {
  const qtd = cidadesElegiveisSorteioMM(linhas).length;
  if (!temCidadesParaAleatoriaMM(qtd)) return "";
  const tip = "Abrir um município aleatório deste recorte";
  return (
    `<button type="button" class="copiar-link" data-mm-cid-aleatoria ` +
    `title="${esc(tip)}" aria-label="Cidade aleatória">Cidade aleatória</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 municípios distintos no recorte.
 * Inclui `data-sortear-duelo` para o atalho de teclado `s`.
 */
export function botaoSortearDueloCidadesMM(
  linhas: readonly LinhaSorteioCidadeMM[],
): string {
  const qtd = cidadesElegiveisSorteioMM(linhas).length;
  if (!temCidadesParaDueloMM(qtd)) return "";
  const tip = "Sortear dois municípios distintos deste recorte para comparar";
  const aria = "Sortear duelo entre duas cidades";
  return (
    `<button type="button" class="copiar-link" data-mm-cid-duelo ` +
    `data-sortear-duelo title="${esc(tip)}" aria-label="${esc(aria)}">` +
    `Sortear duelo</button>`
  );
}

/** Mínimo de UFs para "Estado aleatório" em marca/modelo. */
export const MIN_ESTADO_ALEATORIO_MM = 1;

/** Mínimo de UFs distintas para "Sortear duelo" em marca/modelo. */
export const MIN_DUELO_ESTADOS_MM = 2;

/** Linha mínima para sorteio de estado (aceita `chave` de {@link Grupo} ou `uf`). */
export type LinhaSorteioEstadoMM = {
  chave?: string;
  uf?: string;
};

function clamparRngEstadosMM(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceEstadosMM(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngEstadosMM(rng) * n));
}

/**
 * UFs distintas da lista de estados (trim + maiúsculas), ordem preservada.
 * Aceita `chave` ({@link Grupo}) ou `uf`. Ignora siglas vazias e duplicatas.
 */
export function ufsDistintasEstadosMM(
  linhas: readonly LinhaSorteioEstadoMM[],
): string[] {
  const ufs: string[] = [];
  for (const l of linhas) {
    const uf = (l.uf ?? l.chave ?? "").trim().toUpperCase();
    if (!uf || ufs.includes(uf)) continue;
    ufs.push(uf);
  }
  return ufs;
}

/**
 * Sorteia um estado da lista de `#/marca` / `#/modelo` e devolve
 * `#/estado/<UF>` (via {@link hashEstado}).
 * `null` se a lista estiver vazia.
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 */
export function sortearEstadoMM(
  linhas: readonly LinhaSorteioEstadoMM[],
  rng: () => number = Math.random,
): string | null {
  const ufs = ufsDistintasEstadosMM(linhas);
  if (ufs.length < MIN_ESTADO_ALEATORIO_MM) return null;
  const i = escolherIndiceEstadosMM(ufs.length, rng);
  const uf = ufs[i];
  if (!uf) return null;
  return hashEstado(uf);
}

/**
 * Sorteia 2 estados distintos da lista e devolve
 * `#/comparar/estados?itens=<UF1>,<UF2>` (via {@link hashCompararEstados}).
 * `null` se houver menos de {@link MIN_DUELO_ESTADOS_MM} UFs distintas.
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 */
export function sortearDueloEstadosMM(
  linhas: readonly LinhaSorteioEstadoMM[],
  rng: () => number = Math.random,
): string | null {
  const ufs = ufsDistintasEstadosMM(linhas);
  if (ufs.length < MIN_DUELO_ESTADOS_MM) return null;

  const i = escolherIndiceEstadosMM(ufs.length, rng);
  const primeiro = ufs[i]!;
  const resto = ufs.filter((_, j) => j !== i);
  const j = escolherIndiceEstadosMM(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashCompararEstados([primeiro, segundo]);
}

/** Só exibe "Estado aleatório" com pelo menos 1 UF na lista. */
export function temEstadosParaAleatoriaMM(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_ESTADO_ALEATORIO_MM;
}

/** Só exibe "Sortear duelo" com pelo menos 2 UFs distintas. */
export function temEstadosParaDueloMM(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_DUELO_ESTADOS_MM;
}

/**
 * Botão discreto "Estado aleatório" (estilo Copiar link).
 * Devolve string vazia se a lista tiver menos de 1 estado.
 * Atributo: `data-mm-est-aleatoria`.
 */
export function botaoEstadoAleatorioMM(
  linhas: readonly LinhaSorteioEstadoMM[],
): string {
  const qtd = ufsDistintasEstadosMM(linhas).length;
  if (!temEstadosParaAleatoriaMM(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-mm-est-aleatoria ` +
    `title="${esc("Abrir um estado aleatório deste recorte")}" ` +
    `aria-label="${esc("Estado aleatório deste recorte")}">` +
    `Estado aleatório</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 UFs distintas na lista.
 * Inclui `data-sortear-duelo` para o atalho de teclado <kbd>s</kbd>.
 * Atributo: `data-mm-est-duelo`.
 */
export function botaoSortearDueloEstadosMM(
  linhas: readonly LinhaSorteioEstadoMM[],
): string {
  const qtd = ufsDistintasEstadosMM(linhas).length;
  if (!temEstadosParaDueloMM(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-mm-est-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear dois estados distintos deste recorte para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre dois estados")}">` +
    `Sortear duelo</button>`
  );
}

/** Mínimo de modelos válidos para "Modelo aleatório" em `#/marca`. */
export const MIN_MODELO_ALEATORIO_MM = 1;

/** Mínimo de modelos válidos para "Sortear duelo" em `#/marca`. */
export const MIN_DUELO_MODELOS_MM = 2;

/**
 * Linha mínima para sorteio de modelos da marca (`id`/`slug` + `nome`).
 * Aceita o formato de {@link LinhaModeloMarcaMM} (`id` = slug).
 */
export type LinhaSorteioModeloMM = {
  id?: string;
  slug?: string;
  nome: string;
};

function clamparRngModelosMM(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceModelosMM(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngModelosMM(rng) * n));
}

/**
 * Modelos elegíveis ao sorteio na seção Modelos da marca: sempre exclui
 * `"Sem modelo informado"` (mesmo com `?com_modelo=0`), exige slug não vazio
 * e deduplica por slug (preserva a primeira ocorrência / ordem do recorte).
 */
export function modelosElegiveisSorteioMM(
  linhas: readonly LinhaSorteioModeloMM[],
): { slug: string; nome: string }[] {
  const out: { slug: string; nome: string }[] = [];
  const vistos = new Set<string>();
  for (const l of linhas) {
    const slug = (l.slug ?? l.id ?? "").trim();
    if (!slug || vistos.has(slug)) continue;
    if (eModeloSemInformacao({ nome: l.nome, slug })) continue;
    vistos.add(slug);
    out.push({ slug, nome: l.nome });
  }
  return out;
}

/**
 * Sorteia um modelo válido do recorte filtrado de `#/marca/<slug>` e devolve
 * `#/modelo/<marca>/<modelo>` (via {@link hashModelo}).
 * Sempre exclui `"Sem modelo informado"`. `null` se não houver elegível.
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 */
export function sortearModeloMM(
  marcaSlug: string,
  linhas: readonly LinhaSorteioModeloMM[],
  rng: () => number = Math.random,
): string | null {
  const marca = marcaSlug.trim();
  if (!marca) return null;
  const elegiveis = modelosElegiveisSorteioMM(linhas);
  if (elegiveis.length < MIN_MODELO_ALEATORIO_MM) return null;
  const i = escolherIndiceModelosMM(elegiveis.length, rng);
  const escolhido = elegiveis[i];
  if (!escolhido) return null;
  return hashModelo(marca, escolhido.slug);
}

/**
 * Sorteia 2 modelos distintos e válidos e devolve
 * `#/comparar/modelos?itens=<marca/modelo>,…` (via {@link hashCompararMM}).
 * Sempre exclui `"Sem modelo informado"`. `null` se houver menos de
 * {@link MIN_DUELO_MODELOS_MM} elegíveis.
 */
export function sortearDueloModelosMM(
  marcaSlug: string,
  linhas: readonly LinhaSorteioModeloMM[],
  rng: () => number = Math.random,
): string | null {
  const marca = marcaSlug.trim();
  if (!marca) return null;
  const elegiveis = modelosElegiveisSorteioMM(linhas);
  if (elegiveis.length < MIN_DUELO_MODELOS_MM) return null;

  const i = escolherIndiceModelosMM(elegiveis.length, rng);
  const primeiro = elegiveis[i]!;
  const resto = elegiveis.filter((_, j) => j !== i);
  const j = escolherIndiceModelosMM(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashCompararMM("modelos", [
    `${marca}/${primeiro.slug}`,
    `${marca}/${segundo.slug}`,
  ]);
}

/** Só exibe "Modelo aleatório" com pelo menos 1 modelo válido. */
export function temModelosParaAleatoriaMM(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_MODELO_ALEATORIO_MM;
}

/** Só exibe "Sortear duelo" com pelo menos 2 modelos válidos. */
export function temModelosParaDueloMM(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_DUELO_MODELOS_MM;
}

/**
 * HTML dos botões de sorteio (Modelo aleatório + Sortear duelo) para a
 * barra de ações de Modelos da marca. Devolve string vazia se nenhum
 * botão for elegível. Atualize este HTML quando o filtro de busca mudar.
 */
export function htmlSorteiosModelosMarcaMM(
  linhas: readonly LinhaSorteioModeloMM[],
): string {
  return botaoModeloAleatorioMM(linhas) + botaoSortearDueloModelosMM(linhas);
}

/**
 * Botão discreto "Modelo aleatório" (estilo Copiar link).
 * Devolve string vazia se não houver modelo válido (sempre excluindo
 * `"Sem modelo informado"`). Atributo: `data-mm-mod-aleatorio`.
 */
export function botaoModeloAleatorioMM(
  linhas: readonly LinhaSorteioModeloMM[],
): string {
  const qtd = modelosElegiveisSorteioMM(linhas).length;
  if (!temModelosParaAleatoriaMM(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-mm-mod-aleatorio ` +
    `title="${esc("Abrir um modelo aleatório deste recorte")}" ` +
    `aria-label="${esc("Modelo aleatório deste recorte")}">` +
    `Modelo aleatório</button>`
  );
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Comparar top).
 * Devolve string vazia se houver menos de 2 modelos válidos (sempre
 * excluindo `"Sem modelo informado"`). Inclui `data-sortear-duelo` para
 * o atalho de teclado <kbd>s</kbd>. Atributo: `data-mm-mod-duelo`.
 */
export function botaoSortearDueloModelosMM(
  linhas: readonly LinhaSorteioModeloMM[],
): string {
  const qtd = modelosElegiveisSorteioMM(linhas).length;
  if (!temModelosParaDueloMM(qtd)) return "";
  return (
    `<button type="button" class="copiar-link" data-mm-mod-duelo ` +
    `data-sortear-duelo ` +
    `title="${esc("Sortear dois modelos distintos deste recorte para comparar")}" ` +
    `aria-label="${esc("Sortear duelo entre dois modelos")}">` +
    `Sortear duelo</button>`
  );
}
