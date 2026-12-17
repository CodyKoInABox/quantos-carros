import { baixarCsv } from "./csv";
/** Aba Municípios do ranking (#/ranking/municipios): todos os municípios, com filtros e CSV. */

import type { Dados } from "./dados";
import { carregarMetaDim } from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { carregarTipoHistorico, mesCurto } from "./historico";
import { esc } from "./html";
import { linkMapa } from "./municipio";
import { botaoCopiarLink } from "./copiar-link";
import { botaoImprimir } from "./imprimir";
import { botaoCidadeAleatoria } from "./atalhos";
import { tituloPagina } from "./titulos";
import { hashComparar } from "./comparar";
import { hashEstado, hashMunicipio } from "./rotas";
import { regiaoDaUf, regiaoPorSlug } from "./regiao-estado";
import { abasRanking } from "./ranking-municipios";
import {
  FAIXAS_POPULACAO,
  FILTROS_REGIAO_MUNICIPIOS,
  INDICADORES,
  csvRankingMunicipios,
  hashRankingMunicipios,
  infoIndicador,
  montarRankingMunicipios,
  nomeArquivoCsv,
  reconciliarRegiaoUf,
  regiaoEfetiva,
  rotuloEscopo,
} from "./ranking-municipios";
import type {
  EstadoRankingMunicipios,
  ExtrasRanking,
  LinhaRankingMunicipio,
  ResultadoRanking,
} from "./ranking-municipios";

const PASSO = 50;

/** Quantas linhas estão visíveis, por estado da URL (mantido ao voltar/avançar). */
const visiveis = new Map<string, number>();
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

function formatarValor(l: LinhaRankingMunicipio, e: EstadoRankingMunicipios) {
  const v = l.valor!;
  switch (infoIndicador(e.indicador).formato) {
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
  e: EstadoRankingMunicipios,
): Promise<ExtrasRanking & { periodo?: string }> {
  const extra = infoIndicador(e.indicador).extra;
  if (extra === "historico") {
    const historico = await carregarTipoHistorico("total");
    const meses = historico.meses;
    return {
      historico,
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

function controles(dados: Dados, e: EstadoRankingMunicipios): string {
  const regiaoUi = regiaoEfetiva(e);
  const ufsPermitidas = regiaoUi
    ? new Set(regiaoPorSlug(regiaoUi)?.ufs ?? [])
    : null;
  const ufs = Object.entries(dados.meta.ufs)
    .filter(([s]) => !ufsPermitidas || ufsPermitidas.has(s))
    .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  const rotuloTodos = regiaoUi ? "Todos da região" : "Todo o Brasil";
  const sel = (v: boolean) => (v ? " selected" : "");
  return (
    '<div class="lista-controles ranking-mun-controles">' +
    '<label>Indicador <select id="rm-indicador">' +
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
    '<label>Região <select id="rm-regiao">' +
    FILTROS_REGIAO_MUNICIPIOS.map(
      (f) =>
        '<option value="' +
        (f.slug ?? "") +
        '"' +
        sel(f.slug === regiaoUi) +
        ">" +
        esc(f.rotulo) +
        "</option>",
    ).join("") +
    "</select></label>" +
    '<label>Estado <select id="rm-uf"><option value="">' +
    esc(rotuloTodos) +
    "</option>" +
    ufs
      .map(
        ([s, n]) =>
          '<option value="' +
          s +
          '"' +
          sel(s === e.uf) +
          ">" +
          esc(n) +
          " (" +
          s +
          ")</option>",
      )
      .join("") +
    "</select></label>" +
    '<label>População <select id="rm-pop">' +
    FAIXAS_POPULACAO.map(
      (f) =>
        '<option value="' +
        f.minimo +
        '"' +
        sel(f.minimo === e.pop) +
        ">" +
        esc(f.rotulo) +
        "</option>",
    ).join("") +
    "</select></label>" +
    '<label>Ordem <select id="rm-ordem">' +
    '<option value="desc"' +
    sel(e.ordem === "desc") +
    ">Maiores primeiro</option>" +
    '<option value="asc"' +
    sel(e.ordem === "asc") +
    ">Menores primeiro</option>" +
    "</select></label>" +
    "</div>"
  );
}

function linhaHtml(
  l: LinhaRankingMunicipio,
  pos: number,
  e: EstadoRankingMunicipios,
  max: number,
): string {
  const largura = max > 0 ? Math.max(0, (l.valor! / max) * 100) : 0;
  return (
    '<tr><th scope="row"><span class="rm-pos">' +
    pos +
    '.</span> <a href="' +
    esc(hashMunicipio(l.codigo, l.nome)) +
    '">' +
    esc(l.nome) +
    "</a></th>" +
    '<td data-rotulo="UF"><a href="' +
    esc(hashEstado(l.uf)) +
    '">' +
    esc(l.uf) +
    "</a></td>" +
    '<td class="num">' +
    esc(formatarValor(l, e)) +
    "</td>" +
    (e.indicador === "total"
      ? ""
      : '<td class="num" data-rotulo="Veículos">' +
        formatarInteiro(l.total) +
        "</td>") +
    '<td class="num" data-rotulo="População">' +
    formatarInteiro(l.populacao) +
    "</td>" +
    '<td class="barra-celula"><span class="barra" style="width:' +
    largura.toFixed(1) +
    '%"></span></td></tr>'
  );
}

function tabela(
  r: ResultadoRanking,
  e: EstadoRankingMunicipios,
  n: number,
): string {
  const info = infoIndicador(e.indicador);
  const mostradas = r.linhas.slice(0, n);
  const max =
    e.ordem === "desc"
      ? (r.linhas[0]?.valor ?? 0)
      : Math.max(0, ...r.linhas.map((l) => l.valor!));
  const cab =
    '<tr><th scope="col">Município</th><th scope="col">UF</th>' +
    '<th scope="col" class="num">' +
    esc(info.coluna) +
    "</th>" +
    (e.indicador === "total"
      ? ""
      : '<th scope="col" class="num">Veículos</th>') +
    '<th scope="col" class="num">População</th><th scope="col"><span class="sr-only">Gráfico</span></th></tr>';
  if (r.linhas.length === 0)
    return "<p>Nenhum município com valor para este indicador e estes filtros.</p>";
  return (
    '<div class="tabela-rolagem"><table class="tabela tabela-cartoes rm-tabela"><thead>' +
    cab +
    "</thead><tbody>" +
    mostradas.map((l, i) => linhaHtml(l, i + 1, e, max)).join("") +
    "</tbody></table></div>"
  );
}

function acoes(r: ResultadoRanking, n: number): string {
  const total = r.linhas.length;
  const top3 = r.linhas.slice(0, 3).map((l) => l.codigo);
  const partes: string[] = [];
  if (n < total) {
    const proximo = Math.min(PASSO, total - n);
    partes.push(
      '<button type="button" class="botao-mais" data-rm-mais>Mostrar mais ' +
        proximo +
        "</button>",
    );
    if (total - n > PASSO)
      partes.push(
        '<button type="button" class="botao-mais" data-rm-todos>Mostrar todos (' +
          formatarInteiro(total) +
          ")</button>",
      );
  }
  const links: string[] = [];
  if (top3.length >= 2)
    links.push(
      '<a class="cmp-link-cidade" href="' +
        esc(hashComparar(top3)) +
        '">Comparar top 3</a>',
    );
  if (total > 0)
    links.push(
      '<button type="button" class="cmp-link-cidade rm-csv" data-rm-csv>Baixar CSV (' +
        formatarInteiro(total) +
        (total === 1 ? " município" : " municípios") +
        ")</button>",
    );
  links.push(botaoCidadeAleatoria());
  return (
    '<p class="rm-mostrando">Mostrando ' +
    formatarInteiro(Math.min(n, total)) +
    " de " +
    formatarInteiro(total) +
    " municípios</p>" +
    (partes.length
      ? '<div class="rm-acoes">' + partes.join("") + "</div>"
      : "") +
    (links.length ? '<div class="rm-acoes">' + links.join("") + "</div>" : "")
  );
}

function baixarCsvRanking(
  r: ResultadoRanking,
  e: EstadoRankingMunicipios,
): void {
  baixarCsv(nomeArquivoCsv(e), csvRankingMunicipios(r, e));
}

function notas(
  r: ResultadoRanking,
  e: EstadoRankingMunicipios,
  dados: Dados,
  periodo?: string,
): string {
  const itens: string[] = [];
  if (e.indicador === "crescimento") {
    itens.push(
      "Crescimento do total de veículos entre " +
        esc(periodo ?? "dez/2013 e o mês mais recente") +
        ".",
    );
    if (r.semValor.length)
      itens.push(
        "Fora do ranking por não ter frota em 2013: " +
          r.semValor
            .map(
              (l) =>
                '<a href="' +
                esc(hashMunicipio(l.codigo, l.nome)) +
                '">' +
                esc(l.nome) +
                " (" +
                esc(l.uf) +
                ")</a>",
            )
            .join(", ") +
          ".",
      );
  } else if (r.semValor.length) {
    itens.push(
      formatarInteiro(r.semValor.length) +
        (r.semValor.length === 1
          ? " município sem valor ficou"
          : " municípios sem valor ficaram") +
        " fora do ranking.",
    );
  }
  if (e.indicador === "eletricos")
    itens.push(
      "Elétricos e híbridos: veículos com combustível elétrico ou híbrido (inclusive híbrido plug-in e flex híbrido), como % da frota do município no arquivo de combustível da SENATRAN.",
    );
  if (e.pop === 0 && (e.indicador !== "total" || e.ordem === "asc"))
    itens.push(
      "Municípios muito pequenos podem ter valores extremos; use a faixa populacional para comparar cidades de porte parecido.",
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

export async function renderizarRankingMunicipios(
  container: HTMLElement,
  dados: Dados,
  estadoLido: EstadoRankingMunicipios,
): Promise<void> {
  const id = ++renderAtual;
  const ufOk =
    estadoLido.uf && dados.meta.ufs[estadoLido.uf] ? estadoLido.uf : null;
  const regiaoOk =
    estadoLido.regiao && regiaoPorSlug(estadoLido.regiao)
      ? estadoLido.regiao
      : null;
  const e: EstadoRankingMunicipios = {
    ...estadoLido,
    ...reconciliarRegiaoUf(regiaoOk, ufOk),
  };
  const voltar =
    '<p><a href="' +
    esc(linkMapa()) +
    '" data-voltar>← Voltar ao mapa</a> · ' +
    botaoCopiarLink() +
    " · " +
    botaoImprimir() +
    "</p>";
  const chave = hashRankingMunicipios(e);
  // Troca só de filtro dentro da aba: mantém a rolagem e o foco no controle alterado.
  const mesmaAba = container.dataset.rmAba === "1";
  const focoId = mesmaAba
    ? ((document.activeElement as HTMLElement | null)?.id ?? "")
    : "";
  const rolagem = window.scrollY;
  container.innerHTML =
    voltar +
    abasRanking("municipios", e.uf) +
    '<p class="carregando-mm" aria-busy="true">Carregando ranking…</p>';
  container.dataset.rmAba = "1";
  try {
    const extras = await carregarExtras(e);
    // O usuário pode ter saído da aba enquanto os dados carregavam.
    if (id !== renderAtual || container.dataset.rmAba !== "1") return;
    const r = montarRankingMunicipios(dados, e, extras);
    let n = visiveis.get(chave) ?? PASSO;
    const lugar = rotuloEscopo(e, dados.meta.ufs);
    const desenharTabela = () => {
      const alvo = container.querySelector<HTMLElement>("[data-rm-resultado]")!;
      alvo.innerHTML = tabela(r, e, n) + acoes(r, n);
      alvo
        .querySelector("[data-rm-mais]")
        ?.addEventListener("click", () => ampliar(n + PASSO));
      alvo
        .querySelector("[data-rm-todos]")
        ?.addEventListener("click", () => ampliar(r.linhas.length));
      alvo
        .querySelector("[data-rm-csv]")
        ?.addEventListener("click", () => baixarCsvRanking(r, e));
    };
    const ampliar = (novo: number) => {
      n = novo;
      visiveis.set(chave, n);
      desenharTabela();
    };
    container.innerHTML =
      voltar +
      abasRanking("municipios", e.uf) +
      '<header class="municipio-cabecalho"><h2 class="municipio-titulo">Ranking de municípios – ' +
      esc(lugar) +
      "</h2>" +
      '<p class="municipio-sub">' +
      esc(infoIndicador(e.indicador).rotulo) +
      " · " +
      (e.ordem === "asc" ? "menores primeiro" : "maiores primeiro") +
      "</p></header>" +
      controles(dados, e) +
      "<div data-rm-resultado></div>" +
      notas(r, e, dados, extras.periodo);
    desenharTabela();

    const mudar = (parcial: Partial<EstadoRankingMunicipios>) => {
      const proximo = { ...e, ...parcial };
      window.location.hash = hashRankingMunicipios({
        ...proximo,
        ...reconciliarRegiaoUf(proximo.regiao, proximo.uf),
      });
    };
    const ligarSelect = (
      sel: string,
      ler: (v: string) => Partial<EstadoRankingMunicipios>,
    ) =>
      container
        .querySelector<HTMLSelectElement>(sel)
        ?.addEventListener("change", (ev) =>
          mudar(ler((ev.target as HTMLSelectElement).value)),
        );
    ligarSelect("#rm-indicador", (v) => ({
      indicador: v as EstadoRankingMunicipios["indicador"],
    }));
    ligarSelect("#rm-regiao", (v) => {
      const regiao = v || null;
      let uf = e.uf;
      if (regiao && uf) {
        const r = regiaoPorSlug(regiao);
        if (r && !r.ufs.includes(uf)) uf = null;
      }
      if (!regiao) {
        // "Todas as regiões": mantém a UF se houver.
        return { regiao: null, uf };
      }
      // Região explícita: se a UF ainda cabe, a URL fica só com uf (canônica).
      return reconciliarRegiaoUf(regiao, uf);
    });
    ligarSelect("#rm-uf", (v) => {
      const uf = v || null;
      if (uf) return { uf, regiao: null };
      // Voltar a "Todos da região" / "Todo o Brasil": preserva a região
      // que o select mostrava (explícita ou derivada da UF anterior).
      const regiao =
        e.regiao ?? (e.uf ? (regiaoDaUf(e.uf)?.slug ?? null) : null);
      return { uf: null, regiao };
    });
    ligarSelect("#rm-pop", (v) => ({ pop: Number(v) || 0 }));
    ligarSelect("#rm-ordem", (v) => ({ ordem: v === "asc" ? "asc" : "desc" }));

    document.title = tituloPagina("Ranking de municípios", lugar);
    if (mesmaAba) {
      window.scrollTo(0, rolagem);
      if (focoId) container.querySelector<HTMLElement>("#" + focoId)?.focus();
    } else window.scrollTo(0, 0);
  } catch (erro) {
    console.error(erro);
    if (id === renderAtual)
      container.innerHTML =
        voltar +
        abasRanking("municipios", e.uf) +
        "<p>Não foi possível carregar o ranking. Tente recarregar a página.</p>";
  }
}
