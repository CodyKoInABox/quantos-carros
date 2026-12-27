/**
 * Interpretação pura de consultas em linguagem natural (pt-BR) para a Busca Global.
 * Remove ruído de pergunta (“quantos carros em…”, “frota do…”) e extrai
 * páginas, locais e marcas candidatas — sem DOM e sem inventar rotas.
 */

import {
  marcaOuModeloValidoParaBusca,
  normalizar,
  slugsModeloDaBusca,
  type ItemBusca,
} from "./busca";
import { REGIOES } from "./regiao-estado-base";
import type { PorteMunicipio } from "./ranking-municipios-estado";
import { HASH_BRASIL, HASH_EXCLUSIVOS } from "./rotas";
import { hashMunicipioTema, nomeUfSeo } from "./seo-metadados";

/** Slug de porte populacional na URL (`PorteMunicipio` sem `""`). */
export type PorteMunicipioIntencao = Exclude<PorteMunicipio, "">;

export const HASH_COMPARAR_INTENCAO = "#/comparar";
/** Comparador de estados. Rota real em `rotas.ts` / `comparar-mm-rotas.ts`. */
export const HASH_COMPARAR_ESTADOS_INTENCAO = "#/comparar/estados";
/** Comparador de regiões. Rota real em `rotas.ts` / `comparar-mm-rotas.ts`. */
export const HASH_COMPARAR_REGIOES_INTENCAO = "#/comparar/regioes";
/** Comparador de marcas (`#/comparar/marcas?itens=`). */
export const HASH_COMPARAR_MARCAS_INTENCAO = "#/comparar/marcas";
/** Comparador de modelos (`#/comparar/modelos?itens=`). */
export const HASH_COMPARAR_MODELOS_INTENCAO = "#/comparar/modelos";
export const HASH_RANKING_INTENCAO = "#/ranking";
/** Ranking de municípios (frota / cidades). Rota real em `rotas.ts`. */
export const HASH_RANKING_MUNICIPIOS_INTENCAO = "#/ranking/municipios";
/** Ranking de estados. Rota real em `rotas.ts`. */
export const HASH_RANKING_ESTADOS_INTENCAO = "#/ranking/estados";
/**
 * Carros por habitante — `?indicador=automoveis-por-mil` é o parâmetro real
 * de `#/ranking/municipios` (`ranking-municipios.ts`).
 */
export const HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=automoveis-por-mil";
/**
 * Estados por habitante — mesmo `?indicador=automoveis-por-mil` em
 * `#/ranking/estados` (`ranking-estados.ts`).
 */
export const HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=automoveis-por-mil";
/**
 * Motos por habitante — `?indicador=motocicletas-por-mil` em
 * `#/ranking/municipios` (`ranking-municipios.ts`).
 */
export const HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=motocicletas-por-mil";
/**
 * Estados · motos por habitante — mesmo `?indicador=motocicletas-por-mil` em
 * `#/ranking/estados` (`ranking-estados.ts`).
 */
export const HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=motocicletas-por-mil";
/**
 * Cidades com mais motos — `?tipo=motocicleta` é o filtro SENATRAN real
 * (`slugTipo("MOTOCICLETA")` em `selecao.ts` / `hashRankingMunicipios`).
 */
export const HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?tipo=motocicleta";
/**
 * Estados com mais motos — mesmo `?tipo=motocicleta` em `#/ranking/estados`
 * (`ranking-estados.ts` / `hashRankingEstados`).
 */
export const HASH_RANKING_ESTADOS_MOTOS_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?tipo=motocicleta";
/**
 * Participação de motos na frota — `?indicador=motos-pct` em
 * `#/ranking/municipios` (`ranking-municipios.ts`).
 */
export const HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=motos-pct";
/**
 * Estados · % de motos — mesmo `?indicador=motos-pct` em
 * `#/ranking/estados` (`ranking-estados.ts`).
 */
export const HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=motos-pct";

/**
 * Hash `#/ranking/municipios?tipo=<slug>&indicador=tipo-pct` — contrato real
 * de `hashRankingMunicipios` (`tipo` antes de `indicador`; slug de `slugTipo`).
 */
export function hashRankingMunicipiosTipoPctIntencao(slug: string): string {
  return (
    HASH_RANKING_MUNICIPIOS_INTENCAO + "?tipo=" + slug + "&indicador=tipo-pct"
  );
}

/**
 * Hash `#/ranking/estados?tipo=<slug>&indicador=tipo-pct` — mesmo contrato de
 * `hashRankingEstados` / `reconciliarTipoIndicador`.
 */
export function hashRankingEstadosTipoPctIntencao(slug: string): string {
  return (
    HASH_RANKING_ESTADOS_INTENCAO + "?tipo=" + slug + "&indicador=tipo-pct"
  );
}

/**
 * Hash `#/ranking/municipios?tipo=<slug>&indicador=por-mil` — contrato real
 * de `hashRankingMunicipios` (`tipo` antes de `indicador`; `INDICADORES_COM_TIPO`).
 */
export function hashRankingMunicipiosTipoPorMilIntencao(slug: string): string {
  return (
    HASH_RANKING_MUNICIPIOS_INTENCAO + "?tipo=" + slug + "&indicador=por-mil"
  );
}

/**
 * Hash `#/ranking/estados?tipo=<slug>&indicador=por-mil` — mesmo contrato de
 * `hashRankingEstados` / `reconciliarTipoIndicador`.
 */
export function hashRankingEstadosTipoPorMilIntencao(slug: string): string {
  return HASH_RANKING_ESTADOS_INTENCAO + "?tipo=" + slug + "&indicador=por-mil";
}

/**
 * Frota total por habitante — `?indicador=por-mil` sem `tipo` em
 * `#/ranking/municipios` (densidade da frota / taxa de motorização).
 */
export const HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=por-mil";

/**
 * Estados · frota por habitante — mesmo `?indicador=por-mil` sem `tipo` em
 * `#/ranking/estados`.
 */
export const HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=por-mil";

/**
 * Elétricos e híbridos — `?indicador=eletricos` em `#/ranking/municipios`
 * (`ranking-municipios.ts` / `hashRankingMunicipios`).
 */
export const HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=eletricos";
/**
 * Estados · elétricos e híbridos — mesmo `?indicador=eletricos` em
 * `#/ranking/estados` (`ranking-estados.ts` / `hashRankingEstados`).
 */
export const HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=eletricos";
/**
 * Participação de elétricos/híbridos na frota — `?indicador=eletricos-pct`
 * em `#/ranking/municipios` (`ranking-municipios.ts`).
 */
export const HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=eletricos-pct";
/**
 * Estados · % de elétricos/híbridos — mesmo `?indicador=eletricos-pct` em
 * `#/ranking/estados` (`ranking-estados.ts`).
 */
export const HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=eletricos-pct";
/**
 * Participação de veículos a diesel na frota — `?indicador=diesel-pct`
 * em `#/ranking/municipios` (`ranking-municipios.ts`).
 */
export const HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=diesel-pct";
/**
 * Estados · % de veículos a diesel — mesmo `?indicador=diesel-pct` em
 * `#/ranking/estados` (`ranking-estados.ts`).
 */
export const HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=diesel-pct";
/**
 * Participação de veículos flex (álcool/gasolina) na frota —
 * `?indicador=flex-pct` em `#/ranking/municipios` (`ranking-municipios.ts`).
 */
export const HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=flex-pct";
/**
 * Estados · % de veículos flex (álcool/gasolina) — mesmo `?indicador=flex-pct`
 * em `#/ranking/estados` (`ranking-estados.ts`).
 */
export const HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=flex-pct";
/**
 * Participação de veículos a gasolina pura na frota —
 * `?indicador=gasolina-pct` em `#/ranking/municipios` (`ranking-municipios.ts`).
 * Só a categoria SENATRAN `gasolina` (não flex `alcool-gasolina` nem misturas).
 */
export const HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=gasolina-pct";
/**
 * Estados · % de veículos a gasolina pura — mesmo `?indicador=gasolina-pct`
 * em `#/ranking/estados` (`ranking-estados.ts`). Só a categoria SENATRAN
 * `gasolina` (não flex `alcool-gasolina` nem misturas).
 */
export const HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=gasolina-pct";
/**
 * Crescimento da frota — `?indicador=crescimento` em `#/ranking/municipios`.
 */
export const HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO =
  HASH_RANKING_MUNICIPIOS_INTENCAO + "?indicador=crescimento";
/**
 * Estados · crescimento da frota — mesmo `?indicador=crescimento` em
 * `#/ranking/estados`.
 */
export const HASH_RANKING_ESTADOS_CRESCIMENTO_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=crescimento";
/**
 * Idade média da frota por estado — `?indicador=idade-media` em
 * `#/ranking/estados` (`ranking-estados.ts`). Padrão SPA = frota mais nova
 * (`ord` omitido ≡ `valor` asc); frota mais antiga usa `ord=valor-desc`.
 * Indicador só de estados (municípios caem para `total`).
 */
export const HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO =
  HASH_RANKING_ESTADOS_INTENCAO + "?indicador=idade-media";

/**
 * Idade média da frota nos municípios de um estado — query
 * `?indicador=idade-media` em `#/estado/<UF>` (Ctrl+K). Ordenação alinhada a
 * `ranking-municipios-estado.ts` (`ORD_RANKING_MUNICIPIOS_PADRAO` = `valor`
 * desc): frota mais antiga omite `ord`; frota mais nova usa `ord=valor-asc`.
 * Placeholder sem UF — `interpretarIntencaoBuscaGlobal` reescreve com a
 * sigla quando a consulta cita o estado.
 */
export const HASH_ESTADO_IDADE_MEDIA_INTENCAO =
  "#/estado/?indicador=idade-media";

/**
 * Participação de elétricos/híbridos nos municípios de um estado — query
 * `?indicador=eletricos-pct` em `#/estado/<UF>` (Ctrl+K). Ordenação alinhada a
 * `ORD_ELETRICOS_PCT_MUNICIPIOS_LUGAR_PADRAO` (`valor` desc = maior % primeiro);
 * menor proporção usa `ord=valor-asc`. Placeholder sem UF —
 * `interpretarIntencaoBuscaGlobal` reescreve com a sigla ou cai no ranking
 * nacional de municípios quando a consulta não cita estado.
 */
export const HASH_ESTADO_ELETRICOS_PCT_INTENCAO =
  "#/estado/?indicador=eletricos-pct";

/**
 * Valor canônico de `?ord=` para indicador crescente (menor → maior).
 * Contrato real de `formatarOrdUrl` / `serializarOrdemMunicipios` /
 * `hashRankingMunicipios` / `hashRankingEstados` (padrão omitido = `valor` desc,
 * exceto `idade-media` nos estados, cujo padrão omitido já é asc).
 */
export const ORD_RANKING_TERRITORIAL_ASC_INTENCAO = "valor-asc";

/**
 * Valor canônico de `?ord=` para indicador decrescente quando o padrão do
 * indicador é asc — hoje só `idade-media` em `#/ranking/estados`
 * (`ordPadraoRankingEstados` / `hashRankingEstados`).
 */
export const ORD_RANKING_TERRITORIAL_DESC_INTENCAO = "valor-desc";

/**
 * Hash `#/ranking/municipios?tipo=<slug>` — slug de `slugTipo(coluna)` em
 * `selecao.ts` / colunas reais de `meta.tipos` (nunca inventa).
 */
export function hashRankingMunicipiosTipoIntencao(slug: string): string {
  return HASH_RANKING_MUNICIPIOS_INTENCAO + "?tipo=" + slug;
}

/**
 * Hash `#/ranking/estados?tipo=<slug>` — mesmo contrato de
 * `hashRankingEstados` / `resolverTipoColuna`.
 */
export function hashRankingEstadosTipoIntencao(slug: string): string {
  return HASH_RANKING_ESTADOS_INTENCAO + "?tipo=" + slug;
}

/**
 * True se o href é `#/ranking/municipios` (com ou sem query de tipo/indicador),
 * ainda sem `uf`/`regiao`.
 */
export function ehHrefRankingMunicipiosSemEscopoIntencao(
  href: string,
): boolean {
  const base = href.split("?")[0] ?? href;
  if (base !== HASH_RANKING_MUNICIPIOS_INTENCAO) return false;
  return !/[?&](?:uf|regiao)=/i.test(href);
}

/**
 * True se o href é `#/ranking/estados` (com ou sem query de tipo/indicador),
 * ainda sem `regiao`.
 */
export function ehHrefRankingEstadosSemEscopoIntencao(href: string): boolean {
  const base = href.split("?")[0] ?? href;
  if (base !== HASH_RANKING_ESTADOS_INTENCAO) return false;
  return !/[?&]regiao=/i.test(href);
}

/**
 * Acrescenta `uf=<sigla>` a um ranking de municípios — contrato real de
 * `hashRankingMunicipios` (`tipo`/`indicador` antes; `uf` em minúsculas).
 * Null se o href não for `#/ranking/municipios` sem escopo ou a UF for inválida.
 */
export function hashRankingMunicipiosComUfIntencao(
  hrefBase: string,
  uf: string,
): string | null {
  if (!ehHrefRankingMunicipiosSemEscopoIntencao(hrefBase)) return null;
  const u = uf.trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(u)) return null;
  return hrefBase.includes("?") ? hrefBase + "&uf=" + u : hrefBase + "?uf=" + u;
}

/**
 * Alias de `hashRankingMunicipiosComUfIntencao` (PR #1045 — indicadores
 * `eletricos` / `crescimento`). Mantido para callers/testes existentes.
 */
export function hashRankingMunicipiosIndicadorComUfIntencao(
  hrefIndicador: string,
  uf: string,
): string | null {
  return hashRankingMunicipiosComUfIntencao(hrefIndicador, uf);
}

/**
 * Acrescenta `regiao=<slug>` a um ranking de municípios — contrato real de
 * `hashRankingMunicipios` (sem UF; slug IBGE). Null se inválido.
 */
export function hashRankingMunicipiosComRegiaoIntencao(
  hrefBase: string,
  regiao: string,
): string | null {
  if (!ehHrefRankingMunicipiosSemEscopoIntencao(hrefBase)) return null;
  const slug = regiao.trim().toLowerCase();
  if (!REGIOES.some((r) => r.slug === slug)) return null;
  return hrefBase.includes("?")
    ? hrefBase + "&regiao=" + slug
    : hrefBase + "?regiao=" + slug;
}

/**
 * Acrescenta `regiao=<slug>` a um ranking de estados — contrato real de
 * `hashRankingEstados` (`tipo`/`indicador` antes; slug IBGE). Null se inválido.
 */
export function hashRankingEstadosComRegiaoIntencao(
  hrefBase: string,
  regiao: string,
): string | null {
  if (!ehHrefRankingEstadosSemEscopoIntencao(hrefBase)) return null;
  const slug = regiao.trim().toLowerCase();
  if (!REGIOES.some((r) => r.slug === slug)) return null;
  return hrefBase.includes("?")
    ? hrefBase + "&regiao=" + slug
    : hrefBase + "?regiao=" + slug;
}

/**
 * True se o href é `#/ranking/municipios` (com ou sem `tipo`/`indicador`/
 * `uf`/`regiao`), ainda sem `porte`. Rankings de estados nunca passam.
 */
export function ehHrefRankingMunicipiosSemPorteIntencao(href: string): boolean {
  const base = href.split("?")[0] ?? href;
  if (base !== HASH_RANKING_MUNICIPIOS_INTENCAO) return false;
  return !/[?&]porte=/i.test(href);
}

const PORTES_MUNICIPIO_INTENCAO = new Set<string>([
  "ate-20k",
  "20k-100k",
  "100k-500k",
  "acima-500k",
]);

/**
 * Acrescenta `porte=<slug>` a um ranking de municípios — contrato real de
 * `hashRankingMunicipios` (`tipo`/`indicador`/`uf|regiao` antes; `porte`
 * depois, como em `hashRankingMunicipios`). Null se inválido ou se já há
 * `porte` / não for ranking de municípios (nunca estados).
 */
export function hashRankingMunicipiosComPorteIntencao(
  hrefBase: string,
  porte: string,
): string | null {
  if (!ehHrefRankingMunicipiosSemPorteIntencao(hrefBase)) return null;
  const p = porte.trim().toLowerCase();
  if (!PORTES_MUNICIPIO_INTENCAO.has(p)) return null;
  return hrefBase.includes("?")
    ? hrefBase + "&porte=" + p
    : hrefBase + "?porte=" + p;
}

/** True se o href é `#/ranking/municipios` (com ou sem query). */
export function ehHrefRankingMunicipiosIntencao(href: string): boolean {
  const base = href.split("?")[0] ?? href;
  return base === HASH_RANKING_MUNICIPIOS_INTENCAO;
}

/** True se o href é `#/ranking/estados` (com ou sem query). */
export function ehHrefRankingEstadosIntencao(href: string): boolean {
  const base = href.split("?")[0] ?? href;
  return base === HASH_RANKING_ESTADOS_INTENCAO;
}

/**
 * Acrescenta `ord=valor-asc` a um ranking territorial — contrato real de
 * `formatarOrdUrl` / `hashRankingMunicipios` / `hashRankingEstados`
 * (após `tipo`/`indicador`/`uf|regiao`/`porte`; antes de `q`). Null se o
 * href não for ranking territorial ou já tiver `ord`.
 */
export function hashRankingTerritorialComOrdAscIntencao(
  hrefBase: string,
): string | null {
  if (
    !ehHrefRankingMunicipiosIntencao(hrefBase) &&
    !ehHrefRankingEstadosIntencao(hrefBase)
  ) {
    return null;
  }
  if (/[?&]ord=/i.test(hrefBase)) return null;
  return hrefBase.includes("?")
    ? hrefBase + "&ord=" + ORD_RANKING_TERRITORIAL_ASC_INTENCAO
    : hrefBase + "?ord=" + ORD_RANKING_TERRITORIAL_ASC_INTENCAO;
}

/**
 * Acrescenta `ord=valor-desc` a um ranking territorial — usado quando o
 * padrão do indicador é asc (`idade-media` nos estados → frota mais antiga).
 * Null se não for ranking territorial ou já tiver `ord`.
 */
export function hashRankingTerritorialComOrdDescIntencao(
  hrefBase: string,
): string | null {
  if (
    !ehHrefRankingMunicipiosIntencao(hrefBase) &&
    !ehHrefRankingEstadosIntencao(hrefBase)
  ) {
    return null;
  }
  if (/[?&]ord=/i.test(hrefBase)) return null;
  return hrefBase.includes("?")
    ? hrefBase + "&ord=" + ORD_RANKING_TERRITORIAL_DESC_INTENCAO
    : hrefBase + "?ord=" + ORD_RANKING_TERRITORIAL_DESC_INTENCAO;
}

/** True se o href é `#/ranking/estados?indicador=idade-media` (com filtros). */
export function ehHrefRankingEstadosIdadeMediaIntencao(href: string): boolean {
  if (!ehHrefRankingEstadosIntencao(href)) return false;
  return /[?&]indicador=idade-media(?:&|$)/i.test(href);
}

/**
 * Hash `#/estado/<UF>?indicador=idade-media` — idade média / frota mais
 * nova|antiga nos municípios do estado. UF em maiúsculas.
 */
export function hashEstadoIdadeMediaIntencao(uf: string): string {
  const u = uf.trim().toUpperCase();
  return `#/estado/${u}?indicador=idade-media`;
}

/** True se o href é `#/estado/<UF>?indicador=idade-media` (com `ord`). */
export function ehHrefEstadoIdadeMediaIntencao(href: string): boolean {
  if (!/^#\/estado\/[a-z]{2}\?/i.test(href)) return false;
  return /[?&]indicador=idade-media(?:&|$)/i.test(href);
}

/**
 * Acrescenta `ord=valor-asc` a `#/estado/<UF>?indicador=idade-media`
 * (frota mais nova — padrão municipal é `valor` desc). Null se não for
 * esse href ou já tiver `ord`.
 */
export function hashEstadoIdadeMediaComOrdAscIntencao(
  hrefBase: string,
): string | null {
  if (!ehHrefEstadoIdadeMediaIntencao(hrefBase)) return null;
  if (/[?&]ord=/i.test(hrefBase)) return null;
  return hrefBase + "&ord=" + ORD_RANKING_TERRITORIAL_ASC_INTENCAO;
}

/**
 * Hash `#/estado/<UF>?indicador=eletricos-pct` — % de elétricos/híbridos
 * nos municípios do estado. UF em maiúsculas.
 */
export function hashEstadoEletricosPctIntencao(uf: string): string {
  const u = uf.trim().toUpperCase();
  return `#/estado/${u}?indicador=eletricos-pct`;
}

/** True se o href é `#/estado/<UF>?indicador=eletricos-pct` (com `ord`). */
export function ehHrefEstadoEletricosPctIntencao(href: string): boolean {
  if (!/^#\/estado\/[a-z]{2}\?/i.test(href)) return false;
  return /[?&]indicador=eletricos-pct(?:&|$)/i.test(href);
}

/**
 * Acrescenta `ord=valor-asc` a `#/estado/<UF>?indicador=eletricos-pct`
 * (menor proporção — padrão municipal é `valor` desc). Null se não for
 * esse href ou já tiver `ord`.
 */
export function hashEstadoEletricosPctComOrdAscIntencao(
  hrefBase: string,
): string | null {
  if (!ehHrefEstadoEletricosPctIntencao(hrefBase)) return null;
  if (/[?&]ord=/i.test(hrefBase)) return null;
  return hrefBase + "&ord=" + ORD_RANKING_TERRITORIAL_ASC_INTENCAO;
}

/**
 * True se `tokens[i..]` casa a frase (tokens consecutivos).
 * Usado para porte populacional sem confundir nomes próprios
 * (“Campina Grande”, “Rio Grande do Sul”).
 */
function casarFraseTokens(
  tokens: readonly string[],
  i: number,
  frase: readonly string[],
): boolean {
  if (i + frase.length > tokens.length) return false;
  for (let k = 0; k < frase.length; k++) {
    if (tokens[i + k] !== frase[k]) return false;
  }
  return true;
}

function temFraseTokens(
  tokens: readonly string[],
  frase: readonly string[],
): boolean {
  for (let i = 0; i <= tokens.length - frase.length; i++) {
    if (casarFraseTokens(tokens, i, frase)) return true;
  }
  return false;
}

/**
 * Detecta porte populacional em linguagem natural (slugs de `PorteMunicipio`).
 * Só frases explícitas — nunca “grande” solto (evita “Campina Grande”,
 * “Campo Grande”, “Rio Grande”, “Praia Grande”, “Várzea Grande”).
 *
 * - cidades/municípios pequenos · porte pequeno · até 20 mil → `ate-20k`
 * - cidades/municípios médios · porte médio → `20k-100k`
 * - cidades/municípios grandes · porte grande → `100k-500k`
 * - metrópoles · acima/mais de 500 mil → `acima-500k`
 *
 * O chamador só aplica o slug em rankings de municípios (nunca estados).
 */
export function detectarPorteMunicipioIntencao(
  tokens: readonly string[],
): PorteMunicipioIntencao | null {
  if (!tokens.length) return null;

  // Metrópoles / faixa 500k+ (antes de “mais …” genérico de ranking).
  if (
    temFraseTokens(tokens, ["metropole"]) ||
    temFraseTokens(tokens, ["metropoles"])
  ) {
    return "acima-500k";
  }
  if (
    temFraseTokens(tokens, ["acima", "de", "500", "mil"]) ||
    temFraseTokens(tokens, ["mais", "de", "500", "mil"]) ||
    temFraseTokens(tokens, ["acima", "500", "mil"])
  ) {
    return "acima-500k";
  }

  // Até 20 mil hab.
  if (
    temFraseTokens(tokens, ["ate", "20", "mil"]) ||
    temFraseTokens(tokens, ["ate", "20", "mil", "hab"]) ||
    temFraseTokens(tokens, ["ate", "20", "mil", "habitantes"])
  ) {
    return "ate-20k";
  }

  // Frases cidade/município/porte + adjetivo (adjacentes).
  const frasesPequeno: readonly (readonly string[])[] = [
    ["cidades", "pequenas"],
    ["cidade", "pequena"],
    ["municipios", "pequenos"],
    ["municipio", "pequeno"],
    ["porte", "pequeno"],
    ["porte", "pequena"],
  ];
  for (const f of frasesPequeno) {
    if (temFraseTokens(tokens, f)) return "ate-20k";
  }

  const frasesMedio: readonly (readonly string[])[] = [
    ["cidades", "medias"],
    ["cidade", "media"],
    ["municipios", "medios"],
    ["municipio", "medio"],
    ["porte", "medio"],
    ["porte", "media"],
  ];
  for (const f of frasesMedio) {
    if (temFraseTokens(tokens, f)) return "20k-100k";
  }

  const frasesGrande: readonly (readonly string[])[] = [
    ["cidades", "grandes"],
    ["cidade", "grande"],
    ["municipios", "grandes"],
    ["municipio", "grande"],
    ["porte", "grande"],
  ];
  for (const f of frasesGrande) {
    if (temFraseTokens(tokens, f)) return "100k-500k";
  }

  return null;
}

/**
 * Ranking nacional de marcas (`#/ranking?tipo=marcas` em `ranking-mm.ts`).
 */
export const HASH_RANKING_MARCAS_INTENCAO =
  HASH_RANKING_INTENCAO + "?tipo=marcas";
/**
 * Ranking nacional de modelos sem “Sem modelo informado”
 * (`?tipo=modelos&com_modelo=1` — `aplicarComModeloEmParams` só na aba modelos).
 */
export const HASH_RANKING_MODELOS_INTENCAO =
  HASH_RANKING_INTENCAO + "?tipo=modelos&com_modelo=1";
/**
 * Marcas de motos exclusivas no ranking MM (`?exclusivas=motos`).
 * Carros × motos nunca se misturam (`marcas-filtros.ts` / `ranking-mm.ts`).
 */
export const HASH_RANKING_MARCAS_MOTOS_INTENCAO =
  HASH_RANKING_INTENCAO + "?tipo=marcas&exclusivas=motos";
/**
 * Modelos de motos exclusivas, sem “Sem modelo informado”.
 */
export const HASH_RANKING_MODELOS_MOTOS_INTENCAO =
  HASH_RANKING_INTENCAO + "?tipo=modelos&exclusivas=motos&com_modelo=1";
/**
 * Marcas de carros exclusivos no ranking MM (`?exclusivas=carros`).
 * `lerFiltroExclusivasMM` aceita `carros` e o legado `1`.
 */
export const HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO =
  HASH_RANKING_INTENCAO + "?tipo=marcas&exclusivas=carros";
/**
 * Modelos de carros exclusivos (`?tipo=modelos&exclusivas=carros`).
 */
export const HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO =
  HASH_RANKING_INTENCAO + "?tipo=modelos&exclusivas=carros";
/**
 * Modelos de motos exclusivas (aba exclusivas, sem forçar `com_modelo=1`).
 * Distinto de `HASH_RANKING_MODELOS_MOTOS_INTENCAO` (populares + com_modelo).
 */
export const HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO =
  HASH_RANKING_INTENCAO + "?tipo=modelos&exclusivas=motos";
/** Alias semântico: marcas de motos exclusivas = mesmo href de motos MM. */
export const HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS_INTENCAO =
  HASH_RANKING_MARCAS_MOTOS_INTENCAO;
export const HASH_MOTOS_EXCLUSIVAS_INTENCAO =
  HASH_EXCLUSIVOS + "?cat=motos-exclusivas";

/**
 * Hrefs nacionais de ranking MM (`hashRankingMM` sem UF) — base para
 * reescrever `#/ranking/<uf>?…`.
 */
const HREFS_RANKING_MM_NACIONAL = new Set([
  HASH_RANKING_MARCAS_INTENCAO,
  HASH_RANKING_MODELOS_INTENCAO,
  HASH_RANKING_MARCAS_MOTOS_INTENCAO,
  HASH_RANKING_MODELOS_MOTOS_INTENCAO,
  HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO,
  HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO,
  HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO,
]);

/**
 * Ranking MM filtrado por UF (`hashRankingMM` em `ranking-mm.ts`):
 * `#/ranking/sp?tipo=marcas` etc. Só aceita hrefs nacionais conhecidos.
 */
export function hashRankingMmUfIntencao(
  uf: string,
  hrefNacional: string,
): string | null {
  if (!HREFS_RANKING_MM_NACIONAL.has(hrefNacional)) return null;
  const u = uf.trim().toLowerCase();
  if (!/^[a-z]{2}$/.test(u)) return null;
  // `#/ranking` + `?tipo=…` → `#/ranking/<uf>?tipo=…` (mesmo contrato da SPA).
  return (
    HASH_RANKING_INTENCAO +
    "/" +
    u +
    hrefNacional.slice(HASH_RANKING_INTENCAO.length)
  );
}

/** Máximo de UFs no comparador (`MAX_ITENS` em `comparar-mm-rotas.ts`). */
const MAX_UFS_COMPARAR_INTENCAO = 3;
/** Máximo de regiões no comparador (`MAX_REGIOES` em `comparar-mm-rotas.ts`). */
const MAX_REGIOES_COMPARAR_INTENCAO = 5;
/** Máximo de marcas/modelos no duelo MM (`MAX_ITENS` em `comparar-mm-rotas.ts`). */
const MAX_MM_COMPARAR_INTENCAO = 3;
/** Máximo de municípios no comparador (`MAX_CIDADES` em `comparar.ts`). */
const MAX_CIDADES_COMPARAR_INTENCAO = 3;
/** Código IBGE de 7 dígitos em `#/comparar?cidades=`. */
const CODIGO_IBGE_COMPARAR = /^\d{7}$/;

/** Slug de marca em `#/comparar/marcas?itens=` (`lerItensComparar`). */
const SLUG_MARCA_COMPARAR = /^[a-z0-9-]+$/;
/** Chave `marca/modelo` em `#/comparar/modelos?itens=`. */
const CHAVE_MODELO_COMPARAR = /^[a-z0-9-]+\/[a-z0-9-]+$/;

/** Slugs IBGE válidos em `#/comparar/regioes?itens=`. */
const SLUGS_REGIAO_COMPARAR = new Set(REGIOES.map((r) => r.slug));

/** Conectores de duelo (“sp x mg”, “ferrari contra porsche”). */
const TOKEN_CONECTOR_COMPARAR = new Set(["vs", "versus", "x", "contra"]);

/**
 * Páginas temáticas nacionais (espelham `/brasil/<slug>/` do SEO estático).
 * Hashes reconhecidos em `lerRota` / `ehRotaBrasil` como página Brasil.
 */
export const HASH_BRASIL_COMBUSTIVEL_INTENCAO = HASH_BRASIL + "/combustivel";
export const HASH_BRASIL_CORES_INTENCAO = HASH_BRASIL + "/cores";
export const HASH_BRASIL_ANO_FABRICACAO_INTENCAO =
  HASH_BRASIL + "/ano-fabricacao";
export const HASH_BRASIL_TIPOS_INTENCAO = HASH_BRASIL + "/tipos-de-veiculos";
export const HASH_BRASIL_HISTORICO_INTENCAO = HASH_BRASIL + "/historico";

/**
 * Slugs temáticos de estado/região (espelham SEO estático + SPA #972).
 * Brasil tem combustível/cores/ano/tipos/histórico; marcas/modelos/exclusivos
 * só em UF/região/município.
 */
export type SlugTemaIntencao =
  | "combustivel"
  | "cores"
  | "ano-fabricacao"
  | "tipos-de-veiculos"
  | "marcas"
  | "modelos"
  | "historico"
  | "exclusivos";

/**
 * Slugs temáticos municipais (PR #958). Exclusivos de município na busca NL
 * continuam em `#/exclusivos?cidade=…` (não em `/municipio/…/exclusivos`).
 */
export type SlugTemaMunicipioIntencao = SlugTemaIntencao;

const RE_TEMA_TERRITORIO =
  "combustivel|cores|ano-fabricacao|tipos-de-veiculos|marcas|modelos|exclusivos|historico";

/** Temas SPA `#/municipio/<cod>/<tema>` (inclui exclusivos/histórico). */
const RE_TEMA_MUNICIPIO =
  "exclusivos|marcas|modelos|combustivel|cores|ano-fabricacao|tipos-de-veiculos|historico";

const TEMAS_BRASIL: ReadonlySet<SlugTemaIntencao> = new Set([
  "combustivel",
  "cores",
  "ano-fabricacao",
  "tipos-de-veiculos",
  "historico",
]);

/** True se o href é alguma página de ranking (com ou sem query). */
export function ehHrefRankingIntencao(href: string): boolean {
  const base = href.split("?")[0] ?? href;
  return (
    base === HASH_RANKING_INTENCAO ||
    /^#\/ranking\/[a-z]{2}$/i.test(base) ||
    base === HASH_RANKING_MUNICIPIOS_INTENCAO ||
    base === HASH_RANKING_ESTADOS_INTENCAO
  );
}

/**
 * True se o href é ranking MM de marcas/modelos
 * (`#/ranking?tipo=…` ou `#/ranking/<uf>?tipo=…`).
 */
export function ehHrefRankingMmIntencao(href: string): boolean {
  const q = href.indexOf("?");
  if (q < 0) return false;
  const base = href.slice(0, q);
  if (base !== HASH_RANKING_INTENCAO && !/^#\/ranking\/[a-z]{2}$/i.test(base)) {
    return false;
  }
  const tipo = new URLSearchParams(href.slice(q + 1)).get("tipo");
  return tipo === "marcas" || tipo === "modelos";
}

/**
 * True se o ranking MM carrega recorte de exclusivas
 * (`?exclusivas=carros|1|motos`). Carros × motos nunca se misturam.
 */
export function ehHrefRankingMmExclusivasIntencao(href: string): boolean {
  if (!ehHrefRankingMmIntencao(href)) return false;
  const exclusivas = new URLSearchParams(href.slice(href.indexOf("?") + 1)).get(
    "exclusivas",
  );
  return (
    exclusivas === "carros" || exclusivas === "1" || exclusivas === "motos"
  );
}

/**
 * True se o href é comparador de cidades / estados / regiões / marcas /
 * modelos (com ou sem `?itens=` / `?cidades=`).
 */
export function ehHrefCompararIntencao(href: string): boolean {
  const base = href.split("?")[0] ?? href;
  return (
    base === HASH_COMPARAR_INTENCAO ||
    base === HASH_COMPARAR_ESTADOS_INTENCAO ||
    base === HASH_COMPARAR_REGIOES_INTENCAO ||
    base === HASH_COMPARAR_MARCAS_INTENCAO ||
    base === HASH_COMPARAR_MODELOS_INTENCAO
  );
}

/**
 * True se o comparador já veio com pares concretos
 * (`?itens=` ou `?cidades=`).
 */
export function ehHrefCompararComParesIntencao(href: string): boolean {
  if (!ehHrefCompararIntencao(href) || !href.includes("?")) return false;
  return href.includes("itens=") || href.includes("cidades=");
}

/**
 * Hash `#/comparar/estados` ou `#/comparar/estados?itens=SP,RJ`
 * (formato de `hashCompararEstados` / `lerEstadosComparar`).
 */
export function hashCompararEstadosIntencao(ufs: readonly string[]): string {
  const lista: string[] = [];
  for (const bruto of ufs) {
    const u = bruto.trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(u) || lista.includes(u)) continue;
    lista.push(u);
    if (lista.length >= MAX_UFS_COMPARAR_INTENCAO) break;
  }
  return (
    HASH_COMPARAR_ESTADOS_INTENCAO +
    (lista.length ? "?itens=" + lista.join(",") : "")
  );
}

/**
 * Hash `#/comparar/regioes` ou `#/comparar/regioes?itens=sudeste,sul`
 * (formato de `hashCompararRegioes` / `lerRegioesComparar`).
 */
export function hashCompararRegioesIntencao(slugs: readonly string[]): string {
  const lista: string[] = [];
  for (const bruto of slugs) {
    const s = bruto.trim().toLowerCase();
    if (!SLUGS_REGIAO_COMPARAR.has(s) || lista.includes(s)) continue;
    lista.push(s);
    if (lista.length >= MAX_REGIOES_COMPARAR_INTENCAO) break;
  }
  return (
    HASH_COMPARAR_REGIOES_INTENCAO +
    (lista.length ? "?itens=" + lista.join(",") : "")
  );
}

/**
 * Hash `#/comparar/marcas` ou `#/comparar/marcas?itens=ferrari,porsche`
 * (formato de `hashCompararMM` / `lerItensComparar` — só slugs reais).
 */
export function hashCompararMarcasIntencao(slugs: readonly string[]): string {
  const lista: string[] = [];
  for (const bruto of slugs) {
    const s = bruto.trim().toLowerCase();
    if (!SLUG_MARCA_COMPARAR.test(s) || lista.includes(s)) continue;
    lista.push(s);
    if (lista.length >= MAX_MM_COMPARAR_INTENCAO) break;
  }
  return (
    HASH_COMPARAR_MARCAS_INTENCAO +
    (lista.length ? "?itens=" + lista.join(",") : "")
  );
}

/**
 * Hash `#/comparar/modelos` ou `#/comparar/modelos?itens=volkswagen/gol,fiat/uno`
 * (formato de `hashCompararMM` — chave `marca/modelo`, nunca inventa).
 */
export function hashCompararModelosIntencao(chaves: readonly string[]): string {
  const lista: string[] = [];
  for (const bruto of chaves) {
    const c = bruto.trim().toLowerCase();
    if (!CHAVE_MODELO_COMPARAR.test(c) || lista.includes(c)) continue;
    lista.push(c);
    if (lista.length >= MAX_MM_COMPARAR_INTENCAO) break;
  }
  return (
    HASH_COMPARAR_MODELOS_INTENCAO +
    (lista.length ? "?itens=" + lista.join(",") : "")
  );
}

/**
 * Hash `#/comparar` ou `#/comparar?cidades=3550308,4106902`
 * (formato de `hashComparar` / `lerCidadesComparar` — só IBGE de 7 dígitos).
 */
export function hashCompararCidadesIntencao(
  codigos: readonly string[],
): string {
  const lista: string[] = [];
  for (const bruto of codigos) {
    const c = bruto.trim();
    if (!CODIGO_IBGE_COMPARAR.test(c) || lista.includes(c)) continue;
    lista.push(c);
    if (lista.length >= MAX_CIDADES_COMPARAR_INTENCAO) break;
  }
  return (
    HASH_COMPARAR_INTENCAO + (lista.length ? "?cidades=" + lista.join(",") : "")
  );
}

/** True se o href é página temática nacional (combustível/cores/ano/tipos/histórico). */
export function ehHrefBrasilTematicoIntencao(href: string): boolean {
  return (
    href === HASH_BRASIL_COMBUSTIVEL_INTENCAO ||
    href === HASH_BRASIL_CORES_INTENCAO ||
    href === HASH_BRASIL_ANO_FABRICACAO_INTENCAO ||
    href === HASH_BRASIL_TIPOS_INTENCAO ||
    href === HASH_BRASIL_HISTORICO_INTENCAO
  );
}

/** True se o href é `#/estado/<UF>/<tema>` ou `#/regiao/<slug>/<tema>`. */
export function ehHrefEstadoRegiaoTematicoIntencao(href: string): boolean {
  return new RegExp(
    `^#\\/(estado\\/[a-z]{2}|regiao\\/[a-z-]+)\\/(${RE_TEMA_TERRITORIO})$`,
    "i",
  ).test(href);
}

/** True se o href é `#/municipio/<cod>/<tema>` (com ou sem slug no código). */
export function ehHrefMunicipioTematicoIntencao(href: string): boolean {
  return new RegExp(
    `^#\\/municipio\\/\\d{7}(?:-[a-z0-9-]*)?\\/(${RE_TEMA_MUNICIPIO})$`,
    "i",
  ).test(href);
}

/** True se o href é página temática (Brasil, estado, região ou município). */
export function ehHrefTematicoIntencao(href: string): boolean {
  return (
    ehHrefBrasilTematicoIntencao(href) ||
    ehHrefEstadoRegiaoTematicoIntencao(href) ||
    ehHrefMunicipioTematicoIntencao(href)
  );
}

/** Hash `#/estado/<UF>/<tema>` (UF em maiúsculas). */
export function hashTemaEstadoIntencao(
  uf: string,
  tema: SlugTemaIntencao,
): string {
  return `#/estado/${uf.toUpperCase()}/${tema}`;
}

/** Hash `#/regiao/<slug>/<tema>`. */
export function hashTemaRegiaoIntencao(
  slug: string,
  tema: SlugTemaIntencao,
): string {
  return `#/regiao/${slug.toLowerCase()}/${tema}`;
}

/** Hash `#/municipio/<cod>/<tema>` (canônico, sem slug no código). */
export function hashTemaMunicipioIntencao(
  codigo: string,
  tema: SlugTemaMunicipioIntencao,
): string {
  return hashMunicipioTema(codigo, tema);
}

/** Recorte de exclusivos detectado na consulta (carros e motos são estritos). */
export type GrupoExclusivosIntencao = "carros" | "motos";

/** Escopo geográfico do local casado (para subtítulo de exclusivos). */
export type TipoLocalExclusivosIntencao =
  "cidade" | "estado" | "regiao" | "brasil";

/** Plurais comuns de marcas/modelos → singular canônico (normalizado). */
export const PLURAIS_MARCA_PT: Readonly<Record<string, string>> = {
  ferraris: "ferrari",
  porsches: "porsche",
  lamborghinis: "lamborghini",
  mclarens: "mclaren",
  maseratis: "maserati",
  bmws: "bmw",
  audis: "audi",
  fuscas: "fusca",
  civics: "civic",
  golfs: "golf",
  corollas: "corolla",
  onixs: "onix",
  onixes: "onix",
  hb20s: "hb20",
  mercedess: "mercedes",
  toyotaas: "toyota",
  toyotas: "toyota",
  hondas: "honda",
  fords: "ford",
  fiats: "fiat",
  nissans: "nissan",
  jeeps: "jeep",
  volkswagens: "volkswagen",
  chevrolets: "chevrolet",
  hyundais: "hyundai",
  peugeots: "peugeot",
  renaults: "renault",
};

/** Palavras de pergunta / frota que não ajudam no fuzzy. */
const RUIDO_PERGUNTA = new Set([
  "quanto",
  "quanta",
  "quantos",
  "quantas",
  "qual",
  "quais",
  "tem",
  "ha",
  "há",
  "existem",
  "existe",
  "frota",
  "total",
  "numero",
  "número",
  "quantidade",
  "qtos",
  "qts",
]);

/** Tipos de veículo usados como enchimento em perguntas naturais. */
const RUIDO_TIPO_VEICULO = new Set([
  "carro",
  "carros",
  "veiculo",
  "veiculos",
  "automovel",
  "automoveis",
  "auto",
  "autos",
  "moto",
  "motos",
  "motocicleta",
  "motocicletas",
]);

/** Preposições e artigos a ignorar no residual. */
const STOPWORDS = new Set([
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "do",
  "da",
  "dos",
  "das",
  "de",
  "o",
  "a",
  "os",
  "as",
  "e",
  "com",
  "por",
  "para",
  "pelo",
  "pela",
  "pelos",
  "pelas",
  "um",
  "uma",
  "uns",
  "umas",
  "ao",
  "aos",
  "à",
  "às",
  "que",
]);

/** Tokens que disparam intenção de página (não viram “marca”). */
const TOKEN_PAGINA = new Set([
  "comparar",
  "comparador",
  "vs",
  "versus",
  "x",
  "contra",
  "ranking",
  "rankings",
  "exclusivo",
  "exclusivos",
  "exclusiva",
  "exclusivas",
  "raro",
  "raros",
  "rara",
  "raras",
  "raridade",
  "raridades",
  "luxo",
  "cidades",
  "cidade",
  "mais",
  "maior",
  "maiores",
  "menos",
  "menor",
  "menores",
  "top",
  "habitante",
  "habitantes",
  "hab",
  "capita",
  "per",
  "percapita",
  "mil",
  "1000",
  "cresceram",
  "cresceu",
  "ufs",
  "uf",
  // Porte populacional (`?porte=` em `#/ranking/municipios`).
  "porte",
  "pequeno",
  "pequena",
  "pequenos",
  "pequenas",
  "medio",
  "media",
  "medios",
  "medias",
  "grande",
  "grandes",
  "metropole",
  "metropoles",
  "ate",
  "acima",
  // Idade média / frota mais nova ou antiga (`?indicador=idade-media`).
  "nova",
  "novo",
  "novas",
  "novos",
  "antiga",
  "antigo",
  "antigas",
  "antigos",
  "velha",
  "velho",
  "velhas",
  "velhos",
  // Participação / proporção (`motos-pct` / `eletricos-pct` / `diesel-pct` /
  // `flex-pct` / `gasolina-pct` / `tipo-pct`).
  "proporcao",
  "proporcoes",
  "percentual",
  "percentuais",
  "porcentagem",
  "porcentagens",
  "porcentual",
  "participacao",
  "participacoes",
  "pct",
  "%",
  "onde",
  // Densidade da frota / taxa de motorização (`?indicador=por-mil`).
  "motorizacao",
  "motorizacoes",
  "taxa",
  // Dimensões temáticas nacionais (não viram marca/modelo).
  "combustivel",
  "combustiveis",
  "eletrico",
  "eletricos",
  "eletrica",
  "eletricas",
  "hibrido",
  "hibridos",
  "hibrida",
  "hibridas",
  "flex",
  "bicombustivel",
  "bicombustiveis",
  "gasolina",
  "diesel",
  "etanol",
  "alcool",
  "gnv",
  "cor",
  "cores",
  "branco",
  "branca",
  "brancos",
  "brancas",
  "preto",
  "preta",
  "pretos",
  "pretas",
  "prata",
  "pratas",
  "vermelho",
  "vermelha",
  "vermelhos",
  "vermelhas",
  "cinza",
  "cinzas",
  "azul",
  "azuis",
  "amarelo",
  "amarela",
  "amarelos",
  "amarelas",
  "verde",
  "verdes",
  "bege",
  "beges",
  "marrom",
  "marrons",
  "laranja",
  "laranjas",
  "comum",
  "comuns",
  "popular",
  "populares",
  "populare",
  "vendida",
  "vendidas",
  "vendido",
  "vendidos",
  "emplacada",
  "emplacadas",
  "emplacado",
  "emplacados",
  "fabricacao",
  "fabricacoes",
  "idade",
  "ano",
  "anos",
  "tipo",
  "tipos",
  "caminhao",
  "caminhoes",
  "onibus",
  "coletivo",
  "coletivos",
  "caminhonete",
  "caminhonetes",
  "picape",
  "picapes",
  "pickup",
  "pickups",
  "camioneta",
  "camionetas",
  "utilitario",
  "utilitarios",
  "motoneta",
  "motonetas",
  "reboque",
  "reboques",
  // Prefixo de “micro-ônibus” (hífen vira espaço em `normalizar`).
  "micro",
  "microonibus",
  // Marcas / modelos (visão geral por território — não viram marca/modelo).
  "marca",
  "marcas",
  "modelo",
  "modelos",
  // Supercarros / superesportivos (atalho de exclusivos de carros).
  "supercarro",
  "supercarros",
  "superesportivo",
  "superesportivos",
  // Histórico / evolução / crescimento da frota (não vira marca).
  "historico",
  "historicos",
  "evolucao",
  "evolucoes",
  "crescimento",
  "crescimentos",
]);

/** Visão geral da dimensão combustível (página temática). */
const TOKEN_DIM_COMBUSTIVEL = new Set(["combustivel", "combustiveis"]);

/** Valores específicos de combustível (elétrico/híbrido/flex…). */
const TOKEN_COMB_ESPECIFICO = new Set([
  "eletrico",
  "eletricos",
  "eletrica",
  "eletricas",
  "hibrido",
  "hibridos",
  "hibrida",
  "hibridas",
  "flex",
  "bicombustivel",
  "bicombustiveis",
  "gasolina",
  "diesel",
  "etanol",
  "alcool",
  "gnv",
]);

/** Visão geral de cores. */
const TOKEN_DIM_COR = new Set(["cor", "cores"]);

/** Cores concretas (branco, preto…). */
const TOKEN_COR_ESPECIFICA = new Set([
  "branco",
  "branca",
  "brancos",
  "brancas",
  "preto",
  "preta",
  "pretos",
  "pretas",
  "prata",
  "pratas",
  "vermelho",
  "vermelha",
  "vermelhos",
  "vermelhas",
  "cinza",
  "cinzas",
  "azul",
  "azuis",
  "amarelo",
  "amarela",
  "amarelos",
  "amarelas",
  "verde",
  "verdes",
  "bege",
  "beges",
  "marrom",
  "marrons",
  "laranja",
  "laranjas",
]);

/** Visão geral de tipos de veículo. */
const TOKEN_DIM_TIPO = new Set(["tipo", "tipos"]);

/** Tipos SENATRAN concretos citados em perguntas naturais. */
const TOKEN_TIPO_ESPECIFICO = new Set([
  "caminhao",
  "caminhoes",
  "onibus",
  "coletivo",
  "coletivos",
  "caminhonete",
  "caminhonetes",
  "picape",
  "picapes",
  "pickup",
  "pickups",
  "camioneta",
  "camionetas",
  "utilitario",
  "utilitarios",
  "motoneta",
  "motonetas",
  "reboque",
  "reboques",
  // “microonibus” colado; “micro”+“onibus” é composto (ver detector).
  "microonibus",
]);

/** Visão geral de marcas (página temática de UF/região/município). */
const TOKEN_DIM_MARCA = new Set(["marca", "marcas"]);

/** Visão geral de modelos (página temática de UF/região/município). */
const TOKEN_DIM_MODELO = new Set(["modelo", "modelos"]);

/** Histórico / evolução / crescimento da frota (Brasil, UF, região ou município). */
const TOKEN_DIM_HISTORICO = new Set([
  "historico",
  "historicos",
  "evolucao",
  "evolucoes",
  "crescimento",
  "crescimentos",
]);

/** Enchimento geográfico (“na região sul”) — não vira marca. */
const RUIDO_GEO = new Set([
  "regiao",
  "regioes",
  "estado",
  "estados",
  "uf",
  "ufs",
  "municipio",
  "municipios",
  "capital",
  "capitais",
]);

/**
 * True se a consulta fala em taxa per capita / por habitante / por mil hab.
 * Aceita “habitante(s)”, “hab”, “per capita”, “por mil”, “por 1000”.
 */
export function temIntencaoPorHabitanteTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  if (
    set.has("habitante") ||
    set.has("habitantes") ||
    set.has("hab") ||
    set.has("capita") ||
    set.has("percapita")
  ) {
    return true;
  }
  // “por mil” / “por 1000” (com ou sem “hab”) — taxa, não volume absoluto.
  const temMil = set.has("mil") || set.has("1000");
  return temMil && set.has("por");
}

/** True se cita elétrico(s) / híbrido(s) — indicador `eletricos` do ranking. */
export function temTokenEletricoHibrido(set: ReadonlySet<string>): boolean {
  return (
    set.has("eletrico") ||
    set.has("eletricos") ||
    set.has("eletrica") ||
    set.has("eletricas") ||
    set.has("hibrido") ||
    set.has("hibridos") ||
    set.has("hibrida") ||
    set.has("hibridas")
  );
}

/**
 * True se a consulta pede ranking de crescimento da frota (não o histórico
 * temático). “crescimento da frota” / “evolução” sozinhos ficam de fora —
 * exigem sinal de ranking (ranking/cidades/estados/maior/cresceram).
 */
/**
 * True se a consulta pede ordenação crescente do indicador (menor → maior)
 * nos rankings territoriais: “menos”, “menor”, “menores”.
 */
export function temIntencaoOrdemCrescenteTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  return set.has("menos") || set.has("menor") || set.has("menores");
}

export function temIntencaoCrescimentoRankingTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  if (set.has("cresceram") || set.has("cresceu")) return true;
  const temCresc = set.has("crescimento") || set.has("crescimentos");
  if (!temCresc) return false;
  return (
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maior") ||
    set.has("maiores") ||
    set.has("menor") ||
    set.has("menores") ||
    set.has("menos") ||
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio") ||
    set.has("estados") ||
    set.has("estado") ||
    set.has("ufs") ||
    set.has("uf")
  );
}

/**
 * True se a consulta cita lexema de proporção / percentual / participação
 * na frota (vocabulário compartilhado por `motos-pct`, `eletricos-pct`,
 * `diesel-pct`, `flex-pct`, `gasolina-pct` e `tipo-pct`). Inclui `%` isolado
 * (“maior % de elétricos”).
 */
export function temLexPctFrotaTokens(tokens: readonly string[]): boolean {
  const set = new Set(tokens);
  return (
    set.has("proporcao") ||
    set.has("proporcoes") ||
    set.has("proporcional") ||
    set.has("proporcionalmente") ||
    set.has("percentual") ||
    set.has("percentuais") ||
    set.has("porcentagem") ||
    set.has("porcentagens") ||
    set.has("porcentual") ||
    set.has("participacao") ||
    set.has("participacoes") ||
    set.has("pct") ||
    set.has("%")
  );
}

/**
 * True se a consulta pede participação / proporção / percentual de motos na
 * frota (`?indicador=motos-pct`), ou o contraste “mais moto(s) que carro(s)”.
 * Não cobre volume absoluto (“mais motos”) nem taxa per capita.
 */
export function temIntencaoMotosPctTokens(tokens: readonly string[]): boolean {
  const set = new Set(tokens);
  if (!temTokenMoto(set)) return false;
  // Per capita é outro indicador (`motocicletas-por-mil`).
  if (temIntencaoPorHabitanteTokens(tokens)) return false;

  if (temLexPctFrotaTokens(tokens)) return true;

  // “onde tem mais moto que carro” / “mais motos que carros”.
  const temCarro =
    set.has("carro") ||
    set.has("carros") ||
    set.has("automovel") ||
    set.has("automoveis");
  return set.has("mais") && set.has("que") && temCarro;
}

/**
 * True se a consulta pede participação / proporção / percentual de
 * elétricos/híbridos na frota (`?indicador=eletricos-pct`).
 * Volume absoluto (“mais elétricos”) permanece em `indicador=eletricos`.
 */
export function temIntencaoEletricosPctTokens(
  tokens: readonly string[],
): boolean {
  if (!temTokenEletricoHibrido(new Set(tokens))) return false;
  if (temIntencaoPorHabitanteTokens(tokens)) return false;
  return temLexPctFrotaTokens(tokens);
}

/** Lexemas de frota/carros “mais nova” (idade média menor). */
export function temIntencaoFrotaMaisNovaTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  return (
    set.has("nova") || set.has("novo") || set.has("novas") || set.has("novos")
  );
}

/**
 * Lexemas de frota/carros “mais antiga/velha” (idade média maior) —
 * nos estados vira `ord=valor-desc` em `indicador=idade-media`.
 */
export function temIntencaoFrotaMaisAntigaTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  return (
    set.has("antiga") ||
    set.has("antigo") ||
    set.has("antigas") ||
    set.has("antigos") ||
    set.has("velha") ||
    set.has("velho") ||
    set.has("velhas") ||
    set.has("velhos")
  );
}

/**
 * True se a consulta pede ranking de estados por idade média da frota
 * (`?indicador=idade-media`). Exige menção a estado(s) e sinal de idade /
 * frota nova|antiga. Não compete com marcas/modelos (“marcas com frota
 * mais nova”) nem com páginas temáticas sem “estado”
 * (“idade da frota em SP” / “idade da frota no brasil”).
 */
export function temIntencaoIdadeMediaEstadosTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temEstado =
    set.has("estados") || set.has("estado") || set.has("ufs") || set.has("uf");
  if (!temEstado) return false;
  // Destaques / ranking MM de marcas e modelos — não compete.
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }

  const temIdade = set.has("idade");
  const temMedia = set.has("media") || set.has("medias");
  const temFrota =
    set.has("frota") ||
    set.has("frotas") ||
    set.has("carro") ||
    set.has("carros") ||
    set.has("veiculo") ||
    set.has("veiculos");

  // “idade média da frota por estado” / “idade da frota por estado”.
  if (temIdade && (temMedia || temFrota)) return true;

  // “estados com frota/carros mais nova(s)/antiga(s)/velha(s)”.
  if (
    (temIntencaoFrotaMaisNovaTokens(tokens) ||
      temIntencaoFrotaMaisAntigaTokens(tokens)) &&
    temFrota
  ) {
    return true;
  }

  return false;
}

/**
 * True se a consulta pede ranking de estados por participação de diesel na
 * frota (`?indicador=diesel-pct`). Exige menção a estado(s) e “diesel”,
 * mais sinal de proporção / ranking / mais|menos frota. Não compete com
 * elétricos, tipos SENATRAN (caminhões…), cidades, idade média nem
 * marcas/modelos. Sem “estado”, cidades/municípios usam
 * `temIntencaoDieselPctMunicipiosTokens`.
 */
export function temIntencaoDieselPctEstadosTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temEstado =
    set.has("estados") || set.has("estado") || set.has("ufs") || set.has("uf");
  if (!temEstado) return false;
  if (!set.has("diesel")) return false;
  // Elétricos/híbridos e tipos SENATRAN têm indicadores próprios.
  if (temTokenEletricoHibrido(set)) return false;
  if (detectarSlugTipoRankingIntencao(tokens) != null) return false;
  if (temIntencaoIdadeMediaEstadosTokens(tokens)) return false;
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }
  if (temIntencaoPorHabitanteTokens(tokens)) return false;

  if (temLexPctFrotaTokens(tokens)) return true;

  const temTokenRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maiores") ||
    set.has("menores");
  if (temTokenRanking) return true;

  // “estados com mais/menos/maior/menor veículos/carros a diesel”.
  const temComparativo =
    set.has("mais") ||
    set.has("menos") ||
    set.has("maior") ||
    set.has("menor") ||
    set.has("maiores") ||
    set.has("menores");
  const temFrota =
    set.has("frota") ||
    set.has("frotas") ||
    set.has("carro") ||
    set.has("carros") ||
    set.has("veiculo") ||
    set.has("veiculos");
  return temComparativo && temFrota;
}

/**
 * True se os tokens citam combustível flex / bicombustível / álcool+gasolina
 * (SENATRAN `alcool-gasolina`). Gasolina ou álcool isolados não contam.
 * Também reconhece o token colado “alcool/gasolina” (barra sem espaços).
 */
export function temTokenFlexCombustivel(set: ReadonlySet<string>): boolean {
  if (set.has("flex")) return true;
  if (set.has("bicombustivel") || set.has("bicombustiveis")) return true;
  // “álcool/gasolina” / “etanol/gasolina” (normalizar não parte a barra).
  if (set.has("alcool/gasolina") || set.has("etanol/gasolina")) return true;
  // “álcool e gasolina” / “etanol e gasolina”.
  if ((set.has("alcool") || set.has("etanol")) && set.has("gasolina")) {
    return true;
  }
  return false;
}

/**
 * True se os tokens citam gasolina pura (SENATRAN `gasolina`), sem flex /
 * bicombustível / álcool+gasolina.
 */
export function temTokenGasolinaPura(set: ReadonlySet<string>): boolean {
  if (!set.has("gasolina")) return false;
  if (temTokenFlexCombustivel(set)) return false;
  return true;
}

/**
 * True se a consulta pede ranking de estados por participação de flex na
 * frota (`?indicador=flex-pct`). Exige flex / bicombustível / álcool+gasolina
 * e menção a estado(s), ou “ranking flex”. Mais sinal de proporção / ranking /
 * mais|menos. Não compete com diesel, elétricos, tipos SENATRAN, cidades,
 * idade média nem marcas/modelos. Sem “estado”, cidades/municípios usam
 * `temIntencaoFlexPctMunicipiosTokens`. “ranking flex” sem cidade ainda
 * aponta ao ranking de estados.
 */
export function temIntencaoFlexPctEstadosTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temCidade =
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio");
  if (temCidade) return false;
  const temEstado =
    set.has("estados") || set.has("estado") || set.has("ufs") || set.has("uf");
  const temTokenRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maiores") ||
    set.has("menores");
  // “ranking flex” sem citar estado ainda aponta ao ranking de estados.
  if (!temEstado && !temTokenRanking) return false;
  if (!temTokenFlexCombustivel(set)) return false;
  // Diesel, elétricos/híbridos e tipos SENATRAN têm indicadores próprios.
  if (set.has("diesel")) return false;
  if (temTokenEletricoHibrido(set)) return false;
  if (detectarSlugTipoRankingIntencao(tokens) != null) return false;
  if (temIntencaoIdadeMediaEstadosTokens(tokens)) return false;
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }
  if (temIntencaoPorHabitanteTokens(tokens)) return false;

  if (temLexPctFrotaTokens(tokens)) return true;
  if (temTokenRanking) return true;

  // “estados com mais/menos/maior/menor (veículos/carros) flex”.
  // Também “estados menos flex” (flex como sujeito, sem “frota/carros”).
  const temComparativo =
    set.has("mais") ||
    set.has("menos") ||
    set.has("maior") ||
    set.has("menor") ||
    set.has("maiores") ||
    set.has("menores");
  return temComparativo;
}

/**
 * True se a consulta pede ranking de estados por participação de gasolina
 * pura na frota (`?indicador=gasolina-pct`). Exige gasolina (sem flex /
 * álcool+gasolina) e menção a estado(s), ou “ranking gasolina”. Mais sinal
 * de proporção / ranking / mais|menos. Não compete com flex, diesel,
 * elétricos, tipos SENATRAN, cidades, idade média nem marcas/modelos. Sem
 * “estado”, cidades/municípios usam `temIntencaoGasolinaPctMunicipiosTokens`.
 * “ranking gasolina” sem cidade ainda aponta ao ranking de estados.
 */
export function temIntencaoGasolinaPctEstadosTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temCidade =
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio");
  if (temCidade) return false;
  const temEstado =
    set.has("estados") || set.has("estado") || set.has("ufs") || set.has("uf");
  const temTokenRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maiores") ||
    set.has("menores");
  // “ranking gasolina” sem citar estado ainda aponta ao ranking de estados.
  if (!temEstado && !temTokenRanking) return false;
  if (!temTokenGasolinaPura(set)) return false;
  // Diesel, elétricos/híbridos e tipos SENATRAN têm indicadores próprios.
  if (set.has("diesel")) return false;
  if (temTokenEletricoHibrido(set)) return false;
  if (detectarSlugTipoRankingIntencao(tokens) != null) return false;
  if (temIntencaoIdadeMediaEstadosTokens(tokens)) return false;
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }
  if (temIntencaoPorHabitanteTokens(tokens)) return false;

  if (temLexPctFrotaTokens(tokens)) return true;
  if (temTokenRanking) return true;

  // “estados com mais/menos/maior/menor (veículos/carros) a gasolina”.
  // Também “estados menos gasolina” (gasolina como sujeito, sem “frota/carros”).
  const temComparativo =
    set.has("mais") ||
    set.has("menos") ||
    set.has("maior") ||
    set.has("menor") ||
    set.has("maiores") ||
    set.has("menores");
  return temComparativo;
}

/**
 * True se a consulta pede idade média / frota mais nova|antiga das
 * cidades/municípios de um estado (`#/estado/<UF>?indicador=idade-media`).
 * Exige menção a cidade(s)/município(s) e sinal de idade / frota nova|antiga.
 * Não compete com o ranking de estados (`temIntencaoIdadeMediaEstadosTokens`),
 * marcas/modelos, nem com “idade da frota em SP” (sem “cidade/município”).
 * A UF é resolvida em `interpretarIntencaoBuscaGlobal`.
 */
export function temIntencaoIdadeMediaCidadesUfTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temCidade =
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio");
  if (!temCidade) return false;
  // Ranking de estados por idade média tem precedência própria.
  if (temIntencaoIdadeMediaEstadosTokens(tokens)) return false;
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }

  const temIdade = set.has("idade");
  const temMedia = set.has("media") || set.has("medias");
  const temFrota =
    set.has("frota") ||
    set.has("frotas") ||
    set.has("carro") ||
    set.has("carros") ||
    set.has("veiculo") ||
    set.has("veiculos");

  // “idade média da frota das cidades de …” / “idade média das cidades de …”.
  if (temIdade && (temMedia || temFrota)) return true;

  // “cidades de SP com frota/carros mais nova(s)/antiga(s)/velha(s)”.
  if (
    (temIntencaoFrotaMaisNovaTokens(tokens) ||
      temIntencaoFrotaMaisAntigaTokens(tokens)) &&
    temFrota
  ) {
    return true;
  }

  return false;
}

/**
 * True se a consulta pede ranking de municípios/cidades por participação de
 * diesel na frota (`?indicador=diesel-pct`). Exige menção a cidade(s)/
 * município(s) e “diesel”, mais sinal de proporção / ranking / mais|menos.
 * Não compete com o ranking de estados (`temIntencaoDieselPctEstadosTokens`),
 * elétricos, tipos SENATRAN, idade média nem marcas/modelos. Sem
 * cidade/município a consulta segue a dimensão combustível.
 */
export function temIntencaoDieselPctMunicipiosTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temCidade =
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio");
  if (!temCidade) return false;
  // Ranking de estados por diesel-pct tem precedência própria.
  if (
    set.has("estados") ||
    set.has("estado") ||
    set.has("ufs") ||
    set.has("uf")
  ) {
    return false;
  }
  if (!set.has("diesel")) return false;
  // Elétricos/híbridos e tipos SENATRAN têm indicadores próprios.
  if (temTokenEletricoHibrido(set)) return false;
  if (detectarSlugTipoRankingIntencao(tokens) != null) return false;
  if (temIntencaoIdadeMediaCidadesUfTokens(tokens)) return false;
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }
  if (temIntencaoPorHabitanteTokens(tokens)) return false;

  if (temLexPctFrotaTokens(tokens)) return true;

  const temTokenRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maiores") ||
    set.has("menores");
  if (temTokenRanking) return true;

  // “cidades com mais/menos/maior/menor (veículos/carros) a diesel”
  // e “cidades mais/menos diesel” (diesel como sujeito, sem “frota/carros”).
  const temComparativo =
    set.has("mais") ||
    set.has("menos") ||
    set.has("maior") ||
    set.has("menor") ||
    set.has("maiores") ||
    set.has("menores");
  return temComparativo;
}

/**
 * True se a consulta pede ranking de municípios/cidades por participação de
 * flex na frota (`?indicador=flex-pct`). Exige menção a cidade(s)/município(s)
 * e flex / bicombustível / álcool+gasolina, mais sinal de proporção / ranking /
 * mais|menos. Não compete com o ranking de estados
 * (`temIntencaoFlexPctEstadosTokens`), diesel, elétricos, tipos SENATRAN,
 * idade média nem marcas/modelos. Sem cidade/município a consulta segue a
 * dimensão combustível.
 */
export function temIntencaoFlexPctMunicipiosTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temCidade =
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio");
  if (!temCidade) return false;
  // Ranking de estados por flex-pct tem precedência própria.
  if (
    set.has("estados") ||
    set.has("estado") ||
    set.has("ufs") ||
    set.has("uf")
  ) {
    return false;
  }
  if (!temTokenFlexCombustivel(set)) return false;
  // Diesel, elétricos/híbridos e tipos SENATRAN têm indicadores próprios.
  if (set.has("diesel")) return false;
  if (temTokenEletricoHibrido(set)) return false;
  if (detectarSlugTipoRankingIntencao(tokens) != null) return false;
  if (temIntencaoIdadeMediaCidadesUfTokens(tokens)) return false;
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }
  if (temIntencaoPorHabitanteTokens(tokens)) return false;

  if (temLexPctFrotaTokens(tokens)) return true;

  const temTokenRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maiores") ||
    set.has("menores");
  if (temTokenRanking) return true;

  // “cidades com mais/menos/maior/menor (veículos/carros) flex”
  // e “cidades mais/menos flex” / “mais bicombustíveis”.
  const temComparativo =
    set.has("mais") ||
    set.has("menos") ||
    set.has("maior") ||
    set.has("menor") ||
    set.has("maiores") ||
    set.has("menores");
  return temComparativo;
}

/**
 * True se a consulta pede ranking de municípios/cidades por participação de
 * gasolina pura na frota (`?indicador=gasolina-pct`). Exige menção a
 * cidade(s)/município(s) e gasolina (sem flex / álcool+gasolina), mais sinal
 * de proporção / ranking / mais|menos. Não compete com o ranking de estados
 * (`temIntencaoGasolinaPctEstadosTokens`), flex, diesel, elétricos, tipos
 * SENATRAN, idade média nem marcas/modelos. Sem cidade/município a consulta
 * segue a dimensão combustível.
 */
export function temIntencaoGasolinaPctMunicipiosTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temCidade =
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio");
  if (!temCidade) return false;
  // Ranking de estados por gasolina-pct tem precedência própria.
  if (
    set.has("estados") ||
    set.has("estado") ||
    set.has("ufs") ||
    set.has("uf")
  ) {
    return false;
  }
  if (!temTokenGasolinaPura(set)) return false;
  // Diesel, elétricos/híbridos e tipos SENATRAN têm indicadores próprios.
  if (set.has("diesel")) return false;
  if (temTokenEletricoHibrido(set)) return false;
  if (detectarSlugTipoRankingIntencao(tokens) != null) return false;
  if (temIntencaoIdadeMediaCidadesUfTokens(tokens)) return false;
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }
  if (temIntencaoPorHabitanteTokens(tokens)) return false;

  if (temLexPctFrotaTokens(tokens)) return true;

  const temTokenRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maiores") ||
    set.has("menores");
  if (temTokenRanking) return true;

  // “cidades com mais/menos/maior/menor (veículos/carros) a gasolina”
  // e “cidades mais/menos gasolina” (gasolina como sujeito, sem “frota/carros”).
  const temComparativo =
    set.has("mais") ||
    set.has("menos") ||
    set.has("maior") ||
    set.has("menor") ||
    set.has("maiores") ||
    set.has("menores");
  return temComparativo;
}

/**
 * True se a consulta pede % / proporção de elétricos/híbridos nas
 * cidades/municípios de um estado (`#/estado/<UF>?indicador=eletricos-pct`).
 * Exige menção a cidade(s)/município(s) e lexema de proporção + elétrico.
 * Não compete com o ranking de estados (`temEstadoTok` em
 * `detectarPaginasIntencao`), marcas/modelos, nem com volume absoluto
 * (“mais elétricos”). A UF é resolvida em `interpretarIntencaoBuscaGlobal`;
 * sem UF o placeholder cai no ranking nacional de municípios.
 */
export function temIntencaoEletricosPctCidadesUfTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  const temCidade =
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio");
  if (!temCidade) return false;
  // Ranking de estados por eletricos-pct tem precedência própria.
  if (
    set.has("estados") ||
    set.has("estado") ||
    set.has("ufs") ||
    set.has("uf")
  ) {
    return false;
  }
  if (
    set.has("marca") ||
    set.has("marcas") ||
    set.has("modelo") ||
    set.has("modelos")
  ) {
    return false;
  }
  return temIntencaoEletricosPctTokens(tokens);
}

/**
 * Slug `?tipo=` para `indicador=tipo-pct`. Reusa os tipos de
 * `detectarSlugTipoRankingIntencao` (caminhonete inclui `picape`/`pickup`;
 * ônibus inclui `coletivo`/`coletivos`) e ainda aceita automóvel
 * (`carro`/`carros`/`automovel`/`automóveis`) — volume absoluto de carros
 * continua no total (“mais carros”); só a fatia percentual usa
 * `tipo=automovel&indicador=tipo-pct` (“maior/menor proporção de carros na
 * frota”). Caminhonetes/picapes usam `tipo=caminhonete&indicador=tipo-pct`;
 * ônibus/coletivos usam `tipo=onibus&indicador=tipo-pct`. Motocicleta fica
 * em `motos-pct`; combustíveis/elétricos nos indicadores dedicados.
 */
export function detectarSlugTipoPctRankingIntencao(
  tokens: readonly string[],
): string | null {
  const slug = detectarSlugTipoRankingIntencao(tokens);
  if (slug) return slug;
  const set = new Set(tokens);
  if (
    set.has("automovel") ||
    set.has("automoveis") ||
    set.has("carro") ||
    set.has("carros")
  ) {
    return "automovel";
  }
  return null;
}

/**
 * True se a consulta pede % / proporção / participação de um tipo SENATRAN
 * concreto (`?tipo=<slug>&indicador=tipo-pct`), inclusive automóveis,
 * caminhonetes/picapes e ônibus/coletivos. Motos ficam em
 * `temIntencaoMotosPctTokens`; elétricos/híbridos em
 * `temIntencaoEletricosPctTokens`. Não cobre volume absoluto (“mais carros”
 * / “mais caminhonetes” / “mais ônibus” / “mais caminhões”) nem per capita.
 */
export function temIntencaoTipoPctTokens(tokens: readonly string[]): boolean {
  if (!temLexPctFrotaTokens(tokens)) return false;
  if (temIntencaoPorHabitanteTokens(tokens)) return false;
  // Motos / elétricos têm indicadores dedicados (`motos-pct` / `eletricos-pct`).
  if (temIntencaoMotosPctTokens(tokens)) return false;
  if (temIntencaoEletricosPctTokens(tokens)) return false;
  return detectarSlugTipoPctRankingIntencao(tokens) != null;
}

/**
 * True se a consulta cita “motorização” / “taxa de motorização” (densidade
 * da frota). Independente de habitante/per capita.
 */
export function temLexMotorizacaoTokens(tokens: readonly string[]): boolean {
  const set = new Set(tokens);
  return set.has("motorizacao") || set.has("motorizacoes");
}

/**
 * True se a consulta pede taxa per capita de um tipo SENATRAN concreto
 * (`?tipo=<slug>&indicador=por-mil`). Carros/motos ficam nos indicadores
 * dedicados (`automoveis-por-mil` / `motocicletas-por-mil`). Não cobre
 * volume absoluto (“mais caminhões”).
 */
export function temIntencaoTipoPorMilTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  if (
    !temIntencaoPorHabitanteTokens(tokens) &&
    !temLexMotorizacaoTokens(tokens)
  ) {
    return false;
  }
  // Motos → `motocicletas-por-mil` (atalho dedicado).
  if (temTokenMoto(set)) return false;
  return detectarSlugTipoRankingIntencao(tokens) != null;
}

/**
 * True se a consulta pede densidade da frota total / veículos / motorização
 * (`?indicador=por-mil` sem tipo). Carros/automóveis → `automoveis-por-mil`;
 * motos → `motocicletas-por-mil`; tipos SENATRAN → `temIntencaoTipoPorMilTokens`.
 */
export function temIntencaoFrotaPorMilTokens(
  tokens: readonly string[],
): boolean {
  const set = new Set(tokens);
  if (
    !temIntencaoPorHabitanteTokens(tokens) &&
    !temLexMotorizacaoTokens(tokens)
  ) {
    return false;
  }
  if (temTokenMoto(set)) return false;
  if (detectarSlugTipoRankingIntencao(tokens) != null) return false;
  // Carros/automóveis concretos → `automoveis-por-mil` (não frota total).
  // `veiculo(s)` fica de fora de propósito (é frota).
  if (
    set.has("carro") ||
    set.has("carros") ||
    set.has("automovel") ||
    set.has("automoveis")
  ) {
    return false;
  }
  if (temLexMotorizacaoTokens(tokens)) return true;
  return (
    set.has("veiculo") ||
    set.has("veiculos") ||
    set.has("frota") ||
    set.has("frotas")
  );
}

const TOKENS_BRASIL = new Set([
  "brasil",
  "brasileiro",
  "brasileira",
  "brasileiros",
  "brasileiras",
  "nacional",
  "pais",
]);

export interface ContextoIntencaoBuscaGlobal {
  /** Sigla → nome do estado. */
  ufs?: Readonly<Record<string, string>>;
  /** Código → { nome, uf }. */
  municipios?: Readonly<
    Record<string, { nome: string; uf: string; populacao?: number }>
  >;
  /** Apelido normalizado → nome de município normalizado. */
  apelidos?: Readonly<Record<string, string>>;
  /**
   * Índice de marcas/modelos já carregado (Ctrl+K / Home).
   * Só itens reais; nunca inventa nem sugere `"Sem modelo informado"`.
   */
  marcas?: readonly ItemBusca[];
}

export interface IntencaoBuscaGlobal {
  /** Consulta normalizada (sem ?/!). */
  normalizada: string;
  /** True se parece pergunta natural (“quantos…”, “frota de…”). */
  perguntaNatural: boolean;
  /**
   * Texto residual para fuzzy (após limpar ruído).
   * Vazio quando só restaram páginas/intenção estrutural.
   */
  consultaBusca: string;
  /** Tokens semânticos restantes (sem stopwords/ruído). */
  tokensUteis: string[];
  /** Hrefs reais de páginas a priorizar. */
  paginasPrioritarias: string[];
  /** Termos candidatos a marca/modelo (já singularizados). */
  marcasCandidatas: string[];
  /**
   * Trecho candidato a local (cidade, UF, apelido), normalizado.
   * Null se não sobrou local além de Brasil-página.
   */
  localCandidato: string | null;
  /** Mencionou Brasil como lugar / frota nacional. */
  querBrasil: boolean;
  /**
   * Recorte de exclusivos (carros vs motos). Null se a consulta não fala
   * de exclusivos/raros/luxo. Nunca mistura os dois grupos num só valor.
   */
  grupoExclusivos: GrupoExclusivosIntencao | null;
  /**
   * Subtítulo claro da sugestão de exclusivos (seção da cidade/UF/região
   * ou ranking nacional). Null sem intenção de exclusivos.
   */
  subtituloExclusivos: string | null;
}

/** Remove pontuação de pergunta e normaliza. */
export function normalizarConsultaNatural(consulta: string): string {
  return normalizar(
    consulta
      .replace(/[?!¿¡]+/g, " ")
      .replace(/[.,;:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/**
 * Singulariza token de marca/modelo: mapa explícito + heurística pt-BR leve.
 */
export function singularizarTermoMarca(token: string): string {
  const n = normalizar(token);
  if (!n) return n;
  if (PLURAIS_MARCA_PT[n]) return PLURAIS_MARCA_PT[n]!;
  // Já no mapa ou sem plural óbvio.
  if (n.length <= 2) return n;
  if (n.endsWith("oes") && n.length > 4) return n.slice(0, -3) + "ao";
  if (n.endsWith("aes") && n.length > 4) return n.slice(0, -3) + "ao";
  if (n.endsWith("ais") && n.length > 3) return n.slice(0, -2) + "l";
  if (n.endsWith("ns") && n.length > 3) return n.slice(0, -1) + "m";
  // “porsches” → “porsche” (consoante + es); evita “brasil”→“brasi”.
  if (n.endsWith("ches") && n.length > 5) return n.slice(0, -1);
  if (n.endsWith("s") && !n.endsWith("ss") && n.length > 3) {
    return n.slice(0, -1);
  }
  return n;
}

type FraseLocal = { frase: string; tokens: string[] };

/** Mapa UF → nome: contexto ou fallback IBGE (Home sem `ctx.ufs`). */
function ufsParaFrases(
  ctx?: ContextoIntencaoBuscaGlobal,
): Readonly<Record<string, string>> {
  if (ctx?.ufs && Object.keys(ctx.ufs).length > 0) return ctx.ufs;
  const out: Record<string, string> = {};
  for (const r of REGIOES) {
    for (const uf of r.ufs) {
      const nome = nomeUfSeo(uf);
      if (nome) out[uf] = nome;
    }
  }
  return out;
}

function montarFrasesLocal(ctx?: ContextoIntencaoBuscaGlobal): FraseLocal[] {
  const frases: FraseLocal[] = [];
  const push = (texto: string) => {
    const n = normalizar(texto);
    if (!n) return;
    const tokens = n.split(" ").filter(Boolean);
    if (!tokens.length) return;
    frases.push({ frase: n, tokens });
  };

  // Municípios antes de UFs: “são paulo” / “rio de janeiro” preferem a cidade.
  if (ctx?.municipios) {
    for (const m of Object.values(ctx.municipios)) {
      push(m.nome);
      push(`${m.nome} ${m.uf}`);
    }
  }
  if (ctx?.apelidos) {
    for (const apelido of Object.keys(ctx.apelidos)) {
      push(apelido);
    }
  }
  const ufs = ufsParaFrases(ctx);
  for (const [uf, nome] of Object.entries(ufs)) {
    push(uf);
    push(nome);
  }
  // Regiões IBGE (sul, nordeste, centro-oeste…).
  for (const r of REGIOES) {
    push(r.nome);
    push(r.slug);
  }

  // Mais tokens primeiro (São Paulo antes de São).
  frases.sort(
    (a, b) =>
      b.tokens.length - a.tokens.length || b.frase.length - a.frase.length,
  );
  // Dedup por frase.
  const vistos = new Set<string>();
  return frases.filter((f) => {
    if (vistos.has(f.frase)) return false;
    vistos.add(f.frase);
    return true;
  });
}

function casarFrase(
  tokens: readonly string[],
  i: number,
  frase: { readonly tokens: readonly string[] },
): boolean {
  if (i + frase.tokens.length > tokens.length) return false;
  for (let k = 0; k < frase.tokens.length; k++) {
    if (tokens[i + k] !== frase.tokens[k]) return false;
  }
  return true;
}

function temTokenExclusivo(set: ReadonlySet<string>): boolean {
  return (
    set.has("exclusivo") ||
    set.has("exclusivos") ||
    set.has("exclusiva") ||
    set.has("exclusivas") ||
    set.has("raro") ||
    set.has("raros") ||
    set.has("rara") ||
    set.has("raras") ||
    set.has("raridade") ||
    set.has("raridades") ||
    set.has("luxo") ||
    temTokenSupercarro(set)
  );
}

/** “supercarro(s)” / “superesportivo(s)” — sempre carros exclusivos. */
function temTokenSupercarro(set: ReadonlySet<string>): boolean {
  return (
    set.has("supercarro") ||
    set.has("supercarros") ||
    set.has("superesportivo") ||
    set.has("superesportivos")
  );
}

function temTokenMoto(set: ReadonlySet<string>): boolean {
  return (
    set.has("moto") ||
    set.has("motos") ||
    set.has("motocicleta") ||
    set.has("motocicletas")
  );
}

function temTokenCarro(set: ReadonlySet<string>): boolean {
  return (
    set.has("carro") ||
    set.has("carros") ||
    set.has("veiculo") ||
    set.has("veiculos") ||
    set.has("automovel") ||
    set.has("automoveis") ||
    temTokenSupercarro(set)
  );
}

/**
 * Classifica o local casado (cidade / estado / região) a partir do contexto.
 * Homônimos cidade+UF (“são paulo”) preferem cidade quando o município existe.
 */
export function classificarLocalIntencao(
  local: string | null,
  ctx?: ContextoIntencaoBuscaGlobal,
): TipoLocalExclusivosIntencao | null {
  if (!local) return null;
  const n = normalizar(local);
  if (!n) return null;
  if (TOKENS_BRASIL.has(n)) return "brasil";

  for (const r of REGIOES) {
    if (normalizar(r.nome) === n || normalizar(r.slug) === n) return "regiao";
  }

  if (ctx?.apelidos && ctx.apelidos[n]) return "cidade";

  if (ctx?.municipios) {
    for (const m of Object.values(ctx.municipios)) {
      if (normalizar(m.nome) === n || normalizar(`${m.nome} ${m.uf}`) === n) {
        return "cidade";
      }
    }
  }

  if (ctx?.ufs) {
    for (const [uf, nome] of Object.entries(ctx.ufs)) {
      if (uf.toLowerCase() === n || normalizar(nome) === n) return "estado";
    }
  }

  return null;
}

/**
 * Subtítulo sugerido para o resultado de exclusivos (cidade/UF/região/Brasil).
 * Mantém carros e motos estritamente separados no texto.
 */
export function montarSubtituloExclusivos(
  grupo: GrupoExclusivosIntencao,
  tipoLocal: TipoLocalExclusivosIntencao | null,
): string {
  const base = grupo === "motos" ? "motos exclusivas" : "carros exclusivos";
  if (tipoLocal === "cidade") return `seção de ${base} da cidade`;
  if (tipoLocal === "estado") return `seção de ${base} do estado`;
  if (tipoLocal === "regiao") return `seção de ${base} da região`;
  if (tipoLocal === "brasil") return `ranking de ${base} no Brasil`;
  return `página de ${base}`;
}

function ehPaginaExclusivos(href: string): boolean {
  return href === HASH_EXCLUSIVOS || href.startsWith(HASH_EXCLUSIVOS + "?");
}

/** True se o set cita um valor concreto de combustível/cor/tipo. */
export function temValorEspecificoDimensaoIntencao(
  set: ReadonlySet<string>,
): boolean {
  for (const t of set) {
    if (TOKEN_COMB_ESPECIFICO.has(t)) return true;
    if (TOKEN_COR_ESPECIFICA.has(t)) return true;
    if (TOKEN_TIPO_ESPECIFICO.has(t)) return true;
  }
  // “micro-ônibus” / “micro onibus” (hífen → espaço em `normalizar`).
  if (set.has("micro") && set.has("onibus")) return true;
  return false;
}

/**
 * Slug `?tipo=` de ranking SENATRAN a partir dos tokens (pt-BR).
 * Espelha `slugTipo(coluna)` das colunas reais em `meta.tipos` /
 * `selecao.ts` — nunca inventa. Motocicleta fica no atalho dedicado de
 * motos (`HASH_RANKING_*_MOTOS_INTENCAO`). Null sem tipo concreto.
 *
 * Precedência: micro-ônibus antes de ônibus (evita roubar o composto).
 */
export function detectarSlugTipoRankingIntencao(
  tokens: readonly string[],
): string | null {
  const set = new Set(tokens);
  if (set.has("microonibus") || (set.has("micro") && set.has("onibus"))) {
    return "micro-onibus";
  }
  if (set.has("caminhao") || set.has("caminhoes")) return "caminhao";
  if (
    set.has("caminhonete") ||
    set.has("caminhonetes") ||
    set.has("picape") ||
    set.has("picapes") ||
    set.has("pickup") ||
    set.has("pickups")
  ) {
    return "caminhonete";
  }
  if (set.has("camioneta") || set.has("camionetas")) return "camioneta";
  if (set.has("onibus") || set.has("coletivo") || set.has("coletivos")) {
    return "onibus";
  }
  if (set.has("utilitario") || set.has("utilitarios")) return "utilitario";
  if (set.has("motoneta") || set.has("motonetas")) return "motoneta";
  if (set.has("reboque") || set.has("reboques")) return "reboque";
  return null;
}

/**
 * Slug da dimensão temática a partir dos tokens.
 * Precedência: combustível → cores → ano → tipos → marcas → modelos → histórico.
 * Null sem intenção clara. Não compete com exclusivos/rankings (chamador).
 * `exclusivos` não sai daqui — usa `detectarPaginasIntencao` + rewrite UF/região.
 */
export function detectarSlugDimensaoIntencao(
  tokens: readonly string[],
): SlugTemaIntencao | null {
  const set = new Set(tokens);
  const temComb =
    [...TOKEN_DIM_COMBUSTIVEL].some((t) => set.has(t)) ||
    [...TOKEN_COMB_ESPECIFICO].some((t) => set.has(t));
  if (temComb) return "combustivel";

  const temCor =
    [...TOKEN_DIM_COR].some((t) => set.has(t)) ||
    [...TOKEN_COR_ESPECIFICA].some((t) => set.has(t));
  if (temCor) return "cores";

  // “ano de fabricação”, “idade da frota”, “ano de fabricacao no brasil”.
  const temAnoFab =
    set.has("fabricacao") ||
    set.has("fabricacoes") ||
    (set.has("idade") &&
      (set.has("frota") ||
        set.has("frotas") ||
        set.has("carro") ||
        set.has("carros") ||
        set.has("veiculo") ||
        set.has("veiculos"))) ||
    ((set.has("ano") || set.has("anos")) &&
      (set.has("fabricacao") ||
        set.has("fabricacoes") ||
        set.has("frota") ||
        set.has("frotas")));
  if (temAnoFab) return "ano-fabricacao";

  const temTipo =
    [...TOKEN_DIM_TIPO].some((t) => set.has(t)) ||
    [...TOKEN_TIPO_ESPECIFICO].some((t) => set.has(t));
  if (temTipo) return "tipos-de-veiculos";

  // Só visão geral (“marcas mais comuns”) — não confunde com Ferrari/Corolla.
  if ([...TOKEN_DIM_MARCA].some((t) => set.has(t))) return "marcas";
  if ([...TOKEN_DIM_MODELO].some((t) => set.has(t))) return "modelos";

  // Histórico / evolução / crescimento — Brasil, UF, região ou município.
  if ([...TOKEN_DIM_HISTORICO].some((t) => set.has(t))) return "historico";

  return null;
}

/**
 * Slug temático municipal: mesmos temas de UF/região (inclui `historico`).
 * Exclusivos de município ficam em `#/exclusivos?cidade=…`.
 */
export function detectarSlugDimensaoMunicipioIntencao(
  tokens: readonly string[],
): SlugTemaMunicipioIntencao | null {
  return detectarSlugDimensaoIntencao(tokens);
}

/**
 * Dimensão temática nacional a partir dos tokens.
 * Temas com página `#/brasil/<slug>` (sem marcas/modelos/exclusivos).
 * Não compete com exclusivos/rankings (chamador decide).
 */
export function detectarDimensaoBrasilIntencao(
  tokens: readonly string[],
): string | null {
  const slug = detectarSlugDimensaoIntencao(tokens);
  if (!slug || !TEMAS_BRASIL.has(slug)) return null;
  return HASH_BRASIL + "/" + slug;
}

/**
 * UF do local para página temática: prefere estado mesmo em homônimos
 * cidade+UF (“são paulo”, “rio de janeiro”) → SP / RJ.
 */
export function ufDoLocalTematicoIntencao(
  local: string | null,
  ctx?: ContextoIntencaoBuscaGlobal,
): string | null {
  if (!local) return null;
  const n = normalizar(local);
  if (!n) return null;
  const ufs = ufsParaFrases(ctx);
  for (const [uf, nome] of Object.entries(ufs)) {
    if (uf.toLowerCase() === n || normalizar(nome) === n)
      return uf.toUpperCase();
  }
  return null;
}

/** Slug da região IBGE a partir do local casado (`nordeste`, `centro oeste`…). */
export function slugRegiaoDoLocalTematicoIntencao(
  local: string | null,
): string | null {
  if (!local) return null;
  const n = normalizar(local);
  if (!n) return null;
  for (const r of REGIOES) {
    if (normalizar(r.nome) === n || normalizar(r.slug) === n) return r.slug;
  }
  return null;
}

/**
 * Código IBGE do município para página temática.
 * Não rouba homônimos cidade+UF (“são paulo” → estado) nem regiões.
 * Com UF no local (“campinas sp”) casa exato; sem UF, maior população.
 */
export function codigoMunicipioDoLocalTematicoIntencao(
  local: string | null,
  ctx?: ContextoIntencaoBuscaGlobal,
): string | null {
  if (!local || !ctx?.municipios) return null;
  if (ufDoLocalTematicoIntencao(local, ctx)) return null;
  if (slugRegiaoDoLocalTematicoIntencao(local)) return null;

  const n = normalizar(local);
  if (!n) return null;
  const viaApelido = ctx.apelidos?.[n];
  const busca = viaApelido ? normalizar(viaApelido) : n;
  if (!busca) return null;

  const entries = Object.entries(ctx.municipios);
  for (const [cod, m] of entries) {
    if (normalizar(`${m.nome} ${m.uf}`) === busca) return cod;
  }

  const porNome = entries.filter(([, m]) => normalizar(m.nome) === busca);
  if (!porNome.length) return null;
  if (porNome.length === 1) return porNome[0]![0];
  porNome.sort((a, b) => (b[1].populacao ?? 0) - (a[1].populacao ?? 0));
  return porNome[0]![0];
}

/** True se a consulta pede comparar (palavra ou conector vs/x/versus). */
export function temIntencaoCompararTokens(tokens: readonly string[]): boolean {
  const set = new Set(tokens);
  if (set.has("comparar") || set.has("comparador")) return true;
  for (let i = 1; i < tokens.length - 1; i++) {
    if (TOKEN_CONECTOR_COMPARAR.has(tokens[i]!)) return true;
  }
  return false;
}

/**
 * Extrai UFs citadas (sigla ou nome), na ordem da consulta.
 * Homônimos cidade+UF (“são paulo”) contam como estado.
 */
export function extrairUfsCompararIntencao(
  tokens: readonly string[],
  ctx?: ContextoIntencaoBuscaGlobal,
): string[] {
  const ufsMap = ufsParaFrases(ctx);
  type FraseUf = { uf: string; tokens: string[] };
  const frases: FraseUf[] = [];
  for (const [uf, nome] of Object.entries(ufsMap)) {
    const nUf = uf.toLowerCase();
    if (nUf) frases.push({ uf: uf.toUpperCase(), tokens: [nUf] });
    const nNome = normalizar(nome);
    if (nNome) {
      const parts = nNome.split(" ").filter(Boolean);
      if (parts.length) frases.push({ uf: uf.toUpperCase(), tokens: parts });
    }
  }
  frases.sort(
    (a, b) =>
      b.tokens.length - a.tokens.length ||
      b.tokens.join(" ").length - a.tokens.join(" ").length,
  );
  const usados = new Array(tokens.length).fill(false);
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    for (const f of frases) {
      if (!casarFrase(tokens, i, f)) continue;
      if (!out.includes(f.uf)) out.push(f.uf);
      for (let k = 0; k < f.tokens.length; k++) usados[i + k] = true;
      i += f.tokens.length - 1;
      break;
    }
    if (out.length >= MAX_UFS_COMPARAR_INTENCAO) break;
  }
  return out.slice(0, MAX_UFS_COMPARAR_INTENCAO);
}

/**
 * Extrai regiões IBGE citadas (nome ou slug), na ordem da consulta.
 * “centro oeste” / “centro-oeste” → `centro-oeste`.
 */
export function extrairRegioesCompararIntencao(
  tokens: readonly string[],
): string[] {
  type FraseReg = { slug: string; tokens: string[] };
  const frases: FraseReg[] = [];
  for (const r of REGIOES) {
    const nNome = normalizar(r.nome);
    if (nNome) {
      const parts = nNome.split(" ").filter(Boolean);
      if (parts.length) frases.push({ slug: r.slug, tokens: parts });
    }
    const nSlug = normalizar(r.slug);
    if (nSlug) {
      const parts = nSlug.split(" ").filter(Boolean);
      if (parts.length) frases.push({ slug: r.slug, tokens: parts });
    }
  }
  frases.sort(
    (a, b) =>
      b.tokens.length - a.tokens.length ||
      b.tokens.join(" ").length - a.tokens.join(" ").length,
  );
  const usados = new Array(tokens.length).fill(false);
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    for (const f of frases) {
      if (!casarFrase(tokens, i, f)) continue;
      if (!out.includes(f.slug)) out.push(f.slug);
      for (let k = 0; k < f.tokens.length; k++) usados[i + k] = true;
      i += f.tokens.length - 1;
      break;
    }
    if (out.length >= MAX_REGIOES_COMPARAR_INTENCAO) break;
  }
  return out.slice(0, MAX_REGIOES_COMPARAR_INTENCAO);
}

/** Slug de marca a partir de `#/marca/<slug>`. */
function slugMarcaDoItem(item: ItemBusca): string | null {
  if (item.tipo !== "marca") return null;
  const m = /^#\/marca\/([a-z0-9-]+)/i.exec(item.hash);
  const slug = m?.[1]?.toLowerCase() ?? null;
  if (!slug || !SLUG_MARCA_COMPARAR.test(slug)) return null;
  return slug;
}

/**
 * Casa frase de marca/modelo: token exato ou singular leve (“ferraris”),
 * sem singularizar nomes que já são o alvo (“mercedes” ≠ “mercede”).
 */
function casarFraseMarcaModelo(
  tokens: readonly string[],
  i: number,
  frase: { readonly tokens: readonly string[] },
): boolean {
  if (i + frase.tokens.length > tokens.length) return false;
  for (let k = 0; k < frase.tokens.length; k++) {
    const t = tokens[i + k]!;
    const alvo = frase.tokens[k]!;
    if (t === alvo) continue;
    if (singularizarTermoMarca(t) === alvo) continue;
    return false;
  }
  return true;
}

/**
 * Extrai slugs de marcas reais do índice (nome exato), na ordem da consulta.
 * Aceita plural leve (“ferraris”) e 1º nome único de compostos (“mercedes”
 * → mercedes-benz). Ignora secundários e `"Sem modelo informado"`. Sem índice → [].
 */
export function extrairMarcasCompararIntencao(
  tokens: readonly string[],
  ctx?: ContextoIntencaoBuscaGlobal,
): string[] {
  if (!ctx?.marcas?.length) return [];
  type FraseMarca = { slug: string; tokens: string[]; peso: number };
  const frases: FraseMarca[] = [];
  /** 1º token de nomes compostos → slugs candidatos (só entra se único). */
  const primeiroNome = new Map<string, { slug: string; peso: number }[]>();
  for (const item of ctx.marcas) {
    if (item.tipo !== "marca" || item.secundario) continue;
    if (!marcaOuModeloValidoParaBusca(item)) continue;
    const slug = slugMarcaDoItem(item);
    if (!slug) continue;
    const nNome = normalizar(item.nome);
    if (nNome) {
      const parts = nNome.split(" ").filter(Boolean);
      if (parts.length)
        frases.push({ slug, tokens: parts, peso: item.peso ?? 0 });
      if (parts.length >= 2 && parts[0]) {
        const lista = primeiroNome.get(parts[0]) ?? [];
        lista.push({ slug, peso: item.peso ?? 0 });
        primeiroNome.set(parts[0], lista);
      }
    }
    const nSlug = normalizar(slug);
    if (nSlug && nSlug !== nNome) {
      const parts = nSlug.split(" ").filter(Boolean);
      if (parts.length)
        frases.push({ slug, tokens: parts, peso: item.peso ?? 0 });
    }
  }
  for (const [tok, lista] of primeiroNome) {
    const unicos = [...new Map(lista.map((x) => [x.slug, x])).values()];
    if (unicos.length !== 1) continue;
    const u = unicos[0]!;
    frases.push({ slug: u.slug, tokens: [tok], peso: u.peso });
  }
  frases.sort(
    (a, b) =>
      b.tokens.length - a.tokens.length ||
      b.tokens.join(" ").length - a.tokens.join(" ").length ||
      b.peso - a.peso,
  );
  const usados = new Array(tokens.length).fill(false);
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    // Preferir a frase mais longa; empate → maior frota.
    let melhor: FraseMarca | null = null;
    for (const f of frases) {
      if (!casarFraseMarcaModelo(tokens, i, f)) continue;
      if (
        !melhor ||
        f.tokens.length > melhor.tokens.length ||
        (f.tokens.length === melhor.tokens.length && f.peso > melhor.peso)
      ) {
        melhor = f;
      }
    }
    if (!melhor) continue;
    if (!out.includes(melhor.slug)) out.push(melhor.slug);
    for (let k = 0; k < melhor.tokens.length; k++) usados[i + k] = true;
    i += melhor.tokens.length - 1;
    if (out.length >= MAX_MM_COMPARAR_INTENCAO) break;
  }
  return out.slice(0, MAX_MM_COMPARAR_INTENCAO);
}

/**
 * Extrai chaves `marca/modelo` reais do índice, na ordem da consulta.
 * Casa nome do modelo ou “marca modelo”; nunca `"Sem modelo informado"`.
 */
export function extrairModelosCompararIntencao(
  tokens: readonly string[],
  ctx?: ContextoIntencaoBuscaGlobal,
): string[] {
  if (!ctx?.marcas?.length) return [];
  type FraseMod = { chave: string; tokens: string[]; peso: number };
  const frases: FraseMod[] = [];
  for (const item of ctx.marcas) {
    if (item.tipo !== "modelo" || item.secundario) continue;
    if (!marcaOuModeloValidoParaBusca(item)) continue;
    const slugs = slugsModeloDaBusca(item);
    if (!slugs) continue;
    const chave = `${slugs.marca}/${slugs.modelo}`;
    if (!CHAVE_MODELO_COMPARAR.test(chave)) continue;
    const nNome = normalizar(item.nome);
    if (nNome) {
      const parts = nNome.split(" ").filter(Boolean);
      if (parts.length)
        frases.push({ chave, tokens: parts, peso: item.peso ?? 0 });
    }
    if (item.chave2) {
      const parts = item.chave2.split(" ").filter(Boolean);
      if (parts.length)
        frases.push({ chave, tokens: parts, peso: item.peso ?? 0 });
    }
  }
  frases.sort(
    (a, b) =>
      b.tokens.length - a.tokens.length ||
      b.tokens.join(" ").length - a.tokens.join(" ").length ||
      b.peso - a.peso,
  );
  const usados = new Array(tokens.length).fill(false);
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    let melhor: FraseMod | null = null;
    for (const f of frases) {
      if (!casarFraseMarcaModelo(tokens, i, f)) continue;
      if (
        !melhor ||
        f.tokens.length > melhor.tokens.length ||
        (f.tokens.length === melhor.tokens.length && f.peso > melhor.peso)
      ) {
        melhor = f;
      }
    }
    if (!melhor) continue;
    if (!out.includes(melhor.chave)) out.push(melhor.chave);
    for (let k = 0; k < melhor.tokens.length; k++) usados[i + k] = true;
    i += melhor.tokens.length - 1;
    if (out.length >= MAX_MM_COMPARAR_INTENCAO) break;
  }
  return out.slice(0, MAX_MM_COMPARAR_INTENCAO);
}

/**
 * Extrai códigos IBGE de municípios citados, na ordem da consulta.
 * Aceita nome, “nome uf” e apelidos; homônimos sem UF → maior população
 * (proxy de tamanho no contexto da busca; nunca inventa código).
 */
export function extrairMunicipiosCompararIntencao(
  tokens: readonly string[],
  ctx?: ContextoIntencaoBuscaGlobal,
): string[] {
  if (!ctx?.municipios) return [];
  type FraseMun = { codigo: string; tokens: string[]; peso: number };
  const frases: FraseMun[] = [];
  const push = (codigo: string, texto: string, peso: number) => {
    const n = normalizar(texto);
    if (!n || !CODIGO_IBGE_COMPARAR.test(codigo)) return;
    const parts = n.split(" ").filter(Boolean);
    if (!parts.length) return;
    frases.push({ codigo, tokens: parts, peso });
  };
  for (const [codigo, m] of Object.entries(ctx.municipios)) {
    const peso = m.populacao ?? 0;
    push(codigo, m.nome, peso);
    push(codigo, `${m.nome} ${m.uf}`, peso);
  }
  if (ctx.apelidos) {
    for (const [apelido, alvo] of Object.entries(ctx.apelidos)) {
      const busca = normalizar(alvo);
      if (!busca) continue;
      const entries = Object.entries(ctx.municipios);
      let melhor: { codigo: string; peso: number } | null = null;
      for (const [codigo, m] of entries) {
        if (normalizar(`${m.nome} ${m.uf}`) === busca) {
          melhor = { codigo, peso: m.populacao ?? 0 };
          break;
        }
      }
      if (!melhor) {
        const porNome = entries.filter(([, m]) => normalizar(m.nome) === busca);
        if (porNome.length) {
          porNome.sort((a, b) => (b[1].populacao ?? 0) - (a[1].populacao ?? 0));
          melhor = {
            codigo: porNome[0]![0],
            peso: porNome[0]![1].populacao ?? 0,
          };
        }
      }
      if (melhor) push(melhor.codigo, apelido, melhor.peso);
    }
  }
  frases.sort(
    (a, b) =>
      b.tokens.length - a.tokens.length ||
      b.tokens.join(" ").length - a.tokens.join(" ").length ||
      b.peso - a.peso,
  );
  const usados = new Array(tokens.length).fill(false);
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    let melhor: FraseMun | null = null;
    for (const f of frases) {
      if (!casarFrase(tokens, i, f)) continue;
      if (
        !melhor ||
        f.tokens.length > melhor.tokens.length ||
        (f.tokens.length === melhor.tokens.length && f.peso > melhor.peso)
      ) {
        melhor = f;
      }
    }
    if (!melhor) continue;
    if (!out.includes(melhor.codigo)) out.push(melhor.codigo);
    for (let k = 0; k < melhor.tokens.length; k++) usados[i + k] = true;
    i += melhor.tokens.length - 1;
    if (out.length >= MAX_CIDADES_COMPARAR_INTENCAO) break;
  }
  return out.slice(0, MAX_CIDADES_COMPARAR_INTENCAO);
}

/**
 * Resolve o href do comparador: estados/regiões/cidades/marcas/modelos
 * com pares reais quando há ≥2 itens claros; senão aba genérica.
 *
 * Precedência (PR #988 / #990 + municípios):
 * 1. UFs ≥ 2 — homônimos cidade+UF (“são paulo x rio de janeiro”) → estados,
 *    salvo pedido explícito de cidades/municípios.
 * 2. Regiões ≥ 2.
 * 3. Municípios ≥ 2 — cobre “curitiba x campinas” e misto
 *    “são paulo x curitiba” (só 1 UF + cidade inequívoca).
 * 4. Marcas / modelos ≥ 2.
 */
export function resolverHrefCompararIntencao(
  tokens: readonly string[],
  ctx?: ContextoIntencaoBuscaGlobal,
): string | null {
  if (!temIntencaoCompararTokens(tokens)) return null;
  const set = new Set(tokens);

  const ufs = extrairUfsCompararIntencao(tokens, ctx);
  const regioes = extrairRegioesCompararIntencao(tokens);
  const cidades = extrairMunicipiosCompararIntencao(tokens, ctx);
  const pediuEstado = set.has("estado") || set.has("estados");
  const pediuRegiao = set.has("regiao") || set.has("regioes");
  const pediuCidade = set.has("cidade") || set.has("cidades");
  const pediuMunicipio = set.has("municipio") || set.has("municipios");
  const pediuCidadeOuMun = pediuCidade || pediuMunicipio;
  const pediuMarca = set.has("marca") || set.has("marcas");
  const pediuModelo = set.has("modelo") || set.has("modelos");
  const temPalavraComparar = set.has("comparar") || set.has("comparador");

  // Municípios cujos nomes NÃO são também nome de UF (ex.: Curitiba).
  // Homônimos cidade+UF (São Paulo, Rio de Janeiro) não entram aqui.
  const nomesUfNorm = new Set(
    Object.values(ufsParaFrases(ctx)).map((n) => normalizar(n)),
  );
  const cidadeNaoHomomimaDeUf = (codigo: string): boolean => {
    const m = ctx?.municipios?.[codigo];
    if (!m) return false;
    return !nomesUfNorm.has(normalizar(m.nome));
  };
  const temCidadeInequivoca =
    cidades.length >= 2 && cidades.some(cidadeNaoHomomimaDeUf);
  // Preferir municípios quando o usuário pediu cidades OU há cidade
  // inequívoca (evita “campinas sp x curitiba pr” virar estados SP,PR).
  const preferirCidades =
    cidades.length >= 2 &&
    !pediuEstado &&
    (pediuCidadeOuMun || temCidadeInequivoca);

  // Pares concretos: UFs ganham de regiões se ambos ≥ 2 (ex.: raro).
  // Homônimos cidade+UF (“são paulo x rio de janeiro”) → estados (PR #988),
  // salvo pedido explícito de cidades ou cidade inequívoca no par.
  if (
    ufs.length >= 2 &&
    (!pediuRegiao || pediuEstado || ufs.length >= regioes.length) &&
    !preferirCidades
  ) {
    return hashCompararEstadosIntencao(ufs);
  }
  if (regioes.length >= 2 && !preferirCidades) {
    return hashCompararRegioesIntencao(regioes);
  }

  // Municípios reais (IBGE) — antes de marcas/modelos.
  if (cidades.length >= 2) {
    return hashCompararCidadesIntencao(cidades);
  }

  // Duelo MM: só com marcas/modelos reais do índice (nunca inventa).
  const marcas = extrairMarcasCompararIntencao(tokens, ctx);
  const modelos = extrairModelosCompararIntencao(tokens, ctx);
  if (
    marcas.length >= 2 &&
    (!pediuModelo || pediuMarca || marcas.length >= modelos.length)
  ) {
    return hashCompararMarcasIntencao(marcas);
  }
  if (modelos.length >= 2) {
    return hashCompararModelosIntencao(modelos);
  }

  // “comparar marcas/modelos” sem par concreto → aba MM vazia.
  if (temPalavraComparar && pediuMarca && !pediuModelo && !pediuCidadeOuMun) {
    return HASH_COMPARAR_MARCAS_INTENCAO;
  }
  if (temPalavraComparar && pediuModelo && !pediuCidadeOuMun) {
    return HASH_COMPARAR_MODELOS_INTENCAO;
  }

  // “sp x …” / “onix vs …” sem par completo: não inventa comparador genérico.
  if (!temPalavraComparar) return null;
  if (pediuEstado && !pediuCidadeOuMun) return HASH_COMPARAR_ESTADOS_INTENCAO;
  if (pediuRegiao && !pediuCidadeOuMun) return HASH_COMPARAR_REGIOES_INTENCAO;
  return HASH_COMPARAR_INTENCAO;
}

/**
 * Ranking de marcas/modelos a partir dos tokens (href nacional).
 * Rotas reais de `hashRankingMM` (`ranking-mm.ts`): `?tipo=marcas|modelos`,
 * `?com_modelo=1` na aba modelos (populares), `?exclusivas=carros|motos` para
 * exclusivos (nunca mistura carros × motos).
 * “ranking de carros/motos exclusivos” sem marcas/modelos → null (fica
 * `#/exclusivos`). Null sem intenção clara de ranking MM.
 * O chamador reaplica UF via `hashRankingMmUfIntencao` quando há estado;
 * região/município seguem temáticos (`#/regiao|municipio/…/marcas|modelos`).
 */
export function resolverHrefRankingMmIntencao(
  tokens: readonly string[],
): string | null {
  const set = new Set(tokens);
  // “cor mais comum de carro” / combustível / ano / tipos → dimensão, não MM.
  const slugDim = detectarSlugDimensaoIntencao(tokens);
  if (slugDim && slugDim !== "marcas" && slugDim !== "modelos") return null;

  const temMarcaTok = set.has("marca") || set.has("marcas");
  const temModeloTok = set.has("modelo") || set.has("modelos");
  const temMoto = temTokenMoto(set);
  const temCarro = temTokenCarro(set);
  const temExclusivo = temTokenExclusivo(set);
  const temPopular =
    set.has("popular") ||
    set.has("populares") ||
    set.has("populare") ||
    set.has("vendida") ||
    set.has("vendidas") ||
    set.has("vendido") ||
    set.has("vendidos") ||
    set.has("emplacada") ||
    set.has("emplacadas") ||
    set.has("emplacado") ||
    set.has("emplacados");
  const temMaisComum =
    set.has("mais") && (set.has("comum") || set.has("comuns"));
  const temTokenRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maiores");
  const temMaisMarcaModelo = set.has("mais") && (temMarcaTok || temModeloTok);
  // “carros/motos mais comuns” / “mais populares” sem dizer marca/modelo.
  const carrosMotosComuns =
    (temMaisComum || temPopular) &&
    (temCarro || temMoto) &&
    !temMarcaTok &&
    !temModeloTok;
  // “marcas/modelos de motos” (sem “mais”) — atalho de ranking MM de motos.
  const marcasModelosDeMotos =
    temMoto && !temCarro && (temMarcaTok || temModeloTok);
  // “carros/motos/supercarros mais exclusivos” → modelos exclusivos.
  const veiculoMaisExclusivo =
    temExclusivo &&
    set.has("mais") &&
    (temCarro || temMoto) &&
    !temMarcaTok &&
    !temModeloTok;
  // “marcas/modelos de supercarros” (supercarro já conta como exclusivo).
  const marcasModelosExclusivos = temExclusivo && (temMarcaTok || temModeloTok);

  // Exclusivos: marcas/modelos (ou “mais exclusivos”) → ranking MM filtrado.
  // Sem marcas/modelos → null (página `#/exclusivos`). Nunca mistura grupos.
  if (temExclusivo) {
    if (!marcasModelosExclusivos && !veiculoMaisExclusivo) return null;
    // Ambíguo carro+moto (exceto supercarro, que é só carro): não inventa.
    if (temMoto && temCarro && !temTokenSupercarro(set)) return null;
    const soMotos = temMoto && !temCarro;
    if (temMarcaTok && !temModeloTok && !veiculoMaisExclusivo) {
      return soMotos
        ? HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS_INTENCAO
        : HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS_INTENCAO;
    }
    return soMotos
      ? HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS_INTENCAO
      : HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS_INTENCAO;
  }

  const sinal =
    temTokenRanking ||
    temMaisComum ||
    temPopular ||
    temMaisMarcaModelo ||
    carrosMotosComuns ||
    marcasModelosDeMotos;
  if (!sinal) return null;
  if (!temMarcaTok && !temModeloTok && !carrosMotosComuns) return null;

  // Motos → recorte `exclusivas=motos` (separação estrita Carros × Motos).
  const soMotos = temMoto && !temCarro;

  if (temMarcaTok && !temModeloTok && !carrosMotosComuns) {
    return soMotos
      ? HASH_RANKING_MARCAS_MOTOS_INTENCAO
      : HASH_RANKING_MARCAS_INTENCAO;
  }
  // Modelos, “carros/motos mais comuns”, ou marca+modelo → aba modelos.
  return soMotos
    ? HASH_RANKING_MODELOS_MOTOS_INTENCAO
    : HASH_RANKING_MODELOS_INTENCAO;
}

/**
 * Detecta páginas a partir dos tokens (comparar, ranking, exclusivos/motos,
 * dimensões temáticas nacionais).
 * “ranking de carros/motos exclusivos” prioriza `#/exclusivos` (não ranking).
 * Rankings de frota apontam para rotas reais (`#/ranking/municipios|estados`)
 * e query params já suportados (`indicador=`, `tipo=`).
 * Dimensões: `#/brasil/combustivel|cores|ano-fabricacao|tipos-de-veiculos|historico`.
 * Comparar com pares (UFs/regiões) é resolvido em `interpretarIntencaoBuscaGlobal`
 * via `resolverHrefCompararIntencao` (precisa do contexto de nomes).
 * Ranking MM (`?tipo=marcas|modelos`) via `resolverHrefRankingMmIntencao`.
 */
export function detectarPaginasIntencao(tokens: readonly string[]): string[] {
  const set = new Set(tokens);
  const out: string[] = [];

  if (temIntencaoCompararTokens(tokens)) {
    // Sem ctx aqui: placeholder; `interpretar` reescreve com UFs/regiões.
    out.push(HASH_COMPARAR_INTENCAO);
  }

  const temExclusivo = temTokenExclusivo(set);
  const temMoto = temTokenMoto(set);
  const temCarro = temTokenCarro(set);
  const temHabitante = temIntencaoPorHabitanteTokens(tokens);
  const temEletricoHibrido = temTokenEletricoHibrido(set);
  const temCrescimentoRank = temIntencaoCrescimentoRankingTokens(tokens);
  const temMotosPct = temIntencaoMotosPctTokens(tokens);
  const temEletricosPct = temIntencaoEletricosPctTokens(tokens);
  const temEletricosPctCidadesUf =
    temIntencaoEletricosPctCidadesUfTokens(tokens);
  const temDieselPctEstados = temIntencaoDieselPctEstadosTokens(tokens);
  const temDieselPctMunicipios = temIntencaoDieselPctMunicipiosTokens(tokens);
  const temFlexPctEstados = temIntencaoFlexPctEstadosTokens(tokens);
  const temFlexPctMunicipios = temIntencaoFlexPctMunicipiosTokens(tokens);
  const temGasolinaPctEstados = temIntencaoGasolinaPctEstadosTokens(tokens);
  const temGasolinaPctMunicipios =
    temIntencaoGasolinaPctMunicipiosTokens(tokens);
  const temIdadeMediaEstados = temIntencaoIdadeMediaEstadosTokens(tokens);
  const temIdadeMediaCidadesUf = temIntencaoIdadeMediaCidadesUfTokens(tokens);
  const temTipoPct = temIntencaoTipoPctTokens(tokens);
  const temTipoPorMil = temIntencaoTipoPorMilTokens(tokens);
  const temFrotaPorMil = temIntencaoFrotaPorMilTokens(tokens);
  const temCidade =
    set.has("cidades") ||
    set.has("cidade") ||
    set.has("municipios") ||
    set.has("municipio");
  const temEstadoTok =
    set.has("estados") || set.has("estado") || set.has("ufs") || set.has("uf");
  const temOrdemCrescente = temIntencaoOrdemCrescenteTokens(tokens);
  const temTokenRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    set.has("top") ||
    set.has("maiores") ||
    set.has("menores");
  const temSinalFrota =
    temCarro ||
    temMoto ||
    set.has("veiculos") ||
    set.has("frota") ||
    set.has("frotas") ||
    temCidade ||
    temEstadoTok ||
    temEletricoHibrido;
  // “mais” / “maior” / “maiores” + frota|veículos|cidades|… — volume absoluto.
  // “maior” (sing.) não está em temTokenRanking (só “maiores”); sem isto,
  // “cidades/estados com maior frota” não entrava no bloco de ranking.
  const temMaisFrota =
    (set.has("mais") || set.has("maior") || set.has("maiores")) &&
    temSinalFrota;
  // “cidades com menos/menor frota” / “menores frotas” — ranking crescente.
  const temMenosFrota = temOrdemCrescente && temSinalFrota;
  // “cor mais comum” / “mais comum de carro” não é ranking de frota.
  const temMaisComum =
    set.has("mais") && (set.has("comum") || set.has("comuns"));
  const temComparativoFrota =
    set.has("mais") ||
    set.has("maior") ||
    set.has("maiores") ||
    temOrdemCrescente;
  const temRanking =
    !temMaisComum &&
    (temTokenRanking ||
      temMaisFrota ||
      temMenosFrota ||
      temCrescimentoRank ||
      temMotosPct ||
      temEletricosPct ||
      temEletricosPctCidadesUf ||
      temDieselPctEstados ||
      temDieselPctMunicipios ||
      temFlexPctEstados ||
      temFlexPctMunicipios ||
      temGasolinaPctEstados ||
      temGasolinaPctMunicipios ||
      temIdadeMediaEstados ||
      temIdadeMediaCidadesUf ||
      temTipoPct ||
      temTipoPorMil ||
      temFrotaPorMil ||
      (temHabitante &&
        (temCarro ||
          temMoto ||
          set.has("veiculos") ||
          temEstadoTok ||
          temCidade)));

  // Tipo SENATRAN concreto (caminhão, ônibus…) — slugs reais de `slugTipo`.
  // Motocicleta permanece no atalho dedicado de motos acima/abaixo.
  const slugTipoRank = detectarSlugTipoRankingIntencao(tokens);
  const slugTipoPct = detectarSlugTipoPctRankingIntencao(tokens);

  // Ranking de exclusivos → página de exclusivos (não o ranking de frota).
  if (temRanking && !temExclusivo) {
    if (temHabitante && temMoto && !temCarro && temEstadoTok) {
      // “estados/ufs com mais motos por habitante” → motocicletas-por-mil.
      out.push(HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO);
    } else if (temHabitante && temMoto && !temCarro) {
      // “motos por habitante” / “cidades com mais motos por mil hab”.
      out.push(HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO);
    } else if (temTipoPorMil && slugTipoRank && temEstadoTok) {
      // “estados com mais caminhões/ônibus por habitante” → `?tipo=&indicador=por-mil`.
      out.push(hashRankingEstadosTipoPorMilIntencao(slugTipoRank));
    } else if (temTipoPorMil && slugTipoRank) {
      // “cidades com mais caminhonetes por 1000 hab” → municípios · por-mil.
      out.push(hashRankingMunicipiosTipoPorMilIntencao(slugTipoRank));
    } else if (temFrotaPorMil && temEstadoTok) {
      // “estados com mais veículos por habitante” / “motorização por estado”.
      out.push(HASH_RANKING_ESTADOS_FROTA_POR_MIL_INTENCAO);
    } else if (temFrotaPorMil) {
      // “veículos/frota por habitante” / “taxa de motorização”.
      out.push(HASH_RANKING_MUNICIPIOS_FROTA_POR_MIL_INTENCAO);
    } else if (temHabitante && temEstadoTok) {
      // “ranking de estados por habitante” / “estados com mais carros por habitante”.
      out.push(HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO);
    } else if (temHabitante && (temCarro || temCidade) && !temMoto) {
      // “carros por habitante” / “cidades com mais carros por habitante”.
      out.push(HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO);
    } else if (temEletricosPct && temEstadoTok) {
      // “estados com maior proporção/percentual de elétricos” → `eletricos-pct`.
      out.push(HASH_RANKING_ESTADOS_ELETRICOS_PCT_INTENCAO);
    } else if (temDieselPctEstados) {
      // “estados com maior proporção de diesel” / “mais veículos a diesel”.
      // Direção “menor/menos” → `ord=valor-asc` em `interpretarIntencaoBuscaGlobal`.
      out.push(HASH_RANKING_ESTADOS_DIESEL_PCT_INTENCAO);
    } else if (temDieselPctMunicipios) {
      // “cidades com maior proporção de diesel” / “mais carros a diesel” /
      // “cidades mais/menos diesel” / “ranking de cidades por diesel”.
      // Direção “menor/menos” → `ord=valor-asc` em `interpretarIntencaoBuscaGlobal`.
      // UF/região/porte via rewrite territorial (como eletricos-pct).
      out.push(HASH_RANKING_MUNICIPIOS_DIESEL_PCT_INTENCAO);
    } else if (temFlexPctEstados) {
      // “estados com maior proporção de flex” / “mais carros flex” /
      // “estados menos flex” / “álcool e gasolina por estado”.
      // Direção “menor/menos” → `ord=valor-asc` em `interpretarIntencaoBuscaGlobal`.
      out.push(HASH_RANKING_ESTADOS_FLEX_PCT_INTENCAO);
    } else if (temFlexPctMunicipios) {
      // “cidades com maior proporção de flex” / “mais carros flex” /
      // “cidades mais/menos flex” / “cidades mais bicombustíveis” /
      // “ranking de cidades por flex”.
      // Direção “menor/menos” → `ord=valor-asc` em `interpretarIntencaoBuscaGlobal`.
      // UF/região/porte via rewrite territorial (como diesel-pct / eletricos-pct).
      out.push(HASH_RANKING_MUNICIPIOS_FLEX_PCT_INTENCAO);
    } else if (temGasolinaPctEstados) {
      // “estados com maior proporção de gasolina” / “mais carros a gasolina” /
      // “estados menos gasolina” / “ranking gasolina estados”.
      // Direção “menor/menos” → `ord=valor-asc` em `interpretarIntencaoBuscaGlobal`.
      // Não hijack: álcool+gasolina / flex → `flex-pct` (ramo acima).
      out.push(HASH_RANKING_ESTADOS_GASOLINA_PCT_INTENCAO);
    } else if (temGasolinaPctMunicipios) {
      // “cidades com maior proporção de gasolina” / “mais carros a gasolina” /
      // “cidades mais/menos gasolina” / “ranking de cidades por gasolina”.
      // Direção “menor/menos” → `ord=valor-asc` em `interpretarIntencaoBuscaGlobal`.
      // UF/região/porte via rewrite territorial (como diesel-pct / flex-pct).
      // Não hijack: álcool+gasolina / flex → `flex-pct` (ramo acima).
      out.push(HASH_RANKING_MUNICIPIOS_GASOLINA_PCT_INTENCAO);
    } else if (temEletricosPctCidadesUf) {
      // “cidades de SP com maior proporção de elétricos” — placeholder;
      // `interpretar` reescreve para `#/estado/<UF>?indicador=eletricos-pct`
      // (+ ord se menor) ou cai no ranking nacional sem UF.
      out.push(HASH_ESTADO_ELETRICOS_PCT_INTENCAO);
    } else if (temEletricosPct) {
      // “maior % de híbridos” / “proporção de elétricos” (sem cidade/estado).
      out.push(HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO);
    } else if (temEletricoHibrido && temEstadoTok) {
      // “estados com mais elétricos/híbridos” → `?indicador=eletricos`.
      out.push(HASH_RANKING_ESTADOS_ELETRICOS_INTENCAO);
    } else if (
      temEletricoHibrido &&
      (temCidade || temTokenRanking || temMaisFrota || temMenosFrota)
    ) {
      // “cidades com mais/menos elétricos” / “ranking de híbridos” → municípios.
      out.push(HASH_RANKING_MUNICIPIOS_ELETRICOS_INTENCAO);
    } else if (temCrescimentoRank && temEstadoTok) {
      // “estados que mais cresceram” → `?indicador=crescimento`.
      out.push(HASH_RANKING_ESTADOS_CRESCIMENTO_INTENCAO);
    } else if (temCrescimentoRank) {
      // “cidades que mais cresceram” / “ranking de crescimento da frota”.
      out.push(HASH_RANKING_MUNICIPIOS_CRESCIMENTO_INTENCAO);
    } else if (temMotosPct && temEstadoTok) {
      // “estados com maior proporção/percentual de motos” → `?indicador=motos-pct`.
      out.push(HASH_RANKING_ESTADOS_MOTOS_PCT_INTENCAO);
    } else if (temMotosPct) {
      // “cidades com maior proporção de motos” / “onde tem mais moto que carro”.
      out.push(HASH_RANKING_MUNICIPIOS_MOTOS_PCT_INTENCAO);
    } else if (temTipoPct && slugTipoPct && temEstadoTok) {
      // “estados com maior proporção de carros/caminhonetes/ônibus/…” →
      // `?tipo=&indicador=tipo-pct` (menor/menos → `ord=valor-asc` depois).
      out.push(hashRankingEstadosTipoPctIntencao(slugTipoPct));
    } else if (temTipoPct && slugTipoPct) {
      // “cidades com maior percentual de carros/ônibus/coletivos/…” →
      // municípios · tipo-pct (UF/região/porte via rewrite; menor →
      // `ord=valor-asc`).
      out.push(hashRankingMunicipiosTipoPctIntencao(slugTipoPct));
    } else if (temIdadeMediaCidadesUf) {
      // “cidades de SP com frota mais nova/antiga” — placeholder; `interpretar`
      // reescreve para `#/estado/<UF>?indicador=idade-media` (+ ord se nova).
      out.push(HASH_ESTADO_IDADE_MEDIA_INTENCAO);
    } else if (temIdadeMediaEstados) {
      // “estados com frota mais nova/antiga” / “idade média da frota por estado”.
      // Direção antiga → `ord=valor-desc` em `interpretarIntencaoBuscaGlobal`.
      out.push(HASH_RANKING_ESTADOS_IDADE_MEDIA_INTENCAO);
    } else if (temCidade && temMoto && !temCarro) {
      // “cidades/municípios com mais motos”.
      out.push(HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO);
    } else if (temEstadoTok && temMoto && !temCarro) {
      // “estados com mais motos” — paralelo a municípios (`?tipo=motocicleta`).
      out.push(HASH_RANKING_ESTADOS_MOTOS_INTENCAO);
    } else if (slugTipoRank && temEstadoTok) {
      // “estados com mais caminhões/ônibus/…” → `?tipo=<slug>`.
      out.push(hashRankingEstadosTipoIntencao(slugTipoRank));
    } else if (slugTipoRank && temCidade) {
      // “cidades/municípios com mais caminhonetes/…” → `?tipo=<slug>`.
      out.push(hashRankingMunicipiosTipoIntencao(slugTipoRank));
    } else if (slugTipoRank && temTokenRanking) {
      // “ranking de caminhões” (sem dizer cidade/estado) → municípios.
      out.push(hashRankingMunicipiosTipoIntencao(slugTipoRank));
    } else if (
      temEstadoTok &&
      (temTokenRanking ||
        temComparativoFrota ||
        temCarro ||
        temMoto ||
        set.has("veiculos") ||
        set.has("frota") ||
        set.has("frotas"))
    ) {
      // “estados com mais/maior/menos frota/veículos” / “ranking de estados”.
      out.push(HASH_RANKING_ESTADOS_INTENCAO);
    } else if (
      temCidade &&
      (temTokenRanking ||
        temComparativoFrota ||
        temCarro ||
        temMoto ||
        set.has("veiculos") ||
        set.has("frota") ||
        set.has("frotas"))
    ) {
      // “cidades com maior frota” / “mais veículos” / “ranking de municípios”.
      out.push(HASH_RANKING_MUNICIPIOS_INTENCAO);
    } else if (
      temOrdemCrescente &&
      (set.has("frota") ||
        set.has("frotas") ||
        temCarro ||
        set.has("veiculos")) &&
      !set.has("marca") &&
      !set.has("marcas") &&
      !set.has("modelo") &&
      !set.has("modelos")
    ) {
      // “menores frotas do brasil” / “menor frota” → municípios crescentes.
      // Não compete com ranking MM (“marcas com menos carros”).
      out.push(HASH_RANKING_MUNICIPIOS_INTENCAO);
    } else if (
      (set.has("maior") || set.has("maiores")) &&
      (set.has("frota") || set.has("frotas") || set.has("veiculos")) &&
      !set.has("marca") &&
      !set.has("marcas") &&
      !set.has("modelo") &&
      !set.has("modelos")
    ) {
      // “maior frota” / “maiores frotas de veículos” (sem cidade/estado) →
      // municípios, indicador padrão = frota total. Não compete com MM.
      out.push(HASH_RANKING_MUNICIPIOS_INTENCAO);
    } else if (
      set.has("ranking") ||
      set.has("rankings") ||
      (set.has("mais") && (set.has("carros") || set.has("veiculos"))) ||
      (set.has("maiores") &&
        (set.has("cidades") || set.has("frota") || set.has("frotas")))
    ) {
      // Ranking genérico (MM) — sem recorte município/estado.
      // Marcas/modelos com `?tipo=` são resolvidos em
      // `resolverHrefRankingMmIntencao` (precisa saber se há UF/cidade).
      out.push(HASH_RANKING_INTENCAO);
    }
  }

  if (temExclusivo) {
    if (temMoto && temCarro) {
      out.push(HASH_EXCLUSIVOS);
      out.push(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    } else if (temMoto) {
      out.push(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    } else {
      // Sem “motos” → aba de carros (padrão de `#/exclusivos`).
      out.push(HASH_EXCLUSIVOS);
    }
  }

  // Dimensões temáticas: só quando não há comparar/ranking/exclusivos.
  if (!out.length) {
    const dim = detectarDimensaoBrasilIntencao(tokens);
    if (dim) out.push(dim);
  }

  const vistos = new Set<string>();
  return out.filter((h) => {
    if (vistos.has(h)) return false;
    vistos.add(h);
    return true;
  });
}

/**
 * Interpreta consulta livre em pt-BR e devolve pistas para o motor priorizar
 * páginas, locais e marcas — sem inventar hrefs além das rotas reais.
 */
export function interpretarIntencaoBuscaGlobal(
  consulta: string,
  ctx?: ContextoIntencaoBuscaGlobal,
): IntencaoBuscaGlobal {
  const vazio: IntencaoBuscaGlobal = {
    normalizada: "",
    perguntaNatural: false,
    consultaBusca: "",
    tokensUteis: [],
    paginasPrioritarias: [],
    marcasCandidatas: [],
    localCandidato: null,
    querBrasil: false,
    grupoExclusivos: null,
    subtituloExclusivos: null,
  };

  const normalizada = normalizarConsultaNatural(consulta);
  if (!normalizada) return vazio;

  const tokens = normalizada.split(" ").filter(Boolean);
  const perguntaNatural = tokens.some(
    (t) =>
      RUIDO_PERGUNTA.has(t) ||
      t === "frota" ||
      t === "total" ||
      (t === "carros" && tokens.length > 1) ||
      (t === "veiculos" && tokens.length > 1) ||
      (t === "motos" && tokens.length > 1),
  );

  const tokenSet = new Set(tokens);
  const paginasPrioritarias = detectarPaginasIntencao(tokens);
  // Reescreve `#/comparar` → estados/regiões com `?itens=` reais quando der.
  const hrefComparar = resolverHrefCompararIntencao(tokens, ctx);
  const tinhaCompararPlaceholder = paginasPrioritarias.some(
    ehHrefCompararIntencao,
  );
  if (tinhaCompararPlaceholder || hrefComparar) {
    for (let i = paginasPrioritarias.length - 1; i >= 0; i--) {
      if (ehHrefCompararIntencao(paginasPrioritarias[i]!)) {
        paginasPrioritarias.splice(i, 1);
      }
    }
    if (hrefComparar) paginasPrioritarias.unshift(hrefComparar);
  }
  const mencionouBrasil = tokens.some((t) => TOKENS_BRASIL.has(t));
  // Pode virar false se ranking MM de exclusivas absorver `#/exclusivos`.
  let temPaginaExclusivos = paginasPrioritarias.some(ehPaginaExclusivos);
  const temCompararComItens = paginasPrioritarias.some(
    ehHrefCompararComParesIntencao,
  );

  const frasesLocal = montarFrasesLocal(ctx);
  const usados = new Array(tokens.length).fill(false);
  let localCandidato: string | null = null;
  const marcasCandidatas: string[] = [];

  // 1) Casar local mais longo possível (uma vez).
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    let casou: FraseLocal | null = null;
    for (const f of frasesLocal) {
      if (casarFrase(tokens, i, f)) {
        casou = f;
        break;
      }
    }
    if (casou) {
      // “brasil” como local → querBrasil; não vira localCandidato de município.
      const ehBrasil =
        casou.frase === "brasil" ||
        (casou.tokens.length === 1 && casou.tokens[0] === "brasil");
      for (let k = 0; k < casou.tokens.length; k++) usados[i + k] = true;
      if (!ehBrasil && !localCandidato) {
        localCandidato = casou.frase;
      }
      i += casou.tokens.length - 1;
    }
  }

  // Dimensão + estado/região/município → sub-rota temática.
  // Homônimos cidade+UF (“são paulo”) preferem o estado na página temática.
  // Valor específico + local: mantém a sub-rota (pesquisa avançada no topo
  // fica a cargo do motor, como nos PRs #949 / #957).
  // Exclusivos / ranking / comparar têm precedência nas dimensões de frota;
  // exclusivos de UF/região (carros) viram `#/estado|regiao/…/exclusivos` abaixo.
  // Município + exclusivos e motos ficam em `#/exclusivos?…`.
  const slugTema = detectarSlugDimensaoIntencao(tokens);
  const slugTemaMun = detectarSlugDimensaoMunicipioIntencao(tokens);
  const ufTematico = ufDoLocalTematicoIntencao(localCandidato, ctx);
  const regiaoTematica = slugRegiaoDoLocalTematicoIntencao(localCandidato);
  const codigoMunTematico = codigoMunicipioDoLocalTematicoIntencao(
    localCandidato,
    ctx,
  );
  // Ranking MM (marcas/modelos): nacional sem território; com UF →
  // `#/ranking/<uf>?tipo=…` (`hashRankingMM`). Região/município seguem
  // temáticos (`#/regiao|municipio/…/marcas|modelos`).
  const hrefMmNacional = resolverHrefRankingMmIntencao(tokens);
  if (hrefMmNacional) {
    const hrefMm =
      ufTematico != null
        ? hashRankingMmUfIntencao(ufTematico, hrefMmNacional)
        : !regiaoTematica && !codigoMunTematico
          ? hrefMmNacional
          : null;
    if (hrefMm) {
      for (let i = paginasPrioritarias.length - 1; i >= 0; i--) {
        if (paginasPrioritarias[i] === HASH_RANKING_INTENCAO) {
          paginasPrioritarias.splice(i, 1);
        }
      }
      // Marcas/modelos exclusivos → ranking MM; tira `#/exclusivos`.
      if (ehHrefRankingMmExclusivasIntencao(hrefMmNacional)) {
        for (let i = paginasPrioritarias.length - 1; i >= 0; i--) {
          if (ehPaginaExclusivos(paginasPrioritarias[i]!)) {
            paginasPrioritarias.splice(i, 1);
          }
        }
        temPaginaExclusivos = paginasPrioritarias.some(ehPaginaExclusivos);
      }
      if (!paginasPrioritarias.includes(hrefMm)) {
        paginasPrioritarias.unshift(hrefMm);
      }
    }
  }
  // Ranking territorial + UF/região citada → query real de
  // `hashRankingMunicipios` / `hashRankingEstados` (`uf` ou `regiao`).
  // UF vence região (URL canônica sem `regiao` redundante).
  let reescreveuRankingTerritorial = false;
  if (ufTematico) {
    for (let i = 0; i < paginasPrioritarias.length; i++) {
      const comUf = hashRankingMunicipiosComUfIntencao(
        paginasPrioritarias[i]!,
        ufTematico,
      );
      if (comUf) {
        paginasPrioritarias[i] = comUf;
        reescreveuRankingTerritorial = true;
      }
    }
  } else if (regiaoTematica) {
    for (let i = 0; i < paginasPrioritarias.length; i++) {
      const href = paginasPrioritarias[i]!;
      const comRegMun = hashRankingMunicipiosComRegiaoIntencao(
        href,
        regiaoTematica,
      );
      if (comRegMun) {
        paginasPrioritarias[i] = comRegMun;
        reescreveuRankingTerritorial = true;
        continue;
      }
      const comRegEst = hashRankingEstadosComRegiaoIntencao(
        href,
        regiaoTematica,
      );
      if (comRegEst) {
        paginasPrioritarias[i] = comRegEst;
        reescreveuRankingTerritorial = true;
      }
    }
  }
  // Porte populacional (`?porte=`) — só municípios; após UF/região
  // (ordem canônica de `hashRankingMunicipios`). Nunca estados.
  const porteDetectado = detectarPorteMunicipioIntencao(tokens);
  if (porteDetectado) {
    for (let i = 0; i < paginasPrioritarias.length; i++) {
      const comPorte = hashRankingMunicipiosComPorteIntencao(
        paginasPrioritarias[i]!,
        porteDetectado,
      );
      if (comPorte) {
        paginasPrioritarias[i] = comPorte;
        reescreveuRankingTerritorial = true;
      }
    }
  }
  // Idade média dos estados: padrão SPA = frota mais nova (`ord` omitido).
  // “frota mais antiga/velha” → `ord=valor-desc` (não o `valor-asc` genérico).
  if (
    temIntencaoIdadeMediaEstadosTokens(tokens) &&
    temIntencaoFrotaMaisAntigaTokens(tokens)
  ) {
    for (let i = 0; i < paginasPrioritarias.length; i++) {
      const href = paginasPrioritarias[i]!;
      if (!ehHrefRankingEstadosIdadeMediaIntencao(href)) continue;
      const comOrd = hashRankingTerritorialComOrdDescIntencao(href);
      if (comOrd) {
        paginasPrioritarias[i] = comOrd;
        reescreveuRankingTerritorial = true;
      }
    }
  }
  // Idade média das cidades de um estado → `#/estado/<UF>?indicador=idade-media`.
  // Padrão municipal (`ranking-municipios-estado.ts`) = `valor` desc (frota mais
  // antiga); “frota mais nova” → `ord=valor-asc`. Exige UF; sem UF remove o
  // placeholder. Absorve residual como ranking territorial.
  let reescreveuIdadeMediaCidadesUf = false;
  if (temIntencaoIdadeMediaCidadesUfTokens(tokens)) {
    for (let i = paginasPrioritarias.length - 1; i >= 0; i--) {
      if (paginasPrioritarias[i] !== HASH_ESTADO_IDADE_MEDIA_INTENCAO) continue;
      if (!ufTematico) {
        paginasPrioritarias.splice(i, 1);
        continue;
      }
      let href = hashEstadoIdadeMediaIntencao(ufTematico);
      if (temIntencaoFrotaMaisNovaTokens(tokens)) {
        href =
          hashEstadoIdadeMediaComOrdAscIntencao(href) ??
          href + "&ord=" + ORD_RANKING_TERRITORIAL_ASC_INTENCAO;
      }
      paginasPrioritarias[i] = href;
      reescreveuIdadeMediaCidadesUf = true;
      reescreveuRankingTerritorial = true;
    }
  }
  // % de elétricos nas cidades de um estado → `#/estado/<UF>?indicador=eletricos-pct`.
  // Padrão municipal = `valor` desc (maior %); “menor/menos” → `ord=valor-asc`.
  // Com UF reescreve o placeholder; sem UF cai no ranking nacional (reaplica
  // região/porte já resolvidos antes, pois o placeholder não os recebe).
  let reescreveuEletricosPctCidadesUf = false;
  if (temIntencaoEletricosPctCidadesUfTokens(tokens)) {
    for (let i = paginasPrioritarias.length - 1; i >= 0; i--) {
      if (paginasPrioritarias[i] !== HASH_ESTADO_ELETRICOS_PCT_INTENCAO)
        continue;
      if (ufTematico) {
        let href = hashEstadoEletricosPctIntencao(ufTematico);
        if (temIntencaoOrdemCrescenteTokens(tokens)) {
          href =
            hashEstadoEletricosPctComOrdAscIntencao(href) ??
            href + "&ord=" + ORD_RANKING_TERRITORIAL_ASC_INTENCAO;
        }
        paginasPrioritarias[i] = href;
        reescreveuEletricosPctCidadesUf = true;
        reescreveuRankingTerritorial = true;
        continue;
      }
      let href = HASH_RANKING_MUNICIPIOS_ELETRICOS_PCT_INTENCAO;
      if (regiaoTematica) {
        href =
          hashRankingMunicipiosComRegiaoIntencao(href, regiaoTematica) ?? href;
      }
      if (porteDetectado) {
        href =
          hashRankingMunicipiosComPorteIntencao(href, porteDetectado) ?? href;
      }
      paginasPrioritarias[i] = href;
      reescreveuRankingTerritorial = true;
    }
  }
  // Ordenação crescente (`?ord=valor-asc`) — último param útil antes de `q`
  // (contrato de `hashRankingMunicipios` / `hashRankingEstados`).
  // Não aplica a `idade-media` (estados: padrão já é asc; cidades-UF: só
  // “frota mais nova” acima) nem a `eletricos-pct` em `#/estado/<UF>`
  // (já tratado acima).
  if (temIntencaoOrdemCrescenteTokens(tokens)) {
    for (let i = 0; i < paginasPrioritarias.length; i++) {
      const href = paginasPrioritarias[i]!;
      if (ehHrefRankingEstadosIdadeMediaIntencao(href)) continue;
      if (ehHrefEstadoIdadeMediaIntencao(href)) continue;
      if (ehHrefEstadoEletricosPctIntencao(href)) continue;
      const comOrd = hashRankingTerritorialComOrdAscIntencao(href);
      if (comOrd) {
        paginasPrioritarias[i] = comOrd;
        reescreveuRankingTerritorial = true;
      }
    }
  }
  const temConcorrenteEstrutural =
    temPaginaExclusivos ||
    paginasPrioritarias.some(ehHrefCompararIntencao) ||
    paginasPrioritarias.some(ehHrefRankingIntencao) ||
    reescreveuIdadeMediaCidadesUf ||
    reescreveuEletricosPctCidadesUf ||
    paginasPrioritarias.some(ehHrefEstadoIdadeMediaIntencao) ||
    paginasPrioritarias.some(ehHrefEstadoEletricosPctIntencao);
  const removerBrasilTematico = () => {
    for (let i = paginasPrioritarias.length - 1; i >= 0; i--) {
      if (ehHrefBrasilTematicoIntencao(paginasPrioritarias[i]!)) {
        paginasPrioritarias.splice(i, 1);
      }
    }
  };
  const removerHref = (href: string) => {
    for (let i = paginasPrioritarias.length - 1; i >= 0; i--) {
      if (paginasPrioritarias[i] === href) paginasPrioritarias.splice(i, 1);
    }
  };

  // Dimensões de frota (inclui histórico) — exclusivos tratados à parte.
  const slugFrota = slugTema && slugTema !== "exclusivos" ? slugTema : null;
  const slugFrotaMun =
    slugTemaMun && slugTemaMun !== "exclusivos" ? slugTemaMun : null;

  if (!temConcorrenteEstrutural && slugFrota && ufTematico) {
    removerBrasilTematico();
    const href = hashTemaEstadoIntencao(ufTematico, slugFrota);
    if (!paginasPrioritarias.includes(href)) paginasPrioritarias.push(href);
  } else if (!temConcorrenteEstrutural && slugFrota && regiaoTematica) {
    removerBrasilTematico();
    const href = hashTemaRegiaoIntencao(regiaoTematica, slugFrota);
    if (!paginasPrioritarias.includes(href)) paginasPrioritarias.push(href);
  } else if (!temConcorrenteEstrutural && slugFrotaMun && codigoMunTematico) {
    removerBrasilTematico();
    const href = hashTemaMunicipioIntencao(codigoMunTematico, slugFrotaMun);
    if (!paginasPrioritarias.includes(href)) paginasPrioritarias.push(href);
  } else if (
    !temConcorrenteEstrutural &&
    localCandidato &&
    paginasPrioritarias.some(ehHrefBrasilTematicoIntencao)
  ) {
    // Local sem UF/região/município resolvido: tira temática nacional.
    removerBrasilTematico();
  }

  // Exclusivos + UF/região (só carros / bare): sub-rota temática #972.
  // Motos → `#/exclusivos?cat=motos-exclusivas&…` (motor). Cidade → `?cidade=`.
  // Nunca mistura carros e motos no mesmo href.
  if (temPaginaExclusivos) {
    const temMotosExc = paginasPrioritarias.includes(
      HASH_MOTOS_EXCLUSIVAS_INTENCAO,
    );
    const temCarrosExc = paginasPrioritarias.includes(HASH_EXCLUSIVOS);
    if (temCarrosExc && !temMotosExc) {
      if (ufTematico) {
        removerHref(HASH_EXCLUSIVOS);
        const href = hashTemaEstadoIntencao(ufTematico, "exclusivos");
        if (!paginasPrioritarias.includes(href)) paginasPrioritarias.push(href);
      } else if (regiaoTematica) {
        removerHref(HASH_EXCLUSIVOS);
        const href = hashTemaRegiaoIntencao(regiaoTematica, "exclusivos");
        if (!paginasPrioritarias.includes(href)) paginasPrioritarias.push(href);
      }
    }
  }

  const temPaginaTematica = paginasPrioritarias.some(ehHrefTematicoIntencao);

  // “frota do brasil” / “quantos carros no brasil” → página nacional no topo.
  // Com exclusivos (“carros exclusivos no brasil”) a página é `#/exclusivos`.
  // Com marca (“ferraris no brasil”) o motor ainda sobe #/brasil via querBrasil.
  // Ranking / dimensão temática absorve “brasil” (não compete com `#/brasil`).
  if (
    mencionouBrasil &&
    !temPaginaExclusivos &&
    !temPaginaTematica &&
    !paginasPrioritarias.includes(HASH_BRASIL) &&
    !paginasPrioritarias.some(ehHrefCompararIntencao) &&
    !paginasPrioritarias.some(ehHrefRankingIntencao)
  ) {
    paginasPrioritarias.push(HASH_BRASIL);
  }

  // 2) Tokens restantes → marcas ou residual (após tirar ruído).
  const tokensUteis: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    const t = tokens[i]!;
    if (STOPWORDS.has(t)) continue;
    if (RUIDO_PERGUNTA.has(t)) continue;
    if (RUIDO_TIPO_VEICULO.has(t)) continue;
    if (TOKEN_PAGINA.has(t)) continue;
    if (RUIDO_GEO.has(t)) continue;
    if (TOKENS_BRASIL.has(t)) continue;
    const singular = singularizarTermoMarca(t);
    tokensUteis.push(singular);
    // Candidato a marca/modelo: ignora lixo numérico curto ("1", "20"),
    // mas mantém códigos de modelo ("911", "488", "718").
    if (singular.length < 2) continue;
    if (/^\d+$/.test(singular) && singular.length < 3) continue;
    marcasCandidatas.push(singular);
  }

  // Marcas = residual após casar local. Se o único token é o próprio local, limpa.
  let marcas = [...new Set(marcasCandidatas)];
  if (
    localCandidato &&
    marcas.length === 1 &&
    normalizar(marcas[0]!) === localCandidato
  ) {
    marcas = [];
  }

  // Comparar com pares / ranking MM / ranking territorial com UF/região:
  // não vaza residual.
  let localFinal = localCandidato;
  let marcasFinais = marcas;
  let tokensUteisFinais = tokensUteis;
  const temRankingMm = paginasPrioritarias.some(ehHrefRankingMmIntencao);
  if (temCompararComItens || temRankingMm || reescreveuRankingTerritorial) {
    localFinal = null;
    marcasFinais = [];
    tokensUteisFinais = [];
  }

  // Consulta fuzzy: marcas → local → tokens úteis.
  // Sem limpeza efetiva, mantém a consulta original (não regressa fuzzy).
  const semLimpeza =
    !perguntaNatural &&
    paginasPrioritarias.length === 0 &&
    !mencionouBrasil &&
    marcasFinais.length === 0 &&
    !localFinal;
  let consultaBusca = "";
  if (semLimpeza) {
    consultaBusca = normalizada;
  } else if (marcasFinais.length) {
    consultaBusca = marcasFinais.join(" ");
  } else if (localFinal) {
    consultaBusca = localFinal;
  } else if (tokensUteisFinais.length) {
    consultaBusca = tokensUteisFinais.join(" ");
  }

  // Grupo de exclusivos: motos só com token de moto; senão carros (padrão).
  // Ambos → null (páginas carros + motos já estão em paginasPrioritarias).
  // Subtítulo: se a página prioritária é `#/estado|regiao/…/exclusivos`,
  // o tipo local segue a sub-rota (homônimo cidade+UF → estado).
  let grupoExclusivos: GrupoExclusivosIntencao | null = null;
  let subtituloExclusivos: string | null = null;
  const tipoLocalParaExclusivos = (): TipoLocalExclusivosIntencao | null => {
    if (
      paginasPrioritarias.some((h) =>
        /^#\/estado\/[a-z]{2}\/exclusivos$/i.test(h),
      )
    ) {
      return "estado";
    }
    if (
      paginasPrioritarias.some((h) =>
        /^#\/regiao\/[a-z-]+\/exclusivos$/i.test(h),
      )
    ) {
      return "regiao";
    }
    return (
      classificarLocalIntencao(localCandidato, ctx) ??
      (mencionouBrasil ? "brasil" : null)
    );
  };
  if (temPaginaExclusivos || temTokenExclusivo(tokenSet)) {
    const moto = temTokenMoto(tokenSet);
    const carro = temTokenCarro(tokenSet);
    if (moto && carro) {
      grupoExclusivos = null;
      const tipoLocal = tipoLocalParaExclusivos();
      const localTxt =
        tipoLocal === "cidade"
          ? "da cidade"
          : tipoLocal === "estado"
            ? "do estado"
            : tipoLocal === "regiao"
              ? "da região"
              : tipoLocal === "brasil"
                ? "no Brasil"
                : "";
      subtituloExclusivos = localTxt
        ? `seções de carros e motos exclusivos ${localTxt}`
        : "páginas de carros e motos exclusivos";
    } else if (moto) {
      grupoExclusivos = "motos";
      subtituloExclusivos = montarSubtituloExclusivos(
        "motos",
        tipoLocalParaExclusivos(),
      );
    } else {
      grupoExclusivos = "carros";
      subtituloExclusivos = montarSubtituloExclusivos(
        "carros",
        tipoLocalParaExclusivos(),
      );
    }
  }

  // Exclusivos / dimensões temáticas absorvem “brasil”: não priorizar `#/brasil`.
  const querBrasil =
    mencionouBrasil && !temPaginaExclusivos && !temPaginaTematica;

  return {
    normalizada,
    perguntaNatural,
    consultaBusca,
    tokensUteis: [...new Set(tokensUteisFinais)],
    paginasPrioritarias: [...new Set(paginasPrioritarias)],
    marcasCandidatas: marcasFinais,
    localCandidato: localFinal,
    querBrasil,
    grupoExclusivos,
    subtituloExclusivos,
  };
}
