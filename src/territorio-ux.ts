/**
 * Hero, KPIs, ações rápidas e navegação por seções das páginas territoriais
 * (#/brasil, #/regiao/:slug, #/estado/:uf), no mesmo padrão visual de #/municipio.
 */

import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import { linkMapaFoco } from "./foco-mapa";
import { botaoCopiarResumo } from "./copiar-resumo";
import { prefereMovimentoReduzido } from "./movimento";
import {
  botaoCartaoImagem,
  TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
} from "./cartao-imagem-botao";
import { hashComparar } from "./comparar";
import { hashCompararEstados, hashCompararRegioes } from "./comparar-mm-rotas";
import {
  criarBotaoFavorito,
  itemFavoritoEstado,
  itemFavoritoRegiao,
} from "./favoritos";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type LocalPesquisa,
} from "./pesquisa";
import { hashExclusivosUf } from "./exclusivos";
import { HASH_BRASIL, hashEstado, hashRegiao } from "./rotas";
import { porMil } from "./regiao-estado";
import type { AgregadoLugar } from "./regiao-estado";
import { regiaoDaUf } from "./regiao-estado-base";
import { pct } from "./municipio-mm";
import type { Tipo } from "./selecao";

/** Prefixo estável dos ids de seção (rolagem sem alterar o hash SPA). */
const PREFIXO_SECAO = /^(br|lug)-[a-z0-9-]+$/i;

export type EscopoTerritorio = "brasil" | "regiao" | "estado";

/** Âncoras da navegação rápida por escopo. */
export function secoesNavTerritorio(
  escopo: EscopoTerritorio,
): readonly { id: string; rotulo: string }[] {
  const prefixo = escopo === "brasil" ? "br" : "lug";
  const lugares =
    escopo === "brasil"
      ? { id: `${prefixo}-lugares`, rotulo: "Municípios / Estados" }
      : escopo === "regiao"
        ? { id: `${prefixo}-municipios`, rotulo: "Municípios / Estados" }
        : { id: `${prefixo}-municipios`, rotulo: "Municípios" };
  return [
    { id: `${prefixo}-visao`, rotulo: "Visão geral" },
    { id: `${prefixo}-tipos`, rotulo: "Tipos de veículo" },
    { id: `${prefixo}-cor-combustivel`, rotulo: "Cor e combustível" },
    { id: `${prefixo}-ano-potencia`, rotulo: "Ano e potência" },
    { id: `${prefixo}-marcas`, rotulo: "Marcas e modelos" },
    lugares,
    { id: `${prefixo}-evolucao`, rotulo: "Evolução" },
  ] as const;
}

/** Link `#/pesquisa` pré-filtrado para o local territorial. */
export function hashPesquisaLocal(local: LocalPesquisa): string {
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO, local });
}

export function hashPesquisaBrasil(): string {
  return hashPesquisaLocal({ tipo: "brasil" });
}

export function hashPesquisaRegiao(slug: string): string {
  return hashPesquisaLocal({ tipo: "regiao", slug });
}

export function hashPesquisaEstado(uf: string): string {
  return hashPesquisaLocal({ tipo: "uf", uf: uf.toUpperCase() });
}

/** Tipo de veículo (exceto TOTAL) com maior frota no agregado. */
export function tipoPredominanteLugar(
  frotaColunas: readonly string[],
  agregadoColunas: readonly number[],
  tipos: readonly Tipo[],
): { coluna: string; rotulo: string; qtd: number } | null {
  const idx = (c: string) => frotaColunas.indexOf(c);
  let melhor: { coluna: string; rotulo: string; qtd: number } | null = null;
  for (const t of tipos) {
    if (t.coluna === "TOTAL") continue;
    const i = idx(t.coluna);
    if (i < 0) continue;
    const qtd = agregadoColunas[i] ?? 0;
    if (!melhor || qtd > melhor.qtd)
      melhor = { coluna: t.coluna, rotulo: t.rotulo, qtd };
  }
  return melhor && melhor.qtd > 0 ? melhor : null;
}

/** Breadcrumb Brasil → Região → Estado (página atual). */
export function htmlBreadcrumbEstado(uf: string, nomeEstado: string): string {
  const regiao = regiaoDaUf(uf);
  return (
    `<nav class="mun-breadcrumb" aria-label="Você está em">` +
    `<ol>` +
    `<li><a href="${HASH_BRASIL}">Brasil</a></li>` +
    (regiao
      ? `<li><a href="${esc(hashRegiao(regiao.slug))}">${esc(regiao.nome)}</a></li>`
      : "") +
    `<li><a href="${esc(hashEstado(uf))}" aria-current="page">${esc(nomeEstado)} (${esc(uf)})</a></li>` +
    `</ol></nav>`
  );
}

/** Breadcrumb Brasil → Região (página atual). */
export function htmlBreadcrumbRegiao(slug: string, nome: string): string {
  return (
    `<nav class="mun-breadcrumb" aria-label="Você está em">` +
    `<ol>` +
    `<li><a href="${HASH_BRASIL}">Brasil</a></li>` +
    `<li><a href="${esc(hashRegiao(slug))}" aria-current="page">${esc(nome)}</a></li>` +
    `</ol></nav>`
  );
}

/** Cabeçalho de painel nacional (sem migalha de território). */
export function htmlCabecalhoBrasil(
  mesSenatran: string,
  municipios: number,
): string {
  return (
    `<p class="municipio-sub mun-hero-meta">` +
    `<span class="sub-info">Painel nacional da frota · ${formatarInteiro(municipios)} municípios cobertos</span>` +
    `<span class="sep-acao"> · </span>` +
    `<span class="sub-data">Dados de ${esc(formatarMes(mesSenatran))} (SENATRAN)</span>` +
    `</p>`
  );
}

/** Grade de 4 KPIs do hero (Brasil). */
export function htmlKpisBrasil(
  agregado: AgregadoLugar,
  frotaColunas: readonly string[],
  tipos: readonly Tipo[],
): string {
  const taxaVeic = porMil(agregado.total, agregado.populacao);
  const pred = tipoPredominanteLugar(frotaColunas, agregado.colunas, tipos);
  return (
    `<dl class="resumo mun-kpis" aria-label="Indicadores da frota">` +
    `<div><dt>Frota total</dt><dd>${formatarInteiro(agregado.total)}</dd></div>` +
    `<div><dt>Veículos por 1.000 hab.</dt><dd>${taxaVeic === null ? "–" : formatarPorMil(taxaVeic)}</dd></div>` +
    `<div><dt>Municípios</dt><dd>${formatarInteiro(agregado.municipios)}</dd></div>` +
    `<div><dt>Tipo predominante</dt><dd>${pred ? esc(pred.rotulo) : "–"}</dd></div>` +
    `</dl>`
  );
}

/** Grade de 4 KPIs do hero (região ou estado). */
export function htmlKpisTerritorio(
  agregado: AgregadoLugar,
  brasil: AgregadoLugar,
  frotaColunas: readonly string[],
  tipos: readonly Tipo[],
): string {
  const taxaVeic = porMil(agregado.total, agregado.populacao);
  const pred = tipoPredominanteLugar(frotaColunas, agregado.colunas, tipos);
  return (
    `<dl class="resumo mun-kpis" aria-label="Indicadores da frota">` +
    `<div><dt>Frota total</dt><dd>${formatarInteiro(agregado.total)}</dd></div>` +
    `<div><dt>Veículos por 1.000 hab.</dt><dd>${taxaVeic === null ? "–" : formatarPorMil(taxaVeic)}</dd></div>` +
    `<div><dt>Participação no Brasil</dt><dd>${pct(agregado.total, brasil.total)}</dd></div>` +
    `<div><dt>Tipo predominante</dt><dd>${pred ? esc(pred.rotulo) : "–"}</dd></div>` +
    `</dl>`
  );
}

function botaoCopiarResumoAcao(): string {
  return botaoCopiarResumo().replace(
    'class="copiar-link"',
    'class="copiar-link mun-acao"',
  );
}

/** Ações rápidas do Brasil. */
export function htmlAcoesRapidasBrasil(): string {
  return (
    `<div class="mun-acoes-rapidas" role="group" aria-label="Ações rápidas">` +
    `<a class="mun-acao" href="${esc(linkMapa())}" data-voltar>Ver no mapa</a>` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(hashPesquisaBrasil())}">Pesquisar neste local</a>` +
    `<a class="mun-acao" href="${esc(hashComparar([]))}">Comparar</a>` +
    botaoCopiarResumoAcao() +
    botaoCartaoImagem() +
    `</div>`
  );
}

/** Ações rápidas do estado. */
export function htmlAcoesRapidasEstado(uf: string, nome = ""): string {
  const fav = criarBotaoFavorito(
    itemFavoritoEstado(uf, nome || uf),
    undefined,
    {
      classeExtra: "mun-acao",
    },
  );
  const ufNorm = uf.trim().toUpperCase();
  return (
    `<div class="mun-acoes-rapidas" role="group" aria-label="Ações rápidas">` +
    `<a class="mun-acao" href="${esc(linkMapaFoco({ tipo: "uf", uf: ufNorm }))}">Ver no mapa</a>` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(hashPesquisaEstado(ufNorm))}">Pesquisar neste local</a>` +
    `<a class="mun-acao" href="${esc(hashExclusivosUf(ufNorm))}">Carros exclusivos em ${esc(ufNorm)}</a>` +
    `<a class="mun-acao" href="${esc(hashCompararEstados([ufNorm]))}">Comparar</a>` +
    fav +
    botaoCopiarResumoAcao() +
    botaoCartaoImagem(
      "copiar-link mun-acao cartao-imagem",
      TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
      esc(`Baixar cartão PNG 1200×630 de ${nome || ufNorm}`),
    ) +
    `</div>`
  );
}

/** Ações rápidas da região. */
export function htmlAcoesRapidasRegiao(slug: string, nome = ""): string {
  const fav = criarBotaoFavorito(
    itemFavoritoRegiao(slug, nome || slug),
    undefined,
    { classeExtra: "mun-acao" },
  );
  const rotuloLugar = nome || slug;
  return (
    `<div class="mun-acoes-rapidas" role="group" aria-label="Ações rápidas">` +
    `<a class="mun-acao" href="${esc(linkMapaFoco({ tipo: "regiao", slug }))}">Ver no mapa</a>` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(hashPesquisaRegiao(slug))}">Pesquisar neste local</a>` +
    `<a class="mun-acao" href="${esc(hashCompararRegioes([slug]))}">Comparar</a>` +
    fav +
    botaoCopiarResumoAcao() +
    botaoCartaoImagem(
      "copiar-link mun-acao cartao-imagem",
      TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
      esc(`Baixar cartão PNG 1200×630 da Região ${rotuloLugar}`),
    ) +
    `</div>`
  );
}

/**
 * Pills de navegação por seção. Usa `<button>` + `scrollIntoView` (nunca
 * `<a href="#…">`, que sobrescreveria o hash SPA).
 */
export function htmlNavSecoesTerritorio(escopo: EscopoTerritorio): string {
  const pills = secoesNavTerritorio(escopo)
    .map(
      (s) =>
        `<button type="button" class="mun-nav-pill" data-lug-secao="${esc(s.id)}">${esc(s.rotulo)}</button>`,
    )
    .join("");
  return (
    `<nav class="mun-nav-secoes" aria-label="Seções desta página">` +
    `<div class="mun-nav-secoes-rolagem">${pills}</div>` +
    `</nav>`
  );
}

/** Comportamento de rolagem suave, respeitando `prefers-reduced-motion`. */
export function opcoesScrollSecaoTerritorio(
  preferReducedMotion: boolean = prefereMovimentoReduzido(),
): ScrollIntoViewOptions {
  return {
    behavior: preferReducedMotion ? "auto" : "smooth",
    block: "start",
  };
}

/**
 * Rola até a seção sem alterar `location.hash`. Devolve true se o alvo existia.
 */
export function rolarParaSecaoTerritorio(
  container: ParentNode,
  id: string,
  preferReducedMotion: boolean = prefereMovimentoReduzido(),
): boolean {
  if (!PREFIXO_SECAO.test(id)) return false;
  const alvo = container.querySelector<HTMLElement>("#" + id);
  if (!alvo) return false;
  alvo.scrollIntoView(opcoesScrollSecaoTerritorio(preferReducedMotion));
  return true;
}

/** Liga os cliques das pills de seção no container da página. */
export function ligarNavSecoesTerritorio(container: HTMLElement): void {
  const nav = container.querySelector(".mun-nav-secoes");
  if (!nav) return;
  nav.addEventListener("click", (ev) => {
    const btn = (ev.target as Element | null)?.closest?.("[data-lug-secao]");
    if (!btn) return;
    const id = btn.getAttribute("data-lug-secao") ?? "";
    if (!id) return;
    rolarParaSecaoTerritorio(container, id);
  });
}
