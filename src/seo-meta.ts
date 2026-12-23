/**
 * Metadados SEO leves por rota (description, Open Graph, Twitter, canonical,
 * BreadcrumbList JSON-LD).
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

/** Descrição padrão do site (pt-BR). */
export const DESCRICAO_PADRAO =
  "Explore o mapa interativo da frota brasileira: veículos registrados em cada município, estado e região, com dados oficiais abertos da SENATRAN e população do IBGE. Pesquisa avançada, exclusivos, rankings, comparadores e destaques.";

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

/** Metadados estáticos derivados só da rota (sem carregar dados). */
export function metaPorRota(rota: Rota): MetaSeo {
  switch (rota.pagina) {
    case "mapa":
      return {
        titulo: TITULO_MAPA,
        descricao: DESCRICAO_PADRAO,
        url: urlHash("#/"),
      };
    case "brasil":
      return {
        titulo: tituloPagina("Brasil"),
        descricao:
          "Painel Brasil: frota nacional, composição por tipo, marcas, modelos e evolução com dados da SENATRAN e população do IBGE.",
        url: urlHash("#/brasil"),
      };
    case "estado":
      return {
        titulo: tituloPagina("Estado " + rota.uf),
        descricao: `Frota de veículos registrados em ${rota.uf}: municípios, marcas, modelos, perfil SENATRAN e indicadores com dados do IBGE.`,
        url: urlHash("#/estado/" + rota.uf),
      };
    case "regiao": {
      const nome = NOMES_REGIAO[rota.slug] ?? rotuloSlug(rota.slug);
      return {
        titulo: tituloPagina("Região " + nome),
        descricao: `Frota de veículos na região ${nome}: estados, municípios, marcas e perfil SENATRAN com população do IBGE.`,
        url: urlHash("#/regiao/" + rota.slug),
      };
    }
    case "municipio":
      return {
        titulo: tituloPagina("Município " + rota.codigo),
        descricao: `Ficha do município (IBGE ${rota.codigo}): tipos, marcas, modelos, perfil da frota e comparação com o estado e o Brasil.`,
        url: urlHash("#/municipio/" + rota.codigo),
      };
    case "destaques":
      return {
        titulo: tituloPagina("Destaques"),
        descricao:
          "Destaques e recordes da frota brasileira: temas, busca nos cartões e atalhos para a Pesquisa avançada com dados da SENATRAN.",
        url: urlHash("#/destaques"),
      };
    case "exclusivos":
      return {
        titulo: tituloPagina("Exclusivos"),
        descricao:
          "Veículos exclusivos no Brasil: carros e motos em abas separadas (totais nunca misturados), filtros por cidade, UF, região e raridade, com dados da SENATRAN.",
        url: urlHash("#/exclusivos"),
      };
    case "pesquisa":
      return {
        titulo: tituloPagina("Pesquisa avançada"),
        descricao:
          "Pesquisa avançada da frota brasileira: combine localização com tipo, marca, cor, combustível, ano, potência, espécie e restrição oficiais da SENATRAN — totais por planilha, sem cruzamentos inventados.",
        url: urlHash("#/pesquisa"),
      };
    case "ranking":
      return {
        titulo: tituloPagina(
          "Catálogo de Marcas e Modelos",
          rota.uf ? rota.uf.toUpperCase() : null,
        ),
        descricao:
          "Catálogo de marcas e modelos registrados no Brasil, com filtros por estado, exclusivos e tipo, a partir dos dados da SENATRAN.",
        url: urlHash(
          rota.uf ? "#/ranking/" + rota.uf.toLowerCase() : "#/ranking",
        ),
      };
    case "ranking-municipios":
      return {
        titulo: tituloPagina("Ranking de municípios"),
        descricao:
          "Ranking de municípios brasileiros por frota, densidade e participação na frota, com dados da SENATRAN e do IBGE.",
        url: urlHash("#/ranking/municipios"),
      };
    case "ranking-estados":
      return {
        titulo: tituloPagina("Ranking de estados"),
        descricao:
          "Ranking dos estados brasileiros por frota de veículos e indicadores oficiais da SENATRAN e do IBGE.",
        url: urlHash("#/ranking/estados"),
      };
    case "comparar": {
      const rotulosAba: Record<string, string> = {
        cidades: "cidades",
        estados: "estados",
        regioes: "regiões",
        marcas: "marcas",
        modelos: "modelos",
      };
      const aba = rotulosAba[rota.aba] ?? "itens";
      return {
        titulo: tituloPagina(
          rota.aba === "cidades" ? "Comparar" : "Comparar " + aba,
        ),
        descricao: `Compare ${aba} da frota brasileira lado a lado: totais, perfil SENATRAN e exclusivos, com dados abertos oficiais.`,
        url: urlHash(
          rota.aba === "cidades" ? "#/comparar" : "#/comparar/" + rota.aba,
        ),
      };
    }
    case "marca":
      return {
        titulo: tituloPagina("Marca " + rotuloSlug(rota.marca)),
        descricao: `Frota da marca ${rotuloSlug(rota.marca)} no Brasil: totais por município e estado, modelos, raridade e perfil local SENATRAN.`,
        url: urlHash("#/marca/" + rota.marca),
      };
    case "modelo":
      return {
        titulo: tituloPagina(
          "Modelo " + rotuloSlug(rota.marca) + " " + rotuloSlug(rota.modelo),
        ),
        descricao: `Onde está o ${rotuloSlug(rota.marca)} ${rotuloSlug(rota.modelo)} no Brasil: distribuição por município e estado com dados da SENATRAN.`,
        url: urlHash("#/modelo/" + rota.marca + "/" + rota.modelo),
      };
    case "sobre":
      return {
        titulo: tituloPagina("Sobre os dados"),
        descricao:
          "Fontes, metodologia e licença do Quantos Carros: SENATRAN, IBGE, planilhas por dimensão sem cruzamento individual e código sob GPL-3.0.",
        url: urlHash("#/sobre"),
      };
    default: {
      const _esgotado: never = rota;
      void _esgotado;
      return {
        titulo: NOME_SITE,
        descricao: DESCRICAO_PADRAO,
        url: URL_CANONICA,
      };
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

type ScriptJsonLd = {
  type: string;
  id: string;
  textContent: string;
};

type DocMeta = {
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

function setMeta(
  doc: DocMeta,
  seletor: string,
  atributo: string,
  valor: string,
): void {
  doc.querySelector(seletor)?.setAttribute(atributo, valor);
}

/**
 * Atualiza description, Open Graph, Twitter Card e canonical no documento.
 * Não altera document.title (cada página continua responsável pelo título da aba).
 */
export function aplicarMetaSeo(
  meta: MetaSeo,
  doc: DocMeta = docPadrao(),
): void {
  setMeta(doc, 'meta[name="description"]', "content", meta.descricao);
  setMeta(doc, 'meta[property="og:title"]', "content", meta.titulo);
  setMeta(doc, 'meta[property="og:description"]', "content", meta.descricao);
  setMeta(doc, 'meta[property="og:url"]', "content", meta.url);
  setMeta(doc, 'meta[name="twitter:title"]', "content", meta.titulo);
  setMeta(doc, 'meta[name="twitter:description"]', "content", meta.descricao);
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
  const existente =
    typeof doc.getElementById === "function"
      ? doc.getElementById(ID_JSONLD_BREADCRUMB)
      : null;

  if (!itens || itens.length === 0) {
    existente?.remove();
    return;
  }

  const json = JSON.stringify(jsonLdBreadcrumb(itens));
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
  script.id = ID_JSONLD_BREADCRUMB;
  script.textContent = json;
  doc.head.appendChild(script);
}

/** Aplica os metadados e o BreadcrumbList derivados da rota ativa. */
export function atualizarMetaPorRota(
  rota: Rota,
  doc: DocMeta = docPadrao(),
  extras?: { rotuloMunicipio?: string },
): void {
  aplicarMetaSeo(metaPorRota(rota), doc);
  aplicarBreadcrumbJsonLd(breadcrumbPorRota(rota, extras), doc);
}
