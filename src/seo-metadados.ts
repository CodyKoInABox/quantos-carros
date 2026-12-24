/**
 * Frases SEO naturais (pt-BR) alinhadas a buscas reais:
 * "quantos carros tem em…", "quantas Ferraris…", "frota de veículos em…".
 * Funções puras — sem DOM. Números só entram quando o chamador passa totais reais.
 */

import type { Rota } from "./rotas";
import { NOME_SITE } from "./titulos";

/** URL canônica (espelha `seo-meta` / `index.html`). */
export const URL_SITE = "https://codykoinabox.github.io/quantos-carros/";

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
};

export type FrasesSeo = {
  titulo: string;
  descricao: string;
  /** Hash canônico da rota (`#/…`). */
  hash: string;
  /** Alias de `titulo` para Open Graph. */
  ogTitle: string;
  /** Alias de `descricao` para Open Graph. */
  ogDescription: string;
};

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

/**
 * Título natural de município. Com total real:
 * "Quantos carros tem em Campinas (SP)? Frota de X veículos – Quantos Carros"
 * Sem total: omite a cláusula da frota (não inventa número).
 */
export function tituloMunicipioBusca(
  nome: string,
  uf: string,
  totalVeiculos?: number,
): string {
  const lugar = `${nome.trim()} (${uf.trim().toUpperCase()})`;
  if (typeof totalVeiculos === "number" && Number.isFinite(totalVeiculos)) {
    return comSite(
      `Quantos carros tem em ${lugar}? Frota de ${fmtTotal(totalVeiculos)} veículos`,
    );
  }
  return comSite(`Quantos carros tem em ${lugar}?`);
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
 */
export function tituloMarcaBusca(
  slugOuNome: string,
  nomeExibicao?: string,
): string {
  const slug = slugOuNome.trim().toLowerCase();
  const nome = (nomeExibicao ?? rotuloSlugSeo(slugOuNome)).trim();
  if (MARCAS_FEMININAS.has(slug) || MARCAS_FEMININAS.has(nome.toLowerCase())) {
    return comSite(
      `Quantas ${pluralMarcaSeo(nome)} existem no Brasil? Frota por cidade`,
    );
  }
  return comSite(`Quantos ${nome} existem no Brasil? Frota por cidade`);
}

export function descricaoMarcaBusca(nome: string): string {
  const n = nome.trim();
  return `Quantos veículos ${n} existem no Brasil? Frota por município e estado, modelos e perfil local SENATRAN — dados oficiais da SENATRAN e do IBGE.`;
}

export function tituloModeloBusca(marca: string, modelo: string): string {
  return comSite(
    `Quantos ${marca.trim()} ${modelo.trim()} tem no Brasil? Frota por cidade`,
  );
}

export function descricaoModeloBusca(marca: string, modelo: string): string {
  return `Quantos ${marca.trim()} ${modelo.trim()} existem no Brasil? Distribuição por município e estado, raridade, exclusividade e perfil SENATRAN com dados oficiais.`;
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
  ): FrasesSeo => ({
    titulo,
    descricao,
    hash,
    ogTitle: titulo,
    ogDescription: descricao,
  });

  switch (rota.pagina) {
    case "mapa":
      return pack(TITULO_HOME_BUSCA, DESCRICAO_HOME_BUSCA, "#/");
    case "brasil":
      return pack(
        comSite("Quantos carros tem no Brasil? Frota nacional SENATRAN"),
        "Quantos carros tem no Brasil? Painel da frota nacional por tipo, marca, modelo e evolução mensal — dados oficiais da SENATRAN e população do IBGE.",
        "#/brasil",
      );
    case "estado": {
      const uf = (ctx.uf ?? rota.uf).toUpperCase();
      return pack(
        comSite(`Quantos carros tem em ${uf}? Frota por município`),
        `Frota de veículos em ${uf}: quantos carros tem em cada município, marcas, modelos e perfil SENATRAN, com indicadores per capita do IBGE.`,
        "#/estado/" + rota.uf,
      );
    }
    case "regiao": {
      const nome = NOMES_REGIAO[rota.slug] ?? rotuloSlugSeo(rota.slug);
      return pack(
        comSite(`Quantos carros tem na região ${nome}?`),
        `Frota de veículos na região ${nome}: estados, municípios, marcas e perfil SENATRAN, com população do IBGE e comparativos regionais.`,
        "#/regiao/" + rota.slug,
      );
    }
    case "municipio": {
      const nome = ctx.nomeMunicipio?.trim();
      const uf = ctx.uf?.trim();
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
        comSite("Destaques da frota brasileira — SENATRAN"),
        "Destaques e recordes da frota brasileira: temas, busca nos cartões e atalhos para a Pesquisa avançada com dados oficiais da SENATRAN.",
        "#/destaques",
      );
    case "exclusivos":
      return pack(
        comSite("Carros exclusivos no Brasil? Frota rara SENATRAN"),
        "Carros e motos exclusivos no Brasil em abas separadas, com filtros por cidade, UF, região e raridade — dados oficiais da SENATRAN.",
        "#/exclusivos",
      );
    case "pesquisa":
      return pack(
        comSite("Pesquisar quantos carros tem por cidade"),
        "Pesquisa avançada da frota: quantos carros tem por local, tipo, marca e dimensão SENATRAN — totais oficiais sem cruzamentos.",
        "#/pesquisa",
      );
    case "favoritos":
      return pack(
        comSite("Favoritos da frota — salvos no navegador"),
        "Gerencie municípios, estados, regiões, marcas, modelos e pesquisas favoritos — salvos só no navegador, com atalhos para comparar e duelar no mapa da frota.",
        "#/favoritos",
      );
    case "ranking": {
      const cabeca = rota.uf
        ? `Catálogo de marcas e modelos em ${rota.uf.toUpperCase()}`
        : "Catálogo de marcas e modelos no Brasil";
      return pack(
        comSite(cabeca),
        "Catálogo de marcas e modelos registrados no Brasil: quantos veículos por marca e modelo, com filtros por estado e exclusivos — dados oficiais da SENATRAN.",
        rota.uf ? "#/ranking/" + rota.uf.toLowerCase() : "#/ranking",
      );
    }
    case "ranking-municipios":
      return pack(
        comSite("Frota de veículos: ranking de municípios"),
        "Ranking de municípios brasileiros por frota de veículos, densidade e participação na frota, com dados oficiais da SENATRAN e do IBGE.",
        "#/ranking/municipios",
      );
    case "ranking-estados":
      return pack(
        comSite("Frota de veículos: ranking de estados"),
        "Ranking dos estados brasileiros por frota de veículos registrados, densidade e participação — indicadores oficiais da SENATRAN e do IBGE.",
        "#/ranking/estados",
      );
    case "comparar": {
      const descricoesAba: Record<string, string> = {
        cidades:
          "Compare quantos carros tem em cada cidade da frota brasileira: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        estados:
          "Compare a frota de veículos entre estados: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        regioes:
          "Compare a frota de veículos entre regiões: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        marcas:
          "Duelo e comparação de marcas: quantos veículos cada marca tem no Brasil, perfil SENATRAN e placar lado a lado com dados oficiais.",
        modelos:
          "Duelo de modelos da frota brasileira: compare dois modelos lado a lado com totais, perfil SENATRAN e dados abertos oficiais.",
      };
      const tituloAba =
        rota.aba === "cidades"
          ? "Comparar frota entre cidades do Brasil"
          : rota.aba === "modelos"
            ? "Duelo de modelos da frota brasileira"
            : rota.aba === "estados"
              ? "Comparar frota entre estados"
              : rota.aba === "regioes"
                ? "Comparar frota entre regiões"
                : "Comparar marcas da frota brasileira";
      return pack(
        comSite(tituloAba),
        descricoesAba[rota.aba] ??
          "Compare a frota brasileira lado a lado com dados oficiais da SENATRAN.",
        rota.aba === "cidades" ? "#/comparar" : "#/comparar/" + rota.aba,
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
      const modelo = ctx.nomeModelo?.trim() || rotuloSlugSeo(rota.modelo);
      return pack(
        tituloModeloBusca(marca, modelo),
        descricaoModeloBusca(marca, modelo),
        "#/modelo/" + rota.marca + "/" + rota.modelo,
      );
    }
    case "sobre":
      return pack(
        comSite("Sobre os dados SENATRAN e IBGE"),
        "Fontes, metodologia e licença do Quantos Carros: SENATRAN (Ministério dos Transportes), IBGE, planilhas por dimensão sem cruzamento individual e código aberto sob GPL-3.0.",
        "#/sobre",
      );
    default: {
      const _esgotado: never = rota;
      void _esgotado;
      return pack(TITULO_HOME_BUSCA, DESCRICAO_HOME_BUSCA, "#/");
    }
  }
}
