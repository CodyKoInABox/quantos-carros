/**
 * Metadados SEO leves por rota (description, Open Graph).
 * Módulo pequeno, import estático — sem import() dinâmico.
 */

import type { Rota } from "./rotas";
import { NOME_SITE, TITULO_MAPA, tituloPagina } from "./titulos";

/** URL canônica do site no GitHub Pages. */
export const URL_CANONICA = "https://codykoinabox.github.io/quantos-carros/";

/** Imagem OG absoluta (1200×630). */
export const URL_OG_IMAGE = URL_CANONICA + "og-image.png";

/** Descrição padrão do site (pt-BR). */
export const DESCRICAO_PADRAO =
  "Explore o mapa interativo da frota brasileira: veículos registrados em cada município, estado e região, com dados oficiais abertos da SENATRAN e população do IBGE. Compare marcas, modelos, rankings e destaques.";

export type MetaSeo = {
  titulo: string;
  descricao: string;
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
          "Visão geral da frota de veículos registrados no Brasil: totais, composição por tipo, marcas e evolução com dados da SENATRAN e população do IBGE.",
        url: urlHash("#/brasil"),
      };
    case "estado":
      return {
        titulo: tituloPagina("Estado " + rota.uf),
        descricao: `Frota de veículos registrados em ${rota.uf}: municípios, marcas, modelos e indicadores com dados oficiais da SENATRAN e do IBGE.`,
        url: urlHash("#/estado/" + rota.uf),
      };
    case "regiao": {
      const nome = NOMES_REGIAO[rota.slug] ?? rotuloSlug(rota.slug);
      return {
        titulo: tituloPagina("Região " + nome),
        descricao: `Frota de veículos na região ${nome}: estados, municípios e indicadores com dados abertos da SENATRAN e população do IBGE.`,
        url: urlHash("#/regiao/" + rota.slug),
      };
    }
    case "municipio":
      return {
        titulo: tituloPagina("Município"),
        descricao: `Detalhes da frota de veículos no município (código IBGE ${rota.codigo}): tipos, marcas, modelos e comparação com o estado e o Brasil.`,
        url: urlHash("#/municipio/" + rota.codigo),
      };
    case "destaques":
      return {
        titulo: tituloPagina("Destaques"),
        descricao:
          "Recordes e destaques da frota brasileira: municípios e estados com mais veículos, marcas líderes e curiosidades com dados da SENATRAN.",
        url: urlHash("#/destaques"),
      };
    case "exclusivos":
      return {
        titulo: tituloPagina("Exclusivos"),
        descricao:
          "Marcas exclusivas e superesportivos registrados no Brasil: onde estão e quantos há, com dados oficiais da SENATRAN.",
        url: urlHash("#/exclusivos"),
      };
    case "pesquisa":
      return {
        titulo: tituloPagina("Pesquisa avançada"),
        descricao:
          "Pesquisa avançada da frota brasileira: combine localização com tipo, marca, cor, combustível, ano, potência e outras dimensões oficiais da SENATRAN.",
        url: urlHash("#/pesquisa"),
      };
    case "ranking":
      return {
        titulo: tituloPagina(
          "Marcas e modelos",
          rota.uf ? rota.uf.toUpperCase() : null,
        ),
        descricao:
          "Ranking de marcas e modelos de veículos registrados no Brasil, com filtros por estado e tipo, a partir dos dados da SENATRAN.",
        url: urlHash(
          rota.uf ? "#/ranking/" + rota.uf.toLowerCase() : "#/ranking",
        ),
      };
    case "ranking-municipios":
      return {
        titulo: tituloPagina("Ranking de municípios"),
        descricao:
          "Ranking de municípios brasileiros por frota de veículos, densidade e outros indicadores com dados da SENATRAN e do IBGE.",
        url: urlHash("#/ranking/municipios"),
      };
    case "ranking-estados":
      return {
        titulo: tituloPagina("Ranking de estados"),
        descricao:
          "Ranking dos estados brasileiros por frota de veículos e indicadores derivados dos dados oficiais da SENATRAN e do IBGE.",
        url: urlHash("#/ranking/estados"),
      };
    case "comparar":
      return {
        titulo: tituloPagina("Comparar"),
        descricao:
          "Compare municípios, estados, regiões, marcas ou modelos da frota brasileira lado a lado, com dados abertos da SENATRAN.",
        url: urlHash(
          rota.aba === "cidades" ? "#/comparar" : "#/comparar/" + rota.aba,
        ),
      };
    case "marca":
      return {
        titulo: tituloPagina(rotuloSlug(rota.marca)),
        descricao: `Frota da marca ${rotuloSlug(rota.marca)} no Brasil: totais por município, estado e modelos, com dados oficiais da SENATRAN.`,
        url: urlHash("#/marca/" + rota.marca),
      };
    case "modelo":
      return {
        titulo: tituloPagina(
          rotuloSlug(rota.marca) + " " + rotuloSlug(rota.modelo),
        ),
        descricao: `Onde está o ${rotuloSlug(rota.marca)} ${rotuloSlug(rota.modelo)} no Brasil: distribuição por município e estado com dados da SENATRAN.`,
        url: urlHash("#/modelo/" + rota.marca + "/" + rota.modelo),
      };
    case "sobre":
      return {
        titulo: tituloPagina("Sobre os dados"),
        descricao:
          "Fontes, metodologia e licença do Quantos Carros: dados abertos da SENATRAN, população do IBGE e código sob GPL-3.0.",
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

type DocMeta = {
  querySelector(
    sel: string,
  ): { setAttribute(n: string, v: string): void } | null;
};

function setMeta(
  doc: DocMeta,
  seletor: string,
  atributo: string,
  valor: string,
): void {
  doc.querySelector(seletor)?.setAttribute(atributo, valor);
}

/**
 * Atualiza description, og:title, og:description e og:url no documento.
 * Não altera document.title (cada página continua responsável pelo título da aba).
 */
export function aplicarMetaSeo(meta: MetaSeo, doc: DocMeta = document): void {
  setMeta(doc, 'meta[name="description"]', "content", meta.descricao);
  setMeta(doc, 'meta[property="og:title"]', "content", meta.titulo);
  setMeta(doc, 'meta[property="og:description"]', "content", meta.descricao);
  setMeta(doc, 'meta[property="og:url"]', "content", meta.url);
}

/** Aplica os metadados derivados da rota ativa. */
export function atualizarMetaPorRota(
  rota: Rota,
  doc: DocMeta = document,
): void {
  aplicarMetaSeo(metaPorRota(rota), doc);
}
