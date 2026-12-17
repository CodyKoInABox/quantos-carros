/** Aba Estados do ranking (#/ranking/estados): os 27 UFs, com filtros e CSV. */

import { baixarCsv } from "./csv";
import type { Dados } from "./dados";
import { carregarMetaDim } from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { carregarNacionalHistorico, mesCurto } from "./historico";
import { esc } from "./html";
import { linkMapa } from "./municipio";
import { botaoCopiarLink } from "./copiar-link";
import { botaoImprimir } from "./imprimir";
import { tituloPagina } from "./titulos";
import { hashCompararEstados } from "./comparar-mm-rotas";
import { hashEstado, hashRegiao } from "./rotas";
import { linkMapaFoco } from "./foco-mapa";
import { abasRanking } from "./ranking-municipios";
import { regiaoPorSlug } from "./regiao-estado";
import {
  FILTROS_REGIAO,
  INDICADORES,
  csvRankingEstados,
  hashRankingEstados,
  infoIndicadorEstados,
  montarRankingEstados,
  nomeArquivoCsvEstados,
} from "./ranking-estados";
import type {
  EstadoRankingEstados,
  ExtrasRankingEstados,
  LinhaRankingEstado,
  ResultadoRankingEstados,
} from "./ranking-estados";

let renderAtual = 0;

const pct2 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

function formatarValor(l: LinhaRankingEstado, e: EstadoRankingEstados) {
  const v = l.valor!;
  switch (infoIndicadorEstados(e.indicador).formato) {
    case "inteiro":
      return formatarInteiro(v);
    case "por-mil":
      return formatarPorMil(v);
    case "pct":
      return pct2.format(v) + "%";
    case "pct-variacao":
      return pct1.format(v) + "%";
  }
}

async function carregarExtras(
  e: EstadoRankingEstados,
): Promise<ExtrasRankingEstados & { periodo?: string }> {
  const extra = infoIndicadorEstados(e.indicador).extra;
  if (extra === "historico") {
    const nacional = await carregarNacionalHistorico();
    const meses = nacional.meses;
    return {
      nacional,
      periodo:
        mesCurto(meses[0] ?? "") +
        " → " +
        mesCurto(meses[meses.length - 1] ?? ""),
    };
  }
  if (extra === "combustivel") {
    const [meta, mapa] = await Promise.all([
      carregarMetaDim(),
      carregarMapaDim("combustivel"),
    ]);
    const categorias = (meta.dimensoes.combustivel?.categorias ?? []).map(
      (c) => c.slug,
    );
    return { combustivel: { mapa, categorias } };
  }
  return {};
}

function controles(e: EstadoRankingEstados): string {
  const sel = (v: boolean) => (v ? " selected" : "");
  return (
    '<div class="lista-controles ranking-mun-controles">' +
    '<label>Indicador <select id="re-indicador">' +
    INDICADORES.map(
      (i) =>
        '<option value="' +
        i.chave +
        '"' +
        sel(i.chave === e.indicador) +
        ">" +
        esc(i.rotulo) +
        "</option>",
    ).join("") +
    "</select></label>" +
    '<label>Região <select id="re-regiao">' +
    FILTROS_REGIAO.map(
      (f) =>
        '<option value="' +
        (f.slug ?? "") +
        '"' +
        sel(f.slug === e.regiao) +
        ">" +
        esc(f.rotulo) +
        "</option>",
    ).join("") +
    "</select></label>" +
    '<label>Ordem <select id="re-ordem">' +
    '<option value="desc"' +
    sel(e.ordem === "desc") +
    ">Maior → menor</option>" +
    '<option value="asc"' +
    sel(e.ordem === "asc") +
    ">Menor → maior</option>" +
    "</select></label>" +
    "</div>"
  );
}

function linhaHtml(
  l: LinhaRankingEstado,
  pos: number,
  e: EstadoRankingEstados,
  max: number,
): string {
  const largura = max > 0 ? Math.max(0, (l.valor! / max) * 100) : 0;
  const regiao =
    l.regiaoSlug && l.regiao
      ? '<a href="' +
        esc(hashRegiao(l.regiaoSlug)) +
        '">' +
        esc(l.regiao) +
        "</a>"
      : esc(l.regiao || "–");
  return (
    '<tr><th scope="row"><span class="rm-pos">' +
    pos +
    '.</span> <a href="' +
    esc(hashEstado(l.uf)) +
    '">' +
    esc(l.nome) +
    '</a> <span class="busca-uf">' +
    esc(l.uf) +
    '</span> <span class="re-regiao">· ' +
    regiao +
    "</span></th>" +
    '<td class="num">' +
    esc(formatarValor(l, e)) +
    "</td>" +
    '<td class="barra-celula"><span class="barra" style="width:' +
    largura.toFixed(1) +
    '%"></span></td>' +
    '<td class="num" data-rotulo="% do Brasil">' +
    (l.pctBrasil === null ? "–" : pct2.format(l.pctBrasil) + "%") +
    "</td>" +
    '<td class="num" data-rotulo="População">' +
    formatarInteiro(l.populacao) +
    "</td>" +
    '<td class="num" data-rotulo="Municípios">' +
    formatarInteiro(l.municipios) +
    "</td>" +
    '<td class="mapa-celula" data-rotulo="Mapa"><a href="' +
    esc(linkMapaFoco({ tipo: "uf", uf: l.uf })) +
    '">Mapa</a></td></tr>'
  );
}

function tabela(r: ResultadoRankingEstados, e: EstadoRankingEstados): string {
  const info = infoIndicadorEstados(e.indicador);
  const max =
    e.ordem === "desc"
      ? (r.linhas[0]?.valor ?? 0)
      : Math.max(0, ...r.linhas.map((l) => l.valor!));
  const cab =
    '<tr><th scope="col">Estado</th>' +
    '<th scope="col" class="num">' +
    esc(info.coluna) +
    "</th>" +
    '<th scope="col"><span class="sr-only">Gráfico</span></th>' +
    '<th scope="col" class="num">% do Brasil</th>' +
    '<th scope="col" class="num">População</th>' +
    '<th scope="col" class="num">Municípios</th>' +
    '<th scope="col">Mapa</th></tr>';
  if (r.linhas.length === 0)
    return "<p>Nenhum estado com valor para este indicador e estes filtros.</p>";
  return (
    '<div class="tabela-rolagem"><table class="tabela tabela-cartoes rm-tabela re-tabela"><thead>' +
    cab +
    "</thead><tbody>" +
    r.linhas.map((l, i) => linhaHtml(l, i + 1, e, max)).join("") +
    "</tbody></table></div>"
  );
}

function acoes(r: ResultadoRankingEstados): string {
  const total = r.linhas.length;
  const top3 = r.linhas.slice(0, 3).map((l) => l.uf);
  const links: string[] = [];
  if (top3.length >= 2)
    links.push(
      '<a class="cmp-link-cidade" href="' +
        esc(hashCompararEstados(top3)) +
        '">Comparar top 3</a>',
    );
  links.push(botaoCopiarLink());
  if (total > 0)
    links.push(
      '<button type="button" class="cmp-link-cidade rm-csv" data-re-csv>Baixar CSV (' +
        formatarInteiro(total) +
        (total === 1 ? " estado" : " estados") +
        ")</button>",
    );
  links.push(botaoImprimir());
  return (
    '<p class="rm-mostrando">' +
    formatarInteiro(total) +
    (total === 1 ? " estado" : " estados") +
    "</p>" +
    '<div class="rm-acoes acoes-pagina">' +
    links.join("") +
    "</div>"
  );
}

function baixarCsvRanking(
  r: ResultadoRankingEstados,
  e: EstadoRankingEstados,
): void {
  baixarCsv(nomeArquivoCsvEstados(e), csvRankingEstados(r, e));
}

function notas(
  r: ResultadoRankingEstados,
  e: EstadoRankingEstados,
  dados: Dados,
  periodo?: string,
): string {
  const itens: string[] = [];
  if (e.indicador === "crescimento") {
    itens.push(
      "Crescimento do total de veículos entre " +
        esc(periodo ?? "dez/2013 e o mês mais recente") +
        ", a partir da série histórica nacional por UF.",
    );
  }
  if (e.indicador === "eletricos")
    itens.push(
      "Elétricos e híbridos: veículos com combustível elétrico ou híbrido (inclusive híbrido plug-in e flex híbrido), agregados por UF a partir do arquivo de combustível da SENATRAN.",
    );
  if (r.semValor.length)
    itens.push(
      formatarInteiro(r.semValor.length) +
        (r.semValor.length === 1
          ? " estado sem valor ficou"
          : " estados sem valor ficaram") +
        " fora do ranking.",
    );
  itens.push(
    "Frota: SENATRAN, " +
      esc(formatarMes(dados.meta.mes_referencia)) +
      ". População: " +
      esc(dados.meta.populacao.fonte) +
      ", " +
      dados.meta.populacao.ano +
      ".",
  );
  return (
    '<ul class="nota rm-notas">' +
    itens.map((i) => "<li>" + i + "</li>").join("") +
    "</ul>"
  );
}

export async function renderizarRankingEstados(
  container: HTMLElement,
  dados: Dados,
  estadoLido: EstadoRankingEstados,
): Promise<void> {
  const id = ++renderAtual;
  const regiaoOk =
    estadoLido.regiao && regiaoPorSlug(estadoLido.regiao)
      ? estadoLido.regiao
      : null;
  const e: EstadoRankingEstados = { ...estadoLido, regiao: regiaoOk };
  const voltar =
    '<p><a href="' +
    esc(linkMapa()) +
    '" data-voltar>← Voltar ao mapa</a> · ' +
    botaoCopiarLink() +
    " · " +
    botaoImprimir() +
    "</p>";
  const mesmaAba = container.dataset.reAba === "1";
  const focoId = mesmaAba
    ? ((document.activeElement as HTMLElement | null)?.id ?? "")
    : "";
  const rolagem = window.scrollY;
  container.innerHTML =
    voltar +
    abasRanking("estados", null) +
    '<p class="carregando-mm" aria-busy="true">Carregando ranking…</p>';
  container.dataset.reAba = "1";
  try {
    const extras = await carregarExtras(e);
    if (id !== renderAtual || container.dataset.reAba !== "1") return;
    const r = montarRankingEstados(dados, e, extras);
    const lugar = e.regiao
      ? (regiaoPorSlug(e.regiao)?.nome ?? e.regiao)
      : "Brasil";
    container.innerHTML =
      voltar +
      abasRanking("estados", null) +
      '<header class="municipio-cabecalho"><h2 class="municipio-titulo">Ranking de estados – ' +
      esc(lugar) +
      "</h2>" +
      '<p class="municipio-sub">' +
      esc(infoIndicadorEstados(e.indicador).rotulo) +
      " · " +
      (e.ordem === "asc" ? "menor → maior" : "maior → menor") +
      "</p></header>" +
      controles(e) +
      acoes(r) +
      "<div data-re-resultado>" +
      tabela(r, e) +
      "</div>" +
      notas(r, e, dados, extras.periodo);
    container
      .querySelector("[data-re-csv]")
      ?.addEventListener("click", () => baixarCsvRanking(r, e));

    const mudar = (parcial: Partial<EstadoRankingEstados>) => {
      window.location.hash = hashRankingEstados({ ...e, ...parcial });
    };
    const ligarSelect = (
      sel: string,
      ler: (v: string) => Partial<EstadoRankingEstados>,
    ) =>
      container
        .querySelector<HTMLSelectElement>(sel)
        ?.addEventListener("change", (ev) =>
          mudar(ler((ev.target as HTMLSelectElement).value)),
        );
    ligarSelect("#re-indicador", (v) => ({
      indicador: v as EstadoRankingEstados["indicador"],
    }));
    ligarSelect("#re-regiao", (v) => ({ regiao: v || null }));
    ligarSelect("#re-ordem", (v) => ({ ordem: v === "asc" ? "asc" : "desc" }));

    document.title = tituloPagina("Ranking de estados", lugar);
    if (mesmaAba) {
      window.scrollTo(0, rolagem);
      if (focoId) container.querySelector<HTMLElement>("#" + focoId)?.focus();
    } else window.scrollTo(0, 0);
  } catch (erro) {
    console.error(erro);
    if (id === renderAtual)
      container.innerHTML =
        voltar +
        abasRanking("estados", null) +
        "<p>Não foi possível carregar o ranking. Tente recarregar a página.</p>";
  }
}
