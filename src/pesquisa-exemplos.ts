/**
 * Galeria compacta de exemplos clicáveis em `#/pesquisa`.
 * Cada exemplo é texto real da busca rápida, verificado contra o parser.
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
  catalogoPadraoParser,
  filtrosParserTemConteudo,
  parsearBuscaRapida,
  type CatalogoParser,
  type FiltrosParser,
} from "./pesquisa-parser";

/** Categoria didática do exemplo (rótulo de seção na galeria). */
export type CategoriaExemploPesquisa =
  "modelo" | "cor" | "combustivel" | "ano" | "tipo" | "marca" | "comparacao";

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

/** Rótulos de categoria na UI (títulos de seção). */
export const ROTULOS_CATEGORIA_EXEMPLO: Record<
  CategoriaExemploPesquisa,
  string
> = {
  modelo: "Modelo",
  cor: "Cor",
  combustivel: "Combustível",
  ano: "Ano",
  tipo: "Carros e motos",
  marca: "Marca",
  comparacao: "Comparação",
};

/** Ordem de exibição das categorias na galeria. */
export const ORDEM_CATEGORIAS_EXEMPLO: readonly CategoriaExemploPesquisa[] = [
  "modelo",
  "combustivel",
  "cor",
  "ano",
  "tipo",
  "marca",
  "comparacao",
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
 * Lista curada: frases naturais que o parser resolve em filtros válidos.
 * Zero exemplos quebrados — cobertos por `pesquisa-exemplos.test.ts`.
 * Mostram o poder da busca: modelo+cidade, combustível+estado, cor, ano,
 * carros vs motos e marcas exclusivas — só dados reais da SENATRAN.
 */
export const EXEMPLOS_PESQUISA: readonly ExemploPesquisa[] = [
  {
    id: "modelo-corolla-curitiba",
    categoria: "modelo",
    rotulo: "Corolla em Curitiba",
    texto: "Corolla em Curitiba",
  },
  {
    id: "modelo-hb20-fortaleza",
    categoria: "modelo",
    rotulo: "HB20 em Fortaleza",
    texto: "HB20 em Fortaleza",
  },
  {
    id: "comb-eletricos-sp",
    categoria: "combustivel",
    rotulo: "Elétricos em São Paulo",
    texto: "Elétricos em São Paulo",
  },
  {
    id: "comb-flex-mg",
    categoria: "combustivel",
    rotulo: "Flex em Minas Gerais",
    texto: "Flex em Minas Gerais",
  },
  {
    id: "cor-pretos-curitiba",
    categoria: "cor",
    rotulo: "Carros pretos em Curitiba",
    texto: "Carros pretos em Curitiba",
  },
  {
    id: "cor-motos-pretas-curitiba",
    categoria: "cor",
    rotulo: "Motos pretas em Curitiba",
    texto: "Motos pretas em Curitiba",
  },
  {
    id: "ano-2024-br",
    categoria: "ano",
    rotulo: "Veículos de 2024 no Brasil",
    texto: "Veículos de 2024 no Brasil",
  },
  {
    id: "tipo-motos-fortaleza",
    categoria: "tipo",
    rotulo: "Motos em Fortaleza",
    texto: "Motos em Fortaleza",
  },
  {
    id: "tipo-autos-ce",
    categoria: "tipo",
    rotulo: "Automóveis no Ceará",
    texto: "Automóveis no Ceará",
  },
  {
    id: "marca-ferrari-br",
    categoria: "marca",
    rotulo: "Ferrari no Brasil",
    texto: "Ferrari no Brasil",
  },
  {
    id: "marca-porsche-bc",
    categoria: "marca",
    rotulo: "Porsche em Balneário Camboriú",
    texto: "Porsche em Balneário Camboriú",
  },
  {
    id: "marca-yamaha-br",
    categoria: "marca",
    rotulo: "Yamaha no Brasil",
    texto: "Yamaha no Brasil",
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
 * Sugestões da UI: exemplos por categoria (sem comparação), com wrap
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
 * True se o exemplo produz filtros reconhecidos e estado com critério
 * (ou comparação com critério).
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
  const estado = estadoDoExemplo(exemplo, ctx, catalogo);
  if (quantidadeCriterios(estado) < 1) return false;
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

/** HTML da galeria: seções por categoria + chips com wrap (sem corte). */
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
        const href = hashPesquisa(estadoDoExemplo(ex, ctx, catalogo));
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
    '<p class="pq-exemplos-titulo" id="pq-exemplos-titulo">O que dá para pesquisar</p>' +
    toggle +
    "</div>" +
    '<span class="sr-only" role="status" aria-live="polite" data-pq-exemplos-status>' +
    esc(status) +
    "</span>" +
    '<div id="pq-exemplos-corpo" class="pq-exemplos-corpo"' +
    (aberto ? "" : " hidden") +
    ' aria-labelledby="pq-exemplos-titulo">' +
    '<p class="pq-exemplos-dica">Cidades, estados, marcas, modelos, cores, combustíveis e anos — toque num exemplo para ver o total oficial.</p>' +
    '<div class="pq-exemplos-grupos">' +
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
 */
export function ligarGaleriaExemplosPesquisa(
  container: HTMLElement,
  dados: Dados,
  _e: EstadoPesquisa,
  irPara: (proximo: EstadoPesquisa) => void,
  catalogo?: CatalogoParser,
): void {
  const secao = container.querySelector("[data-pq-exemplos]");
  if (!(secao instanceof HTMLElement)) return;

  const ctx: CtxEstadoExemplo = {
    tipos: dados.meta.tipos,
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
  };
  const cat = catalogo ?? catalogoExemplosPesquisa();

  secao
    .querySelector("[data-pq-exemplos-toggle]")
    ?.addEventListener("click", () => {
      const corpo = secao.querySelector("#pq-exemplos-corpo");
      const btn = secao.querySelector(
        "[data-pq-exemplos-toggle]",
      ) as HTMLButtonElement | null;
      if (!(corpo instanceof HTMLElement) || !btn) return;
      const aberto = corpo.hasAttribute("hidden");
      if (aberto) {
        corpo.removeAttribute("hidden");
        secao.classList.remove("pq-exemplos-recolhido");
        btn.setAttribute("aria-expanded", "true");
        btn.setAttribute("aria-label", "Ocultar exemplos de busca");
        btn.textContent = "Ocultar exemplos";
      } else {
        corpo.setAttribute("hidden", "");
        secao.classList.add("pq-exemplos-recolhido");
        btn.setAttribute("aria-expanded", "false");
        btn.setAttribute("aria-label", "Mostrar exemplos de busca");
        btn.textContent = "Mostrar exemplos";
      }
      const status = secao.querySelector("[data-pq-exemplos-status]");
      if (status) {
        status.textContent = textoStatusExemplosPesquisa(
          aberto,
          EXEMPLOS_GALERIA_PESQUISA.length,
        );
      }
      gravarPreferenciaExemplosAberto(aberto);
    });

  secao.addEventListener("click", (ev) => {
    const alvo = (ev.target as Element | null)?.closest?.(
      "[data-pq-exemplo]",
    ) as HTMLElement | null;
    if (!alvo || !secao.contains(alvo)) return;
    const id = alvo.getAttribute("data-pq-exemplo") ?? "";
    const exemplo = exemploPorId(id);
    if (!exemplo) return;
    ev.preventDefault();
    marcarScrollAposExemplo();
    // Com filtros ativos, recolhe de novo após navegar (menos poluição).
    if (deveRecolherExemplosPorPadrao(estadoDoExemplo(exemplo, ctx, cat))) {
      gravarPreferenciaExemplosAberto(false);
    }
    irPara(estadoDoExemplo(exemplo, ctx, cat));
  });
}
