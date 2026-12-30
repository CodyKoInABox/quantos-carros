/**
 * Página `#/favoritos`: gerencia todos os favoritos tipados do localStorage
 * (`src/favoritos.ts`). Carregada só sob demanda via `import()` em `main.ts`.
 */

import "./destaques-favoritos-ui.css";
import "./pagina-favoritos.css";
import "./destaques-favoritos-moderno.css";
import "./favoritos-moderno.css";
import "./favoritos-ux-moderno.css";
import "./favoritos-cards-moderno.css";
import { hashComparar, MAX_CIDADES } from "./comparar";
import {
  hashCompararEstados,
  hashCompararMM,
  MAX_ITENS,
} from "./comparar-mm-rotas";
import { botaoCopiarLink } from "./copiar-link";
import {
  codigoMunicipioDoId,
  limparFavoritos,
  listarFavoritos,
  removerFavorito,
  type Favorito,
  type TipoFavorito,
} from "./favoritos";
import {
  botaoCopiarListaFavoritos,
  botaoLimparBuscaFavoritos,
  consultaFavoritosAtiva,
  copiarListaFavoritos,
  htmlBuscaFavoritosVazia,
  htmlLimparFiltrosFavoritosSeAtivo,
  normalizarOrdemFavoritos,
  OPCOES_ORDEM_FAVORITOS,
  processarFavoritosVisiveis,
  temFiltrosFavoritosAtivos,
  type OrdemFavoritos,
} from "./favoritos-filtros";
import { esc } from "./html";
import { botaoImprimir } from "./imprimir";
import { linkMapa } from "./link-mapa";
import { CAPITAIS } from "./regiao-estado-base";
import {
  HASH_EXCLUSIVOS,
  HASH_FAVORITOS,
  HASH_PESQUISA,
  hashRanking,
} from "./rotas";
import { mostrarToast } from "./toast";
import { tituloPagina } from "./titulos";

/** Prefixo IBGE (2 dígitos) → UF, derivado das capitais. */
const PREFIXO_UF: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(CAPITAIS).map(([uf, codigo]) => [codigo.slice(0, 2), uf]),
);

export { HASH_FAVORITOS };

/** Home do site (mapa interativo). */
export const HASH_INICIO_FAVORITOS = "#/";

/** Rankings (visão geral). */
export const HASH_RANKING_FAVORITOS = hashRanking(null);

/** Catálogo de carros exclusivos (sem misturar motos). */
export const HASH_FAV_EXCLUSIVOS_CARROS = HASH_EXCLUSIVOS;

/** Catálogo de motos exclusivas (estritamente separado dos carros). */
export const HASH_FAV_EXCLUSIVOS_MOTOS = `${HASH_EXCLUSIVOS}?cat=motos-exclusivas`;

/** Classe do breadcrumb (reusa tipografia `.mun-breadcrumb`). */
export const CLASSE_BREADCRUMB_FAVORITOS = "mun-breadcrumb fav-breadcrumb";

/** `aria-label` do breadcrumb de `#/favoritos`. */
export const ARIA_BREADCRUMB_FAVORITOS = "Você está em";

/** Item do estado vazio (descoberta enxuta). */
export interface AtalhoVazioFavoritos {
  href: string;
  rotulo: string;
  primaria?: boolean;
  attrs?: string;
}

/**
 * Atalhos do estado vazio: mapa, pesquisa, rankings e exclusivos
 * (carros ≠ motos). Ordem fixa e escaneável — sem beco sem saída.
 */
export function atalhosEstadoVazioFavoritos(): readonly AtalhoVazioFavoritos[] {
  return [
    {
      href: HASH_INICIO_FAVORITOS,
      rotulo: "Mapa interativo",
      primaria: true,
      attrs: " data-voltar",
    },
    { href: HASH_PESQUISA, rotulo: "Pesquisar cidade ou marca" },
    { href: HASH_RANKING_FAVORITOS, rotulo: "Rankings" },
    { href: HASH_FAV_EXCLUSIVOS_CARROS, rotulo: "Carros exclusivos" },
    { href: HASH_FAV_EXCLUSIVOS_MOTOS, rotulo: "Motos exclusivas" },
  ];
}

function itemBreadcrumbFavoritos(
  href: string,
  rotulo: string,
  atual = false,
): string {
  const aria = atual ? ' aria-current="page"' : "";
  return `<li><a href="${esc(href)}"${aria}>${esc(rotulo)}</a></li>`;
}

/** Trilha clara: Início › Favoritos. */
export function htmlBreadcrumbFavoritos(): string {
  return (
    `<nav class="${CLASSE_BREADCRUMB_FAVORITOS}" data-fav-breadcrumb ` +
    `aria-label="${ARIA_BREADCRUMB_FAVORITOS}">` +
    `<ol>` +
    itemBreadcrumbFavoritos(HASH_INICIO_FAVORITOS, "Início") +
    itemBreadcrumbFavoritos(HASH_FAVORITOS, "Favoritos", true) +
    `</ol></nav>`
  );
}

/** Timeout para cancelar o estado "Confirmar?" do Limpar todos. */
export const MS_CONFIRMAR_LIMPAR_FAVORITOS = 4000;

/** Filtros da página (Marcas/Modelos agrupa os dois tipos). */
export type FiltroFavoritos =
  "todos" | "municipio" | "estado" | "regiao" | "marca-modelo" | "pesquisa";

export type ContagensFavoritos = {
  todos: number;
  municipio: number;
  estado: number;
  regiao: number;
  "marca-modelo": number;
  pesquisa: number;
};

const FILTROS: readonly {
  id: FiltroFavoritos;
  rotulo: string;
}[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "municipio", rotulo: "Municípios" },
  { id: "estado", rotulo: "Estados" },
  { id: "regiao", rotulo: "Regiões" },
  { id: "marca-modelo", rotulo: "Marcas/Modelos" },
  { id: "pesquisa", rotulo: "Pesquisas" },
];

const BADGE_TIPO: Record<TipoFavorito, string> = {
  municipio: "Município",
  estado: "Estado",
  regiao: "Região",
  marca: "Marca",
  modelo: "Modelo",
  pesquisa: "Pesquisa",
};

type Armazem = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Contagens reais por categoria (Marcas/Modelos = marca + modelo). */
export function contagensFavoritos(
  lista: readonly Favorito[],
): ContagensFavoritos {
  const c: ContagensFavoritos = {
    todos: lista.length,
    municipio: 0,
    estado: 0,
    regiao: 0,
    "marca-modelo": 0,
    pesquisa: 0,
  };
  for (const f of lista) {
    if (f.tipo === "municipio") c.municipio += 1;
    else if (f.tipo === "estado") c.estado += 1;
    else if (f.tipo === "regiao") c.regiao += 1;
    else if (f.tipo === "marca" || f.tipo === "modelo") c["marca-modelo"] += 1;
    else if (f.tipo === "pesquisa") c.pesquisa += 1;
  }
  return c;
}

/** Categorias (exceto "todos") com pelo menos 1 item. */
export function categoriasComFavoritos(
  contagens: ContagensFavoritos,
): Exclude<FiltroFavoritos, "todos">[] {
  const ids: Exclude<FiltroFavoritos, "todos">[] = [
    "municipio",
    "estado",
    "regiao",
    "marca-modelo",
    "pesquisa",
  ];
  return ids.filter((id) => contagens[id] > 0);
}

/** Pílulas por tipo só quando há itens em 2+ categorias. */
export function deveExibirFiltrosTipo(contagens: ContagensFavoritos): boolean {
  return categoriasComFavoritos(contagens).length >= 2;
}

/** UF de um município favorito (título `Nome (UF)` ou prefixo IBGE). */
export function ufDeMunicipioFavorito(f: Favorito): string | null {
  if (f.tipo !== "municipio") return null;
  const doTitulo = /\(([A-Z]{2})\)\s*$/.exec(f.titulo.trim());
  if (doTitulo) return doTitulo[1]!;
  const codigo = codigoMunicipioDoId(f.id);
  if (!codigo) return null;
  return PREFIXO_UF[codigo.slice(0, 2)] ?? null;
}

/** UFs distintas dos municípios favoritos (ordem salva). */
export function ufsMunicipiosFavoritos(lista: readonly Favorito[]): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const f of lista) {
    const uf = ufDeMunicipioFavorito(f);
    if (!uf || vistos.has(uf)) continue;
    vistos.add(uf);
    out.push(uf);
  }
  return out;
}

/** Só municípios salvos (nenhuma outra categoria). */
export function soMunicipiosFavoritos(contagens: ContagensFavoritos): boolean {
  return (
    contagens.municipio > 0 && categoriasComFavoritos(contagens).length === 1
  );
}

/**
 * Filtro por UF só com municípios em 2+ estados (sem outras categorias).
 */
export function deveExibirFiltrosUf(lista: readonly Favorito[]): boolean {
  const contagens = contagensFavoritos(lista);
  return (
    soMunicipiosFavoritos(contagens) &&
    ufsMunicipiosFavoritos(lista).length >= 2
  );
}

/** Filtra a lista pela categoria ativa. */
export function filtrarFavoritos(
  lista: readonly Favorito[],
  filtro: FiltroFavoritos,
): Favorito[] {
  if (filtro === "todos") return [...lista];
  if (filtro === "marca-modelo") {
    return lista.filter((f) => f.tipo === "marca" || f.tipo === "modelo");
  }
  return lista.filter((f) => f.tipo === filtro);
}

/** Filtra municípios por UF (`null` / vazio = todos). */
export function filtrarFavoritosPorUf(
  lista: readonly Favorito[],
  uf: string | null | undefined,
): Favorito[] {
  const u = (uf ?? "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(u)) return [...lista];
  return lista.filter((f) => ufDeMunicipioFavorito(f) === u);
}

/** Garante filtro de tipo válido para a lista atual. */
export function normalizarFiltroFavoritos(
  lista: readonly Favorito[],
  filtro: FiltroFavoritos,
): FiltroFavoritos {
  const contagens = contagensFavoritos(lista);
  if (!deveExibirFiltrosTipo(contagens)) return "todos";
  if (filtro === "todos") return "todos";
  if (FILTROS.some((f) => f.id === filtro) && contagens[filtro] > 0) {
    return filtro;
  }
  return "todos";
}

/** UF ativa só se o filtro por estado estiver disponível. */
export function normalizarFiltroUfFavoritos(
  lista: readonly Favorito[],
  uf: string | null | undefined,
): string | null {
  if (!deveExibirFiltrosUf(lista)) return null;
  const u = (uf ?? "").trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(u)) return null;
  return ufsMunicipiosFavoritos(lista).includes(u) ? u : null;
}

/** Códigos IBGE dos municípios favoritos (ordem salva). */
export function codigosMunicipiosFavoritos(
  lista: readonly Favorito[],
): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const f of lista) {
    if (f.tipo !== "municipio") continue;
    const codigo = codigoMunicipioDoId(f.id);
    if (!codigo || vistos.has(codigo)) continue;
    vistos.add(codigo);
    out.push(codigo);
  }
  return out;
}

/** UFs dos estados favoritos (ordem salva). */
export function ufsEstadosFavoritos(lista: readonly Favorito[]): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const f of lista) {
    if (f.tipo !== "estado") continue;
    const uf = f.id.startsWith("estado:")
      ? f.id.slice("estado:".length).toUpperCase()
      : "";
    if (!/^[A-Z]{2}$/.test(uf) || vistos.has(uf)) continue;
    vistos.add(uf);
    out.push(uf);
  }
  return out;
}

/** Chaves `marca/modelo` dos modelos favoritos (ordem salva). */
export function chavesModelosFavoritos(lista: readonly Favorito[]): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const f of lista) {
    if (f.tipo !== "modelo") continue;
    const chave = f.id.startsWith("modelo:")
      ? f.id.slice("modelo:".length).toLowerCase()
      : "";
    if (!chave.includes("/") || vistos.has(chave)) continue;
    vistos.add(chave);
    out.push(chave);
  }
  return out;
}

/**
 * Quantidade de municípios no atalho Comparar (2…{@link MAX_CIDADES}).
 * `0` se houver menos de 2.
 */
export function qtdCompararMunicipiosFavoritos(
  lista: readonly Favorito[],
): number {
  const n = codigosMunicipiosFavoritos(lista).length;
  if (n < 2) return 0;
  return Math.min(n, MAX_CIDADES);
}

/** Rótulo curto: "Comparar 2 primeiras" / "Comparar 3 primeiras". */
export function rotuloCompararMunicipiosFavoritos(qtd: number): string {
  const n = Math.floor(qtd);
  if (n < 2) return "Comparar favoritas";
  return n === 2 ? "Comparar 2 primeiras" : `Comparar ${n} primeiras`;
}

/**
 * Link `#/comparar?cidades=…` com até {@link MAX_CIDADES} municípios
 * favoritos (ordem salva), ou `null` se houver menos de 2.
 */
export function hrefCompararMunicipiosFavoritos(
  lista: readonly Favorito[],
): string | null {
  const codigos = codigosMunicipiosFavoritos(lista);
  if (codigos.length < 2) return null;
  return hashComparar(codigos.slice(0, MAX_CIDADES));
}

/**
 * Link `#/comparar/estados?itens=…` com até {@link MAX_ITENS} estados
 * favoritos, ou `null` se houver menos de 2.
 */
export function hrefCompararEstadosFavoritos(
  lista: readonly Favorito[],
): string | null {
  const ufs = ufsEstadosFavoritos(lista);
  if (ufs.length < 2) return null;
  return hashCompararEstados(ufs.slice(0, MAX_ITENS));
}

/**
 * Link `#/comparar/modelos?itens=…` com até {@link MAX_ITENS} modelos
 * favoritos, ou `null` se houver menos de 2.
 */
export function hrefDueloModelosFavoritos(
  lista: readonly Favorito[],
): string | null {
  const modelos = chavesModelosFavoritos(lista);
  if (modelos.length < 2) return null;
  return hashCompararMM("modelos", modelos.slice(0, MAX_ITENS));
}

/**
 * Separa títulos no formato `Nome (UF)` para hierarquia tipográfica
 * (nome forte + UF tabular). Sem UF, devolve o título inteiro.
 */
export function partesTituloFavorito(titulo: string): {
  nome: string;
  uf: string | null;
} {
  const t = (titulo ?? "").trim();
  if (!t) return { nome: "", uf: null };
  const m = /^(.*?)\s*\(([A-Z]{2})\)\s*$/.exec(t);
  if (!m) return { nome: t, uf: null };
  const nome = (m[1] ?? "").trim();
  return { nome: nome || t, uf: m[2]! };
}

/** Estado vazio limpo com atalhos enxutos para começar a explorar. */
export function htmlEstadoVazioFavoritos(): string {
  const links = atalhosEstadoVazioFavoritos()
    .map((a, i) => {
      const cls =
        "fav-vazio-acao" + (a.primaria ? " fav-vazio-acao--primaria" : "");
      const link =
        `<a class="${cls}" href="${esc(a.href)}"${a.attrs ?? ""}>` +
        `${esc(a.rotulo)}</a>`;
      if (i === 0) return link;
      return `<span class="fav-vazio-sep" aria-hidden="true"> · </span>` + link;
    })
    .join("");
  return (
    `<div class="fav-vazio fav-vazio--cards" role="status">` +
    `<p class="fav-vazio-titulo">Nenhum favorito ainda</p>` +
    `<p class="fav-vazio-texto">Toque na estrela ★ em qualquer ficha para salvar. Tudo fica só neste navegador.</p>` +
    `<p class="fav-vazio-atalhos" aria-label="Começar a explorar">` +
    links +
    `</p></div>`
  );
}

function htmlBadgeTipo(tipo: TipoFavorito): string {
  return (
    `<span class="fav-badge fav-badge--${esc(tipo)}">` +
    `${esc(BADGE_TIPO[tipo])}</span>`
  );
}

function htmlTituloItemFavorito(f: Favorito): string {
  const { nome, uf } = partesTituloFavorito(f.titulo);
  const ufHtml = uf ? `<span class="fav-item-uf">${esc(uf)}</span>` : "";
  return (
    `<span class="fav-item-principal">` +
    `<span class="fav-item-titulo">${esc(nome)}</span>` +
    ufHtml +
    `</span>`
  );
}

function htmlItemFavorito(f: Favorito): string {
  const rotuloRemover = `Remover ${f.titulo} dos favoritos`;
  return (
    `<li class="fav-item fav-item--cards" data-fav-id="${esc(f.id)}">` +
    `<a class="fav-item-link" href="${esc(f.href)}">` +
    htmlTituloItemFavorito(f) +
    htmlBadgeTipo(f.tipo) +
    `</a>` +
    `<button type="button" class="fav-remover" data-fav-remover="${esc(f.id)}" ` +
    `aria-label="${esc(rotuloRemover)}" title="${esc(rotuloRemover)}">` +
    `Remover</button>` +
    `</li>`
  );
}

function htmlFiltros(
  contagens: ContagensFavoritos,
  filtro: FiltroFavoritos,
): string {
  if (!deveExibirFiltrosTipo(contagens)) return "";
  const chips = FILTROS.filter((f) => f.id === "todos" || contagens[f.id] > 0)
    .map((f) => {
      const n = contagens[f.id];
      const ativo = f.id === filtro;
      return (
        `<button type="button" class="fav-filtro mun-nav-pill"` +
        ` data-fav-filtro="${esc(f.id)}"` +
        ` aria-pressed="${ativo ? "true" : "false"}">` +
        `${esc(f.rotulo)}` +
        `<span class="fav-filtro-contagem" aria-hidden="true">${n}</span>` +
        `<span class="sr-only"> (${n})</span>` +
        `</button>`
      );
    })
    .join("");
  return (
    `<nav class="fav-filtros mun-nav-secoes" aria-label="Filtrar favoritos por tipo">` +
    `<div class="mun-nav-secoes-rolagem">${chips}</div>` +
    `</nav>`
  );
}

/** Contagem de municípios por UF (só tipo município). */
export function contagensUfMunicipiosFavoritos(
  lista: readonly Favorito[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const f of lista) {
    const uf = ufDeMunicipioFavorito(f);
    if (!uf) continue;
    out[uf] = (out[uf] ?? 0) + 1;
  }
  return out;
}

function htmlFiltrosUf(
  lista: readonly Favorito[],
  ufAtiva: string | null,
): string {
  if (!deveExibirFiltrosUf(lista)) return "";
  const ufs = ufsMunicipiosFavoritos(lista);
  const porUf = contagensUfMunicipiosFavoritos(lista);
  const total = lista.filter((f) => f.tipo === "municipio").length;
  const chips = [
    {
      id: "",
      rotulo: "Todos",
      n: total,
      ativo: ufAtiva == null,
    },
    ...ufs.map((uf) => ({
      id: uf,
      rotulo: uf,
      n: porUf[uf] ?? 0,
      ativo: ufAtiva === uf,
    })),
  ]
    .map(
      (f) =>
        `<button type="button" class="fav-filtro fav-filtro-uf mun-nav-pill"` +
        ` data-fav-filtro-uf="${esc(f.id)}"` +
        ` aria-pressed="${f.ativo ? "true" : "false"}">` +
        `${esc(f.rotulo)}` +
        `<span class="fav-filtro-contagem" aria-hidden="true">${f.n}</span>` +
        `<span class="sr-only"> (${f.n})</span>` +
        `</button>`,
    )
    .join("");
  return (
    `<nav class="fav-filtros fav-filtros-uf mun-nav-secoes" ` +
    `aria-label="Filtrar favoritos por UF">` +
    `<div class="mun-nav-secoes-rolagem">${chips}</div>` +
    `</nav>`
  );
}

/**
 * Atalho discreto "Comparar N primeiras" (secundário na barra de ações;
 * exportar/limpar/duelos ficam em Mais ações).
 */
export function htmlCompararRapidoFavoritos(
  lista: readonly Favorito[],
): string {
  const href = hrefCompararMunicipiosFavoritos(lista);
  const qtd = qtdCompararMunicipiosFavoritos(lista);
  if (!href || qtd < 2) return "";
  const rotulo = rotuloCompararMunicipiosFavoritos(qtd);
  return (
    `<a class="fav-comparar-rapido fav-comparar-rapido--discreto" href="${esc(href)}" ` +
    `data-fav-comparar-rapido>` +
    `${esc(rotulo)}</a>`
  );
}

/** Links de comparação/duelo (usados no menu Mais ações). */
function linksAtalhosInteligentes(lista: readonly Favorito[]): string[] {
  const partes: string[] = [];
  const hrefMun = hrefCompararMunicipiosFavoritos(lista);
  const qtdMun = qtdCompararMunicipiosFavoritos(lista);
  if (hrefMun && qtdMun >= 2) {
    partes.push(
      `<a class="df-mais-acoes-ctrl fav-atalho" href="${esc(hrefMun)}" ` +
        `data-fav-comparar-rapido>` +
        `${esc(rotuloCompararMunicipiosFavoritos(qtdMun))}</a>`,
    );
  }
  const hrefEst = hrefCompararEstadosFavoritos(lista);
  if (hrefEst) {
    const n = Math.min(ufsEstadosFavoritos(lista).length, MAX_ITENS);
    const rotulo = n === 2 ? "Comparar 2 estados" : `Comparar ${n} estados`;
    partes.push(
      `<a class="df-mais-acoes-ctrl fav-atalho" href="${esc(hrefEst)}">` +
        `${esc(rotulo)}</a>`,
    );
  }
  const hrefMod = hrefDueloModelosFavoritos(lista);
  if (hrefMod) {
    const n = Math.min(chavesModelosFavoritos(lista).length, MAX_ITENS);
    const rotulo = n === 2 ? "Duelar 2 modelos" : `Duelar ${n} modelos`;
    partes.push(
      `<a class="df-mais-acoes-ctrl fav-atalho" href="${esc(hrefMod)}">` +
        `${esc(rotulo)}</a>`,
    );
  }
  return partes;
}

/**
 * Espelho HTML dos atalhos (legado / leitores); o CSS do df-ui esconde a
 * faixa — o atalho visível é {@link htmlCompararRapidoFavoritos}.
 */
function htmlAtalhosInteligentes(lista: readonly Favorito[]): string {
  const partes = linksAtalhosInteligentes(lista).map((a) =>
    a.replace(/df-mais-acoes-ctrl /g, "fav-atalho--destaque "),
  );
  if (!partes.length) return "";
  return (
    `<div class="fav-atalhos" role="group" aria-label="Atalhos de comparação">` +
    partes.join("") +
    `</div>`
  );
}

const ID_MAIS_ACOES_FAVORITOS = "fav-mais-acoes-menu";

function itemMaisAcoesFavoritos(html: string): string {
  const t = html.trim();
  return t ? `<div class="df-mais-acoes-item">${t}</div>` : "";
}

function htmlSelectOrdemFavoritos(ordem: OrdemFavoritos): string {
  const idOrdem = "fav-ordem";
  const opcoes = OPCOES_ORDEM_FAVORITOS.map(
    (o) =>
      `<option value="${esc(o.id)}"${o.id === ordem ? " selected" : ""}>` +
      `${esc(o.rotulo)}</option>`,
  ).join("");
  return (
    `<label class="fav-ordem-rotulo controle" for="${idOrdem}">` +
    `<span>Ordenar</span>` +
    `<select id="${idOrdem}" class="fav-ordem" data-fav-ordem ` +
    `aria-label="Ordenar favoritos">${opcoes}</select>` +
    `</label>`
  );
}

function htmlBuscaFavoritosToolbar(busca: string): string {
  const temBusca = consultaFavoritosAtiva(busca) !== "";
  const idBusca = "fav-busca";
  return (
    `<div class="fav-busca">` +
    `<label class="sr-only" for="${idBusca}">Buscar favoritos</label>` +
    `<input type="search" id="${idBusca}" class="fav-busca-input" ` +
    `data-fav-busca placeholder="Buscar favoritos…" autocomplete="off" ` +
    `spellcheck="false" aria-label="Buscar favoritos" ` +
    `value="${esc(busca)}" />` +
    botaoLimparBuscaFavoritos(temBusca) +
    `</div>`
  );
}

function htmlMaisAcoesFavoritos(
  lista: readonly Favorito[],
  ordem: OrdemFavoritos,
): string {
  const itens = [
    htmlSelectOrdemFavoritos(ordem),
    botaoCopiarListaFavoritos(),
    ...linksAtalhosInteligentes(lista),
    botaoCopiarLink(),
    botaoImprimir(),
    botaoLimparTodosFavoritos(false),
  ].map(itemMaisAcoesFavoritos);
  return (
    `<div class="df-mais-acoes">` +
    `<button type="button" class="mun-acao df-mais-acoes-btn" ` +
    `popovertarget="${ID_MAIS_ACOES_FAVORITOS}" aria-expanded="false" ` +
    `aria-haspopup="true" aria-controls="${ID_MAIS_ACOES_FAVORITOS}" ` +
    `data-df-mais-acoes-btn>Mais ações</button>` +
    `<div id="${ID_MAIS_ACOES_FAVORITOS}" popover="auto" class="df-mais-acoes-menu" ` +
    `data-df-mais-acoes role="group" aria-label="Mais ações">` +
    itens.join("") +
    `</div></div>`
  );
}

function ligarMaisAcoesFavoritos(container: HTMLElement): void {
  const btn = container.querySelector<HTMLButtonElement>(
    "[data-df-mais-acoes-btn]",
  );
  const menu = container.querySelector<HTMLElement>("[data-df-mais-acoes]");
  if (!btn || !menu) return;
  if (btn.dataset.dfMaisLigado === "1") return;
  btn.dataset.dfMaisLigado = "1";

  const sincronizarAria = (aberto: boolean) => {
    btn.setAttribute("aria-expanded", aberto ? "true" : "false");
  };

  const posicionarPertoDoBotao = () => {
    if (
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("anchor-name", "--qc-df-mais")
    ) {
      return;
    }
    const r = btn.getBoundingClientRect();
    const mw = menu.offsetWidth || 220;
    const mh = menu.offsetHeight || 160;
    const top = Math.min(r.bottom + 6, window.innerHeight - mh - 8);
    const left = Math.min(Math.max(8, r.left), window.innerWidth - mw - 8);
    menu.style.position = "fixed";
    menu.style.margin = "0";
    menu.style.inset = "auto";
    menu.style.top = `${Math.max(8, top)}px`;
    menu.style.left = `${left}px`;
  };

  const temPopover =
    typeof (menu as HTMLElement & { showPopover?: () => void }).showPopover ===
    "function";

  if (temPopover) {
    menu.addEventListener("toggle", (ev) => {
      const aberto =
        "newState" in ev
          ? (ev as ToggleEvent).newState === "open"
          : menu.matches(":popover-open");
      sincronizarAria(aberto);
      if (aberto) posicionarPertoDoBotao();
    });
    return;
  }

  menu.hidden = true;
  btn.removeAttribute("popovertarget");
  const fechar = () => {
    menu.hidden = true;
    sincronizarAria(false);
  };
  const abrir = () => {
    menu.hidden = false;
    sincronizarAria(true);
    posicionarPertoDoBotao();
  };
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (menu.hidden) abrir();
    else fechar();
  });
  document.addEventListener("pointerdown", (ev) => {
    if (menu.hidden) return;
    const t = ev.target as Node | null;
    if (t && (menu.contains(t) || btn.contains(t))) return;
    fechar();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || menu.hidden) return;
    fechar();
    btn.focus();
  });
}

/** HTML do botão Limpar todos (confirmação em 2 cliques). */
export function botaoLimparTodosFavoritos(confirmando = false): string {
  if (confirmando) {
    return (
      `<button type="button" class="fav-limpar" data-fav-limpar ` +
      `data-confirmando="true" aria-label="Confirmar limpeza de todos os favoritos">` +
      `Confirmar?</button>`
    );
  }
  return (
    `<button type="button" class="fav-limpar" data-fav-limpar ` +
    `aria-label="Limpar todos os favoritos">Limpar todos</button>`
  );
}

export function botaoLimparTodosConfirmando(botao: HTMLElement): boolean {
  return botao.getAttribute("data-confirmando") === "true";
}

export function sincronizarBotaoLimparTodos(
  botao: HTMLElement,
  confirmando: boolean,
): void {
  if (confirmando) {
    botao.setAttribute("data-confirmando", "true");
    botao.textContent = "Confirmar?";
    botao.setAttribute("aria-label", "Confirmar limpeza de todos os favoritos");
  } else {
    botao.removeAttribute("data-confirmando");
    botao.textContent = "Limpar todos";
    botao.setAttribute("aria-label", "Limpar todos os favoritos");
  }
}

/** Opções de busca/ordem/UF da página (estado da UI). */
export type OpcoesPaginaFavoritos = {
  busca?: string;
  ordem?: OrdemFavoritos | string;
  /** UF ativa no filtro discreto (só municípios em 2+ estados). */
  filtroUf?: string | null;
};

/**
 * Monta o HTML completo da página (sem ligar eventos).
 * Com lista vazia, ignora o filtro e mostra o estado vazio.
 */
export function htmlPaginaFavoritos(
  lista: readonly Favorito[],
  filtro: FiltroFavoritos = "todos",
  opcoes: OpcoesPaginaFavoritos = {},
): string {
  const busca = opcoes.busca ?? "";
  const ordem = normalizarOrdemFavoritos(opcoes.ordem);
  const contagens = contagensFavoritos(lista);
  const filtroTipo = normalizarFiltroFavoritos(lista, filtro);
  const filtroUf = normalizarFiltroUfFavoritos(lista, opcoes.filtroUf);
  const topo =
    htmlBreadcrumbFavoritos() +
    `<p class="sobre-topo fav-topo"><a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a></p>` +
    `<header class="municipio-cabecalho mun-hero df-cabecalho">` +
    `<h2 class="municipio-titulo">Favoritos</h2>` +
    `<p class="municipio-sub mun-hero-meta">Salvos neste navegador. Nada sai do aparelho.</p>` +
    `</header>`;

  if (lista.length === 0) {
    return topo + htmlEstadoVazioFavoritos();
  }

  const porCategoria = filtrarFavoritosPorUf(
    filtrarFavoritos(lista, filtroTipo),
    filtroUf,
  );
  const visiveis = processarFavoritosVisiveis(porCategoria, busca, ordem);
  const buscando = consultaFavoritosAtiva(busca) !== "";
  const estadoFiltros = {
    busca,
    ordem,
    filtroTipo,
    filtroUf,
  };
  const filtrosAtivos = temFiltrosFavoritosAtivos(estadoFiltros);
  const limparFiltrosHtml = htmlLimparFiltrosFavoritosSeAtivo(estadoFiltros);
  const listaHtml =
    porCategoria.length === 0
      ? `<p class="fav-filtro-vazio" role="status">Nenhum item nesta categoria.` +
        (limparFiltrosHtml
          ? ` ${limparFiltrosHtml}`
          : " Escolha outro filtro.") +
        `</p>`
      : buscando && visiveis.length === 0
        ? htmlBuscaFavoritosVazia()
        : `<ul class="fav-lista" aria-label="Lista de favoritos">` +
          visiveis.map(htmlItemFavorito).join("") +
          `</ul>`;

  const resumo =
    buscando || filtrosAtivos
      ? `${visiveis.length} de ${lista.length}`
      : `${lista.length} ${lista.length === 1 ? "favorito" : "favoritos"}`;

  return (
    topo +
    `<div class="df-fav-barra">` +
    `<div class="df-fav-toolbar" data-fav-controles>` +
    htmlBuscaFavoritosToolbar(busca) +
    htmlMaisAcoesFavoritos(lista, ordem) +
    `</div>` +
    htmlFiltros(contagens, filtroTipo) +
    htmlFiltrosUf(lista, filtroUf) +
    `</div>` +
    htmlAtalhosInteligentes(lista) +
    `<div class="fav-barra-acoes">` +
    `<p class="fav-resumo" aria-live="polite">${esc(resumo)}</p>` +
    (porCategoria.length === 0 ? "" : limparFiltrosHtml) +
    htmlCompararRapidoFavoritos(lista) +
    `</div>` +
    listaHtml
  );
}

let renderAtual = 0;
let filtroAtual: FiltroFavoritos = "todos";
let filtroUfAtual: string | null = null;
let buscaAtual = "";
let ordemAtual: OrdemFavoritos = "recentes";
let timerConfirmacaoLimpar: ReturnType<typeof setTimeout> | null = null;

function cancelarConfirmacaoLimpar(container: HTMLElement): void {
  if (timerConfirmacaoLimpar != null) {
    clearTimeout(timerConfirmacaoLimpar);
    timerConfirmacaoLimpar = null;
  }
  const botao = container.querySelector<HTMLElement>("[data-fav-limpar]");
  if (botao && botaoLimparTodosConfirmando(botao)) {
    sincronizarBotaoLimparTodos(botao, false);
  }
}

function opcoesUiAtual(): OpcoesPaginaFavoritos {
  return { busca: buscaAtual, ordem: ordemAtual, filtroUf: filtroUfAtual };
}

function pintar(
  container: HTMLElement,
  armazem: Armazem | null,
  filtro: FiltroFavoritos,
  restaurarFocoBusca = false,
): void {
  const lista = listarFavoritos(armazem);
  const filtroEfetivo = normalizarFiltroFavoritos(lista, filtro);
  filtroAtual = filtroEfetivo;
  filtroUfAtual = normalizarFiltroUfFavoritos(lista, filtroUfAtual);
  if (lista.length === 0) {
    buscaAtual = "";
    ordemAtual = "recentes";
    filtroUfAtual = null;
  }
  const campoAntes = restaurarFocoBusca
    ? container.querySelector<HTMLInputElement>("[data-fav-busca]")
    : null;
  const selInicio = campoAntes?.selectionStart ?? null;
  const selFim = campoAntes?.selectionEnd ?? null;
  container.classList?.add("df-ui", "fav-moderno", "fav-ux", "fav-cards");
  container.innerHTML = htmlPaginaFavoritos(
    lista,
    filtroEfetivo,
    opcoesUiAtual(),
  );
  ligarMaisAcoesFavoritos(container);
  if (restaurarFocoBusca) {
    const campo = container.querySelector<HTMLInputElement>("[data-fav-busca]");
    if (campo) {
      campo.focus({ preventScroll: true });
      if (selInicio != null && selFim != null) {
        try {
          campo.setSelectionRange(selInicio, selFim);
        } catch {
          // type=search em alguns ambientes de teste
        }
      }
    }
  }
}

/** Itens atualmente visíveis (categoria + UF + busca + ordem). */
function favoritosVisiveisAgora(armazem: Armazem | null): Favorito[] {
  const lista = listarFavoritos(armazem);
  const porCategoria = filtrarFavoritosPorUf(
    filtrarFavoritos(lista, filtroAtual),
    filtroUfAtual,
  );
  return processarFavoritosVisiveis(porCategoria, buscaAtual, ordemAtual);
}

function ligarInteracoes(
  container: HTMLElement,
  armazem: Armazem | null,
): () => void {
  const aoClicar = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (!alvo?.closest) return;

    const filtroBtn = alvo.closest<HTMLElement>("[data-fav-filtro]");
    if (filtroBtn && !filtroBtn.hasAttribute("data-fav-filtro-uf")) {
      const id = (filtroBtn.getAttribute("data-fav-filtro") ??
        "") as FiltroFavoritos;
      if (!FILTROS.some((f) => f.id === id)) return;
      filtroUfAtual = null;
      cancelarConfirmacaoLimpar(container);
      pintar(container, armazem, id);
      return;
    }

    const filtroUfBtn = alvo.closest<HTMLElement>("[data-fav-filtro-uf]");
    if (filtroUfBtn) {
      const raw = (filtroUfBtn.getAttribute("data-fav-filtro-uf") ?? "").trim();
      filtroUfAtual = raw ? raw.toUpperCase() : null;
      cancelarConfirmacaoLimpar(container);
      pintar(container, armazem, "todos");
      return;
    }

    const limparFiltrosBtn = alvo.closest<HTMLElement>(
      "[data-fav-limpar-filtros]",
    );
    if (limparFiltrosBtn) {
      buscaAtual = "";
      ordemAtual = "recentes";
      filtroUfAtual = null;
      cancelarConfirmacaoLimpar(container);
      pintar(container, armazem, "todos");
      container
        .querySelector<HTMLInputElement>("[data-fav-busca]")
        ?.focus({ preventScroll: true });
      return;
    }

    const limparBuscaBtn = alvo.closest<HTMLElement>("[data-fav-busca-limpar]");
    if (limparBuscaBtn) {
      buscaAtual = "";
      cancelarConfirmacaoLimpar(container);
      pintar(container, armazem, filtroAtual);
      container
        .querySelector<HTMLInputElement>("[data-fav-busca]")
        ?.focus({ preventScroll: true });
      return;
    }

    const copiarBtn = alvo.closest<HTMLElement>("[data-fav-copiar-lista]");
    if (copiarBtn) {
      void copiarListaFavoritos(copiarBtn, favoritosVisiveisAgora(armazem));
      return;
    }

    const removerBtn = alvo.closest<HTMLElement>("[data-fav-remover]");
    if (removerBtn) {
      const id = (removerBtn.getAttribute("data-fav-remover") ?? "").trim();
      if (!id) return;
      removerFavorito(id, armazem);
      mostrarToast("Removido dos favoritos");
      cancelarConfirmacaoLimpar(container);
      pintar(container, armazem, filtroAtual);
      return;
    }

    const limparBtn = alvo.closest<HTMLElement>("[data-fav-limpar]");
    if (limparBtn) {
      if (botaoLimparTodosConfirmando(limparBtn)) {
        if (timerConfirmacaoLimpar != null) {
          clearTimeout(timerConfirmacaoLimpar);
          timerConfirmacaoLimpar = null;
        }
        limparFavoritos(armazem);
        mostrarToast("Favoritos limpos");
        filtroAtual = "todos";
        filtroUfAtual = null;
        buscaAtual = "";
        ordemAtual = "recentes";
        pintar(container, armazem, "todos");
        return;
      }
      sincronizarBotaoLimparTodos(limparBtn, true);
      if (timerConfirmacaoLimpar != null) clearTimeout(timerConfirmacaoLimpar);
      timerConfirmacaoLimpar = setTimeout(() => {
        timerConfirmacaoLimpar = null;
        sincronizarBotaoLimparTodos(limparBtn, false);
      }, MS_CONFIRMAR_LIMPAR_FAVORITOS);
    }
  };

  const aoInput = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (!alvo?.closest) return;
    const campo = alvo.closest<HTMLInputElement>("[data-fav-busca]");
    if (!campo) return;
    buscaAtual = campo.value;
    cancelarConfirmacaoLimpar(container);
    pintar(container, armazem, filtroAtual, true);
  };

  const aoChange = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (!alvo?.closest) return;
    const sel = alvo.closest<HTMLSelectElement>("[data-fav-ordem]");
    if (!sel) return;
    ordemAtual = normalizarOrdemFavoritos(sel.value);
    cancelarConfirmacaoLimpar(container);
    pintar(container, armazem, filtroAtual);
  };

  container.addEventListener("click", aoClicar);
  container.addEventListener("input", aoInput);
  container.addEventListener("change", aoChange);
  return () => {
    container.removeEventListener("click", aoClicar);
    container.removeEventListener("input", aoInput);
    container.removeEventListener("change", aoChange);
    cancelarConfirmacaoLimpar(container);
  };
}

let desligarAtual: (() => void) | null = null;

/**
 * Renderiza `#/favoritos` no container (só localStorage; sem carregar dados).
 */
export function renderizarFavoritos(
  container: HTMLElement,
  armazem: Armazem | null = armazemPadrao(),
): void {
  const id = ++renderAtual;
  document.title = tituloPagina("Favoritos");
  desligarAtual?.();
  desligarAtual = null;
  if (id !== renderAtual) return;
  // Entrada limpa a cada visita à rota (interações na página usam `pintar`).
  filtroAtual = "todos";
  filtroUfAtual = null;
  buscaAtual = "";
  ordemAtual = "recentes";
  container.classList?.add("df-ui", "fav-moderno", "fav-ux", "fav-cards");
  pintar(container, armazem, filtroAtual);
  desligarAtual = ligarInteracoes(container, armazem);
}
