/**
 * Metadados SEO leves por rota (description, Open Graph, Twitter, canonical,
 * BreadcrumbList / Dataset / FAQPage JSON-LD).
 * Módulo pequeno, import estático — sem import() dinâmico.
 */

import type { Rota } from "./rotas";
import { NOME_SITE, TITULO_MAPA, tituloPagina } from "./titulos";

/** URL canônica do site no GitHub Pages. */
export const URL_CANONICA = "https://codykoinabox.github.io/quantos-carros/";

/** Imagem OG absoluta (1200×630). */
export const URL_OG_IMAGE = URL_CANONICA + "og-image.png";

/** Id do script JSON-LD de breadcrumbs no documento. */
export const ID_JSONLD_BREADCRUMB = "jsonld-breadcrumb";

/** Id do `@graph` estático (WebApplication + Dataset) em `index.html`. */
export const ID_JSONLD_GRAFO = "jsonld-grafo";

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
export const DESCRICAO_PADRAO =
  "Mapa interativo da frota brasileira por município, estado e região, com dados oficiais SENATRAN e IBGE. Pesquisa, carros e motos exclusivos, rankings e duelos.";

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
 * Meta description limpa: sem corte no meio da palavra e sem símbolos sobrando.
 * Use `LIMITE_DESC_MAX_PADRAO` na home; demais rotas preferem `LIMITE_DESC_MAX`.
 */
export function sanitizarDescricaoSeo(
  texto: string,
  max: number = LIMITE_DESC_MAX,
): string {
  return cortarNoLimiteSeo(texto, max);
}

/**
 * Título SEO conciso: preserva o sufixo " – Quantos Carros" quando couber.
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
    const cabeca = cortarNoLimiteSeo(
      t.slice(0, t.length - sufixo.length),
      orcamento,
    );
    return cabeca ? cabeca + sufixo : NOME_SITE;
  }
  return cortarNoLimiteSeo(t, max) || NOME_SITE;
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

/** Metadados estáticos derivados só da rota (sem carregar dados). */
export function metaPorRota(rota: Rota): MetaSeo {
  switch (rota.pagina) {
    case "mapa":
      return metaSeo(
        TITULO_MAPA,
        DESCRICAO_PADRAO,
        urlHash("#/"),
        LIMITE_DESC_MAX_PADRAO,
      );
    case "brasil":
      return metaSeo(
        tituloPagina("Brasil"),
        "Painel Brasil: frota nacional, composição por tipo, marcas, modelos e evolução mensal com dados oficiais da SENATRAN e população do IBGE.",
        urlHash("#/brasil"),
      );
    case "estado":
      return metaSeo(
        tituloPagina("Estado " + rota.uf),
        `Frota de veículos em ${rota.uf}: municípios, marcas, modelos, perfil SENATRAN (cor, combustível, potência) e indicadores per capita com dados do IBGE.`,
        urlHash("#/estado/" + rota.uf),
      );
    case "regiao": {
      const nome = NOMES_REGIAO[rota.slug] ?? rotuloSlug(rota.slug);
      return metaSeo(
        tituloPagina("Região " + nome),
        `Frota de veículos na região ${nome}: estados, municípios, marcas e perfil SENATRAN, com população do IBGE e comparativos regionais.`,
        urlHash("#/regiao/" + rota.slug),
      );
    }
    case "municipio":
      return metaSeo(
        tituloPagina("Município " + rota.codigo),
        `Ficha do município (IBGE ${rota.codigo}): tipos, marcas, modelos, perfil da frota SENATRAN e comparação com o estado e o Brasil.`,
        urlHash("#/municipio/" + rota.codigo),
      );
    case "destaques":
      return metaSeo(
        tituloPagina("Destaques"),
        "Destaques e recordes da frota brasileira: temas, busca nos cartões e atalhos para a Pesquisa avançada com dados oficiais da SENATRAN.",
        urlHash("#/destaques"),
      );
    case "exclusivos":
      return metaSeo(
        tituloPagina("Exclusivos"),
        "Carros e motos exclusivos no Brasil em abas separadas, com filtros por cidade, UF, região e raridade, a partir dos dados oficiais da SENATRAN.",
        urlHash("#/exclusivos"),
      );
    case "pesquisa":
      return metaSeo(
        tituloPagina("Pesquisa avançada"),
        "Pesquisa avançada da frota: combine local com tipo, marca, cor, combustível, ano, potência, espécie e restrição SENATRAN — totais oficiais sem cruzamentos.",
        urlHash("#/pesquisa"),
      );
    case "favoritos":
      return metaSeo(
        tituloPagina("Favoritos"),
        "Gerencie municípios, estados, regiões, marcas, modelos e pesquisas favoritos — salvos só no navegador, com atalhos para comparar e duelar no mapa da frota.",
        urlHash("#/favoritos"),
      );
    case "ranking":
      return metaSeo(
        tituloPagina(
          "Catálogo de Marcas e Modelos",
          rota.uf ? rota.uf.toUpperCase() : null,
        ),
        "Catálogo de marcas e modelos registrados no Brasil, com filtros por estado, exclusivos e tipo, a partir dos dados oficiais da SENATRAN.",
        urlHash(rota.uf ? "#/ranking/" + rota.uf.toLowerCase() : "#/ranking"),
      );
    case "ranking-municipios":
      return metaSeo(
        tituloPagina("Ranking de municípios"),
        "Ranking de municípios brasileiros por frota de veículos, densidade e participação na frota, com dados oficiais da SENATRAN e do IBGE.",
        urlHash("#/ranking/municipios"),
      );
    case "ranking-estados":
      return metaSeo(
        tituloPagina("Ranking de estados"),
        "Ranking dos estados brasileiros por frota de veículos registrados, densidade e participação, com indicadores oficiais da SENATRAN e do IBGE.",
        urlHash("#/ranking/estados"),
      );
    case "comparar": {
      const descricoesAba: Record<string, string> = {
        cidades:
          "Compare cidades da frota brasileira lado a lado: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        estados:
          "Compare estados da frota brasileira lado a lado: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        regioes:
          "Compare regiões da frota brasileira lado a lado: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        marcas:
          "Duelo e comparação de marcas da frota brasileira: totais, perfil SENATRAN, exclusivos e placar lado a lado com dados oficiais.",
        modelos:
          "Duelo de modelos da frota brasileira: compare dois modelos lado a lado com totais, perfil SENATRAN e dados abertos oficiais.",
      };
      const abaRotulo: Record<string, string> = {
        cidades: "cidades",
        estados: "estados",
        regioes: "regiões",
        marcas: "marcas",
        modelos: "modelos",
      };
      const aba = abaRotulo[rota.aba] ?? "itens";
      const tituloAba =
        rota.aba === "cidades"
          ? "Comparar"
          : rota.aba === "modelos"
            ? "Duelo de modelos"
            : "Comparar " + aba;
      return metaSeo(
        tituloPagina(tituloAba),
        descricoesAba[rota.aba] ??
          `Compare ${aba} da frota brasileira lado a lado com dados oficiais da SENATRAN.`,
        urlHash(
          rota.aba === "cidades" ? "#/comparar" : "#/comparar/" + rota.aba,
        ),
      );
    }
    case "marca":
      return metaSeo(
        tituloPagina("Marca " + rotuloSlug(rota.marca)),
        `Frota da marca ${rotuloSlug(rota.marca)} no Brasil: totais por município e estado, modelos, raridade e perfil local SENATRAN com dados oficiais.`,
        urlHash("#/marca/" + rota.marca),
      );
    case "modelo":
      return metaSeo(
        tituloPagina(
          "Modelo " + rotuloSlug(rota.marca) + " " + rotuloSlug(rota.modelo),
        ),
        `Frota do ${rotuloSlug(rota.marca)} ${rotuloSlug(rota.modelo)} no Brasil: distribuição por município e estado, raridade, exclusividade e perfil SENATRAN com dados oficiais.`,
        urlHash("#/modelo/" + rota.marca + "/" + rota.modelo),
      );
    case "sobre":
      return metaSeo(
        tituloPagina("Sobre os dados"),
        "Fontes, metodologia e licença do Quantos Carros: SENATRAN, IBGE, planilhas por dimensão sem cruzamento individual e código aberto sob GPL-3.0.",
        urlHash("#/sobre"),
      );
    default: {
      const _esgotado: never = rota;
      void _esgotado;
      return metaSeo(
        NOME_SITE,
        DESCRICAO_PADRAO,
        URL_CANONICA,
        LIMITE_DESC_MAX_PADRAO,
      );
    }
  }
}

/**
 * Migalha Schema.org coerente com a rota ativa.
 * Home (`mapa`) devolve `null` — o JSON-LD de breadcrumb é removido.
 * Sem carregar dados: município usa o código IBGE; páginas com nome real
 * podem passar `rotuloMunicipio` ao aplicar.
 */
export function breadcrumbPorRota(
  rota: Rota,
  extras?: { rotuloMunicipio?: string },
): ItemBreadcrumb[] | null {
  const inicio: ItemBreadcrumb = { nome: "Início", url: urlHash("#/") };

  switch (rota.pagina) {
    case "mapa":
      return null;
    case "brasil":
      return [inicio, { nome: "Brasil", url: urlHash("#/brasil") }];
    case "estado":
      return [
        inicio,
        { nome: "Estados", url: urlHash("#/ranking/estados") },
        { nome: rota.uf, url: urlHash("#/estado/" + rota.uf) },
      ];
    case "regiao": {
      const nome = NOMES_REGIAO[rota.slug] ?? rotuloSlug(rota.slug);
      return [
        inicio,
        { nome: "Regiões", url: urlHash("#/brasil") },
        { nome, url: urlHash("#/regiao/" + rota.slug) },
      ];
    }
    case "municipio": {
      const nome =
        extras?.rotuloMunicipio?.trim() || "Município " + rota.codigo;
      return [inicio, { nome, url: urlHash("#/municipio/" + rota.codigo) }];
    }
    case "destaques":
      return [inicio, { nome: "Destaques", url: urlHash("#/destaques") }];
    case "exclusivos":
      return [inicio, { nome: "Exclusivos", url: urlHash("#/exclusivos") }];
    case "pesquisa":
      return [
        inicio,
        { nome: "Pesquisa Avançada", url: urlHash("#/pesquisa") },
      ];
    case "favoritos":
      return [inicio, { nome: "Favoritos", url: urlHash("#/favoritos") }];
    case "ranking": {
      const base: ItemBreadcrumb[] = [
        inicio,
        { nome: "Marcas e Modelos", url: urlHash("#/ranking") },
      ];
      if (rota.uf) {
        base.push({
          nome: rota.uf.toUpperCase(),
          url: urlHash("#/ranking/" + rota.uf.toLowerCase()),
        });
      }
      return base;
    }
    case "ranking-municipios":
      return [
        inicio,
        {
          nome: "Ranking de municípios",
          url: urlHash("#/ranking/municipios"),
        },
      ];
    case "ranking-estados":
      return [
        inicio,
        { nome: "Ranking de estados", url: urlHash("#/ranking/estados") },
      ];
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
        { nome: "Comparar", url: urlHash("#/comparar") },
      ];
      if (rota.aba !== "cidades") {
        itens.push({
          nome: rotulosAba[rota.aba] ?? rota.aba,
          url: urlHash("#/comparar/" + rota.aba),
        });
      }
      return itens;
    }
    case "marca":
      return [
        inicio,
        { nome: "Marcas e Modelos", url: urlHash("#/ranking") },
        {
          nome: rotuloSlug(rota.marca),
          url: urlHash("#/marca/" + rota.marca),
        },
      ];
    case "modelo":
      return [
        inicio,
        { nome: "Marcas e Modelos", url: urlHash("#/ranking") },
        {
          nome: rotuloSlug(rota.marca),
          url: urlHash("#/marca/" + rota.marca),
        },
        {
          nome: rotuloSlug(rota.modelo),
          url: urlHash("#/modelo/" + rota.marca + "/" + rota.modelo),
        },
      ];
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
      "Dados agregados de veículos registrados por município brasileiro a partir de dados abertos da SENATRAN (frota por tipo e seis dimensões oficiais em planilhas separadas: cor, combustível, ano, potência, espécie e restrição), enriquecidos com estimativas populacionais do IBGE para indicadores per capita. Cobertura espacial: Brasil (5.570 municípios).",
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
        alternateName: "Secretaria Nacional de Trânsito",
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
        name: "Dados abertos de frota — SENATRAN",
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

/** Aplica os metadados e o JSON-LD derivados da rota ativa. */
export function atualizarMetaPorRota(
  rota: Rota,
  doc: DocMeta = docPadrao(),
  extras?: { rotuloMunicipio?: string },
): void {
  aplicarMetaSeo(metaPorRota(rota), doc);
  aplicarBreadcrumbJsonLd(breadcrumbPorRota(rota, extras), doc);
  aplicarFaqJsonLd(rota.pagina === "sobre", doc);
}
