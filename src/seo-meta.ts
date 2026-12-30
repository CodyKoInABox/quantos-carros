/**
 * Metadados SEO leves por rota (description, Open Graph, Twitter, canonical,
 * BreadcrumbList / Dataset / FAQPage JSON-LD).
 * Módulo pequeno, import estático — sem import() dinâmico.
 */

import type { Rota } from "./rotas";
import {
  DESCRICAO_HOME_BUSCA,
  abaCompararSeoValida,
  cidadesCompararSeoResolvidas,
  cidadesCompararSeoValidas,
  frasesSeoPorRota,
  hashCompararCidadesSeo,
  hashCompararSeo,
  hashExclusivosSeo,
  hashPesquisaSeo,
  hashRankingMmSeo,
  hashRankingTerritorioSeo,
  indicadorRankingSeoValido,
  itensCompararSeoValidos,
  lugarExclusivosSeo,
  lugarPesquisaSeo,
  marcaExclusivosSeo,
  marcaPesquisaSeoValida,
  modeloPesquisaSeoValido,
  nomeModeloSeoSeguro,
  nomeRegiaoSeo,
  nomeUfSeo,
  parseLocalPesquisaSeo,
  cortarDescricaoSeo,
  exclusivasRankingMmSeoValido,
  indicadorMunicipiosEstadoSeoValido,
  porteRankingSeoValido,
  rankingFiltroExtraDoHash,
  rankingOrdemAscDoHash,
  rankingOrdemDescDoHash,
  regiaoRankingSeoValida,
  recorteRankingMmSeo,
  recorteRankingSeo,
  tituloJaIncluiEscopoSeo,
  rotuloBreadcrumbBrasilTema,
  rotuloBreadcrumbEstadoRegiaoTema,
  rotuloBreadcrumbMunicipioTema,
  rotuloSlugSeo,
  rotuloTipoRankingSeo,
  sanitizarConsultaPesquisaSeo,
  serializarLocalPesquisaSeo,
  slugCidadeSeo,
  sujeitoPesquisaSeo,
  temaBrasilDoHash,
  temaEstadoDoHash,
  temaMunicipioDoHash,
  temaRegiaoDoHash,
  tipoRankingMmSeoValido,
  tipoRankingSeoValido,
  urlCanonicoBrasil,
  urlCanonicoBrasilTema,
  urlCanonicoCidade,
  urlCanonicoCompararSeo,
  urlCanonicoEstado,
  urlCanonicoEstadoTema,
  urlCanonicoExclusivosSeo,
  urlCanonicoPesquisaSeo,
  urlCanonicoRankingMmSeo,
  urlCanonicoRankingTerritorioSeo,
  urlCanonicoRegiao,
  urlCanonicoRegiaoTema,
  type AbaCompararSeo,
  type CidadeCompararSeo,
  type ContextoSeoMetadados,
  type GrupoExclusivoSeo,
  type IndicadorRankingSeo,
  type TemaBrasilSeo,
  type TemaEstadoRegiaoSeo,
  type TemaMunicipioSeo,
} from "./seo-metadados";
import { NOME_SITE } from "./titulos";

/** URL canônica do site no GitHub Pages. */
export const URL_CANONICA = "https://codykoinabox.github.io/quantos-carros/";

/** Imagem OG absoluta (1200×630). */
export const URL_OG_IMAGE = URL_CANONICA + "og-image.png";

/** Id do script JSON-LD de breadcrumbs no documento. */
export const ID_JSONLD_BREADCRUMB = "jsonld-breadcrumb";

/** Id do `@graph` estático (WebApplication + Dataset) em `index.html`. */
export const ID_JSONLD_GRAFO = "jsonld-grafo";

/** Id do script JSON-LD de WebPage (dinâmico por rota). */
export const ID_JSONLD_WEBPAGE = "jsonld-webpage";

/** Id do script JSON-LD de FAQPage (só em `#/sobre`). */
export const ID_JSONLD_FAQ = "jsonld-faq";

/** Licença GPL-3.0 usada no Dataset / WebApplication / WebSite. */
export const URL_LICENCA_GPL3 = "https://www.gnu.org/licenses/gpl-3.0.html";

/** Cobertura espacial fixa do Dataset (malha IBGE atual). */
export const TOTAL_MUNICIPIOS_IBGE = 5570;

/**
 * Template da SearchAction (Schema.org) apontando para `#/pesquisa?q=`.
 * O placeholder `{search_term_string}` é o contrato do `query-input`.
 */
export const URL_BUSCA_TEMPLATE =
  URL_CANONICA + "#/pesquisa?q={search_term_string}";

/** Descrição padrão do site (pt-BR, espelhada em `index.html`, ≤160 chars). */
export const DESCRICAO_PADRAO = DESCRICAO_HOME_BUSCA;

/** Limite ideal de `document.title` / og:title (SERP). */
export const LIMITE_TITULO_SEO = 65;

/**
 * Faixa ideal de meta description / og:description.
 * A home (`DESCRICAO_PADRAO`) pode chegar a 160 para espelhar o `index.html`.
 */
export const LIMITE_DESC_MIN = 120;
export const LIMITE_DESC_MAX = 155;
export const LIMITE_DESC_MAX_PADRAO = 160;

/** Pontuação/símbolos que não devem sobrar no fim após um corte. */
const FINAIS_SOBRANDO = /[\s,;:·|/—–\-…]+$/u;

/**
 * Preposições/artigos/pedaços que não podem ficar soltos no fim de um título
 * após `cortarNoLimiteSeo` (ex.: "Frota de", "em", "–").
 */
const FINAIS_TITULO_SOLTOS =
  /(?:\s+(?:de|da|do|dos|das|em|e|com|a|o|as|os|por|Frota)|[\s–—−-]+)$/iu;

/** Cláusulas "Frota…" consideradas completas no fim do título. */
const FROTA_TITULO_COMPLETA =
  /\bFrota(?: de [\d.]+ veículos| por (?:cidade|município)| nacional SENATRAN)$/u;

/**
 * Hashes estáticos indexáveis (sitemap + cobertura de testes).
 * Rotas com parâmetro (`municipio`, `estado`, `regiao`, `marca`, `modelo`,
 * `ranking/:uf`) são dinâmicas e não entram no sitemap.
 * `#/duelo` não é rota própria — o duelo vive em `#/comparar` e abas.
 */
export const HASHES_SITEMAP: readonly string[] = [
  "#/",
  "#/pesquisa",
  "#/favoritos",
  "#/brasil",
  "#/ranking",
  "#/ranking/municipios",
  "#/ranking/estados",
  "#/exclusivos",
  "#/comparar",
  "#/comparar/estados",
  "#/comparar/regioes",
  "#/comparar/marcas",
  "#/comparar/modelos",
  "#/destaques",
  "#/sobre",
] as const;

export type MetaSeo = {
  titulo: string;
  descricao: string;
  url: string;
};

/** Item de migalha para BreadcrumbList (Schema.org). */
export type ItemBreadcrumb = {
  nome: string;
  url: string;
};

/** Extras opcionais ao montar migalhas / meta por rota. */
export type ExtrasSeoRota = {
  /** Nome do município (com ou sem `(UF)`). */
  rotuloMunicipio?: string;
  /** UF explícita do município (prioritária sobre o sufixo do rótulo). */
  uf?: string;
  /** Nome de exibição da marca. */
  nomeMarca?: string;
  /** Nome de exibição do modelo. */
  nomeModelo?: string;
  /** Aba ativa em `#/exclusivos` (carros ≠ motos). */
  grupoExclusivo?: GrupoExclusivoSeo;
  /** Hash completo (com query) para derivar a aba de exclusivos. */
  hash?: string;
  /**
   * Nome resolvido do município do filtro `?cidade=` em `#/exclusivos`
   * (mapa de municípios). Sem valor, o SEO usa UF/região/Brasil.
   */
  nomeMunicipioExclusivos?: string;
  /** Nome legível da região do filtro `?regiao=` em `#/exclusivos`. */
  nomeRegiaoExclusivos?: string;
  /** Consulta textual já resolvida de `#/pesquisa?q=` (opcional). */
  consultaPesquisa?: string;
  /**
   * Slug temático de `#/brasil/<tema>` (espelha `/brasil/<tema>/`).
   * Sem valor: deriva de `hash` / `location.hash` quando houver.
   */
  temaBrasil?: TemaBrasilSeo;
  /**
   * Slug temático de `#/estado/<uf>/<tema>` ou `#/regiao/<slug>/<tema>`.
   * Sem valor: deriva de `hash` / `location.hash` quando houver.
   */
  temaEstadoRegiao?: TemaEstadoRegiaoSeo;
  /** Nome de exibição do estado (opcional; senão usa o mapa IBGE da UF). */
  nomeEstado?: string;
  /**
   * Slug temático de `#/municipio/<cod>/<tema>`.
   * Sem valor: deriva de `hash` / `location.hash` quando houver.
   */
  temaMunicipio?: TemaMunicipioSeo;
  /**
   * Municípios resolvidos de `#/comparar?cidades=` (mapa IBGE em memória).
   * Sem nomes reais o SEO permanece no hub da aba.
   */
  cidadesComparar?: CidadeCompararSeo[];
};

/**
 * Deriva carros/motos a partir de `?cat=` em `#/exclusivos`.
 * Só `motos-exclusivas` é motos; qualquer outro valor (ou ausência) é carros.
 */
export function grupoExclusivoDoHash(hash: string): GrupoExclusivoSeo {
  const q = hash.indexOf("?");
  if (q < 0) return "carros";
  try {
    const cat = new URLSearchParams(hash.slice(q + 1)).get("cat");
    return cat === "motos-exclusivas" ? "motos" : "carros";
  } catch {
    return "carros";
  }
}

/** Query string de um hash (`#/rota?a=1` → `a=1`); vazia se não houver `?`. */
function queryDoHash(hash: string): string {
  const q = hash.indexOf("?");
  return q < 0 ? "" : hash.slice(q + 1);
}

/**
 * Extrai filtros de `#/exclusivos?cidade=&uf=&regiao=&marca=` para o
 * contexto de frases SEO (sem carregar o mapa de municípios).
 */
export function filtrosExclusivosDoHash(
  hash: string,
): Pick<
  ContextoSeoMetadados,
  "cidadeExclusivos" | "uf" | "regiaoExclusivos" | "marcaExclusivos"
> {
  const qs = queryDoHash(hash);
  if (!qs) return {};
  try {
    const p = new URLSearchParams(qs);
    const out: Pick<
      ContextoSeoMetadados,
      "cidadeExclusivos" | "uf" | "regiaoExclusivos" | "marcaExclusivos"
    > = {};
    const cidade = (p.get("cidade") ?? "").trim();
    if (cidade) out.cidadeExclusivos = cidade.slice(0, 80);
    const uf = (p.get("uf") ?? "").trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(uf)) out.uf = uf;
    const regiao = (p.get("regiao") ?? "").trim().toLowerCase();
    if (regiao) out.regiaoExclusivos = regiao;
    const marca = (p.get("marca") ?? "").trim().toLowerCase();
    if (marca) out.marcaExclusivos = marca.slice(0, 60);
    return out;
  } catch {
    return {};
  }
}

/** Extrai `?q=` de `#/pesquisa` (já trimado; vazio se ausente). */
export function consultaPesquisaDoHash(hash: string): string {
  const qs = queryDoHash(hash);
  if (!qs) return "";
  try {
    return (new URLSearchParams(qs).get("q") ?? "").trim();
  } catch {
    return "";
  }
}

/**
 * Extrai filtros de `#/pesquisa?q=&marca=&modelo=&tipo=&local=` para o
 * contexto SEO. Só valores no formato real da SPA; inválidos são ignorados.
 * `?q=` preenchido também é refletido (prioridade no título).
 */
export function filtrosPesquisaDoHash(
  hash: string,
): Pick<
  ContextoSeoMetadados,
  | "consultaPesquisa"
  | "marcaPesquisa"
  | "modeloPesquisa"
  | "tipoPesquisa"
  | "localPesquisa"
> {
  const qs = queryDoHash(hash);
  if (!qs) return {};
  try {
    const p = new URLSearchParams(qs);
    const out: Pick<
      ContextoSeoMetadados,
      | "consultaPesquisa"
      | "marcaPesquisa"
      | "modeloPesquisa"
      | "tipoPesquisa"
      | "localPesquisa"
    > = {};
    const q = (p.get("q") ?? "").trim();
    if (q) out.consultaPesquisa = q.slice(0, 120);
    const marca = marcaPesquisaSeoValida(p.get("marca"));
    if (marca) out.marcaPesquisa = marca;
    const modelo = modeloPesquisaSeoValido(p.get("modelo"), marca);
    if (modelo) out.modeloPesquisa = modelo;
    const tipo = tipoRankingSeoValido(p.get("tipo"));
    if (tipo) out.tipoPesquisa = tipo;
    const local = parseLocalPesquisaSeo(p.get("local"));
    if (local) out.localPesquisa = serializarLocalPesquisaSeo(local);
    return out;
  } catch {
    return {};
  }
}

/**
 * `document.title` de `#/pesquisa` após o render da página.
 * Reusa `metaPorRota` com filtros estruturados / `?q=` já resolvidos.
 */
export function tituloDocumentPesquisa(
  hash?: string,
  extras: ContextoSeoMetadados = {},
): string {
  const h = hash?.trim() || "#/pesquisa";
  return metaPorRota(
    { pagina: "pesquisa" },
    { ...filtrosPesquisaDoHash(h), ...extras },
  ).titulo;
}

/**
 * Extrai `?indicador=idade-media|eletricos-pct|diesel-pct|flex-pct|
 * gasolina-pct|tipo-pct`, `?tipo=` (obrigatório com tipo-pct) e
 * `?ord=valor-asc|valor-desc` de `#/estado/<UF>` (hub da tabela de
 * municípios). Temas path (`#/estado/<UF>/<tema>`) e valores
 * desconhecidos → `{}`. `tipo-pct` sem tipo válido → `{}` (hub).
 * Padrão SPA sem `ord` = `valor` desc (frota mais antiga / maior %).
 */
export function filtrosMunicipiosEstadoDoHash(
  hash: string,
): Pick<
  ContextoSeoMetadados,
  | "indicadorMunicipiosEstado"
  | "tipoMunicipiosEstado"
  | "municipiosEstadoOrdemAsc"
  | "municipiosEstadoOrdemDesc"
> {
  const caminho = hash.split("?")[0]?.replace(/\/$/, "") ?? "";
  if (!/^#\/estado\/[a-z]{2}$/i.test(caminho)) return {};
  const qs = queryDoHash(hash);
  if (!qs) return {};
  try {
    const p = new URLSearchParams(qs);
    const indicador = indicadorMunicipiosEstadoSeoValido(p.get("indicador"));
    if (!indicador) return {};
    const out: Pick<
      ContextoSeoMetadados,
      | "indicadorMunicipiosEstado"
      | "tipoMunicipiosEstado"
      | "municipiosEstadoOrdemAsc"
      | "municipiosEstadoOrdemDesc"
    > = { indicadorMunicipiosEstado: indicador };
    if (indicador === "tipo-pct") {
      const tipo = tipoRankingSeoValido(p.get("tipo"));
      if (!tipo) return {};
      out.tipoMunicipiosEstado = tipo;
    }
    // Reusa o parser de ord do ranking (mesmo contrato valor-asc|desc).
    if (rankingOrdemAscDoHash(hash)) out.municipiosEstadoOrdemAsc = true;
    if (rankingOrdemDescDoHash(hash)) out.municipiosEstadoOrdemDesc = true;
    return out;
  } catch {
    return {};
  }
}

/**
 * Metadados de `#/estado/<UF>` (hub, tema path ou `?indicador=` /
 * `?ord=`) para `document.title` / OG após o render ou `replaceState`.
 * Reusa `metaPorRota` + filtros do hash — não cai no `tituloPagina` genérico.
 */
export function metaDocumentEstado(
  uf: string,
  opcoes: { hash?: string; nomeEstado?: string } = {},
): MetaSeo {
  const u = uf.trim().toUpperCase();
  const hash = opcoes.hash?.trim() || `#/estado/${u}`;
  const rota = { pagina: "estado" as const, uf: u };
  const nome = opcoes.nomeEstado?.trim();
  return metaPorRota(
    rota,
    contextoSeoDeExtras(rota, {
      hash,
      uf: u,
      ...(nome ? { nomeEstado: nome } : {}),
    }),
  );
}

/**
 * `document.title` de `#/estado/<UF>` após o render da página.
 * Espelha `metaDocumentEstado` (`?indicador=` / `?ord=` / tema path).
 */
export function tituloDocumentEstado(
  uf: string,
  opcoes: { hash?: string; nomeEstado?: string } = {},
): string {
  return metaDocumentEstado(uf, opcoes).titulo;
}

/**
 * Extrai `?indicador=` / `?tipo=` / `?porte=` / `?uf=` / `?regiao=` de
 * `#/ranking/municipios` ou `#/ranking/estados`. Só valores reais da SPA;
 * desconhecidos são ignorados.
 * Marca `rankingFiltroExtra` quando há `uf`/`regiao`/`q`/`ord`/… que
 * bloqueiam canonical estático `/rankings/<slug>/` (exceto
 * `ord=valor-asc` / `ordem=asc` → `rankingOrdemAsc`, que mapeia
 * frota total para `cidades-menos-carros` / `estados-menos-carros`;
 * e `ord=valor-desc` com `indicador=idade-media` → `rankingOrdemDesc`,
 * que mapeia para `estados-frota-mais-antiga`). Hub padrão (sem tipo)
 * mapeia frota total para `cidades-maior-frota` / `estados-maior-frota`;
 * `tipo=automovel` permanece em `*-mais-carros`;
 * `tipo=automovel&indicador=tipo-pct` → `*-proporcao-carros`;
 * `tipo=caminhao&indicador=tipo-pct` → `*-proporcao-caminhoes`;
 * `tipo=caminhonete&indicador=tipo-pct` → `*-proporcao-caminhonetes`;
 * `tipo=onibus&indicador=tipo-pct` → `*-proporcao-onibus`.
 * `porte` / `rankingOrdemAsc` / `rankingOrdemDesc` / geo também
 * personalizam título e description.
 */
export function filtrosRankingDoHash(
  hash: string,
): Pick<
  ContextoSeoMetadados,
  | "indicadorRanking"
  | "tipoRanking"
  | "rankingFiltroExtra"
  | "rankingOrdemAsc"
  | "rankingOrdemDesc"
  | "porteRanking"
  | "regiaoRanking"
  | "uf"
> {
  const qs = queryDoHash(hash);
  const out: Pick<
    ContextoSeoMetadados,
    | "indicadorRanking"
    | "tipoRanking"
    | "rankingFiltroExtra"
    | "rankingOrdemAsc"
    | "rankingOrdemDesc"
    | "porteRanking"
    | "regiaoRanking"
    | "uf"
  > = {};
  if (rankingFiltroExtraDoHash(hash, "territorio")) {
    out.rankingFiltroExtra = true;
  }
  if (rankingOrdemAscDoHash(hash)) {
    out.rankingOrdemAsc = true;
  }
  if (rankingOrdemDescDoHash(hash)) {
    out.rankingOrdemDesc = true;
  }
  if (!qs) return out;
  try {
    const p = new URLSearchParams(qs);
    const indicador = indicadorRankingSeoValido(p.get("indicador"));
    // `idade-media` só existe em `#/ranking/estados`; em municípios a SPA
    // cai no padrão — não propaga para título/canonical.
    // `diesel-pct` / `flex-pct` / `gasolina-pct` existem em municípios e estados.
    const path = hash.split("?")[0] ?? hash;
    const municipios = /#\/rankings?\/municipios\/?$/i.test(path);
    if (indicador && !(municipios && indicador === "idade-media")) {
      out.indicadorRanking = indicador;
    }
    const tipo = tipoRankingSeoValido(p.get("tipo"));
    if (tipo) out.tipoRanking = tipo;
    const porte = porteRankingSeoValido(p.get("porte"));
    if (porte) out.porteRanking = porte;
    const uf = (p.get("uf") ?? "").trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(uf) && nomeUfSeo(uf)) out.uf = uf;
    const regiao = regiaoRankingSeoValida(p.get("regiao"));
    if (regiao) out.regiaoRanking = regiao;
    return out;
  } catch {
    return out;
  }
}

/**
 * Extrai `?tipo=marcas|modelos`, `?com_modelo=1` e `?exclusivas=` de
 * `#/ranking` ou `#/ranking/:uf`. Só valores reais da SPA (`ranking-mm.ts`).
 * Marca `rankingFiltroExtra` quando há `q`/`ord`/`min`/… que bloqueiam
 * canonical estático `/rankings/<slug>/`. `exclusivas=carros|1|motos`
 * sozinho mapeia para marcas/modelos exclusivos (não é filtro extra).
 */
export function filtrosRankingMmDoHash(
  hash: string,
): Pick<
  ContextoSeoMetadados,
  | "tipoRankingMm"
  | "comModeloRankingMm"
  | "exclusivasRankingMm"
  | "rankingFiltroExtra"
> {
  const qs = queryDoHash(hash);
  const out: Pick<
    ContextoSeoMetadados,
    | "tipoRankingMm"
    | "comModeloRankingMm"
    | "exclusivasRankingMm"
    | "rankingFiltroExtra"
  > = {};
  if (rankingFiltroExtraDoHash(hash, "mm")) {
    out.rankingFiltroExtra = true;
  }
  if (!qs) return out;
  try {
    const p = new URLSearchParams(qs);
    const tipo = tipoRankingMmSeoValido(p.get("tipo"));
    if (tipo) out.tipoRankingMm = tipo;
    if (tipo === "modelos" && p.get("com_modelo") === "1") {
      out.comModeloRankingMm = true;
    }
    const exclusivas = exclusivasRankingMmSeoValido(p.get("exclusivas"));
    if (exclusivas) out.exclusivasRankingMm = exclusivas;
    return out;
  } catch {
    return out;
  }
}

/**
 * Extrai `?itens=` de `#/comparar/estados|regioes|marcas|modelos`.
 * Espelha o parâmetro real da SPA (`comparar-mm-rotas.ts` / `lerRota`);
 * sanitiza com `itensCompararSeoValidos`. Sem item válido → `{}`.
 */
export function itensCompararDoHash(
  hash: string,
): Pick<ContextoSeoMetadados, "itensComparar"> {
  const caminho = hash.split("?")[0]?.replace(/\/$/, "") ?? "";
  const m = /^#\/comparar\/(estados|regioes|marcas|modelos)$/.exec(caminho);
  const aba = abaCompararSeoValida(m?.[1]);
  if (!aba) return {};
  const qs = queryDoHash(hash);
  if (!qs) return {};
  try {
    const bruto = (new URLSearchParams(qs).get("itens") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const itens = itensCompararSeoValidos(aba, bruto);
    return itens.length ? { itensComparar: itens } : {};
  } catch {
    return {};
  }
}

/**
 * Extrai códigos IBGE de `#/comparar?cidades=` (formato 7 dígitos).
 * Não resolve nomes — o chamador passa `cidadesComparar` com topônimos
 * reais da base. Sem código válido → `[]`.
 */
export function cidadesCompararDoHash(hash: string): string[] {
  const caminho = hash.split("?")[0]?.replace(/\/$/, "") ?? "";
  if (!/^#\/comparar$/.test(caminho)) return [];
  const qs = queryDoHash(hash);
  if (!qs) return [];
  try {
    const bruto = (new URLSearchParams(qs).get("cidades") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return cidadesCompararSeoValidas(bruto);
  } catch {
    return [];
  }
}

/**
 * `document.title` de `#/comparar?cidades=` após o render da página.
 * Reusa `metaPorRota` com nomes/UFs já resolvidos da base (nunca inventa).
 */
export function tituloDocumentCompararCidades(
  cidades: readonly CidadeCompararSeo[] | null | undefined,
): string {
  const resolvidas = cidadesCompararSeoResolvidas(cidades);
  const codigos = resolvidas.map((c) => c.codigo);
  return metaPorRota(
    {
      pagina: "comparar",
      aba: "cidades",
      cidades: codigos,
      itens: [],
    },
    resolvidas.length ? { cidadesComparar: resolvidas } : {},
  ).titulo;
}

/**
 * `document.title` de `#/comparar/modelos?itens=` após o render da página.
 * Reusa `metaPorRota` com chaves `marca/modelo` já sanitizadas (exclui
 * sempre `"Sem modelo informado"`).
 */
export function tituloDocumentCompararModelos(
  itens: readonly string[] | null | undefined,
): string {
  const lista = itensCompararSeoValidos("modelos", itens);
  return metaPorRota(
    {
      pagina: "comparar",
      aba: "modelos",
      cidades: [],
      itens: lista,
    },
    lista.length ? { itensComparar: lista } : {},
  ).titulo;
}

/**
 * Insere o recorte territorial (UF/região) antes de ` – Quantos Carros`.
 * Sem escopo (vazio/`Brasil`) devolve o título intacto.
 * Se a cabeça do título já nomeia o estado/região (ex.: “Cidades de São
 * Paulo com menos carros”), não repete o sufixo `" – São Paulo"`.
 */
export function inserirEscopoNoTituloSeo(
  titulo: string,
  escopo: string,
): string {
  const lugar = escopo.trim();
  if (!lugar || lugar === "Brasil") return titulo;
  if (tituloJaIncluiEscopoSeo(titulo, lugar)) return titulo;
  const sufixo = ` – ${NOME_SITE}`;
  if (titulo.endsWith(sufixo)) {
    return `${titulo.slice(0, -sufixo.length)} – ${lugar}${sufixo}`;
  }
  return `${titulo} – ${lugar}`;
}

/**
 * `document.title` dos rankings territoriais após o render da página.
 * Reusa `metaPorRota` (`?indicador=` / `?tipo=`) e preserva UF/região.
 */
export function tituloDocumentRankingTerritorio(
  pagina: "ranking-municipios" | "ranking-estados",
  opcoes: { hash?: string; lugar?: string } = {},
): string {
  const hashPadrao =
    pagina === "ranking-municipios"
      ? "#/ranking/municipios"
      : "#/ranking/estados";
  const hash = opcoes.hash?.trim() || hashPadrao;
  const meta = metaPorRota({ pagina }, filtrosRankingDoHash(hash));
  return inserirEscopoNoTituloSeo(meta.titulo, opcoes.lugar ?? "");
}

/**
 * `document.title` de `#/ranking` / `#/ranking/:uf` após o render.
 * Reusa `metaPorRota` (`?tipo=marcas|modelos`); a UF já entra no SEO.
 */
export function tituloDocumentRankingMm(
  uf: string | null,
  hash?: string,
): string {
  const hashPadrao = uf ? `#/ranking/${uf.toLowerCase()}` : "#/ranking";
  const h = hash?.trim() || hashPadrao;
  return metaPorRota({ pagina: "ranking", uf }, filtrosRankingMmDoHash(h))
    .titulo;
}

/** Extrai UF de um rótulo `"Nome (UF)"` quando presente. */
function ufDeRotuloMunicipio(rotulo: string): string | null {
  const m = /\(([A-Za-z]{2})\)\s*$/u.exec(rotulo.trim());
  return m ? m[1]!.toUpperCase() : null;
}

/** Remove o sufixo `(UF)` do rótulo do município, se houver. */
function nomeMunicipioDeRotulo(rotulo: string): string {
  const t = rotulo.trim();
  const semUf = t.replace(/\s*\([A-Za-z]{2}\)\s*$/u, "").trim();
  return semUf || t;
}

/** Pergunta/resposta do FAQPage (Schema.org). */
export type ItemFaq = {
  pergunta: string;
  resposta: string;
};

/** Nomes das regiões IBGE para títulos legíveis. */
const NOMES_REGIAO: Record<string, string> = {
  norte: "Norte",
  nordeste: "Nordeste",
  sudeste: "Sudeste",
  sul: "Sul",
  "centro-oeste": "Centro-Oeste",
};

/** "fiat" → "Fiat"; "centro-oeste" → "Centro Oeste" (só para marca/modelo). */
function rotuloSlug(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

function urlHash(hash: string): string {
  const h = hash.startsWith("#") ? hash : "#" + hash;
  return URL_CANONICA + h;
}

/**
 * Remove espaços duplicados e símbolos sobrando no fim (travessões, vírgulas,
 * reticências soltas etc.), preservando um ponto final de frase quando houver.
 */
export function limparFinalSeo(texto: string): string {
  let t = String(texto ?? "")
    .replace(/\s+/g, " ")
    .trim();
  if (!t) return "";
  t = t.replace(FINAIS_SOBRANDO, "").trim();
  // Colapsa reticências/pontos repetidos no fim em um único ".".
  if (/\.{2,}$/u.test(t)) t = t.replace(/\.+$/u, ".");
  return t;
}

/**
 * Limpa o fim de um título após corte: remove preposições/artigos soltos,
 * "Frota" pendurada e cláusulas "Frota…" incompletas.
 */
export function limparFinalTituloSeo(texto: string): string {
  let t = limparFinalSeo(texto);
  if (!t) return "";
  if (/\bFrota\b/u.test(t) && !FROTA_TITULO_COMPLETA.test(t)) {
    t = limparFinalSeo(t.replace(/\s+Frota\b.*$/u, ""));
  }
  let prev = "";
  while (t && t !== prev) {
    prev = t;
    t = t.replace(FINAIS_TITULO_SOLTOS, "").trim();
    t = limparFinalSeo(t);
  }
  return t;
}

/**
 * Corta texto SEO no limite sem partir palavra no meio.
 * Se não houver espaço seguro na janela, corta no limite e limpa o final.
 */
export function cortarNoLimiteSeo(texto: string, max: number): string {
  const t = limparFinalSeo(texto);
  if (!t || t.length <= max || max <= 0) return t;
  const janela = t.slice(0, max);
  const espaco = janela.lastIndexOf(" ");
  // Só aceita quebra de palavra se preservar boa parte do orçamento.
  const minimoUtil = Math.max(8, Math.floor(max * 0.55));
  const corte =
    espaco >= minimoUtil ? janela.slice(0, espaco) : janela.slice(0, max);
  return limparFinalSeo(corte);
}

/**
 * Corta a cabeça do título preferindo preservar um `(UF)` / `(UF)?` final
 * (ex.: nomes de município longos) e sem deixar palavras soltas.
 */
function cortarCabecaTituloSeo(cabeca: string, max: number): string {
  const t = limparFinalSeo(cabeca);
  if (!t || t.length <= max || max <= 0) return limparFinalTituloSeo(t);

  // Preferir dropar complemento "Frota…" a cortar a pergunta principal.
  const atePergunta = t.match(/^(.*\?)\s+Frota\b.*$/u);
  if (atePergunta) {
    const pergunta = atePergunta[1]!;
    if (pergunta.length <= max) return limparFinalTituloSeo(pergunta);
    // Pergunta ainda longa: tenta sem o "?" (+1 char).
    if (pergunta.endsWith("?") && pergunta.length - 1 <= max) {
      return limparFinalTituloSeo(pergunta.slice(0, -1));
    }
  }

  // 1 char: remover "?" final costuma bastar (ex.: Alta Floresta D'Oeste).
  if (t.endsWith("?") && t.length - 1 <= max) {
    return limparFinalTituloSeo(t.slice(0, -1));
  }

  const comUf = t.match(/^(.*?)(\s+\([A-Z]{2}\)\??)$/u);
  if (comUf) {
    const prefixo = comUf[1]!;
    const ufParte = comUf[2]!.replace(/\?$/u, ""); // UF estável; "?" já tentado
    if (ufParte.length < max) {
      const orcPrefixo = max - ufParte.length;
      const p = limparFinalTituloSeo(cortarNoLimiteSeo(prefixo, orcPrefixo));
      if (p) {
        const junto = limparFinalTituloSeo(p + ufParte);
        if (junto.length <= max && /\([A-Z]{2}\)/u.test(junto)) return junto;
      }
    }
  }

  return limparFinalTituloSeo(cortarNoLimiteSeo(t, max));
}

/**
 * Meta description limpa: sem corte no meio da palavra, sem símbolos
 * sobrando e sem preposição/conjunção solta no fim (`e`, `de`, `com`, …).
 * Use `LIMITE_DESC_MAX_PADRAO` na home; demais rotas preferem `LIMITE_DESC_MAX`.
 */
export function sanitizarDescricaoSeo(
  texto: string,
  max: number = LIMITE_DESC_MAX,
): string {
  return cortarDescricaoSeo(texto, max);
}

/**
 * Título SEO conciso: preserva o sufixo " – Quantos Carros" quando couber.
 * Se precisar encurtar, corta limpo (sem "Frota de", "de", "–" etc. soltos)
 * e tenta manter um `(UF)` final na cabeça do título.
 */
export function sanitizarTituloSeo(
  texto: string,
  max: number = LIMITE_TITULO_SEO,
): string {
  const t = limparFinalSeo(texto);
  if (!t || t.length <= max) return t;
  const sufixo = " – " + NOME_SITE;
  if (t.endsWith(sufixo) && sufixo.length < max) {
    const orcamento = max - sufixo.length;
    const cabeca = cortarCabecaTituloSeo(
      t.slice(0, t.length - sufixo.length),
      orcamento,
    );
    return cabeca ? cabeca + sufixo : NOME_SITE;
  }
  return cortarCabecaTituloSeo(t, max) || NOME_SITE;
}

/** Empacota título/descrição já sanitizados para a rota. */
function metaSeo(
  titulo: string,
  descricao: string,
  url: string,
  maxDesc: number = LIMITE_DESC_MAX,
): MetaSeo {
  return {
    titulo: sanitizarTituloSeo(titulo),
    descricao: sanitizarDescricaoSeo(descricao, maxDesc),
    url,
  };
}

/**
 * Resolve o grupo carros/motos para `#/exclusivos` a partir dos extras ou do
 * hash (query `?cat=motos-exclusivas`). Padrão: carros.
 */
export function grupoExclusivoParaRota(
  rota: Rota,
  extras?: Pick<ExtrasSeoRota, "grupoExclusivo" | "hash">,
): GrupoExclusivoSeo | undefined {
  if (rota.pagina !== "exclusivos") return undefined;
  if (
    extras?.grupoExclusivo === "motos" ||
    extras?.grupoExclusivo === "carros"
  ) {
    return extras.grupoExclusivo;
  }
  if (extras?.hash) return grupoExclusivoDoHash(extras.hash);
  try {
    if (typeof location !== "undefined" && location.hash) {
      return grupoExclusivoDoHash(location.hash);
    }
  } catch {
    /* ambiente sem `location` (testes Node) */
  }
  return "carros";
}

/**
 * Metadados derivados da rota (frases naturais de busca em `seo-metadados`).
 * `ctx` enriquece município/marca/modelo/exclusivos com nomes e totais reais.
 */
export function metaPorRota(
  rota: Rota,
  ctx: ContextoSeoMetadados = {},
): MetaSeo {
  const frases = frasesSeoPorRota(rota, ctx);
  const maxDesc =
    rota.pagina === "mapa" ? LIMITE_DESC_MAX_PADRAO : LIMITE_DESC_MAX;
  return metaSeo(
    frases.titulo,
    frases.descricao,
    frases.url ?? urlHash(frases.hash),
    maxDesc,
  );
}

/** Capitaliza a primeira letra (pt-BR) para folha de breadcrumb. */
function capitalizarFolhaSeo(texto: string): string {
  const t = texto.trim();
  if (!t) return "";
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/** Remove "em "/"no " do locativo para folha curta sem sujeito. */
function lugarSemPreposicaoSeo(lugar: string): string {
  return capitalizarFolhaSeo(lugar.replace(/^(em|no)\s+/iu, ""));
}

/** `"A × B"` ou `"A × B (+N)"` para folha de duelo. */
function dueloFolhaSeo(itens: readonly string[]): string {
  if (itens.length <= 2) return itens.join(" × ");
  return `${itens[0]} × ${itens[1]} (+${itens.length - 2})`;
}

/**
 * Folha natural do recorte de `#/exclusivos` (`?cidade=` / `?uf=` /
 * `?regiao=` / `?marca=`). Sem filtro territorial/marca → `null`.
 * Ex.: `"Ferrari em Curitiba (PR)"`, `"Ducati"`, `"Sul"`.
 */
function rotuloBreadcrumbExclusivosRecorte(
  ctx: ContextoSeoMetadados,
): string | null {
  const marca = marcaExclusivosSeo(ctx);
  const lugar = lugarExclusivosSeo(ctx);
  const temTerritorial =
    Boolean(ctx.cidadeExclusivos?.trim()) ||
    Boolean(ctx.nomeMunicipio?.trim()) ||
    Boolean(ctx.uf?.trim()) ||
    Boolean(ctx.regiaoExclusivos?.trim());
  const temMarca = Boolean(marca);
  if (!temTerritorial && !temMarca) return null;
  if (marca && lugar !== "no Brasil") return `${marca} ${lugar}`;
  if (marca) return marca;
  if (lugar !== "no Brasil") return lugarSemPreposicaoSeo(lugar);
  // `?cidade=` só com código IBGE sem mapa: sem rótulo natural.
  return null;
}

/**
 * Folha natural do recorte de `#/pesquisa` (`?q=` ou filtros estruturados).
 * Nunca devolve `"Sem modelo informado"`. Sem recorte válido → `null`.
 * Ex.: `"Ferrari em São Paulo (SP)"`, `"Pesquisa: gol"`.
 */
function rotuloBreadcrumbPesquisaRecorte(
  ctx: ContextoSeoMetadados,
): string | null {
  const qBruto = sanitizarConsultaPesquisaSeo(ctx.consultaPesquisa ?? "");
  if (qBruto) {
    // Nunca expor a entrada genérica RENAVAM na migalha.
    const q = qBruto
      .replace(/\s*sem\s+modelo\s+informado\s*/giu, " ")
      .replace(/\s+/gu, " ")
      .trim();
    return q || null;
  }
  const sujeito = sujeitoPesquisaSeo(ctx);
  if (
    !sujeito &&
    !parseLocalPesquisaSeo(ctx.localPesquisa) &&
    !tipoRankingSeoValido(ctx.tipoPesquisa)
  ) {
    return null;
  }
  const lugar = lugarPesquisaSeo(ctx);
  if (sujeito && lugar !== "no Brasil") return `${sujeito} ${lugar}`;
  if (sujeito) return sujeito;
  if (lugar !== "no Brasil") return lugarSemPreposicaoSeo(lugar);
  return null;
}

/** Rótulos curtos de indicador territorial para folha de breadcrumb. */
const ROTULO_INDICADOR_RANKING_FOLHA: Readonly<
  Record<IndicadorRankingSeo, string>
> = {
  "por-mil": "Por habitante",
  "automoveis-por-mil": "Carros por habitante",
  "motocicletas-por-mil": "Motos por habitante",
  "motos-pct": "% de motos",
  crescimento: "Crescimento",
  eletricos: "Elétricos",
  "eletricos-pct": "% de elétricos",
  "diesel-pct": "% de diesel",
  "flex-pct": "% de flex",
  "gasolina-pct": "% de gasolina",
  "idade-media": "Idade média",
  "tipo-pct": "% por tipo",
};

/**
 * Folha natural de `#/ranking/municipios` / `#/ranking/estados` com
 * `?indicador=` / `?tipo=`. Sem filtro real → `null`.
 * Ex.: `"Caminhões"`, `"Carros por habitante"`.
 */
function rotuloBreadcrumbRankingTerritorioRecorte(
  ctx: ContextoSeoMetadados,
  escopo: "municipios" | "estados" = "municipios",
): string | null {
  const { indicador, tipo } = recorteRankingSeo(ctx, escopo);
  if (tipo) {
    const rotulo = rotuloTipoRankingSeo(tipo);
    if (!rotulo) return null;
    const cap = capitalizarFolhaSeo(rotulo);
    if (indicador === "por-mil") return `${cap} por habitante`;
    if (indicador === "tipo-pct") return `% de ${rotulo}`;
    return cap;
  }
  if (indicador) return ROTULO_INDICADOR_RANKING_FOLHA[indicador] ?? null;
  return null;
}

/**
 * Folha natural de `#/ranking` / `#/ranking/:uf` com `?tipo=marcas|modelos`
 * ou `?exclusivas=`. Sem recorte → `null`.
 * Ex.: `"Modelos"`, `"Marcas de carros exclusivos"`,
 * `"Modelos de motos exclusivas"`, `"Motos exclusivas"`.
 */
function rotuloBreadcrumbRankingMmRecorte(
  ctx: ContextoSeoMetadados,
): string | null {
  const { tipo } = recorteRankingMmSeo(ctx);
  const exclusivas = exclusivasRankingMmSeoValido(ctx.exclusivasRankingMm);
  // Exclusivas tem prioridade sobre a aba (carros ≠ motos).
  if (exclusivas === "motos") {
    if (tipo === "marcas") return "Marcas de motos exclusivas";
    if (tipo === "modelos") return "Modelos de motos exclusivas";
    return "Motos exclusivas";
  }
  if (exclusivas === "carros") {
    if (tipo === "marcas") return "Marcas de carros exclusivos";
    if (tipo === "modelos") return "Modelos de carros exclusivos";
    return "Carros exclusivos";
  }
  if (tipo === "modelos") return "Modelos";
  if (tipo === "marcas") return "Marcas";
  return null;
}

/** Rótulos de itens de duelo para folha de breadcrumb. */
function rotulosDueloCompararFolha(
  aba: AbaCompararSeo,
  itens: readonly string[],
): string[] {
  if (aba === "estados") return itens.map((u) => u.toUpperCase());
  if (aba === "regioes") return itens.map((s) => nomeRegiaoSeo(s) || s);
  if (aba === "modelos") {
    return itens.map((chave) => {
      const partes = chave.split("/");
      const modelo = rotuloSlugSeo(partes[1] ?? "");
      return modelo || chave;
    });
  }
  return itens.map((s) => rotuloSlugSeo(s));
}

/**
 * Folha natural de duelo em `#/comparar/…` (≥2 itens válidos).
 * Ex.: `"SP × RJ"`, `"Ferrari × Porsche"`. Sem duelo → `null`.
 */
function rotuloBreadcrumbCompararDuelo(
  aba: AbaCompararSeo,
  itens: readonly string[] | null | undefined,
): string | null {
  const lista = itensCompararSeoValidos(aba, itens);
  if (lista.length < 2) return null;
  return dueloFolhaSeo(rotulosDueloCompararFolha(aba, lista));
}

/**
 * Folha natural de duelo em `#/comparar?cidades=` (≥2 resolvidas).
 * Ex.: `"São Paulo (SP) × Rio de Janeiro (RJ)"`. Sem duelo → `null`.
 */
function rotuloBreadcrumbCompararCidadesDuelo(
  cidades: readonly CidadeCompararSeo[] | null | undefined,
): string | null {
  const lista = cidadesCompararSeoResolvidas(cidades);
  if (lista.length < 2) return null;
  return dueloFolhaSeo(lista.map((c) => `${c.nome} (${c.uf})`));
}

/**
 * Migalha Schema.org coerente com a rota ativa.
 * Home (`mapa`) devolve `null` — o JSON-LD de breadcrumb é removido.
 * Sem carregar dados: município usa o código IBGE; páginas com nome real
 * podem passar `rotuloMunicipio` / `uf` / nomes de marca-modelo ao aplicar.
 *
 * Hierarquias (pt-BR):
 * - Município: Início › Estados › [UF] › [Município]
 * - Município temático: Início › [UF] › [Cidade] › Combustível | Exclusivos | …
 * - Estado: Início › Estados › [UF]
 * - Estado temático: Início › Brasil › [Estado] › Combustível | Cores | …
 * - Região: Início › Brasil › Região [Nome]
 * - Região temática: Início › Brasil › [Região] › Combustível | Cores | …
 * - Brasil temático: Início › Brasil › Combustível | Cores | …
 * - Marca: Início › Marcas › [Marca]
 * - Modelo: Início › Marcas › [Marca] › [Modelo]
 * - Exclusivos: Início › Exclusivos › Carros exclusivos | Motos exclusivas
 *   (+ folha do recorte `?cidade=` / `?uf=` / `?regiao=` / `?marca=`)
 * - Pesquisa / ranking / comparar: + folha do filtro ou duelo ativo
 */
export function breadcrumbPorRota(
  rota: Rota,
  extras?: ExtrasSeoRota,
): ItemBreadcrumb[] | null {
  const inicio: ItemBreadcrumb = { nome: "Início", url: urlHash("#/") };
  const estados: ItemBreadcrumb = {
    nome: "Estados",
    url: urlHash("#/ranking/estados"),
  };
  const marcas: ItemBreadcrumb = {
    nome: "Marcas",
    url: urlHash("#/ranking"),
  };

  switch (rota.pagina) {
    case "mapa":
      return null;
    case "brasil": {
      const brasil: ItemBreadcrumb = {
        nome: "Brasil",
        url: urlCanonicoBrasil(),
      };
      const tema =
        extras?.temaBrasil ??
        (extras?.hash ? temaBrasilDoHash(extras.hash) : null);
      if (tema) {
        return [
          inicio,
          brasil,
          {
            nome: rotuloBreadcrumbBrasilTema(tema),
            url: urlCanonicoBrasilTema(tema),
          },
        ];
      }
      return [inicio, brasil];
    }
    case "estado": {
      const uf = rota.uf.toUpperCase();
      const urlHubEstado = urlCanonicoEstado(uf) ?? urlHash("#/estado/" + uf);
      const hubEstado: ItemBreadcrumb = {
        nome: uf,
        url: urlHubEstado,
      };
      const tema =
        extras?.temaEstadoRegiao ??
        (extras?.hash ? temaEstadoDoHash(extras.hash) : null);
      if (tema) {
        const nomeEstado = extras?.nomeEstado?.trim() || nomeUfSeo(uf) || uf;
        return [
          inicio,
          { nome: "Brasil", url: urlCanonicoBrasil() },
          {
            nome: nomeEstado,
            url: urlHubEstado,
          },
          {
            nome: rotuloBreadcrumbEstadoRegiaoTema(tema),
            url: urlCanonicoEstadoTema(uf, tema),
          },
        ];
      }
      return [inicio, estados, hubEstado];
    }
    case "regiao": {
      const nome = NOMES_REGIAO[rota.slug] ?? rotuloSlug(rota.slug);
      const brasil: ItemBreadcrumb = {
        nome: "Brasil",
        url: urlCanonicoBrasil(),
      };
      const urlHubRegiao =
        urlCanonicoRegiao(rota.slug) ?? urlHash("#/regiao/" + rota.slug);
      const hubRegiao: ItemBreadcrumb = {
        nome: `Região ${nome}`,
        url: urlHubRegiao,
      };
      const tema =
        extras?.temaEstadoRegiao ??
        (extras?.hash ? temaRegiaoDoHash(extras.hash) : null);
      if (tema) {
        // Espelha o BreadcrumbList estático: Início › Brasil › Sudeste › Tema
        // (nome sem o prefixo "Região ").
        return [
          inicio,
          brasil,
          {
            nome: nomeRegiaoSeo(rota.slug) || nome,
            url: urlHubRegiao,
          },
          {
            nome: rotuloBreadcrumbEstadoRegiaoTema(tema),
            url: urlCanonicoRegiaoTema(rota.slug, tema),
          },
        ];
      }
      return [inicio, brasil, hubRegiao];
    }
    case "municipio": {
      const rotulo = extras?.rotuloMunicipio?.trim() || "";
      const uf =
        extras?.uf?.trim().toUpperCase() ||
        (rotulo ? ufDeRotuloMunicipio(rotulo) : null);
      const nomeMun = rotulo
        ? nomeMunicipioDeRotulo(rotulo)
        : "Município " + rota.codigo;
      const tema =
        extras?.temaMunicipio ??
        (extras?.hash ? temaMunicipioDoHash(extras.hash) : null);
      if (tema && uf) {
        // Início › <Estado> › <Cidade> › <Tema> — canonical da cidade
        // (sem página estática por tema municipal).
        const slug = slugCidadeSeo(nomeMun, uf);
        const urlCidade = slug
          ? urlCanonicoCidade(slug)
          : urlHash("#/municipio/" + rota.codigo);
        return [
          inicio,
          {
            nome: uf,
            url: urlCanonicoEstado(uf) ?? urlHash("#/estado/" + uf),
          },
          { nome: nomeMun, url: urlCidade },
          {
            nome: rotuloBreadcrumbMunicipioTema(tema),
            url: urlCidade,
          },
        ];
      }
      const itens: ItemBreadcrumb[] = [inicio, estados];
      if (uf) {
        itens.push({
          nome: uf,
          url: urlCanonicoEstado(uf) ?? urlHash("#/estado/" + uf),
        });
      }
      itens.push({
        nome: nomeMun,
        url: urlHash("#/municipio/" + rota.codigo),
      });
      return itens;
    }
    case "destaques":
      return [inicio, { nome: "Destaques", url: urlHash("#/destaques") }];
    case "exclusivos": {
      const grupo = grupoExclusivoParaRota(rota, extras) ?? "carros";
      const ctx = contextoSeoDeExtras(rota, extras);
      const urlEstatica = urlCanonicoExclusivosSeo(ctx);
      // Hub estático do grupo (carros ≠ motos) — sempre existe em dist/.
      const urlHubGrupo =
        urlCanonicoExclusivosSeo({
          grupoExclusivo: grupo === "motos" ? "motos" : "carros",
        }) ??
        urlHash(
          grupo === "motos"
            ? "#/exclusivos?cat=motos-exclusivas"
            : "#/exclusivos",
        );
      const folha =
        grupo === "motos"
          ? { nome: "Motos exclusivas", url: urlHubGrupo }
          : { nome: "Carros exclusivos", url: urlHubGrupo };
      const itens: ItemBreadcrumb[] = [
        inicio,
        { nome: "Exclusivos", url: urlHash("#/exclusivos") },
        folha,
      ];
      const rotuloRecorte = rotuloBreadcrumbExclusivosRecorte(ctx);
      if (rotuloRecorte) {
        itens.push({
          nome: rotuloRecorte,
          url: urlEstatica ?? urlHash(hashExclusivosSeo(ctx)),
        });
      }
      return itens;
    }
    case "pesquisa": {
      const itens: ItemBreadcrumb[] = [
        inicio,
        {
          nome: "Pesquisa",
          url: urlCanonicoPesquisaSeo() ?? urlHash("#/pesquisa"),
        },
      ];
      const ctx = contextoSeoDeExtras(rota, extras);
      const rotuloRecorte = rotuloBreadcrumbPesquisaRecorte(ctx);
      if (rotuloRecorte) {
        itens.push({
          nome: rotuloRecorte,
          url: urlHash(hashPesquisaSeo(ctx)),
        });
      }
      return itens;
    }
    case "favoritos":
      return [inicio, { nome: "Favoritos", url: urlHash("#/favoritos") }];
    case "ranking": {
      const base: ItemBreadcrumb[] = [
        inicio,
        { nome: "Ranking", url: urlHash("#/ranking") },
      ];
      if (rota.uf) {
        base.push({
          nome: rota.uf.toUpperCase(),
          url: urlHash("#/ranking/" + rota.uf.toLowerCase()),
        });
      }
      const ctx = contextoSeoDeExtras(rota, extras);
      const rotuloRecorte = rotuloBreadcrumbRankingMmRecorte(ctx);
      const urlEstatica = urlCanonicoRankingMmSeo(rota.uf, ctx);
      if (!rota.uf && !rotuloRecorte && urlEstatica) {
        base[1] = { nome: "Ranking", url: urlEstatica };
      }
      if (rotuloRecorte) {
        base.push({
          nome: rotuloRecorte,
          url: urlEstatica ?? urlHash(hashRankingMmSeo(rota.uf, ctx)),
        });
      }
      return base;
    }
    case "ranking-municipios": {
      const ctx = contextoSeoDeExtras(rota, extras);
      const urlEstatica = urlCanonicoRankingTerritorioSeo("municipios", ctx);
      const rotuloRecorte = rotuloBreadcrumbRankingTerritorioRecorte(
        ctx,
        "municipios",
      );
      const itens: ItemBreadcrumb[] = [
        inicio,
        { nome: "Ranking", url: urlHash("#/ranking") },
        {
          nome: "Municípios",
          url:
            !rotuloRecorte && urlEstatica
              ? urlEstatica
              : urlHash("#/ranking/municipios"),
        },
      ];
      if (rotuloRecorte) {
        itens.push({
          nome: rotuloRecorte,
          url:
            urlEstatica ??
            urlHash(hashRankingTerritorioSeo("#/ranking/municipios", ctx)),
        });
      }
      return itens;
    }
    case "ranking-estados": {
      const ctx = contextoSeoDeExtras(rota, extras);
      const urlEstatica = urlCanonicoRankingTerritorioSeo("estados", ctx);
      const rotuloRecorte = rotuloBreadcrumbRankingTerritorioRecorte(
        ctx,
        "estados",
      );
      const itens: ItemBreadcrumb[] = [
        inicio,
        { nome: "Ranking", url: urlHash("#/ranking") },
        {
          nome: "Estados",
          url:
            !rotuloRecorte && urlEstatica
              ? urlEstatica
              : urlHash("#/ranking/estados"),
        },
      ];
      if (rotuloRecorte) {
        itens.push({
          nome: rotuloRecorte,
          url:
            urlEstatica ??
            urlHash(hashRankingTerritorioSeo("#/ranking/estados", ctx)),
        });
      }
      return itens;
    }
    case "comparar": {
      const rotulosAba: Record<string, string> = {
        cidades: "Cidades",
        estados: "Estados",
        regioes: "Regiões",
        marcas: "Marcas",
        modelos: "Modelos",
      };
      const itens: ItemBreadcrumb[] = [
        inicio,
        {
          nome: "Comparar",
          url: urlCanonicoCompararSeo() ?? urlHash("#/comparar"),
        },
      ];
      if (rota.aba !== "cidades") {
        itens.push({
          nome: rotulosAba[rota.aba] ?? rota.aba,
          url: urlHash("#/comparar/" + rota.aba),
        });
      }
      const ctx = contextoSeoDeExtras(rota, extras);
      if (rota.aba === "cidades") {
        const rotuloDuelo = rotuloBreadcrumbCompararCidadesDuelo(
          ctx.cidadesComparar,
        );
        if (rotuloDuelo) {
          const codigos = cidadesCompararSeoResolvidas(ctx.cidadesComparar).map(
            (c) => c.codigo,
          );
          itens.push({
            nome: rotuloDuelo,
            url: urlHash(hashCompararCidadesSeo(codigos)),
          });
        }
      } else {
        const aba = abaCompararSeoValida(rota.aba);
        if (aba) {
          const rotuloDuelo = rotuloBreadcrumbCompararDuelo(
            aba,
            ctx.itensComparar,
          );
          if (rotuloDuelo) {
            itens.push({
              nome: rotuloDuelo,
              url: urlHash(hashCompararSeo(aba, ctx.itensComparar)),
            });
          }
        }
      }
      return itens;
    }
    case "marca": {
      const nome = extras?.nomeMarca?.trim() || rotuloSlug(rota.marca);
      return [inicio, marcas, { nome, url: urlHash("#/marca/" + rota.marca) }];
    }
    case "modelo": {
      const nomeMarca = extras?.nomeMarca?.trim() || rotuloSlug(rota.marca);
      // Nunca expor "Sem modelo informado" na migalha.
      const nomeModelo =
        nomeModeloSeoSeguro(extras?.nomeModelo?.trim() || "", rota.modelo) ||
        "Modelo";
      return [
        inicio,
        marcas,
        { nome: nomeMarca, url: urlHash("#/marca/" + rota.marca) },
        {
          nome: nomeModelo,
          url: urlHash("#/modelo/" + rota.marca + "/" + rota.modelo),
        },
      ];
    }
    case "sobre":
      return [inicio, { nome: "Sobre", url: urlHash("#/sobre") }];
    default: {
      const _esgotado: never = rota;
      void _esgotado;
      return null;
    }
  }
}

/** Monta o objeto JSON-LD BreadcrumbList a partir dos itens. */
export function jsonLdBreadcrumb(itens: ItemBreadcrumb[]): {
  "@context": "https://schema.org";
  "@type": "BreadcrumbList";
  itemListElement: {
    "@type": "ListItem";
    position: number;
    name: string;
    item: string;
  }[];
} {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: itens.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.nome,
      item: it.url,
    })),
  };
}

/** Aceita só competência `YYYY-MM` (mês de referência da SENATRAN). */
export function temporalCoverageDeCompetencia(
  mes: string | null | undefined,
): string | null {
  if (!mes || !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return null;
  return mes;
}

export type WebSiteJsonLd = {
  "@type": "WebSite";
  name: string;
  url: string;
  description: string;
  inLanguage: "pt-BR";
  license: string;
  potentialAction: {
    "@type": "SearchAction";
    target: {
      "@type": "EntryPoint";
      urlTemplate: string;
    };
    "query-input": "required name=search_term_string";
  };
};

/**
 * Monta o WebSite Schema.org com SearchAction para `#/pesquisa?q=`.
 * Espelha o nó estático em `index.html` (`#jsonld-grafo`).
 */
export function montarWebSiteJsonLd(): WebSiteJsonLd {
  return {
    "@type": "WebSite",
    name: NOME_SITE,
    url: URL_CANONICA,
    description: DESCRICAO_PADRAO,
    inLanguage: "pt-BR",
    license: URL_LICENCA_GPL3,
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: URL_BUSCA_TEMPLATE,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export type DatasetJsonLd = {
  "@type": "Dataset";
  name: string;
  description: string;
  url: string;
  license: string;
  inLanguage: "pt-BR";
  isAccessibleForFree: true;
  spatialCoverage: {
    "@type": "Place";
    name: "Brasil";
    description: string;
    geo: { "@type": "GeoShape"; addressCountry: "BR" };
  };
  creator: {
    "@type": "Organization";
    name: string;
    alternateName: string;
  }[];
  publisher: {
    "@type": "Organization";
    name: string;
    url: string;
  };
  isBasedOn: {
    "@type": "CreativeWork";
    name: string;
    creator: { "@type": "Organization"; name: string };
  }[];
  variableMeasured: string[];
  temporalCoverage?: string;
};

/**
 * Monta o Dataset Schema.org (pt-BR).
 * Com `competencia` válida (`YYYY-MM` do `meta.json`), inclui `temporalCoverage`.
 */
export function montarDatasetJsonLd(opcoes?: {
  competencia?: string | null;
}): DatasetJsonLd {
  const dataset: DatasetJsonLd = {
    "@type": "Dataset",
    name: "Frota de veículos registrados no Brasil (SENATRAN) com população (IBGE)",
    description:
      "Dados agregados de veículos registrados por município brasileiro a partir de dados abertos da SENATRAN (Secretaria Nacional de Trânsito / Ministério dos Transportes) — frota por tipo e seis dimensões oficiais em planilhas separadas: cor, combustível, ano, potência, espécie e restrição — enriquecidos com estimativas populacionais do IBGE para indicadores per capita. Cobertura espacial: Brasil (5.570 municípios).",
    url: URL_CANONICA,
    license: URL_LICENCA_GPL3,
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
    spatialCoverage: {
      "@type": "Place",
      name: "Brasil",
      description: `${TOTAL_MUNICIPIOS_IBGE.toLocaleString("pt-BR")} municípios brasileiros (malha IBGE, incluindo o Distrito Federal e Fernando de Noronha)`,
      geo: {
        "@type": "GeoShape",
        addressCountry: "BR",
      },
    },
    creator: [
      {
        "@type": "Organization",
        name: "SENATRAN",
        alternateName:
          "Secretaria Nacional de Trânsito — Ministério dos Transportes",
      },
      {
        "@type": "Organization",
        name: "IBGE",
        alternateName: "Instituto Brasileiro de Geografia e Estatística",
      },
    ],
    publisher: {
      "@type": "Organization",
      name: NOME_SITE,
      url: URL_CANONICA,
    },
    isBasedOn: [
      {
        "@type": "CreativeWork",
        name: "Dados abertos de frota — SENATRAN / Ministério dos Transportes",
        creator: { "@type": "Organization", name: "SENATRAN" },
      },
      {
        "@type": "CreativeWork",
        name: "Estimativas da população — IBGE",
        creator: { "@type": "Organization", name: "IBGE" },
      },
    ],
    variableMeasured: [
      "Frota por município e tipo",
      "Cor",
      "Combustível",
      "Ano de fabricação e modelo",
      "Potência",
      "Espécie e eixos",
      "Restrição",
      "Marca e modelo (RENAVAM)",
      "População estimada (IBGE)",
    ],
  };
  const cobertura = temporalCoverageDeCompetencia(opcoes?.competencia);
  if (cobertura) dataset.temporalCoverage = cobertura;
  return dataset;
}

/** Perguntas objetivas da página `#/sobre` (origem, periodicidade, exclusivos, planilhas). */
export function perguntasFaqSobre(): ItemFaq[] {
  return [
    {
      pergunta: "De onde vêm os dados do Quantos Carros?",
      resposta:
        "A frota por município e tipo e as dimensões oficiais (cor, combustível, ano, potência, espécie, restrição, marca/modelo) vêm dos dados abertos da SENATRAN. A malha municipal e as estimativas populacionais vêm do IBGE.",
    },
    {
      pergunta: "Com que periodicidade os dados são atualizados?",
      resposta:
        "A competência da frota é mensal: o site usa o mês de referência publicado pela SENATRAN. A série histórica também segue arquivos mensais da mesma fonte.",
    },
    {
      pergunta:
        "Por que carros exclusivos e motos exclusivas ficam em abas separadas?",
      resposta:
        "Porque os totais de carros e de motos nunca são misturados. Cada aba, resumo, gráfico, CSV e cartão PNG trata um grupo por vez, sem somar os dois segmentos.",
    },
    {
      pergunta:
        "Por que as planilhas separadas da SENATRAN não são cruzadas artificialmente?",
      resposta:
        "A SENATRAN publica cada dimensão em planilhas separadas, sem microdado por veículo cruzado entre elas. Por isso a Pesquisa avançada e os painéis mostram o total oficial de cada critério lado a lado, sem inventar a interseção entre dimensões.",
    },
  ];
}

/** Monta o objeto JSON-LD FAQPage da rota `#/sobre`. */
export function jsonLdFaqSobre(): {
  "@context": "https://schema.org";
  "@type": "FAQPage";
  inLanguage: "pt-BR";
  mainEntity: {
    "@type": "Question";
    name: string;
    acceptedAnswer: { "@type": "Answer"; text: string };
  }[];
} {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "pt-BR",
    mainEntity: perguntasFaqSobre().map((item) => ({
      "@type": "Question",
      name: item.pergunta,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.resposta,
      },
    })),
  };
}

/**
 * WebPage Schema.org por rota (título/description/URL já sanitizados).
 * Complementa o `@graph` estático (WebApplication + Dataset) e o
 * BreadcrumbList dinâmico.
 */
export function jsonLdWebPage(meta: MetaSeo): {
  "@context": "https://schema.org";
  "@type": "WebPage";
  name: string;
  description: string;
  url: string;
  inLanguage: "pt-BR";
  isPartOf: { "@type": "WebSite"; name: string; url: string };
} {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: meta.titulo,
    description: meta.descricao,
    url: meta.url,
    inLanguage: "pt-BR",
    isPartOf: {
      "@type": "WebSite",
      name: NOME_SITE,
      url: URL_CANONICA,
    },
  };
}

type ScriptJsonLd = {
  type: string;
  id: string;
  textContent: string;
};

type DocMeta = {
  title?: string;
  querySelector(
    sel: string,
  ): { setAttribute(n: string, v: string): void; textContent?: string } | null;
  getElementById?(id: string): { textContent: string; remove(): void } | null;
  head?: {
    appendChild(el: ScriptJsonLd): unknown;
  };
  createElement?(tag: string): ScriptJsonLd;
};

/** `document` real — tipado à parte para não conflitar com mocks de teste. */
const docPadrao = (): DocMeta => document as unknown as DocMeta;

/**
 * Texto SEO utilizável: não vazio, sem `undefined`/`null` literais nem
 * caractere de substituição U+FFFD.
 */
export function textoSeoLimpo(valor: string): boolean {
  if (typeof valor !== "string") return false;
  const t = valor.trim();
  if (!t) return false;
  if (/\bundefined\b/i.test(t) || /\bnull\b/i.test(t)) return false;
  if (t.includes("\uFFFD")) return false;
  // Entrada genérica RENAVAM — nunca em título/description/breadcrumb SEO.
  if (/sem modelo informado/i.test(t)) return false;
  return true;
}

/** Valida título, descrição e URL de um `MetaSeo`. */
export function metaSeoValida(meta: MetaSeo): boolean {
  return (
    textoSeoLimpo(meta.titulo) &&
    textoSeoLimpo(meta.descricao) &&
    textoSeoLimpo(meta.url) &&
    meta.url.startsWith(URL_CANONICA)
  );
}

function setMeta(
  doc: DocMeta,
  seletor: string,
  atributo: string,
  valor: string,
): void {
  if (typeof doc.querySelector !== "function") return;
  doc.querySelector(seletor)?.setAttribute(atributo, valor);
}

function upsertScriptJsonLd(doc: DocMeta, id: string, dados: unknown): void {
  const json = JSON.stringify(dados);
  const existente =
    typeof doc.getElementById === "function" ? doc.getElementById(id) : null;
  if (existente) {
    existente.textContent = json;
    return;
  }
  if (
    typeof doc.createElement !== "function" ||
    !doc.head ||
    typeof doc.head.appendChild !== "function"
  ) {
    return;
  }
  const script = doc.createElement("script");
  script.type = "application/ld+json";
  script.id = id;
  script.textContent = json;
  doc.head.appendChild(script);
}

function removerScriptJsonLd(doc: DocMeta, id: string): void {
  if (typeof doc.getElementById !== "function") return;
  doc.getElementById(id)?.remove();
}

/**
 * Atualiza `document.title`, description, Open Graph, Twitter Card e canonical.
 * Sanitiza título/descrição (corte em limite de palavra, sem símbolos sobrando).
 * Páginas com título enriquecido (ex.: nome do município) podem chamar de novo
 * com um `MetaSeo` mais específico depois do carregamento dos dados.
 * Tags ausentes são ignoradas com segurança (não lança).
 */
export function aplicarMetaSeo(
  meta: MetaSeo,
  doc: DocMeta = docPadrao(),
): void {
  const titulo = sanitizarTituloSeo(meta.titulo);
  const descricao = sanitizarDescricaoSeo(
    meta.descricao,
    LIMITE_DESC_MAX_PADRAO,
  );
  doc.title = titulo;
  setMeta(doc, 'meta[name="description"]', "content", descricao);
  setMeta(doc, 'meta[property="og:title"]', "content", titulo);
  setMeta(doc, 'meta[property="og:description"]', "content", descricao);
  setMeta(doc, 'meta[property="og:url"]', "content", meta.url);
  setMeta(doc, 'meta[name="twitter:title"]', "content", titulo);
  setMeta(doc, 'meta[name="twitter:description"]', "content", descricao);
  setMeta(doc, 'link[rel="canonical"]', "href", meta.url);
}

/**
 * Injeta, atualiza ou remove o `<script type="application/ld+json" id="jsonld-breadcrumb">`.
 * Passar `null` (home) remove o script se existir.
 */
export function aplicarBreadcrumbJsonLd(
  itens: ItemBreadcrumb[] | null,
  doc: DocMeta = docPadrao(),
): void {
  if (!itens || itens.length === 0) {
    removerScriptJsonLd(doc, ID_JSONLD_BREADCRUMB);
    return;
  }
  upsertScriptJsonLd(doc, ID_JSONLD_BREADCRUMB, jsonLdBreadcrumb(itens));
}

/**
 * Atualiza `temporalCoverage` do Dataset no `@graph` estático (`#jsonld-grafo`).
 * Sem competência válida, remove o campo se existir.
 */
export function aplicarCompetenciaDataset(
  competencia: string | null | undefined,
  doc: DocMeta = docPadrao(),
): void {
  if (typeof doc.getElementById !== "function") return;
  const script = doc.getElementById(ID_JSONLD_GRAFO);
  if (!script?.textContent) return;

  let dados: {
    "@graph"?: { "@type"?: string; temporalCoverage?: string }[];
  };
  try {
    dados = JSON.parse(script.textContent) as typeof dados;
  } catch {
    return;
  }
  const dataset = dados["@graph"]?.find((n) => n["@type"] === "Dataset");
  if (!dataset) return;

  const cobertura = temporalCoverageDeCompetencia(competencia);
  if (cobertura) dataset.temporalCoverage = cobertura;
  else delete dataset.temporalCoverage;

  script.textContent = JSON.stringify(dados);
}

/**
 * Injeta ou remove o FAQPage JSON-LD.
 * Só a rota `#/sobre` mantém o bloco; ao sair, o script é removido.
 */
export function aplicarFaqJsonLd(
  ativo: boolean,
  doc: DocMeta = docPadrao(),
): void {
  if (!ativo) {
    removerScriptJsonLd(doc, ID_JSONLD_FAQ);
    return;
  }
  upsertScriptJsonLd(doc, ID_JSONLD_FAQ, jsonLdFaqSobre());
}

/**
 * Injeta/atualiza o WebPage JSON-LD da rota ativa (sempre presente).
 */
export function aplicarWebPageJsonLd(
  meta: MetaSeo,
  doc: DocMeta = docPadrao(),
): void {
  upsertScriptJsonLd(doc, ID_JSONLD_WEBPAGE, jsonLdWebPage(meta));
}

/**
 * Hash efetivo para derivar filtros SEO (`extras.hash` ou `location.hash`).
 * Em ambientes sem `location` (testes Node), devolve só o extra.
 */
function hashEfetivoSeo(extras?: Pick<ExtrasSeoRota, "hash">): string {
  const deExtra = extras?.hash?.trim() ?? "";
  if (deExtra) return deExtra;
  try {
    if (typeof location !== "undefined" && location.hash) {
      return location.hash;
    }
  } catch {
    /* ambiente sem `location` (testes Node) */
  }
  return "";
}

/** Aceita só os 5 slugs temáticos de `#/brasil/<tema>`. */
function temaBrasilValido(v: string | undefined): TemaBrasilSeo | null {
  if (
    v === "combustivel" ||
    v === "cores" ||
    v === "ano-fabricacao" ||
    v === "tipos-de-veiculos" ||
    v === "historico"
  ) {
    return v;
  }
  return null;
}

/** Aceita só os 8 slugs temáticos de estado/região. */
function temaEstadoRegiaoValido(
  v: string | undefined,
): TemaEstadoRegiaoSeo | null {
  if (
    v === "combustivel" ||
    v === "cores" ||
    v === "ano-fabricacao" ||
    v === "tipos-de-veiculos" ||
    v === "marcas" ||
    v === "modelos" ||
    v === "exclusivos" ||
    v === "historico"
  ) {
    return v;
  }
  return null;
}

/** Aceita só os 8 slugs temáticos de município. */
function temaMunicipioValido(v: string | undefined): TemaMunicipioSeo | null {
  if (
    v === "combustivel" ||
    v === "cores" ||
    v === "ano-fabricacao" ||
    v === "tipos-de-veiculos" ||
    v === "marcas" ||
    v === "modelos" ||
    v === "exclusivos" ||
    v === "historico"
  ) {
    return v;
  }
  return null;
}

/**
 * Monta o contexto de frases SEO a partir da rota + extras/hash.
 * Em `#/exclusivos`, `#/pesquisa`, `#/brasil/<tema>`, `#/estado/<uf>/<tema>`,
 * `#/regiao/<slug>/<tema>`, `#/municipio/<cod>/<tema>`, `#/ranking/municipios`,
 * `#/ranking/estados`, `#/ranking` (`?tipo=marcas|modelos`),
 * `#/comparar/{estados|regioes|marcas|modelos}` (`?itens=`) e
 * `#/comparar?cidades=` (nomes via `extras.cidadesComparar`), deriva
 * filtros de `extras.hash` (ou `location.hash`) para título/description/OG
 * do recorte.
 */
export function contextoSeoDeExtras(
  rota: Rota,
  extras?: ExtrasSeoRota,
): ContextoSeoMetadados {
  const grupo = grupoExclusivoParaRota(rota, extras);
  const ctx: ContextoSeoMetadados = {};
  if (grupo !== undefined) ctx.grupoExclusivo = grupo;

  if (rota.pagina === "brasil") {
    const temaExtra = temaBrasilValido(extras?.temaBrasil);
    if (temaExtra) {
      ctx.temaBrasil = temaExtra;
    } else {
      const tema = temaBrasilDoHash(hashEfetivoSeo(extras));
      if (tema) ctx.temaBrasil = tema;
    }
  }

  if (rota.pagina === "estado") {
    const temaExtra = temaEstadoRegiaoValido(extras?.temaEstadoRegiao);
    if (temaExtra) {
      ctx.temaEstadoRegiao = temaExtra;
    } else {
      const tema = temaEstadoDoHash(hashEfetivoSeo(extras));
      if (tema) ctx.temaEstadoRegiao = tema;
    }
    const nomeEstado = extras?.nomeEstado?.trim();
    if (nomeEstado) ctx.nomeEstado = nomeEstado;
    const ufExtra = extras?.uf?.trim().toUpperCase();
    if (ufExtra) ctx.uf = ufExtra;
    // ?indicador= da tabela de municípios (só hub, sem tema path).
    if (!ctx.temaEstadoRegiao) {
      const hashEstado = hashEfetivoSeo(extras);
      if (hashEstado) {
        const filtrosMun = filtrosMunicipiosEstadoDoHash(hashEstado);
        if (filtrosMun.indicadorMunicipiosEstado) {
          ctx.indicadorMunicipiosEstado = filtrosMun.indicadorMunicipiosEstado;
        }
        if (filtrosMun.tipoMunicipiosEstado) {
          ctx.tipoMunicipiosEstado = filtrosMun.tipoMunicipiosEstado;
        }
        if (filtrosMun.municipiosEstadoOrdemAsc) {
          ctx.municipiosEstadoOrdemAsc = true;
        }
        if (filtrosMun.municipiosEstadoOrdemDesc) {
          ctx.municipiosEstadoOrdemDesc = true;
        }
      }
    }
  }

  if (rota.pagina === "regiao") {
    const temaExtra = temaEstadoRegiaoValido(extras?.temaEstadoRegiao);
    if (temaExtra) {
      ctx.temaEstadoRegiao = temaExtra;
    } else {
      const tema = temaRegiaoDoHash(hashEfetivoSeo(extras));
      if (tema) ctx.temaEstadoRegiao = tema;
    }
  }

  if (rota.pagina === "municipio") {
    const temaExtra = temaMunicipioValido(extras?.temaMunicipio);
    if (temaExtra) {
      ctx.temaMunicipio = temaExtra;
    } else {
      const tema = temaMunicipioDoHash(hashEfetivoSeo(extras));
      if (tema) ctx.temaMunicipio = tema;
    }
    const rotulo = extras?.rotuloMunicipio?.trim();
    if (rotulo) {
      const nome = nomeMunicipioDeRotulo(rotulo);
      if (nome) ctx.nomeMunicipio = nome;
    }
    const ufExtra = extras?.uf?.trim().toUpperCase();
    if (ufExtra) {
      ctx.uf = ufExtra;
    } else if (rotulo) {
      const ufRotulo = ufDeRotuloMunicipio(rotulo);
      if (ufRotulo) ctx.uf = ufRotulo;
    }
  }

  if (rota.pagina === "exclusivos") {
    const hash = hashEfetivoSeo(extras);
    if (hash) {
      const filtros = filtrosExclusivosDoHash(hash);
      if (filtros.cidadeExclusivos)
        ctx.cidadeExclusivos = filtros.cidadeExclusivos;
      if (filtros.uf) ctx.uf = filtros.uf;
      if (filtros.regiaoExclusivos)
        ctx.regiaoExclusivos = filtros.regiaoExclusivos;
      if (filtros.marcaExclusivos)
        ctx.marcaExclusivos = filtros.marcaExclusivos;
    }
    const nomeMun = extras?.nomeMunicipioExclusivos?.trim();
    if (nomeMun) ctx.nomeMunicipio = nomeMun;
    // UF explícita dos extras (mapa) prevalece sobre a da query.
    const ufExtra = extras?.uf?.trim().toUpperCase();
    if (ufExtra) ctx.uf = ufExtra;
    const nomeReg = extras?.nomeRegiaoExclusivos?.trim();
    if (nomeReg) ctx.nomeRegiaoExclusivos = nomeReg;
    const nomeMarca = extras?.nomeMarca?.trim();
    if (nomeMarca) ctx.nomeMarca = nomeMarca;
  }

  if (rota.pagina === "pesquisa") {
    const hash = hashEfetivoSeo(extras);
    if (hash) {
      const filtros = filtrosPesquisaDoHash(hash);
      if (filtros.consultaPesquisa)
        ctx.consultaPesquisa = filtros.consultaPesquisa;
      if (filtros.marcaPesquisa) ctx.marcaPesquisa = filtros.marcaPesquisa;
      if (filtros.modeloPesquisa) ctx.modeloPesquisa = filtros.modeloPesquisa;
      if (filtros.tipoPesquisa) ctx.tipoPesquisa = filtros.tipoPesquisa;
      if (filtros.localPesquisa) ctx.localPesquisa = filtros.localPesquisa;
    }
    // Extras explícitos (página com nomes reais) prevalecem sobre a query.
    const consultaExtra = extras?.consultaPesquisa?.trim();
    if (consultaExtra) ctx.consultaPesquisa = consultaExtra;
    const nomeMarca = extras?.nomeMarca?.trim();
    if (nomeMarca) ctx.nomeMarca = nomeMarca;
    const nomeModelo = extras?.nomeModelo?.trim();
    if (nomeModelo) ctx.nomeModelo = nomeModelo;
    const nomeMun = extras?.nomeMunicipioExclusivos?.trim();
    if (nomeMun) ctx.nomeMunicipio = nomeMun;
    const ufExtra = extras?.uf?.trim().toUpperCase();
    if (ufExtra) ctx.uf = ufExtra;
    const nomeEstado = extras?.nomeEstado?.trim();
    if (nomeEstado) ctx.nomeEstado = nomeEstado;
    const nomeReg = extras?.nomeRegiaoExclusivos?.trim();
    if (nomeReg) ctx.nomeRegiaoExclusivos = nomeReg;
  }

  if (
    rota.pagina === "ranking-municipios" ||
    rota.pagina === "ranking-estados"
  ) {
    const hash = hashEfetivoSeo(extras);
    if (hash) {
      const filtros = filtrosRankingDoHash(hash);
      if (filtros.indicadorRanking)
        ctx.indicadorRanking = filtros.indicadorRanking;
      if (filtros.tipoRanking) ctx.tipoRanking = filtros.tipoRanking;
      if (filtros.rankingFiltroExtra) ctx.rankingFiltroExtra = true;
      if (filtros.rankingOrdemAsc) ctx.rankingOrdemAsc = true;
      if (filtros.rankingOrdemDesc) ctx.rankingOrdemDesc = true;
      if (filtros.porteRanking) ctx.porteRanking = filtros.porteRanking;
      if (filtros.regiaoRanking) ctx.regiaoRanking = filtros.regiaoRanking;
      if (filtros.uf && !ctx.uf) ctx.uf = filtros.uf;
    }
  }

  if (rota.pagina === "ranking") {
    const hash = hashEfetivoSeo(extras);
    if (hash) {
      const filtros = filtrosRankingMmDoHash(hash);
      if (filtros.tipoRankingMm) ctx.tipoRankingMm = filtros.tipoRankingMm;
      if (filtros.comModeloRankingMm) ctx.comModeloRankingMm = true;
      if (filtros.exclusivasRankingMm)
        ctx.exclusivasRankingMm = filtros.exclusivasRankingMm;
      if (filtros.rankingFiltroExtra) ctx.rankingFiltroExtra = true;
    }
  }

  if (rota.pagina === "comparar" && abaCompararSeoValida(rota.aba)) {
    const hash = hashEfetivoSeo(extras);
    if (hash) {
      const filtros = itensCompararDoHash(hash);
      if (filtros.itensComparar?.length) {
        ctx.itensComparar = filtros.itensComparar;
      }
    } else if (rota.itens.length) {
      const aba = abaCompararSeoValida(rota.aba)!;
      const itens = itensCompararSeoValidos(aba, rota.itens);
      if (itens.length) ctx.itensComparar = itens;
    }
  }

  if (rota.pagina === "comparar" && rota.aba === "cidades") {
    const resolvidas = cidadesCompararSeoResolvidas(extras?.cidadesComparar);
    if (resolvidas.length) {
      ctx.cidadesComparar = resolvidas;
    }
  }

  return ctx;
}

/** Aplica os metadados e o JSON-LD derivados da rota ativa. */
export function atualizarMetaPorRota(
  rota: Rota,
  doc: DocMeta = docPadrao(),
  extras?: ExtrasSeoRota,
): void {
  const grupo = grupoExclusivoParaRota(rota, extras);
  const ctx = contextoSeoDeExtras(rota, extras);
  const hash = hashEfetivoSeo(extras);
  const meta = metaPorRota(rota, ctx);
  aplicarMetaSeo(meta, doc);
  aplicarWebPageJsonLd(meta, doc);
  aplicarBreadcrumbJsonLd(
    breadcrumbPorRota(rota, {
      ...extras,
      hash: hash || extras?.hash,
      grupoExclusivo: grupo ?? extras?.grupoExclusivo,
      temaBrasil: ctx.temaBrasil ?? extras?.temaBrasil,
      temaEstadoRegiao: ctx.temaEstadoRegiao ?? extras?.temaEstadoRegiao,
      nomeEstado: ctx.nomeEstado ?? extras?.nomeEstado,
      temaMunicipio: ctx.temaMunicipio ?? extras?.temaMunicipio,
    }),
    doc,
  );
  aplicarFaqJsonLd(rota.pagina === "sobre", doc);
}
