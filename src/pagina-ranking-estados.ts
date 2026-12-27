/** Aba Estados do ranking (#/ranking/estados): os 27 UFs, com filtros e CSV. */

import { baixarCsv } from "./csv";
import {
  botaoExportarCsvRanking,
  csvRankingEstados,
  nomeArquivoCsvEstados,
} from "./ranking-csv";
import type { Dados } from "./dados";
import { carregarMetaDim, carregarNacionalDim } from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import {
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPct,
  formatarPorMil,
} from "./format";
import { carregarNacionalHistorico, mesCurto } from "./historico";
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
  montarDadosCartaoRankingEstados,
} from "./cartao-ranking-dados";
import { renderizarSkeletonPagina } from "./skeleton";
import { tituloDocumentRankingTerritorio } from "./seo-meta";
import { hashEstado, hashRegiao } from "./rotas";
import { linkMapaFoco } from "./foco-mapa";
import {
  abasRanking,
  htmlBarraRanking,
  htmlMaisAcoesRanking,
  htmlOrientacaoRankingTerritorio,
  htmlPainelFiltrosRanking,
  htmlTopoRanking,
  ligarMaisAcoesNaPagina,
} from "./ranking-chrome";
import { regiaoPorSlug } from "./regiao-estado";
import {
  lerEstadoRankingEstados,
  ORDENS_RANKING_ESTADOS,
  PRESETS_RANKING_ESTADOS,
  aoMudarIndicador,
  aoMudarTipo,
  aplicarPresetRankingEstados,
  atalhoCompararTopEstadosRanking,
  botaoSortearDueloEstados,
  criterioOrientacaoEstados,
  direcaoPadraoColunaRankingEstados,
  ehColunaOrdemRankingEstados,
  hashRankingEstados,
  sincronizarUrlRankingEstados,
  indicadoresParaTipoEstados,
  infoIndicador,
  infoIndicadorEstados,
  montarRankingEstados,
  presetRankingEstadosAtivo,
  proximaOrdemRankingEstados,
  reconciliarTipoIndicador,
  resumirLinhasEstados,
  rotuloTipo,
  sortearDueloEstados,
  textoContagemRankingEstados,
} from "./ranking-estados";
import type {
  ColunaOrdemRankingEstados,
  EstadoRankingEstados,
  ExtrasRankingEstados,
  IndicadorEstados,
  LinhaRankingEstado,
  ResultadoRankingEstados,
} from "./ranking-estados";
import {
  buscaMapaDoRankingEstados,
  htmlVerNoMapa,
  ponteMapaDoRankingEstados,
} from "./ponte-mapa";
import {
  botaoEstadoAleatorio,
  sortearEstadoAleatorio,
} from "./estado-aleatorio";
import { ordenarTipos } from "./selecao";
import {
  botaoLimparFiltroRanking,
  hashPesquisaDoRankingEstados,
  htmlAcoesRapidasRanking,
  htmlCelulaValorComBarra,
  htmlChipsRankingEstadosPopulares,
  htmlPosicaoOficialRanking,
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
import type { Tipo } from "./selecao";

/** Busca espelha `?q=` da URL e sobrevive à troca de indicador na mesma aba. */
let consultaLocal = "";
let renderAtual = 0;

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
  l: LinhaRankingEstado,
  e: EstadoRankingEstados,
  tipos: readonly Tipo[] = [],
) {
  const v = l.valor!;
  switch (infoIndicadorEstados(e, tipos).formato) {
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
  e: EstadoRankingEstados,
): Promise<ExtrasRankingEstados & { periodo?: string }> {
  const extra = infoIndicador(e.indicador).extra;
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
  if (extra === "idade" || extra === "nacional") {
    const [meta, nacional] = await Promise.all([
      carregarMetaDim(),
      carregarNacionalDim(),
    ]);
    return { idade: { meta, nacional } };
  }
  return {};
}

/** Faixa de chips de preset acima da barra de filtros. */
function faixaPresets(e: EstadoRankingEstados): string {
  const ativo = presetRankingEstadosAtivo(e);
  return (
    '<div class="rm-presets" role="group" aria-label="Atalhos de ranking">' +
    PRESETS_RANKING_ESTADOS.map((p) => {
      const href = hashRankingEstados(aplicarPresetRankingEstados(e, p));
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

function faixaPopularesEAcoes(e: EstadoRankingEstados): string {
  const mapa = window.location.pathname + buscaMapaDoRankingEstados(e);
  const ativo = presetRankingEstadosAtivo(e);
  return (
    htmlChipsRankingEstadosPopulares(e.regiao, ativo) +
    htmlAcoesRapidasRanking(hashPesquisaDoRankingEstados(e.regiao), mapa)
  );
}

/** Conta filtros secundários ativos (badge do painel Filtros). */
function contarFiltrosAtivosEstados(e: EstadoRankingEstados): number {
  let n = 0;
  if (e.tipo !== "TOTAL") n++;
  if (e.indicador !== "total") n++;
  if (e.regiao) n++;
  if (e.ordenarPor !== "valor" || e.ordem !== "desc") n++;
  return n;
}

function controles(dados: Dados, e: EstadoRankingEstados): string {
  const tipos = ordenarTipos(dados.meta.tipos);
  const indicadores = indicadoresParaTipoEstados(e.tipo, tipos);
  const sel = (v: boolean) => (v ? " selected" : "");
  const ativos = contarFiltrosAtivosEstados(e);
  const corpoFiltros =
    faixaPopularesEAcoes(e) +
    faixaPresets(e) +
    htmlChipsGrandeRegiao({
      ativo: e.regiao,
      dataPrefixo: "re",
      ariaLabel: "Filtrar ranking de estados por Grande Região",
    }) +
    '<div class="lista-controles ranking-mun-controles rm-filtros-grade">' +
    '<label>Tipo de veículo <select id="re-tipo" aria-label="Tipo de veículo">' +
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
    '<label>Indicador <select id="re-indicador">' +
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
    '<label>Ordenar por <select id="re-ordem" aria-label="Ordenar por">' +
    ORDENS_RANKING_ESTADOS.map((o) => {
      const rotulo =
        o.valor === "valor" ? infoIndicadorEstados(e, tipos).coluna : o.rotulo;
      return (
        '<option value="' +
        o.valor +
        '"' +
        sel(o.valor === e.ordenarPor) +
        ">" +
        esc(rotulo) +
        "</option>"
      );
    }).join("") +
    "</select></label>" +
    "</div>";
  return htmlBarraRanking({
    abasHtml: abasRanking("estados", null, criterioOrientacaoEstados(e)),
    buscaHtml: htmlCampoBuscaRanking({
      id: "re-busca",
      dataPrefixo: "re",
      valor: consultaLocal,
      placeholder: "Filtrar estado ou UF...",
      ariaLabel: "Filtrar estado ou UF",
    }),
    filtrosHtml: htmlPainelFiltrosRanking({
      ativos,
      corpo: corpoFiltros,
      // Fechado por padrão: badge + chips/resumo fora do popover; URL com
      // ?indicador=/tipo=/uf=/regiao= não deve abrir o painel sozinho.
      aberto: false,
      idSufixo: "estados",
    }),
  });
}

function maisAcoesEstados(): string {
  return htmlMaisAcoesRanking({
    idSufixo: "estados",
    itensHtml:
      botaoCopiarLink() +
      botaoCopiarResumo() +
      botaoBaixarCartao() +
      botaoExportarCsvRanking({
        dataAttr: "data-re-csv",
        desabilitado: true,
        ariaLabel:
          "Exportar CSV da lista de estados (filtro e ordenação ativos)",
      }) +
      botaoImprimir(),
  });
}

/** Texto curto da ordenação ativa para o subtítulo. */
function rotuloOrdemAtiva(
  e: EstadoRankingEstados,
  tipos: readonly Tipo[],
): string {
  const col = ORDENS_RANKING_ESTADOS.find((o) => o.valor === e.ordenarPor);
  const nome =
    e.ordenarPor === "valor"
      ? infoIndicadorEstados(e, tipos).coluna
      : (col?.rotulo ?? e.ordenarPor);
  if (e.ordenarPor === "estado") {
    return e.ordem === "asc" ? "Estado A–Z" : "Estado Z–A";
  }
  return nome + (e.ordem === "asc" ? " · menor → maior" : " · maior → menor");
}

/** Filtros ativos (região / tipo / busca) para o texto do Copiar resumo. */
function filtrosResumoEstados(
  e: EstadoRankingEstados,
  tipos: readonly Tipo[],
  termoBusca = "",
): string[] {
  const out: string[] = [];
  if (e.regiao) {
    const reg = regiaoPorSlug(e.regiao);
    out.push(reg?.nome ?? e.regiao);
  }
  if (e.tipo !== "TOTAL") out.push(rotuloTipo(e.tipo, tipos));
  const busca = termoBusca.trim();
  if (busca) out.push(`busca “${busca}”`);
  return out;
}

/** Critério curto: indicador + direção da ordenação. */
function criterioResumoEstados(
  e: EstadoRankingEstados,
  tipos: readonly Tipo[],
): string {
  const info = infoIndicadorEstados(e, tipos);
  if (e.ordenarPor === "estado") {
    return (
      info.rotulo + " · " + (e.ordem === "asc" ? "Estado A–Z" : "Estado Z–A")
    );
  }
  if (e.ordenarPor === "valor") {
    return info.rotulo + (e.ordem === "asc" ? " · menores" : " · maiores");
  }
  return info.rotulo + " · " + rotuloOrdemAtiva(e, tipos);
}

function itensResumoEstados(
  linhas: readonly LinhaRankingEstado[],
  e: EstadoRankingEstados,
  tipos: readonly Tipo[],
): ItemResumoRanking[] {
  return linhas.slice(0, 5).map((l) => {
    const valorIndicador = formatarValor(l, e, tipos);
    let valor = valorIndicador;
    let extra: string | null =
      l.pctBrasil === null ? null : formatarPct(l.pctBrasil, 2) + " do Brasil";
    switch (e.ordenarPor) {
      case "pctBrasil":
        valor =
          l.pctBrasil === null
            ? "–"
            : formatarPct(l.pctBrasil, 2) + " do Brasil";
        extra = valorIndicador;
        break;
      case "populacao":
        valor = formatarInteiro(l.populacao) + " hab.";
        extra = valorIndicador;
        break;
      case "municipios":
        valor =
          formatarInteiro(l.municipios) +
          (l.municipios === 1 ? " município" : " municípios");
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

function botaoOrdemColuna(
  coluna: ColunaOrdemRankingEstados,
  e: EstadoRankingEstados,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === e.ordenarPor;
  const aria = ativo
    ? e.ordem === "asc"
      ? "ascending"
      : "descending"
    : "none";
  return (
    '<th scope="col"' +
    (numerico ? ' class="num"' : "") +
    ' aria-sort="' +
    aria +
    '">' +
    '<button type="button" class="br-ordenar re-ordenar' +
    (numerico ? "" : " re-ordenar-nome") +
    (ativo ? " ativo" : "") +
    '" id="re-ord-' +
    esc(coluna) +
    '" data-re-ordem="' +
    esc(coluna) +
    '" aria-description="Ordenável">' +
    esc(rotulo) +
    (ativo
      ? ' <span aria-hidden="true">' +
        (e.ordem === "asc" ? "▲" : "▼") +
        "</span>"
      : "") +
    "</button></th>"
  );
}

function linhaHtml(
  l: LinhaRankingEstado,
  pos: number,
  e: EstadoRankingEstados,
  max: number,
  tipos: readonly Tipo[],
): string {
  const largura = larguraBarraRanking(l.valor, max);
  const regiao =
    l.regiaoSlug && l.regiao
      ? '<a href="' +
        esc(hashRegiao(l.regiaoSlug)) +
        '">' +
        esc(l.regiao) +
        "</a>"
      : esc(l.regiao || "–");
  return (
    '<tr><th scope="row">' +
    htmlPosicaoOficialRanking(pos) +
    ' <a href="' +
    esc(hashEstado(l.uf)) +
    '">' +
    esc(l.nome) +
    '</a> <span class="busca-uf">' +
    esc(l.uf) +
    '</span> <span class="re-regiao">· ' +
    regiao +
    "</span></th>" +
    htmlCelulaValorComBarra(esc(formatarValor(l, e, tipos)), largura) +
    '<td class="num" data-rotulo="% do Brasil">' +
    (l.pctBrasil === null ? "–" : formatarPct(l.pctBrasil, 2)) +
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

function tabela(
  linhas: readonly LinhaRankingEstado[],
  e: EstadoRankingEstados,
  max: number,
  filtrado: boolean,
  tipos: readonly Tipo[],
): string {
  const info = infoIndicadorEstados(e, tipos);
  const cab =
    "<tr>" +
    botaoOrdemColuna("estado", e, "Estado", false) +
    botaoOrdemColuna("valor", e, info.coluna) +
    botaoOrdemColuna("pctBrasil", e, "% do Brasil") +
    botaoOrdemColuna("populacao", e, "População") +
    botaoOrdemColuna("municipios", e, "Municípios") +
    '<th scope="col">Mapa</th></tr>';
  if (linhas.length === 0) {
    if (filtrado)
      return htmlVazioFiltroRanking(
        "data-re-limpar",
        "Nenhum estado corresponde a estes filtros.",
      );
    return "<p>Nenhum estado com valor para este indicador e estes filtros.</p>";
  }
  return (
    '<div class="tabela-rolagem"><table class="tabela tabela-cartoes rm-tabela re-tabela"><thead>' +
    cab +
    "</thead><tbody>" +
    linhas.map((l) => linhaHtml(l, l.posicao, e, max, tipos)).join("") +
    "</tbody></table></div>"
  );
}

function linkVerNoMapaEstados(e: EstadoRankingEstados): string {
  const ponte = ponteMapaDoRankingEstados(e);
  return htmlVerNoMapa(
    ponte,
    window.location.pathname + ponte.busca,
    "cmp-link-cidade rm-ver-mapa",
  );
}

/**
 * Faixa discreta com totais do recorte filtrado.
 * Só aparece quando há linhas; atualiza com região / indicador / tipo.
 */
function faixaResumoRecorte(
  linhas: readonly LinhaRankingEstado[],
  dados: Dados,
  e: EstadoRankingEstados,
  tipos: readonly Tipo[],
): string {
  if (linhas.length === 0) return "";
  const r = resumirLinhasEstados(linhas, dados, e.tipo);
  const partes: string[] = [
    formatarInteiro(r.estados) + (r.estados === 1 ? " estado" : " estados"),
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

/** Contador + faixa agregada do recorte (acima da tabela). */
function cabecalhoResultado(
  linhas: readonly LinhaRankingEstado[],
  totalRanking: number,
  filtrado: boolean,
  dados: Dados,
  e: EstadoRankingEstados,
  tipos: readonly Tipo[],
): string {
  const contagemBase = textoContagemRankingEstados(
    linhas.length,
    totalRanking,
    filtrado,
  );
  const contagem =
    filtrado && linhas.length > 0
      ? contagemBase + " (posição mantida no ranking completo)"
      : contagemBase;
  const limpar =
    filtrado && linhas.length > 0
      ? " " + botaoLimparFiltroRanking("data-re-limpar", "Limpar filtros")
      : "";
  return (
    '<p class="rm-mostrando rf-mostrando" aria-live="polite">' +
    esc(contagem) +
    limpar +
    "</p>" +
    faixaResumoRecorte(linhas, dados, e, tipos)
  );
}

function acoes(
  linhas: readonly LinhaRankingEstado[],
  e: EstadoRankingEstados,
): string {
  const total = linhas.length;
  const cmp = atalhoCompararTopEstadosRanking(linhas);
  const links: string[] = [];
  if (cmp)
    links.push(
      '<a class="cmp-link-cidade" data-re-comparar href="' +
        esc(cmp.href) +
        '">' +
        esc(cmp.rotulo) +
        "</a>",
    );
  links.push(linkVerNoMapaEstados(e));
  const botaoAleatorio = botaoEstadoAleatorio(
    total,
    "data-re-estado-aleatorio",
    "Abrir um estado aleatório deste recorte",
  );
  if (botaoAleatorio) links.push(botaoAleatorio);
  const botaoDuelo = botaoSortearDueloEstados(linhas);
  if (botaoDuelo) links.push(botaoDuelo);
  return links.length
    ? '<div class="rm-acoes acoes-pagina">' + links.join("") + "</div>"
    : "";
}

function baixarCsvRanking(
  r: ResultadoRankingEstados,
  e: EstadoRankingEstados,
  tipos: readonly Tipo[],
  mes: string,
): void {
  baixarCsv(nomeArquivoCsvEstados(e, mes), csvRankingEstados(r, e, tipos, mes));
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
  if (e.indicador === "eletricos" || e.indicador === "eletricos-pct")
    itens.push(
      "Elétricos e híbridos: veículos com combustível elétrico ou híbrido (inclusive híbrido plug-in e flex híbrido), agregados por UF a partir do arquivo de combustível da SENATRAN.",
    );
  if (e.indicador === "diesel-pct")
    itens.push(
      "Diesel: só a categoria oficial Diesel da SENATRAN (slug diesel). Misturas diesel/elétrico e diesel/GNV ficam de fora. A % é diesel ÷ total de combustível da UF, agregado a partir do arquivo de combustível por município.",
    );
  if (e.indicador === "flex-pct")
    itens.push(
      "Flex: só a categoria oficial Álcool / Gasolina (flex) da SENATRAN (slug alcool-gasolina). Misturas flex + GNV e híbrido flex ficam de fora. A % é flex ÷ total de combustível da UF, agregado a partir do arquivo de combustível por município.",
    );
  if (e.indicador === "gasolina-pct")
    itens.push(
      "Gasolina: só a categoria oficial Gasolina da SENATRAN (slug gasolina). Flex (álcool/gasolina) e misturas como gasolina + GNV e híbridos ficam de fora. A % é gasolina ÷ total de combustível da UF, agregado a partir do arquivo de combustível por município.",
    );
  if (e.indicador === "idade-media")
    itens.push(
      "Idade média da frota em anos, calculada a partir do ano de fabricação informado pela SENATRAN (veículos sem ano ficam de fora da média).",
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
  /** Estado lido do hash; por padrão, o hash atual da página. */
  estadoLido: EstadoRankingEstados = lerEstadoRankingEstados(
    window.location.hash,
  ),
): Promise<void> {
  const id = ++renderAtual;
  const regiaoOk =
    estadoLido.regiao && regiaoPorSlug(estadoLido.regiao)
      ? estadoLido.regiao
      : null;
  const tipos = ordenarTipos(dados.meta.tipos);
  const tipoOk = tipos.some((t) => t.coluna === estadoLido.tipo)
    ? estadoLido.tipo
    : "TOTAL";
  const e: EstadoRankingEstados = {
    ...estadoLido,
    regiao: regiaoOk,
    ...reconciliarTipoIndicador(tipoOk, estadoLido.indicador),
  };
  // Carregamento inicial / troca de filtro: preenche o campo a partir de ?q=.
  consultaLocal = e.q;
  const chromeSkeleton =
    htmlOrientacaoRankingTerritorio("estados") +
    htmlTopoRanking({
      titulo: "Ranking de estados",
      maisAcoesHtml: maisAcoesEstados(),
    }) +
    abasRanking("estados", null, criterioOrientacaoEstados(e));
  const mesmaAba = container.dataset.reAba === "1";
  const focoId = mesmaAba
    ? ((document.activeElement as HTMLElement | null)?.id ?? "")
    : "";
  const rolagem = window.scrollY;
  container.innerHTML =
    chromeSkeleton + renderizarSkeletonPagina({ kpis: 0, linhas: 10 });
  container.dataset.reAba = "1";
  try {
    const extras = await carregarExtras(e);
    if (id !== renderAtual || container.dataset.reAba !== "1") return;
    // Ranking completo (Brasil): a região filtra depois, preservando `#N`.
    let r = montarRankingEstados(dados, { ...e, regiao: null }, extras);
    const lugar = e.regiao
      ? (regiaoPorSlug(e.regiao)?.nome ?? e.regiao)
      : "Brasil";
    const info = infoIndicadorEstados(e, tipos);
    const maxBarra = Math.max(0, ...r.linhas.map((l) => l.valor!));
    const linhasFiltradas = () =>
      filtrarLinhasRankingRapido(r.linhas, {
        regiao: e.regiao,
        consulta: consultaLocal,
      });
    const filtroAtivo = () =>
      filtroRankingRapidoAtivo({
        regiao: e.regiao,
        consulta: consultaLocal,
      });
    const atualizarBotoesCartao = (ativo: boolean) => {
      for (const botao of container.querySelectorAll<HTMLButtonElement>(
        "[data-baixar-cartao], [data-copiar-cartao]",
      )) {
        botao.disabled = !ativo;
      }
    };
    const sincronizarCacheCartao = (
      filtradas: readonly LinhaRankingEstado[],
    ) => {
      const cartao = montarDadosCartaoRankingEstados(e, filtradas, dados, {
        tipos,
        mes: formatarMes(dados.frota.mes),
        termoBusca: consultaLocal,
      });
      if (cartao) atualizarCacheCartaoRanking({ dados: cartao });
      else limparCacheCartaoRanking();
      atualizarBotoesCartao(!!cartao);
    };
    const mudar = (parcial: Partial<EstadoRankingEstados>) => {
      // Preserva a busca digitada (pode estar à frente do `e` do render).
      const proximo = { ...e, ...parcial, q: consultaLocal };
      window.location.hash = hashRankingEstados({
        ...proximo,
        ...reconciliarTipoIndicador(proximo.tipo, proximo.indicador),
      });
    };
    /** Ordenação: `replaceState` + redesenho local (sem hashchange). */
    const aplicarOrdem = (
      parcial: Pick<EstadoRankingEstados, "ordenarPor" | "ordem">,
      manterFoco?: ColunaOrdemRankingEstados,
    ) => {
      Object.assign(e, parcial);
      r = montarRankingEstados(dados, { ...e, regiao: null }, extras);
      sincronizarUrlRankingEstados({ ...e, q: consultaLocal });
      const sub = container.querySelector(".municipio-sub");
      if (sub)
        sub.textContent = info.rotulo + " · " + rotuloOrdemAtiva(e, tipos);
      const sel = container.querySelector<HTMLSelectElement>("#re-ordem");
      if (sel) sel.value = e.ordenarPor;
      desenharTabela();
      if (manterFoco)
        container
          .querySelector<HTMLButtonElement>(`[data-re-ordem="${manterFoco}"]`)
          ?.focus({ preventScroll: true });
    };
    const desenharTabela = () => {
      const filtradas = linhasFiltradas();
      const filtrado = filtroAtivo();
      const alvo = container.querySelector<HTMLElement>("[data-re-resultado]")!;
      alvo.innerHTML =
        cabecalhoResultado(
          filtradas,
          r.linhas.length,
          filtrado,
          dados,
          e,
          tipos,
        ) +
        acoes(filtradas, e) +
        tabela(filtradas, e, maxBarra, filtrado, tipos);
      sincronizarCacheCartao(filtradas);
      const csvBtn =
        container.querySelector<HTMLButtonElement>("[data-re-csv]");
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
        .querySelector("[data-re-estado-aleatorio]")
        ?.addEventListener("click", () => {
          const hash = sortearEstadoAleatorio(filtradas.map((l) => l.uf));
          if (!hash) return;
          window.location.hash = hash;
        });
      alvo
        .querySelector("[data-re-sortear-duelo]")
        ?.addEventListener("click", () => {
          const hash = sortearDueloEstados(filtradas);
          if (!hash) return;
          window.location.hash = hash;
        });
      const limparFiltros = () => {
        consultaLocal = "";
        const busca = container.querySelector<HTMLInputElement>("#re-busca");
        if (busca) busca.value = "";
        const limparBusca = container.querySelector<HTMLButtonElement>(
          "[data-re-busca-limpar]",
        );
        if (limparBusca) limparBusca.hidden = true;
        if (e.regiao) {
          e.regiao = null;
          window.location.hash = hashRankingEstados({ ...e, q: "" });
          return;
        }
        sincronizarUrlRankingEstados({ ...e, q: "" });
        desenharTabela();
        busca?.focus({ preventScroll: true });
      };
      alvo
        .querySelector("[data-re-limpar]")
        ?.addEventListener("click", limparFiltros);
      for (const btn of alvo.querySelectorAll<HTMLButtonElement>(
        "[data-re-ordem]",
      )) {
        btn.addEventListener("click", () => {
          const col = btn.getAttribute("data-re-ordem") ?? "";
          if (!ehColunaOrdemRankingEstados(col)) return;
          aplicarOrdem(proximaOrdemRankingEstados(e, col), col);
        });
      }
    };
    container.innerHTML =
      htmlOrientacaoRankingTerritorio("estados") +
      htmlTopoRanking({
        titulo: "Ranking de estados – " + esc(lugar),
        subtitulo: esc(info.rotulo) + " · " + rotuloOrdemAtiva(e, tipos),
        maisAcoesHtml: maisAcoesEstados(),
      }) +
      controles(dados, e) +
      '<p class="nota rm-nota-ordem">Clique no título de uma coluna para ordenar (no celular, use Ordenar por). O CSV acompanha o filtro e a ordem ativa.</p>' +
      "<div data-re-resultado></div>" +
      notas(r, e, dados, extras.periodo);
    ligarMaisAcoesNaPagina(container);
    desenharTabela();

    conectarCopiarResumo(container, () => {
      const filtradas = linhasFiltradas();
      return resumoTextoRanking({
        escopo: "estados",
        criterio: criterioResumoEstados(e, tipos),
        filtros: filtrosResumoEstados(e, tipos, consultaLocal),
        mes: dados.frota.mes,
        itens: itensResumoEstados(filtradas, e, tipos),
        url: window.location.href,
      });
    });

    const ligarSelect = (
      sel: string,
      ler: (v: string) => Partial<EstadoRankingEstados>,
    ) =>
      container
        .querySelector<HTMLSelectElement>(sel)
        ?.addEventListener("change", (ev) =>
          mudar(ler((ev.target as HTMLSelectElement).value)),
        );
    ligarSelect("#re-tipo", (v) => aoMudarTipo(v || "TOTAL", e.indicador));
    ligarSelect("#re-indicador", (v) => {
      const mudanca = aoMudarIndicador(v as IndicadorEstados, e.tipo);
      if (mudanca.indicador === "idade-media") {
        return {
          ...mudanca,
          ordenarPor: "valor" as const,
          ordem: "asc" as const,
        };
      }
      if (
        e.indicador === "idade-media" &&
        e.ordenarPor === "valor" &&
        e.ordem === "asc"
      ) {
        return {
          ...mudanca,
          ordenarPor: "valor" as const,
          ordem: "desc" as const,
        };
      }
      return mudanca;
    });
    container
      .querySelectorAll<HTMLButtonElement>("[data-re-regiao-chip]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const slug = normalizarSlugGrandeRegiao(
            btn.getAttribute("data-re-regiao-chip"),
          );
          mudar({ regiao: slug });
        });
      });
    container
      .querySelector<HTMLSelectElement>("#re-ordem")
      ?.addEventListener("change", (ev) => {
        const v = (ev.target as HTMLSelectElement).value;
        if (!ehColunaOrdemRankingEstados(v)) return;
        aplicarOrdem({
          ordenarPor: v,
          ordem: direcaoPadraoColunaRankingEstados(v, e.indicador),
        });
      });

    const sincronizarBotaoLimparBusca = () => {
      const limpar = container.querySelector<HTMLButtonElement>(
        "[data-re-busca-limpar]",
      );
      if (limpar) limpar.hidden = !consultaLocal.trim();
    };
    const aoBuscar = () => {
      const busca = container.querySelector<HTMLInputElement>("#re-busca");
      consultaLocal = busca?.value ?? "";
      sincronizarBotaoLimparBusca();
      sincronizarUrlRankingEstados({ ...e, q: consultaLocal });
      desenharTabela();
    };
    const campoBusca = container.querySelector<HTMLInputElement>("#re-busca");
    campoBusca?.addEventListener("input", aoBuscar);
    campoBusca?.addEventListener("search", aoBuscar);
    container
      .querySelector("[data-re-busca-limpar]")
      ?.addEventListener("click", () => {
        consultaLocal = "";
        if (campoBusca) campoBusca.value = "";
        sincronizarBotaoLimparBusca();
        sincronizarUrlRankingEstados({ ...e, q: "" });
        desenharTabela();
        campoBusca?.focus({ preventScroll: true });
      });

    document.title = tituloDocumentRankingTerritorio("ranking-estados", {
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
        () => void renderizarRankingEstados(container, dados, estadoLido),
        {
          prefixoHtml:
            htmlOrientacaoRankingTerritorio("estados") +
            htmlTopoRanking({
              titulo: "Ranking de estados",
              maisAcoesHtml: "",
            }) +
            abasRanking("estados", null, criterioOrientacaoEstados(e)),
        },
      );
  }
}
