import { baixarCsv } from "./csv";
/** Aba Municípios do ranking (#/ranking/municipios): todos os municípios, com filtros e CSV. */

import "./ranking-porte.css";

import {
  htmlFaixaFiltrosRanking,
  htmlLimparFiltrosRankingSeAtivo,
  limparFiltrosRankingMunicipiosPreservandoTipo,
  temFiltrosRankingMunicipiosAtivos,
} from "./filtros-ranking-moderno";
import {
  botaoExportarCsvRanking,
  csvRankingMunicipios,
  nomeArquivoCsv,
} from "./ranking-csv";
import type { Dados } from "./dados";
import { carregarMetaDim } from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import { lerFavoritos } from "./favoritos";
import {
  classesLinhaDestaqueRanking,
  htmlBadgeDestaqueRanking,
  htmlFaixaMinhaCidadeRanking,
  lerContextoDestaqueRanking,
  ligarReatividadeDestaqueRanking,
  linhaMinhaCidadeNoUniverso,
  type ContextoDestaqueRanking,
} from "./ranking-destaque";
import {
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPct,
  formatarPorMil,
} from "./format";
import { carregarTipoHistorico, mesCurto } from "./historico";
import { mostrarErroRede } from "./erro-rede";
import { esc } from "./html";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoRanking } from "./copiar-resumo-paginas";
import type { ItemResumoRanking } from "./copiar-resumo-paginas";
import { botaoImprimir } from "./imprimir";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import {
  atualizarCacheCartaoRanking,
  limparCacheCartaoRanking,
  montarDadosCartaoRankingMunicipios,
} from "./cartao-ranking-dados";
import { renderizarSkeletonPagina } from "./skeleton";
import { tituloDocumentRankingTerritorio } from "./seo-meta";
import { hashEstado, hashMunicipio } from "./rotas";
import { regiaoDaUf, regiaoPorSlug } from "./regiao-estado";
import { lerEstadoRankingMunicipios } from "./ranking-municipios";
import {
  abasRanking,
  htmlBarraRanking,
  htmlMaisAcoesRanking,
  htmlOrientacaoRankingTerritorio,
  htmlPainelFiltrosRanking,
  htmlTopoRanking,
  ligarMaisAcoesNaPagina,
} from "./ranking-chrome";
import {
  FAIXAS_POPULACAO,
  ORDENS_RANKING_MUNICIPIOS,
  PRESETS_RANKING_MUNICIPIOS,
  aoMudarIndicador,
  aoMudarTipo,
  aplicarPresetRankingMunicipios,
  atalhoCompararTopMunicipiosRanking,
  botaoCidadeAleatoriaRanking,
  botaoSortearDueloMunicipiosRanking,
  criterioOrientacaoMunicipios,
  direcaoInicialOrdemMunicipios,
  ehColunaOrdemMunicipios,
  filtrarLinhasRanking,
  hashRankingMunicipios,
  htmlNomeMunicipioRanking,
  sincronizarUrlRankingMunicipios,
  indicadoresParaTipo,
  infoIndicador,
  infoIndicadorEstado,
  montarRankingMunicipios,
  normalizarOrdemMunicipios,
  ORDEM_MUNICIPIOS_PADRAO,
  presetRankingMunicipiosAtivo,
  proximaOrdemMunicipios,
  reconciliarRegiaoUf,
  reconciliarTipoIndicador,
  regiaoEfetiva,
  resumirLinhasRanking,
  rotuloEscopo,
  rotuloTipo,
  sortearDueloMunicipiosRanking,
  sortearMunicipioRanking,
  textoContagemRankingMunicipios,
} from "./ranking-municipios";
import type {
  ColunaOrdemMunicipios,
  EstadoOrdemMunicipios,
  EstadoRankingMunicipios,
  ExtrasRanking,
  IndicadorMunicipios,
  LinhaRankingMunicipio,
  PorteMunicipio,
  ResultadoRanking,
} from "./ranking-municipios";
import { htmlSelectPorteRanking, rotuloPorte } from "./ranking-porte";
import {
  buscaMapaDoRankingMunicipios,
  htmlVerNoMapa,
  ponteMapaDoRankingMunicipios,
} from "./ponte-mapa";
import { CLASSE_VER_NO_MAPA_RANKING } from "./ranking-para-mapa";
import { ordenarTipos } from "./selecao";
import type { Tipo } from "./selecao";
import {
  atalhoRankingAtivo,
  hashPesquisaDoRankingMunicipios,
  htmlAcoesRapidasRanking,
  htmlCelulaValorComBarra,
  htmlChipsRankingPopulares,
  larguraBarraRanking,
} from "./comparar-ranking-ux";
import {
  filtrarLinhasRankingRapido,
  filtroRankingRapidoAtivo,
  htmlCampoBuscaRanking,
  htmlChipsGrandeRegiao,
  htmlVazioFiltroRanking,
  normalizarSlugGrandeRegiao,
} from "./ranking-filtro";

const PASSO = 50;

/** Quantas linhas estão visíveis, por estado da URL (mantido ao voltar/avançar). */
const visiveis = new Map<string, number>();
/**
 * Busca espelha `?q=` da URL; "Só favoritas" continua só local e sobrevive à
 * troca de indicador na mesma aba.
 */
let consultaLocal = "";
let somenteFavoritasLocal = false;
let renderAtual = 0;
/** Listeners de Minha cidade / favoritos do render ativo. */
let desligarDestaqueAtual: (() => void) | null = null;

/** Variação com sinal tipográfico (+/−); não aplica piso de participação. */
const pctVariacao = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/** Plural minúsculo do tipo para a faixa de resumo (ex.: "motocicletas"). */
function nomeTipoResumo(tipo: string, tipos: readonly Tipo[]): string {
  if (tipo === "TOTAL") return "veículos";
  const base = rotuloTipo(tipo, tipos).toLowerCase();
  if (base.endsWith("ão")) return base.slice(0, -2) + "ões";
  if (base.endsWith("óvel")) return base.slice(0, -4) + "óveis";
  if (base.endsWith("l")) return base.slice(0, -1) + "is";
  if (base.endsWith("s") || base.endsWith("x")) return base;
  return base + "s";
}

/** Formata o valor do indicador (participação via `formatarPct`; variação com sinal). */
export function formatarValor(
  l: LinhaRankingMunicipio,
  e: EstadoRankingMunicipios,
  tipos: readonly Tipo[] = [],
) {
  const v = l.valor!;
  switch (infoIndicadorEstado(e, tipos).formato) {
    case "inteiro":
      return formatarInteiro(v);
    case "por-mil":
      return formatarPorMil(v);
    case "pct":
      return formatarPct(v, 2);
    case "pct-variacao":
      return pctVariacao.format(v) + "%";
    case "anos":
      return formatarDecimal(v) + " anos";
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

/** Faixa de chips de preset acima da barra de filtros. */
function faixaPresets(e: EstadoRankingMunicipios): string {
  const ativo = presetRankingMunicipiosAtivo(e);
  return (
    '<div class="rm-presets" role="group" aria-label="Atalhos de ranking">' +
    PRESETS_RANKING_MUNICIPIOS.map((p) => {
      const href = hashRankingMunicipios(aplicarPresetRankingMunicipios(e, p));
      const ligado = p.id === ativo;
      return (
        '<a class="preset-chip' +
        (ligado ? " ativo" : "") +
        '" href="' +
        esc(href) +
        '"' +
        (ligado ? ' aria-current="true"' : ' aria-current="false"') +
        ">" +
        esc(p.rotulo) +
        "</a>"
      );
    }).join("") +
    "</div>"
  );
}

function faixaPopularesEAcoes(e: EstadoRankingMunicipios): string {
  const mapa = window.location.pathname + buscaMapaDoRankingMunicipios(e);
  return (
    htmlChipsRankingPopulares(
      { uf: e.uf, regiao: e.regiao },
      atalhoRankingAtivo(e),
    ) + htmlAcoesRapidasRanking(hashPesquisaDoRankingMunicipios(e), mapa)
  );
}

/** Conta filtros secundários ativos (badge do painel Filtros). */
function contarFiltrosAtivosMunicipios(e: EstadoRankingMunicipios): number {
  const ordem = normalizarOrdemMunicipios(e.ordem);
  let n = 0;
  if (e.tipo !== "TOTAL") n++;
  if (e.indicador !== "total") n++;
  if (e.uf || e.regiao) n++;
  if (e.porte !== "") n++;
  if (e.pop > 0) n++;
  if (
    ordem.coluna !== ORDEM_MUNICIPIOS_PADRAO.coluna ||
    ordem.crescente !== ORDEM_MUNICIPIOS_PADRAO.crescente
  )
    n++;
  if (somenteFavoritasLocal) n++;
  return n;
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
  const tipos = ordenarTipos(dados.meta.tipos);
  const indicadores = indicadoresParaTipo(e.tipo, tipos);
  const favs = lerFavoritos();
  // Sem favoritas: desliga o toggle para não filtrar "no vazio" na próxima visita.
  if (favs.length === 0) somenteFavoritasLocal = false;
  const sel = (v: boolean) => (v ? " selected" : "");
  // Com UF na URL, nenhum chip de região fica ativo (UF prevalece).
  const chipRegiao = e.uf ? null : e.regiao;
  const ativos = contarFiltrosAtivosMunicipios(e);
  const corpoFiltros =
    faixaPopularesEAcoes(e) +
    faixaPresets(e) +
    htmlFaixaFiltrosRanking({
      chipsHtml: htmlChipsGrandeRegiao({
        ativo: chipRegiao,
        dataPrefixo: "rm",
        ariaLabel: "Filtrar ranking de municípios por Grande Região",
      }),
    }) +
    '<div class="lista-controles ranking-mun-controles rm-filtros-grade frm-grade-filtros">' +
    '<label>Tipo de veículo <select id="rm-tipo" aria-label="Tipo de veículo">' +
    tipos
      .map(
        (t) =>
          '<option value="' +
          esc(t.coluna) +
          '"' +
          sel(t.coluna === e.tipo) +
          ">" +
          esc(t.rotulo) +
          "</option>",
      )
      .join("") +
    "</select></label>" +
    '<label>Indicador <select id="rm-indicador">' +
    indicadores
      .map(
        (i) =>
          '<option value="' +
          i.chave +
          '"' +
          sel(i.chave === e.indicador) +
          ">" +
          esc(i.rotulo) +
          "</option>",
      )
      .join("") +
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
    htmlSelectPorteRanking({ id: "rm-porte", valor: e.porte }) +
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
    '<label class="controle br-ordem-seletor rm-ordem-seletor"><span>Ordenar por</span>' +
    '<select id="rm-ordem" aria-label="Ordenar municípios">' +
    opcoesOrdemMunicipios(e, tipos) +
    "</select></label>" +
    (favs.length > 0
      ? '<label class="rm-favoritas"><input type="checkbox" id="rm-favoritas"' +
        (somenteFavoritasLocal ? " checked" : "") +
        " /> Só favoritas (" +
        formatarInteiro(favs.length) +
        ")</label>"
      : "") +
    "</div>";
  return htmlBarraRanking({
    abasHtml: abasRanking("municipios", e.uf, criterioOrientacaoMunicipios(e)),
    buscaHtml: htmlCampoBuscaRanking({
      id: "rm-busca",
      dataPrefixo: "rm",
      valor: consultaLocal,
      placeholder: "Filtrar município ou UF...",
      ariaLabel: "Filtrar município ou UF",
    }),
    filtrosHtml: htmlPainelFiltrosRanking({
      ativos,
      corpo: corpoFiltros,
      // Fechado por padrão: badge + chips/resumo fora do popover; URL com
      // ?indicador=/tipo=/uf=/regiao= não deve abrir o painel sozinho.
      aberto: false,
    }),
  });
}

function maisAcoesMunicipios(): string {
  return htmlMaisAcoesRanking({
    itensHtml:
      botaoCopiarLink() +
      botaoCopiarResumo() +
      botaoBaixarCartao() +
      botaoExportarCsvRanking({
        dataAttr: "data-rm-csv",
        desabilitado: true,
        ariaLabel:
          "Exportar CSV da lista de municípios (filtro e ordenação ativos)",
      }) +
      botaoImprimir(),
  });
}

/** Colunas disponíveis no seletor (oculta "Veículos" quando já é o indicador). */
function colunasOrdemDisponiveis(
  e: EstadoRankingMunicipios,
): readonly ColunaOrdemMunicipios[] {
  if (e.indicador === "total") {
    return ORDENS_RANKING_MUNICIPIOS.map((o) => o.valor).filter(
      (c) => c !== "total",
    );
  }
  return ORDENS_RANKING_MUNICIPIOS.map((o) => o.valor);
}

function opcoesOrdemMunicipios(
  e: EstadoRankingMunicipios,
  tipos: readonly Tipo[],
): string {
  const ordem = normalizarOrdemMunicipios(e.ordem);
  return colunasOrdemDisponiveis(e)
    .map((c) => {
      const base = ORDENS_RANKING_MUNICIPIOS.find((o) => o.valor === c)!;
      const rotulo =
        c === "valor" ? infoIndicadorEstado(e, tipos).coluna : base.rotulo;
      return (
        '<option value="' +
        c +
        '"' +
        (c === ordem.coluna ? " selected" : "") +
        ">" +
        esc(rotulo) +
        "</option>"
      );
    })
    .join("");
}

function botaoOrdemMunicipios(
  coluna: ColunaOrdemMunicipios,
  atual: EstadoOrdemMunicipios,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === atual.coluna;
  const aria = ativo ? (atual.crescente ? "ascending" : "descending") : "none";
  return (
    '<th scope="col"' +
    (numerico ? ' class="num"' : "") +
    ' aria-sort="' +
    aria +
    '">' +
    '<button type="button" class="br-ordenar rm-ordenar' +
    (numerico ? "" : " lug-mun-ordenar-nome") +
    (ativo ? " ativo" : "") +
    '" data-ordem="' +
    coluna +
    '" aria-description="Ordenável">' +
    esc(rotulo) +
    (ativo
      ? ' <span aria-hidden="true">' + (atual.crescente ? "▲" : "▼") + "</span>"
      : "") +
    "</button></th>"
  );
}

function rotuloDirecaoOrdem(ordem: EstadoOrdemMunicipios): string {
  const o = normalizarOrdemMunicipios(ordem);
  if (o.coluna === "municipio" || o.coluna === "uf") {
    return o.crescente ? "A–Z" : "Z–A";
  }
  return o.crescente ? "menores primeiro" : "maiores primeiro";
}

/** Critério curto: indicador + direção da ordenação. */
function criterioResumoMunicipios(
  e: EstadoRankingMunicipios,
  tipos: readonly Tipo[],
): string {
  const info = infoIndicadorEstado(e, tipos);
  const ordem = normalizarOrdemMunicipios(e.ordem);
  if (ordem.coluna === "municipio" || ordem.coluna === "uf") {
    const col = ORDENS_RANKING_MUNICIPIOS.find((o) => o.valor === ordem.coluna);
    return (
      info.rotulo +
      " · " +
      (col?.rotulo ?? ordem.coluna) +
      (ordem.crescente ? "" : " · Z–A")
    );
  }
  if (ordem.coluna === "valor") {
    return info.rotulo + (ordem.crescente ? " · menores" : " · maiores");
  }
  const col = ORDENS_RANKING_MUNICIPIOS.find((o) => o.valor === ordem.coluna);
  return (
    info.rotulo +
    " · " +
    (col?.rotulo ?? ordem.coluna) +
    (ordem.crescente ? " · menores" : " · maiores")
  );
}

/** Filtros ativos (escopo, tipo, porte, pop, busca, favoritas). */
function filtrosResumoMunicipios(
  e: EstadoRankingMunicipios,
  tipos: readonly Tipo[],
  termoBusca: string,
  soFavoritas: boolean,
  ufs: Record<string, string>,
): string[] {
  const out: string[] = [];
  const escopo = rotuloEscopo(e, ufs);
  if (escopo !== "Brasil") out.push(escopo);
  if (e.tipo !== "TOTAL") out.push(rotuloTipo(e.tipo, tipos));
  if (e.porte) {
    const rotulo = rotuloPorte(e.porte);
    if (rotulo) out.push(rotulo);
  }
  if (e.pop > 0) {
    const faixa = FAIXAS_POPULACAO.find((f) => f.minimo === e.pop);
    out.push(faixa?.rotulo ?? `≥ ${formatarInteiro(e.pop)} hab.`);
  }
  const busca = termoBusca.trim();
  if (busca) out.push(`busca “${busca}”`);
  if (soFavoritas) out.push("só favoritas");
  return out;
}

function itensResumoMunicipios(
  linhas: readonly LinhaRankingMunicipio[],
  e: EstadoRankingMunicipios,
  tipos: readonly Tipo[],
): ItemResumoRanking[] {
  const ordem = normalizarOrdemMunicipios(e.ordem);
  return linhas.slice(0, 5).map((l) => {
    const valorIndicador = formatarValor(l, e, tipos);
    let valor = valorIndicador;
    let extra: string | null =
      e.indicador === "total"
        ? formatarInteiro(l.populacao) + " hab."
        : formatarInteiro(l.total) + " veículos";
    switch (ordem.coluna) {
      case "total":
        valor = formatarInteiro(l.total) + " veículos";
        extra = e.indicador === "total" ? null : valorIndicador;
        break;
      case "populacao":
        valor = formatarInteiro(l.populacao) + " hab.";
        extra = valorIndicador;
        break;
    }
    return {
      nome: `${l.nome} (${l.uf})`,
      valor,
      extra,
    };
  });
}

function linhaHtml(
  l: LinhaRankingMunicipio,
  pos: number,
  e: EstadoRankingMunicipios,
  max: number,
  tipos: readonly Tipo[],
  destaque: ContextoDestaqueRanking,
): string {
  const largura = larguraBarraRanking(l.valor, max);
  const classes = classesLinhaDestaqueRanking(l.codigo, destaque);
  const tr = classes ? `<tr class="${esc(classes)}">` : "<tr>";
  return (
    tr +
    '<th scope="row">' +
    // Estrela compacta ao lado do link (btn-favorito soIcone); oculta em @media print.
    htmlNomeMunicipioRanking(l, pos) +
    htmlBadgeDestaqueRanking(l.codigo, destaque) +
    "</th>" +
    '<td data-rotulo="UF"><a href="' +
    esc(hashEstado(l.uf)) +
    '">' +
    esc(l.uf) +
    "</a></td>" +
    htmlCelulaValorComBarra(esc(formatarValor(l, e, tipos)), largura) +
    (e.indicador === "total"
      ? ""
      : '<td class="num" data-rotulo="Veículos">' +
        formatarInteiro(l.total) +
        "</td>") +
    '<td class="num" data-rotulo="População">' +
    formatarInteiro(l.populacao) +
    "</td></tr>"
  );
}

function tabela(
  linhas: readonly LinhaRankingMunicipio[],
  e: EstadoRankingMunicipios,
  n: number,
  maxBarra: number,
  filtrado: boolean,
  tipos: readonly Tipo[],
  destaque: ContextoDestaqueRanking,
): string {
  const info = infoIndicadorEstado(e, tipos);
  const ordem = normalizarOrdemMunicipios(e.ordem);
  const mostradas = linhas.slice(0, n);
  const cab =
    "<tr>" +
    botaoOrdemMunicipios("municipio", ordem, "Município", false) +
    botaoOrdemMunicipios("uf", ordem, "UF", false) +
    botaoOrdemMunicipios("valor", ordem, info.coluna) +
    (e.indicador === "total"
      ? ""
      : botaoOrdemMunicipios("total", ordem, "Veículos")) +
    botaoOrdemMunicipios("populacao", ordem, "População") +
    "</tr>";
  if (linhas.length === 0) {
    // Busca/favoritas *ou* demais filtros (ex.: AC + acima de 500 mil).
    if (
      filtrado ||
      temFiltrosRankingMunicipiosAtivos(e, {
        consulta: consultaLocal,
        somenteFavoritas: somenteFavoritasLocal,
      })
    )
      return htmlVazioFiltroRanking(
        "data-rm-limpar",
        "Nenhum município corresponde a estes filtros.",
      );
    return "<p>Nenhum município com valor para este indicador e estes filtros.</p>";
  }
  return (
    '<div class="tabela-rolagem"><table class="tabela tabela-cartoes rm-tabela"><thead>' +
    cab +
    "</thead><tbody>" +
    mostradas
      .map((l) => linhaHtml(l, l.posicao, e, maxBarra, tipos, destaque))
      .join("") +
    "</tbody></table></div>"
  );
}

function linkVerNoMapaMunicipios(e: EstadoRankingMunicipios): string {
  const ponte = ponteMapaDoRankingMunicipios(e);
  return htmlVerNoMapa(
    ponte,
    window.location.pathname + ponte.busca,
    CLASSE_VER_NO_MAPA_RANKING,
  );
}

/** Contador + faixa agregada do recorte (acima da tabela). */
function cabecalhoResultado(
  linhas: readonly LinhaRankingMunicipio[],
  n: number,
  totalRanking: number,
  filtrado: boolean,
  dados: Dados,
  e: EstadoRankingMunicipios,
  tipos: readonly Tipo[],
  /** Universo do ranking (escopo UF/região/métrica), para a faixa "Sua cidade". */
  universo: readonly LinhaRankingMunicipio[] = linhas,
  destaque: ContextoDestaqueRanking = lerContextoDestaqueRanking(),
): string {
  const contagemBase = filtrado
    ? textoContagemRankingMunicipios(
        linhas.length,
        linhas.length,
        totalRanking,
        true,
      )
    : textoContagemRankingMunicipios(n, linhas.length, totalRanking, false);
  const contagem =
    filtrado && linhas.length > 0
      ? contagemBase + " (posição mantida no ranking completo)"
      : contagemBase;
  const limpar =
    linhas.length > 0
      ? htmlLimparFiltrosRankingSeAtivo(
          filtrado ||
            temFiltrosRankingMunicipiosAtivos(e, {
              consulta: consultaLocal,
              somenteFavoritas: somenteFavoritasLocal,
            }),
          "data-rm-limpar",
        )
      : "";
  const faixaMinha = htmlFaixaMinhaCidadeRanking(
    linhaMinhaCidadeNoUniverso(universo, destaque.minhaCidade),
  );
  return (
    '<p class="rm-mostrando rf-mostrando" aria-live="polite">' +
    esc(contagem) +
    (limpar ? " " + limpar : "") +
    "</p>" +
    faixaResumoRecorte(linhas, dados, e, tipos) +
    faixaMinha
  );
}

/**
 * Faixa discreta com totais do recorte filtrado.
 * Só aparece quando há linhas; atualiza com busca / filtros.
 */
function faixaResumoRecorte(
  linhas: readonly LinhaRankingMunicipio[],
  dados: Dados,
  e: EstadoRankingMunicipios,
  tipos: readonly Tipo[],
): string {
  if (linhas.length === 0) return "";
  const r = resumirLinhasRanking(linhas, dados, e.tipo);
  const partes: string[] = [
    formatarInteiro(r.municipios) +
      (r.municipios === 1 ? " município" : " municípios"),
    formatarInteiro(r.populacao) + " hab.",
  ];
  if (e.tipo === "TOTAL") {
    partes.push(formatarInteiro(r.frotaTotal) + " veículos");
  } else {
    const nome = nomeTipoResumo(e.tipo, tipos);
    let frota = formatarInteiro(r.frotaTipo) + " " + nome;
    if (r.pctFrota !== null)
      frota += " (" + formatarPct(r.pctFrota, 1) + " da frota)";
    partes.push(frota);
  }
  if (r.porMil !== null)
    partes.push(formatarPorMil(r.porMil) + " por 1.000 hab.");
  if (r.pctFrotaBrasil !== null)
    partes.push(formatarPct(r.pctFrotaBrasil, 1) + " da frota do Brasil");
  return (
    '<p class="rm-resumo-recorte" aria-live="polite">' +
    esc(partes.join(" • ")) +
    "</p>"
  );
}

function acoes(
  linhas: readonly LinhaRankingMunicipio[],
  n: number,
  e: EstadoRankingMunicipios,
): string {
  const total = linhas.length;
  const cmp = atalhoCompararTopMunicipiosRanking(linhas);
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
  if (cmp)
    links.push(
      '<a class="cmp-link-cidade" data-rm-comparar href="' +
        esc(cmp.href) +
        '">' +
        esc(cmp.rotulo) +
        "</a>",
    );
  const cidadeAleatoria = botaoCidadeAleatoriaRanking(linhas);
  if (cidadeAleatoria) links.push(cidadeAleatoria);
  const duelo = botaoSortearDueloMunicipiosRanking(linhas);
  if (duelo) links.push(duelo);
  links.push(linkVerNoMapaMunicipios(e));
  return (
    (partes.length
      ? '<div class="rm-acoes">' + partes.join("") + "</div>"
      : "") +
    (links.length
      ? '<div class="rm-acoes acoes-pagina">' + links.join("") + "</div>"
      : "")
  );
}

function baixarCsvRanking(
  r: ResultadoRanking,
  e: EstadoRankingMunicipios,
  tipos: readonly Tipo[],
  mes: string,
): void {
  baixarCsv(nomeArquivoCsv(e, mes), csvRankingMunicipios(r, e, tipos, mes));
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
  if (e.indicador === "eletricos" || e.indicador === "eletricos-pct")
    itens.push(
      "Elétricos e híbridos: veículos com combustível elétrico ou híbrido (inclusive híbrido plug-in e flex híbrido), como % da frota do município no arquivo de combustível da SENATRAN.",
    );
  if (e.indicador === "diesel-pct")
    itens.push(
      "Diesel: só a categoria oficial Diesel da SENATRAN (slug diesel). Misturas diesel/elétrico e diesel/GNV ficam de fora. A % é diesel ÷ total de combustível do município.",
    );
  if (e.indicador === "flex-pct")
    itens.push(
      "Flex: só a categoria oficial Álcool / Gasolina (flex) da SENATRAN (slug alcool-gasolina). Misturas flex + GNV e híbrido flex ficam de fora. A % é flex ÷ total de combustível do município.",
    );
  if (e.indicador === "gasolina-pct")
    itens.push(
      "Gasolina: só a categoria oficial Gasolina da SENATRAN (slug gasolina). Flex (álcool/gasolina) e misturas como gasolina + GNV e híbridos ficam de fora. A % é gasolina ÷ total de combustível do município.",
    );
  const ordem = normalizarOrdemMunicipios(e.ordem);
  if (
    e.pop === 0 &&
    !e.porte &&
    (e.indicador !== "total" || (ordem.coluna === "valor" && ordem.crescente))
  )
    itens.push(
      "Municípios muito pequenos podem ter valores extremos; use o porte (faixa populacional) para comparar cidades de porte parecido.",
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
  /** Estado lido do hash; por padrão, o hash atual da página. */
  estadoLido: EstadoRankingMunicipios = lerEstadoRankingMunicipios(
    window.location.hash,
  ),
): Promise<void> {
  desligarDestaqueAtual?.();
  desligarDestaqueAtual = null;
  const id = ++renderAtual;
  const ufOk =
    estadoLido.uf && dados.meta.ufs[estadoLido.uf] ? estadoLido.uf : null;
  const regiaoOk =
    estadoLido.regiao && regiaoPorSlug(estadoLido.regiao)
      ? estadoLido.regiao
      : null;
  const tipos = ordenarTipos(dados.meta.tipos);
  const tipoOk = tipos.some((t) => t.coluna === estadoLido.tipo)
    ? estadoLido.tipo
    : "TOTAL";
  const e: EstadoRankingMunicipios = {
    ...estadoLido,
    ...reconciliarRegiaoUf(regiaoOk, ufOk),
    ...reconciliarTipoIndicador(tipoOk, estadoLido.indicador),
  };
  // Indicador inválido/ausente na SPA (ex.: idade-media) já cai no padrão ao
  // ler o hash; reescreve a URL canônica via replaceState sem poluir o histórico.
  sincronizarUrlRankingMunicipios(e);
  // Carregamento inicial / troca de filtro: preenche o campo a partir de ?q=.
  consultaLocal = e.q;
  const chromeSkeleton =
    htmlOrientacaoRankingTerritorio("municipios") +
    htmlTopoRanking({
      titulo: "Ranking de municípios",
      maisAcoesHtml: maisAcoesMunicipios(),
    }) +
    abasRanking("municipios", e.uf, criterioOrientacaoMunicipios(e));
  const chave = hashRankingMunicipios(e);
  // Troca só de filtro dentro da aba: mantém a rolagem e o foco no controle alterado.
  const mesmaAba = container.dataset.rmAba === "1";
  const focoId = mesmaAba
    ? ((document.activeElement as HTMLElement | null)?.id ?? "")
    : "";
  const rolagem = window.scrollY;
  container.innerHTML =
    chromeSkeleton + renderizarSkeletonPagina({ kpis: 0, linhas: 10 });
  container.dataset.rmAba = "1";
  try {
    const extras = await carregarExtras(e);
    // O usuário pode ter saído da aba enquanto os dados carregavam.
    if (id !== renderAtual || container.dataset.rmAba !== "1") return;
    // Região filtra no cliente (preserva `#N` do Brasil / da UF).
    const estadoMontagem: EstadoRankingMunicipios = { ...e, regiao: null };
    let r = montarRankingMunicipios(dados, estadoMontagem, extras);
    let n = visiveis.get(chave) ?? PASSO;
    const lugar = rotuloEscopo(e, dados.meta.ufs);
    const info = infoIndicadorEstado(e, tipos);
    let ordemAtiva = normalizarOrdemMunicipios(e.ordem);
    const maxBarraDe = (resultado: typeof r, ordem: typeof ordemAtiva) =>
      ordem.coluna === "valor" && !ordem.crescente
        ? (resultado.linhas[0]?.valor ?? 0)
        : Math.max(0, ...resultado.linhas.map((l) => l.valor!));
    let maxBarra = maxBarraDe(r, ordemAtiva);
    const linhasFiltradas = () => {
      const favs = lerFavoritos();
      const soFav = somenteFavoritasLocal && favs.length > 0;
      // Região só no cliente quando não há UF (UF já escopa o ranking).
      const porRegiaoEBusca = filtrarLinhasRankingRapido(r.linhas, {
        regiao: e.uf ? null : e.regiao,
        consulta: consultaLocal,
      });
      return filtrarLinhasRanking(porRegiaoEBusca, {
        consulta: "",
        somenteFavoritas: soFav,
        favoritas: soFav ? new Set(favs) : undefined,
      });
    };
    const filtroAtivo = () =>
      filtroRankingRapidoAtivo({
        regiao: e.uf ? null : e.regiao,
        consulta: consultaLocal,
      }) ||
      (somenteFavoritasLocal && lerFavoritos().length > 0);
    const atualizarBotoesCartao = (ativo: boolean) => {
      for (const botao of container.querySelectorAll<HTMLButtonElement>(
        "[data-baixar-cartao], [data-copiar-cartao]",
      )) {
        botao.disabled = !ativo;
      }
    };
    const sincronizarCacheCartao = (
      filtradas: readonly LinhaRankingMunicipio[],
    ) => {
      const favs = lerFavoritos();
      const soFav = somenteFavoritasLocal && favs.length > 0;
      const cartao = montarDadosCartaoRankingMunicipios(e, filtradas, dados, {
        termoBusca: consultaLocal,
        soFavoritas: soFav,
        tipos,
        mes: formatarMes(dados.frota.mes),
      });
      if (cartao) atualizarCacheCartaoRanking({ dados: cartao });
      else limparCacheCartaoRanking();
      atualizarBotoesCartao(!!cartao);
    };
    const mudar = (parcial: Partial<EstadoRankingMunicipios>) => {
      // Preserva a busca digitada (pode estar à frente do `e` do render).
      const proximo = { ...e, ...parcial, q: consultaLocal };
      window.location.hash = hashRankingMunicipios({
        ...proximo,
        ...reconciliarRegiaoUf(proximo.regiao, proximo.uf),
        ...reconciliarTipoIndicador(proximo.tipo, proximo.indicador),
      });
    };
    /** Ordenação: `replaceState` + redesenho local (sem hashchange). */
    const aplicarOrdem = (
      nova: EstadoOrdemMunicipios,
      manterFoco?: ColunaOrdemMunicipios,
    ) => {
      e.ordem = nova;
      ordemAtiva = normalizarOrdemMunicipios(nova);
      r = montarRankingMunicipios(dados, { ...e, regiao: null }, extras);
      maxBarra = maxBarraDe(r, ordemAtiva);
      const hashNovo = sincronizarUrlRankingMunicipios({
        ...e,
        q: consultaLocal,
      });
      n = visiveis.get(hashNovo) ?? PASSO;
      const sub = container.querySelector(".municipio-sub");
      if (sub)
        sub.textContent = info.rotulo + " · " + rotuloDirecaoOrdem(ordemAtiva);
      const sel = container.querySelector<HTMLSelectElement>("#rm-ordem");
      if (sel) sel.value = ordemAtiva.coluna;
      desenharTabela();
      if (manterFoco)
        container
          .querySelector<HTMLButtonElement>(
            `.rm-ordenar[data-ordem="${manterFoco}"]`,
          )
          ?.focus({ preventScroll: true });
    };
    const universoEscopo = () =>
      filtrarLinhasRankingRapido(r.linhas, {
        regiao: e.uf ? null : e.regiao,
        consulta: "",
      });
    const desenharTabela = () => {
      const filtradas = linhasFiltradas();
      const filtrado = filtroAtivo();
      // Com filtro, mostra tudo de uma vez (lista curta); sem filtro, pagina.
      const limite = filtrado ? filtradas.length : n;
      const destaque = lerContextoDestaqueRanking();
      const alvo = container.querySelector<HTMLElement>("[data-rm-resultado]")!;
      alvo.innerHTML =
        cabecalhoResultado(
          filtradas,
          limite,
          r.linhas.length,
          filtrado,
          dados,
          e,
          tipos,
          universoEscopo(),
          destaque,
        ) +
        tabela(filtradas, e, limite, maxBarra, filtrado, tipos, destaque) +
        acoes(filtradas, limite, e);
      sincronizarCacheCartao(filtradas);
      alvo
        .querySelector("[data-rm-mais]")
        ?.addEventListener("click", () => ampliar(n + PASSO));
      alvo
        .querySelector("[data-rm-todos]")
        ?.addEventListener("click", () => ampliar(r.linhas.length));
      const csvBtn =
        container.querySelector<HTMLButtonElement>("[data-rm-csv]");
      if (csvBtn) {
        csvBtn.disabled = filtradas.length === 0;
        csvBtn.onclick = () => {
          if (!filtradas.length) return;
          baixarCsvRanking(
            { linhas: filtradas, semValor: r.semValor },
            { ...e, q: consultaLocal },
            tipos,
            dados.frota.mes,
          );
        };
      }
      alvo
        .querySelector<HTMLButtonElement>("[data-rm-cidade-aleatoria]")
        ?.addEventListener("click", () => {
          const hash = sortearMunicipioRanking(filtradas);
          if (hash) window.location.hash = hash;
        });
      alvo
        .querySelector<HTMLButtonElement>("[data-rm-sortear-duelo]")
        ?.addEventListener("click", () => {
          const hash = sortearDueloMunicipiosRanking(filtradas);
          if (hash) window.location.hash = hash;
        });
      const limparFiltros = () => {
        consultaLocal = "";
        somenteFavoritasLocal = false;
        const busca = container.querySelector<HTMLInputElement>("#rm-busca");
        if (busca) busca.value = "";
        const limparBusca = container.querySelector<HTMLButtonElement>(
          "[data-rm-busca-limpar]",
        );
        if (limparBusca) limparBusca.hidden = true;
        const fav = container.querySelector<HTMLInputElement>("#rm-favoritas");
        if (fav) fav.checked = false;
        // Reset limpo preservando categoria de veículo (carros/motos).
        const limpo = limparFiltrosRankingMunicipiosPreservandoTipo(e);
        Object.assign(e, limpo);
        window.location.hash = hashRankingMunicipios(limpo);
      };
      alvo.querySelectorAll("[data-rm-limpar]").forEach((btn) => {
        btn.addEventListener("click", limparFiltros);
      });
      alvo.querySelectorAll<HTMLButtonElement>(".rm-ordenar").forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.getAttribute("data-ordem") ?? "";
          if (!ehColunaOrdemMunicipios(v)) return;
          aplicarOrdem(proximaOrdemMunicipios(ordemAtiva, v), v);
        });
      });
    };
    const ampliar = (novo: number) => {
      n = novo;
      visiveis.set(chave, n);
      desenharTabela();
    };
    container.innerHTML =
      htmlOrientacaoRankingTerritorio("municipios") +
      htmlTopoRanking({
        titulo: "Ranking de municípios – " + esc(lugar),
        subtitulo: esc(info.rotulo) + " · " + rotuloDirecaoOrdem(ordemAtiva),
        maisAcoesHtml: maisAcoesMunicipios(),
      }) +
      controles(dados, e) +
      '<p class="nota rm-nota-ordem">Clique no título de uma coluna para ordenar (no celular, use Ordenar por). O CSV acompanha o filtro e a ordem ativa.</p>' +
      "<div data-rm-resultado></div>" +
      notas(r, e, dados, extras.periodo);
    ligarMaisAcoesNaPagina(container);
    desenharTabela();
    desligarDestaqueAtual = ligarReatividadeDestaqueRanking(() => {
      if (id !== renderAtual || container.dataset.rmAba !== "1") return;
      desenharTabela();
    });
    conectarCopiarResumo(container, () => {
      const filtradas = linhasFiltradas();
      const favs = lerFavoritos();
      const soFav = somenteFavoritasLocal && favs.length > 0;
      return resumoTextoRanking({
        escopo: "municipios",
        criterio: criterioResumoMunicipios(e, tipos),
        filtros: filtrosResumoMunicipios(
          e,
          tipos,
          consultaLocal,
          soFav,
          dados.meta.ufs,
        ),
        mes: dados.frota.mes,
        itens: itensResumoMunicipios(filtradas, e, tipos),
        url: window.location.href,
      });
    });

    const ligarSelect = (
      sel: string,
      ler: (v: string) => Partial<EstadoRankingMunicipios>,
    ) =>
      container
        .querySelector<HTMLSelectElement>(sel)
        ?.addEventListener("change", (ev) =>
          mudar(ler((ev.target as HTMLSelectElement).value)),
        );
    ligarSelect("#rm-tipo", (v) => aoMudarTipo(v || "TOTAL", e.indicador));
    ligarSelect("#rm-indicador", (v) =>
      aoMudarIndicador(v as IndicadorMunicipios, e.tipo),
    );
    container
      .querySelectorAll<HTMLButtonElement>("[data-rm-regiao-chip]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const regiao = normalizarSlugGrandeRegiao(
            btn.getAttribute("data-rm-regiao-chip"),
          );
          // Chip de região limpa UF incompatível e usa só `?regiao=`.
          mudar(reconciliarRegiaoUf(regiao, null));
        });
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
    ligarSelect("#rm-porte", (v) => ({ porte: v as PorteMunicipio }));
    ligarSelect("#rm-pop", (v) => ({ pop: Number(v) || 0 }));
    container
      .querySelector<HTMLSelectElement>("#rm-ordem")
      ?.addEventListener("change", (ev) => {
        const v = (ev.target as HTMLSelectElement).value;
        if (!ehColunaOrdemMunicipios(v)) return;
        aplicarOrdem({
          coluna: v,
          crescente: direcaoInicialOrdemMunicipios(v),
        });
      });

    // Busca e favoritas: só redesenham a tabela (foco em #rm-busca permanece).
    const sincronizarBotaoLimparBusca = () => {
      const limpar = container.querySelector<HTMLButtonElement>(
        "[data-rm-busca-limpar]",
      );
      if (limpar) limpar.hidden = !consultaLocal.trim();
    };
    const aoBuscar = () => {
      const busca = container.querySelector<HTMLInputElement>("#rm-busca");
      consultaLocal = busca?.value ?? "";
      sincronizarBotaoLimparBusca();
      sincronizarUrlRankingMunicipios({ ...e, q: consultaLocal });
      desenharTabela();
    };
    const campoBusca = container.querySelector<HTMLInputElement>("#rm-busca");
    campoBusca?.addEventListener("input", aoBuscar);
    campoBusca?.addEventListener("search", aoBuscar);
    container
      .querySelector("[data-rm-busca-limpar]")
      ?.addEventListener("click", () => {
        consultaLocal = "";
        if (campoBusca) campoBusca.value = "";
        sincronizarBotaoLimparBusca();
        sincronizarUrlRankingMunicipios({ ...e, q: "" });
        desenharTabela();
        campoBusca?.focus({ preventScroll: true });
      });
    container
      .querySelector<HTMLInputElement>("#rm-favoritas")
      ?.addEventListener("change", (ev) => {
        somenteFavoritasLocal = (ev.target as HTMLInputElement).checked;
        desenharTabela();
      });

    document.title = tituloDocumentRankingTerritorio("ranking-municipios", {
      hash: window.location.hash,
      lugar,
    });
    if (mesmaAba) {
      window.scrollTo(0, rolagem);
      if (focoId) container.querySelector<HTMLElement>("#" + focoId)?.focus();
    } else window.scrollTo(0, 0);
  } catch (erro) {
    console.error(erro);
    limparCacheCartaoRanking();
    if (id === renderAtual)
      mostrarErroRede(
        container,
        () => void renderizarRankingMunicipios(container, dados, estadoLido),
        {
          prefixoHtml:
            htmlOrientacaoRankingTerritorio("municipios") +
            htmlTopoRanking({
              titulo: "Ranking de municípios",
              maisAcoesHtml: "",
            }) +
            abasRanking("municipios", e.uf, criterioOrientacaoMunicipios(e)),
        },
      );
  }
}
