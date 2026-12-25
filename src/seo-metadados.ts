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
 * Limite SERP de `document.title` — espelha `LIMITE_TITULO_SEO` em
 * `seo-meta` (constante local para evitar import circular).
 */
const LIMITE_TITULO_BUSCA = 65;

/**
 * Preposições/artigos que não devem fechar um nome de município encurtado.
 * (Alinhado à limpeza de `sanitizarTituloSeo`.)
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
   * Texto de `?q=` em `#/pesquisa` (já decodificado).
   * Vazio/ausente = página genérica de pesquisa.
   */
  consultaPesquisa?: string;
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
 * Título natural de modelo. Só inclui "Frota por cidade" se couber inteiro.
 */
export function tituloModeloBusca(marca: string, modelo: string): string {
  const pergunta = `Quantos ${marca.trim()} ${modelo.trim()} tem no Brasil?`;
  return tituloDentroDoLimite(`${pergunta} Frota por cidade`, pergunta);
}

export function descricaoModeloBusca(marca: string, modelo: string): string {
  return `Quantos ${marca.trim()} ${modelo.trim()} existem no Brasil? Distribuição por município e estado, raridade, exclusividade e perfil SENATRAN com dados oficiais.`;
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

/** Hash canônico de `#/exclusivos` com filtros SEO refletidos na query. */
export function hashExclusivosSeo(ctx: ContextoSeoMetadados): string {
  const p = new URLSearchParams();
  if (ctx.grupoExclusivo === "motos") p.set("cat", "motos-exclusivas");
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
 * Título natural de `#/exclusivos` com recorte territorial / aba.
 * Carros e motos ficam estritamente separados.
 * Ex.: `"Carros exclusivos em Curitiba (PR) – Quantos Carros"`,
 * `"Motos exclusivas no Sul – Quantos Carros"`.
 */
export function tituloExclusivosBusca(ctx: ContextoSeoMetadados = {}): string {
  const motos = ctx.grupoExclusivo === "motos";
  const base = motos ? "Motos exclusivas" : "Carros exclusivos";
  const lugar = lugarExclusivosSeo(ctx);
  const temFiltroTerritorial =
    Boolean(ctx.cidadeExclusivos?.trim()) ||
    Boolean(ctx.nomeMunicipio?.trim()) ||
    Boolean(ctx.uf?.trim()) ||
    Boolean(ctx.regiaoExclusivos?.trim());

  // Motos (aba) ou qualquer recorte territorial: título enxuto do lugar.
  // Ex.: "Carros exclusivos em Curitiba (PR)", "Motos exclusivas no Brasil".
  if (temFiltroTerritorial || motos) {
    return tituloDentroDoLimite(`${base} ${lugar}`, base);
  }
  // Carros sem filtro territorial: frase de busca com intenção (home da aba).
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
  const lugar = lugarExclusivosSeo(ctx);
  const outro = motos ? "carros" : "motos";
  // Template curto o bastante para caber com lugares longos (cidade + UF).
  return (
    `${tipo} ${lugar}: marcas e modelos raros com filtros por cidade, UF, região e raridade — ` +
    `dados SENATRAN, sem misturar com ${outro}.`
  );
}

/**
 * Título natural de `#/pesquisa?q=…`.
 * Ex.: `"Pesquisa: Ferrari em Curitiba – Quantos Carros"`.
 */
export function tituloPesquisaBusca(consulta: string): string {
  const q = sanitizarConsultaPesquisaSeo(consulta);
  if (!q) {
    return comSite("Pesquisar quantos carros tem por cidade");
  }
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

/** Descrição de `#/pesquisa` com consulta sanitizada (ou genérica). */
export function descricaoPesquisaBusca(consulta: string): string {
  const q = sanitizarConsultaPesquisaSeo(consulta);
  if (!q) {
    return "Pesquisa avançada da frota: quantos carros tem por local, tipo, marca e dimensão SENATRAN — totais oficiais sem cruzamentos.";
  }
  return (
    `Pesquisa na frota SENATRAN: “${q}”. Totais oficiais por local, tipo, marca e dimensão — ` +
    `sem cruzamentos inventados entre planilhas.`
  );
}

/** Hash canônico de `#/pesquisa` com `?q=` quando a consulta não é vazia. */
export function hashPesquisaSeo(consulta: string): string {
  const q = sanitizarConsultaPesquisaSeo(consulta);
  if (!q) return "#/pesquisa";
  const p = new URLSearchParams();
  p.set("q", q);
  return "#/pesquisa?" + p.toString().replace(/\+/g, "%20");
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
      const pergunta = `Quantos carros tem em ${uf}?`;
      return pack(
        tituloDentroDoLimite(`${pergunta} Frota por município`, pergunta),
        `Frota de veículos em ${uf}: quantos carros tem em cada município, marcas, modelos e perfil SENATRAN, com indicadores per capita do IBGE.`,
        "#/estado/" + rota.uf,
      );
    }
    case "regiao": {
      const nome = NOMES_REGIAO[rota.slug] ?? rotuloSlugSeo(rota.slug);
      const pergunta = `Quantos carros tem na Região ${nome}?`;
      return pack(
        tituloDentroDoLimite(
          `${pergunta} Frota por estado`,
          pergunta,
          `Frota na Região ${nome}`,
        ),
        `Quantos carros tem na Região ${nome}? Frota por estado e município, marcas e perfil SENATRAN, com população do IBGE e comparativos regionais.`,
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
        tituloDentroDoLimite(
          "Destaques da frota brasileira",
          "Destaques da frota SENATRAN",
        ),
        "Destaques e curiosidades da frota brasileira: temas, busca nos cartões e atalhos para a Pesquisa avançada com dados oficiais da SENATRAN.",
        "#/destaques",
      );
    case "exclusivos": {
      // Carros e motos ficam estritamente separados (abas / metadados / JSON-LD).
      // Recortes com ?cidade= / ?uf= / ?regiao= / ?cat=motos-exclusivas geram
      // título e description específicos do filtro territorial.
      return pack(
        tituloExclusivosBusca(ctx),
        descricaoExclusivosBusca(ctx),
        hashExclusivosSeo(ctx),
      );
    }
    case "pesquisa": {
      const consulta = ctx.consultaPesquisa ?? "";
      return pack(
        tituloPesquisaBusca(consulta),
        descricaoPesquisaBusca(consulta),
        hashPesquisaSeo(consulta),
      );
    }
    case "favoritos":
      return pack(
        comSite("Favoritos da frota — salvos no navegador"),
        "Gerencie municípios, estados, regiões, marcas, modelos e pesquisas favoritos — salvos só no navegador, com atalhos para comparar e duelar no mapa da frota.",
        "#/favoritos",
      );
    case "ranking": {
      const uf = rota.uf?.toUpperCase();
      const pergunta = uf
        ? `Ranking de marcas e modelos em ${uf}`
        : "Ranking de marcas e modelos no Brasil";
      return pack(
        tituloDentroDoLimite(pergunta, "Ranking de marcas e modelos"),
        uf
          ? `Ranking de marcas e modelos em ${uf}: quantos veículos por marca e modelo, com filtros e exclusivos — dados oficiais da SENATRAN.`
          : "Ranking de marcas e modelos no Brasil: quantos veículos por marca e modelo, com filtros por estado e exclusivos — dados oficiais da SENATRAN.",
        rota.uf ? "#/ranking/" + rota.uf.toLowerCase() : "#/ranking",
      );
    }
    case "ranking-municipios":
      return pack(
        tituloDentroDoLimite(
          "Ranking de municípios por frota de veículos",
          "Ranking de municípios",
        ),
        "Ranking de municípios brasileiros por frota de veículos, densidade e participação na frota, com dados oficiais da SENATRAN e do IBGE.",
        "#/ranking/municipios",
      );
    case "ranking-estados":
      return pack(
        tituloDentroDoLimite(
          "Ranking de estados por frota de veículos",
          "Ranking de estados",
        ),
        "Ranking dos estados brasileiros por frota de veículos registrados, densidade e participação — indicadores oficiais da SENATRAN e do IBGE.",
        "#/ranking/estados",
      );
    case "comparar": {
      const descricoesAba: Record<string, string> = {
        cidades:
          "Compare quantos carros tem em cada cidade do Brasil: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        estados:
          "Compare quantos carros tem entre estados: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        regioes:
          "Compare quantos carros tem entre regiões: totais, perfil SENATRAN, exclusivos e duelo rápido, com dados abertos oficiais.",
        marcas:
          "Compare marcas da frota brasileira: quantos veículos cada marca tem no Brasil, perfil SENATRAN e placar lado a lado com dados oficiais.",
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
        tituloDentroDoLimite(tituloAba, "Comparar frota brasileira"),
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
