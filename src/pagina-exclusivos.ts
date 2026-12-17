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
  ESTADO_EXCLUSIVOS_PADRAO,
  LIMIAR_RARIDADE,
  chipsCategoriaExclusivos,
  filtrarOrdenarExclusivos,
  hashExclusivosEstado,
  lerEstadoExclusivos,
  linkCompararTopExclusivos,
  montarExclusivos,
  type EstadoExclusivos,
  type ExclusivosMontados,
  type GrupoExclusivos,
  type MarcaExclusiva,
  type OrdemExclusivos,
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

function atalhoComparar(m: ExclusivosMontados): string {
  const href = linkCompararTopExclusivos(m.marcas);
  if (!href) return "";
  const n = Math.min(3, m.marcas.length);
  const rotulo = n === 2 ? "Comparar top 2" : "Comparar top 3";
  return (
    `<p class="exc-atalhos rm-acoes">` +
    `<a class="preset-chip" href="${esc(href)}">${esc(rotulo)}</a>` +
    `</p>`
  );
}

function chipsFiltro(estado: EstadoExclusivos): string {
  return (
    '<div class="rm-presets exc-filtros" role="group" aria-label="Filtrar por categoria">' +
    chipsCategoriaExclusivos(estado)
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

function controles(estado: EstadoExclusivos, qtdRaras: number): string {
  const sel = (v: OrdemExclusivos) => (estado.ordem === v ? " selected" : "");
  const contagem = qtdRaras > 0 ? ` (${formatarInteiro(qtdRaras)})` : "";
  return (
    `<div class="lista-controles ranking-mun-controles exc-controles">` +
    `<input type="search" id="exc-busca" placeholder="Buscar marca, modelo ou origem…" ` +
    `aria-label="Buscar marca, modelo ou origem" autocomplete="off" value="${esc(estado.busca)}" />` +
    `<label>Ordem <select id="exc-ordem" aria-label="Ordenar marcas">` +
    `<option value="frota"${sel("frota")}>Maior frota</option>` +
    `<option value="raras"${sel("raras")}>Mais raras primeiro</option>` +
    `<option value="nome"${sel("nome")}>A–Z</option>` +
    `</select></label>` +
    `<label class="rm-favoritas"><input type="checkbox" id="exc-raras"` +
    (estado.raras ? " checked" : "") +
    ` /> Só raridades (&lt; ${LIMIAR_RARIDADE})${esc(contagem)}</label>` +
    `</div>`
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

function filtroAtivo(estado: EstadoExclusivos): boolean {
  return estado.raras || estado.busca.trim() !== "";
}

function vazioFiltrado(): string {
  return (
    `<p class="rm-vazio">Nenhuma marca corresponde a estes filtros. ` +
    `<button type="button" class="filtro-limpar" data-exc-limpar>Limpar filtros</button></p>`
  );
}

function gradeFiltrada(m: ExclusivosMontados): string {
  if (!m.marcas.length) return "";
  const max = Math.max(...m.marcas.map((x) => x.total));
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

function corpo(m: ExclusivosMontados, estado: EstadoExclusivos): string {
  if (!m.marcas.length) {
    if (filtroAtivo(estado)) return vazioFiltrado();
    return m.categoria === "todas"
      ? `<p class="nota">Nenhuma marca exclusiva encontrada no índice.</p>`
      : `<p class="nota">Nenhuma marca desta categoria no índice atual.</p>`;
  }
  if (m.categoria === "todas") return m.grupos.map(gradeGrupo).join("");
  return gradeFiltrada(m);
}

function blocoDinamico(
  m: ExclusivosMontados,
  estado: EstadoExclusivos,
): string {
  return (
    faixaResumo(m) +
    atalhoComparar(m) +
    chipsComparativos(m) +
    `<div data-exc-corpo>${corpo(m, estado)}</div>`
  );
}

function sincronizarUrl(estado: EstadoExclusivos): void {
  const novo = hashExclusivosEstado(estado);
  if (novo === window.location.hash) return;
  history.replaceState(null, "", novo);
}

function desenhar(
  container: HTMLElement,
  dados: Dados,
  indice: IndiceMM,
): void {
  const estado = lerEstadoExclusivos(window.location.hash);
  const base = montarExclusivos(indice, estado.categoria);
  const m = filtrarOrdenarExclusivos(base, estado);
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
    chipsFiltro(estado) +
    controles(estado, base.resumo.raridades.length) +
    `<div data-exc-dinamico>${blocoDinamico(m, estado)}</div>` +
    `<p class="nota exc-rodape">Curadoria editorial cruzada com totais reais do índice de marcas e modelos. ` +
    `<a href="${HASH_EXCLUSIVOS}">Ver todas as categorias</a> · ` +
    `<a href="${esc(hashRanking(null))}">Rankings</a>.</p>`;

  document.title = tituloPagina(titulo);

  const atualizar = (proximo: EstadoExclusivos, focarBusca = false) => {
    sincronizarUrl(proximo);
    const filtrado = filtrarOrdenarExclusivos(base, proximo);
    const cartaoNovo = prepararCartaoExclusivos(filtrado, mesFmt);
    if (cartaoNovo) atualizarCacheCartaoExclusivos({ dados: cartaoNovo });
    else limparCacheCartaoExclusivos();

    const chips = container.querySelector(".exc-filtros");
    if (chips) chips.outerHTML = chipsFiltro(proximo);

    const din = container.querySelector<HTMLElement>("[data-exc-dinamico]");
    if (din) din.innerHTML = blocoDinamico(filtrado, proximo);

    ligarLimpar();
    if (focarBusca)
      container.querySelector<HTMLInputElement>("#exc-busca")?.focus();
  };

  const estadoAtual = (): EstadoExclusivos =>
    lerEstadoExclusivos(window.location.hash);

  const ligarLimpar = () => {
    container
      .querySelector("[data-exc-limpar]")
      ?.addEventListener("click", () => {
        const limpo: EstadoExclusivos = {
          ...ESTADO_EXCLUSIVOS_PADRAO,
          categoria: estadoAtual().categoria,
        };
        const busca = container.querySelector<HTMLInputElement>("#exc-busca");
        if (busca) busca.value = "";
        const ordem = container.querySelector<HTMLSelectElement>("#exc-ordem");
        if (ordem) ordem.value = "frota";
        const raras = container.querySelector<HTMLInputElement>("#exc-raras");
        if (raras) raras.checked = false;
        atualizar(limpo, true);
      });
  };

  container
    .querySelector<HTMLInputElement>("#exc-busca")
    ?.addEventListener("input", (ev) => {
      const busca = (ev.target as HTMLInputElement).value;
      atualizar({ ...estadoAtual(), busca });
    });
  container
    .querySelector<HTMLSelectElement>("#exc-ordem")
    ?.addEventListener("change", (ev) => {
      const v = (ev.target as HTMLSelectElement).value;
      const ordem: OrdemExclusivos =
        v === "raras" || v === "nome" ? v : "frota";
      atualizar({ ...estadoAtual(), ordem });
    });
  container
    .querySelector<HTMLInputElement>("#exc-raras")
    ?.addEventListener("change", (ev) => {
      atualizar({
        ...estadoAtual(),
        raras: (ev.target as HTMLInputElement).checked,
      });
    });
  ligarLimpar();
}

export function renderizarExclusivos(
  container: HTMLElement,
  dados: Dados,
): void {
  const id = ++renderAtual;
  const estado = lerEstadoExclusivos(window.location.hash);

  container.innerHTML =
    navegacao() +
    `<header class="municipio-cabecalho">` +
    `<h2 class="municipio-titulo">Marcas exclusivas e superesportivos</h2>` +
    `<p class="municipio-sub">Carregando marcas exclusivas…</p></header>` +
    chipsFiltro(estado) +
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
