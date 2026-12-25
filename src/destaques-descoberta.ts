/**
 * Descoberta rápida em `#/destaques`: orientação do topo (breadcrumb +
 * atalhos enxutos), Surpreenda-me (cidade / carro exclusivo / moto exclusiva)
 * e filtro puro de recordes municipais por Grande Região.
 *
 * Carros e motos exclusivos ficam estritamente separados; sorteios e listas
 * nunca incluem `"Sem modelo informado"`.
 */

import "./destaques-ux-moderno.css";

import { hashComparar } from "./comparar";
import { eModeloSemInformacao } from "./dados-mm";
import type { RecordeMunicipio } from "./destaques";
import { TITULO_ME_SURPREENDA } from "./destaques-acoes";
import {
  exclusivosDoBrasil,
  filtrarExclusivosPorGrupo,
  type TipoExclusivo,
} from "./exclusivos";
import { esc } from "./html";
import type { IndiceMM } from "./mm";
import {
  sortearModeloAleatorio,
  type ModeloParaSorteio,
} from "./modelo-aleatorio";
import { sortearMunicipioAleatorio } from "./municipio-aleatorio";
import { REGIOES, regiaoPorSlug } from "./regiao-estado-base";
import {
  HASH_DESTAQUES,
  HASH_EXCLUSIVOS,
  HASH_PESQUISA,
  hashRanking,
} from "./rotas";

/** Home / mapa (`#/`) — âncora do breadcrumb `Início`. */
export const HASH_INICIO_DESTAQUES = "#/";

/** Mapa do Brasil (atalho de descoberta). */
export const HASH_MAPA_DESTAQUES = HASH_INICIO_DESTAQUES;

/** Rankings (visão geral). */
export const HASH_RANKING_DESTAQUES = hashRanking(null);

/** Catálogo de carros exclusivos (sem misturar motos). */
export const HASH_DESTAQUES_EXCLUSIVOS_CARROS = HASH_EXCLUSIVOS;

/** Catálogo de motos exclusivas (estritamente separado dos carros). */
export const HASH_DESTAQUES_EXCLUSIVOS_MOTOS = `${HASH_EXCLUSIVOS}?cat=motos-exclusivas`;

/** Classe do breadcrumb em `#/destaques` (reusa tipografia `.mun-breadcrumb`). */
export const CLASSE_BREADCRUMB_DESTAQUES = "mun-breadcrumb dst-breadcrumb";

/** `aria-label` da trilha Início › Destaques. */
export const ARIA_BREADCRUMB_DESTAQUES = "Você está em";

/** Id estável da faixa de descoberta no topo de `#/destaques`. */
export const ID_DST_DESCOBERTA = "dst-descoberta-atalhos";

/** `aria-label` da faixa de caminhos de descoberta. */
export const ARIA_DESCOBERTA_DESTAQUES =
  "Explorar a partir dos destaques e recordes";

/** Item da faixa de descoberta. */
export interface AtalhoDescobertaDestaques {
  href: string;
  rotulo: string;
}

/**
 * Caminhos principais a partir de `#/destaques` (Mapa, Rankings, exclusivos
 * carros ≠ motos, Comparar, Pesquisar). Ordem fixa e escaneável.
 */
export function atalhosDescobertaDestaques(): readonly AtalhoDescobertaDestaques[] {
  return [
    { href: HASH_MAPA_DESTAQUES, rotulo: "Mapa" },
    { href: HASH_RANKING_DESTAQUES, rotulo: "Rankings" },
    { href: HASH_DESTAQUES_EXCLUSIVOS_CARROS, rotulo: "Carros exclusivos" },
    { href: HASH_DESTAQUES_EXCLUSIVOS_MOTOS, rotulo: "Motos exclusivas" },
    { href: hashComparar([]), rotulo: "Comparar" },
    { href: HASH_PESQUISA, rotulo: "Pesquisar" },
  ];
}

/** Item do breadcrumb (`<li><a>…</a></li>`). */
function itemBreadcrumbDestaques(
  href: string,
  rotulo: string,
  atual = false,
): string {
  const aria = atual ? ' aria-current="page"' : "";
  return `<li><a href="${esc(href)}"${aria}>${esc(rotulo)}</a></li>`;
}

/**
 * Trilha clara: Início › Destaques.
 * Um clique em Início volta ao mapa; Destaques marca a página atual.
 */
export function htmlBreadcrumbDestaques(): string {
  return (
    `<nav class="${CLASSE_BREADCRUMB_DESTAQUES}" data-dst-breadcrumb ` +
    `aria-label="${ARIA_BREADCRUMB_DESTAQUES}">` +
    `<ol>` +
    itemBreadcrumbDestaques(HASH_INICIO_DESTAQUES, "Início") +
    itemBreadcrumbDestaques(HASH_DESTAQUES, "Destaques", true) +
    `</ol></nav>`
  );
}

/**
 * Faixa enxuta de descoberta no topo: links claros, divulgação progressiva
 * (sem empilhar blocos). Carros exclusivos e Motos exclusivas sempre separados.
 */
export function htmlDescobertaDestaques(): string {
  const itens = atalhosDescobertaDestaques();
  const links = itens
    .map((a, i) => {
      const link =
        `<a class="dst-descoberta-atalho" href="${esc(a.href)}">` +
        `${esc(a.rotulo)}</a>`;
      if (i >= itens.length - 1) return link;
      return (
        link + ` <span class="dst-descoberta-sep" aria-hidden="true">·</span> `
      );
    })
    .join("");
  return (
    `<nav class="dst-descoberta-nav" id="${ID_DST_DESCOBERTA}" ` +
    `aria-label="${ARIA_DESCOBERTA_DESTAQUES}">` +
    `<span class="dst-descoberta-rotulo">Explorar</span>` +
    `<span class="dst-descoberta-links">${links}</span>` +
    `</nav>`
  );
}

/**
 * Orientação do topo: breadcrumb (Início › Destaques) + faixa de descoberta.
 * Um bloco só — sem painéis pesados; cabem na coluna central de 64rem.
 */
export function htmlOrientacaoDestaques(): string {
  return (
    `<div class="dst-orientacao">` +
    htmlBreadcrumbDestaques() +
    htmlDescobertaDestaques() +
    `</div>`
  );
}

/** Slug de Grande Região ou `null` (= Brasil inteiro). */
export type SlugRegiaoDestaques =
  null | "norte" | "nordeste" | "sudeste" | "sul" | "centro-oeste";

/** Ordem canônica das pílulas: Brasil + 5 regiões IBGE. */
export const PILULAS_REGIAO_DESTAQUES: readonly {
  slug: SlugRegiaoDestaques;
  rotulo: string;
}[] = [
  { slug: null, rotulo: "Brasil" },
  ...REGIOES.map((r) => ({
    slug: r.slug as Exclude<SlugRegiaoDestaques, null>,
    rotulo: r.nome,
  })),
];

/**
 * Filtra recordes municipais pela Grande Região (UF ∈ região).
 * `null` / desconhecido → devolve a lista intacta (Brasil) ou vazia se o
 * slug não existir.
 */
export function filtrarRecordesPorRegiao<T extends { uf: string }>(
  recordes: readonly T[],
  slugRegiao: string | null,
): T[] {
  if (slugRegiao == null || slugRegiao === "") return [...recordes];
  const reg = regiaoPorSlug(slugRegiao);
  if (!reg) return [];
  const ufs = new Set(reg.ufs);
  return recordes.filter((r) => ufs.has(r.uf.toUpperCase()));
}

/** Líder do recorte após o filtro de região (ou `null`). */
export function liderRecordePorRegiao(
  recordes: readonly RecordeMunicipio[],
  slugRegiao: string | null,
): RecordeMunicipio | null {
  return filtrarRecordesPorRegiao(recordes, slugRegiao)[0] ?? null;
}

/** Candidato a sorteio de modelo exclusivo (chave `marca/modelo`). */
export interface ModeloExclusivoParaSorteio extends ModeloParaSorteio {
  marcaSlug: string;
  modeloSlug: string;
}

/**
 * Modelos de marcas exclusivas do grupo (carros **ou** motos).
 * Sempre omite `"Sem modelo informado"` e nunca mistura os dois grupos.
 * Usa só o índice MM + catálogo de exclusivos (sem rede).
 */
export function listarModelosExclusivosParaSorteio(
  indice: IndiceMM,
  grupo: TipoExclusivo,
): ModeloExclusivoParaSorteio[] {
  const marcas = filtrarExclusivosPorGrupo(
    exclusivosDoBrasil(indice),
    grupo,
  ).marcas;
  if (!marcas.length) return [];

  const porSlug = new Map(indice.marcas.map((m) => [m.slug, m]));
  const ids = new Set<number>();
  const metaPorId = new Map<number, { slug: string; nome: string }>();
  for (const marca of marcas) {
    const meta = porSlug.get(marca.slug);
    if (!meta) continue;
    ids.add(meta.id);
    metaPorId.set(meta.id, { slug: marca.slug, nome: marca.nome });
  }

  const out: ModeloExclusivoParaSorteio[] = [];
  for (const m of indice.modelos) {
    if (!ids.has(m.marca) || !(m.total > 0)) continue;
    if (eModeloSemInformacao(m)) continue;
    const marca = metaPorId.get(m.marca);
    if (!marca) continue;
    out.push({
      chave: `${marca.slug}/${m.slug}`,
      nome: `${marca.nome} ${m.nome}`,
      marcaSlug: marca.slug,
      modeloSlug: m.slug,
    });
  }
  return out;
}

/**
 * Sorteia um município, evitando repetir `excluirCodigo` quando houver opção.
 * `aleatorio` injetável ∈ `[0, 1)` para testes determinísticos.
 */
export function sortearCidadeDestaques<T extends { codigo: string }>(
  municipios: readonly T[],
  excluirCodigo?: string,
  aleatorio: () => number = Math.random,
): T | null {
  return sortearMunicipioAleatorio(municipios, excluirCodigo, aleatorio);
}

/**
 * Sorteia um modelo exclusivo do grupo já filtrado, sem `"Sem modelo informado"`.
 * `excluirChave` evita repetir o último (`marcaSlug/modeloSlug`).
 */
export function sortearExclusivoDestaques<T extends ModeloExclusivoParaSorteio>(
  modelos: readonly T[],
  excluirChave?: string,
  aleatorio: () => number = Math.random,
): T | null {
  // Defesa em profundidade: mesmo se o chamador passar lista suja.
  const limpos = modelos.filter(
    (m) => !eModeloSemInformacao({ nome: m.nome, slug: m.modeloSlug }),
  );
  return sortearModeloAleatorio(limpos, excluirChave, aleatorio);
}

/** Opções da barra Surpreenda-me. */
export interface OpcoesBarraDescobertaDestaques {
  /** Há ≥ 1 destino para o botão unificado "Me surpreenda". */
  temSurpresa?: boolean;
  /** Há ≥ 2 municípios no recorte. */
  temCidade: boolean;
  /** Há ≥ 1 modelo de carro exclusivo elegível (índice carregado). */
  temCarro: boolean;
  /** Há ≥ 1 modelo de moto exclusiva elegível. */
  temMoto: boolean;
  /** HTML extra na faixa de ações (ex.: menu "Mais ações"). */
  extraAcoes?: string;
}

/**
 * Barra de descoberta enxuta no topo de `#/destaques`.
 * "Me Surpreenda" é a ação principal; cidade/carro/moto entram via
 * `extraAcoes` (menu "Mais ações") para divulgação progressiva.
 * Botões ≥ 44px via CSS; exclusivos começam desabilitados até o índice.
 */
export function htmlBotoesSorteioSecundarioDestaques(
  opcoes: Pick<
    OpcoesBarraDescobertaDestaques,
    "temCidade" | "temCarro" | "temMoto"
  >,
): string[] {
  const btn = (
    attr: string,
    rotulo: string,
    titulo: string,
    habilitado: boolean,
  ): string =>
    `<button type="button" class="dst-descoberta-btn df-mais-acoes-ctrl"` +
    ` ${attr}` +
    ` title="${esc(titulo)}"` +
    ` aria-label="${esc(titulo)}"` +
    (habilitado ? "" : ' disabled aria-disabled="true"') +
    `>${esc(rotulo)}</button>`;

  return [
    btn(
      "data-dst-cidade-aleatoria",
      "Cidade aleatória",
      "Abrir um município aleatório deste recorte",
      opcoes.temCidade,
    ),
    btn(
      "data-dst-carro-exclusivo-aleatorio",
      "Carro exclusivo aleatório",
      "Abrir um carro exclusivo aleatório (sem misturar motos)",
      opcoes.temCarro,
    ),
    btn(
      "data-dst-moto-exclusiva-aleatoria",
      "Moto exclusiva aleatória",
      "Abrir uma moto exclusiva aleatória (sem misturar carros)",
      opcoes.temMoto,
    ),
  ];
}

export function htmlBarraDescobertaDestaques(
  opcoes: OpcoesBarraDescobertaDestaques = {
    temSurpresa: true,
    temCidade: true,
    temCarro: false,
    temMoto: false,
  },
): string {
  const temSurpresa = opcoes.temSurpresa !== false;
  const extra = (opcoes.extraAcoes ?? "").trim();
  // Quando o chamador não passa extraAcoes, mantém os três atalhos
  // acessíveis num details (testes / uso isolado).
  const sorteiosFallback = extra
    ? ""
    : `<details class="df-mais-sorteios">` +
      `<summary>Outros sorteios</summary>` +
      `<div class="dst-descoberta-acoes">` +
      htmlBotoesSorteioSecundarioDestaques(opcoes).join("") +
      `</div></details>`;

  return (
    `<section class="dst-descoberta df-descoberta" aria-label="Surpreenda-me">` +
    `<div class="dst-descoberta-cabecalho">` +
    `<h3 class="dst-descoberta-titulo">Surpreenda-me</h3>` +
    `<p class="dst-descoberta-sub">Descoberta divertida e instantânea — um clique.</p>` +
    `</div>` +
    `<div class="df-hero-acoes mun-acoes-rapidas dst-descoberta-acoes" role="group" aria-label="Sorteios rápidos">` +
    `<button type="button" class="dst-descoberta-btn dst-me-surpreenda mun-acao mun-acao-destaque"` +
    ` data-dst-me-surpreenda` +
    ` title="${esc(TITULO_ME_SURPREENDA)}"` +
    ` aria-label="${esc(TITULO_ME_SURPREENDA)}"` +
    (temSurpresa ? "" : ' disabled aria-disabled="true"') +
    `>Me Surpreenda</button>` +
    sorteiosFallback +
    (extra || "") +
    `</div></section>`
  );
}
