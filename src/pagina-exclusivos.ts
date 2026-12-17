/**
 * Página "Marcas exclusivas e superesportivos" (#/exclusivos), sob demanda.
 */

import type { Dados } from "./dados";
import {
  atualizarCacheCartaoExclusivos,
  limparCacheCartaoExclusivos,
  prepararCartaoExclusivos,
} from "./cartao-exclusivos-png";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import { botaoCopiarLink } from "./copiar-link";
import { botaoBaixarCsv } from "./csv";
import {
  CATALOGO_EXCLUSIVOS,
  LIMIAR_RARIDADE,
  chipsCategoriaExclusivos,
  lerCategoriaExclusivos,
  montarExclusivos,
  type CategoriaExclusivos,
  type ExclusivosMontados,
  type GrupoExclusivos,
  type MarcaExclusiva,
} from "./exclusivos";
import { formatarInteiro, formatarMes } from "./format";
import { esc } from "./html";
import { botaoImprimir } from "./imprimir";
import { carregarIndice } from "./mm";
import type { IndiceMM } from "./mm";
import { linkMapa } from "./municipio";
import { hashMarca, hashModelo, hashRanking, HASH_EXCLUSIVOS } from "./rotas";
import { linkMapaVeiculo } from "./selecao";
import { tituloPagina } from "./titulos";

let renderAtual = 0;

function navegacao(): string {
  return (
    `<nav class="lug-migalhas" aria-label="Você está em">` +
    `<a href="${esc(linkMapa())}" data-voltar>Mapa</a>` +
    `<span aria-hidden="true"> › </span>` +
    `<a href="${esc(hashRanking(null))}">Rankings</a>` +
    `<span aria-hidden="true"> › </span>` +
    `<span aria-current="page">Exclusivos</span></nav>`
  );
}

function faixaResumo(m: ExclusivosMontados): string {
  const r = m.resumo;
  const raros = r.raridades;
  const exemplos = raros
    .slice(0, 3)
    .map((x) => x.nome)
    .join(", ");
  const raridadeTxt =
    raros.length === 0
      ? "Nenhuma neste recorte"
      : formatarInteiro(raros.length) +
        (exemplos ? ` (${exemplos}${raros.length > 3 ? "…" : ""})` : "");
  const raridadeSub =
    raros.length === 1
      ? "marca com poucas unidades"
      : "marcas com poucas unidades";
  const liderHtml = r.lider
    ? `<a href="${esc(hashMarca(r.lider.slug))}">${esc(r.lider.nome)}</a>`
    : esc("–");
  const liderSub = r.lider
    ? formatarInteiro(r.lider.total) +
      (r.lider.total === 1 ? " veículo" : " veículos")
    : "";

  return (
    `<dl class="resumo resumo-4 exc-resumo" aria-label="Resumo do recorte">` +
    `<div><dt>${esc("Veículos no recorte")}</dt>` +
    `<dd>${esc(formatarInteiro(r.totalVeiculos))}` +
    `<span class="sub">${esc("emplacados no Brasil")}</span></dd></div>` +
    `<div><dt>${esc("Marcas reunidas")}</dt>` +
    `<dd>${esc(formatarInteiro(r.totalMarcas))}` +
    `<span class="sub">${esc(
      m.categoria === "todas" ? "nas cinco categorias" : "nesta categoria",
    )}</span></dd></div>` +
    `<div><dt>${esc(`Raridades (< ${LIMIAR_RARIDADE})`)}</dt>` +
    `<dd>${esc(raridadeTxt)}` +
    `<span class="sub">${esc(raridadeSub)}</span></dd></div>` +
    `<div><dt>${esc("Marca líder")}</dt>` +
    `<dd>${liderHtml}` +
    (liderSub ? `<span class="sub">${esc(liderSub)}</span>` : "") +
    `</dd></div></dl>`
  );
}

function chipsFiltro(ativa: CategoriaExclusivos | "todas"): string {
  return (
    '<div class="rm-presets exc-filtros" role="group" aria-label="Filtrar por categoria">' +
    chipsCategoriaExclusivos(ativa)
      .map((p) => {
        return (
          '<a class="preset-chip' +
          (p.ativo ? " ativo" : "") +
          '" href="' +
          esc(p.href) +
          '"' +
          (p.ativo ? ' aria-current="true"' : ' aria-current="false"') +
          ">" +
          esc(p.rotulo) +
          "</a>"
        );
      })
      .join("") +
    "</div>"
  );
}

function chipsComparativos(m: ExclusivosMontados): string {
  if (!m.comparativos.length) return "";
  return (
    `<section class="secao exc-secao">` +
    `<h3>Comparativos prontos</h3>` +
    `<p class="exc-intro">Abra o comparador de marcas com um clique.</p>` +
    `<div class="rm-presets exc-comparativos" role="list">` +
    m.comparativos
      .map(
        (c) =>
          `<a class="preset-chip" role="listitem" href="${esc(c.href)}">${esc(c.titulo)}</a>`,
      )
      .join("") +
    `</div></section>`
  );
}

function barra(pct: number): string {
  const w = Math.max(0, Math.min(100, pct));
  return (
    `<span class="exc-barra" aria-hidden="true">` +
    `<span class="exc-barra-preenchida" style="width:${w.toFixed(1)}%"></span>` +
    `</span>`
  );
}

function listaTopModelos(marca: MarcaExclusiva): string {
  if (!marca.topModelos.length) return "";
  return (
    `<ul class="exc-modelos" aria-label="Modelos mais comuns">` +
    marca.topModelos
      .map(
        (mod) =>
          `<li><a class="exc-modelo-link" href="${esc(hashModelo(marca.slug, mod.slug))}">` +
          `${esc(mod.nome)} <span class="exc-modelo-qtd">(${esc(formatarInteiro(mod.total))})</span>` +
          `</a></li>`,
      )
      .join("") +
    `</ul>`
  );
}

function cartaoMarca(marca: MarcaExclusiva, maxTotal: number): string {
  const pct = maxTotal > 0 ? (marca.total / maxTotal) * 100 : 0;
  const mapa = linkMapaVeiculo(window.location.pathname, marca.slug);
  const selo = marca.raridade ? `<span class="exc-selo">Raridade</span>` : "";
  return (
    `<article class="exc-cartao">` +
    `<div class="exc-cartao-topo">` +
    `<h4 class="exc-nome"><a href="${esc(hashMarca(marca.slug))}">${esc(marca.nome)}</a>${selo}</h4>` +
    `<p class="exc-origem">${esc(marca.origem)}</p>` +
    `</div>` +
    `<p class="exc-total">${esc(formatarInteiro(marca.total))} <span class="exc-total-rotulo">${marca.total === 1 ? "veículo" : "veículos"}</span></p>` +
    barra(pct) +
    listaTopModelos(marca) +
    `<p class="exc-acoes">` +
    `<a href="${esc(hashMarca(marca.slug))}">Ver página da marca</a>` +
    ` · ` +
    `<a href="${esc(mapa)}">Ver no mapa</a>` +
    `</p>` +
    `</article>`
  );
}

function gradeGrupo(g: GrupoExclusivos): string {
  return (
    `<section class="secao exc-secao" data-exc-cat="${esc(g.id)}">` +
    `<h3>${esc(g.rotulo)}</h3>` +
    `<div class="exc-grade">` +
    g.marcas.map((m) => cartaoMarca(m, g.maxTotal)).join("") +
    `</div></section>`
  );
}

function gradeFiltrada(m: ExclusivosMontados): string {
  if (!m.marcas.length)
    return `<p class="nota">Nenhuma marca desta categoria no índice atual.</p>`;
  const max = m.marcas[0]!.total;
  const rotulo =
    CATALOGO_EXCLUSIVOS.find((c) => c.id === m.categoria)?.rotulo ??
    "Marcas exclusivas";
  return (
    `<section class="secao exc-secao">` +
    `<h3>${esc(rotulo)}</h3>` +
    `<div class="exc-grade">` +
    m.marcas.map((x) => cartaoMarca(x, max)).join("") +
    `</div></section>`
  );
}

function corpo(m: ExclusivosMontados): string {
  if (m.categoria === "todas") {
    return (
      m.grupos.map(gradeGrupo).join("") ||
      `<p class="nota">Nenhuma marca exclusiva encontrada no índice.</p>`
    );
  }
  return gradeFiltrada(m);
}

function desenhar(
  container: HTMLElement,
  dados: Dados,
  indice: IndiceMM,
): void {
  const categoria = lerCategoriaExclusivos(window.location.hash);
  const m = montarExclusivos(indice, categoria);
  const titulo = "Marcas exclusivas e superesportivos";
  const mesFmt = formatarMes(indice.mes || dados.frota.mes);
  const cartao = prepararCartaoExclusivos(m, mesFmt);
  if (cartao) atualizarCacheCartaoExclusivos({ dados: cartao });
  else limparCacheCartaoExclusivos();

  container.innerHTML =
    navegacao() +
    `<header class="municipio-cabecalho">` +
    `<h2 class="municipio-titulo">${esc(titulo)}</h2>` +
    `<p class="municipio-sub">Superesportivos, alto luxo, ícones e elétricos exclusivos registrados no RENAVAM · ` +
    `${botaoCopiarLink()} · ${botaoBaixarCsv()} · ${botaoBaixarCartao()} · ${botaoImprimir()} · ` +
    `Dados de ${esc(mesFmt)}</p></header>` +
    chipsFiltro(categoria) +
    faixaResumo(m) +
    chipsComparativos(m) +
    `<div data-exc-corpo>${corpo(m)}</div>` +
    `<p class="nota exc-rodape">Curadoria editorial cruzada com totais reais do índice de marcas e modelos. ` +
    `<a href="${HASH_EXCLUSIVOS}">Ver todas as categorias</a> · ` +
    `<a href="${esc(hashRanking(null))}">Rankings</a>.</p>`;

  document.title = tituloPagina(titulo);
}

export function renderizarExclusivos(
  container: HTMLElement,
  dados: Dados,
): void {
  const id = ++renderAtual;
  const categoria = lerCategoriaExclusivos(window.location.hash);

  container.innerHTML =
    navegacao() +
    `<header class="municipio-cabecalho">` +
    `<h2 class="municipio-titulo">Marcas exclusivas e superesportivos</h2>` +
    `<p class="municipio-sub">Carregando marcas exclusivas…</p></header>` +
    chipsFiltro(categoria) +
    `<p class="carregando-mm" aria-busy="true">Carregando o índice de marcas…</p>`;

  document.title = tituloPagina("Marcas exclusivas e superesportivos");

  void carregarIndice().then(
    (indice) => {
      if (id !== renderAtual) return;
      desenhar(container, dados, indice);
    },
    (erro: unknown) => {
      if (id !== renderAtual) return;
      console.error(erro);
      container.innerHTML =
        navegacao() +
        `<h2>Não foi possível carregar</h2>` +
        `<p>Tente recarregar a página ou voltar aos ` +
        `<a href="${esc(hashRanking(null))}">rankings</a>.</p>`;
    },
  );
}
