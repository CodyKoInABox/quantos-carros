/**
 * Frases SEO naturais (pt-BR) alinhadas a buscas reais:
 * "quantos carros tem em…", "quantas Ferraris…", "frota de veículos em…".
 * Funções puras — sem DOM. Números só entram quando o chamador passa totais reais.
 */

import type { Rota } from "./rotas";
import {
  extrairTemaBrasil,
  extrairTemaEstado,
  extrairTemaMunicipio,
  extrairTemaRegiao,
  slugNome,
} from "./rotas";
import { NOME_SITE } from "./titulos";

/** URL canônica (espelha `seo-meta` / `index.html`). */
export const URL_SITE = "https://codykoinabox.github.io/quantos-carros/";

/**
 * Limite SERP de `document.title` — espelha `LIMITE_TITULO_SEO` em
 * `seo-meta` (constante local para evitar import circular).
 */
const LIMITE_TITULO_BUSCA = 65;

/**
 * Limite SERP de meta description — espelha `LIMITE_DESC_MAX` em
 * `seo-meta` (constante local para evitar import circular).
 */
const LIMITE_DESC_BUSCA = 155;

/**
 * Preposições/artigos/conjunções que não devem fechar um nome encurtado
 * nem o fim de uma description truncada.
 * (Alinhado à limpeza de `sanitizarTituloSeo` / `sanitizarDescricaoSeo`.)
 */
const PALAVRAS_NOME_SOLTAS = new Set([
  "de",
  "da",
  "do",
  "dos",
  "das",
  "em",
  "e",
  "com",
  "para",
  "por",
  "na",
  "no",
  "nas",
  "nos",
  "a",
  "o",
  "as",
  "os",
]);

/**
 * Título estático da home (crawlers / `index.html`), intenção de busca.
 * Mantido ≤65 chars (limite SERP / `LIMITE_TITULO_SEO`) e com sufixo
 * ` – Quantos Carros` para o anúncio a11y remover o nome do site.
 */
export const TITULO_HOME_BUSCA =
  "Quantos carros tem no Brasil? Frota por cidade – Quantos Carros";

/**
 * Descrição padrão (≤160) com palavras de busca natural + features indexáveis.
 * Espelhada em `index.html` e em `DESCRICAO_PADRAO` de `seo-meta`.
 */
export const DESCRICAO_HOME_BUSCA =
  "Quantos carros tem no Brasil? Frota por cidade, estado e marca com dados SENATRAN e IBGE. Pesquisa, carros e motos exclusivos, rankings e duelos.";

/** Marcas femininas frequentes em buscas ("quantas Ferraris…"). */
const MARCAS_FEMININAS = new Set([
  "ferrari",
  "porsche",
  "lamborghini",
  "maserati",
  "bmw",
  "audi",
  "mercedes-benz",
  "mercedes",
  "toyota",
  "honda",
  "yamaha",
  "ducati",
  "harley-davidson",
  "triumph",
]);

/** Nomes das regiões IBGE. */
const NOMES_REGIAO: Record<string, string> = {
  norte: "Norte",
  nordeste: "Nordeste",
  sudeste: "Sudeste",
  sul: "Sul",
  "centro-oeste": "Centro-Oeste",
};

/** Aba ativa em `#/exclusivos` — carros e motos nunca se misturam. */
export type GrupoExclusivoSeo = "carros" | "motos";

/** Máximo de caracteres da consulta `?q=` refletida no título/description. */
const LIMITE_CONSULTA_PESQUISA_SEO = 80;

export type ContextoSeoMetadados = {
  /** Nome do município (quando já carregado). */
  nomeMunicipio?: string;
  /** UF do município ou do estado. */
  uf?: string;
  /** Total real de veículos (SENATRAN) — nunca inventar. */
  totalVeiculos?: number;
  /** Nome de exibição da marca. */
  nomeMarca?: string;
  /** Nome de exibição do modelo. */
  nomeModelo?: string;
  /**
   * Grupo da aba em `#/exclusivos`.
   * Sem valor: assume carros (aba padrão). Motos só com `motos` explícito.
   */
  grupoExclusivo?: GrupoExclusivoSeo;
  /**
   * Valor bruto de `?cidade=` em `#/exclusivos` (código IBGE ou nome).
   * O nome resolvido (mapa de municípios) vai em `nomeMunicipio` quando houver.
   */
  cidadeExclusivos?: string;
  /**
   * Slug de `?regiao=` em `#/exclusivos` (`sul`, `sudeste`, …).
   * O nome de exibição pode vir em `nomeRegiaoExclusivos`.
   */
  regiaoExclusivos?: string;
  /** Nome legível da região (ex.: `"Sul"`) quando já resolvido. */
  nomeRegiaoExclusivos?: string;
  /**
   * Slug de `?marca=` em `#/exclusivos` (ex.: `"ferrari"`).
   * O nome de exibição pode vir em `nomeMarca`.
   */
  marcaExclusivos?: string;
  /**
   * Texto de `?q=` em `#/pesquisa` (já decodificado).
   * Quando presente e não vazio, tem prioridade sobre filtros estruturados
   * (`marca` / `modelo` / `tipo` / `local`) no título e na description.
   */
  consultaPesquisa?: string;
  /**
   * Slug de `?marca=` em `#/pesquisa` (ex.: `"ferrari"`).
   * O nome de exibição pode vir em `nomeMarca`.
   */
  marcaPesquisa?: string;
  /**
   * Slug de `?modelo=` em `#/pesquisa` (requer marca).
   * Nunca `"sem-modelo-informado"` — omitido do título/description/canonical.
   * O nome de exibição pode vir em `nomeModelo`.
   */
  modeloPesquisa?: string;
  /**
   * Slug SENATRAN de `?tipo=` em `#/pesquisa` (`caminhao`, `motocicleta`, …).
   * Ausente/`total`/desconhecido = sem filtro de tipo.
   */
  tipoPesquisa?: string;
  /**
   * Valor canônico de `?local=` (`uf:sp`, `municipio:3550308`, `regiao:sul`).
   * Nomes resolvidos: `nomeMunicipio` / `uf` / `nomeEstado` /
   * `nomeRegiaoExclusivos`.
   */
  localPesquisa?: string;
  /**
   * Slug temático de `#/brasil/<tema>` (espelha `/brasil/<tema>/` estático).
   * Sem valor: painel genérico `#/brasil`.
   */
  temaBrasil?: TemaBrasilSeo;
  /**
   * Slug temático de `#/estado/<uf>/<tema>` ou `#/regiao/<slug>/<tema>`
   * (espelha `/estado/<uf>/<tema>/` e `/regiao/<slug>/<tema>/` estáticos).
   * Sem valor: painel genérico do estado/região.
   */
  temaEstadoRegiao?: TemaEstadoRegiaoSeo;
  /** Nome de exibição do estado (opcional; senão usa o mapa IBGE da UF). */
  nomeEstado?: string;
  /**
   * Slug temático de `#/municipio/<cod>/<tema>`.
   * Sem valor: ficha genérica do município. Sem página estática por tema —
   * a canonical aponta para `/cidade/<slug>/`.
   */
  temaMunicipio?: TemaMunicipioSeo;
  /**
   * Indicador de `#/ranking/municipios` ou `#/ranking/estados`
   * (`?indicador=`). Só valores reais da SPA; ausente/`total` = padrão.
   */
  indicadorRanking?: IndicadorRankingSeo;
  /**
   * Slug `?tipo=` SENATRAN em rankings territoriais (`automovel`,
   * `caminhao`, …). Ausente/`total` = frota total.
   */
  tipoRanking?: string;
  /**
   * Aba de `#/ranking` / `#/ranking/:uf` (`?tipo=marcas|modelos` em
   * `ranking-mm.ts`). Ausente = hub marcas+modelos.
   */
  tipoRankingMm?: TipoRankingMmSeo;
  /**
   * `?com_modelo=1` na aba modelos do ranking MM (ignora “Sem modelo
   * informado”). Só faz sentido com `tipoRankingMm === "modelos"`.
   */
  comModeloRankingMm?: boolean;
  /**
   * `?exclusivas=carros|1` / `?exclusivas=motos` em `#/ranking`
   * (espelha `lerFiltroExclusivasMM`). Sem outros recortes:
   * - `tipo=marcas` → `/rankings/marcas-carros-exclusivos/` ou
   *   `/rankings/marcas-motos-exclusivas/`
   * - `tipo=modelos` (± `com_modelo=1`) →
   *   `/rankings/modelos-carros-exclusivos/` ou
   *   `/rankings/modelos-motos-exclusivas/`
   * Carros ≠ motos.
   */
  exclusivasRankingMm?: "carros" | "motos";
  /**
   * Há filtro de recorte além de indicador/tipo/aba mapeável a
   * `/rankings/<slug>/` (`uf`, `regiao`, `q`, `ord`, …).
   * Quando true, canonical permanece hash SPA.
   * Exceções que NÃO bloqueiam sozinhas:
   * - `ord=valor-asc` / `ordem=asc` → `rankingOrdemAsc` (frota total
   *   crescente → `*-menos-carros`; `idade-media` → frota mais nova)
   * - `ord=valor-desc` / `ordem=desc` com `indicador=idade-media` →
   *   `rankingOrdemDesc` (estados → `/rankings/estados-frota-mais-antiga/`)
   * - `exclusivas=carros|1|motos` → `exclusivasRankingMm` (marcas/
   *   modelos exclusivos → `/rankings/marcas-carros-exclusivos/` /
   *   `/rankings/marcas-motos-exclusivas/` /
   *   `/rankings/modelos-carros-exclusivos/` /
   *   `/rankings/modelos-motos-exclusivas/`)
   */
  rankingFiltroExtra?: boolean;
  /**
   * `#/ranking/municipios|estados?ord=valor-asc` (canônico) ou
   * `?ordem=asc` (legado) — frota total em ordem crescente, sem
   * outros recortes. Mapeia para `/rankings/cidades-menos-carros/`
   * ou `/rankings/estados-menos-carros/` quando não há
   * `tipo`/`indicador` reais nem `rankingFiltroExtra`.
   * Também personaliza `<title>` / description (“menos” / “menor”).
   */
  rankingOrdemAsc?: boolean;
  /**
   * `#/ranking/estados?indicador=idade-media&ord=valor-desc` (canônico)
   * ou `?ordem=desc` (legado) — idade média em ordem decrescente
   * (frota mais antiga primeiro), sem outros recortes. Mapeia para
   * `/rankings/estados-frota-mais-antiga/`. Também personaliza
   * `<title>` / description (“frota mais antiga”).
   */
  rankingOrdemDesc?: boolean;
  /**
   * Slug `?porte=` em `#/ranking/municipios` (`ate-20k`, `20k-100k`,
   * `100k-500k`, `acima-500k` — espelho de `FAIXAS_PORTE` /
   * `PorteMunicipio` em `ranking-porte.ts`). Inválido/ausente = sem recorte.
   * Só municípios; estados ignoram.
   */
  porteRanking?: PorteRankingSeo;
  /**
   * Slug `?regiao=` em rankings territoriais (`sul`, `sudeste`, …).
   * Nome de exibição pode vir em `nomeRegiaoExclusivos`.
   */
  regiaoRanking?: string;
  /**
   * Itens de duelo em `#/comparar/estados|regioes|marcas|modelos?itens=`.
   * Só valores já sanitizados pela SPA (≥2 para personalizar título).
   */
  itensComparar?: string[];
  /**
   * Cidades de duelo em `#/comparar?cidades=` (códigos IBGE + nomes/UFs
   * já resolvidos da base). Sem nomes reais → hub (nunca inventar).
   */
  cidadesComparar?: CidadeCompararSeo[];
  /**
   * Indicador da tabela de municípios em `#/estado/<UF>?indicador=`
   * (`idade-media` | `eletricos-pct` | `diesel-pct` | `flex-pct` |
   * `gasolina-pct` | `tipo-pct`). Só na página do estado (sem tema
   * path); ausente = hub de frota total. Canonical permanece
   * `/estado/<uf>/`. `tipo-pct` exige `tipoMunicipiosEstado`.
   */
  indicadorMunicipiosEstado?: IndicadorMunicipiosEstadoSeo;
  /**
   * Slug `?tipo=` SENATRAN em `#/estado/<UF>?tipo=&indicador=tipo-pct`
   * (`automovel`, `motocicleta`, …). Ausente/`total` → sem tipo-pct.
   */
  tipoMunicipiosEstado?: string;
  /**
   * `#/estado/<UF>?indicador=…&ord=valor-asc` — menores primeiro
   * (idade-media → frota mais nova; eletricos-pct / diesel-pct /
   * flex-pct / gasolina-pct / tipo-pct → menor %). Padrão SPA sem
   * `ord` = `valor` desc (frota mais antiga / maior %).
   */
  municipiosEstadoOrdemAsc?: boolean;
  /**
   * `#/estado/<UF>?indicador=…&ord=valor-desc` explícito — mesmos
   * critérios do padrão (desc). Reflete `ord` no hash SEO do CTA.
   */
  municipiosEstadoOrdemDesc?: boolean;
};

/** Município resolvido para SEO de `#/comparar?cidades=`. */
export type CidadeCompararSeo = {
  codigo: string;
  nome: string;
  uf: string;
};

export type FrasesSeo = {
  titulo: string;
  descricao: string;
  /** Hash canônico da rota (`#/…`). */
  hash: string;
  /**
   * URL canônica absoluta (path estático). Quando ausente, deriva de
   * `URL_SITE + hash` (SPA). Hubs `#/brasil`, `#/estado/<uf>`,
   * `#/regiao/<slug>`, `#/pesquisa` e `#/comparar` apontam para
   * `/brasil/`, `/estado/<uf>/`, `/regiao/<slug>/`, `/pesquisa/` e
   * `/comparar/`. Temas `#/brasil/<tema>` apontam para `/brasil/<tema>/`.
   */
  url?: string;
  /** Alias de `titulo` para Open Graph. */
  ogTitle: string;
  /** Alias de `descricao` para Open Graph. */
  ogDescription: string;
};

/**
 * Slugs temáticos de `#/brasil/<tema>`.
 * Espelham `/brasil/<tema>/` (SEO estático / `PAGINAS_BRASIL_TEMATICAS`),
 * inclusive `historico` → `/brasil/historico/`.
 */
export type TemaBrasilSeo =
  | "combustivel"
  | "cores"
  | "ano-fabricacao"
  | "tipos-de-veiculos"
  | "historico";

/**
 * Slugs temáticos de estado/região ↔ paths estáticos
 * `/estado/<uf>/<tema>/` e `/regiao/<slug>/<tema>/`.
 * Inclui os temas nacionais + `marcas`, `modelos`, `historico` (HTML
 * estático) e `exclusivos` (canonical → `/exclusivos/carros/…`).
 */
export type TemaEstadoRegiaoSeo =
  TemaBrasilSeo | "marcas" | "modelos" | "exclusivos";

/**
 * Slugs temáticos de `#/municipio/<cod>/<tema>` (8 seções da ficha municipal).
 * Sem HTML estático por tema — canonical permanece `/cidade/<slug>/`.
 */
export type TemaMunicipioSeo = TemaEstadoRegiaoSeo;

/** Ordem estável dos 5 temas nacionais (sitemap / testes). */
export const TEMAS_BRASIL_SEO: readonly TemaBrasilSeo[] = [
  "combustivel",
  "cores",
  "ano-fabricacao",
  "tipos-de-veiculos",
  "historico",
] as const;

/**
 * Copy SEO dos temas nacionais — sem inventar totais (números só no estático
 * com `dim/nacional.json`). Títulos cabem em ≤65 com ` – Quantos Carros`.
 */
const META_TEMA_BRASIL: Record<
  TemaBrasilSeo,
  { breadcrumb: string; titulo: string; descricao: string }
> = {
  combustivel: {
    breadcrumb: "Combustível",
    titulo: "Frota por combustível no Brasil",
    descricao:
      "Frota por combustível no Brasil: elétricos, híbridos, flex, gasolina e diesel segundo a distribuição oficial da SENATRAN.",
  },
  cores: {
    breadcrumb: "Cores",
    titulo: "Qual a cor de carro mais comum no Brasil",
    descricao:
      "Qual a cor de carro mais comum no Brasil? Distribuição oficial da frota por cor segundo dados abertos da SENATRAN (dimensão cor / c_cor).",
  },
  "ano-fabricacao": {
    breadcrumb: "Ano de fabricação",
    titulo: "Idade da frota por ano de fabricação",
    descricao:
      "Idade da frota no Brasil por ano de fabricação: distribuição oficial SENATRAN por faixa de ano da frota de veículos registrados.",
  },
  "tipos-de-veiculos": {
    breadcrumb: "Tipos de veículo",
    titulo: "Frota do Brasil por tipo de veículo",
    descricao:
      "Frota do Brasil por tipo de veículo: automóveis, motos, caminhões e demais categorias oficiais da SENATRAN com a composição nacional.",
  },
  historico: {
    breadcrumb: "Histórico",
    titulo: "Evolução da frota de veículos no Brasil",
    descricao:
      "Histórico de carros no Brasil: evolução mensal da frota registrada segundo dados oficiais da SENATRAN ao longo do tempo.",
  },
};

/** Rótulo da migalha do tema (`Combustível`, `Cores`, …). */
export function rotuloBreadcrumbBrasilTema(tema: TemaBrasilSeo): string {
  return META_TEMA_BRASIL[tema].breadcrumb;
}

/** Extrai o slug temático de `#/brasil/<tema>` (ignora query; null se hub). */
export function temaBrasilDoHash(hash: string): TemaBrasilSeo | null {
  return extrairTemaBrasil(hash);
}

/** Hash canônico SPA: `#/brasil` ou `#/brasil/<tema>`. */
export function hashBrasilTema(tema?: TemaBrasilSeo | null): string {
  return tema ? `#/brasil/${tema}` : "#/brasil";
}

/**
 * URL canônica do hub Brasil (espelha `/brasil/` estático).
 * Ex.: `https://…/quantos-carros/brasil/`.
 */
export function urlCanonicoBrasil(): string {
  return `${URL_SITE}brasil/`;
}

/**
 * URL canônica path do tema (espelha o HTML estático em `/brasil/<tema>/`).
 * Ex.: `https://…/quantos-carros/brasil/combustivel/`,
 * `https://…/quantos-carros/brasil/historico/`.
 */
export function urlCanonicoBrasilTema(tema: TemaBrasilSeo): string {
  return `${URL_SITE}brasil/${tema}/`;
}

/** Ordem estável dos 8 temas de estado/região (testes / cobertura). */
export const TEMAS_ESTADO_REGIAO_SEO: readonly TemaEstadoRegiaoSeo[] = [
  "combustivel",
  "cores",
  "ano-fabricacao",
  "tipos-de-veiculos",
  "marcas",
  "modelos",
  "exclusivos",
  "historico",
] as const;

/**
 * Nomes oficiais das 27 UFs (IBGE) — para títulos locativos naturais
 * (`em São Paulo`, `no Rio de Janeiro`, `na Bahia`).
 */
const NOMES_UF: Record<string, string> = {
  AC: "Acre",
  AL: "Alagoas",
  AM: "Amazonas",
  AP: "Amapá",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MG: "Minas Gerais",
  MS: "Mato Grosso do Sul",
  MT: "Mato Grosso",
  PA: "Pará",
  PB: "Paraíba",
  PE: "Pernambuco",
  PI: "Piauí",
  PR: "Paraná",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RO: "Rondônia",
  RR: "Roraima",
  RS: "Rio Grande do Sul",
  SC: "Santa Catarina",
  SE: "Sergipe",
  SP: "São Paulo",
  TO: "Tocantins",
};

/**
 * UFs com artigo feminino em pt-BR locativo (`na BA`, `na Bahia`).
 * Espelho de `preposicaoEmUf` em `scripts/gerar-seo-estatico.mjs`.
 */
const UFS_LOCATIVO_NA = new Set(["BA", "PB"]);

/**
 * UFs com artigo masculino em pt-BR locativo (`no RJ`, `no Paraná`).
 * Espelho de `preposicaoEmUf` em `scripts/gerar-seo-estatico.mjs`.
 */
const UFS_LOCATIVO_NO = new Set([
  "AC",
  "AP",
  "AM",
  "CE",
  "DF",
  "ES",
  "MA",
  "MT",
  "MS",
  "PA",
  "PR",
  "PI",
  "RJ",
  "RN",
  "RS",
  "TO",
]);

/**
 * Preposição locativa da UF: `"em"` | `"no"` | `"na"`.
 * Ex.: SP → `"em"`, RJ → `"no"`, BA → `"na"`. Desconhecida → `"em"`.
 * Espelho de `preposicaoEmUf` em `scripts/gerar-seo-estatico.mjs`.
 */
export function preposicaoEmUfSeo(uf: string): "em" | "no" | "na" {
  const u = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (UFS_LOCATIVO_NA.has(u)) return "na";
  if (UFS_LOCATIVO_NO.has(u)) return "no";
  return "em";
}

/**
 * Frase locativa com sigla da UF: `"em SP"`, `"no RJ"`, `"na BA"`.
 * UF vazia → `"no Brasil"`.
 * Espelho de `locativoUf` em `scripts/gerar-seo-estatico.mjs`.
 */
export function locativoUfSeo(uf: string): string {
  const u = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (!u) return "no Brasil";
  return `${preposicaoEmUfSeo(u)} ${u}`;
}

/**
 * Frase locativa com nome do estado: `"em São Paulo"`, `"no Rio de Janeiro"`,
 * `"na Bahia"`. Sem nome → {@link locativoUfSeo}.
 * Espelho de `locativoEstado` em `scripts/gerar-seo-estatico.mjs`.
 */
export function locativoEstadoSeo(nome: string, uf: string): string {
  const n = String(nome ?? "").trim();
  if (!n) return locativoUfSeo(uf);
  return `${preposicaoEmUfSeo(uf)} ${n}`;
}

/** Frase locativa da região IBGE: `"no Sudeste"`, `"no Nordeste"`, …. */
export function locativoRegiaoSeo(nomeOuSlug: string): string {
  const bruto = String(nomeOuSlug ?? "").trim();
  if (!bruto) return "no Brasil";
  const slug = bruto.toLowerCase();
  const nome = NOMES_REGIAO[slug] ?? bruto;
  return `no ${nome}`;
}

/** Nome de exibição da UF (mapa IBGE); vazio se desconhecida. */
export function nomeUfSeo(uf: string): string {
  return NOMES_UF[uf.trim().toUpperCase()] ?? "";
}

/** Nome de exibição da região IBGE a partir do slug. */
export function nomeRegiaoSeo(slug: string): string {
  const s = slug.trim().toLowerCase();
  return NOMES_REGIAO[s] ?? rotuloSlugSeo(s);
}

/**
 * Copy SEO dos temas de estado/região — sem inventar totais.
 * `locativo` já vem com preposição (`em São Paulo`, `no Sudeste`).
 */
function metaTemaEstadoRegiao(
  tema: TemaEstadoRegiaoSeo,
  locativo: string,
): { breadcrumb: string; titulos: string[]; descricao: string } {
  switch (tema) {
    case "combustivel":
      return {
        breadcrumb: "Combustível",
        titulos: [
          `Frota por combustível ${locativo}`,
          `Combustível ${locativo}`,
        ],
        descricao:
          `Frota por combustível ${locativo}: elétricos, híbridos, flex, gasolina e diesel ` +
          `segundo a distribuição oficial da SENATRAN.`,
      };
    case "cores":
      return {
        breadcrumb: "Cores",
        titulos: [
          `Qual a cor de carro mais comum ${locativo}`,
          `Cores da frota ${locativo}`,
        ],
        descricao:
          `Qual a cor de carro mais comum ${locativo}? Distribuição oficial da frota por cor ` +
          `segundo dados abertos da SENATRAN (dimensão cor / c_cor).`,
      };
    case "ano-fabricacao":
      return {
        breadcrumb: "Ano de fabricação",
        titulos: [
          `Idade da frota por ano de fabricação ${locativo}`,
          `Ano de fabricação ${locativo}`,
          `Idade da frota ${locativo}`,
        ],
        descricao:
          `Idade da frota ${locativo} por ano de fabricação: distribuição oficial da SENATRAN ` +
          `por faixa de ano da frota de veículos.`,
      };
    case "tipos-de-veiculos":
      return {
        breadcrumb: "Tipos de veículo",
        titulos: [
          `Frota por tipo de veículo ${locativo}`,
          `Tipos de veículo ${locativo}`,
        ],
        descricao:
          `Frota por tipo de veículo ${locativo}: automóveis, motos, caminhões e demais tipos ` +
          `oficiais da SENATRAN com a composição local.`,
      };
    case "marcas":
      return {
        breadcrumb: "Marcas",
        titulos: [`Marcas mais registradas ${locativo}`, `Marcas ${locativo}`],
        descricao:
          `Marcas de veículos mais registradas ${locativo}: ranking oficial da SENATRAN ` +
          `por marca e modelo na frota local registrada.`,
      };
    case "modelos":
      return {
        breadcrumb: "Modelos",
        titulos: [
          `Modelos mais registrados ${locativo}`,
          `Modelos ${locativo}`,
        ],
        descricao:
          `Modelos de veículos mais registrados ${locativo}: ranking oficial SENATRAN ` +
          `(marca/modelo RENAVAM), sem entradas genéricas no ranking.`,
      };
    case "exclusivos":
      return {
        breadcrumb: "Exclusivos",
        titulos: [
          `Veículos exclusivos ${locativo}`,
          `Carros exclusivos ${locativo}`,
          `Exclusivos ${locativo}`,
        ],
        descricao:
          `Carros e motos exclusivos ${locativo}: marcas e modelos raros segundo dados ` +
          `oficiais da SENATRAN na frota local registrada.`,
      };
    case "historico":
      return {
        breadcrumb: "Histórico",
        titulos: [
          `Evolução da frota ${locativo}`,
          `Histórico da frota ${locativo}`,
          `Histórico ${locativo}`,
        ],
        descricao:
          `Evolução mensal da frota ${locativo}: histórico oficial da SENATRAN com a frota ` +
          `de veículos registrada ao longo do tempo.`,
      };
  }
}

/** Rótulo da migalha do tema de estado/região. */
export function rotuloBreadcrumbEstadoRegiaoTema(
  tema: TemaEstadoRegiaoSeo,
): string {
  return metaTemaEstadoRegiao(tema, "no Brasil").breadcrumb;
}

/** Extrai o slug temático de `#/estado/<uf>/<tema>` (ignora query; null se hub). */
export function temaEstadoDoHash(hash: string): TemaEstadoRegiaoSeo | null {
  return extrairTemaEstado(hash);
}

/** Extrai o slug temático de `#/regiao/<slug>/<tema>` (ignora query; null se hub). */
export function temaRegiaoDoHash(hash: string): TemaEstadoRegiaoSeo | null {
  return extrairTemaRegiao(hash);
}

/** Hash canônico SPA: `#/estado/<UF>` ou `#/estado/<UF>/<tema>`. */
export function hashEstadoTema(
  uf: string,
  tema?: TemaEstadoRegiaoSeo | null,
): string {
  const u = uf.trim().toUpperCase();
  return tema ? `#/estado/${u}/${tema}` : `#/estado/${u}`;
}

/** Hash canônico SPA: `#/regiao/<slug>` ou `#/regiao/<slug>/<tema>`. */
export function hashRegiaoTema(
  slug: string,
  tema?: TemaEstadoRegiaoSeo | null,
): string {
  const s = slug.trim().toLowerCase();
  return tema ? `#/regiao/${s}/${tema}` : `#/regiao/${s}`;
}

/**
 * URL canônica do hub de estado (UF válida das 27; path em minúsculas).
 * Ex.: `https://…/quantos-carros/estado/sp/`.
 * UF desconhecida → `undefined` (canonical permanece hash SPA).
 */
export function urlCanonicoEstado(uf: string): string | undefined {
  const u = uf.trim().toUpperCase();
  if (!NOMES_UF[u]) return undefined;
  return `${URL_SITE}estado/${u.toLowerCase()}/`;
}

/**
 * URL canônica path do tema de estado (UF em minúsculas).
 * Ex.: `https://…/quantos-carros/estado/sp/combustivel/`,
 * `https://…/quantos-carros/estado/sp/historico/`.
 * `exclusivos` → `/exclusivos/carros/<uf>/` (página estática real).
 */
export function urlCanonicoEstadoTema(
  uf: string,
  tema: TemaEstadoRegiaoSeo,
): string {
  const u = uf.trim().toLowerCase();
  if (tema === "exclusivos") return `${URL_SITE}exclusivos/carros/${u}/`;
  return `${URL_SITE}estado/${u}/${tema}/`;
}

/**
 * URL canônica do hub de região (slug IBGE válido em `NOMES_REGIAO`).
 * Ex.: `https://…/quantos-carros/regiao/sudeste/`.
 * Slug desconhecido → `undefined` (canonical permanece hash SPA).
 */
export function urlCanonicoRegiao(slug: string): string | undefined {
  const s = slug.trim().toLowerCase();
  if (!NOMES_REGIAO[s]) return undefined;
  return `${URL_SITE}regiao/${s}/`;
}

/**
 * URL canônica path do tema de região.
 * Ex.: `https://…/quantos-carros/regiao/sudeste/combustivel/`,
 * `https://…/quantos-carros/regiao/sudeste/historico/`.
 * `exclusivos` → `/exclusivos/carros/regiao/<slug>/`.
 */
export function urlCanonicoRegiaoTema(
  slug: string,
  tema: TemaEstadoRegiaoSeo,
): string {
  const s = slug.trim().toLowerCase();
  if (tema === "exclusivos") return `${URL_SITE}exclusivos/carros/regiao/${s}/`;
  return `${URL_SITE}regiao/${s}/${tema}/`;
}

/** Ordem estável dos 8 temas municipais (testes / cobertura). */
export const TEMAS_MUNICIPIO_SEO: readonly TemaMunicipioSeo[] = [
  "exclusivos",
  "marcas",
  "modelos",
  "combustivel",
  "cores",
  "ano-fabricacao",
  "tipos-de-veiculos",
  "historico",
] as const;

/**
 * Copy SEO dos temas municipais — sem inventar totais.
 * `locativo` já vem com preposição (`em São Paulo (SP)`).
 */
function metaTemaMunicipio(
  tema: TemaMunicipioSeo,
  locativo: string,
): { breadcrumb: string; titulos: string[]; descricao: string } {
  // Mesmos 8 temas de estado/região; copy com locativo municipal
  // (`em São Paulo (SP)`). Exclusivos prioriza "Carros exclusivos" no título.
  if (tema === "exclusivos") {
    return {
      breadcrumb: "Exclusivos",
      titulos: [`Carros exclusivos ${locativo}`, `Exclusivos ${locativo}`],
      descricao:
        `Carros e motos exclusivos ${locativo}: marcas e modelos raros segundo dados ` +
        `oficiais da SENATRAN na frota local registrada.`,
    };
  }
  return metaTemaEstadoRegiao(tema, locativo);
}

/** Rótulo da migalha do tema municipal. */
export function rotuloBreadcrumbMunicipioTema(tema: TemaMunicipioSeo): string {
  return metaTemaMunicipio(tema, "no Brasil").breadcrumb;
}

/** Extrai o slug temático de `#/municipio/<cod>/<tema>` (ignora query; null se hub). */
export function temaMunicipioDoHash(hash: string): TemaMunicipioSeo | null {
  return extrairTemaMunicipio(hash);
}

/** Hash canônico SPA: `#/municipio/<cod>` ou `#/municipio/<cod>/<tema>`. */
export function hashMunicipioTema(
  codigo: string,
  tema?: TemaMunicipioSeo | null,
): string {
  const c = codigo.trim();
  return tema ? `#/municipio/${c}/${tema}` : `#/municipio/${c}`;
}

/**
 * URL canônica path da cidade (espelha `/cidade/<slug>/` estático).
 * Temas municipais não têm página estática própria — reusam esta URL.
 * Ex.: `https://…/quantos-carros/cidade/sao-paulo/`.
 */
export function urlCanonicoCidade(slug: string): string {
  return `${URL_SITE}cidade/${slug.trim().toLowerCase()}/`;
}

/**
 * Slug de cidade para canonical: `sao-paulo` ou, com UF, `bom-jesus-pb`
 * quando o chamador pede desambiguação (`comUf`).
 */
export function slugCidadeSeo(
  nome: string,
  uf?: string,
  comUf: boolean = false,
): string {
  const base = slugNome(nome);
  if (!base) return "";
  if (!comUf) return base;
  const u = (uf ?? "").trim().toLowerCase();
  return u ? `${base}-${u}` : base;
}

/** "fiat" → "Fiat"; "centro-oeste" → "Centro Oeste". */
export function rotuloSlugSeo(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join(" ");
}

/** Plural simples pt-BR para nomes de marca em títulos de busca. */
export function pluralMarcaSeo(nome: string): string {
  const t = nome.trim();
  if (!t) return t;
  if (/[sS]$/u.test(t)) return t;
  if (/[iy]$/iu.test(t)) return t + "s"; // Ferrari → Ferraris, BMW → BMWs
  if (/z$/iu.test(t)) return t + "es";
  return t + "s";
}

function fmtTotal(n: number): string {
  return Math.trunc(n).toLocaleString("pt-BR");
}

function comSite(cabeca: string): string {
  const c = cabeca.trim();
  if (!c) return NOME_SITE;
  if (c.endsWith(NOME_SITE) || c.endsWith("SENATRAN")) return c;
  return `${c} – ${NOME_SITE}`;
}

/** Retorna `comSite(cabeca)` só se a frase completa couber no limite SERP. */
function comSiteSeCouber(
  cabeca: string,
  max: number = LIMITE_TITULO_BUSCA,
): string | null {
  const t = comSite(cabeca);
  return t.length <= max ? t : null;
}

/**
 * Escolhe o primeiro candidato cuja frase completa (com ` – Quantos Carros`)
 * cabe no limite. Último recurso: devolve o candidato mais curto com sufixo
 * (o sanitizer de `seo-meta` ainda limpa cortes residuais).
 */
function tituloDentroDoLimite(...candidatos: string[]): string {
  const limpos = candidatos.map((c) => c.trim()).filter(Boolean);
  for (const c of limpos) {
    const ok = comSiteSeCouber(c);
    if (ok) return ok;
  }
  return comSite(limpos.at(-1) ?? "");
}

/** Remove preposição/artigo solto no fim de um nome encurtado. */
function nomeSemFinaisSoltos(partes: string[]): string | null {
  const out = [...partes];
  while (out.length && PALAVRAS_NOME_SOLTAS.has(out.at(-1)!.toLowerCase())) {
    out.pop();
  }
  return out.length ? out.join(" ") : null;
}

/**
 * Remove pontuação/símbolos e preposições/conjunções soltas no fim
 * (após truncar description/título).
 */
export function limparFinalDescricaoSeo(texto: string): string {
  let t = String(texto ?? "")
    .replace(/\s+/gu, " ")
    .trim();
  if (!t) return "";
  // Pontuação / reticências / travessões sobrando no fim.
  t = t.replace(/[\s,;:·|/—–\-…]+$/u, "").trim();
  if (/\.{2,}$/u.test(t)) t = t.replace(/\.+$/u, ".");
  let prev = "";
  while (t && t !== prev) {
    prev = t;
    const partes = t.split(/\s+/u).filter(Boolean);
    if (!partes.length) return "";
    const ultima = partes.at(-1)!.replace(/[.,;:!?…]+$/u, "");
    if (PALAVRAS_NOME_SOLTAS.has(ultima.toLowerCase())) {
      partes.pop();
      t = partes
        .join(" ")
        .replace(/[\s,;:·|/—–\-…]+$/u, "")
        .trim();
      continue;
    }
    // Mantém ponto final de frase; remove outros símbolos finais.
    t = t.replace(/[\s,;:·|/—–\-…]+$/u, "").trim();
  }
  return t;
}

/**
 * Corta description no limite sem partir palavra e sem deixar
 * preposição/conjunção/artigo solto no fim (`e`, `de`, `com`, …).
 */
export function cortarDescricaoSeo(
  texto: string,
  max: number = LIMITE_DESC_BUSCA,
): string {
  const t = limparFinalDescricaoSeo(texto);
  if (!t || t.length <= max || max <= 0) return t;
  const janela = t.slice(0, max);
  const espaco = janela.lastIndexOf(" ");
  const minimoUtil = Math.max(8, Math.floor(max * 0.55));
  const corte =
    espaco >= minimoUtil ? janela.slice(0, espaco) : janela.slice(0, max);
  return limparFinalDescricaoSeo(corte);
}

/** Mínimo SERP de description — espelha `LIMITE_DESC_MIN` em `seo-meta`. */
const LIMITE_DESC_MIN_BUSCA = 120;

/**
 * Escolhe a melhor description no intervalo SERP [min, max].
 * Preferência: primeira que cabe em `max` e tem ≥ `min`; senão a mais
 * longa ≤ `max`; por fim corta a mais curta com fim limpo.
 */
function descricaoDentroDoLimite(...candidatos: string[]): string {
  const limpos = candidatos.map((c) => c.trim()).filter(Boolean);
  for (const c of limpos) {
    if (c.length >= LIMITE_DESC_MIN_BUSCA && c.length <= LIMITE_DESC_BUSCA) {
      return c;
    }
  }
  let melhorCurta = "";
  for (const c of limpos) {
    if (c.length <= LIMITE_DESC_BUSCA && c.length > melhorCurta.length) {
      melhorCurta = c;
    }
  }
  if (melhorCurta) return melhorCurta;
  return cortarDescricaoSeo(limpos.at(-1) ?? "", LIMITE_DESC_BUSCA);
}

/** Trecho inteiro no título (evita substring acidental). */
function cabecaTemTrechoSeo(cabeca: string, trecho: string): boolean {
  const t = trecho.trim();
  if (!t) return false;
  const escapado = t.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  return new RegExp(
    `(?:^|[\\s(–—−-])${escapado}(?=$|[\\s),;:–—−-])`,
    "iu",
  ).test(cabeca);
}

/**
 * True se a cabeça do `<title>` (antes de ` – Quantos Carros`) já nomeia
 * o escopo territorial — evita sufixo `" – São Paulo"` duplicado.
 * Reconhece nome ↔ sigla (`Minas Gerais` / `MG`) e regiões IBGE.
 */
export function tituloJaIncluiEscopoSeo(
  titulo: string,
  escopo: string,
): boolean {
  const lugar = escopo.trim();
  if (!lugar || lugar === "Brasil") return false;
  const sufixo = ` – ${NOME_SITE}`;
  const cabeca = titulo.endsWith(sufixo)
    ? titulo.slice(0, -sufixo.length)
    : titulo;
  if (cabecaTemTrechoSeo(cabeca, lugar)) return true;

  const lugarUp = lugar.toUpperCase();
  const lugarLow = lugar.toLowerCase();
  // Nome do estado no lugar → sigla no título (e vice-versa).
  for (const [uf, nome] of Object.entries(NOMES_UF)) {
    if (nome.toLowerCase() === lugarLow && cabecaTemTrechoSeo(cabeca, uf)) {
      return true;
    }
    if (uf === lugarUp && cabecaTemTrechoSeo(cabeca, nome)) return true;
  }
  // Região: slug ↔ nome (“sul” / “Sul”).
  for (const [slug, nome] of Object.entries(NOMES_REGIAO)) {
    if (nome.toLowerCase() === lugarLow && cabecaTemTrechoSeo(cabeca, slug)) {
      return true;
    }
    if (slug === lugarLow && cabecaTemTrechoSeo(cabeca, nome)) return true;
  }
  return false;
}

/**
 * Título natural de município.
 * Prioriza a frase principal intacta com cidade + `(UF)`.
 * Só inclui `"Frota de X veículos"` se a frase completa couber sem corte.
 * Nomes muito longos: encurta o topônimo mantendo a UF (nunca inventa número).
 */
export function tituloMunicipioBusca(
  nome: string,
  uf: string,
  totalVeiculos?: number,
): string {
  const nomeLimpo = nome.trim();
  const ufUp = uf.trim().toUpperCase();
  const lugar = `${nomeLimpo} (${ufUp})`;
  const candidatos: string[] = [];

  if (typeof totalVeiculos === "number" && Number.isFinite(totalVeiculos)) {
    candidatos.push(
      `Quantos carros tem em ${lugar}? Frota de ${fmtTotal(totalVeiculos)} veículos`,
    );
  }
  // Frase principal (com e sem "?" para ganhar 1 char em nomes limítrofes).
  candidatos.push(`Quantos carros tem em ${lugar}?`);
  candidatos.push(`Quantos carros tem em ${lugar}`);

  // Nomes longos: encurta o topônimo palavra a palavra, sempre com (UF).
  const partes = nomeLimpo.split(/\s+/u).filter(Boolean);
  for (let n = partes.length - 1; n >= 1; n--) {
    const curto = nomeSemFinaisSoltos(partes.slice(0, n));
    if (!curto || curto === nomeLimpo) continue;
    candidatos.push(`Quantos carros tem em ${curto} (${ufUp})?`);
    candidatos.push(`Quantos carros tem em ${curto} (${ufUp})`);
  }

  return tituloDentroDoLimite(...candidatos);
}

/** Descrição de município; só inclui total se for número real. */
export function descricaoMunicipioBusca(
  nome: string,
  uf: string,
  totalVeiculos?: number,
): string {
  const lugar = `${nome.trim()} (${uf.trim().toUpperCase()})`;
  if (typeof totalVeiculos === "number" && Number.isFinite(totalVeiculos)) {
    return `Quantos carros tem em ${lugar}? Frota de ${fmtTotal(totalVeiculos)} veículos — tipos, marcas, modelos e perfil SENATRAN, com população do IBGE.`;
  }
  return `Quantos carros tem em ${lugar}? Consulte tipos, marcas, modelos e perfil da frota SENATRAN, com comparação estadual e dados do IBGE.`;
}

/**
 * Título natural de marca ("Quantas Ferraris existem no Brasil?").
 * Só inclui "Frota por cidade" se a frase completa couber sem corte.
 */
export function tituloMarcaBusca(
  slugOuNome: string,
  nomeExibicao?: string,
): string {
  const slug = slugOuNome.trim().toLowerCase();
  const nome = (nomeExibicao ?? rotuloSlugSeo(slugOuNome)).trim();
  const pergunta =
    MARCAS_FEMININAS.has(slug) || MARCAS_FEMININAS.has(nome.toLowerCase())
      ? `Quantas ${pluralMarcaSeo(nome)} existem no Brasil?`
      : `Quantos ${nome} existem no Brasil?`;
  return tituloDentroDoLimite(`${pergunta} Frota por cidade`, pergunta);
}

export function descricaoMarcaBusca(nome: string): string {
  const n = nome.trim();
  return `Quantos veículos ${n} existem no Brasil? Frota por município e estado, modelos e perfil local SENATRAN — dados oficiais da SENATRAN e do IBGE.`;
}

/**
 * Detecta a entrada genérica RENAVAM `"Sem modelo informado"` (canônica ou
 * composta `"Marca Sem modelo informado"`). Nunca deve vazar em títulos SEO.
 */
export function eNomeSemModeloInformadoSeo(nome: string): boolean {
  const n = nome.trim();
  if (!n) return false;
  const low = n.toLowerCase();
  if (low === "sem modelo informado") return true;
  return low.endsWith(" sem modelo informado");
}

/**
 * Nome de modelo seguro para título/description/breadcrumb.
 * Se for `"Sem modelo informado"` (ou slug canônico), devolve o fallback do
 * slug — ou string vazia quando o próprio slug também é genérico.
 */
export function nomeModeloSeoSeguro(
  nomeOuVazio: string,
  slugFallback = "",
): string {
  const bruto = nomeOuVazio.trim();
  const slug = slugFallback.trim().toLowerCase();
  const slugGenerico = !slug || slug === "sem-modelo-informado";
  if (!bruto || eNomeSemModeloInformadoSeo(bruto)) {
    if (slugGenerico) return "";
    return rotuloSlugSeo(slugFallback);
  }
  if (slug === "sem-modelo-informado") return "";
  return bruto;
}

/**
 * Título natural de modelo. Só inclui "Frota por cidade" se couber inteiro.
 * Nunca inclui `"Sem modelo informado"` — cai para pergunta só da marca.
 */
export function tituloModeloBusca(marca: string, modelo: string): string {
  const m = marca.trim();
  const mod = nomeModeloSeoSeguro(modelo);
  if (!mod) {
    const pergunta = `Quantos ${m} existem no Brasil?`;
    return tituloDentroDoLimite(`${pergunta} Frota por cidade`, pergunta);
  }
  const pergunta = `Quantos ${m} ${mod} tem no Brasil?`;
  return tituloDentroDoLimite(`${pergunta} Frota por cidade`, pergunta);
}

export function descricaoModeloBusca(marca: string, modelo: string): string {
  const m = marca.trim();
  const mod = nomeModeloSeoSeguro(modelo);
  if (!mod) {
    return `Quantos veículos ${m} existem no Brasil? Frota por município e estado, modelos e perfil local SENATRAN — dados oficiais da SENATRAN e do IBGE.`;
  }
  return `Quantos ${m} ${mod} existem no Brasil? Distribuição por município e estado, raridade, exclusividade e perfil SENATRAN com dados oficiais.`;
}

/** Código IBGE de município (7 dígitos) — espelha `exclusivos` sem importar o módulo. */
function ehCodigoIbgeSeo(v: string): boolean {
  return /^\d{7}$/.test(v.trim());
}

/**
 * Sanitiza a consulta de `#/pesquisa?q=` para título/description:
 * remove controles, colapsa espaços e limita tamanho (sem estourar SERP).
 */
export function sanitizarConsultaPesquisaSeo(
  bruto: string,
  max: number = LIMITE_CONSULTA_PESQUISA_SEO,
): string {
  // Remove controles C0 / DEL sem regex de control-chars (eslint no-control-regex).
  const semControle = Array.from(String(bruto ?? ""), (ch) => {
    const c = ch.codePointAt(0) ?? 0;
    return c < 32 || c === 127 ? "" : ch;
  }).join("");
  const t = semControle.replace(/\s+/gu, " ").trim();
  if (!t) return "";
  if (t.length <= max) return t;
  const janela = t.slice(0, max);
  const espaco = janela.lastIndexOf(" ");
  const minimoUtil = Math.max(12, Math.floor(max * 0.55));
  const corte =
    espaco >= minimoUtil ? janela.slice(0, espaco) : janela.slice(0, max);
  return corte.trim();
}

/**
 * Trecho locativo pt-BR do recorte de exclusivos.
 * Prioridade: município resolvido › nome/`?cidade=` › UF › região › Brasil.
 * Regiões usam "no Sul" / "no Centro-Oeste" (não "na região …").
 */
export function lugarExclusivosSeo(ctx: ContextoSeoMetadados): string {
  const nomeMun = ctx.nomeMunicipio?.trim() ?? "";
  const ufCtx = ctx.uf?.trim().toUpperCase() ?? "";
  const cidadeBruta = ctx.cidadeExclusivos?.trim() ?? "";

  if (nomeMun && ufCtx) return `em ${nomeMun} (${ufCtx})`;
  if (nomeMun) return `em ${nomeMun}`;

  if (cidadeBruta) {
    if (!ehCodigoIbgeSeo(cidadeBruta)) {
      return ufCtx ? `em ${cidadeBruta} (${ufCtx})` : `em ${cidadeBruta}`;
    }
    // Código IBGE sem mapa: fallback limpo para UF → região → Brasil.
  }

  if (ufCtx) return `em ${ufCtx}`;

  const slugRegiao = (ctx.regiaoExclusivos ?? "").trim().toLowerCase();
  if (slugRegiao) {
    const nome =
      ctx.nomeRegiaoExclusivos?.trim() ||
      NOMES_REGIAO[slugRegiao] ||
      rotuloSlugSeo(slugRegiao);
    return `no ${nome}`;
  }

  return "no Brasil";
}

/** Nome de exibição da marca em `#/exclusivos?marca=` (slug → rótulo). */
export function marcaExclusivosSeo(ctx: ContextoSeoMetadados): string {
  const nome = ctx.nomeMarca?.trim() ?? "";
  if (nome) return nome;
  const slug = (ctx.marcaExclusivos ?? "").trim();
  if (!slug) return "";
  return rotuloSlugSeo(slug);
}

/** Hash canônico de `#/exclusivos` com filtros SEO refletidos na query. */
export function hashExclusivosSeo(ctx: ContextoSeoMetadados): string {
  const p = new URLSearchParams();
  if (ctx.grupoExclusivo === "motos") p.set("cat", "motos-exclusivas");
  const marca = (ctx.marcaExclusivos ?? "").trim().toLowerCase();
  if (marca) p.set("marca", marca);
  const cidade = ctx.cidadeExclusivos?.trim() ?? "";
  if (cidade) p.set("cidade", cidade);
  const uf = ctx.uf?.trim().toUpperCase() ?? "";
  if (uf && !cidade) p.set("uf", uf.toLowerCase());
  const regiao = (ctx.regiaoExclusivos ?? "").trim().toLowerCase();
  if (regiao && !cidade && !uf) p.set("regiao", regiao);
  const qs = p.toString().replace(/\+/g, "%20");
  return qs ? "#/exclusivos?" + qs : "#/exclusivos";
}

/**
 * URL canônica path de `#/exclusivos` quando há página estática
 * `/exclusivos/{carros|motos}/…` correspondente.
 * Carros e motos ficam estritamente separados (nunca misturam o path).
 *
 * Mapeamentos (sem `?cidade=` / `?marca=` — esses mantêm o hash SPA):
 * - hub carros → `/exclusivos/carros/`
 * - hub motos → `/exclusivos/motos/`
 * - `?uf=<UF>` → `/exclusivos/{carros|motos}/<uf>/`
 * - `?regiao=<slug>` → `/exclusivos/{carros|motos}/regiao/<slug>/`
 *
 * Sem match → `undefined` (canonical permanece hash SPA).
 */
export function urlCanonicoExclusivosSeo(
  ctx: ContextoSeoMetadados = {},
): string | undefined {
  // Cidade / marca: páginas estáticas não cobrem todos os valores.
  if ((ctx.cidadeExclusivos ?? "").trim()) return undefined;
  if ((ctx.marcaExclusivos ?? "").trim()) return undefined;

  const motos = ctx.grupoExclusivo === "motos";
  const base = motos ? "exclusivos/motos" : "exclusivos/carros";

  const uf = (ctx.uf ?? "").trim().toUpperCase();
  if (uf) {
    if (!NOMES_UF[uf]) return undefined;
    return `${URL_SITE}${base}/${uf.toLowerCase()}/`;
  }

  const regiao = (ctx.regiaoExclusivos ?? "").trim().toLowerCase();
  if (regiao) {
    if (!NOMES_REGIAO[regiao]) return undefined;
    return `${URL_SITE}${base}/regiao/${regiao}/`;
  }

  return `${URL_SITE}${base}/`;
}

/**
 * Título natural de `#/exclusivos` com recorte territorial / marca / aba.
 * Carros e motos ficam estritamente separados (nunca misturam no título).
 * Ex.: `"Carros exclusivos em Curitiba (PR) – Quantos Carros"`,
 * `"Motos exclusivas Ferrari no Sul – Quantos Carros"`.
 */
export function tituloExclusivosBusca(ctx: ContextoSeoMetadados = {}): string {
  const motos = ctx.grupoExclusivo === "motos";
  const base = motos ? "Motos exclusivas" : "Carros exclusivos";
  const marca = marcaExclusivosSeo(ctx);
  const lugar = lugarExclusivosSeo(ctx);
  const temFiltroTerritorial =
    Boolean(ctx.cidadeExclusivos?.trim()) ||
    Boolean(ctx.nomeMunicipio?.trim()) ||
    Boolean(ctx.uf?.trim()) ||
    Boolean(ctx.regiaoExclusivos?.trim());
  const temMarca = Boolean(marca);

  // Com marca e/ou recorte territorial (ou aba motos): título enxuto.
  // Ex.: "Carros exclusivos Ferrari em Curitiba (PR)",
  // "Motos exclusivas no Brasil".
  if (temFiltroTerritorial || temMarca || motos) {
    const comMarca = marca ? `${base} ${marca} ${lugar}` : `${base} ${lugar}`;
    const soMarca = marca ? `${base} ${marca}` : base;
    return tituloDentroDoLimite(comMarca, soMarca, base);
  }
  // Carros sem filtro: frase de busca com intenção (home da aba).
  return tituloDentroDoLimite(
    `${base} no Brasil? Frota rara SENATRAN`,
    `${base} no Brasil?`,
    `${base} no Brasil`,
  );
}

/** Descrição natural do recorte de exclusivos (sem inventar totais; ≤155). */
export function descricaoExclusivosBusca(
  ctx: ContextoSeoMetadados = {},
): string {
  const motos = ctx.grupoExclusivo === "motos";
  const tipo = motos ? "Motos exclusivas" : "Carros exclusivos";
  const marca = marcaExclusivosSeo(ctx);
  const lugar = lugarExclusivosSeo(ctx);
  const outro = motos ? "carros" : "motos";
  const cabeca = marca ? `${tipo} ${marca} ${lugar}` : `${tipo} ${lugar}`;
  // Template curto o bastante para caber com lugares longos (cidade + UF).
  return (
    `${cabeca}: marcas e modelos raros com filtros por cidade, UF, região e raridade — ` +
    `dados SENATRAN, sem misturar com ${outro}.`
  );
}

/** Slug seguro de marca/modelo/dimensão em `#/pesquisa` (`[a-z0-9-]+`). */
const SLUG_PESQUISA_SEO = /^[a-z0-9-]+$/;

/** Tipos SENATRAN de duas rodas — copy SEO não mistura com “carros”. */
const TIPOS_MOTO_PESQUISA_SEO = new Set([
  "motocicleta",
  "motoneta",
  "ciclomotor",
]);

/** Aceita slug de marca em `#/pesquisa`; vazio/inválido → `""`. */
export function marcaPesquisaSeoValida(
  bruto: string | null | undefined,
): string {
  const s = (bruto ?? "").trim().toLowerCase();
  if (!s || !SLUG_PESQUISA_SEO.test(s)) return "";
  // Marca genérica RENAVAM não entra em título/canonical.
  if (s === "sem-modelo-informado") return "";
  return s;
}

/**
 * Aceita slug de modelo só com marca válida e fora de
 * `"sem-modelo-informado"`.
 */
export function modeloPesquisaSeoValido(
  bruto: string | null | undefined,
  marcaSlug: string,
): string {
  if (!marcaSlug) return "";
  const s = (bruto ?? "").trim().toLowerCase();
  if (!s || !SLUG_PESQUISA_SEO.test(s)) return "";
  if (s === "sem-modelo-informado") return "";
  return s;
}

/**
 * Interpreta `?local=` canônico da pesquisa (`uf:sp`, `municipio:…`,
 * `regiao:…`). Aceita atalho `cidade:` (alias de `municipio:`) e formas
 * curtas (`sp`, código IBGE, slug de região). Inválido → `null`.
 */
export function parseLocalPesquisaSeo(
  bruto: string | null | undefined,
):
  | { tipo: "uf"; uf: string }
  | { tipo: "municipio"; codigo: string }
  | { tipo: "regiao"; slug: string }
  | null {
  const s = (bruto ?? "").trim().toLowerCase();
  if (!s || s === "brasil" || s === "br") return null;
  if (s.startsWith("uf:")) {
    const uf = s.slice(3).toUpperCase();
    return NOMES_UF[uf] ? { tipo: "uf", uf } : null;
  }
  if (s.startsWith("municipio:") || s.startsWith("cidade:")) {
    const codigo = s.startsWith("cidade:") ? s.slice(7) : s.slice(10);
    return /^\d{7}$/.test(codigo) ? { tipo: "municipio", codigo } : null;
  }
  if (s.startsWith("regiao:")) {
    const slug = s.slice(7);
    return NOMES_REGIAO[slug] ? { tipo: "regiao", slug } : null;
  }
  if (/^[a-z]{2}$/.test(s) && NOMES_UF[s.toUpperCase()]) {
    return { tipo: "uf", uf: s.toUpperCase() };
  }
  if (NOMES_REGIAO[s]) return { tipo: "regiao", slug: s };
  if (/^\d{7}$/.test(s)) return { tipo: "municipio", codigo: s };
  return null;
}

/** Serializa local SEO no formato canônico da SPA (`uf:sp`, …). */
export function serializarLocalPesquisaSeo(
  local: NonNullable<ReturnType<typeof parseLocalPesquisaSeo>>,
): string {
  if (local.tipo === "uf") return "uf:" + local.uf.toLowerCase();
  if (local.tipo === "municipio") return "municipio:" + local.codigo;
  return "regiao:" + local.slug;
}

/** Normaliza contexto aceitando string legada (`?q=`). */
function ctxPesquisaSeo(
  ctxOuConsulta: ContextoSeoMetadados | string = {},
): ContextoSeoMetadados {
  return typeof ctxOuConsulta === "string"
    ? { consultaPesquisa: ctxOuConsulta }
    : ctxOuConsulta;
}

/** Nome de exibição da marca em `#/pesquisa?marca=`. */
export function marcaPesquisaSeo(ctx: ContextoSeoMetadados): string {
  const nome = ctx.nomeMarca?.trim() ?? "";
  if (nome) return nome;
  const slug = marcaPesquisaSeoValida(ctx.marcaPesquisa);
  return slug ? rotuloSlugSeo(slug) : "";
}

/**
 * Nome de modelo seguro para SEO da pesquisa.
 * Nunca devolve `"Sem modelo informado"`.
 */
export function modeloPesquisaSeo(ctx: ContextoSeoMetadados): string {
  const marca = marcaPesquisaSeoValida(ctx.marcaPesquisa);
  const slug = modeloPesquisaSeoValido(ctx.modeloPesquisa, marca);
  return nomeModeloSeoSeguro(ctx.nomeModelo?.trim() ?? "", slug);
}

/** Sujeito do título: marca[+modelo] ou plural do tipo SENATRAN. */
export function sujeitoPesquisaSeo(ctx: ContextoSeoMetadados): string {
  const marca = marcaPesquisaSeo(ctx);
  const modelo = modeloPesquisaSeo(ctx);
  if (marca && modelo) return `${marca} ${modelo}`;
  if (marca) return marca;
  const tipo = tipoRankingSeoValido(ctx.tipoPesquisa);
  if (!tipo) return "";
  const rotulo = rotuloTipoRankingSeo(tipo);
  if (!rotulo) return "";
  return rotulo.charAt(0).toUpperCase() + rotulo.slice(1);
}

/**
 * Locativo pt-BR do filtro `?local=` da pesquisa.
 * Município: `em Curitiba (PR)`. UF: `em São Paulo (SP)` / `no Paraná (PR)`.
 * Região: `no Sul`. Sem local válido → `"no Brasil"`.
 * Nunca inventa nome de cidade — sem mapa, cai para UF/Brasil.
 */
export function lugarPesquisaSeo(ctx: ContextoSeoMetadados): string {
  const local = parseLocalPesquisaSeo(ctx.localPesquisa);
  if (!local) return "no Brasil";

  if (local.tipo === "municipio") {
    const nome = ctx.nomeMunicipio?.trim() ?? "";
    const uf = ctx.uf?.trim().toUpperCase() ?? "";
    if (nome && uf) return `em ${nome} (${uf})`;
    if (nome) return `em ${nome}`;
    if (uf) return locativoUfSeo(uf);
    return "no Brasil";
  }

  if (local.tipo === "uf") {
    const uf = local.uf;
    const nome = ctx.nomeEstado?.trim() || nomeUfSeo(uf);
    if (nome) return `${preposicaoEmUfSeo(uf)} ${nome} (${uf})`;
    return locativoUfSeo(uf);
  }

  const nome =
    ctx.nomeRegiaoExclusivos?.trim() || nomeRegiaoSeo(local.slug) || local.slug;
  return locativoRegiaoSeo(nome);
}

/** Variantes locativas (com/sem sigla) para caber no limite SERP. */
function lugaresPesquisaCandidatos(ctx: ContextoSeoMetadados): string[] {
  const local = parseLocalPesquisaSeo(ctx.localPesquisa);
  if (!local) return [];
  if (local.tipo === "uf") {
    const uf = local.uf;
    const nome = ctx.nomeEstado?.trim() || nomeUfSeo(uf);
    const out: string[] = [];
    if (nome) {
      out.push(`${preposicaoEmUfSeo(uf)} ${nome} (${uf})`);
      out.push(locativoEstadoSeo(nome, uf));
    }
    out.push(locativoUfSeo(uf));
    return out;
  }
  const um = lugarPesquisaSeo(ctx);
  return um !== "no Brasil" ? [um] : [];
}

/**
 * Título natural de `#/pesquisa`.
 * Com `?q=` → `"Pesquisa: … – Quantos Carros"` (comportamento legado).
 * Com filtros estruturados → `"Ferrari em São Paulo (SP): pesquisa de frota – Quantos Carros"`.
 * Aceita `string` (consulta) ou {@link ContextoSeoMetadados}.
 */
export function tituloPesquisaBusca(
  ctxOuConsulta: ContextoSeoMetadados | string = {},
): string {
  const ctx = ctxPesquisaSeo(ctxOuConsulta);
  const q = sanitizarConsultaPesquisaSeo(ctx.consultaPesquisa ?? "");
  if (q) {
    const cheio = `Pesquisa: ${q}`;
    // Encurta a consulta palavra a palavra se a frase completa estourar o SERP.
    const partes = q.split(/\s+/u).filter(Boolean);
    const candidatos: string[] = [cheio];
    for (let n = partes.length - 1; n >= 1; n--) {
      const curto = nomeSemFinaisSoltos(partes.slice(0, n));
      if (!curto || curto === q) continue;
      candidatos.push(`Pesquisa: ${curto}`);
    }
    candidatos.push("Pesquisa avançada da frota");
    return tituloDentroDoLimite(...candidatos);
  }

  const sujeito = sujeitoPesquisaSeo(ctx);
  const lugares = lugaresPesquisaCandidatos(ctx);
  if (!sujeito && lugares.length === 0) {
    return comSite("Pesquisar quantos carros tem por cidade");
  }

  const candidatos: string[] = [];
  if (sujeito && lugares.length) {
    for (const lugar of lugares) {
      candidatos.push(`${sujeito} ${lugar}: pesquisa de frota`);
      candidatos.push(`${sujeito} ${lugar}`);
    }
    candidatos.push(`${sujeito}: pesquisa de frota`);
    candidatos.push(sujeito);
  } else if (sujeito) {
    candidatos.push(`${sujeito}: pesquisa de frota`);
    candidatos.push(`${sujeito} no Brasil: pesquisa de frota`);
    candidatos.push(sujeito);
  } else {
    for (const lugar of lugares) {
      candidatos.push(`Frota ${lugar}: pesquisa`);
      candidatos.push(`Pesquisa de frota ${lugar}`);
      candidatos.push(`Pesquisa ${lugar}`);
    }
  }
  return tituloDentroDoLimite(...candidatos);
}

/**
 * Descrição de `#/pesquisa` (consulta `?q=` ou filtros estruturados).
 * ≤155 após sanitização em `metaPorRota`. Sem inventar totais.
 */
export function descricaoPesquisaBusca(
  ctxOuConsulta: ContextoSeoMetadados | string = {},
): string {
  const ctx = ctxPesquisaSeo(ctxOuConsulta);
  const q = sanitizarConsultaPesquisaSeo(ctx.consultaPesquisa ?? "");
  if (q) {
    return (
      `Resultados para “${q}” na frota SENATRAN: totais oficiais por cidade, estado, ` +
      `marca, modelo e tipo de veículo.`
    );
  }

  const sujeito = sujeitoPesquisaSeo(ctx);
  const lugar = lugarPesquisaSeo(ctx);
  if (!sujeito && lugar === "no Brasil") {
    return (
      "Pesquise a frota brasileira por cidade, estado, marca, modelo, combustível, " +
      "cor e tipo de veículo nos dados oficiais da SENATRAN e do IBGE."
    );
  }

  const tipo = tipoRankingSeoValido(ctx.tipoPesquisa);
  const eMoto = Boolean(tipo && TIPOS_MOTO_PESQUISA_SEO.has(tipo));
  const eCarro = tipo === "automovel";
  // Carros × Motos: tipo de moto não fala em “carros”; automóvel não fala em “motos”.
  const foco = eMoto ? "motos" : eCarro ? "carros" : "veículos";
  const cabeca =
    sujeito && lugar !== "no Brasil"
      ? `${sujeito} ${lugar}`
      : sujeito
        ? `${sujeito} no Brasil`
        : `Frota ${lugar}`;
  return (
    `${cabeca}: pesquisa de ${foco} nos dados oficiais da SENATRAN e do IBGE, ` +
    `com filtros por local, tipo e marca.`
  );
}

/**
 * Hash canônico de `#/pesquisa`.
 * Com `?q=` válido → só `q` (prioridade legada).
 * Sem `q` → `local` / `tipo` / `marca` / `modelo` válidos (sem vazios).
 * Aceita `string` (consulta) ou {@link ContextoSeoMetadados}.
 */
export function hashPesquisaSeo(
  ctxOuConsulta: ContextoSeoMetadados | string = {},
): string {
  const ctx = ctxPesquisaSeo(ctxOuConsulta);
  const q = sanitizarConsultaPesquisaSeo(ctx.consultaPesquisa ?? "");
  if (q) {
    const p = new URLSearchParams();
    p.set("q", q);
    return "#/pesquisa?" + p.toString().replace(/\+/g, "%20");
  }
  const p = new URLSearchParams();
  const local = parseLocalPesquisaSeo(ctx.localPesquisa);
  if (local) p.set("local", serializarLocalPesquisaSeo(local));
  const tipo = tipoRankingSeoValido(ctx.tipoPesquisa);
  if (tipo) p.set("tipo", tipo);
  const marca = marcaPesquisaSeoValida(ctx.marcaPesquisa);
  if (marca) p.set("marca", marca);
  const modelo = modeloPesquisaSeoValido(ctx.modeloPesquisa, marca);
  if (modelo) p.set("modelo", modelo);
  const qs = p.toString().replace(/\+/g, "%20");
  return qs ? "#/pesquisa?" + qs : "#/pesquisa";
}

/**
 * URL canônica do hub `#/pesquisa` sem `?q=` nem filtros estruturados.
 * Ex.: `https://…/quantos-carros/pesquisa/`.
 * Com consulta ou filtro ativo → `undefined` (canonical permanece hash SPA).
 */
export function urlCanonicoPesquisaSeo(
  ctxOuConsulta: ContextoSeoMetadados | string = {},
): string | undefined {
  if (hashPesquisaSeo(ctxOuConsulta) !== "#/pesquisa") return undefined;
  return `${URL_SITE}pesquisa/`;
}

/**
 * Indicadores de ranking territorial refletidos no SEO (`?indicador=`).
 * Espelha chaves reais de `INDICADORES` / `tipo-pct` em `ranking-municipios`
 * (exceto `total`, que é o padrão sem query).
 */
export type IndicadorRankingSeo =
  | "por-mil"
  | "automoveis-por-mil"
  | "motocicletas-por-mil"
  | "motos-pct"
  | "crescimento"
  | "eletricos"
  | "eletricos-pct"
  | "diesel-pct"
  | "flex-pct"
  | "gasolina-pct"
  | "idade-media"
  | "tipo-pct";

/**
 * Indicadores da tabela de municípios em `#/estado/<UF>?indicador=`
 * (`municipios-estado.ts`). `idade-media`, `eletricos-pct`, `diesel-pct`,
 * `flex-pct`, `gasolina-pct` e `tipo-pct` (com `?tipo=`).
 */
export type IndicadorMunicipiosEstadoSeo =
  | "idade-media"
  | "eletricos-pct"
  | "diesel-pct"
  | "flex-pct"
  | "gasolina-pct"
  | "tipo-pct";

/** Aceita só os indicadores reais da tabela de `#/estado/<UF>`. */
export function indicadorMunicipiosEstadoSeoValido(
  bruto: string | null | undefined,
): IndicadorMunicipiosEstadoSeo | null {
  const s = (bruto ?? "").trim().toLowerCase();
  if (
    s === "idade-media" ||
    s === "eletricos-pct" ||
    s === "diesel-pct" ||
    s === "flex-pct" ||
    s === "gasolina-pct" ||
    s === "tipo-pct"
  )
    return s;
  return null;
}

/**
 * Hash SPA de `#/estado/<UF>` com `?indicador=` / `?tipo=` / `?ord=` da
 * tabela de municípios. Sem indicador → hub `#/estado/<UF>`.
 * `tipo-pct` sem tipo válido → hub. Padrão SPA = `valor` desc (omite
 * `ord`); `ord=valor-asc` / `valor-desc` só entram quando explicitados.
 */
export function hashEstadoMunicipiosSeo(
  uf: string,
  ctx: ContextoSeoMetadados = {},
): string {
  const u = uf.trim().toUpperCase();
  const ind = indicadorMunicipiosEstadoSeoValido(ctx.indicadorMunicipiosEstado);
  if (!ind) return `#/estado/${u}`;
  const p = new URLSearchParams();
  if (ind === "tipo-pct") {
    const tipo = tipoRankingSeoValido(ctx.tipoMunicipiosEstado);
    if (!tipo) return `#/estado/${u}`;
    p.set("tipo", tipo);
  }
  p.set("indicador", ind);
  if (ctx.municipiosEstadoOrdemAsc) p.set("ord", "valor-asc");
  else if (ctx.municipiosEstadoOrdemDesc) p.set("ord", "valor-desc");
  return `#/estado/${u}?${p.toString()}`;
}

/**
 * Título natural de
 * `#/estado/<UF>?indicador=idade-media|eletricos-pct|diesel-pct|flex-pct|
 * gasolina-pct|tipo-pct`. Padrão / `ord=valor-desc` = frota mais antiga /
 * maior %; `ord=valor-asc` = frota mais nova / menor %. Sem indicador →
 * `null` (hub genérico). `tipo-pct` sem tipo válido → `null`.
 */
export function tituloMunicipiosEstadoBusca(
  uf: string,
  ctx: ContextoSeoMetadados = {},
): string | null {
  const ind = indicadorMunicipiosEstadoSeoValido(ctx.indicadorMunicipiosEstado);
  if (!ind) return null;
  const u = uf.trim().toUpperCase();
  const nome = ctx.nomeEstado?.trim() || nomeUfSeo(u);
  const lugarNome = nome ? `${nome} (${u})` : u;
  const prep = preposicaoEmUfSeo(u);
  const asc = Boolean(ctx.municipiosEstadoOrdemAsc);

  if (ind === "tipo-pct") {
    const tipo = tipoRankingSeoValido(ctx.tipoMunicipiosEstado);
    if (!tipo) return null;
    const rotulo = rotuloTipoRankingSeo(tipo);
    if (!rotulo) return null;
    if (asc) {
      return tituloDentroDoLimite(
        `Menor proporção de ${rotulo} ${prep} ${lugarNome}`,
        `Cidades com menor proporção de ${rotulo} ${prep} ${u}`,
        `Cidades com menor % de ${rotulo} ${prep} ${u}`,
        `Menor % de ${rotulo} ${prep} ${u}`,
      );
    }
    return tituloDentroDoLimite(
      `Maior % de ${rotulo} na frota ${prep} ${lugarNome}`,
      `% de ${rotulo} por município ${prep} ${lugarNome}`,
      `Cidades com maior % de ${rotulo} ${prep} ${u}`,
      `${rotulo.charAt(0).toUpperCase() + rotulo.slice(1)} (%) por município ${prep} ${u}`,
    );
  }

  if (ind === "idade-media") {
    const alvo = asc ? "nova" : "antiga";
    return tituloDentroDoLimite(
      `Cidades com frota mais ${alvo} ${prep} ${lugarNome}`,
      `Cidades com a frota mais ${alvo} ${prep} ${lugarNome}`,
      `Cidades com a frota mais ${alvo} ${prep} ${u}`,
      `Cidades com frota mais ${alvo} ${prep} ${u}`,
      `Frota mais ${alvo} por município ${prep} ${u}`,
    );
  }

  if (ind === "diesel-pct") {
    if (asc) {
      return tituloDentroDoLimite(
        `Menor proporção de diesel ${prep} ${lugarNome}`,
        `Cidades com menor proporção de diesel ${prep} ${u}`,
        `Cidades com menor % de diesel ${prep} ${u}`,
        `Menor % de diesel ${prep} ${u}`,
      );
    }
    return tituloDentroDoLimite(
      `Maior % de veículos a diesel ${prep} ${lugarNome}`,
      `% de diesel por município ${prep} ${lugarNome}`,
      `Cidades com maior % de diesel ${prep} ${u}`,
      `Diesel (%) por município ${prep} ${u}`,
    );
  }

  if (ind === "flex-pct") {
    if (asc) {
      return tituloDentroDoLimite(
        `Menor proporção de flex ${prep} ${lugarNome}`,
        `Cidades com menor proporção de flex ${prep} ${u}`,
        `Cidades com menor % de flex ${prep} ${u}`,
        `Menor % de flex ${prep} ${u}`,
      );
    }
    return tituloDentroDoLimite(
      `Maior % de veículos flex ${prep} ${lugarNome}`,
      `% de flex por município ${prep} ${lugarNome}`,
      `Cidades com maior % de flex ${prep} ${u}`,
      `Flex (%) por município ${prep} ${u}`,
    );
  }

  if (ind === "gasolina-pct") {
    if (asc) {
      return tituloDentroDoLimite(
        `Menor proporção de gasolina ${prep} ${lugarNome}`,
        `Cidades com menor proporção de gasolina ${prep} ${u}`,
        `Cidades com menor % de gasolina ${prep} ${u}`,
        `Menor % de gasolina ${prep} ${u}`,
      );
    }
    return tituloDentroDoLimite(
      `Maior % de veículos a gasolina ${prep} ${lugarNome}`,
      `% de gasolina por município ${prep} ${lugarNome}`,
      `Cidades com maior % de gasolina ${prep} ${u}`,
      `Gasolina (%) por município ${prep} ${u}`,
    );
  }

  // eletricos-pct
  if (asc) {
    return tituloDentroDoLimite(
      `Menor proporção de elétricos ${prep} ${lugarNome}`,
      `Cidades com menor proporção de elétricos ${prep} ${u}`,
      `Cidades com menor % de elétricos ${prep} ${u}`,
      `Menor % de elétricos ${prep} ${u}`,
    );
  }
  return tituloDentroDoLimite(
    `Maior % de elétricos/híbridos ${prep} ${lugarNome}`,
    `% de elétricos por município ${prep} ${lugarNome}`,
    `Cidades com maior % de elétricos ${prep} ${u}`,
    `Elétricos (%) por município ${prep} ${u}`,
  );
}

/**
 * Description natural de
 * `#/estado/<UF>?indicador=idade-media|eletricos-pct|diesel-pct|flex-pct|
 * gasolina-pct|tipo-pct`. Alinha ao padrão de ordenação da tabela
 * (`valor` desc = padrão). `tipo-pct` sem tipo válido → `null`.
 */
export function descricaoMunicipiosEstadoBusca(
  uf: string,
  ctx: ContextoSeoMetadados = {},
): string | null {
  const ind = indicadorMunicipiosEstadoSeoValido(ctx.indicadorMunicipiosEstado);
  if (!ind) return null;
  const u = uf.trim().toUpperCase();
  const nome = ctx.nomeEstado?.trim() || nomeUfSeo(u);
  const lugar = nome ? `${nome} (${u})` : u;
  const asc = Boolean(ctx.municipiosEstadoOrdemAsc);

  if (ind === "tipo-pct") {
    const tipo = tipoRankingSeoValido(ctx.tipoMunicipiosEstado);
    if (!tipo) return null;
    const rotulo = rotuloTipoRankingSeo(tipo);
    if (!rotulo) return null;
    if (asc) {
      return descricaoDentroDoLimite(
        `Cidades de ${lugar} com menor proporção de ${rotulo} na frota — participação por município com dados oficiais da SENATRAN.`,
        `Menor % de ${rotulo} nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
        `Cidades de ${u} com menor proporção de ${rotulo} na frota — dados oficiais da SENATRAN.`,
      );
    }
    return descricaoDentroDoLimite(
      `Cidades de ${lugar} com maior proporção de ${rotulo} na frota — participação por município com dados oficiais da SENATRAN.`,
      `Maior % de ${rotulo} nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
      `Cidades de ${u} com maior % de ${rotulo} na frota — dados oficiais da SENATRAN.`,
    );
  }

  if (ind === "idade-media") {
    const alvo = asc ? "nova" : "antiga";
    return descricaoDentroDoLimite(
      `Cidades de ${lugar} com a frota mais ${alvo}: idade média pelo ano de fabricação SENATRAN, município a município — dados oficiais da SENATRAN.`,
      `Cidades de ${lugar} com a frota mais ${alvo}: idade média da frota por município (ano de fabricação SENATRAN).`,
      `Frota mais ${alvo} nas cidades de ${lugar}: idade média por município — dados oficiais da SENATRAN.`,
      `Idade média da frota nas cidades de ${u}: frota mais ${alvo} por município — SENATRAN.`,
    );
  }

  if (ind === "diesel-pct") {
    if (asc) {
      return descricaoDentroDoLimite(
        `Cidades de ${lugar} com menor proporção de veículos a diesel na frota — participação por município com dados oficiais da SENATRAN.`,
        `Menor % de diesel nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
        `Cidades de ${u} com menor proporção de veículos a diesel na frota — dados oficiais da SENATRAN.`,
      );
    }
    return descricaoDentroDoLimite(
      `Cidades de ${lugar} com maior proporção de veículos a diesel na frota — participação por município com dados oficiais da SENATRAN.`,
      `Maior % de diesel nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
      `Cidades de ${u} com maior % de veículos a diesel na frota — dados oficiais da SENATRAN.`,
    );
  }

  if (ind === "flex-pct") {
    if (asc) {
      return descricaoDentroDoLimite(
        `Cidades de ${lugar} com menor proporção de veículos flex na frota — participação por município com dados oficiais da SENATRAN.`,
        `Menor % de flex nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
        `Cidades de ${u} com menor proporção de veículos flex na frota — dados oficiais da SENATRAN.`,
      );
    }
    return descricaoDentroDoLimite(
      `Cidades de ${lugar} com maior proporção de veículos flex na frota — participação por município com dados oficiais da SENATRAN.`,
      `Maior % de flex nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
      `Cidades de ${u} com maior % de veículos flex na frota — dados oficiais da SENATRAN.`,
    );
  }

  if (ind === "gasolina-pct") {
    if (asc) {
      return descricaoDentroDoLimite(
        `Cidades de ${lugar} com menor proporção de veículos a gasolina na frota — participação por município com dados oficiais da SENATRAN.`,
        `Menor % de gasolina nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
        `Cidades de ${u} com menor proporção de veículos a gasolina na frota — dados oficiais da SENATRAN.`,
      );
    }
    return descricaoDentroDoLimite(
      `Cidades de ${lugar} com maior proporção de veículos a gasolina na frota — participação por município com dados oficiais da SENATRAN.`,
      `Maior % de gasolina nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
      `Cidades de ${u} com maior % de veículos a gasolina na frota — dados oficiais da SENATRAN.`,
    );
  }

  // eletricos-pct
  if (asc) {
    return descricaoDentroDoLimite(
      `Cidades de ${lugar} com menor proporção de elétricos e híbridos na frota — participação por município com dados oficiais da SENATRAN.`,
      `Menor % de elétricos e híbridos nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
      `Cidades de ${u} com menor proporção de elétricos e híbridos na frota — dados oficiais da SENATRAN.`,
    );
  }
  return descricaoDentroDoLimite(
    `Cidades de ${lugar} com maior participação de elétricos e híbridos na frota — proporção por município com dados oficiais da SENATRAN.`,
    `Maior % de elétricos e híbridos nas cidades de ${lugar}: participação na frota por município — SENATRAN.`,
    `Cidades de ${u} com maior % de elétricos e híbridos na frota — dados oficiais da SENATRAN.`,
  );
}

/**
 * Slugs canônicos de `?porte=` no ranking de municípios.
 * Espelho de `PorteMunicipio` / `FAIXAS_PORTE` em `ranking-porte.ts`
 * (sem importar aquele módulo — evita CSS no chunk de metadados).
 */
export type PorteRankingSeo =
  "ate-20k" | "20k-100k" | "100k-500k" | "acima-500k";

/**
 * Copy SEO do porte populacional (sujeito + detalhe entre parênteses).
 * Rótulos alinhados a `FAIXAS_PORTE` / busca natural (“cidades pequenas”,
 * “metrópoles”).
 */
const META_PORTE_RANKING_SEO: Readonly<
  Record<
    PorteRankingSeo,
    { sujeito: string; detalhe: string; detalheCurto: string; curto: string }
  >
> = {
  "ate-20k": {
    sujeito: "cidades pequenas",
    detalhe: "até 20 mil hab.",
    detalheCurto: "até 20 mil",
    curto: "cidades ≤20 mil",
  },
  "20k-100k": {
    sujeito: "cidades médias",
    detalhe: "20 mil a 100 mil hab.",
    detalheCurto: "20–100 mil",
    curto: "cidades 20–100 mil",
  },
  "100k-500k": {
    sujeito: "cidades grandes",
    detalhe: "100 mil a 500 mil hab.",
    detalheCurto: "100–500 mil",
    curto: "cidades 100–500 mil",
  },
  "acima-500k": {
    sujeito: "metrópoles",
    detalhe: "> 500 mil hab.",
    detalheCurto: ">500 mil",
    curto: "metrópoles >500 mil",
  },
};

/** Aceita só slugs canônicos de porte; inválido/vazio → null. */
export function porteRankingSeoValido(
  bruto: string | null | undefined,
): PorteRankingSeo | null {
  const s = (bruto ?? "").trim().toLowerCase();
  // Alias legível de `lerPorteQuery` (`500k+` / `500k ` via URLSearchParams).
  if (s === "500k+" || s === "500k") return "acima-500k";
  if (
    s === "ate-20k" ||
    s === "20k-100k" ||
    s === "100k-500k" ||
    s === "acima-500k"
  ) {
    return s;
  }
  return null;
}

/** Aceita slug IBGE de região; inválido → null. */
export function regiaoRankingSeoValida(
  bruto: string | null | undefined,
): string | null {
  const s = (bruto ?? "").trim().toLowerCase();
  return NOMES_REGIAO[s] ? s : null;
}

/** Indicadores que forçam frota total (tipo TOTAL) na SPA. */
const INDICADORES_RANKING_SO_TOTAL = new Set<IndicadorRankingSeo>([
  "automoveis-por-mil",
  "motocicletas-por-mil",
  "motos-pct",
  "crescimento",
  "eletricos",
  "eletricos-pct",
  "diesel-pct",
  "flex-pct",
  "gasolina-pct",
  "idade-media",
]);

/**
 * Slugs `?tipo=` SENATRAN (espelho de `slugTipo` + `COLUNAS_TIPO_SENATRAN`).
 * Rótulo plural natural para títulos ("mais caminhões", "mais motos").
 */
const ROTULO_TIPO_RANKING_SEO: Readonly<Record<string, string>> = {
  automovel: "carros",
  bonde: "bondes",
  caminhao: "caminhões",
  "caminhao-trator": "caminhões-trator",
  caminhonete: "caminhonetes",
  camioneta: "camionetas",
  "chassi-plataf": "chassis plataforma",
  ciclomotor: "ciclomotores",
  "micro-onibus": "micro-ônibus",
  motocicleta: "motos",
  motoneta: "motonetas",
  onibus: "ônibus",
  quadriciclo: "quadriciclos",
  reboque: "reboques",
  "semi-reboque": "semi-reboques",
  "side-car": "side-cars",
  outros: "outros veículos",
  "trator-estei": "tratores de esteira",
  "trator-rodas": "tratores de rodas",
  triciclo: "triciclos",
  utilitario: "utilitários",
};

/** Aceita só indicadores reais (não `total`). */
export function indicadorRankingSeoValido(
  bruto: string | null | undefined,
): IndicadorRankingSeo | null {
  const s = (bruto ?? "").trim().toLowerCase();
  if (
    s === "por-mil" ||
    s === "automoveis-por-mil" ||
    s === "motocicletas-por-mil" ||
    s === "motos-pct" ||
    s === "crescimento" ||
    s === "eletricos" ||
    s === "eletricos-pct" ||
    s === "diesel-pct" ||
    s === "flex-pct" ||
    s === "gasolina-pct" ||
    s === "idade-media" ||
    s === "tipo-pct"
  ) {
    return s;
  }
  return null;
}

/** Aceita só slug SENATRAN conhecido; `total`/vazio/desconhecido → null. */
export function tipoRankingSeoValido(
  bruto: string | null | undefined,
): string | null {
  const s = (bruto ?? "").trim().toLowerCase();
  if (!s || s === "total") return null;
  return ROTULO_TIPO_RANKING_SEO[s] ? s : null;
}

/** Plural natural do tipo para copy SEO; vazio se slug inválido. */
export function rotuloTipoRankingSeo(slug: string): string {
  return ROTULO_TIPO_RANKING_SEO[slug.trim().toLowerCase()] ?? "";
}

/**
 * Recorte SEO efetivo dos rankings territoriais após reconciliar
 * indicador × tipo (mesma regra da SPA: indicadores SO_TOTAL zeram o tipo).
 * Com `escopo: "municipios"`, `idade-media` é descartado (só existe nos
 * estados — a SPA cai no ranking padrão de frota total). `diesel-pct`,
 * `flex-pct` e `gasolina-pct` existem em municípios e estados.
 */
export function recorteRankingSeo(
  ctx: ContextoSeoMetadados,
  escopo?: "municipios" | "estados",
): {
  indicador: IndicadorRankingSeo | null;
  tipo: string | null;
} {
  let indicador = indicadorRankingSeoValido(ctx.indicadorRanking);
  // `idade-media` só existe no ranking de estados; em municípios a SPA
  // cai para `total` — hash/canonical/título acompanham.
  if (escopo === "municipios" && indicador === "idade-media") {
    indicador = null;
  }
  let tipo = tipoRankingSeoValido(ctx.tipoRanking);
  if (indicador && INDICADORES_RANKING_SO_TOTAL.has(indicador)) tipo = null;
  // `tipo-pct` sem tipo concreto não muda a narrativa — cai no padrão.
  if (indicador === "tipo-pct" && !tipo) {
    return { indicador: null, tipo: null };
  }
  return { indicador, tipo };
}

/** Hash canônico de ranking territorial com `?indicador=` / `?tipo=` reais. */
export function hashRankingTerritorioSeo(
  base: "#/ranking/municipios" | "#/ranking/estados",
  ctx: ContextoSeoMetadados = {},
): string {
  const escopo = base === "#/ranking/municipios" ? "municipios" : "estados";
  const { indicador, tipo } = recorteRankingSeo(ctx, escopo);
  const p = new URLSearchParams();
  // Ordem estável: tipo antes de indicador (espelha presets / hashes da SPA).
  if (tipo) p.set("tipo", tipo);
  if (indicador) p.set("indicador", indicador);
  // Frota mais antiga (idade-media desc) — `ord` no hash SEO do CTA estático.
  if (
    indicador === "idade-media" &&
    base === "#/ranking/estados" &&
    ctx.rankingOrdemDesc
  ) {
    p.set("ord", "valor-desc");
  }
  const qs = p.toString().replace(/\+/g, "%20");
  return qs ? `${base}?${qs}` : base;
}

/**
 * Params de query que mudam o recorte territorial e bloqueiam canonical
 * estático `/rankings/<slug>/` (espelha `hashRankingMunicipios` /
 * `hashRankingEstados` além de indicador/tipo).
 */
const PARAMS_FILTRO_EXTRA_RANKING_TERRITORIO = [
  "uf",
  "regiao",
  "q",
  "ord",
  "ordem",
  "pop",
  "porte",
] as const;

/**
 * Params de query que mudam o recorte de `#/ranking` (MM) e bloqueiam
 * canonical estático (espelha `hashRankingMM` além de tipo/com_modelo).
 * `exclusivas=carros|1|motos` sozinho NÃO bloqueia — mapeia para
 * marcas/modelos exclusivos via `exclusivasRankingMm` (carros ≠ motos).
 */
const PARAMS_FILTRO_EXTRA_RANKING_MM = [
  "exclusivas",
  "q",
  "ord",
  "ordem",
  "min",
] as const;

/**
 * Aceita `?exclusivas=` do ranking MM: `1`/`carros` → carros, `motos` →
 * motos (espelha `lerFiltroExclusivasMM`). Outros valores → null.
 */
export function exclusivasRankingMmSeoValido(
  bruto: string | null | undefined,
): "carros" | "motos" | null {
  const s = (bruto ?? "").trim().toLowerCase();
  if (s === "1" || s === "carros") return "carros";
  if (s === "motos") return "motos";
  return null;
}

/**
 * Detecta `?ord=valor-asc` (canônico de `hashRankingMunicipios` /
 * `hashRankingEstados`) ou `?ordem=asc` (legado) — frota total em
 * ordem crescente. Espelha o CTA de `/rankings/cidades-menos-carros/`
 * e `/rankings/estados-menos-carros/`.
 */
export function rankingOrdemAscDoHash(hash: string): boolean {
  const i = hash.indexOf("?");
  if (i < 0) return false;
  try {
    const p = new URLSearchParams(hash.slice(i + 1));
    const ord = (p.get("ord") ?? "").trim().toLowerCase();
    if (ord === "valor-asc") return true;
    const ordem = (p.get("ordem") ?? "").trim().toLowerCase();
    return ordem === "asc";
  } catch {
    return false;
  }
}

/**
 * Detecta `?ord=valor-desc` (canônico) ou `?ordem=desc` (legado) —
 * ordem decrescente do indicador. Com `indicador=idade-media` nos
 * estados, espelha o CTA de `/rankings/estados-frota-mais-antiga/`.
 */
export function rankingOrdemDescDoHash(hash: string): boolean {
  const i = hash.indexOf("?");
  if (i < 0) return false;
  try {
    const p = new URLSearchParams(hash.slice(i + 1));
    const ord = (p.get("ord") ?? "").trim().toLowerCase();
    if (ord === "valor-desc") return true;
    const ordem = (p.get("ordem") ?? "").trim().toLowerCase();
    return ordem === "desc";
  } catch {
    return false;
  }
}

/**
 * Detecta filtros de recorte extras no hash que impedem mapear para
 * `/rankings/<slug>/`. `territorio` = municípios/estados; `mm` = marcas/modelos.
 *
 * Em território, estes `ord`/`ordem` sozinhos NÃO bloqueiam:
 * - `ord=valor-asc` / `ordem=asc` → `*-menos-carros` (frota total) ou
 *   `estados-frota-mais-nova` (`idade-media`)
 * - `ord=valor-desc` / `ordem=desc` com `indicador=idade-media` →
 *   `estados-frota-mais-antiga`
 *
 * Outros valores de `ord`/`ordem` e demais params (`uf`, `regiao`,
 * `q`, …) bloqueiam. Em MM, `exclusivas=carros|1|motos` sozinho não
 * bloqueia (páginas estáticas de marcas/modelos exclusivos).
 */
export function rankingFiltroExtraDoHash(
  hash: string,
  escopo: "territorio" | "mm",
): boolean {
  const i = hash.indexOf("?");
  if (i < 0) return false;
  try {
    const p = new URLSearchParams(hash.slice(i + 1));
    const keys =
      escopo === "territorio"
        ? PARAMS_FILTRO_EXTRA_RANKING_TERRITORIO
        : PARAMS_FILTRO_EXTRA_RANKING_MM;
    const indicador =
      escopo === "territorio"
        ? (p.get("indicador") ?? "").trim().toLowerCase()
        : "";
    for (const k of keys) {
      const v = (p.get(k) ?? "").trim();
      if (!v) continue;
      if (escopo === "territorio") {
        const ord = v.toLowerCase();
        if (
          (k === "ord" && ord === "valor-asc") ||
          (k === "ordem" && ord === "asc")
        ) {
          continue;
        }
        // Frota mais antiga: só libera `ord` desc com idade-media.
        if (
          indicador === "idade-media" &&
          ((k === "ord" && ord === "valor-desc") ||
            (k === "ordem" && ord === "desc"))
        ) {
          continue;
        }
      } else if (k === "exclusivas" && exclusivasRankingMmSeoValido(v)) {
        // Marcas/modelos exclusivos (carros ≠ motos) → página estática.
        continue;
      }
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * URL canônica path de ranking territorial quando há página estática
 * `/rankings/<slug>/` correspondente (sem filtros extras de recorte).
 * Sem match → `undefined` (canonical permanece hash SPA).
 *
 * Mapeamentos (CTA das páginas estáticas / hub padrão):
 * - municípios padrão (frota total) → `cidades-maior-frota`
 * - municípios `tipo=automovel` → `cidades-mais-carros`
 * - municípios `ord=valor-asc` / `ordem=asc` (frota total) → `cidades-menos-carros`
 * - estados padrão (frota total) → `estados-maior-frota`
 * - estados `tipo=automovel` → `estados-mais-carros`
 * - estados `ord=valor-asc` / `ordem=asc` (frota total) → `estados-menos-carros`
 * - `indicador=automoveis-por-mil` → `carros-por-habitante`
 * - `tipo=motocicleta` → `cidades-mais-motos`
 * - `indicador=motocicletas-por-mil` → `motos-por-habitante`
 * - `tipo=caminhao|caminhonete|onibus` → `cidades-mais-{caminhoes,caminhonetes,onibus}`
 * - `tipo=automovel&indicador=tipo-pct` → `cidades-proporcao-carros` / `estados-proporcao-carros`
 * - `tipo=caminhao&indicador=tipo-pct` → `cidades-proporcao-caminhoes` / `estados-proporcao-caminhoes`
 * - `tipo=caminhonete&indicador=tipo-pct` → `cidades-proporcao-caminhonetes` / `estados-proporcao-caminhonetes`
 * - `tipo=onibus&indicador=tipo-pct` → `cidades-proporcao-onibus` / `estados-proporcao-onibus`
 * - `indicador=eletricos` → `cidades-veiculos-eletricos` / `estados-veiculos-eletricos`
 * - `indicador=eletricos-pct` → `cidades-proporcao-eletricos` / `estados-proporcao-eletricos`
 * - `indicador=diesel-pct` → `cidades-proporcao-diesel` / `estados-proporcao-diesel`
 * - `indicador=flex-pct` → `cidades-proporcao-flex` / `estados-proporcao-flex`
 * - `indicador=gasolina-pct` → `cidades-proporcao-gasolina` / `estados-proporcao-gasolina`
 * - `indicador=idade-media` (só estados, padrão / asc) → `estados-frota-mais-nova`
 * - `indicador=idade-media` + `ord=valor-desc` (só estados) → `estados-frota-mais-antiga`
 * - `indicador=crescimento` → `cidades-crescimento-frota` / `estados-crescimento-frota`
 * - `indicador=motos-pct` → `cidades-proporcao-motos` / `estados-proporcao-motos`
 * - municípios `indicador=por-mil` (frota total) → `cidades-veiculos-por-habitante`
 * - municípios `indicador=por-mil&tipo=automovel|motocicleta` → `{carros,motos}-por-habitante`
 * - estados `indicador=por-mil` (frota total) → `estados-veiculos-por-habitante`
 * - estados `indicador=por-mil&tipo=automovel|motocicleta` → `estados-{carros,motos}-por-habitante`
 * - estados: espelhos em `estados-mais-*` / `estados-*-por-habitante`
 */
export function urlCanonicoRankingTerritorioSeo(
  escopo: "municipios" | "estados",
  ctx: ContextoSeoMetadados = {},
): string | undefined {
  if (ctx.rankingFiltroExtra) return undefined;
  const { indicador, tipo } = recorteRankingSeo(ctx, escopo);

  // Frota total crescente (`?ord=valor-asc`) → *-menos-carros.
  // Com tipo/indicador reais → mantém hash SPA (exceto idade-media nos estados).
  if (ctx.rankingOrdemAsc) {
    if (indicador === "idade-media" && escopo === "estados") {
      return `${URL_SITE}rankings/estados-frota-mais-nova/`;
    }
    if (!indicador && !tipo) {
      return escopo === "municipios"
        ? `${URL_SITE}rankings/cidades-menos-carros/`
        : `${URL_SITE}rankings/estados-menos-carros/`;
    }
    return undefined;
  }

  // Idade média decrescente (`?ord=valor-desc`) → estados-frota-mais-antiga.
  // Só estados; municípios não têm página estática de idade média.
  if (
    ctx.rankingOrdemDesc &&
    indicador === "idade-media" &&
    escopo === "estados"
  ) {
    return `${URL_SITE}rankings/estados-frota-mais-antiga/`;
  }

  if (indicador === "tipo-pct" && tipo === "automovel") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-carros/`
      : `${URL_SITE}rankings/estados-proporcao-carros/`;
  }

  if (indicador === "tipo-pct" && tipo === "caminhao") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-caminhoes/`
      : `${URL_SITE}rankings/estados-proporcao-caminhoes/`;
  }

  if (indicador === "tipo-pct" && tipo === "caminhonete") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-caminhonetes/`
      : `${URL_SITE}rankings/estados-proporcao-caminhonetes/`;
  }

  if (indicador === "tipo-pct" && tipo === "onibus") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-onibus/`
      : `${URL_SITE}rankings/estados-proporcao-onibus/`;
  }

  // Frota (ou tipo) por 1.000 hab.: frota total → *-veiculos-por-habitante;
  // automóvel/moto reusam *-por-habitante; demais tipos → SPA.
  if (indicador === "por-mil") {
    if (escopo === "municipios") {
      if (!tipo) {
        return `${URL_SITE}rankings/cidades-veiculos-por-habitante/`;
      }
      if (tipo === "automovel") {
        return `${URL_SITE}rankings/carros-por-habitante/`;
      }
      if (tipo === "motocicleta") {
        return `${URL_SITE}rankings/motos-por-habitante/`;
      }
      return undefined;
    }
    if (escopo === "estados") {
      if (!tipo) {
        return `${URL_SITE}rankings/estados-veiculos-por-habitante/`;
      }
      if (tipo === "automovel") {
        return `${URL_SITE}rankings/estados-carros-por-habitante/`;
      }
      if (tipo === "motocicleta") {
        return `${URL_SITE}rankings/estados-motos-por-habitante/`;
      }
    }
    return undefined;
  }

  if (indicador === "tipo-pct") {
    return undefined;
  }

  if (indicador === "motos-pct") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-motos/`
      : `${URL_SITE}rankings/estados-proporcao-motos/`;
  }

  if (indicador === "crescimento") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-crescimento-frota/`
      : `${URL_SITE}rankings/estados-crescimento-frota/`;
  }

  if (indicador === "eletricos") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-veiculos-eletricos/`
      : `${URL_SITE}rankings/estados-veiculos-eletricos/`;
  }

  if (indicador === "eletricos-pct") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-eletricos/`
      : `${URL_SITE}rankings/estados-proporcao-eletricos/`;
  }

  if (indicador === "diesel-pct") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-diesel/`
      : `${URL_SITE}rankings/estados-proporcao-diesel/`;
  }

  if (indicador === "flex-pct") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-flex/`
      : `${URL_SITE}rankings/estados-proporcao-flex/`;
  }

  if (indicador === "gasolina-pct") {
    return escopo === "municipios"
      ? `${URL_SITE}rankings/cidades-proporcao-gasolina/`
      : `${URL_SITE}rankings/estados-proporcao-gasolina/`;
  }

  // Idade média só existe no ranking de estados (`dim/nacional.json` por UF).
  // Em municípios `recorteRankingSeo` já zera o indicador (hub padrão).
  if (indicador === "idade-media" && escopo === "estados") {
    return `${URL_SITE}rankings/estados-frota-mais-nova/`;
  }

  if (escopo === "municipios") {
    if (indicador === "automoveis-por-mil") {
      return `${URL_SITE}rankings/carros-por-habitante/`;
    }
    if (indicador === "motocicletas-por-mil") {
      return `${URL_SITE}rankings/motos-por-habitante/`;
    }
    if (indicador) return undefined;
    // Hub padrão SPA = frota total (TOTAL), não só automóveis.
    if (!tipo) {
      return `${URL_SITE}rankings/cidades-maior-frota/`;
    }
    if (tipo === "automovel") {
      return `${URL_SITE}rankings/cidades-mais-carros/`;
    }
    if (tipo === "motocicleta") {
      return `${URL_SITE}rankings/cidades-mais-motos/`;
    }
    if (tipo === "caminhao") {
      return `${URL_SITE}rankings/cidades-mais-caminhoes/`;
    }
    if (tipo === "caminhonete") {
      return `${URL_SITE}rankings/cidades-mais-caminhonetes/`;
    }
    if (tipo === "onibus") {
      return `${URL_SITE}rankings/cidades-mais-onibus/`;
    }
    return undefined;
  }

  if (indicador === "automoveis-por-mil") {
    return `${URL_SITE}rankings/estados-carros-por-habitante/`;
  }
  if (indicador === "motocicletas-por-mil") {
    return `${URL_SITE}rankings/estados-motos-por-habitante/`;
  }
  if (indicador) return undefined;
  // Hub padrão SPA = frota total (TOTAL), não só automóveis.
  if (!tipo) {
    return `${URL_SITE}rankings/estados-maior-frota/`;
  }
  if (tipo === "automovel") {
    return `${URL_SITE}rankings/estados-mais-carros/`;
  }
  if (tipo === "motocicleta") {
    return `${URL_SITE}rankings/estados-mais-motos/`;
  }
  if (tipo === "caminhao") {
    return `${URL_SITE}rankings/estados-mais-caminhoes/`;
  }
  if (tipo === "caminhonete") {
    return `${URL_SITE}rankings/estados-mais-caminhonetes/`;
  }
  if (tipo === "onibus") {
    return `${URL_SITE}rankings/estados-mais-onibus/`;
  }
  return undefined;
}

/**
 * URL canônica path de `#/ranking` (marcas/modelos) quando há página
 * estática correspondente, sem UF e sem filtros extras (`q`, `ord`, …).
 * - hub / `tipo=marcas` → `/rankings/marcas-mais-registradas/`
 * - `tipo=marcas` + `exclusivas=carros|1` → `/rankings/marcas-carros-exclusivos/`
 * - `tipo=marcas` + `exclusivas=motos` → `/rankings/marcas-motos-exclusivas/`
 * - `tipo=modelos` (± `com_modelo=1`) → `/rankings/modelos-mais-registrados/`
 * - `tipo=modelos` + `exclusivas=carros|1` (± `com_modelo=1`) →
 *   `/rankings/modelos-carros-exclusivos/`
 * - `tipo=modelos` + `exclusivas=motos` (± `com_modelo=1`) →
 *   `/rankings/modelos-motos-exclusivas/`
 * Exclusivas sem `tipo=marcas|modelos` (ou com outros recortes) → hash SPA.
 */
export function urlCanonicoRankingMmSeo(
  uf: string | null | undefined,
  ctx: ContextoSeoMetadados = {},
): string | undefined {
  if ((uf ?? "").trim()) return undefined;
  if (ctx.rankingFiltroExtra) return undefined;
  const { tipo } = recorteRankingMmSeo(ctx);
  const exclusivas = exclusivasRankingMmSeoValido(ctx.exclusivasRankingMm);
  if (exclusivas) {
    // Abas marcas e modelos têm páginas estáticas de exclusivos (carros ≠ motos).
    if (tipo === "marcas") {
      return exclusivas === "motos"
        ? `${URL_SITE}rankings/marcas-motos-exclusivas/`
        : `${URL_SITE}rankings/marcas-carros-exclusivos/`;
    }
    if (tipo === "modelos") {
      return exclusivas === "motos"
        ? `${URL_SITE}rankings/modelos-motos-exclusivas/`
        : `${URL_SITE}rankings/modelos-carros-exclusivos/`;
    }
    return undefined;
  }
  if (!tipo || tipo === "marcas") {
    return `${URL_SITE}rankings/marcas-mais-registradas/`;
  }
  if (tipo === "modelos") {
    return `${URL_SITE}rankings/modelos-mais-registrados/`;
  }
  return undefined;
}

/**
 * Frase comparativa do ranking territorial (sem sujeito).
 * `asc` troca “mais/maior” por “menos/menor” em português natural.
 * `frotaAntiga` só afeta `idade-media` (`ord=valor-desc` nos estados).
 */
export function comparativoRankingTerritorioSeo(
  indicador: IndicadorRankingSeo | null,
  tipo: string | null,
  asc: boolean,
  frotaAntiga = false,
): string {
  const mais = asc ? "menos" : "mais";

  if (indicador === "automoveis-por-mil") {
    return asc
      ? "menor taxa de carros por habitante"
      : "mais carros por habitante";
  }
  if (indicador === "motocicletas-por-mil") {
    return asc
      ? "menor taxa de motos por habitante"
      : "mais motos por habitante";
  }
  if (indicador === "por-mil" && !tipo) {
    return asc
      ? "menor taxa de veículos por habitante"
      : "mais veículos por habitante";
  }
  if (indicador === "motos-pct") {
    return asc ? "menor proporção de motos" : "maior % de motos na frota";
  }
  if (indicador === "crescimento") {
    return asc ? "menor crescimento da frota" : "maior crescimento da frota";
  }
  if (indicador === "eletricos") {
    return `${mais} elétricos e híbridos`;
  }
  if (indicador === "eletricos-pct") {
    // Comparativo curto o bastante para caber “Cidades/Estados com …” no
    // limite SERP (evita cair no candidato sem escopo, que colide mun×est).
    return asc
      ? "menor proporção de elétricos"
      : "maior % de elétricos e híbridos";
  }
  if (indicador === "diesel-pct") {
    return asc
      ? "menor proporção de veículos a diesel"
      : "maior proporção de veículos a diesel";
  }
  if (indicador === "flex-pct") {
    return asc
      ? "menor proporção de veículos flex"
      : "maior proporção de veículos flex";
  }
  if (indicador === "gasolina-pct") {
    return asc
      ? "menor proporção de veículos a gasolina"
      : "maior proporção de veículos a gasolina";
  }
  if (indicador === "idade-media") {
    // Padrão SPA / asc = frota mais nova; `ord=valor-desc` = mais antiga.
    // `asc` sozinho não basta: o padrão de idade-media já é asc sem
    // `rankingOrdemAsc` na URL.
    return frotaAntiga ? "a frota mais antiga" : "a frota mais nova";
  }

  if (tipo) {
    const rotulo = rotuloTipoRankingSeo(tipo);
    if (!rotulo) return asc ? "menos carros" : "mais carros";
    if (indicador === "por-mil") {
      return asc
        ? `menor taxa de ${rotulo} por habitante`
        : `mais ${rotulo} por habitante`;
    }
    if (indicador === "tipo-pct") {
      return asc
        ? `menor proporção de ${rotulo}`
        : `maior % de ${rotulo} na frota`;
    }
    return `${mais} ${rotulo}`;
  }

  return `${mais} carros`;
}

/**
 * Complementos geográficos para o sujeito do ranking (do mais longo ao
 * mais curto). Ex.: `" de São Paulo"`, `" em SP"`, `""`.
 */
function complementosGeoRankingTerritorioSeo(
  ctx: ContextoSeoMetadados,
): string[] {
  const uf = (ctx.uf ?? "").trim().toUpperCase();
  if (uf && NOMES_UF[uf]) {
    const nome = ctx.nomeEstado?.trim() || nomeUfSeo(uf);
    const out: string[] = [];
    if (nome) out.push(` de ${nome}`);
    out.push(` em ${uf}`);
    out.push("");
    return out;
  }
  const slug = regiaoRankingSeoValida(ctx.regiaoRanking);
  if (slug) {
    const nome =
      ctx.nomeRegiaoExclusivos?.trim() ||
      NOMES_REGIAO[slug] ||
      rotuloSlugSeo(slug);
    return [` do ${nome}`, ""];
  }
  return [""];
}

/**
 * Sujeitos candidatos do ranking (porte + geo), do mais específico ao
 * mais curto — para caber no limite SERP.
 *
 * `uf`/`regiao` só entram no sujeito quando há `porte` ou ordem crescente
 * (evita mudar títulos já indexados de indicador/tipo sem recorte extra).
 */
function sujeitosRankingTerritorioSeo(
  escopo: "municipios" | "estados",
  porte: PorteRankingSeo | null,
  ctx: ContextoSeoMetadados,
  comGeo: boolean,
): string[] {
  const geos = comGeo ? complementosGeoRankingTerritorioSeo(ctx) : [""];
  const base = escopo === "municipios" ? "cidades" : "estados";
  const out: string[] = [];
  const visto = new Set<string>();
  const add = (s: string) => {
    const t = s.trim();
    if (!t || visto.has(t)) return;
    visto.add(t);
    out.push(t);
  };

  // Geo não-vazio primeiro — preferir “em SP” a perder o recorte territorial.
  const geosCom = geos.filter((g) => g);
  const geosOrdem = [...geosCom, ""];

  if (escopo === "municipios" && porte) {
    const meta = META_PORTE_RANKING_SEO[porte];
    // Detalhe curto + geo → sujeito + geo → detalhe sem geo.
    for (const g of geosCom) {
      add(`${meta.sujeito} (${meta.detalheCurto})${g}`);
    }
    for (const g of geosCom) {
      add(`${meta.sujeito} (${meta.detalhe})${g}`);
    }
    for (const g of geosCom) {
      add(`${meta.sujeito}${g}`);
    }
    add(`${meta.sujeito} (${meta.detalheCurto})`);
    add(`${meta.sujeito} (${meta.detalhe})`);
    add(meta.curto);
    add(meta.sujeito);
  }

  for (const g of geosOrdem) {
    add(`${base}${g}`);
  }
  if (escopo === "municipios") add("municípios");

  return out;
}

/** Capitaliza a primeira letra (sujeito pt-BR). */
function capitalizarSeo(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Título natural de `#/ranking/municipios` / `#/ranking/estados` com filtro.
 * Reflete `indicador`/`tipo`, `ord=valor-asc`, `porte` e `uf`/`regiao`.
 * Sem filtro real → `null` (chamador usa o título padrão da rota).
 */
export function tituloRankingTerritorioBusca(
  escopo: "municipios" | "estados",
  ctx: ContextoSeoMetadados = {},
): string | null {
  const recorte = recorteRankingSeo(ctx, escopo);
  const tipo = recorte.tipo;
  const indicador = recorte.indicador;
  const asc = Boolean(ctx.rankingOrdemAsc);
  const frotaAntiga =
    Boolean(ctx.rankingOrdemDesc) && indicador === "idade-media";
  const porte =
    escopo === "municipios" ? porteRankingSeoValido(ctx.porteRanking) : null;
  // Sem recorte real (indicador/tipo/porte/ordem crescente|desc idade) → hub.
  if (!indicador && !tipo && !porte && !asc && !frotaAntiga) return null;
  // tipo inválido sem outros recortes: não inventa título.
  if (
    tipo &&
    !rotuloTipoRankingSeo(tipo) &&
    !indicador &&
    !porte &&
    !asc &&
    !frotaAntiga
  ) {
    return null;
  }

  const comGeo = Boolean(porte || asc);
  const comparativo = comparativoRankingTerritorioSeo(
    indicador,
    tipo,
    asc,
    frotaAntiga,
  );
  const sujeitos = sujeitosRankingTerritorioSeo(escopo, porte, ctx, comGeo);
  const curto = escopo === "municipios" ? "municípios" : "estados";
  const candidatos: string[] = [];

  // Idade média nacional: alinhar ao H1 das páginas estáticas
  // (`… do Brasil`), cabendo no limite SERP com o sufixo do site.
  if (indicador === "idade-media" && escopo === "estados" && !comGeo) {
    const alvo = frotaAntiga ? "antiga" : "nova";
    candidatos.push(`Estados com a frota mais ${alvo} do Brasil`);
    candidatos.push(`Estados com a frota mais ${alvo}`);
    candidatos.push(`Frota mais ${alvo} por estado`);
  }

  // % diesel nacional: alinhar ao H1 de cidades/estados-proporcao-diesel.
  if (indicador === "diesel-pct" && !comGeo && !asc) {
    if (escopo === "municipios") {
      candidatos.push(
        "Cidades com maior proporção de veículos a diesel no Brasil",
      );
      candidatos.push("Cidades com maior proporção de veículos a diesel");
      candidatos.push("Maior proporção de diesel por município");
    } else {
      candidatos.push(
        "Estados com maior proporção de veículos a diesel no Brasil",
      );
      candidatos.push("Estados com maior proporção de veículos a diesel");
      candidatos.push("Maior proporção de diesel por estado");
    }
  }

  // % flex nacional: alinhar ao H1 de cidades/estados-proporcao-flex.
  if (indicador === "flex-pct" && !comGeo && !asc) {
    if (escopo === "municipios") {
      candidatos.push("Cidades com maior proporção de carros flex no Brasil");
      candidatos.push("Cidades com maior proporção de carros flex");
      candidatos.push("Maior proporção de flex por município");
    } else {
      candidatos.push("Estados com maior proporção de carros flex no Brasil");
      candidatos.push("Estados com maior proporção de carros flex");
      candidatos.push("Maior proporção de flex por estado");
    }
  }

  // % gasolina nacional: alinhar ao H1 de cidades/estados-proporcao-gasolina.
  // "veículos a gasolina" estoura o limite SERP com o sufixo do site —
  // manter variantes mais curtas que ainda soem naturais.
  if (indicador === "gasolina-pct" && !comGeo && !asc) {
    if (escopo === "municipios") {
      candidatos.push(
        "Cidades com maior proporção de veículos a gasolina no Brasil",
      );
      candidatos.push("Cidades com maior proporção de veículos a gasolina");
      candidatos.push("Cidades com maior proporção de gasolina no Brasil");
      candidatos.push("Cidades com maior proporção de gasolina");
      candidatos.push("Maior proporção de veículos a gasolina");
      candidatos.push("Maior proporção de gasolina por município");
    } else {
      candidatos.push(
        "Estados com maior proporção de veículos a gasolina no Brasil",
      );
      candidatos.push("Estados com maior proporção de veículos a gasolina");
      candidatos.push("Estados com maior proporção de gasolina no Brasil");
      candidatos.push("Estados com maior proporção de gasolina");
      candidatos.push("Maior proporção de veículos a gasolina");
      candidatos.push("Maior proporção de gasolina por estado");
    }
  }

  // Sem "Ranking de" primeiro quando há porte/geo — cabe o detalhe no SERP.
  for (const s of sujeitos) {
    candidatos.push(`${capitalizarSeo(s)} com ${comparativo}`);
  }
  for (const s of sujeitos) {
    candidatos.push(`Ranking de ${s} com ${comparativo}`);
  }
  candidatos.push(`${capitalizarSeo(comparativo)} — ${curto}`);
  candidatos.push(capitalizarSeo(comparativo));

  return tituloDentroDoLimite(...candidatos);
}

/**
 * Descrição natural do ranking territorial com filtro.
 * Reflete `indicador`/`tipo`, `ord=valor-asc`, `porte` e `uf`/`regiao`.
 * Sem filtro real → `null` (chamador usa a description padrão).
 *
 * Com `porte` + geo + `ord=valor-asc` a redação fica concisa para caber
 * inteira no limite SERP (sem corte em preposição/conjunção solta).
 */
export function descricaoRankingTerritorioBusca(
  escopo: "municipios" | "estados",
  ctx: ContextoSeoMetadados = {},
): string | null {
  const recorte = recorteRankingSeo(ctx, escopo);
  const tipo = recorte.tipo;
  const indicador = recorte.indicador;
  const asc = Boolean(ctx.rankingOrdemAsc);
  const frotaAntiga =
    Boolean(ctx.rankingOrdemDesc) && indicador === "idade-media";
  const porte =
    escopo === "municipios" ? porteRankingSeoValido(ctx.porteRanking) : null;
  if (!indicador && !tipo && !porte && !asc && !frotaAntiga) return null;
  if (
    tipo &&
    !rotuloTipoRankingSeo(tipo) &&
    !indicador &&
    !porte &&
    !asc &&
    !frotaAntiga
  ) {
    return null;
  }

  const comGeo = Boolean(porte || asc);
  const comparativo = comparativoRankingTerritorioSeo(
    indicador,
    tipo,
    asc,
    frotaAntiga,
  );
  const sujeitos = sujeitosRankingTerritorioSeo(escopo, porte, ctx, comGeo);
  const sujeito =
    sujeitos[0] ?? (escopo === "municipios" ? "cidades" : "estados");
  const fonteLonga = "dados oficiais da SENATRAN e do IBGE";
  const fonteCurta = "dados SENATRAN e IBGE";
  const quem = capitalizarSeo(sujeito);

  /** Candidatos do mais específico ao mais curto; sempre ≤ limite. */
  const escolher = (...frases: string[]): string =>
    descricaoDentroDoLimite(...frases);

  if (indicador === "automoveis-por-mil") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil: menores taxas de automóveis por 1.000 habitantes, com ${fonteLonga}.`
        : `Ranking de ${sujeito} com ${comparativo} no Brasil: automóveis por 1.000 habitantes, com ${fonteLonga}.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menores taxas de automóveis por 1.000 hab., com ${fonteLonga}.`
        : `Ranking de ${sujeito} com ${comparativo}: automóveis por 1.000 habitantes, com ${fonteLonga}.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor taxa de carros/1.000 hab. — ${fonteCurta}.`
        : `Ranking de ${sujeito} com ${comparativo}: carros por 1.000 hab. — ${fonteCurta}.`,
      `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }
  if (indicador === "motocicletas-por-mil") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil: menores taxas de motocicletas por 1.000 habitantes, com ${fonteLonga}.`
        : `Ranking de ${sujeito} com ${comparativo} no Brasil: motocicletas por 1.000 habitantes, com ${fonteLonga}.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menores taxas de motocicletas por 1.000 hab., com ${fonteLonga}.`
        : `Ranking de ${sujeito} com ${comparativo}: motocicletas por 1.000 habitantes, com ${fonteLonga}.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor taxa de motos/1.000 hab. — ${fonteCurta}.`
        : `Ranking de ${sujeito} com ${comparativo}: motos por 1.000 hab. — ${fonteCurta}.`,
      `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }
  if (indicador === "por-mil" && !tipo) {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil: menor densidade da frota por 1.000 habitantes, com ${fonteLonga}.`
        : `Ranking de ${sujeito} com ${comparativo} no Brasil: densidade da frota por 1.000 habitantes, com ${fonteLonga}.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor densidade da frota por 1.000 hab., com ${fonteLonga}.`
        : `Ranking de ${sujeito} com ${comparativo}: densidade da frota por 1.000 habitantes, com ${fonteLonga}.`,
      `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }
  if (indicador === "motos-pct") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil — menor participação de motocicletas na frota, com indicadores oficiais SENATRAN e população do IBGE.`
        : `Ranking de ${sujeito} com maior participação de motocicletas na frota no Brasil — indicadores oficiais SENATRAN e população do IBGE.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor participação de motos na frota — SENATRAN e IBGE.`
        : `Ranking de ${sujeito} com maior participação de motos na frota — SENATRAN e IBGE.`,
      `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }
  if (indicador === "crescimento") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil: menor variação oficial SENATRAN na série histórica, com população do IBGE.`
        : `Ranking de ${sujeito} com ${comparativo} no Brasil: variação oficial SENATRAN na série histórica, com população do IBGE.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor variação SENATRAN na série histórica, com IBGE.`
        : `Ranking de ${sujeito} com ${comparativo}: variação SENATRAN na série histórica, com IBGE.`,
      `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }
  if (indicador === "eletricos") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} na frota no Brasil — dados oficiais SENATRAN (combustível) e IBGE.`
        : `Ranking de ${sujeito} com maior fatia de elétricos e híbridos na frota no Brasil — dados oficiais SENATRAN (combustível) e IBGE.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo} na frota — SENATRAN (combustível) e IBGE.`
        : `Ranking de ${sujeito} com maior fatia de elétricos e híbridos na frota — SENATRAN e IBGE.`,
      `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }
  if (indicador === "eletricos-pct") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil — menor participação de elétricos e híbridos na frota, com dados oficiais SENATRAN e população do IBGE.`
        : `Ranking de ${sujeito} com maior participação de elétricos e híbridos na frota no Brasil — dados oficiais SENATRAN e população do IBGE.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor participação de elétricos e híbridos na frota — SENATRAN e IBGE.`
        : `Ranking de ${sujeito} com maior participação de elétricos e híbridos na frota — SENATRAN e IBGE.`,
      `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }
  if (indicador === "diesel-pct") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil — menor participação de veículos a diesel na frota (categoria Diesel SENATRAN), com população do IBGE.`
        : escopo === "estados"
          ? `Estados com maior proporção de veículos a diesel no Brasil — categoria Diesel SENATRAN (slug diesel), com população do IBGE.`
          : `Cidades com maior proporção de veículos a diesel no Brasil — categoria Diesel SENATRAN (slug diesel), com população do IBGE.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor participação de diesel na frota — SENATRAN e IBGE.`
        : `Ranking de ${sujeito} com maior proporção de veículos a diesel na frota — SENATRAN e IBGE.`,
      `${quem} com ${comparativo} — ranking SENATRAN (combustível) e IBGE.`,
    );
  }
  if (indicador === "flex-pct") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil — menor participação de veículos flex na frota (categoria Álcool / Gasolina SENATRAN), com população do IBGE.`
        : escopo === "estados"
          ? `Estados com maior proporção de carros flex no Brasil — categoria Álcool / Gasolina (flex) SENATRAN (slug alcool-gasolina), com população do IBGE.`
          : `Cidades com maior proporção de carros flex no Brasil — categoria Álcool / Gasolina (flex) SENATRAN (slug alcool-gasolina), com população do IBGE.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor participação de flex na frota — SENATRAN e IBGE.`
        : `Ranking de ${sujeito} com maior proporção de veículos flex na frota — SENATRAN e IBGE.`,
      `${quem} com ${comparativo} — ranking SENATRAN (combustível) e IBGE.`,
    );
  }
  if (indicador === "gasolina-pct") {
    return escolher(
      asc
        ? `Ranking de ${sujeito} com ${comparativo} no Brasil — menor participação de veículos a gasolina na frota (categoria Gasolina SENATRAN), com população do IBGE.`
        : escopo === "estados"
          ? `Estados com maior proporção de veículos a gasolina no Brasil — categoria Gasolina SENATRAN (slug gasolina), com população do IBGE.`
          : `Cidades com maior proporção de veículos a gasolina no Brasil — categoria Gasolina SENATRAN (slug gasolina), com população do IBGE.`,
      asc
        ? `Ranking de ${sujeito} com ${comparativo}: menor participação de gasolina na frota — SENATRAN e IBGE.`
        : `Ranking de ${sujeito} com maior proporção de veículos a gasolina na frota — SENATRAN e IBGE.`,
      `${quem} com ${comparativo} — ranking SENATRAN (combustível) e IBGE.`,
    );
  }
  if (indicador === "idade-media") {
    const alvo = frotaAntiga ? "antiga" : "nova";
    return escolher(
      `Estados com a frota mais ${alvo} do Brasil: idade média pelo ano de fabricação (SENATRAN), com população do IBGE.`,
      `Ranking de ${sujeito} com ${comparativo} no Brasil: idade média da frota pelo ano de fabricação (SENATRAN), com população do IBGE.`,
      `Ranking de ${sujeito} com ${comparativo}: idade média da frota pelo ano de fabricação — SENATRAN e IBGE.`,
      `${quem} com ${comparativo} — idade média da frota (SENATRAN).`,
    );
  }

  if (tipo) {
    const rotulo = rotuloTipoRankingSeo(tipo);
    if (!rotulo) {
      // Sem tipo legível: cai no padrão frota (porte / ord).
    } else if (indicador === "por-mil") {
      return escolher(
        `Ranking de ${sujeito} com ${comparativo} no Brasil: densidade por 1.000 habitantes (tipo SENATRAN), com ${fonteLonga}.`,
        `Ranking de ${sujeito} com ${comparativo}: densidade por 1.000 hab. (tipo SENATRAN) — ${fonteCurta}.`,
        `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
      );
    } else if (indicador === "tipo-pct") {
      return escolher(
        `Ranking de ${sujeito} com ${comparativo} no Brasil: participação do tipo SENATRAN, com ${fonteLonga}.`,
        `Ranking de ${sujeito} com ${comparativo}: participação do tipo SENATRAN — ${fonteCurta}.`,
        `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
      );
    } else {
      return escolher(
        `Ranking de ${sujeito} com ${comparativo} no Brasil: frota registrada por tipo SENATRAN, densidade e participação — ${fonteLonga}.`,
        `Ranking de ${sujeito} com ${comparativo}: frota por tipo SENATRAN, densidade e participação — ${fonteCurta}.`,
        `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
      );
    }
  }

  // Padrão (frota total) ± porte ± geo ± ordem crescente.
  if (escopo === "estados") {
    return escolher(
      asc
        ? `${quem} com ${comparativo} no Brasil: frota registrada, densidade e participação — ${fonteLonga}; ordenação crescente.`
        : `${quem} com ${comparativo} no Brasil: frota registrada, densidade e participação — ${fonteLonga}.`,
      asc
        ? `${quem} com ${comparativo}: frota, densidade e participação — ${fonteCurta}; ordem crescente.`
        : `${quem} com ${comparativo}: frota, densidade e participação — ${fonteCurta}.`,
      `${quem} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }

  // Municípios: candidatos longos → curtos para caber com porte + UF/região.
  const candidatos: string[] = [];
  for (const s of sujeitos) {
    const q = capitalizarSeo(s);
    if (asc) {
      candidatos.push(
        `${q} com ${comparativo} no Brasil: ordem crescente (menor frota primeiro), com ${fonteLonga}.`,
      );
      candidatos.push(
        `${q} com ${comparativo}: menor frota primeiro — ${fonteLonga}.`,
      );
      candidatos.push(
        `${q} com ${comparativo}: menor frota primeiro — ${fonteCurta}.`,
      );
    } else {
      candidatos.push(
        `${q} com ${comparativo} no Brasil: frota por município, densidade e participação, com ${fonteLonga}.`,
      );
      candidatos.push(
        `${q} com ${comparativo}: frota, densidade e participação — ${fonteLonga}.`,
      );
      candidatos.push(
        `${q} com ${comparativo}: frota, densidade e participação — ${fonteCurta}.`,
      );
    }
    candidatos.push(
      `${q} com ${comparativo} — ranking SENATRAN e população do IBGE.`,
    );
  }
  return escolher(...candidatos);
}

/**
 * Aba `?tipo=` do ranking de marcas/modelos (`#/ranking`, `#/ranking/:uf`).
 * Espelha `TipoRankingMM` em `ranking-mm.ts` (só `marcas` | `modelos`).
 */
export type TipoRankingMmSeo = "marcas" | "modelos";

/** Aceita só `marcas` / `modelos`; vazio/desconhecido → null. */
export function tipoRankingMmSeoValido(
  bruto: string | null | undefined,
): TipoRankingMmSeo | null {
  const s = (bruto ?? "").trim().toLowerCase();
  if (s === "marcas" || s === "modelos") return s;
  return null;
}

/**
 * Recorte SEO efetivo do ranking MM: só aba real; `com_modelo` só na
 * aba modelos (mesma regra de `hashRankingMM`).
 */
export function recorteRankingMmSeo(ctx: ContextoSeoMetadados): {
  tipo: TipoRankingMmSeo | null;
  comModelo: boolean;
} {
  const tipo = tipoRankingMmSeoValido(ctx.tipoRankingMm);
  const comModelo = Boolean(tipo === "modelos" && ctx.comModeloRankingMm);
  return { tipo, comModelo };
}

/**
 * Hash canônico de `#/ranking` / `#/ranking/:uf` com `?tipo=` MM real
 * (e `?com_modelo=1` só na aba modelos; `?exclusivas=` quando ativo).
 * Carros exclusivos → `exclusivas=1` (legado de `hashRankingMM`);
 * motos → `exclusivas=motos`.
 */
export function hashRankingMmSeo(
  uf: string | null | undefined,
  ctx: ContextoSeoMetadados = {},
): string {
  const base = uf ? "#/ranking/" + uf.trim().toLowerCase() : "#/ranking";
  const { tipo, comModelo } = recorteRankingMmSeo(ctx);
  const exclusivas = exclusivasRankingMmSeoValido(ctx.exclusivasRankingMm);
  if (!tipo && !exclusivas) return base;
  const p = new URLSearchParams();
  if (tipo) p.set("tipo", tipo);
  if (comModelo) p.set("com_modelo", "1");
  if (exclusivas === "carros") p.set("exclusivas", "1");
  else if (exclusivas === "motos") p.set("exclusivas", "motos");
  const qs = p.toString().replace(/\+/g, "%20");
  return qs ? `${base}?${qs}` : base;
}

/** Locativo pt-BR do ranking MM: `"no Brasil"` ou `"em São Paulo"` / `"em SP"`. */
function lugarRankingMmSeo(
  uf: string | null | undefined,
  ctx: ContextoSeoMetadados = {},
): string {
  const u = (uf ?? ctx.uf ?? "").trim().toUpperCase();
  if (!u) return "no Brasil";
  const nome = ctx.nomeEstado?.trim() || nomeUfSeo(u);
  return locativoEstadoSeo(nome, u);
}

/**
 * Título natural de `#/ranking` / `#/ranking/:uf` com `?tipo=marcas|modelos`
 * (e `?exclusivas=carros|motos` nas abas marcas/modelos).
 * Sem aba real → `null` (chamador usa o título padrão da rota).
 * `?com_modelo=1` não muda o título (só a canonical).
 * Carros exclusivos e motos exclusivas ficam estritamente separados.
 */
export function tituloRankingMmBusca(
  uf: string | null | undefined,
  ctx: ContextoSeoMetadados = {},
): string | null {
  const { tipo } = recorteRankingMmSeo(ctx);
  if (!tipo) return null;
  const lugar = lugarRankingMmSeo(uf, ctx);
  const u = (uf ?? ctx.uf ?? "").trim().toUpperCase();
  const sigla = u || null;
  const exclusivas = exclusivasRankingMmSeoValido(ctx.exclusivasRankingMm);

  if (tipo === "marcas" && exclusivas === "motos") {
    return tituloDentroDoLimite(
      `Marcas de motos exclusivas ${lugar}`,
      `Ranking de marcas de motos exclusivas ${lugar}`,
      sigla
        ? `Marcas de motos exclusivas em ${sigla}`
        : "Marcas de motos exclusivas no Brasil",
      sigla ? `Motos exclusivas em ${sigla}` : "Marcas de motos exclusivas",
    );
  }

  if (tipo === "marcas" && exclusivas === "carros") {
    return tituloDentroDoLimite(
      `Marcas de carros exclusivos ${lugar}`,
      `Ranking de marcas de carros exclusivos ${lugar}`,
      sigla
        ? `Marcas de carros exclusivos em ${sigla}`
        : "Marcas de carros exclusivos no Brasil",
      sigla ? `Carros exclusivos em ${sigla}` : "Marcas de carros exclusivos",
    );
  }

  if (tipo === "modelos" && exclusivas === "motos") {
    return tituloDentroDoLimite(
      `Modelos de motos exclusivas ${lugar}`,
      `Ranking de modelos de motos exclusivas ${lugar}`,
      sigla
        ? `Modelos de motos exclusivas em ${sigla}`
        : "Modelos de motos exclusivas no Brasil",
      sigla ? `Motos exclusivas em ${sigla}` : "Modelos de motos exclusivas",
    );
  }

  if (tipo === "modelos" && exclusivas === "carros") {
    return tituloDentroDoLimite(
      `Modelos de carros exclusivos ${lugar}`,
      `Ranking de modelos de carros exclusivos ${lugar}`,
      sigla
        ? `Modelos de carros exclusivos em ${sigla}`
        : "Modelos de carros exclusivos no Brasil",
      sigla ? `Carros exclusivos em ${sigla}` : "Modelos de carros exclusivos",
    );
  }

  if (tipo === "modelos") {
    return tituloDentroDoLimite(
      `Ranking de modelos mais registrados ${lugar}`,
      `Modelos mais registrados ${lugar}`,
      sigla ? `Ranking de modelos em ${sigla}` : "Ranking de modelos no Brasil",
      sigla ? `Modelos em ${sigla}` : "Ranking de modelos",
    );
  }

  return tituloDentroDoLimite(
    `Ranking de marcas mais registradas ${lugar}`,
    `Marcas mais registradas ${lugar}`,
    sigla ? `Ranking de marcas em ${sigla}` : "Ranking de marcas no Brasil",
    sigla ? `Marcas em ${sigla}` : "Ranking de marcas",
  );
}

/**
 * Descrição natural do ranking MM com `?tipo=marcas|modelos`
 * (e `?exclusivas=` nas abas marcas/modelos). Sem aba real → `null`.
 * `?com_modelo=1` não muda a description. Carros ≠ motos.
 */
export function descricaoRankingMmBusca(
  uf: string | null | undefined,
  ctx: ContextoSeoMetadados = {},
): string | null {
  const { tipo } = recorteRankingMmSeo(ctx);
  if (!tipo) return null;
  const lugar = lugarRankingMmSeo(uf, ctx);
  const u = (uf ?? ctx.uf ?? "").trim().toUpperCase();
  const lugarDesc = u && lugar !== "no Brasil" ? `${lugar} (${u})` : lugar;
  const fonte = "dados oficiais da SENATRAN";
  const exclusivas = exclusivasRankingMmSeoValido(ctx.exclusivasRankingMm);

  if (tipo === "marcas" && exclusivas === "motos") {
    return (
      `Ranking de marcas de motos exclusivas e de luxo ${lugarDesc}: ` +
      `Harley-Davidson, Ducati, Triumph e outras — sem misturar carros. ` +
      `Dados oficiais da SENATRAN.`
    );
  }

  if (tipo === "marcas" && exclusivas === "carros") {
    return (
      `Ranking de marcas de carros exclusivos e de luxo ${lugarDesc}: ` +
      `Ferrari, Porsche, Lamborghini e outras — sem misturar motos. ` +
      `Dados oficiais da SENATRAN.`
    );
  }

  if (tipo === "modelos" && exclusivas === "motos") {
    return (
      `Ranking de modelos de motos exclusivas e de luxo ${lugarDesc}: ` +
      `Harley-Davidson, Ducati, Triumph e outros — sem misturar carros. ` +
      `Dados oficiais da SENATRAN.`
    );
  }

  if (tipo === "modelos" && exclusivas === "carros") {
    return (
      `Ranking de modelos de carros exclusivos e de luxo ${lugarDesc}: ` +
      `Porsche Cayenne, Macan, 911, Ferrari e outros — sem misturar motos. ` +
      `Dados oficiais da SENATRAN.`
    );
  }

  if (tipo === "modelos") {
    return (
      `Ranking de modelos de veículos mais registrados ${lugarDesc}: ` +
      `quantos veículos por modelo na frota — ${fonte}.`
    );
  }
  return (
    `Ranking de marcas de veículos mais registradas ${lugarDesc}: ` +
    `quantos veículos por marca na frota — ${fonte}.`
  );
}

/**
 * Abas de `#/comparar/…` com duelo via `?itens=` refletido no SEO.
 * (Cidades usam `?cidades=` à parte.)
 */
export type AbaCompararSeo = "estados" | "regioes" | "marcas" | "modelos";

/** Espelho de `MAX_ITENS` / `MAX_REGIOES` / `MAX_CIDADES` na SPA. */
const MAX_ITENS_COMPARAR_SEO = 3;
const MAX_REGIOES_COMPARAR_SEO = 5;
const MAX_CIDADES_COMPARAR_SEO = 3;
const SLUG_MARCA_COMPARAR_SEO = /^[a-z0-9-]+$/;
const RE_CODIGO_IBGE_COMPARAR_SEO = /^\d{7}$/;
/** Slug canônico RENAVAM genérico — nunca entra em duelo SEO de modelos. */
const SLUG_SEM_MODELO_COMPARAR_SEO = "sem-modelo-informado";

/** Aceita só abas com duelo `?itens=` no SEO. */
export function abaCompararSeoValida(
  bruto: string | null | undefined,
): AbaCompararSeo | null {
  const s = (bruto ?? "").trim().toLowerCase();
  if (s === "estados" || s === "regioes" || s === "marcas" || s === "modelos") {
    return s;
  }
  return null;
}

/**
 * Sanitiza itens de duelo por aba (UF IBGE, região IBGE, slug de marca ou
 * `marca/modelo`). Remove vazios/inválidos/repetidos, exclui sempre
 * `"Sem modelo informado"` e aplica o teto da SPA.
 */
export function itensCompararSeoValidos(
  aba: AbaCompararSeo,
  itens: readonly string[] | null | undefined,
): string[] {
  if (!itens?.length) return [];
  const out: string[] = [];
  const max =
    aba === "regioes" ? MAX_REGIOES_COMPARAR_SEO : MAX_ITENS_COMPARAR_SEO;
  for (const bruto of itens) {
    if (aba === "estados") {
      const u = String(bruto ?? "")
        .trim()
        .toUpperCase();
      if (!NOMES_UF[u] || out.includes(u)) continue;
      out.push(u);
    } else if (aba === "regioes") {
      const s = String(bruto ?? "")
        .trim()
        .toLowerCase();
      if (!NOMES_REGIAO[s] || out.includes(s)) continue;
      out.push(s);
    } else if (aba === "modelos") {
      const s = String(bruto ?? "")
        .trim()
        .toLowerCase();
      const partes = s.split("/");
      if (partes.length !== 2) continue;
      const marca = partes[0]!;
      const modelo = partes[1]!;
      if (
        !SLUG_MARCA_COMPARAR_SEO.test(marca) ||
        !SLUG_MARCA_COMPARAR_SEO.test(modelo)
      ) {
        continue;
      }
      // Nunca indexar a entrada genérica RENAVAM.
      if (modelo === SLUG_SEM_MODELO_COMPARAR_SEO) continue;
      if (eNomeSemModeloInformadoSeo(modelo.replace(/-/g, " "))) continue;
      if (out.includes(s)) continue;
      out.push(s);
    } else {
      const s = String(bruto ?? "")
        .trim()
        .toLowerCase();
      if (!SLUG_MARCA_COMPARAR_SEO.test(s) || out.includes(s)) continue;
      out.push(s);
    }
    if (out.length >= max) break;
  }
  return out;
}

/** Rótulos curtos (UF/slug) e longos (nome) para títulos de duelo. */
function rotulosCompararSeo(
  aba: AbaCompararSeo,
  itens: readonly string[],
): { curtos: string[]; longos: string[] } {
  if (aba === "estados") {
    const curtos = itens.map((u) => u.toUpperCase());
    return {
      curtos,
      longos: curtos.map((u) => nomeUfSeo(u) || u),
    };
  }
  if (aba === "regioes") {
    const longos = itens.map((s) => nomeRegiaoSeo(s));
    return { curtos: longos, longos };
  }
  if (aba === "modelos") {
    // Curtos = só o modelo ("Gol"); longos = marca + modelo ("Volkswagen Gol").
    const curtos: string[] = [];
    const longos: string[] = [];
    for (const chave of itens) {
      const [marcaSlug, modeloSlug] = chave.split("/");
      const modelo = rotuloSlugSeo(modeloSlug ?? "");
      const marca = rotuloSlugSeo(marcaSlug ?? "");
      curtos.push(modelo || chave);
      longos.push(marca && modelo ? `${marca} ${modelo}` : modelo || chave);
    }
    return { curtos, longos };
  }
  const longos = itens.map((s) => rotuloSlugSeo(s));
  return { curtos: longos, longos };
}

/** `"SP e RJ"` / `"SP, RJ e MG"`. */
function juntarItensPtSeo(itens: readonly string[]): string {
  if (itens.length <= 1) return itens[0] ?? "";
  if (itens.length === 2) return `${itens[0]} e ${itens[1]}`;
  return `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;
}

/** `"SP × RJ"` ou `"SP × RJ (+1)"` para 3+. */
function dueloCompactoSeo(itens: readonly string[]): string {
  if (itens.length <= 2) return itens.join(" × ");
  return `${itens[0]} × ${itens[1]} (+${itens.length - 2})`;
}

/**
 * Hash canônico de `#/comparar/{aba}` com `?itens=` só quando há ≥2
 * itens válidos (hub sem query permanece o padrão).
 */
export function hashCompararSeo(
  aba: AbaCompararSeo,
  itens: readonly string[] | null | undefined,
): string {
  const base = "#/comparar/" + aba;
  const lista = itensCompararSeoValidos(aba, itens);
  if (lista.length < 2) return base;
  return `${base}?itens=${lista.join(",")}`;
}

/**
 * Título natural de duelo ativo (`?itens=` com ≥2 válidos).
 * Sem duelo real → `null` (chamador usa o título padrão da aba).
 */
export function tituloCompararDueloBusca(
  aba: AbaCompararSeo,
  itens: readonly string[] | null | undefined,
): string | null {
  const lista = itensCompararSeoValidos(aba, itens);
  if (lista.length < 2) return null;
  const { curtos, longos } = rotulosCompararSeo(aba, lista);
  const caudaLonga =
    aba === "marcas"
      ? "comparar marcas no Brasil"
      : aba === "modelos"
        ? "comparar modelos"
        : "comparar frota de carros";
  const caudaCurta =
    aba === "marcas"
      ? "comparar marcas"
      : aba === "modelos"
        ? "comparar modelos"
        : "comparar frota";
  const candidatos: string[] = [];

  if (lista.length === 2) {
    // Modelos: prioriza só o nome do modelo ("Gol × Uno"); marca+modelo
    // entra se couber (rótulo real da SPA já inclui a marca).
    if (aba === "modelos") {
      candidatos.push(`${curtos[0]} × ${curtos[1]}: ${caudaLonga}`);
      candidatos.push(`${curtos[0]} × ${curtos[1]}: ${caudaCurta}`);
      candidatos.push(`${longos[0]} × ${longos[1]}: ${caudaLonga}`);
      candidatos.push(`${longos[0]} × ${longos[1]}: ${caudaCurta}`);
    } else {
      candidatos.push(`${longos[0]} × ${longos[1]}: ${caudaLonga}`);
      candidatos.push(`${longos[0]} × ${longos[1]}: ${caudaCurta}`);
    }
  } else if (aba === "modelos") {
    // 3+: forma compacta "Gol, Uno e +1" (cabe melhor no limite SERP).
    const extra = lista.length - 2;
    candidatos.push(`${curtos[0]}, ${curtos[1]} e +${extra}: ${caudaLonga}`);
    candidatos.push(`${curtos[0]}, ${curtos[1]} e +${extra}: ${caudaCurta}`);
    candidatos.push(`${juntarItensPtSeo(curtos)}: ${caudaLonga}`);
    candidatos.push(`${juntarItensPtSeo(longos)}: ${caudaLonga}`);
  }

  candidatos.push(`${juntarItensPtSeo(curtos)}: ${caudaLonga}`);
  candidatos.push(`${juntarItensPtSeo(curtos)}: ${caudaCurta}`);
  candidatos.push(`${dueloCompactoSeo(curtos)}: ${caudaLonga}`);
  candidatos.push(`${dueloCompactoSeo(curtos)}: ${caudaCurta}`);
  if (aba === "modelos") {
    candidatos.push(`${dueloCompactoSeo(longos)}: ${caudaCurta}`);
    candidatos.push(dueloCompactoSeo(longos));
  }
  candidatos.push(dueloCompactoSeo(curtos));
  candidatos.push(juntarItensPtSeo(curtos));

  return tituloDentroDoLimite(...candidatos);
}

/**
 * Descrição natural do duelo ativo. Sem ≥2 itens válidos → `null`.
 */
export function descricaoCompararDueloBusca(
  aba: AbaCompararSeo,
  itens: readonly string[] | null | undefined,
): string | null {
  const lista = itensCompararSeoValidos(aba, itens);
  if (lista.length < 2) return null;
  const { curtos, longos } = rotulosCompararSeo(aba, lista);
  const fonte = "dados oficiais da SENATRAN";

  if (aba === "marcas") {
    const marcas = juntarItensPtSeo(longos);
    return (
      `Compare ${marcas} na frota brasileira: quantos veículos ` +
      `cada marca tem, perfil SENATRAN e placar lado a lado com ${fonte}.`
    );
  }
  if (aba === "modelos") {
    // 2: cita marca+modelo; 3+: forma compacta para caber em ≤155.
    const nomes =
      lista.length === 2
        ? juntarItensPtSeo(longos)
        : `${longos[0]}, ${longos[1]} e +${lista.length - 2}`;
    if (lista.length === 2) {
      return (
        `Compare ${nomes} na frota brasileira: duelo lado a lado ` +
        `com totais, perfil SENATRAN e ${fonte}.`
      );
    }
    return (
      `Compare ${nomes} na frota brasileira: duelo com totais, ` +
      `perfil SENATRAN e ${fonte}.`
    );
  }
  if (aba === "regioes") {
    const regioes = juntarItensPtSeo(longos);
    return (
      `Compare a frota das regiões ${regioes}: totais, perfil ` +
      `SENATRAN, exclusivos e duelo lado a lado com ${fonte} e do IBGE.`
    );
  }
  // Estados: cita siglas (compacto) e reforça o duelo territorial.
  const ufs = juntarItensPtSeo(curtos);
  return (
    `Compare a frota de carros entre ${ufs}: totais, perfil ` +
    `SENATRAN, exclusivos e duelo lado a lado com ${fonte} e do IBGE.`
  );
}

/**
 * Sanitiza códigos IBGE de `#/comparar?cidades=` (7 dígitos, únicos, ≤3).
 * Não resolve nomes — só o formato da query/SPA.
 */
export function cidadesCompararSeoValidas(
  codigos: readonly string[] | null | undefined,
): string[] {
  if (!codigos?.length) return [];
  const out: string[] = [];
  for (const bruto of codigos) {
    const c = String(bruto ?? "").trim();
    if (!RE_CODIGO_IBGE_COMPARAR_SEO.test(c) || out.includes(c)) continue;
    out.push(c);
    if (out.length >= MAX_CIDADES_COMPARAR_SEO) break;
  }
  return out;
}

/**
 * Mantém só municípios com código IBGE + nome + UF reais (já resolvidos
 * da base). Sem inventar topônimo nem sigla.
 */
export function cidadesCompararSeoResolvidas(
  cidades: readonly CidadeCompararSeo[] | null | undefined,
): CidadeCompararSeo[] {
  if (!cidades?.length) return [];
  const out: CidadeCompararSeo[] = [];
  const vistos = new Set<string>();
  for (const bruto of cidades) {
    const codigo = String(bruto?.codigo ?? "").trim();
    const nome = String(bruto?.nome ?? "").trim();
    const uf = String(bruto?.uf ?? "")
      .trim()
      .toUpperCase();
    if (!RE_CODIGO_IBGE_COMPARAR_SEO.test(codigo) || vistos.has(codigo))
      continue;
    if (!nome || !/^[A-Z]{2}$/.test(uf) || !NOMES_UF[uf]) continue;
    vistos.add(codigo);
    out.push({ codigo, nome, uf });
    if (out.length >= MAX_CIDADES_COMPARAR_SEO) break;
  }
  return out;
}

/** Rótulo `"São Paulo (SP)"` a partir de nome/UF já resolvidos. */
function rotuloCidadeCompararSeo(c: CidadeCompararSeo): string {
  return `${c.nome} (${c.uf})`;
}

/**
 * Hash canônico de `#/comparar` com `?cidades=` só quando há ≥2 códigos
 * IBGE válidos (hub sem query permanece o padrão).
 */
export function hashCompararCidadesSeo(
  codigos: readonly string[] | null | undefined,
): string {
  const lista = cidadesCompararSeoValidas(codigos);
  if (lista.length < 2) return "#/comparar";
  return `#/comparar?cidades=${lista.join(",")}`;
}

/**
 * URL canônica do hub `#/comparar` (aba padrão de cidades sem duelo).
 * Ex.: `https://…/quantos-carros/comparar/`.
 * Com ≥2 códigos IBGE em `?cidades=` ou outras abas → `undefined`
 * (canonical permanece hash SPA).
 */
export function urlCanonicoCompararSeo(
  aba: string = "cidades",
  codigos: readonly string[] | null | undefined = [],
): string | undefined {
  if (aba !== "cidades") return undefined;
  if (hashCompararCidadesSeo(codigos) !== "#/comparar") return undefined;
  return `${URL_SITE}comparar/`;
}

/**
 * Título natural de duelo de cidades (`?cidades=` com ≥2 resolvidas).
 * Sem duelo real → `null` (chamador usa o hub da aba).
 */
export function tituloCompararCidadesDueloBusca(
  cidades: readonly CidadeCompararSeo[] | null | undefined,
): string | null {
  const lista = cidadesCompararSeoResolvidas(cidades);
  if (lista.length < 2) return null;
  const comUf = lista.map(rotuloCidadeCompararSeo);
  const soNome = lista.map((c) => c.nome);
  const caudaLonga = "comparar frota";
  const caudaCurta = "comparar";
  const candidatos: string[] = [];

  if (lista.length === 2) {
    candidatos.push(`${comUf[0]} × ${comUf[1]}: ${caudaLonga}`);
    candidatos.push(`${comUf[0]} × ${comUf[1]}: ${caudaCurta}`);
    candidatos.push(`${soNome[0]} × ${soNome[1]}: ${caudaLonga}`);
    candidatos.push(`${soNome[0]} × ${soNome[1]}: ${caudaCurta}`);
  } else {
    // 3+: forma compacta "A, B e +1" (cabe melhor no limite SERP).
    const extra = lista.length - 2;
    candidatos.push(`${comUf[0]}, ${comUf[1]} e +${extra}: ${caudaLonga}`);
    candidatos.push(`${comUf[0]}, ${comUf[1]} e +${extra}: ${caudaCurta}`);
    candidatos.push(`${juntarItensPtSeo(comUf)}: ${caudaLonga}`);
    candidatos.push(`${juntarItensPtSeo(soNome)}: ${caudaLonga}`);
  }

  candidatos.push(`${juntarItensPtSeo(comUf)}: ${caudaLonga}`);
  candidatos.push(`${juntarItensPtSeo(comUf)}: ${caudaCurta}`);
  candidatos.push(`${dueloCompactoSeo(comUf)}: ${caudaLonga}`);
  candidatos.push(`${dueloCompactoSeo(comUf)}: ${caudaCurta}`);
  candidatos.push(dueloCompactoSeo(comUf));
  candidatos.push(dueloCompactoSeo(soNome));
  candidatos.push(juntarItensPtSeo(comUf));
  candidatos.push(juntarItensPtSeo(soNome));

  return tituloDentroDoLimite(...candidatos);
}

/**
 * Descrição natural do duelo de cidades. Sem ≥2 resolvidas → `null`.
 * Cita nomes reais e fontes SENATRAN/IBGE — sem inventar totais.
 * Com 3+ cidades, usa forma compacta (`A, B e +N`) para caber em ≤155.
 */
export function descricaoCompararCidadesDueloBusca(
  cidades: readonly CidadeCompararSeo[] | null | undefined,
): string | null {
  const lista = cidadesCompararSeoResolvidas(cidades);
  if (lista.length < 2) return null;
  const comUf = lista.map(rotuloCidadeCompararSeo);
  const nomes =
    lista.length === 2
      ? juntarItensPtSeo(comUf)
      : `${comUf[0]}, ${comUf[1]} e +${lista.length - 2}`;
  if (lista.length === 2) {
    return (
      `Compare a frota de ${nomes}: totais, perfil SENATRAN, ` +
      `exclusivos e duelo lado a lado com dados oficiais da SENATRAN e do IBGE.`
    );
  }
  // 3+: template mais curto para caber em ≤155 com nomes longos.
  return (
    `Compare a frota de ${nomes}: totais, perfil SENATRAN, ` +
    `exclusivos e duelo com dados oficiais da SENATRAN e do IBGE.`
  );
}

export type ItemBreadcrumbSeo = { nome: string; url: string };

/** BreadcrumbList Schema.org a partir de itens. */
export function jsonLdBreadcrumbBusca(itens: ItemBreadcrumbSeo[]): {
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

/**
 * Dataset Schema.org (fonte SENATRAN / Ministério dos Transportes + IBGE).
 * Sem inventar totais — só cobertura espacial factual (5.570 municípios).
 */
export function jsonLdDatasetBusca(opcoes?: {
  competencia?: string | null;
}): Record<string, unknown> {
  const dataset: Record<string, unknown> = {
    "@type": "Dataset",
    name: "Frota de veículos registrados no Brasil (SENATRAN) com população (IBGE)",
    description:
      "Dados agregados de veículos registrados por município brasileiro a partir de dados abertos da SENATRAN (Secretaria Nacional de Trânsito / Ministério dos Transportes) — frota por tipo e seis dimensões oficiais em planilhas separadas — enriquecidos com estimativas populacionais do IBGE. Cobertura espacial: Brasil (5.570 municípios).",
    url: URL_SITE,
    license: "https://www.gnu.org/licenses/gpl-3.0.html",
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
    spatialCoverage: {
      "@type": "Place",
      name: "Brasil",
      description:
        "5.570 municípios brasileiros (malha IBGE, incluindo o Distrito Federal e Fernando de Noronha)",
      geo: { "@type": "GeoShape", addressCountry: "BR" },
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
      url: URL_SITE,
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
  const mes = opcoes?.competencia;
  if (mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) {
    dataset.temporalCoverage = mes;
  }
  return dataset;
}

/**
 * Monta título, description e aliases OG por rota (sem carregar dados).
 * Contexto opcional enriquece município/marca/modelo com nomes e totais reais.
 */
export function frasesSeoPorRota(
  rota: Rota,
  ctx: ContextoSeoMetadados = {},
): FrasesSeo {
  const pack = (
    titulo: string,
    descricao: string,
    hash: string,
    url?: string,
  ): FrasesSeo => ({
    titulo,
    descricao,
    hash,
    ...(url ? { url } : {}),
    ogTitle: titulo,
    ogDescription: descricao,
  });

  switch (rota.pagina) {
    case "mapa":
      return pack(TITULO_HOME_BUSCA, DESCRICAO_HOME_BUSCA, "#/");
    case "brasil": {
      const tema = ctx.temaBrasil;
      if (tema && META_TEMA_BRASIL[tema]) {
        const m = META_TEMA_BRASIL[tema];
        return pack(
          tituloDentroDoLimite(m.titulo, m.breadcrumb + " no Brasil"),
          m.descricao,
          hashBrasilTema(tema),
          urlCanonicoBrasilTema(tema),
        );
      }
      return pack(
        comSite("Quantos carros tem no Brasil? Frota nacional SENATRAN"),
        "Quantos carros tem no Brasil? Painel da frota nacional por tipo, marca, modelo e evolução mensal — dados oficiais da SENATRAN e população do IBGE.",
        "#/brasil",
        urlCanonicoBrasil(),
      );
    }
    case "estado": {
      const uf = (ctx.uf ?? rota.uf).toUpperCase();
      const tema = ctx.temaEstadoRegiao;
      if (tema) {
        const nome = ctx.nomeEstado?.trim() || nomeUfSeo(uf);
        const locativo = locativoEstadoSeo(nome, uf);
        const m = metaTemaEstadoRegiao(tema, locativo);
        return pack(
          tituloDentroDoLimite(...m.titulos),
          m.descricao,
          hashEstadoTema(uf, tema),
          urlCanonicoEstadoTema(uf, tema),
        );
      }
      // Tabela de municípios:
      // ?indicador=idade-media|eletricos-pct|diesel-pct|flex-pct|gasolina-pct|
      // tipo-pct (+ ?tipo=)
      // (canonical permanece /estado/<uf>/; padrão SPA = valor desc).
      const tituloInd = tituloMunicipiosEstadoBusca(uf, ctx);
      const descInd = descricaoMunicipiosEstadoBusca(uf, ctx);
      if (tituloInd && descInd) {
        return pack(
          tituloInd,
          descInd,
          hashEstadoMunicipiosSeo(uf, ctx),
          urlCanonicoEstado(uf),
        );
      }
      const pergunta = `Quantos carros tem em ${uf}?`;
      return pack(
        tituloDentroDoLimite(`${pergunta} Frota por município`, pergunta),
        `Frota de veículos em ${uf}: quantos carros tem em cada município, marcas, modelos e perfil SENATRAN, com indicadores per capita do IBGE.`,
        "#/estado/" + rota.uf,
        urlCanonicoEstado(uf),
      );
    }
    case "regiao": {
      const nome = NOMES_REGIAO[rota.slug] ?? rotuloSlugSeo(rota.slug);
      const tema = ctx.temaEstadoRegiao;
      if (tema) {
        const locativo = locativoRegiaoSeo(nome);
        const m = metaTemaEstadoRegiao(tema, locativo);
        return pack(
          tituloDentroDoLimite(...m.titulos),
          m.descricao,
          hashRegiaoTema(rota.slug, tema),
          urlCanonicoRegiaoTema(rota.slug, tema),
        );
      }
      const pergunta = `Quantos carros tem na Região ${nome}?`;
      return pack(
        tituloDentroDoLimite(
          `${pergunta} Frota por estado`,
          pergunta,
          `Frota na Região ${nome}`,
        ),
        `Quantos carros tem na Região ${nome}? Frota por estado e município, marcas e perfil SENATRAN, com população do IBGE e comparativos regionais.`,
        "#/regiao/" + rota.slug,
        urlCanonicoRegiao(rota.slug),
      );
    }
    case "municipio": {
      const nome = ctx.nomeMunicipio?.trim();
      const uf = ctx.uf?.trim();
      const tema = ctx.temaMunicipio;
      if (tema && nome && uf) {
        const locativo = `em ${nome} (${uf.toUpperCase()})`;
        const m = metaTemaMunicipio(tema, locativo);
        const slug = slugCidadeSeo(nome, uf);
        return pack(
          tituloDentroDoLimite(...m.titulos),
          m.descricao,
          hashMunicipioTema(rota.codigo, tema),
          // Sem página estática por tema: canonical da cidade.
          slug ? urlCanonicoCidade(slug) : undefined,
        );
      }
      if (nome && uf) {
        return pack(
          tituloMunicipioBusca(nome, uf, ctx.totalVeiculos),
          descricaoMunicipioBusca(nome, uf, ctx.totalVeiculos),
          "#/municipio/" + rota.codigo,
        );
      }
      return pack(
        comSite(`Quantos carros tem no município ${rota.codigo}?`),
        `Ficha do município (IBGE ${rota.codigo}): quantos carros tem no local, tipos, marcas, modelos e perfil SENATRAN, com comparação estadual e dados do IBGE.`,
        "#/municipio/" + rota.codigo,
      );
    }
    case "destaques":
      return pack(
        tituloDentroDoLimite(
          "Destaques da frota de carros no Brasil",
          "Destaques da frota brasileira",
          "Destaques da frota SENATRAN",
        ),
        "Destaques e recordes da frota de carros no Brasil: temas, busca nos cartões e atalhos para a Pesquisa avançada com dados oficiais da SENATRAN.",
        "#/destaques",
      );
    case "exclusivos": {
      // Carros e motos ficam estritamente separados (abas / metadados / JSON-LD).
      // Recortes com ?cidade= / ?uf= / ?regiao= / ?cat=motos-exclusivas geram
      // título e description específicos do filtro territorial.
      // Canonical path estático quando há página `/exclusivos/{carros|motos}/…`.
      return pack(
        tituloExclusivosBusca(ctx),
        descricaoExclusivosBusca(ctx),
        hashExclusivosSeo(ctx),
        urlCanonicoExclusivosSeo(ctx),
      );
    }
    case "pesquisa": {
      // `?q=` tem prioridade; sem q, filtros estruturados (marca/modelo/tipo/local).
      // Hub vazio → `/pesquisa/`; com consulta/filtro → hash SPA.
      return pack(
        tituloPesquisaBusca(ctx),
        descricaoPesquisaBusca(ctx),
        hashPesquisaSeo(ctx),
        urlCanonicoPesquisaSeo(ctx),
      );
    }
    case "favoritos":
      return pack(
        tituloDentroDoLimite(
          "Favoritos da frota de carros no Brasil",
          "Favoritos da frota — salvos no navegador",
        ),
        "Gerencie municípios, estados, regiões, marcas, modelos e pesquisas favoritos da frota de carros — salvos só no navegador, com atalhos para comparar e duelar.",
        "#/favoritos",
      );
    case "ranking": {
      const uf = rota.uf?.toUpperCase();
      const tituloFiltro = tituloRankingMmBusca(uf, ctx);
      const descFiltro = descricaoRankingMmBusca(uf, ctx);
      const pergunta = uf
        ? `Ranking de marcas e modelos em ${uf}`
        : "Ranking de marcas e modelos de carros no Brasil";
      return pack(
        tituloFiltro ??
          tituloDentroDoLimite(
            pergunta,
            uf
              ? `Ranking de marcas e modelos em ${uf}`
              : "Ranking de marcas e modelos no Brasil",
            "Ranking de marcas e modelos",
          ),
        descFiltro ??
          (uf
            ? `Ranking de marcas e modelos de carros em ${uf}: quantos veículos por marca e modelo, com filtros e exclusivos — dados oficiais da SENATRAN.`
            : "Ranking de marcas e modelos de carros no Brasil: quantos veículos por marca e modelo, com filtros por estado e exclusivos — dados oficiais da SENATRAN."),
        hashRankingMmSeo(rota.uf, ctx),
        urlCanonicoRankingMmSeo(rota.uf, ctx),
      );
    }
    case "ranking-municipios": {
      const tituloFiltro = tituloRankingTerritorioBusca("municipios", ctx);
      const descFiltro = descricaoRankingTerritorioBusca("municipios", ctx);
      return pack(
        tituloFiltro ??
          tituloDentroDoLimite(
            "Cidades com maior frota de veículos no Brasil",
            "Ranking de cidades com maior frota no Brasil",
            "Ranking de municípios por frota",
            "Ranking de municípios",
          ),
        descFiltro ??
          "Ranking de cidades com maior frota de veículos no Brasil: frota total por município (todos os tipos SENATRAN), com dados oficiais e população do IBGE.",
        hashRankingTerritorioSeo("#/ranking/municipios", ctx),
        urlCanonicoRankingTerritorioSeo("municipios", ctx),
      );
    }
    case "ranking-estados": {
      const tituloFiltro = tituloRankingTerritorioBusca("estados", ctx);
      const descFiltro = descricaoRankingTerritorioBusca("estados", ctx);
      return pack(
        tituloFiltro ??
          tituloDentroDoLimite(
            "Estados com maior frota de veículos do Brasil",
            "Ranking de estados com maior frota no Brasil",
            "Ranking de estados por frota",
            "Ranking de estados",
          ),
        descFiltro ??
          "Ranking de estados com maior frota de veículos do Brasil: frota total registrada (todos os tipos SENATRAN), com dados oficiais e população do IBGE.",
        hashRankingTerritorioSeo("#/ranking/estados", ctx),
        urlCanonicoRankingTerritorioSeo("estados", ctx),
      );
    }
    case "comparar": {
      const abaSeo = abaCompararSeoValida(rota.aba);
      const itensDuelo = abaSeo
        ? itensCompararSeoValidos(
            abaSeo,
            ctx.itensComparar?.length ? ctx.itensComparar : rota.itens,
          )
        : [];
      const cidadesDuelo = cidadesCompararSeoResolvidas(ctx.cidadesComparar);
      const codigosCidades = cidadesDuelo.length
        ? cidadesDuelo.map((c) => c.codigo)
        : cidadesCompararSeoValidas(rota.cidades);
      const tituloDuelo =
        rota.aba === "cidades"
          ? tituloCompararCidadesDueloBusca(cidadesDuelo)
          : abaSeo
            ? tituloCompararDueloBusca(abaSeo, itensDuelo)
            : null;
      const descDuelo =
        rota.aba === "cidades"
          ? descricaoCompararCidadesDueloBusca(cidadesDuelo)
          : abaSeo
            ? descricaoCompararDueloBusca(abaSeo, itensDuelo)
            : null;

      const descricoesAba: Record<string, string> = {
        cidades:
          "Comparar frota de carros entre cidades do Brasil: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        estados:
          "Comparar frota de carros entre estados do Brasil: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        regioes:
          "Comparar frota de carros entre regiões do Brasil: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        marcas:
          "Comparar marcas e modelos de carros no Brasil: quantos veículos cada marca tem, perfil SENATRAN e placar lado a lado com dados oficiais.",
        modelos:
          "Comparar modelos de carros no Brasil: duelo lado a lado com totais, perfil SENATRAN e dados abertos oficiais da frota brasileira.",
      };
      const tituloAba =
        rota.aba === "cidades"
          ? "Comparar frota de carros entre cidades do Brasil"
          : rota.aba === "modelos"
            ? "Comparar modelos de carros no Brasil"
            : rota.aba === "estados"
              ? "Comparar frota de carros entre estados"
              : rota.aba === "regioes"
                ? "Comparar frota de carros entre regiões"
                : "Comparar marcas e modelos de carros no Brasil";
      const hashHub =
        rota.aba === "cidades" ? "#/comparar" : "#/comparar/" + rota.aba;
      const hashCanonico =
        rota.aba === "cidades"
          ? hashCompararCidadesSeo(codigosCidades)
          : abaSeo
            ? hashCompararSeo(abaSeo, itensDuelo)
            : hashHub;
      // Hub cidades vazio → `/comparar/`; duelo / outras abas → hash SPA.
      return pack(
        tituloDuelo ??
          tituloDentroDoLimite(
            tituloAba,
            rota.aba === "marcas"
              ? "Comparar marcas de carros no Brasil"
              : rota.aba === "modelos"
                ? "Comparar modelos no Brasil"
                : "Comparar frota de carros no Brasil",
            "Comparar frota brasileira",
          ),
        descDuelo ??
          descricoesAba[rota.aba] ??
          "Compare a frota de carros no Brasil lado a lado com dados oficiais da SENATRAN.",
        hashCanonico,
        urlCanonicoCompararSeo(rota.aba, codigosCidades),
      );
    }
    case "marca": {
      const nome = ctx.nomeMarca?.trim() || rotuloSlugSeo(rota.marca);
      return pack(
        tituloMarcaBusca(rota.marca, nome),
        descricaoMarcaBusca(nome),
        "#/marca/" + rota.marca,
      );
    }
    case "modelo": {
      const marca = ctx.nomeMarca?.trim() || rotuloSlugSeo(rota.marca);
      // Prefer nome real; se for "Sem modelo informado", tenta o slug
      // (vazio se o slug também for genérico — título cai para só a marca).
      const modelo = nomeModeloSeoSeguro(
        ctx.nomeModelo?.trim() || "",
        rota.modelo,
      );
      return pack(
        tituloModeloBusca(marca, modelo),
        descricaoModeloBusca(marca, modelo),
        "#/modelo/" + rota.marca + "/" + rota.modelo,
      );
    }
    case "sobre":
      return pack(
        tituloDentroDoLimite(
          "Sobre a frota de carros: SENATRAN e IBGE",
          "Sobre os dados SENATRAN e IBGE",
        ),
        "Fontes, metodologia e licença do Quantos Carros: dados oficiais SENATRAN (Ministério dos Transportes) e IBGE, com código aberto sob GPL-3.0.",
        "#/sobre",
      );
    default: {
      const _esgotado: never = rota;
      void _esgotado;
      return pack(TITULO_HOME_BUSCA, DESCRICAO_HOME_BUSCA, "#/");
    }
  }
}
