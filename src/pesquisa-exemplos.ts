/**
 * Galeria compacta de exemplos clicáveis em `#/pesquisa`.
 * Cada exemplo é texto real da busca rápida, verificado contra o parser.
 * Atalhos diretos levam a páginas irmãs (Brasil, rankings NL, comparar NL,
 * evolução histórica, exclusivos) — frases iguais às da busca global.
 */

import "./pesquisa-ux-moderno.css";
import "./pesquisa-descoberta-moderno.css";
import { normalizar } from "./busca";
import type { Dados, Municipios } from "./dados";
import { esc } from "./html";
import { comportamentoScrollSuave } from "./movimento";
import {
  ESTADO_PESQUISA_PADRAO,
  aplicarFiltrosParser,
  hashPesquisa,
  locaisIguais,
  quantidadeCriterios,
  type EstadoPesquisa,
  type LocalPesquisa,
} from "./pesquisa";
import {
  HASH_BRASIL_HISTORICO_INTENCAO,
  HASH_RANKING_ESTADOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
} from "./busca-global-intencao";
import {
  catalogoPadraoParser,
  filtrosParserTemConteudo,
  hrefExclusivosDoParser,
  parsearBuscaRapida,
  type CatalogoParser,
  type FiltrosParser,
} from "./pesquisa-parser";
import { HASH_BRASIL, HASH_EXCLUSIVOS } from "./rotas";

/**
 * Categoria didática por intenção de quem chega na Pesquisa
 * (cidade, estado, marca/modelo, exclusivos — comparação fica fora da galeria).
 * Carros exclusivos e motos exclusivas nunca se misturam.
 */
export type CategoriaExemploPesquisa =
  "cidade" | "estado" | "marcaModelo" | "exclusivos" | "comparacao";

export interface ExemploPesquisa {
  id: string;
  categoria: CategoriaExemploPesquisa;
  /** Texto curto no chip. */
  rotulo: string;
  /** Texto da busca rápida (preenche `q` e é parseado). */
  texto: string;
  /**
   * Segundo local para placar A↔B (`?comparar=`).
   * O parser de texto livre não cobre comparação — só o estado.
   */
  comparar?: LocalPesquisa;
}

/** Atalho de página irmã (não passa pelo parser da busca rápida). */
export interface AtalhoDestinoPesquisa {
  id: string;
  rotulo: string;
  href: string;
  /** Uma linha de wayfinding (title / aria). */
  detalhe: string;
}

/** Destino ao clicar num exemplo: frota em `#/pesquisa` ou página de exclusivos. */
export type DestinoExemploPesquisa =
  | { tipo: "pesquisa"; estado: EstadoPesquisa }
  | { tipo: "exclusivos"; href: string };

/** Rótulos de categoria na UI (títulos de seção). */
export const ROTULOS_CATEGORIA_EXEMPLO: Record<
  CategoriaExemploPesquisa,
  string
> = {
  cidade: "Cidade",
  estado: "Estado",
  marcaModelo: "Marca e modelo",
  exclusivos: "Exclusivos",
  comparacao: "Comparação",
};

/** Ordem de exibição das categorias na galeria. */
export const ORDEM_CATEGORIAS_EXEMPLO: readonly CategoriaExemploPesquisa[] = [
  "cidade",
  "estado",
  "marcaModelo",
  "exclusivos",
  "comparacao",
];

/**
 * Atalhos do estado inicial: frases naturais reais (Ctrl+K / Home) +
 * exclusivos com carros ≠ motos em chips separados.
 * Hrefs canônicos das intenções NL (#976–#1022) — um toque abre o destino.
 */
export const ATALHOS_DESTINO_PESQUISA: readonly AtalhoDestinoPesquisa[] = [
  {
    id: "dest-brasil",
    rotulo: "Brasil inteiro",
    href: HASH_BRASIL,
    detalhe: "panorama nacional e por estado",
  },
  {
    id: "dest-ranking-estados",
    rotulo: "estados com mais carros",
    href: HASH_RANKING_ESTADOS_INTENCAO,
    detalhe: "ranking de estados por frota",
  },
  {
    id: "dest-ranking-motos-por-hab",
    rotulo: "cidades com mais motos por habitante",
    href: HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    detalhe: "ranking de municípios por motocicletas por mil habitantes",
  },
  {
    id: "dest-cmp-cidades",
    rotulo: "comparar campinas e curitiba",
    href: "#/comparar?cidades=3509502,4106902",
    detalhe: "comparar municípios lado a lado",
  },
  {
    id: "dest-cmp-estados",
    rotulo: "comparar sp e rj",
    href: "#/comparar/estados?itens=SP,RJ",
    detalhe: "comparar estados lado a lado",
  },
  {
    id: "dest-duelo-marcas",
    rotulo: "ferrari vs porsche",
    href: "#/comparar/marcas?itens=ferrari,porsche",
    detalhe: "duelo de marcas",
  },
  {
    id: "dest-historico",
    rotulo: "evolução da frota no brasil",
    href: HASH_BRASIL_HISTORICO_INTENCAO,
    detalhe: "série histórica nacional",
  },
  {
    id: "dest-carros-exc",
    rotulo: "Carros exclusivos",
    href: HASH_EXCLUSIVOS,
    detalhe: "marcas e modelos raros de carro",
  },
  {
    id: "dest-motos-exc",
    rotulo: "Motos exclusivas",
    href: HASH_EXCLUSIVOS + "?cat=motos-exclusivas",
    detalhe: "marcas e modelos raros de moto",
  },
];

/**
 * Municípios usados pelos exemplos curados (código IBGE → sinônimos).
 * Mantidos aqui para o parser/testes resolverem sem carregar `municipios.json`.
 */
export const MUNICIPIOS_EXEMPLOS_PESQUISA: ReadonlyMap<
  string,
  readonly string[]
> = new Map([
  ["4106902", [normalizar("Curitiba"), normalizar("Curitiba PR")]],
  [
    "3550308",
    [
      normalizar("São Paulo"),
      normalizar("São Paulo SP"),
      normalizar("Sao Paulo"),
    ],
  ],
  ["2304400", [normalizar("Fortaleza"), normalizar("Fortaleza CE")]],
  [
    "4202008",
    [
      normalizar("Balneário Camboriú"),
      normalizar("Balneário Camboriú SC"),
      normalizar("Balneario Camboriu"),
    ],
  ],
]);

/**
 * Lista curada enxuta: perguntas naturais reais que o parser resolve.
 * Inclui os exemplos de entrada (São Paulo, Ferraris, Porsche 911,
 * exclusivos carros ≠ motos). Comparação fica fora da galeria inicial.
 */
export const EXEMPLOS_PESQUISA: readonly ExemploPesquisa[] = [
  {
    id: "cidade-sp",
    categoria: "cidade",
    rotulo: "Quantos carros em São Paulo",
    texto: "Quantos carros em São Paulo",
  },
  {
    id: "cidade-curitiba",
    categoria: "cidade",
    rotulo: "Curitiba",
    texto: "Quantos carros em Curitiba",
  },
  {
    id: "cidade-fortaleza",
    categoria: "cidade",
    rotulo: "Fortaleza",
    texto: "Fortaleza",
  },
  {
    id: "estado-mg",
    categoria: "estado",
    rotulo: "Minas Gerais",
    texto: "Minas Gerais",
  },
  {
    id: "estado-eletricos-sp",
    categoria: "estado",
    rotulo: "Elétricos em São Paulo",
    texto: "Elétricos em São Paulo",
  },
  {
    id: "mm-ferrari-sp",
    categoria: "marcaModelo",
    rotulo: "Quantas Ferraris em SP",
    texto: "Quantas Ferraris em SP",
  },
  {
    id: "mm-porsche-911-sp",
    categoria: "marcaModelo",
    rotulo: "Porsche 911 em SP",
    texto: "Porsche 911 em SP",
  },
  {
    id: "mm-corolla-curitiba",
    categoria: "marcaModelo",
    rotulo: "Corolla em Curitiba",
    texto: "Corolla em Curitiba",
  },
  {
    id: "exc-carros-curitiba",
    categoria: "exclusivos",
    rotulo: "Carros exclusivos em Curitiba",
    texto: "Carros exclusivos em Curitiba",
  },
  {
    id: "exc-motos-pr",
    categoria: "exclusivos",
    rotulo: "Motos exclusivas no PR",
    texto: "Motos exclusivas no PR",
  },
  {
    id: "cmp-curitiba-sp",
    categoria: "comparacao",
    rotulo: "Curitiba × São Paulo",
    texto: "Automóveis em Curitiba",
    comparar: { tipo: "municipio", codigo: "3550308" },
  },
];

/**
 * Sugestões da UI: exemplos por intenção (sem comparação), com wrap
 * vertical — títulos de seção + chips, sem rolagem horizontal.
 */
export const EXEMPLOS_GALERIA_PESQUISA: readonly ExemploPesquisa[] =
  EXEMPLOS_PESQUISA.filter((ex) => ex.categoria !== "comparacao");
const CHAVE_ABERTO = "pq-exemplos-aberto";
const CHAVE_SCROLL = "pq-exemplo-scroll";

/** Catálogo do parser com os municípios dos exemplos curados. */
export function catalogoExemplosPesquisa(
  base: CatalogoParser = catalogoPadraoParser(),
): CatalogoParser {
  const municipios = new Map(base.municipios);
  for (const [codigo, sins] of MUNICIPIOS_EXEMPLOS_PESQUISA) {
    if (!municipios.has(codigo)) municipios.set(codigo, sins);
  }
  return { ...base, municipios };
}

export interface CtxEstadoExemplo {
  tipos: readonly { coluna: string; rotulo: string }[];
  ufs: Record<string, string>;
  municipios?: Municipios;
}

/**
 * Contexto mínimo para serializar hrefs dos chips sem depender do `dados`
 * completo (HTML estático / fallback sem JS).
 */
export const CTX_HREF_EXEMPLOS_PESQUISA: CtxEstadoExemplo = {
  tipos: [
    { coluna: "TOTAL", rotulo: "Total" },
    { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
    { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  ],
  ufs: {
    SP: "São Paulo",
    PR: "Paraná",
    CE: "Ceará",
    SC: "Santa Catarina",
    MG: "Minas Gerais",
  },
  municipios: {
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 0 },
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 0 },
    "2304400": { nome: "Fortaleza", uf: "CE", populacao: 0 },
    "4202008": { nome: "Balneário Camboriú", uf: "SC", populacao: 0 },
  },
};

/** Aplica o texto do exemplo (e `comparar`, se houver) sobre o estado padrão. */
export function estadoDoExemplo(
  exemplo: ExemploPesquisa,
  ctx: CtxEstadoExemplo,
  catalogo: CatalogoParser = catalogoExemplosPesquisa(),
): EstadoPesquisa {
  const filtros = parsearBuscaRapida(exemplo.texto, catalogo);
  const base = aplicarFiltrosParser(
    { ...ESTADO_PESQUISA_PADRAO },
    filtros,
    ctx,
  );
  let comparar: LocalPesquisa | null = exemplo.comparar ?? null;
  if (comparar && locaisIguais(comparar, base.local)) comparar = null;
  return {
    ...base,
    q: exemplo.texto.trim().slice(0, 120),
    comparar,
  };
}

/** Filtros brutos do parser para um exemplo. */
export function filtrosDoExemplo(
  exemplo: ExemploPesquisa,
  catalogo: CatalogoParser = catalogoExemplosPesquisa(),
): FiltrosParser {
  return parsearBuscaRapida(exemplo.texto, catalogo);
}

/**
 * Destino ao ativar o chip: `#/exclusivos?…` (carros ≠ motos) ou
 * estado de `#/pesquisa` para o restante.
 */
export function destinoDoExemplo(
  exemplo: ExemploPesquisa,
  ctx: CtxEstadoExemplo,
  catalogo: CatalogoParser = catalogoExemplosPesquisa(),
): DestinoExemploPesquisa {
  const filtros = filtrosDoExemplo(exemplo, catalogo);
  const hrefExc = hrefExclusivosDoParser(filtros);
  if (hrefExc) return { tipo: "exclusivos", href: hrefExc };
  return { tipo: "pesquisa", estado: estadoDoExemplo(exemplo, ctx, catalogo) };
}

/** Href do chip (fallback acessível + navegação). */
export function hrefDoExemplo(
  exemplo: ExemploPesquisa,
  ctx: CtxEstadoExemplo,
  catalogo: CatalogoParser = catalogoExemplosPesquisa(),
): string {
  const dest = destinoDoExemplo(exemplo, ctx, catalogo);
  return dest.tipo === "exclusivos" ? dest.href : hashPesquisa(dest.estado);
}

/**
 * True se o exemplo produz filtros reconhecidos e estado/href útil
 * (critério, local ≠ Brasil, exclusivos, ou comparação).
 */
export function exemploPesquisaValido(
  exemplo: ExemploPesquisa,
  ctx: CtxEstadoExemplo,
  catalogo: CatalogoParser = catalogoExemplosPesquisa(),
): boolean {
  if (!exemplo.id.trim() || !exemplo.texto.trim() || !exemplo.rotulo.trim())
    return false;
  const filtros = filtrosDoExemplo(exemplo, catalogo);
  if (!filtrosParserTemConteudo(filtros)) return false;
  if (exemplo.categoria === "exclusivos") {
    if (filtros.exclusivos !== "carros" && filtros.exclusivos !== "motos")
      return false;
    const href = hrefExclusivosDoParser(filtros);
    if (!href || !href.startsWith("#/exclusivos")) return false;
    // Carros nunca apontam para a aba de motos e vice-versa.
    if (filtros.exclusivos === "carros" && href.includes("motos-exclusivas"))
      return false;
    if (filtros.exclusivos === "motos" && !href.includes("motos-exclusivas"))
      return false;
    return true;
  }
  const estado = estadoDoExemplo(exemplo, ctx, catalogo);
  const temLocalUtil = estado.local.tipo !== "brasil";
  const temCriterio = quantidadeCriterios(estado) >= 1;
  if (!temCriterio && !temLocalUtil && !estado.comparar) return false;
  if (exemplo.categoria === "comparacao") {
    if (!exemplo.comparar || !estado.comparar) return false;
  }
  const hash = hashPesquisa(estado);
  return hash.startsWith("#/pesquisa");
}

/**
 * Há filtros/local/comparar (ou histórico recente) o bastante para
 * “poluir” a galeria — divulgação progressiva: não empilhar blocos abertos.
 */
export function deveRecolherExemplosPorPadrao(
  e: EstadoPesquisa,
  opcoes: { temHistorico?: boolean } = {},
): boolean {
  return (
    quantidadeCriterios(e) > 0 ||
    e.local.tipo !== "brasil" ||
    e.comparar !== null ||
    !!opcoes.temHistorico
  );
}

function lerPreferenciaAberto(): boolean | null {
  try {
    const v = sessionStorage.getItem(CHAVE_ABERTO);
    if (v === "1") return true;
    if (v === "0") return false;
  } catch {
    /* privado / SSR */
  }
  return null;
}

export function gravarPreferenciaExemplosAberto(aberto: boolean): void {
  try {
    sessionStorage.setItem(CHAVE_ABERTO, aberto ? "1" : "0");
  } catch {
    /* ignore */
  }
}

/** Decide se a galeria começa aberta (preferência > padrão por filtros/histórico). */
export function exemplosComecamAbertos(
  e: EstadoPesquisa,
  opcoes: { temHistorico?: boolean } = {},
): boolean {
  const pref = lerPreferenciaAberto();
  if (pref !== null) return pref;
  return !deveRecolherExemplosPorPadrao(e, opcoes);
}

/** Marca que o próximo render deve rolar até o resumo (mobile). */
export function marcarScrollAposExemplo(): void {
  try {
    sessionStorage.setItem(CHAVE_SCROLL, "1");
  } catch {
    /* ignore */
  }
}

/**
 * Consome a marca de scroll e rola até `[data-pq-resultado]` em viewports
 * estreitas, respeitando `prefers-reduced-motion`.
 */
export function consumirScrollAposExemplo(container: HTMLElement): void {
  let marcado: boolean;
  try {
    marcado = sessionStorage.getItem(CHAVE_SCROLL) === "1";
    if (marcado) sessionStorage.removeItem(CHAVE_SCROLL);
  } catch {
    return;
  }
  if (!marcado) return;
  const alvo = container.querySelector("[data-pq-resultado]");
  if (!(alvo instanceof HTMLElement)) return;
  // Em desktop o resultado já está à vista; rolagem é útil no mobile.
  try {
    if (window.matchMedia("(min-width: 720px)").matches) return;
  } catch {
    /* segue e tenta rolar */
  }
  alvo.scrollIntoView({
    behavior: comportamentoScrollSuave(),
    block: "start",
  });
}

function exemploPorId(id: string): ExemploPesquisa | undefined {
  return EXEMPLOS_PESQUISA.find((ex) => ex.id === id);
}

/** Markup dos atalhos diretos (páginas irmãs, fora do parser). */
export function htmlAtalhosDestinoPesquisa(
  atalhos: readonly AtalhoDestinoPesquisa[] = ATALHOS_DESTINO_PESQUISA,
): string {
  if (atalhos.length === 0) return "";
  const chips = atalhos
    .map((a) => {
      const desc = a.detalhe.trim();
      return (
        '<a class="pq-exemplo-chip pq-exemplo-atalho" role="listitem" href="' +
        esc(a.href) +
        '" data-pq-atalho-destino="' +
        esc(a.id) +
        '"' +
        (desc ? ' title="' + esc(desc) + '"' : "") +
        ' aria-label="' +
        esc(a.rotulo + (desc ? " — " + desc : "")) +
        '">' +
        '<span class="pq-exemplo-chip-rotulo">' +
        esc(a.rotulo) +
        "</span>" +
        "</a>"
      );
    })
    .join("");
  return (
    '<div class="pq-exemplos-grupo pq-exemplos-destino" role="group" aria-labelledby="pq-ex-cat-destino">' +
    '<h3 class="pq-exemplos-cat" id="pq-ex-cat-destino">Ir direto para</h3>' +
    '<div class="pq-exemplos-chips pq-exemplos-chips-destino" role="list">' +
    chips +
    "</div></div>"
  );
}

/** HTML da galeria: atalhos + seções por intenção + chips com wrap. */
export function htmlGaleriaExemplosPesquisa(
  e: EstadoPesquisa,
  opcoes: {
    aberto?: boolean;
    ctx?: CtxEstadoExemplo;
    catalogo?: CatalogoParser;
    /** Quando há histórico recente, recolhe exemplos por padrão. */
    temHistorico?: boolean;
  } = {},
): string {
  const ctxRecolher = { temHistorico: opcoes.temHistorico };
  const aberto = opcoes.aberto ?? exemplosComecamAbertos(e, ctxRecolher);
  const mostraToggle = deveRecolherExemplosPorPadrao(e, ctxRecolher);
  const ctx = opcoes.ctx ?? CTX_HREF_EXEMPLOS_PESQUISA;
  const catalogo = opcoes.catalogo ?? catalogoExemplosPesquisa();

  const porCat = new Map<CategoriaExemploPesquisa, ExemploPesquisa[]>();
  for (const cat of ORDEM_CATEGORIAS_EXEMPLO) porCat.set(cat, []);
  for (const ex of EXEMPLOS_GALERIA_PESQUISA) {
    porCat.get(ex.categoria)?.push(ex);
  }

  const grupos = ORDEM_CATEGORIAS_EXEMPLO.map((cat) => {
    const itens = porCat.get(cat) ?? [];
    if (itens.length === 0) return "";
    const catId = "pq-ex-cat-" + cat;
    const chips = itens
      .map((ex) => {
        const href = hrefDoExemplo(ex, ctx, catalogo);
        // href é fallback acessível; o clique via JS aplica com catálogo completo.
        return (
          '<a class="pq-exemplo-chip" role="listitem" href="' +
          esc(href) +
          '" data-pq-exemplo="' +
          esc(ex.id) +
          '" title="' +
          esc(ex.texto) +
          '" aria-label="Exemplo: ' +
          esc(ex.rotulo) +
          '">' +
          '<span class="pq-exemplo-chip-rotulo">' +
          esc(ex.rotulo) +
          "</span>" +
          "</a>"
        );
      })
      .join("");
    return (
      '<div class="pq-exemplos-grupo" role="group" aria-labelledby="' +
      esc(catId) +
      '">' +
      '<h3 class="pq-exemplos-cat" id="' +
      esc(catId) +
      '">' +
      esc(ROTULOS_CATEGORIA_EXEMPLO[cat]) +
      "</h3>" +
      '<div class="pq-exemplos-chips" role="list">' +
      chips +
      "</div></div>"
    );
  }).join("");

  const toggle = mostraToggle
    ? '<button type="button" class="filtro-limpar pq-exemplos-toggle" data-pq-exemplos-toggle aria-expanded="' +
      (aberto ? "true" : "false") +
      '" aria-controls="pq-exemplos-corpo" aria-label="' +
      (aberto ? "Ocultar exemplos de busca" : "Mostrar exemplos de busca") +
      '">' +
      (aberto ? "Ocultar exemplos" : "Mostrar exemplos") +
      "</button>"
    : "";

  const status = textoStatusExemplosPesquisa(
    aberto,
    EXEMPLOS_GALERIA_PESQUISA.length,
  );

  return (
    '<section class="pq-exemplos pq-descoberta' +
    (aberto ? "" : " pq-exemplos-recolhido") +
    '" data-pq-exemplos aria-label="Exemplos de busca">' +
    '<div class="pq-exemplos-cabecalho">' +
    '<p class="pq-exemplos-titulo" id="pq-exemplos-titulo">Por onde começar</p>' +
    toggle +
    "</div>" +
    '<span class="sr-only" role="status" aria-live="polite" data-pq-exemplos-status>' +
    esc(status) +
    "</span>" +
    '<div id="pq-exemplos-corpo" class="pq-exemplos-corpo"' +
    (aberto ? "" : " hidden") +
    ' aria-labelledby="pq-exemplos-titulo">' +
    '<p class="pq-exemplos-dica">Perguntas naturais, comparações e rankings — toque para ir direto (carros e motos exclusivos ficam separados).</p>' +
    '<div class="pq-exemplos-grupos">' +
    htmlAtalhosDestinoPesquisa() +
    grupos +
    "</div></div></section>"
  );
}

/**
 * Texto curto para `aria-live` da galeria
 * (ex.: "6 exemplos visíveis" / "Exemplos ocultos").
 */
export function textoStatusExemplosPesquisa(
  aberto: boolean,
  quantidade: number,
): string {
  if (!aberto) return "Exemplos ocultos";
  const n = Math.max(0, Math.floor(quantidade));
  if (n === 0) return "Nenhum exemplo";
  if (n === 1) return "1 exemplo visível";
  return `${n} exemplos visíveis`;
}

/**
 * Liga clique nos chips e o toggle recolher/mostrar.
 * `irPara` atualiza `#/pesquisa?…` (mesmo fluxo dos demais controles).
 * Exemplos de exclusivos e atalhos (`data-pq-atalho-destino`) vão para
 * `#/exclusivos` / páginas irmãs — carros ≠ motos.
 * `navegar` (opcional) substitui `window.location.hash` nos testes.
 */
export function ligarGaleriaExemplosPesquisa(
  container: HTMLElement,
  dados: Dados,
  _e: EstadoPesquisa,
  irPara: (proximo: EstadoPesquisa) => void,
  catalogo?: CatalogoParser,
  navegar?: (href: string) => void,
): void {
  const secao = container.querySelector("[data-pq-exemplos]");
  // Sem jsdom nos testes: aceita stub com addEventListener.
  if (!secao || typeof (secao as HTMLElement).addEventListener !== "function")
    return;
  const raiz = secao as HTMLElement;

  const ctx: CtxEstadoExemplo = {
    tipos: dados.meta.tipos,
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
  };
  const cat = catalogo ?? catalogoExemplosPesquisa();
  const irParaHref =
    navegar ??
    ((href: string) => {
      if (typeof window === "undefined") return;
      if (window.location.hash !== href) window.location.hash = href;
    });

  raiz
    .querySelector("[data-pq-exemplos-toggle]")
    ?.addEventListener("click", () => {
      const corpo = raiz.querySelector("#pq-exemplos-corpo");
      const btn = raiz.querySelector(
        "[data-pq-exemplos-toggle]",
      ) as HTMLButtonElement | null;
      if (!corpo || !btn) return;
      const aberto = corpo.hasAttribute("hidden");
      if (aberto) {
        corpo.removeAttribute("hidden");
        raiz.classList.remove("pq-exemplos-recolhido");
        btn.setAttribute("aria-expanded", "true");
        btn.setAttribute("aria-label", "Ocultar exemplos de busca");
        btn.textContent = "Ocultar exemplos";
      } else {
        corpo.setAttribute("hidden", "");
        raiz.classList.add("pq-exemplos-recolhido");
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-label", "Mostrar exemplos de busca");
        btn.textContent = "Mostrar exemplos";
      }
      const status = raiz.querySelector("[data-pq-exemplos-status]");
      if (status) {
        status.textContent = textoStatusExemplosPesquisa(
          aberto,
          EXEMPLOS_GALERIA_PESQUISA.length,
        );
      }
      gravarPreferenciaExemplosAberto(aberto);
    });

  raiz.addEventListener("click", (ev) => {
    const alvo = (ev.target as Element | null)?.closest?.(
      "[data-pq-exemplo]",
    ) as HTMLElement | null;
    if (!alvo || !raiz.contains(alvo)) return;
    const id = alvo.getAttribute("data-pq-exemplo") ?? "";
    const exemplo = exemploPorId(id);
    if (!exemplo) return;
    ev.preventDefault();
    const dest = destinoDoExemplo(exemplo, ctx, cat);
    if (dest.tipo === "exclusivos") {
      irParaHref(dest.href);
      return;
    }
    marcarScrollAposExemplo();
    // Com filtros ativos, recolhe de novo após navegar (menos poluição).
    if (deveRecolherExemplosPorPadrao(dest.estado)) {
      gravarPreferenciaExemplosAberto(false);
    }
    irPara(dest.estado);
  });
}
