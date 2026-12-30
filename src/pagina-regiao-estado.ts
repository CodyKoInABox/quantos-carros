/** Páginas de estado (#/estado/<UF>) e de região (#/regiao/<slug>), carregadas sob demanda. */

import "./estado-regiao-busca.css";
import "./estado-regiao-moderno.css";
import "./estado-hero-kpis-moderno.css";
import "./estado-tipos-colapsavel-moderno.css";
import "./pagina-regiao-ux-moderno.css";
import "./regiao-cards-moderno.css";
import type { Dados, Frota } from "./dados";
import {
  formatarCompacto,
  formatarData,
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
  formatarVariacaoPct,
} from "./format";
import {
  estadosFrotaParecida,
  htmlSecaoEstadosFrotaParecida,
  type EstadoFrota,
} from "./estados-parecidos";
import { ligarErroRede, markupSecaoErroRede } from "./erro-rede";
import { esc } from "./html";
import { gruposCombustivel, hashComparar, topItens } from "./comparar";
import {
  HASH_BRASIL,
  extrairTemaEstado,
  extrairTemaRegiao,
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRanking,
} from "./rotas";
import { hashDestaques } from "./destaques-temas";
import {
  FAIXAS_PORTE,
  hashRankingMunicipios,
  hrefRankingTipoVeiculo,
} from "./ranking-municipios";
import type { PorteMunicipio } from "./ranking-municipios";
import { CLASSE_LINK_MAPA_UX, linkMapa } from "./link-mapa";
import { botaoCopiarLink } from "./copiar-link";
import { conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoTerritorio } from "./copiar-resumo-paginas";
import { rotuloBreadcrumbEstadoRegiaoTema } from "./seo-metadados";
import { aplicarMetaSeo, metaDocumentEstado } from "./seo-meta";
import { baixarCsv, botaoBaixarCsv } from "./csv";
import { botaoCopiarCartao, botaoSoBaixarCartao } from "./cartao-resumo-botao";
import { ligarCartaoImagem } from "./cartao-imagem-botao";
import { botaoImprimir, comCabecalhoImpressao } from "./imprimir";
import { cabecalhoEvolucao } from "./salvar-grafico";
import { htmlTerritorioNaoEncontrado } from "./estado-vazio";
import { renderizarSkeletonLista } from "./skeleton";
import { tituloPagina } from "./titulos";
import { ordenarTipos } from "./selecao";
import {
  htmlAcoesRapidasEstado,
  htmlAcoesRapidasRegiao,
  htmlKpisTerritorio,
  htmlNavSecoesTerritorio,
  htmlOrientacaoEstado,
  htmlOrientacaoRegiao,
  ligarMaisAcoesLugar,
  ligarNavSecoesTerritorio,
  rolarParaSecaoTerritorio,
} from "./territorio-ux";
import {
  desativarEstadoScrollSubrotaTema,
  ENTRADA_TEMA_SCROLL_INSTANTANEO,
  focarSecaoAposRolagemTema,
  prepararScrollSubrotaTema,
} from "./foco-secao-tema";
import {
  htmlNavPillsRegiao,
  htmlNavPillsTerritorio,
} from "./territorio-nav-pills";
import { valoresPorTipoDeLinha } from "./composicao-frota";
import { renderizarComposicaoTerritorio } from "./territorio-composicao";
import {
  calcularBenchmarkMotorizacaoTerritorio,
  htmlBenchmarkTerritorio,
} from "./territorio-benchmark";
import {
  htmlListaRegioesParecidas,
  outrasRegioesDoBrasilPorFrota,
  type RegiaoFrota,
} from "./regioes-parecidas";
import {
  CAPITAIS,
  ORDENS_ESTADOS_REGIAO,
  ORDENS_TIPOS_LUGAR,
  ORDEM_MM_LUGAR_PADRAO,
  ORDEM_PADRAO_TIPOS_LUGAR,
  REGIOES,
  agregarLugar,
  botaoEstadoAleatorioRegiao,
  botaoSortearDueloEstadosRegiao,
  coluna,
  crescimentoSerie,
  csvMmLugar,
  csvTiposLugar,
  direcaoInicialOrdemTiposLugar,
  distribuicaoTipos,
  ehColunaOrdemMmLugar,
  ehColunaOrdemTiposLugar,
  ehOrdemEstadosRegiao,
  indiceBase100,
  linhasDistribuicaoTipos,
  linkCompararTopEstadosRegiao,
  lugarEstado,
  lugarRegiao,
  nomeArquivoCsvMmLugar,
  nomeArquivoCsvTiposLugar,
  ordenarEstadosRegiao,
  ordenarLinhasTiposLugar,
  ordenarMmLugar,
  proximaOrdemMmLugar,
  proximaOrdemTiposLugar,
  hrefRankingPosicaoEstado,
  htmlCartaoOutroEstadoRegiao,
  outrosEstadosDaRegiao,
  porMil,
  posicaoEntre,
  posicaoEstadoNaRegiao,
  razaoVsBrasilTipo,
  regiaoDaUf,
  regiaoPorSlug,
  resumoPorUf,
  rotuloCompararOutrosEstados,
  sortearDueloEstadosRegiao,
  sortearEstadoRegiao,
  topMunicipios,
} from "./regiao-estado";
import type {
  AgregadoLugar,
  ColunaOrdemMmLugar,
  ColunaOrdemTiposLugar,
  EstadoOrdemMmLugar,
  EstadoOrdemTiposLugar,
  LinhaMmLugar,
  LinhaTipo,
  Lugar,
  MunicipioLugar,
  OrdemEstadosRegiao,
  OutroEstadoRegiao,
  OutrosEstadosDaRegiao,
  ResumoEstado,
} from "./regiao-estado";
import { eModeloSemInformacao, lerComModeloDoHash } from "./dados-mm";
import { lerFavoritos } from "./favoritos";
import { botaoLimparFiltroRanking } from "./comparar-ranking-ux";
import {
  ariaSortMunicipiosEstadoComIndicador,
  contarFavoritasNoLugar,
  controlesListaMunicipiosVisiveis,
  csvMunicipiosEstado,
  dieselPctPorMunicipio,
  ehOrdemMunicipiosEstado,
  eletricosPctPorMunicipio,
  fatiarMunicipiosEstado,
  flexPctPorMunicipio,
  gasolinaPctPorMunicipio,
  htmlCelulaValorMunicipioEstado,
  htmlLinhasMunicipiosEstadoDieselPct,
  htmlLinhasMunicipiosEstadoEletricosPct,
  htmlLinhasMunicipiosEstadoFlexPct,
  htmlLinhasMunicipiosEstadoGasolinaPct,
  htmlLinhasMunicipiosEstadoIdadeMedia,
  htmlLinhasMunicipiosEstadoTipoPct,
  htmlNomeMunicipioLugar,
  INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT,
  INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT,
  INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT,
  INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT,
  INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA,
  INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT,
  infoOrdemMunicipiosEstado,
  idadeMediaPorMunicipio,
  larguraBarraMunicipioEstado,
  lerBuscaMunicipiosLugar,
  lerDirecaoValorIndicadorMunicipiosLugar,
  lerIndicadorMunicipiosLugar,
  lerTipoMunicipiosLugar,
  atalhoCompararTopMunicipios,
  botaoCidadeAleatoriaTabela,
  botaoSortearDueloMunicipiosTabela,
  limiteInicialMunicipios,
  rotuloBotaoMaisMunicipios,
  rotuloColunaTipoPctMunicipiosLugar,
  mapaPosicoesAtivasMunicipios,
  maxLiderDieselPctMunicipios,
  maxLiderEletricosPctMunicipios,
  maxLiderFlexPctMunicipios,
  maxLiderGasolinaPctMunicipios,
  maxLiderIdadeMediaMunicipios,
  maxLiderOrdenacaoMunicipios,
  maxLiderTipoPctMunicipios,
  nomeArquivoCsvMunicipiosEstado,
  opcoesSeletorOrdemMunicipiosEstado,
  prepararMunicipiosEstado,
  prepararMunicipiosEstadoDieselPct,
  prepararMunicipiosEstadoEletricosPct,
  prepararMunicipiosEstadoFlexPct,
  prepararMunicipiosEstadoGasolinaPct,
  prepararMunicipiosEstadoIdadeMedia,
  prepararMunicipiosEstadoTipoPct,
  proximoLimiteMunicipios,
  resumirMunicipiosEstado,
  ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR,
  ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR,
  ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR,
  ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR,
  ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR,
  rotuloTodasUfs,
  lerOrdMunicipiosLugar,
  sincronizarUrlMunicipiosLugar,
  sortearDueloMunicipiosTabela,
  sortearMunicipioTabela,
  textoContagemMunicipios,
  tipoPctPorMunicipio,
  ufsOrdenadas,
} from "./municipios-estado";
import type {
  EscopoUrlMunicipiosLugar,
  IndicadorMunicipiosLugar,
  OrdemMunicipiosEstado,
  ResumoMunicipiosEstado,
} from "./municipios-estado";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  indicesDaVisao,
  mesCurto,
} from "./historico";
import type {
  MetaHistorico,
  NacionalHistorico,
  ValorSerie,
  VisaoEvolucao,
} from "./historico";
import {
  fatiarPorJanela,
  htmlBarraControlesEvolucao,
  htmlResumoVariacaoPeriodo,
  htmlTooltipEvolucao,
  ligarInteracaoGrafico,
} from "./grafico-interativo";
import { marcasEixo } from "./municipio-historico";
import { montarExclusivos } from "./exclusivos";
import { rankingCidadesExclusivos } from "./exclusivos-cidades-ranking";
import {
  agregarEstadosRankingExclusivos,
  aplicarPosicoesRankingExclusivosEstado,
  calcularPosicaoRankingExclusivosEstado,
  htmlExclusivosEstado,
  ID_EXCLUSIVOS_ESTADO,
  ligarExclusivosEstado,
  rankingExclusivosEstado,
  somarUnidadesExclusivosEstado,
  type PosicoesRankingExclusivosEstado,
} from "./estado-exclusivos";
import {
  agregarRegioesRankingExclusivos,
  aplicarPosicoesRankingExclusivosRegiao,
  calcularPosicaoRankingExclusivosRegiao,
  htmlExclusivosRegiao,
  ID_EXCLUSIVOS_REGIAO,
  ligarExclusivosRegiao,
  rankingExclusivosRegiao,
  somarUnidadesExclusivosRegiao,
  type PosicoesRankingExclusivosRegiao,
} from "./regiao-exclusivos";
import {
  carregarIndice,
  carregarMarca,
  carregarUfMM,
  razaoParticipacao,
  somarPorMarca,
  textoRazao,
} from "./mm";
import type { ArquivoMarca, FrotaLugarMM, IndiceMM } from "./mm";
import { aplicarFotos, chaveModelo } from "./fotos";
import { pct } from "./municipio-mm";
import { linkCompararTopMM } from "./ranking-mm";
import {
  carregarMetaDim,
  carregarNacionalDim,
  carregarUfDim,
  csvPerfilFrota,
  decodificarDimensoes,
  idadeMediaAnos,
  linhasPerfilFrotaCsv,
  nomeArquivoCsvPerfilFrota,
  resumirAnosDim,
  soma,
} from "./dim";
import type { DimensoesMunicipio, MetaDim } from "./dim";
import type { DirecaoOrdUrl } from "./ordenacao-url";
import {
  classesLinhaDim,
  htmlAmostraCor,
  htmlCabecalhoExplorar,
  htmlCelulaExplorarDimensao,
  htmlComDimMais,
  htmlResumoIdadePilulas,
  localPesquisaTerritorio,
  partirDimVisivel,
  resumirIdadeFrota,
  type DimPesquisa,
} from "./dim-visual";
import type { LocalPesquisa } from "./pesquisa";
import {
  botaoMunicipioAleatorio,
  sortearMunicipioAleatorio,
} from "./municipio-aleatorio";
import {
  sortearEstadoAleatorio,
  temEstadosParaSortear,
} from "./estado-aleatorio";
import {
  sortearRegiaoAleatoria,
  temRegioesParaSortear,
} from "./regiao-aleatoria";

let renderAtual = 0;

/**
 * Slugs temáticos de `#/estado/<uf>/<tema>` e `#/regiao/<slug>/<tema>`
 * (espelham as páginas estáticas de SEO + seções exclusivos/histórico).
 */
export type TemaLugar =
  | "combustivel"
  | "cores"
  | "ano-fabricacao"
  | "tipos-de-veiculos"
  | "marcas"
  | "modelos"
  | "exclusivos"
  | "historico";

/**
 * Tema da sub-rota `#/estado/<uf>/<tema>` ou `#/regiao/<slug>/<tema>`, ou
 * `null` sem tema (e fora dessas páginas). Case-insensitive; aceita
 * aliases amigáveis (`idade`, `combustiveis`, …) e devolve sempre o slug
 * canônico. Query é ignorada no caminho.
 */
export function temaRotaLugar(hash: string): TemaLugar | null {
  return extrairTemaEstado(hash) ?? extrairTemaRegiao(hash);
}

/**
 * Id da seção na página de estado/região para o tema (alvo de
 * `scrollIntoView`). Combustível → início de `#lug-cor-combustivel`;
 * cores → sub-bloco `#lug-cores` (fallback para a seção pai no scroll);
 * marcas e modelos compartilham o painel `#lug-marcas`; exclusivos →
 * `#exclusivos-estado` / `#exclusivos-regiao`; histórico → `#lug-evolucao`.
 */
export function idSecaoTemaLugar(
  tema: TemaLugar,
  escopo: "estado" | "regiao" = "estado",
): string {
  switch (tema) {
    case "combustivel":
      return "lug-cor-combustivel";
    case "cores":
      return "lug-cores";
    case "ano-fabricacao":
      return "lug-ano-potencia";
    case "tipos-de-veiculos":
      return "lug-tipos";
    case "marcas":
    case "modelos":
      return "lug-marcas";
    case "exclusivos":
      return escopo === "regiao" ? ID_EXCLUSIVOS_REGIAO : ID_EXCLUSIVOS_ESTADO;
    case "historico":
      return "lug-evolucao";
  }
}

/**
 * Temas cuja âncora fica abaixo da lista completa de municípios.
 * No mobile, essa lista vira cartões e cresce ~2kpx após o 1º paint —
 * o auto-scroll inicial precisa de uma 2ª passagem.
 */
export function temaComAncoraAbaixoDaListaMunicipios(
  tema: TemaLugar | null,
): boolean {
  return tema === "historico";
}

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const compacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const pctUmaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctTxt = (v: number | null) => (v === null ? "–" : pct(v, 100));
const taxa = (v: number | null) => (v === null ? "–" : formatarPorMil(v));
const ordinal = (n: number) => `${formatarInteiro(n)}º`;

const COR_LUGAR = "#1f6feb";
const COR_BRASIL = "#8c959f";

/** "no estado" / "na região". */
function em(l: Lugar): string {
  return l.tipo === "regiao" ? "na região" : "no estado";
}
function doLugar(l: Lugar): string {
  return l.tipo === "regiao" ? "da região" : "do estado";
}

function linkCidade(m: { codigo: string; nome: string }): string {
  return `<a href="${esc(hashMunicipio(m.codigo, m.nome))}">${esc(m.nome)}</a>`;
}

function linkEstado(uf: string, nome: string): string {
  return `<a href="${esc(hashEstado(uf))}">${esc(nome)}</a>`;
}

/**
 * Painel com divulgação progressiva (`<details>`). Aberto = conteúdo
 * imediato; fechado = bloco analítico complementar.
 */
function painelLugar(
  id: string,
  titulo: string,
  resumo: string,
  corpo: string,
  aberto = false,
): string {
  return (
    `<details class="lug-painel lug-painel-ux mun-secao-alvo" id="${esc(id)}"${aberto ? " open" : ""}>` +
    `<summary class="lug-painel-sumario">` +
    `<span class="lug-painel-titulo">${esc(titulo)}</span>` +
    (resumo ? `<span class="lug-painel-resumo">${esc(resumo)}</span>` : "") +
    `</summary>` +
    `<div class="lug-painel-corpo">${corpo}</div>` +
    `</details>`
  );
}

// ---------- resumo ----------

interface Contexto {
  dados: Dados;
  lugar: Lugar;
  agregado: AgregadoLugar;
  brasil: AgregadoLugar;
}

/**
 * Cartão do resumo. Por padrão escapa `dd` e `sub`.
 * Passe `valorHtml` / `detalheHtml` (já escapados) para incluir links.
 */
function cartao(
  dt: string,
  dd: string,
  sub = "",
  html?: { valorHtml?: string; detalheHtml?: string },
): string {
  const valor = html?.valorHtml ?? esc(dd);
  const detalhe = html?.detalheHtml ?? (sub ? esc(sub) : "");
  return `<div><dt>${esc(dt)}</dt><dd>${valor}${detalhe ? `<span class="sub">${detalhe}</span>` : ""}</dd></div>`;
}

function linkPosicao(href: string, texto: string, titulo: string): string {
  return `<a href="${esc(href)}" class="resumo-posicao-link" title="${esc(titulo)}">${texto}</a>`;
}

function secaoHeroLugar(
  c: Contexto,
  titulo: string,
  extrasAcoes: readonly string[],
): string {
  const { dados, lugar, agregado, brasil } = c;
  const tipos = ordenarTipos(dados.meta.tipos);
  const temaAtivo = temaRotaLugar(window.location.hash);
  const orientacao =
    lugar.tipo === "estado"
      ? htmlOrientacaoEstado(lugar.chave, lugar.nome, temaAtivo)
      : htmlOrientacaoRegiao(lugar.chave, lugar.nome, temaAtivo);
  const acoes =
    lugar.tipo === "estado"
      ? htmlAcoesRapidasEstado(lugar.chave, lugar.nome, extrasAcoes)
      : htmlAcoesRapidasRegiao(lugar.chave, lugar.nome, extrasAcoes);
  const regiaoEstado = lugar.tipo === "estado" ? regiaoDaUf(lugar.chave) : null;
  const tituloHtml =
    lugar.tipo === "estado"
      ? `${esc(lugar.nome)} <span class="lug-hero-uf">${esc(lugar.chave)}</span>`
      : esc(titulo);
  const meta =
    `<p class="municipio-sub mun-hero-meta lug-hero-meta">` +
    (regiaoEstado
      ? `<span class="lug-hero-regiao">${esc(regiaoEstado.nome)}</span>`
      : "") +
    `<span class="sub-info">${formatarInteiro(agregado.municipios)} municípios` +
    (lugar.tipo === "regiao" ? ` · ${lugar.ufs.length} estados` : "") +
    `</span>` +
    `<span class="sep-acao"> · </span>` +
    `<span class="sub-data">Dados de ${esc(formatarMes(dados.frota.mes))} (SENATRAN)</span>` +
    `</p>`;
  return (
    `<header class="municipio-cabecalho mun-hero lug-hero lug-hero-kpis-moderno">` +
    orientacao +
    `<div class="mun-hero-topo lug-hero-topo">` +
    `<div class="mun-hero-identidade lug-hero-identidade">` +
    `<h1 class="municipio-titulo">${tituloHtml}</h1>` +
    meta +
    `</div>` +
    acoes +
    `</div>` +
    `<div class="lug-kpis-ux">` +
    htmlKpisTerritorio(agregado, brasil, dados.frota.colunas, tipos) +
    `</div>` +
    (lugar.tipo === "estado" || lugar.tipo === "regiao"
      ? htmlNavPillsTerritorio(
          { tipo: lugar.tipo, chave: lugar.chave },
          dados.meta.ufs,
          temaAtivo,
        )
      : "") +
    `</header>` +
    // Fora do <header>: sticky só funciona no bloco contendo (.pagina).
    htmlNavSecoesTerritorio(lugar.tipo === "estado" ? "estado" : "regiao")
  );
}

function secaoVisaoGeralLugar(c: Contexto): string {
  const { dados, lugar, agregado: a, brasil: br } = c;
  const ano = dados.meta.populacao.ano;
  const frota = dados.frota;
  const pm = porMil(a.total, a.populacao);
  const pmBr = porMil(br.total, br.populacao);
  const autos = porMil(coluna(frota, a, "AUTOMOVEL"), a.populacao);
  const autosBr = porMil(coluna(frota, br, "AUTOMOVEL"), br.populacao);
  const motos = porMil(coluna(frota, a, "MOTOCICLETA"), a.populacao);
  const motosBr = porMil(coluna(frota, br, "MOTOCICLETA"), br.populacao);
  const partPop = br.populacao > 0 ? (a.populacao / br.populacao) * 100 : null;

  let posicoes: string;
  if (lugar.tipo === "estado") {
    const porUf = resumoPorUf(dados);
    const totais = new Map(
      [...porUf].map(([u, r]) => [u, r.total as number | null]),
    );
    const taxas = new Map([...porUf].map(([u, r]) => [u, r.porMil]));
    const regiao = regiaoDaUf(lugar.chave);
    const pTotal = posicaoEntre(totais, lugar.chave);
    const pMil = posicaoEntre(taxas, lugar.chave);
    const pTotalReg = posicaoEstadoNaRegiao(totais, lugar.chave, regiao);
    const pMilReg = posicaoEstadoNaRegiao(taxas, lugar.chave, regiao);
    const detalheRegiao = (
      p: { posicao: number; de: number } | null,
      indicador: "total" | "por-mil",
    ) =>
      p && regiao
        ? linkPosicao(
            hrefRankingPosicaoEstado(indicador, regiao.slug),
            `${ordinal(p.posicao)} no ${esc(regiao.nome)}`,
            `Abrir ranking de estados da região ${regiao.nome}`,
          )
        : undefined;
    posicoes =
      cartao(
        "Posição entre os estados (total)",
        pTotal ? `${ordinal(pTotal.posicao)} de ${pTotal.de}` : "–",
        "",
        {
          valorHtml: pTotal
            ? linkPosicao(
                hrefRankingPosicaoEstado("total"),
                `${ordinal(pTotal.posicao)} de ${pTotal.de}`,
                "Abrir ranking de estados (total)",
              )
            : undefined,
          detalheHtml: detalheRegiao(pTotalReg, "total"),
        },
      ) +
      cartao(
        "Posição entre os estados (por 1.000 hab.)",
        pMil ? `${ordinal(pMil.posicao)} de ${pMil.de}` : "–",
        "",
        {
          valorHtml: pMil
            ? linkPosicao(
                hrefRankingPosicaoEstado("por-mil"),
                `${ordinal(pMil.posicao)} de ${pMil.de}`,
                "Abrir ranking de estados (por 1.000 hab.)",
              )
            : undefined,
          detalheHtml: detalheRegiao(pMilReg, "por-mil"),
        },
      );
  } else {
    const reg = REGIOES.map((r) => {
      const ag = agregarLugar(dados, r.ufs);
      return [r.slug, ag] as const;
    });
    const pTotal = posicaoEntre(
      new Map(reg.map(([s, ag]) => [s, ag.total as number | null])),
      lugar.chave,
    );
    const pMil = posicaoEntre(
      new Map(reg.map(([s, ag]) => [s, porMil(ag.total, ag.populacao)])),
      lugar.chave,
    );
    posicoes =
      cartao(
        "Posição entre as regiões (total)",
        pTotal ? `${ordinal(pTotal.posicao)} de ${pTotal.de}` : "–",
        "",
        {
          valorHtml: pTotal
            ? linkPosicao(
                HASH_BRASIL,
                `${ordinal(pTotal.posicao)} de ${pTotal.de}`,
                "Abrir visão do Brasil (regiões)",
              )
            : undefined,
        },
      ) +
      cartao(
        "Posição entre as regiões (por 1.000 hab.)",
        pMil ? `${ordinal(pMil.posicao)} de ${pMil.de}` : "–",
        "",
        {
          valorHtml: pMil
            ? linkPosicao(
                HASH_BRASIL,
                `${ordinal(pMil.posicao)} de ${pMil.de}`,
                "Abrir visão do Brasil (regiões)",
              )
            : undefined,
        },
      );
  }

  const escopoBench = lugar.tipo === "estado" ? "estado" : "regiao";
  const benchHtml = htmlBenchmarkTerritorio(
    calcularBenchmarkMotorizacaoTerritorio(dados, escopoBench, lugar.chave),
  );

  const corpo =
    benchHtml +
    `<dl class="resumo resumo-lugar">` +
    cartao(
      `População (${ano})`,
      formatarInteiro(a.populacao),
      partPop === null ? "" : `${pctTxt(partPop)} do Brasil`,
    ) +
    cartao("Veículos por 1.000 hab.", taxa(pm), `Brasil: ${taxa(pmBr)}`) +
    cartao(
      "Automóveis por 1.000 hab.",
      taxa(autos),
      `Brasil: ${taxa(autosBr)}`,
    ) +
    cartao(
      "Motocicletas por 1.000 hab.",
      taxa(motos),
      `Brasil: ${taxa(motosBr)}`,
    ) +
    posicoes +
    cartao(
      "Municípios",
      formatarInteiro(a.municipios),
      lugar.tipo === "regiao" ? `${lugar.ufs.length} estados` : "",
    ) +
    `</dl>` +
    `<div class="lug-resumo-texto" data-resumo><ul class="destaques">${frasesResumo(c, null).join("")}</ul></div>`;

  const resumoPainel =
    `${formatarInteiro(a.municipios)} municípios` +
    (partPop === null ? "" : ` · ${pctTxt(partPop)} do Brasil`);
  return painelLugar("lug-visao", "Visão geral", resumoPainel, corpo, false);
}

function frase(html: string): string {
  return `<li>${html}</li>`;
}

/** Frases "Em resumo". `hist` entra quando a série histórica já foi carregada. */
export function frasesResumo(
  c: Contexto,
  hist: { lugar: number | null; brasil: number | null; desde: string } | null,
): string[] {
  const { dados, lugar, agregado: a, brasil: br } = c;
  const out: string[] = [];
  const nome = esc(lugar.nome);
  const part = br.total > 0 ? (a.total / br.total) * 100 : null;
  const pm = porMil(a.total, a.populacao);
  const pmBr = porMil(br.total, br.populacao);

  if (lugar.tipo === "estado") {
    const porUf = resumoPorUf(dados);
    const p = posicaoEntre(
      new Map([...porUf].map(([u, r]) => [u, r.total as number | null])),
      lugar.chave,
    );
    out.push(
      frase(
        `${nome} tem <strong>${formatarInteiro(a.total)}</strong> veículos, ${pctTxt(part)} da frota do Brasil` +
          (p
            ? `, o que o coloca em <strong>${ordinal(p.posicao)}</strong> entre os ${p.de} estados`
            : "") +
          ".",
      ),
    );
  } else {
    out.push(
      frase(
        `A região ${nome} tem <strong>${formatarInteiro(a.total)}</strong> veículos, ${pctTxt(part)} da frota do Brasil, em ${lugar.ufs.length} estados.`,
      ),
    );
  }

  if (pm !== null && pmBr !== null && pmBr > 0) {
    const dif = (pm / pmBr - 1) * 100;
    const rel =
      Math.abs(dif) < 1
        ? "praticamente igual à"
        : `${umaCasa.format(Math.abs(dif))}% ${dif > 0 ? "acima" : "abaixo"} da`;
    out.push(
      frase(
        `São <strong>${formatarPorMil(pm)}</strong> veículos por 1.000 habitantes, ${rel} média do Brasil (${formatarPorMil(pmBr)}).`,
      ),
    );
  }

  // Concentração
  if (lugar.tipo === "estado" && lugar.chave !== "DF") {
    const top = topMunicipios(a.lista, "total", 1)[0];
    const cap = a.lista.find((m) => m.codigo === CAPITAIS[lugar.chave]);
    if (top && a.total > 0) {
      let txt = `A maior frota é de <strong>${linkCidade(top)}</strong>, com ${formatarInteiro(top.total)} veículos (${pctTxt((top.total / a.total) * 100)} ${doLugar(lugar)}).`;
      if (cap && cap.codigo !== top.codigo)
        txt += ` A capital, ${linkCidade(cap)}, tem ${pctTxt((cap.total / a.total) * 100)}.`;
      else if (cap)
        txt = `A capital, <strong>${linkCidade(cap)}</strong>, concentra ${formatarInteiro(cap.total)} veículos (${pctTxt((cap.total / a.total) * 100)} ${doLugar(lugar)}).`;
      const top3 = topMunicipios(a.lista, "total", 3).reduce(
        (s, m) => s + m.total,
        0,
      );
      txt += ` As 3 maiores cidades somam ${pctTxt((top3 / a.total) * 100)}.`;
      out.push(frase(txt));
    }
  } else if (lugar.tipo === "regiao") {
    const porUf = [...resumoPorUf(dados).values()]
      .filter((r) => lugar.ufs.includes(r.uf))
      .sort((x, y) => y.total - x.total);
    const maior = porUf[0];
    const top = topMunicipios(a.lista, "total", 1)[0];
    if (maior && a.total > 0) {
      let txt = `O estado com mais veículos é <strong>${linkEstado(maior.uf, maior.nome)}</strong>, com ${pctTxt((maior.total / a.total) * 100)} da frota da região.`;
      if (top)
        txt += ` A cidade com mais é <strong>${linkCidade(top)}</strong> (${esc(top.uf)}), com ${pctTxt((top.total / a.total) * 100)}.`;
      out.push(frase(txt));
    }
  }

  // Tipo que mais se destaca em relação ao Brasil
  const tipos = distribuicaoTipos(
    dados.frota,
    ordenarTipos(dados.meta.tipos),
    a,
    br,
  ).filter(
    (t) => t.pct !== null && t.pctBr !== null && t.pctBr >= 0.5 && t.pct > 0,
  );
  if (tipos.length) {
    const acima = [...tipos].sort(
      (x, y) => y.pct! / y.pctBr! - x.pct! / x.pctBr!,
    )[0]!;
    const abaixo = [...tipos].sort(
      (x, y) => x.pct! / x.pctBr! - y.pct! / y.pctBr!,
    )[0]!;
    const partes: string[] = [];
    if (acima.pct! / acima.pctBr! >= 1.05)
      partes.push(
        `<strong>${esc(acima.rotulo.toLowerCase())}</strong> (${pctTxt(acima.pct)} da frota, contra ${pctTxt(acima.pctBr)} no Brasil)`,
      );
    if (abaixo.pct! / abaixo.pctBr! <= 0.95 && abaixo !== acima)
      partes.push(
        `menos <strong>${esc(abaixo.rotulo.toLowerCase())}</strong> (${pctTxt(abaixo.pct)}, contra ${pctTxt(abaixo.pctBr)} no Brasil)`,
      );
    if (partes.length)
      out.push(
        frase(
          `Comparado com o Brasil, ${em(lugar).replace("no ", "o ").replace("na ", "a ")} se destaca por ${partes[0]}` +
            (partes[1] ? ` e por ter ${partes[1]}` : "") +
            ".",
        ),
      );
  }

  if (hist && hist.lugar !== null) {
    const cmp =
      hist.brasil === null
        ? ""
        : Math.abs(hist.lugar - hist.brasil) < 0.5
          ? ", praticamente igual ao Brasil"
          : hist.lugar > hist.brasil
            ? ", acima do Brasil"
            : ", abaixo do Brasil";
    out.push(
      frase(
        `De ${esc(hist.desde)} até hoje, a frota ${hist.lugar >= 0 ? "cresceu" : "diminuiu"} <strong>${umaCasa.format(Math.abs(hist.lugar))}%</strong>` +
          (hist.brasil === null
            ? ""
            : ` (Brasil: ${formatarVariacaoPct(hist.brasil)}${cmp})`) +
          ".",
      ),
    );
  }
  return out;
}

// ---------- tipos ----------

function barraDupla(p: number | null, pbr: number | null, max: number): string {
  const w = (v: number | null) =>
    v === null || max <= 0 ? 0 : (v / max) * 100;
  return (
    `<td class="barra-celula lug-barras" aria-hidden="true">` +
    `<span class="barra-trilha"><span class="lug-barra" style="width:${w(p).toFixed(1)}%"></span></span>` +
    `<span class="barra-trilha"><span class="lug-barra lug-barra-br" style="width:${w(pbr).toFixed(1)}%"></span></span></td>`
  );
}

function botaoCsvTabela(attr: string): string {
  return `<button type="button" class="cmp-link-cidade rm-csv" ${attr}>Baixar CSV</button>`;
}

function botaoOrdemTipos(
  coluna: ColunaOrdemTiposLugar,
  atual: EstadoOrdemTiposLugar,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === atual.coluna;
  const aria = ativo ? (atual.crescente ? "ascending" : "descending") : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar lug-tipos-ordenar${numerico ? "" : " lug-tipos-ordenar-nome"}${ativo ? " ativo" : ""}" data-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.crescente ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function seletorOrdemTipos(ordem: EstadoOrdemTiposLugar): string {
  return (
    `<label class="controle br-ordem-seletor lug-tipos-ordem-seletor"><span>Ordenar por</span><select class="lug-tipos-ordem" aria-label="Ordenar distribuição por tipo">` +
    ORDENS_TIPOS_LUGAR.map(
      (o) =>
        `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    ).join("") +
    `</select></label>`
  );
}

/**
 * Quantas linhas da tabela `lug-tipos` ficam visíveis antes do controle
 * “Mostrar todos os N tipos” (mesmo limite da ficha de município).
 */
export const LIMITE_TIPOS_TABELA_LUGAR = 8;

/** Rótulo do botão recolhido: revela o restante da tabela de tipos. */
export function rotuloMostrarTodosTiposLugar(total: number): string {
  return `Mostrar todos os ${formatarInteiro(total)} tipos`;
}

/** Rótulo do botão expandido: volta ao topo limitado. */
export const ROTULO_RECOLHER_TIPOS_LUGAR = "Mostrar menos tipos";

function corpoTabelaTiposLugar(
  linhas: readonly LinhaTipo[],
  escopoTipo: { uf: string } | { regiao: string },
  /** Índice a partir do qual a linha recebe `lug-tipo-extra` (cauda). */
  inicioExtra: number = Number.POSITIVE_INFINITY,
): string {
  const max = Math.max(0, ...linhas.flatMap((l) => [l.pct ?? 0, l.pctBr ?? 0]));
  return linhas
    .map((l, i) => {
      const dif = razaoVsBrasilTipo(l);
      const href = hrefRankingTipoVeiculo(l.coluna, escopoTipo);
      const title = `Ver ranking de municípios por ${l.rotulo}`;
      const extra = i >= inicioExtra ? ' class="lug-tipo-extra"' : "";
      return (
        `<tr${extra}><th scope="row"><a href="${esc(href)}" class="tabela-posicao-link" title="${esc(title)}">${esc(l.rotulo)}</a></th>` +
        `<td class="num">${formatarInteiro(l.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pctTxt(l.pct)}</td>` +
        `<td class="num" data-rotulo="% no Brasil">${pctTxt(l.pctBr)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(dif)}</td>` +
        barraDupla(l.pct, l.pctBr, max) +
        `</tr>`
      );
    })
    .join("");
}

/**
 * Tabela Tipos de veículo com divulgação progressiva (8 linhas + cauda).
 * Todas as linhas ficam no HTML; a cauda some via CSS até expandir.
 */
export function tabelaTiposLugarHtml(
  linhas: readonly LinhaTipo[],
  ordem: EstadoOrdemTiposLugar,
  total: number,
  escopoTipo: { uf: string } | { regiao: string },
  expandido = false,
): string {
  const ordenadas = ordenarLinhasTiposLugar(linhas, ordem);
  const temCauda = ordenadas.length > LIMITE_TIPOS_TABELA_LUGAR;
  const inicioExtra = temCauda
    ? LIMITE_TIPOS_TABELA_LUGAR
    : Number.POSITIVE_INFINITY;
  const expandAttr = expandido ? "true" : "false";
  const botao = temCauda
    ? `<button type="button" class="lug-tipos-mais" data-lug-tipos-mais ` +
      `aria-expanded="${expandAttr}" ` +
      `data-lug-tipos-total="${ordenadas.length}">` +
      `${esc(expandido ? ROTULO_RECOLHER_TIPOS_LUGAR : rotuloMostrarTodosTiposLugar(ordenadas.length))}` +
      `</button>`
    : "";
  return (
    `<div class="lug-tipos-tabela" data-lug-tipos-expandido="${expandAttr}">` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes lug-tipos">` +
    `<thead><tr>` +
    botaoOrdemTipos("tipo", ordem, "Tipo", false) +
    botaoOrdemTipos("qtd", ordem, "Quantidade") +
    botaoOrdemTipos("pct", ordem, "% da frota") +
    botaoOrdemTipos("pctBr", ordem, "% no Brasil") +
    botaoOrdemTipos("vsBr", ordem, "vs. Brasil") +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead>` +
    `<tbody>${corpoTabelaTiposLugar(ordenadas, escopoTipo, inicioExtra)}</tbody>` +
    `<tfoot><tr><th scope="row">Total</th><td class="num">${formatarInteiro(total)}</td><td class="num">100%</td><td class="num">100%</td><td></td><td></td></tr></tfoot>` +
    `</table></div>` +
    botao +
    `</div>`
  );
}

/**
 * Atualiza wrapper + botão após clique em Mostrar todos / Mostrar menos.
 * Espelha o fluxo da ficha de município (sem redesenhar a tabela).
 */
export function sincronizarExpansaoTiposLugar(
  wrap: HTMLElement,
  botao: HTMLButtonElement,
  expandido: boolean,
): void {
  const attr = expandido ? "true" : "false";
  wrap.setAttribute("data-lug-tipos-expandido", attr);
  botao.setAttribute("aria-expanded", attr);
  const n = Number(botao.getAttribute("data-lug-tipos-total") || "0");
  botao.textContent = expandido
    ? ROTULO_RECOLHER_TIPOS_LUGAR
    : rotuloMostrarTodosTiposLugar(n);
}

function secaoTipos(c: Contexto): string {
  const { dados, lugar } = c;
  const linhas = linhasDistribuicaoTipos(
    dados.frota,
    ordenarTipos(dados.meta.tipos),
    c.agregado,
    c.brasil,
  );
  const escopoTipo =
    lugar.tipo === "estado" ? { uf: lugar.chave } : { regiao: lugar.chave };
  const valores = valoresPorTipoDeLinha(
    dados.frota.colunas,
    c.agregado.colunas,
  );
  const escopoComp = lugar.tipo === "estado" ? "estado" : "regiao";
  // Composição permanece aberta de imediato (uma das 2 seções principais).
  return (
    `<section id="lug-tipos" class="secao mun-secao-alvo lug-secao-aberta" data-lug-tipos-secao>` +
    `<div class="mm-subcabecalho"><h2>Tipos de veículo</h2>${botaoCsvTabela("data-lug-tipos-csv")}</div>` +
    renderizarComposicaoTerritorio(
      valores,
      c.agregado.total,
      escopoComp,
      lugar.chave,
    ) +
    `<div class="lista-controles lug-tipos-controles">${seletorOrdemTipos(ORDEM_PADRAO_TIPOS_LUGAR)}</div>` +
    `<div data-lug-tipos>${tabelaTiposLugarHtml(linhas, ORDEM_PADRAO_TIPOS_LUGAR, c.agregado.total, escopoTipo)}</div>` +
    `<p class="nota lug-legenda-barras"><span class="lug-amostra"></span> % da frota ${doLugar(lugar)} <span class="lug-amostra lug-amostra-br"></span> % da frota do Brasil. Clique no título de uma coluna para ordenar (no celular, use o seletor). O CSV acompanha a ordem ativa.</p></section>`
  );
}

/** Ordenação clicável + CSV na ordem ativa da tabela Distribuição por tipo. */
function ligarOrdenacaoTipos(container: HTMLElement, c: Contexto): void {
  const secao = container.querySelector<HTMLElement>("[data-lug-tipos-secao]");
  if (!secao) return;
  const { dados, lugar } = c;
  const base = linhasDistribuicaoTipos(
    dados.frota,
    ordenarTipos(dados.meta.tipos),
    c.agregado,
    c.brasil,
  );
  const escopoTipo =
    lugar.tipo === "estado" ? { uf: lugar.chave } : { regiao: lugar.chave };
  let ordem: EstadoOrdemTiposLugar = { ...ORDEM_PADRAO_TIPOS_LUGAR };
  let tiposExpandido = false;

  const redesenhar = (manterFoco?: string) => {
    const area = secao.querySelector<HTMLElement>("[data-lug-tipos]");
    if (area) {
      area.innerHTML = tabelaTiposLugarHtml(
        base,
        ordem,
        c.agregado.total,
        escopoTipo,
        tiposExpandido,
      );
    }
    const sel = secao.querySelector<HTMLSelectElement>(".lug-tipos-ordem");
    if (sel) sel.value = ordem.coluna;
    if (manterFoco) {
      secao
        .querySelector<HTMLButtonElement>(
          `.lug-tipos-ordenar[data-ordem="${manterFoco}"]`,
        )
        ?.focus({ preventScroll: true });
    }
  };

  secao.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-lug-tipos-csv]")) {
      baixarCsv(
        nomeArquivoCsvTiposLugar({
          tipo: lugar.tipo === "regiao" ? "regiao" : "estado",
          chave: lugar.chave,
        }),
        csvTiposLugar(ordenarLinhasTiposLugar(base, ordem)),
      );
      return;
    }
    const mais = t?.closest?.("[data-lug-tipos-mais]");
    if (mais instanceof HTMLButtonElement) {
      tiposExpandido = !tiposExpandido;
      const wrap = mais.closest<HTMLElement>(".lug-tipos-tabela");
      if (wrap) sincronizarExpansaoTiposLugar(wrap, mais, tiposExpandido);
      return;
    }
    const b = t?.closest?.(".lug-tipos-ordenar");
    if (!b) return;
    const v = b.getAttribute("data-ordem") ?? "";
    if (!ehColunaOrdemTiposLugar(v)) return;
    ordem = proximaOrdemTiposLugar(ordem, v);
    redesenhar(v);
  });

  secao
    .querySelector<HTMLSelectElement>(".lug-tipos-ordem")
    ?.addEventListener("change", (ev) => {
      const v = (ev.target as HTMLSelectElement).value;
      if (!ehColunaOrdemTiposLugar(v)) return;
      ordem = {
        coluna: v,
        crescente: direcaoInicialOrdemTiposLugar(v),
      };
      redesenhar();
    });
}

// ---------- municípios e estados ----------

function tabelaMunicipios(
  lista: MunicipioLugar[],
  criterio: "total" | "porMil",
  mostrarUf: boolean,
): string {
  const corpo = lista
    .map(
      (m, i) =>
        // Estrela compacta ao lado do link (btn-favorito soIcone); oculta em @media print.
        `<tr><th scope="row">${htmlNomeMunicipioLugar(m, i + 1, { mostrarUf })}</th>` +
        (criterio === "total"
          ? `<td class="num">${formatarInteiro(m.total)}</td><td class="num" data-rotulo="Por 1.000 hab.">${taxa(m.porMil)}</td>`
          : `<td class="num">${taxa(m.porMil)}</td><td class="num" data-rotulo="Veículos">${formatarInteiro(m.total)}</td>`) +
        `<td class="num" data-rotulo="População">${formatarInteiro(m.populacao)}</td></tr>`,
    )
    .join("");
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes lug-tabela-municipios">` +
    `<thead><tr><th scope="col">Município</th>` +
    (criterio === "total"
      ? `<th scope="col" class="num">Veículos</th><th scope="col" class="num">Por 1.000 hab.</th>`
      : `<th scope="col" class="num">Por 1.000 hab.</th><th scope="col" class="num">Veículos</th>`) +
    `<th scope="col" class="num">População</th></tr></thead><tbody>${corpo}</tbody></table></div>`
  );
}

function botaoOrdemMun(
  ordem: OrdemMunicipiosEstado,
  /** Coluna clássica ativa; `null` = indicador especial (nenhuma clássica). */
  atual: OrdemMunicipiosEstado | null,
  rotulo: string,
  numerico = true,
): string {
  const ativo = atual !== null && ordem === atual;
  const info = infoOrdemMunicipiosEstado(ordem);
  const aria = ativo ? (info.crescente ? "ascending" : "descending") : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar lug-mun-ordenar${numerico ? "" : " lug-mun-ordenar-nome"}${ativo ? " ativo" : ""}" data-ordem="${ordem}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${info.crescente ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function seletorOrdemMun(
  valorSelecionado: string,
  incluirIndicadoresDim: boolean,
  tipoPctSlug?: string | null,
): string {
  return (
    `<label class="controle br-ordem-seletor lug-mun-ordem-seletor"><span>Ordenar municípios por</span><select class="lug-mun-ordem">` +
    opcoesSeletorOrdemMunicipiosEstado(incluirIndicadoresDim, tipoPctSlug)
      .map(
        (o) =>
          `<option value="${esc(o.valor)}"${o.valor === valorSelecionado ? " selected" : ""}>${esc(o.rotulo)}</option>`,
      )
      .join("") +
    `</select></label>`
  );
}

/** Cabeçalho de coluna de indicador especial (`idade-media` / pct). */
function botaoOrdemMunIndicador(
  indicador: IndicadorMunicipiosLugar,
  rotulo: string,
  direcao: DirecaoOrdUrl,
): string {
  const crescente = direcao === "asc";
  const aria = ariaSortMunicipiosEstadoComIndicador("indicador", direcao);
  return (
    `<th scope="col" class="num" aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar lug-mun-ordenar ativo" data-ordem="${esc(indicador)}" aria-description="Ordenável">${esc(rotulo)}` +
    ` <span aria-hidden="true">${crescente ? "▲" : "▼"}</span>` +
    `</button></th>`
  );
}

function celulaMunComBarraOpcional(
  m: MunicipioLugar,
  ordem: OrdemMunicipiosEstado,
  coluna: OrdemMunicipiosEstado,
  texto: string,
  maxLider: number,
  dataRotulo?: string,
): string {
  const colunaBarra = ordem === "nome" ? "total" : ordem;
  if (colunaBarra !== coluna) {
    const rotulo = dataRotulo ? ` data-rotulo="${esc(dataRotulo)}"` : "";
    return `<td class="num"${rotulo}>${texto}</td>`;
  }
  return htmlCelulaValorMunicipioEstado(
    texto,
    larguraBarraMunicipioEstado(m, ordem, maxLider),
    dataRotulo,
  );
}

function linhasTabelaMunicipiosEstado(
  linhas: MunicipioLugar[],
  posicoes: ReadonlyMap<string, number>,
  ordem: OrdemMunicipiosEstado,
  maxLider: number,
  mostrarUf: boolean,
): string {
  return linhas
    .map((m) => {
      const pos = posicoes.get(m.codigo) ?? 0;
      // Estrela compacta + badge Capital / Comparar com a capital.
      return (
        `<tr><th scope="row">${htmlNomeMunicipioLugar(m, pos, { mostrarUf })}</th>` +
        celulaMunComBarraOpcional(
          m,
          ordem,
          "total",
          formatarInteiro(m.total),
          maxLider,
        ) +
        celulaMunComBarraOpcional(
          m,
          ordem,
          "porMil",
          taxa(m.porMil),
          maxLider,
          "Por 1.000 hab.",
        ) +
        celulaMunComBarraOpcional(
          m,
          ordem,
          "populacao",
          formatarInteiro(m.populacao),
          maxLider,
          "População",
        ) +
        `</tr>`
      );
    })
    .join("");
}

function tabelaMunicipiosEstadoHtml(
  linhas: MunicipioLugar[],
  ordem: OrdemMunicipiosEstado,
  posicoes: ReadonlyMap<string, number>,
  maxLider: number,
  mostrarUf: boolean,
): string {
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes lug-tabela-municipios">` +
    `<thead><tr>` +
    botaoOrdemMun("nome", ordem, "Município", false) +
    botaoOrdemMun("total", ordem, "Frota total") +
    botaoOrdemMun("porMil", ordem, "Por 1.000 hab.") +
    botaoOrdemMun("populacao", ordem, "População") +
    `</tr></thead><tbody>${linhasTabelaMunicipiosEstado(linhas, posicoes, ordem, maxLider, mostrarUf)}</tbody></table></div>`
  );
}

/** Tabela com coluna de indicador especial ativa (`?indicador=`). */
function tabelaMunicipiosEstadoIndicadorHtml(
  indicador: IndicadorMunicipiosLugar,
  linhas: MunicipioLugar[],
  direcao: DirecaoOrdUrl,
  posicoes: ReadonlyMap<string, number>,
  valores: ReadonlyMap<string, number | null>,
  maxLider: number,
  mostrarUf: boolean,
  tipoPctSlug?: string | null,
): string {
  // Nenhuma coluna clássica ativa — só o indicador carrega aria-sort ≠ none.
  const rotuloColuna =
    indicador === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT && tipoPctSlug
      ? rotuloColunaTipoPctMunicipiosLugar(tipoPctSlug)
      : indicador === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT
        ? ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR
        : indicador === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT
          ? ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR
          : indicador === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT
            ? ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR
            : indicador === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT
              ? ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR
              : ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR;
  const corpo =
    indicador === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT && tipoPctSlug
      ? htmlLinhasMunicipiosEstadoTipoPct(
          linhas,
          posicoes,
          valores,
          maxLider,
          mostrarUf,
          rotuloColuna,
        )
      : indicador === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT
        ? htmlLinhasMunicipiosEstadoEletricosPct(
            linhas,
            posicoes,
            valores,
            maxLider,
            mostrarUf,
          )
        : indicador === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT
          ? htmlLinhasMunicipiosEstadoDieselPct(
              linhas,
              posicoes,
              valores,
              maxLider,
              mostrarUf,
            )
          : indicador === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT
            ? htmlLinhasMunicipiosEstadoFlexPct(
                linhas,
                posicoes,
                valores,
                maxLider,
                mostrarUf,
              )
            : indicador === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT
              ? htmlLinhasMunicipiosEstadoGasolinaPct(
                  linhas,
                  posicoes,
                  valores,
                  maxLider,
                  mostrarUf,
                )
              : htmlLinhasMunicipiosEstadoIdadeMedia(
                  linhas,
                  posicoes,
                  valores,
                  maxLider,
                  mostrarUf,
                );
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes lug-tabela-municipios">` +
    `<thead><tr>` +
    botaoOrdemMun("nome", null, "Município", false) +
    botaoOrdemMunIndicador(indicador, rotuloColuna, direcao) +
    botaoOrdemMun("total", null, "Frota total") +
    botaoOrdemMun("porMil", null, "Por 1.000 hab.") +
    botaoOrdemMun("populacao", null, "População") +
    `</tr></thead><tbody>${corpo}</tbody></table></div>`
  );
}

/** Escopo da tabela completa: um estado ou uma região (com filtro de UF). */
export type EscopoTabelaMunicipios =
  | { tipo: "estado"; uf: string }
  | { tipo: "regiao"; nome: string; slug: string; ufs: readonly string[] };

interface EstadoTabelaMun {
  texto: string;
  uf: string;
  porte: PorteMunicipio;
  /** Só municípios favoritos deste estado/região (local; não vai na URL). */
  somenteFavoritas: boolean;
  ordem: OrdemMunicipiosEstado;
  /**
   * `idade-media` / `eletricos-pct` / `diesel-pct` / `flex-pct` /
   * `gasolina-pct` / `tipo-pct` em `#/estado/<UF>` (`?indicador=`).
   * Null = modo clássico (frota / …).
   */
  indicador: IndicadorMunicipiosLugar | null;
  /** Slug `?tipo=` quando `indicador=tipo-pct` (`automovel`, …). */
  tipoPct: string | null;
  /** Direção de `ord=valor-*` com indicador especial. */
  direcaoValor: DirecaoOrdUrl;
  /** Idades por código IBGE; null = ainda não carregou. */
  idades: Map<string, number | null> | null;
  /** % elétricos/híbridos por código IBGE; null = ainda não carregou. */
  eletricosPct: Map<string, number | null> | null;
  /** % diesel por código IBGE; null = ainda não carregou. */
  dieselPct: Map<string, number | null> | null;
  /** % flex (`alcool-gasolina`) por código IBGE; null = ainda não carregou. */
  flexPct: Map<string, number | null> | null;
  /** % gasolina pura (`gasolina`) por código IBGE; null = ainda não carregou. */
  gasolinaPct: Map<string, number | null> | null;
  /** % do tipo SENATRAN na frota por código IBGE; null = ainda não calculou. */
  tipoPctMapa: Map<string, number | null> | null;
  /** Lazy-load compartilhado de `dim/uf/<UF>.json` (idade + combustível). */
  carregandoDim: boolean;
  erroDim: boolean;
  limite: number;
}

function seletorUfRegiao(ufs: readonly string[], ufAtual: string): string {
  const opts = ufsOrdenadas(ufs);
  return (
    `<label class="controle lug-mun-uf-filtro"><span class="sr-only">Filtrar por UF</span>` +
    `<select class="lug-mun-uf" aria-label="Filtrar por UF">` +
    `<option value=""${ufAtual ? "" : " selected"}>${esc(rotuloTodasUfs(opts.length))}</option>` +
    opts
      .map(
        (u) =>
          `<option value="${esc(u)}"${u === ufAtual ? " selected" : ""}>${esc(u)}</option>`,
      )
      .join("") +
    `</select></label>`
  );
}

function seletorPorteMun(porteAtual: PorteMunicipio): string {
  return (
    `<label class="controle lug-mun-porte-filtro"><span class="sr-only">Porte</span>` +
    `<select class="lug-mun-porte" aria-label="Filtrar por porte populacional">` +
    FAIXAS_PORTE.map(
      (f) =>
        `<option value="${esc(f.slug)}"${f.slug === porteAtual ? " selected" : ""}>${esc(f.rotulo)}</option>`,
    ).join("") +
    `</select></label>`
  );
}

/** Texto da faixa de resumo agregado do recorte filtrado. */
function textoResumoMunicipiosEstado(
  r: ResumoMunicipiosEstado,
  escopo: EscopoTabelaMunicipios,
): string {
  const partes: string[] = [
    formatarInteiro(r.municipios) +
      (r.municipios === 1 ? " município" : " municípios"),
    formatarInteiro(r.populacao) + " hab.",
    formatarInteiro(r.frota) + " veículos",
  ];
  if (r.porMil !== null)
    partes.push(formatarPorMil(r.porMil) + " por 1.000 hab.");
  if (r.pctEscopo !== null) {
    const onde = escopo.tipo === "estado" ? "do estado" : "da região";
    partes.push(pctUmaCasa.format(r.pctEscopo) + "% da frota " + onde);
  }
  return partes.join(" • ");
}

/** Busca, UF (região), porte ou favoritas ativos — aí a faixa de resumo faz sentido. */
function filtroMunicipiosEstadoAtivo(estado: EstadoTabelaMun): boolean {
  return (
    estado.texto.trim() !== "" ||
    estado.uf !== "" ||
    estado.porte !== "" ||
    estado.somenteFavoritas
  );
}

/** Tabela completa de municípios (estado ou região): filtro, ordenação e "Mostrar mais". */
export function montarTabelaMunicipiosEstado(
  el: HTMLElement,
  lista: MunicipioLugar[],
  escopo: EscopoTabelaMunicipios,
  frota?: Pick<Frota, "colunas" | "municipios">,
): void {
  const controles = controlesListaMunicipiosVisiveis(lista.length);
  const mostrarUf = escopo.tipo === "regiao";
  const ufsRegiao = escopo.tipo === "regiao" ? escopo.ufs : [];
  const frotaTotalEscopo = lista.reduce((s, m) => s + m.total, 0);
  const totalMunicipiosEscopo = lista.length;
  const setFav = new Set(lerFavoritos());
  const qtdFavNoLugar = contarFavoritasNoLugar(lista, setFav);
  const escopoUrl: EscopoUrlMunicipiosLugar =
    escopo.tipo === "estado"
      ? { tipo: "estado", uf: escopo.uf }
      : { tipo: "regiao", slug: escopo.slug };
  const incluirIndicadoresDim = escopo.tipo === "estado";
  const hashInicial = window.location.hash;
  const indicadorInicial = incluirIndicadoresDim
    ? lerIndicadorMunicipiosLugar(hashInicial)
    : null;
  const tipoPctInicial =
    indicadorInicial === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT
      ? lerTipoMunicipiosLugar(hashInicial)
      : null;
  // Carregamento inicial: ?q=,
  // ?indicador=idade-media|eletricos-pct|diesel-pct|flex-pct|gasolina-pct|
  // tipo-pct (+ ?tipo=) e ?ord=.
  const estado: EstadoTabelaMun = {
    texto: lerBuscaMunicipiosLugar(hashInicial),
    uf: "",
    porte: "",
    somenteFavoritas: false,
    ordem: indicadorInicial ? "total" : lerOrdMunicipiosLugar(hashInicial),
    indicador: indicadorInicial,
    tipoPct: tipoPctInicial,
    direcaoValor: lerDirecaoValorIndicadorMunicipiosLugar(hashInicial),
    idades: null,
    eletricosPct: null,
    dieselPct: null,
    flexPct: null,
    gasolinaPct: null,
    tipoPctMapa:
      tipoPctInicial && frota
        ? tipoPctPorMunicipio(frota, tipoPctInicial)
        : null,
    carregandoDim: false,
    erroDim: false,
    limite: limiteInicialMunicipios(lista.length),
  };
  const incluirUfNaBusca = escopo.tipo === "regiao";
  const rotuloBusca = incluirUfNaBusca
    ? "Filtrar município ou UF"
    : "Filtrar município";
  const favoritasAtivas = () =>
    estado.somenteFavoritas && qtdFavNoLugar > 0 ? setFav : undefined;
  const mapaIndicadorAtivo = (): Map<string, number | null> | null => {
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA)
      return estado.idades;
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT)
      return estado.eletricosPct;
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT)
      return estado.dieselPct;
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT)
      return estado.flexPct;
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT)
      return estado.gasolinaPct;
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT)
      return estado.tipoPctMapa;
    return null;
  };
  const filtradosAgora = () => {
    const mapa = mapaIndicadorAtivo();
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA && mapa) {
      return prepararMunicipiosEstadoIdadeMedia(
        lista,
        estado.texto,
        mapa,
        estado.direcaoValor === "asc",
        estado.uf || null,
        estado.porte || null,
        favoritasAtivas(),
        incluirUfNaBusca,
      );
    }
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT && mapa) {
      return prepararMunicipiosEstadoEletricosPct(
        lista,
        estado.texto,
        mapa,
        estado.direcaoValor === "asc",
        estado.uf || null,
        estado.porte || null,
        favoritasAtivas(),
        incluirUfNaBusca,
      );
    }
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT && mapa) {
      return prepararMunicipiosEstadoDieselPct(
        lista,
        estado.texto,
        mapa,
        estado.direcaoValor === "asc",
        estado.uf || null,
        estado.porte || null,
        favoritasAtivas(),
        incluirUfNaBusca,
      );
    }
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT && mapa) {
      return prepararMunicipiosEstadoFlexPct(
        lista,
        estado.texto,
        mapa,
        estado.direcaoValor === "asc",
        estado.uf || null,
        estado.porte || null,
        favoritasAtivas(),
        incluirUfNaBusca,
      );
    }
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT && mapa) {
      return prepararMunicipiosEstadoGasolinaPct(
        lista,
        estado.texto,
        mapa,
        estado.direcaoValor === "asc",
        estado.uf || null,
        estado.porte || null,
        favoritasAtivas(),
        incluirUfNaBusca,
      );
    }
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT && mapa) {
      return prepararMunicipiosEstadoTipoPct(
        lista,
        estado.texto,
        mapa,
        estado.direcaoValor === "asc",
        estado.uf || null,
        estado.porte || null,
        favoritasAtivas(),
        incluirUfNaBusca,
      );
    }
    return prepararMunicipiosEstado(
      lista,
      estado.texto,
      estado.ordem,
      null,
      estado.uf || null,
      estado.porte || null,
      favoritasAtivas(),
      incluirUfNaBusca,
    );
  };
  /** `#N` na ordenação ativa no escopo completo — não renumerado ao filtrar/paginar. */
  const posicoesAtivasAgora = () => {
    const mapa = mapaIndicadorAtivo();
    if (estado.indicador && mapa) {
      return mapaPosicoesAtivasMunicipios(lista, {
        valores: mapa,
        crescente: estado.direcaoValor === "asc",
      });
    }
    return mapaPosicoesAtivasMunicipios(lista, { ordem: estado.ordem });
  };
  const valorSeletor = () => estado.indicador ?? estado.ordem;
  const escopoCsv =
    escopo.tipo === "estado"
      ? { tipo: "estado" as const, uf: escopo.uf }
      : { tipo: "regiao" as const, slug: escopo.slug };

  el.innerHTML =
    `<section class="secao lug-todos-municipios"><h3>Todos os municípios${lista.length === 1 ? "" : ` (${formatarInteiro(lista.length)})`}</h3>` +
    (lista.length === 1 && escopo.tipo === "estado" && escopo.uf === "DF"
      ? `<p>O Distrito Federal é um único município.</p>`
      : "") +
    (controles.busca
      ? `<div class="lista-controles lug-mun-controles">` +
        `<label class="sr-only" for="lug-mun-busca">${esc(rotuloBusca)}</label>` +
        `<div class="lug-mun-busca-wrap">` +
        `<input id="lug-mun-busca" type="search" name="q" placeholder="${esc(rotuloBusca)}..." autocomplete="off" enterkeyhint="search" aria-label="${esc(rotuloBusca)}" aria-controls="lug-mun-contagem" />` +
        `<button type="button" class="filtro-limpar" data-lug-mun-limpar hidden>Limpar</button>` +
        `</div>` +
        (mostrarUf ? seletorUfRegiao(ufsRegiao, estado.uf) : "") +
        seletorPorteMun(estado.porte) +
        seletorOrdemMun(valorSeletor(), incluirIndicadoresDim, estado.tipoPct) +
        (qtdFavNoLugar > 0
          ? `<label class="rm-favoritas"><input type="checkbox" data-lug-favoritas /> Só favoritas (${formatarInteiro(qtdFavNoLugar)})</label>`
          : "") +
        `</div>`
      : "") +
    `<p id="lug-mun-contagem" class="nota lug-mun-contagem" aria-live="polite"></p>` +
    `<p class="rm-resumo-recorte lug-mun-resumo" aria-live="polite" hidden></p>` +
    `<div class="rm-acoes lug-mun-acoes"></div>` +
    `<div class="lug-mun-tabela"></div>` +
    (controles.mostrarMais
      ? `<button type="button" class="botao-mais lug-mun-mais" hidden>Mostrar mais</button>`
      : "") +
    `<p class="nota lug-mun-nota">Clique no município para abrir a página dele. O #N é a posição na ordenação ativa no estado/região (não muda ao filtrar ou paginar). Para ordenar, clique no título de uma coluna` +
    (controles.busca ? " ou use o seletor" : "") +
    `. A mini-barra compara com o líder da ordenação ativa. Comparar top e o CSV acompanham o filtro, os demais controles e a ordem ativa.</p></section>`;

  const busca = el.querySelector<HTMLInputElement>("#lug-mun-busca");
  if (busca && estado.texto) busca.value = estado.texto;
  const selUf = el.querySelector<HTMLSelectElement>(".lug-mun-uf");
  const selPorte = el.querySelector<HTMLSelectElement>(".lug-mun-porte");
  const sel = el.querySelector<HTMLSelectElement>(".lug-mun-ordem");
  const chkFav = el.querySelector<HTMLInputElement>("[data-lug-favoritas]");
  const contagem = el.querySelector<HTMLElement>(".lug-mun-contagem")!;
  const resumoEl = el.querySelector<HTMLElement>(".lug-mun-resumo")!;
  const acoes = el.querySelector<HTMLElement>(".lug-mun-acoes")!;
  const area = el.querySelector<HTMLElement>(".lug-mun-tabela")!;
  const mais = el.querySelector<HTMLButtonElement>(".lug-mun-mais");
  const notaEl = el.querySelector<HTMLElement>(".lug-mun-nota");

  let cargaDimSeq = 0;

  /** SEO de `#/estado/<UF>?indicador=` / `?ord=` após replaceState (sem hashchange). */
  const sincronizarSeoEstado = () => {
    if (escopo.tipo !== "estado") return;
    aplicarMetaSeo(
      metaDocumentEstado(escopo.uf, { hash: window.location.hash }),
    );
  };

  const sincronizarUrl = () => {
    if (estado.indicador) {
      sincronizarUrlMunicipiosLugar(escopoUrl, estado.texto, {
        indicador: estado.indicador,
        direcaoValor: estado.direcaoValor,
        tipo:
          estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT
            ? estado.tipoPct
            : null,
      });
      return;
    }
    sincronizarUrlMunicipiosLugar(escopoUrl, estado.texto, {
      ord: estado.ordem,
      indicador: null,
    });
  };

  const mapaProntoParaIndicador = (ind: IndicadorMunicipiosLugar): boolean => {
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA)
      return estado.idades !== null;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT)
      return estado.eletricosPct !== null;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT)
      return estado.dieselPct !== null;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT)
      return estado.flexPct !== null;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT)
      return estado.gasolinaPct !== null;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT)
      return estado.tipoPctMapa !== null;
    return false;
  };

  const garantirDimIndicador = () => {
    if (
      !estado.indicador ||
      escopo.tipo !== "estado" ||
      mapaProntoParaIndicador(estado.indicador) ||
      estado.carregandoDim
    ) {
      return;
    }
    // tipo-pct usa a frota já carregada — sem lazy-load de dim/uf.
    if (estado.indicador === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT) {
      if (frota && estado.tipoPct) {
        estado.tipoPctMapa = tipoPctPorMunicipio(frota, estado.tipoPct);
        resetLimite();
        redesenhar();
      }
      return;
    }
    const seq = ++cargaDimSeq;
    estado.carregandoDim = true;
    estado.erroDim = false;
    redesenhar();
    void Promise.all([carregarMetaDim(), carregarUfDim(escopo.uf)])
      .then(([meta, ufDim]) => {
        if (seq !== cargaDimSeq || !el.isConnected) return;
        estado.idades = idadeMediaPorMunicipio(ufDim, meta);
        estado.eletricosPct = eletricosPctPorMunicipio(ufDim, meta);
        estado.dieselPct = dieselPctPorMunicipio(ufDim, meta);
        estado.flexPct = flexPctPorMunicipio(ufDim, meta);
        estado.gasolinaPct = gasolinaPctPorMunicipio(ufDim, meta);
        estado.carregandoDim = false;
        estado.erroDim = false;
        resetLimite();
        redesenhar();
      })
      .catch((erro) => {
        console.error(erro);
        if (seq !== cargaDimSeq || !el.isConnected) return;
        estado.carregandoDim = false;
        estado.erroDim = true;
        redesenhar();
      });
  };

  const notaIndicadorAtivo = (ind: IndicadorMunicipiosLugar): string => {
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT && estado.tipoPct) {
      const rotulo = rotuloColunaTipoPctMunicipiosLugar(estado.tipoPct);
      return (
        "Clique no município para abrir a página dele. O #N é a posição na ordenação ativa (não muda ao filtrar ou paginar). " +
        `${rotulo} na frota a partir das contagens oficiais da SENATRAN por tipo de veículo. ` +
        `Clique em ${rotulo} para alternar entre maior e menor participação.`
      );
    }
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT) {
      return (
        "Clique no município para abrir a página dele. O #N é a posição na ordenação ativa (não muda ao filtrar ou paginar). " +
        "% de elétricos e híbridos na frota a partir do combustível informado pela SENATRAN (mesmo grupo do ranking territorial). " +
        "Clique em % de elétricos e híbridos para alternar entre maior e menor participação."
      );
    }
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT) {
      return (
        "Clique no município para abrir a página dele. O #N é a posição na ordenação ativa (não muda ao filtrar ou paginar). " +
        "% de veículos a diesel na frota a partir do combustível informado pela SENATRAN (categoria Diesel, slug diesel). " +
        "Clique em % de diesel para alternar entre maior e menor participação."
      );
    }
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT) {
      return (
        "Clique no município para abrir a página dele. O #N é a posição na ordenação ativa (não muda ao filtrar ou paginar). " +
        "% de veículos flex na frota a partir do combustível informado pela SENATRAN (categoria Álcool / Gasolina (flex), slug alcool-gasolina). " +
        "Clique em % de flex para alternar entre maior e menor participação."
      );
    }
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT) {
      return (
        "Clique no município para abrir a página dele. O #N é a posição na ordenação ativa (não muda ao filtrar ou paginar). " +
        "% de veículos a gasolina pura na frota a partir do combustível informado pela SENATRAN (categoria Gasolina, slug gasolina). " +
        "Clique em % de gasolina para alternar entre maior e menor participação."
      );
    }
    return (
      "Clique no município para abrir a página dele. O #N é a posição na ordenação ativa (não muda ao filtrar ou paginar). " +
      "Idade média da frota em anos a partir do ano de fabricação informado pela SENATRAN (veículos sem ano ficam de fora da média). " +
      "Clique em Idade média da frota para alternar entre frota mais antiga e mais nova."
    );
  };

  const rotuloCarregandoIndicador = (ind: IndicadorMunicipiosLugar): string => {
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT && estado.tipoPct)
      return `Carregando ${rotuloColunaTipoPctMunicipiosLugar(estado.tipoPct)}…`;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT)
      return "Carregando % de elétricos e híbridos…";
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT)
      return "Carregando % de diesel…";
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT)
      return "Carregando % de flex…";
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT)
      return "Carregando % de gasolina…";
    return "Carregando idade média da frota…";
  };

  const rotuloErroIndicador = (ind: IndicadorMunicipiosLugar): string => {
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT && estado.tipoPct)
      return rotuloColunaTipoPctMunicipiosLugar(estado.tipoPct);
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT)
      return ROTULO_COLUNA_ELETRICOS_PCT_MUNICIPIOS_LUGAR;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT)
      return ROTULO_COLUNA_DIESEL_PCT_MUNICIPIOS_LUGAR;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT)
      return ROTULO_COLUNA_FLEX_PCT_MUNICIPIOS_LUGAR;
    if (ind === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT)
      return ROTULO_COLUNA_GASOLINA_PCT_MUNICIPIOS_LUGAR;
    return ROTULO_INDICADOR_IDADE_MEDIA_MUNICIPIOS_LUGAR;
  };

  const redesenhar = (manterFoco?: string) => {
    const indAtivo = estado.indicador;
    const mapa = mapaIndicadorAtivo();
    const posicoesAtivas = posicoesAtivasAgora();
    if (notaEl) {
      notaEl.textContent = indAtivo
        ? notaIndicadorAtivo(indAtivo)
        : "Clique no município para abrir a página dele. O #N é a posição na ordenação ativa no estado/região (não muda ao filtrar ou paginar). Para ordenar, clique no título de uma coluna" +
          (controles.busca ? " ou use o seletor" : "") +
          ". A mini-barra compara com o líder da ordenação ativa. Comparar top e o CSV acompanham o filtro, os demais controles e a ordem ativa.";
    }

    if (indAtivo && estado.carregandoDim && !mapa) {
      contagem.textContent = rotuloCarregandoIndicador(indAtivo);
      resumoEl.hidden = true;
      resumoEl.textContent = "";
      acoes.hidden = true;
      acoes.innerHTML = "";
      area.setAttribute("aria-busy", "true");
      area.innerHTML = `<div class="lug-mun-idade-carregando">${renderizarSkeletonLista(6)}</div>`;
      if (mais) mais.hidden = true;
      if (sel) sel.value = valorSeletor();
      return;
    }

    if (indAtivo && estado.erroDim && !mapa) {
      contagem.textContent = "";
      resumoEl.hidden = true;
      acoes.hidden = true;
      acoes.innerHTML = "";
      area.removeAttribute("aria-busy");
      area.innerHTML = markupSecaoErroRede(rotuloErroIndicador(indAtivo));
      ligarErroRede(area, () => {
        estado.erroDim = false;
        garantirDimIndicador();
      });
      if (mais) mais.hidden = true;
      if (sel) sel.value = valorSeletor();
      return;
    }

    const filtrados = filtradosAgora();
    const filtrando = filtroMunicipiosEstadoAtivo(estado);
    if (estado.limite > filtrados.length) estado.limite = filtrados.length;
    if (estado.limite < limiteInicialMunicipios(filtrados.length))
      estado.limite = limiteInicialMunicipios(filtrados.length);
    const visiveis = fatiarMunicipiosEstado(filtrados, estado.limite);
    const contagemBase = textoContagemMunicipios(
      visiveis.length,
      filtrados.length,
      totalMunicipiosEscopo,
      filtrando,
    );
    const contagemTxt =
      filtrando && filtrados.length > 0
        ? contagemBase + " (posição mantida no estado/região)"
        : contagemBase;
    const temTextoBusca = estado.texto.trim() !== "";
    // Com texto, o Limpar fica só ao lado do campo; sem texto, na contagem
    // (porte / UF / favoritas).
    const limparContagem =
      filtrando && filtrados.length > 0 && !temTextoBusca
        ? " " + botaoLimparFiltroRanking("data-lug-mun-limpar", "Limpar")
        : "";
    contagem.innerHTML = esc(contagemTxt) + limparContagem;
    const botaoLimparBusca = el.querySelector<HTMLButtonElement>(
      ".lug-mun-busca-wrap [data-lug-mun-limpar]",
    );
    if (botaoLimparBusca) botaoLimparBusca.hidden = !temTextoBusca;
    const mostrarResumo = filtrando && filtrados.length > 0;
    if (mostrarResumo) {
      const r = resumirMunicipiosEstado(
        filtrados,
        frotaTotalEscopo,
        totalMunicipiosEscopo,
      );
      resumoEl.textContent = textoResumoMunicipiosEstado(r, escopo);
      resumoEl.hidden = false;
    } else {
      resumoEl.textContent = "";
      resumoEl.hidden = true;
    }
    const maxLider =
      indAtivo === INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA && estado.idades
        ? maxLiderIdadeMediaMunicipios(lista, estado.idades)
        : indAtivo === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT &&
            estado.eletricosPct
          ? maxLiderEletricosPctMunicipios(lista, estado.eletricosPct)
          : indAtivo === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT &&
              estado.dieselPct
            ? maxLiderDieselPctMunicipios(lista, estado.dieselPct)
            : indAtivo === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT && estado.flexPct
              ? maxLiderFlexPctMunicipios(lista, estado.flexPct)
              : indAtivo === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT &&
                  estado.gasolinaPct
                ? maxLiderGasolinaPctMunicipios(lista, estado.gasolinaPct)
                : indAtivo === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT &&
                    estado.tipoPctMapa
                  ? maxLiderTipoPctMunicipios(lista, estado.tipoPctMapa)
                  : maxLiderOrdenacaoMunicipios(lista, estado.ordem);
    area.removeAttribute("aria-busy");
    if (filtrados.length > 0) {
      const cmp = atalhoCompararTopMunicipios(filtrados);
      const links: string[] = [];
      if (cmp)
        links.push(
          `<a class="cmp-link-cidade" href="${esc(cmp.href)}" data-lug-mun-comparar>${esc(cmp.rotulo)}</a>`,
        );
      const botaoAleatoria = botaoCidadeAleatoriaTabela(filtrados);
      if (botaoAleatoria) links.push(botaoAleatoria);
      const botaoDuelo = botaoSortearDueloMunicipiosTabela(filtrados);
      if (botaoDuelo) links.push(botaoDuelo);
      links.push(
        `<button type="button" class="cmp-link-cidade rm-csv" data-lug-mun-csv title="Baixar a lista de municípios em CSV (filtro e ordem ativos)">Baixar CSV</button>`,
      );
      acoes.innerHTML = links.join("");
      acoes.hidden = false;
      area.innerHTML =
        indAtivo && mapa
          ? tabelaMunicipiosEstadoIndicadorHtml(
              indAtivo,
              visiveis,
              estado.direcaoValor,
              posicoesAtivas,
              mapa,
              maxLider,
              mostrarUf,
              estado.tipoPct,
            )
          : tabelaMunicipiosEstadoHtml(
              visiveis,
              estado.ordem,
              posicoesAtivas,
              maxLider,
              mostrarUf,
            );
    } else {
      acoes.innerHTML = filtrando
        ? `<p class="rm-vazio">Nenhum município encontrado. ` +
          botaoLimparFiltroRanking("data-lug-mun-limpar", "Limpar busca") +
          `</p>` +
          `<button type="button" class="cmp-link-cidade rm-csv" data-lug-mun-csv disabled title="Baixar a lista de municípios em CSV (filtro e ordem ativos)">Baixar CSV</button>`
        : "";
      acoes.hidden = !filtrando;
      area.innerHTML = "";
    }
    const csvMun = el.querySelector<HTMLButtonElement>("[data-lug-mun-csv]");
    if (csvMun) csvMun.disabled = filtrados.length === 0;
    if (sel) sel.value = valorSeletor();
    if (selUf) selUf.value = estado.uf;
    if (selPorte) selPorte.value = estado.porte;
    if (chkFav) chkFav.checked = estado.somenteFavoritas;
    if (mais) {
      const rotuloMais = rotuloBotaoMaisMunicipios(
        estado.limite,
        filtrados.length,
      );
      if (rotuloMais === null) {
        mais.hidden = true;
      } else {
        mais.hidden = false;
        mais.textContent = rotuloMais;
      }
    }
    if (manterFoco)
      el.querySelector<HTMLButtonElement>(
        `.lug-mun-ordenar[data-ordem="${manterFoco}"]`,
      )?.focus({ preventScroll: true });
  };

  const resetLimite = () => {
    estado.limite = limiteInicialMunicipios(filtradosAgora().length);
  };

  const ativarIndicadorEspecial = (
    indicador: IndicadorMunicipiosLugar,
    direcao: DirecaoOrdUrl = "desc",
    tipoSlug?: string | null,
  ) => {
    estado.indicador = indicador;
    estado.direcaoValor = direcao;
    if (indicador === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT) {
      estado.tipoPct = tipoSlug ?? estado.tipoPct;
      if (frota && estado.tipoPct) {
        estado.tipoPctMapa = tipoPctPorMunicipio(frota, estado.tipoPct);
      }
    } else {
      estado.tipoPct = null;
    }
    sincronizarUrl();
    sincronizarSeoEstado();
    if (mapaProntoParaIndicador(indicador)) {
      resetLimite();
      redesenhar(indicador);
      return;
    }
    garantirDimIndicador();
  };

  const ativarOrdemClassica = (ordem: OrdemMunicipiosEstado) => {
    estado.indicador = null;
    estado.tipoPct = null;
    estado.ordem = ordem;
    estado.carregandoDim = false;
    sincronizarUrl();
    sincronizarSeoEstado();
    resetLimite();
    redesenhar(ordem);
  };

  const limparFiltros = () => {
    estado.texto = "";
    estado.uf = "";
    estado.porte = "";
    estado.somenteFavoritas = false;
    if (busca) busca.value = "";
    if (selUf) selUf.value = "";
    if (selPorte) selPorte.value = "";
    if (chkFav) chkFav.checked = false;
    sincronizarUrl();
    resetLimite();
    redesenhar();
    busca?.focus({ preventScroll: true });
  };

  const aoBuscar = () => {
    estado.texto = busca?.value ?? "";
    sincronizarUrl();
    resetLimite();
    redesenhar();
  };
  busca?.addEventListener("input", aoBuscar);
  busca?.addEventListener("search", aoBuscar);
  selUf?.addEventListener("change", () => {
    estado.uf = selUf.value.toUpperCase();
    resetLimite();
    redesenhar();
  });
  selPorte?.addEventListener("change", () => {
    estado.porte = selPorte.value as PorteMunicipio;
    resetLimite();
    redesenhar();
  });
  chkFav?.addEventListener("change", () => {
    estado.somenteFavoritas = chkFav.checked;
    resetLimite();
    redesenhar();
  });
  sel?.addEventListener("change", () => {
    const v = sel.value;
    if (
      (v === INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA ||
        v === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT ||
        v === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT ||
        v === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT ||
        v === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT ||
        v === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT) &&
      incluirIndicadoresDim
    ) {
      ativarIndicadorEspecial(
        v,
        "desc",
        v === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT ? estado.tipoPct : null,
      );
      return;
    }
    if (!ehOrdemMunicipiosEstado(v)) return;
    ativarOrdemClassica(v);
  });
  el.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-lug-mun-limpar]")) {
      limparFiltros();
      return;
    }
    if (t?.closest?.("[data-est-mun-aleatoria]")) {
      const hash = sortearMunicipioTabela(filtradosAgora());
      if (hash) window.location.hash = hash;
      return;
    }
    if (t?.closest?.("[data-est-mun-duelo]")) {
      const hash = sortearDueloMunicipiosTabela(filtradosAgora());
      if (hash) window.location.hash = hash;
      return;
    }
    if (t?.closest?.("[data-lug-mun-csv]")) {
      const filtrados = filtradosAgora();
      if (!filtrados.length) return;
      baixarCsv(
        nomeArquivoCsvMunicipiosEstado(
          escopoCsv,
          estado.uf || null,
          estado.porte || null,
          estado.somenteFavoritas,
          estado.texto,
        ),
        csvMunicipiosEstado(filtrados, { posicoes: posicoesAtivasAgora() }),
      );
      return;
    }
    const b = t?.closest?.(".lug-mun-ordenar");
    if (b) {
      const v = b.getAttribute("data-ordem") ?? "";
      if (
        (v === INDICADOR_MUNICIPIOS_LUGAR_IDADE_MEDIA ||
          v === INDICADOR_MUNICIPIOS_LUGAR_ELETRICOS_PCT ||
          v === INDICADOR_MUNICIPIOS_LUGAR_DIESEL_PCT ||
          v === INDICADOR_MUNICIPIOS_LUGAR_FLEX_PCT ||
          v === INDICADOR_MUNICIPIOS_LUGAR_GASOLINA_PCT ||
          v === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT) &&
        incluirIndicadoresDim
      ) {
        if (estado.indicador === v) {
          // Mesma coluna: inverte direção (asc ↔ desc).
          ativarIndicadorEspecial(
            v,
            estado.direcaoValor === "asc" ? "desc" : "asc",
            v === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT ? estado.tipoPct : null,
          );
        } else {
          ativarIndicadorEspecial(
            v,
            "desc",
            v === INDICADOR_MUNICIPIOS_LUGAR_TIPO_PCT ? estado.tipoPct : null,
          );
        }
        return;
      }
      if (!ehOrdemMunicipiosEstado(v)) return;
      ativarOrdemClassica(v);
      return;
    }
    if (!t?.closest?.(".lug-mun-mais")) return;
    const filtrados = filtradosAgora();
    const prox = proximoLimiteMunicipios(estado.limite, filtrados.length);
    if (prox === null) return;
    estado.limite = prox;
    redesenhar();
  });
  if (estado.indicador) {
    garantirDimIndicador();
  } else {
    redesenhar();
  }
}

function linkCompararTopMunicipiosSecao(
  lista: MunicipioLugar[],
): { href: string; n: number } | null {
  const top = lista.slice(0, 3).map((m) => m.codigo);
  if (top.length < 2) return null;
  return { href: hashComparar(top), n: top.length };
}

function cabecalhoMunicipiosTop(
  titulo: string,
  lista: MunicipioLugar[],
): string {
  const comparar = linkCompararTopMunicipiosSecao(lista);
  return (
    `<div class="mm-subcabecalho"><h4>${esc(titulo)}</h4>` +
    (comparar
      ? `<a class="cmp-link-cidade" href="${esc(comparar.href)}">Comparar top ${comparar.n}</a>`
      : "") +
    `</div>`
  );
}

/** Cartão compacto de outro estado da região (mesmo visual de porte parecido). */
function cartaoOutroEstado(e: OutroEstadoRegiao): string {
  const frota = formatarInteiro(e.total);
  const metas: { rotulo: string; valor: string }[] = [
    { rotulo: "População", valor: formatarInteiro(e.populacao) },
  ];
  if (e.porMil !== null) {
    metas.push({
      rotulo: "Veículos/1.000 hab.",
      valor: formatarPorMil(e.porMil),
    });
  }
  return htmlCartaoOutroEstadoRegiao(e, frota, metas);
}

/**
 * Cartões de estados vizinhos no ranking nacional por frota
 * (divulgação progressiva via `htmlSecaoEstadosFrotaParecida`).
 * Só em `#/estado/<uf>` (não na página de região).
 */
function secaoEstadosFrotaParecida(c: Contexto): string {
  if (c.lugar.tipo !== "estado") return "";
  const porUf = resumoPorUf(c.dados);
  const atualResumo = porUf.get(c.lugar.chave);
  if (!atualResumo) return "";

  const atual: EstadoFrota = {
    uf: atualResumo.uf,
    nome: atualResumo.nome,
    total: atualResumo.total,
  };
  const todos: EstadoFrota[] = [...porUf.values()].map((r) => ({
    uf: r.uf,
    nome: r.nome,
    total: r.total,
  }));
  return htmlSecaoEstadosFrotaParecida({
    nomeAtual: atual.nome,
    ufAtual: atual.uf,
    totalAtual: atual.total,
    resultado: estadosFrotaParecida(atual, todos),
  });
}

/**
 * Seção "Outros estados do/da <Região>" só em `#/estado/<uf>`.
 * Reaproveita as classes `pp-*` (claro, escuro e impressão).
 */
function secaoOutrosEstadosDaRegiao(c: Contexto): string {
  if (c.lugar.tipo !== "estado") return "";
  const r: OutrosEstadosDaRegiao | null = outrosEstadosDaRegiao(
    c.dados,
    c.lugar.chave,
  );
  if (!r || r.estados.length === 0) return "";
  const titulo = `Outros estados do ${r.regiao.nome}`;
  const rotuloTop = rotuloCompararOutrosEstados(r.estados);
  const botaoTop =
    r.hashCompararTop && rotuloTop
      ? `<a class="cmp-link-cidade pp-botao-top2" href="${esc(r.hashCompararTop)}">${esc(rotuloTop)}</a>`
      : "";
  const verTodos =
    r.totalNaRegiao > r.estados.length
      ? `<a href="${esc(r.hashRegiao)}">Ver todos no ${esc(r.regiao.nome)} →</a>`
      : "";
  const notaRodape =
    verTodos || (r.hashCompararTop && rotuloTop)
      ? `<p class="nota pp-rodape-outros">` +
        (r.hashCompararTop && rotuloTop
          ? `<a class="cmp-link-cidade" href="${esc(r.hashCompararTop)}">${esc(rotuloTop)}</a>`
          : "") +
        (verTodos
          ? (r.hashCompararTop && rotuloTop ? " · " : "") + verTodos
          : "") +
        `</p>`
      : "";
  return (
    `<section class="secao pp-secao lug-outros-estados" aria-labelledby="lug-outros-titulo">` +
    `<div class="pp-cabecalho">` +
    `<div class="pp-titulos">` +
    `<h3 id="lug-outros-titulo">${esc(titulo)}</h3>` +
    `<p class="pp-subtitulo">Mesma região · comparação rápida</p>` +
    `</div>${botaoTop}</div>` +
    `<ul class="pp-lista">` +
    r.estados.map(cartaoOutroEstado).join("") +
    `</ul>` +
    notaRodape +
    `</section>`
  );
}

/**
 * Cartões das outras 4 grandes regiões (frota total desc).
 * Só em `#/regiao/<slug>` — mesmo visual de cidades/estados parecidos (`pp-*`).
 */
function secaoOutrasRegioesDoBrasil(c: Contexto): string {
  if (c.lugar.tipo !== "regiao") return "";
  const atualMeta = regiaoPorSlug(c.lugar.chave);
  if (!atualMeta) return "";

  const agregados = new Map(
    REGIOES.map((reg) => {
      const ag = agregarLugar(c.dados, reg.ufs);
      return [reg.slug, ag] as const;
    }),
  );
  const todas: RegiaoFrota[] = REGIOES.map((reg) => ({
    slug: reg.slug,
    nome: reg.nome,
    total: agregados.get(reg.slug)?.total ?? 0,
  }));
  const atual = todas.find((reg) => reg.slug === atualMeta.slug);
  if (!atual) return "";

  const r = outrasRegioesDoBrasilPorFrota(atual, todas);
  if (!r.outras.length) return "";

  const lista = htmlListaRegioesParecidas(
    r.outras.map((v) => {
      const ag = agregados.get(v.slug);
      const metas: { rotulo: string; valor: string }[] = [];
      if (ag) {
        metas.push(
          { rotulo: "População", valor: formatarInteiro(ag.populacao) },
          { rotulo: "Municípios", valor: formatarInteiro(ag.municipios) },
        );
        const pm = porMil(ag.total, ag.populacao);
        if (pm !== null) {
          metas.push({
            rotulo: "Veículos/1.000 hab.",
            valor: formatarPorMil(pm),
          });
        }
      }
      return {
        slug: v.slug,
        nome: v.nome,
        frotaFormatada: formatarCompacto(v.total),
        metasSecundarias: metas,
      };
    }),
  );
  const comparar = r.compararRegioes
    ? `<a class="cmp-link-cidade pp-botao-top2" href="${esc(r.compararRegioes)}">Comparar regiões</a>`
    : "";
  return (
    `<section class="secao pp-secao rp-secao" aria-labelledby="rp-titulo">` +
    `<div class="pp-cabecalho">` +
    `<div class="pp-titulos">` +
    `<h3 id="rp-titulo">Outras regiões do Brasil</h3>` +
    `<p class="pp-subtitulo">Ordenadas por frota total</p>` +
    `</div>${comparar}</div>` +
    lista +
    `</section>`
  );
}

function secaoMunicipios(c: Contexto): string {
  const { lugar, agregado: a, dados } = c;
  const top = topMunicipios(a.lista, "total", 10);
  if (lugar.tipo === "estado" && lugar.chave === "DF") {
    return (
      `<div id="lug-municipios" class="mun-secao-alvo lug-secao-aberta">` +
      `<h2 class="mun-secao-titulo">Municípios</h2>` +
      secaoOutrosEstadosDaRegiao(c) +
      secaoEstadosFrotaParecida(c) +
      `<div class="lug-lista-municipios" data-lista-municipios></div>` +
      `</div>`
    );
  }
  const porMilTop = topMunicipios(a.lista, "porMil", 10);
  let estados = "";
  let outrasRegioes = "";
  if (lugar.tipo === "regiao") {
    estados = secaoEstadosRegiao(c, null, "total");
    outrasRegioes = secaoOutrasRegioesDoBrasil(c);
  }
  const onde = lugar.tipo === "regiao" ? "da região" : "do estado";
  const listaCompleta = `<div class="lug-lista-municipios" data-lista-municipios></div>`;
  const tituloSecao =
    lugar.tipo === "regiao" ? "Municípios / Estados" : "Municípios";
  // Seção principal permanece aberta (top municípios / estados da região).
  return (
    `<div id="lug-municipios" class="mun-secao-alvo lug-secao-aberta">` +
    `<h2 class="mun-secao-titulo">${tituloSecao}</h2>` +
    (lugar.tipo === "estado"
      ? secaoOutrosEstadosDaRegiao(c) + secaoEstadosFrotaParecida(c)
      : "") +
    estados +
    outrasRegioes +
    `<section class="secao"><h3>Municípios ${onde} com mais veículos</h3>` +
    `<div class="pagina-colunas"><div>${cabecalhoMunicipiosTop("Em quantidade", top)}${tabelaMunicipios(top, "total", lugar.tipo === "regiao")}</div>` +
    `<div>${cabecalhoMunicipiosTop("Por 1.000 habitantes", porMilTop)}${tabelaMunicipios(porMilTop, "porMil", lugar.tipo === "regiao")}` +
    `<p class="nota">Frotas de locadoras e empresas costumam ser registradas em poucas cidades, o que pode puxar alguns números para cima.</p></div></div>` +
    (lugar.tipo === "estado"
      ? `<p class="nota"><a href="${esc(hashRanking(lugar.chave))}">Ver marcas e modelos mais comuns em ${esc(dados.meta.ufs[lugar.chave] ?? lugar.chave)}</a></p>`
      : "") +
    `</section>` +
    listaCompleta +
    `</div>`
  );
}

function linhasEstadosDoLugar(c: Contexto): ResumoEstado[] {
  const porUf = resumoPorUf(c.dados);
  return c.lugar.ufs
    .map((u) => porUf.get(u))
    .filter((r): r is ResumoEstado => !!r);
}

function botaoOrdemEstados(
  ordem: OrdemEstadosRegiao,
  atual: OrdemEstadosRegiao,
  rotulo: string,
): string {
  const ativo = ordem === atual;
  return (
    `<th scope="col" class="num" aria-sort="${ativo ? "descending" : "none"}">` +
    `<button type="button" class="br-ordenar lug-est-ordenar${ativo ? " ativo" : ""}" data-ordem="${ordem}">${esc(rotulo)}${ativo ? ' <span aria-hidden="true">▼</span>' : ""}</button></th>`
  );
}

function seletorOrdemEstadosRegiao(ordem: OrdemEstadosRegiao): string {
  return (
    `<label class="controle br-ordem-seletor lug-est-ordem-seletor"><span>Ordenar estados por</span><select class="lug-est-ordem">` +
    ORDENS_ESTADOS_REGIAO.map(
      (o) =>
        `<option value="${o.valor}"${o.valor === ordem ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    ).join("") +
    `</select></label>`
  );
}

function rotuloCompararTopEstadosRegiao(n: number): string {
  return n >= 3 ? "Comparar top 3 estados" : `Comparar top ${n} estados`;
}

function linkAtalhoCompararEstados(
  linhas: ResumoEstado[],
  ordem: OrdemEstadosRegiao,
  cresc: Map<string, number | null> | null,
): string {
  const cmp = linkCompararTopEstadosRegiao(
    ordenarEstadosRegiao(linhas, ordem, cresc),
  );
  if (!cmp) return "";
  return `<a class="cmp-link-cidade" data-lug-comparar-estados href="${esc(cmp.href)}">${esc(rotuloCompararTopEstadosRegiao(cmp.n))}</a>`;
}

function tabelaEstados(
  c: Contexto,
  cresc: Map<string, number | null> | null,
  ordem: OrdemEstadosRegiao,
): string {
  const { lugar } = c;
  const linhas = ordenarEstadosRegiao(linhasEstadosDoLugar(c), ordem, cresc);
  const corpo = linhas
    .map(
      (r, i) =>
        `<tr><th scope="row">${i + 1}. ${linkEstado(r.uf, r.nome)} <span class="busca-uf">${esc(r.uf)}</span></th>` +
        `<td class="num">${formatarInteiro(r.total)}</td>` +
        `<td class="num" data-rotulo="% da região">${pctTxt(c.agregado.total > 0 ? (r.total / c.agregado.total) * 100 : null)}</td>` +
        `<td class="num" data-rotulo="População">${formatarInteiro(r.populacao)}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${taxa(r.porMil)}</td>` +
        `<td class="num" data-rotulo="Municípios">${formatarInteiro(r.municipios)}</td>` +
        `<td class="num lug-cresc" data-rotulo="Crescimento 2013–2026">${cresc ? esc(formatarVariacaoPct(cresc.get(r.uf) ?? null)) : "…"}</td></tr>`,
    )
    .join("");
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes lug-tabela-estados">` +
    `<thead><tr><th scope="col">Estado</th>` +
    botaoOrdemEstados("total", ordem, "Veículos") +
    `<th scope="col" class="num">% da região</th>` +
    botaoOrdemEstados("populacao", ordem, "População") +
    botaoOrdemEstados("porMil", ordem, "Por 1.000 hab.") +
    `<th scope="col" class="num">Municípios</th>` +
    botaoOrdemEstados("crescimento", ordem, "Crescimento 2013–2026") +
    `</tr></thead><tbody>${corpo}</tbody>` +
    `<tfoot><tr><th scope="row">Região ${esc(lugar.nome)}</th><td class="num">${formatarInteiro(c.agregado.total)}</td><td class="num">100%</td>` +
    `<td class="num">${formatarInteiro(c.agregado.populacao)}</td><td class="num">${taxa(porMil(c.agregado.total, c.agregado.populacao))}</td>` +
    `<td class="num">${formatarInteiro(c.agregado.municipios)}</td><td class="num lug-cresc-regiao">${cresc ? esc(formatarVariacaoPct(cresc.get(lugar.chave) ?? null)) : "…"}</td></tr></tfoot>` +
    `</table></div>`
  );
}

/** Summary do `<details>` com atalhos secundários da lista de estados. */
const SUMARIO_ESTADOS_MAIS_ATALHOS = "Mais atalhos";

function htmlAtalhosSecundariosEstadosRegiao(ufs: readonly string[]): string {
  const secundarios = [
    botaoEstadoAleatorioRegiao(ufs),
    botaoSortearDueloEstadosRegiao(ufs),
  ]
    .filter((s) => !!s && s.trim())
    .join("");
  if (!secundarios) return "";
  return (
    `<details class="lug-estados-mais rc-mais">` +
    `<summary>${SUMARIO_ESTADOS_MAIS_ATALHOS}</summary>` +
    `<div class="lug-estados-mais-corpo">${secundarios}</div>` +
    `</details>`
  );
}

function secaoEstadosRegiao(
  c: Contexto,
  cresc: Map<string, number | null> | null,
  ordem: OrdemEstadosRegiao,
): string {
  const linhas = linhasEstadosDoLugar(c);
  return (
    `<div class="lug-estados lug-rc-estados"><section class="secao"><h3>Estados da região</h3>` +
    `<div class="lista-controles lug-estados-controles">` +
    seletorOrdemEstadosRegiao(ordem) +
    linkAtalhoCompararEstados(linhas, ordem, cresc) +
    htmlAtalhosSecundariosEstadosRegiao(c.lugar.ufs) +
    `</div>` +
    `<div data-estados>${tabelaEstados(c, cresc, ordem)}</div>` +
    `<p class="nota">Clique no estado para abrir a página dele. Para ordenar, clique no título de uma coluna ou use o seletor. Crescimento da frota total desde dezembro de 2013.</p></section></div>`
  );
}

// ---------- evolução ----------

interface EstadoGrafico {
  visao: VisaoEvolucao;
  coluna: string;
  modo: "absoluto" | "indice";
}

interface SerieLinha {
  nome: string;
  cor: string;
  tracejada: boolean;
  valores: ValorSerie[];
}

function svgEvolucao(
  meses: string[],
  indices: number[],
  series: SerieLinha[],
  g: EstadoGrafico,
  largura: number,
  rotulo: string,
): string {
  const L = Math.max(240, Math.round(largura));
  const A = L < 420 ? 230 : 300;
  const esq = L < 420 ? 42 : 58;
  const dir = 16;
  const topo = 12;
  const baixo = 36;
  const dados = series.map((s) => {
    const base = g.modo === "indice" ? indiceBase100(s.valores) : s.valores;
    return indices.map((i) => base[i] ?? null);
  });
  const todos = dados.flat().filter((v): v is number => v !== null);
  const marcas = marcasEixo(
    Math.max(0, ...todos, g.modo === "indice" ? 100 : 0),
  );
  let base = 0;
  if (g.modo === "indice" && todos.length) {
    const passo = marcas.length > 1 ? marcas[1]! - marcas[0]! : 1;
    base = Math.max(0, Math.floor(Math.min(...todos) / passo) * passo - passo);
  }
  const ymax = marcas[marcas.length - 1]!;
  if (ymax <= base) base = 0;
  const n = indices.length;
  const x = (k: number) =>
    n <= 1 ? esq + (L - esq - dir) / 2 : esq + (k * (L - esq - dir)) / (n - 1);
  const y = (v: number) =>
    topo + (1 - (v - base) / (ymax - base)) * (A - topo - baixo);
  const yBase = y(base).toFixed(1);
  const eixos =
    `<line class="ev-eixo-y" x1="${esq}" x2="${esq}" y1="${topo}" y2="${yBase}"/>` +
    `<line class="ev-eixo-x" x1="${esq}" x2="${L - dir}" y1="${yBase}" y2="${yBase}"/>`;
  const grade = marcas
    .filter((m) => m >= base)
    .map(
      (m) =>
        `<line class="ev-grade" x1="${esq}" x2="${L - dir}" y1="${y(m).toFixed(1)}" y2="${y(m).toFixed(1)}"/>` +
        `<text class="ev-rotulo-y" x="${esq - 6}" y="${(y(m) + 4).toFixed(1)}" text-anchor="end">${esc(compacto.format(m))}</text>`,
    )
    .join("");
  const espaco = L < 420 ? 46 : 52;
  const cabem = Math.max(2, Math.floor((L - esq - dir) / espaco));
  const salto = Math.max(1, Math.ceil(n / cabem));
  const eixoX = indices
    .map((idx, k) => {
      const ultimo = k === n - 1;
      if (!ultimo && ((n - 1 - k) % salto !== 0 || n - 1 - k < salto))
        return "";
      const mes = meses[idx]!;
      const rot =
        g.visao === "anual" && mes.endsWith("-12")
          ? mes.slice(0, 4)
          : mesCurto(mes).replace("/20", "/");
      const ancora = k === 0 ? "start" : ultimo ? "end" : "middle";
      const dx = k === 0 ? -4 : ultimo ? 4 : 0;
      return `<text class="ev-rotulo-x" x="${(x(k) + dx).toFixed(1)}" y="${A - baixo + 18}" text-anchor="${ancora}">${esc(rot)}</text>`;
    })
    .join("");
  const linhas = dados
    .map((vals, s) => {
      const cor = series[s]!.cor;
      const estilo = `stroke:${cor}${series[s]!.tracejada ? ";stroke-dasharray:6 4" : ""}`;
      const pts = vals
        .map((v, k) => (v === null ? null : { k, v }))
        .filter((p): p is { k: number; v: number } => p !== null);
      const d = pts
        .map(
          (p, j) => `${j ? "L" : "M"}${x(p.k).toFixed(1)},${y(p.v).toFixed(1)}`,
        )
        .join("");
      return (
        (pts.length > 1
          ? `<path class="cmp-linha" style="${estilo}" d="${d}"/>`
          : "") +
        pts
          .map(
            (p) =>
              `<circle class="cmp-ponto" data-k="${p.k}" cx="${x(p.k).toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="2.6" fill="${cor}"/>`,
          )
          .join("")
      );
    })
    .join("");
  const passo = n > 1 ? (L - esq - dir) / (n - 1) : L;
  const alvos = indices
    .map(
      (_i, k) =>
        `<rect class="ev-alvo" data-k="${k}" x="${(x(k) - passo / 2).toFixed(1)}" y="${topo}" width="${passo.toFixed(1)}" height="${A - topo - baixo}"/>`,
    )
    .join("");
  return (
    `<svg class="ev-svg cmp-svg lug-svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}" role="img" tabindex="0" ` +
    `aria-label="${esc(rotulo)}. Use as setas para percorrer os pontos.">` +
    eixos +
    grade +
    eixoX +
    linhas +
    `<line class="ev-guia" x1="0" x2="0" y1="${topo}" y2="${yBase}" hidden/>` +
    alvos +
    `</svg>`
  );
}

function amostraLinha(cor: string, tracejada: boolean): string {
  return (
    `<svg class="cmp-amostra" viewBox="0 0 22 8" width="22" height="8" aria-hidden="true">` +
    `<line x1="1" x2="21" y1="4" y2="4" stroke="${cor}" stroke-width="3"${tracejada ? ' stroke-dasharray="6 4"' : ""}/></svg>`
  );
}

function montarEvolucao(
  el: HTMLElement,
  lugar: Lugar,
  meta: MetaHistorico,
  nac: NacionalHistorico,
  tipos: { coluna: string; rotulo: string }[],
): void {
  const serieLugar = nac.series[lugar.chaveHistorico] ?? {};
  const serieBr = nac.series.BR ?? {};
  const disponiveis = tipos.filter((t) => serieLugar[t.coluna]);
  const g: EstadoGrafico = {
    visao: "anual",
    coluna: "TOTAL",
    modo: "indice",
  };
  const nomeLugar =
    lugar.tipo === "regiao" ? `Região ${lugar.nome}` : lugar.nome;
  const modoPrimario =
    `<fieldset class="controle metrica lug-modo"><legend class="sr-only">Escala do gráfico</legend>` +
    `<label><input type="radio" name="lug-modo" value="absoluto" /> Total</label>` +
    `<label><input type="radio" name="lug-modo" value="indice" checked /> Índice (início = 100)</label>` +
    `</fieldset>`;
  el.innerHTML =
    `<section class="secao evolucao">${cabecalhoEvolucao("Evolução").replace("<h3>", "<h2>").replace("</h3>", "</h2>")}` +
    (disponiveis.length
      ? htmlBarraControlesEvolucao({
          nameVisao: "lug-visao",
          visao: g.visao,
          tipos: disponiveis,
          coluna: g.coluna,
          classeSelect: "lug-coluna",
          primariaExtra: modoPrimario,
        }) +
        `<ul class="cmp-legenda"><li>${amostraLinha(COR_LUGAR, false)} ${esc(nomeLugar)}</li><li>${amostraLinha(COR_BRASIL, true)} Brasil</li></ul>` +
        `<div class="ev-grafico"><div class="ev-dica" role="status" aria-live="polite" hidden></div></div>` +
        `<p class="lug-cresc-titulo"></p><dl class="resumo resumo-evolucao lug-crescimento"></dl>` +
        `<p class="nota">Frota registrada em dezembro de cada ano, de 2013 a 2025, e no mês mais recente. O índice (início = 100) facilita comparar com o Brasil. Fonte: SENATRAN.</p>`
      : `<p>Sem série histórica para este lugar.</p>`) +
    `</section>`;
  el.removeAttribute("aria-busy");
  if (!disponiveis.length) return;

  const area = el.querySelector<HTMLElement>(".ev-grafico")!;
  const dica = el.querySelector<HTMLElement>(".ev-dica")!;
  let indices: number[] = [];
  const indicesVisao = () => indicesDaVisao(meta.meses, g.visao, meta.recortes);
  const series = (): SerieLinha[] => [
    {
      nome: nomeLugar,
      cor: COR_LUGAR,
      tracejada: false,
      valores: serieLugar[g.coluna] ?? [],
    },
    {
      nome: "Brasil",
      cor: COR_BRASIL,
      tracejada: true,
      valores: serieBr[g.coluna] ?? [],
    },
  ];
  const interacao = ligarInteracaoGrafico(area, {
    dica,
    totalPontos: () => indices.length,
    classesSvg: ["ev-svg", "lug-svg", "cmp-svg"],
    conteudo: (k) => {
      const idx = indices[k]!;
      const ss = series();
      return htmlTooltipEvolucao({
        mes: meta.meses[idx]!,
        meses: indices.map((i) => meta.meses[i]!),
        indice: k,
        mostrarDiferenca: true,
        series: ss.map((s) => {
          const ind = indiceBase100(s.valores)[idx];
          return {
            nome: s.nome,
            valor: s.valores[idx] ?? null,
            prefixoHtml: `${amostraLinha(s.cor, s.tracejada)} `,
            sufixo:
              ind === null || ind === undefined
                ? undefined
                : ` (índice ${umaCasa.format(ind)})`,
            serie: indices.map((i) => s.valores[i] ?? null),
          };
        }),
      });
    },
    janelaTemporal: {
      totalCompleto: () => indicesVisao().length,
      resumoHtml: (j) => {
        const base = indicesVisao();
        const fatia = fatiarPorJanela(base, j);
        const ss = series();
        return htmlResumoVariacaoPeriodo(
          fatia.map((i) => meta.meses[i]!),
          ss.map((s) => ({
            nome: s.nome,
            valores: fatia.map((i) => s.valores[i] ?? null),
          })),
        );
      },
      aoMudar: () => desenhar(),
    },
  });

  const desenhar = () => {
    indices = fatiarPorJanela(indicesVisao(), interacao.janela());
    area.querySelector("svg")?.remove();
    area.insertAdjacentHTML(
      "afterbegin",
      svgEvolucao(
        meta.meses,
        indices,
        series(),
        g,
        area.clientWidth || 600,
        `Evolução da frota de ${nomeLugar} comparada com o Brasil`,
      ),
    );
    interacao.esconder();
    interacao.atualizarJanela();
  };

  const crescimento = () => {
    const sl = serieLugar[g.coluna];
    const sb = serieBr[g.coluna];
    const gl = crescimentoSerie(sl);
    const gb = crescimentoSerie(sb);
    const desde = sl
      ? mesCurto(
          meta.meses[
            Math.max(
              0,
              sl.findIndex((v) => v !== null),
            )
          ] ?? "",
        )
      : "";
    const cartaoC = (
      nome: string,
      cor: string,
      tr: boolean,
      v: number | null,
      s: ValorSerie[] | undefined,
    ) =>
      `<div style="--cmp-cor:${cor}"><dt>${amostraLinha(cor, tr)} ${esc(nome)}</dt>` +
      `<dd>${esc(formatarVariacaoPct(v))}<span class="sub">${
        s && s.length
          ? `${formatarInteiro(s.find((x) => x !== null) ?? 0)} → ${formatarInteiro(s[s.length - 1] ?? 0)}`
          : ""
      }</span></dd></div>`;
    el.querySelector(".lug-cresc-titulo")!.textContent =
      `Crescimento desde ${desde}`;
    el.querySelector(".lug-crescimento")!.innerHTML =
      cartaoC(nomeLugar, COR_LUGAR, false, gl, sl) +
      cartaoC("Brasil", COR_BRASIL, true, gb, sb);
  };

  el.querySelectorAll<HTMLInputElement>('input[name="lug-visao"]').forEach(
    (r) =>
      r.addEventListener("change", () => {
        if (!r.checked) return;
        g.visao = r.value as VisaoEvolucao;
        desenhar();
      }),
  );
  el.querySelectorAll<HTMLInputElement>('input[name="lug-modo"]').forEach((r) =>
    r.addEventListener("change", () => {
      if (!r.checked) return;
      g.modo = r.value as EstadoGrafico["modo"];
      desenhar();
    }),
  );
  el.querySelector<HTMLSelectElement>(".lug-coluna")!.addEventListener(
    "change",
    (ev) => {
      g.coluna = (ev.target as HTMLSelectElement).value;
      desenhar();
      crescimento();
    },
  );
  desenhar();
  crescimento();
  if (typeof ResizeObserver !== "undefined") {
    let ultima = area.clientWidth;
    new ResizeObserver(() => {
      if (!area.isConnected) return;
      if (Math.abs(area.clientWidth - ultima) > 2) {
        ultima = area.clientWidth;
        desenhar();
      }
    }).observe(area);
  }
}

// ---------- marcas e modelos ----------

function visivelMM(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  tipo: "marca" | "modelo",
  id: number,
): boolean {
  const g =
    tipo === "marca" ? indice.marcas[id]?.grupo : indice.modelos[id]?.grupo;
  return g === "veiculo";
}

/**
 * Top 10 marcas e modelos do lugar. Com `comModelo` (ex.: `?com_modelo=1`),
 * omite `"Sem modelo informado"` nos modelos e no total de referência deles.
 * Marcas usam sempre a frota veicular completa (inclui Sem modelo).
 */
export function topsMmLugar(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  modelos: readonly { modelo: number; qtd: number }[],
  opcoes: { comModelo?: boolean } = {},
): {
  marcas: { id: number; qtd: number }[];
  modelos: { id: number; qtd: number }[];
  /** Soma dos veículos (grupo veiculo) usada no % das marcas. */
  totalMarcas: number;
  /**
   * Soma usada no % dos modelos: com `comModelo`, exclui
   * `"Sem modelo informado"`.
   */
  totalModelos: number;
  /** Mapa marca→qtd (frota veicular completa) para exclusivos. */
  mapaPorMarca: Map<number, number>;
} {
  const porQtd = (a: { qtd: number }, b: { qtd: number }) => b.qtd - a.qtd;
  const veiculos = modelos.filter((m) => visivelMM(indice, "modelo", m.modelo));
  let modelosVis = veiculos;
  if (opcoes.comModelo)
    modelosVis = veiculos.filter(
      (m) => !eModeloSemInformacao(indice.modelos[m.modelo]!),
    );
  const mapaPorMarca = somarPorMarca([...veiculos], indice);
  const totalMarcas = veiculos.reduce((a, m) => a + m.qtd, 0);
  const totalModelos = modelosVis.reduce((a, m) => a + m.qtd, 0);
  return {
    marcas: [...mapaPorMarca]
      .filter(([mid]) => visivelMM(indice, "marca", mid))
      .map(([id, qtd]) => ({ id, qtd }))
      .sort(porQtd)
      .slice(0, 10),
    modelos: modelosVis
      .map((m) => ({ id: m.modelo, qtd: m.qtd }))
      .sort(porQtd)
      .slice(0, 10),
    totalMarcas,
    totalModelos,
    mapaPorMarca,
  };
}

/** Linhas prontas para ordenar / CSV das tabelas Top marcas e Top modelos. */
export function linhasMmLugar(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  tipo: "marca" | "modelo",
  itens: readonly { id: number; qtd: number }[],
  total: number,
  totalBr: number,
): LinhaMmLugar[] {
  return itens.map((l) => {
    let nome: string;
    let ref: number;
    if (tipo === "marca") {
      const m = indice.marcas[l.id]!;
      nome = m.nome;
      ref = m.total;
    } else {
      const m = indice.modelos[l.id]!;
      nome = `${indice.marcas[m.marca]!.nome} ${m.nome}`;
      ref = m.total;
    }
    return {
      id: l.id,
      nome,
      qtd: l.qtd,
      pct: total > 0 ? (l.qtd / total) * 100 : null,
      vsBr: razaoParticipacao(l.qtd, total, ref, totalBr),
    };
  });
}

function botaoOrdemMmLugar(
  coluna: ColunaOrdemMmLugar,
  atual: EstadoOrdemMmLugar,
  rotulo: string,
  dataAttr: string,
  numerico = true,
): string {
  const ativo = atual.coluna === coluna;
  const aria = ativo
    ? atual.direcao === "asc"
      ? "ascending"
      : "descending"
    : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar${numerico ? "" : " lug-mm-ordenar-nome"}${ativo ? " ativo" : ""}" ${dataAttr}="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.direcao === "asc" ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function tabelaMM(
  indice: IndiceMM,
  tipo: "marca" | "modelo",
  itens: { id: number; qtd: number }[],
  total: number,
  totalBr: number,
  ordem: EstadoOrdemMmLugar = ORDEM_MM_LUGAR_PADRAO,
): string {
  const linhas = ordenarMmLugar(
    linhasMmLugar(indice, tipo, itens, total, totalBr),
    ordem,
  );
  const max = Math.max(0, ...linhas.map((l) => l.qtd));
  const cmp = linkCompararTopMM(
    indice,
    tipo,
    linhas.map((l) => ({ id: l.id, qtd: l.qtd })),
  );
  const corpo = linhas
    .map((l, i) => {
      let nome: string;
      if (tipo === "marca") {
        const m = indice.marcas[l.id]!;
        nome = `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>`;
      } else {
        const m = indice.modelos[l.id]!;
        const marca = indice.marcas[m.marca]!;
        nome = `<span data-foto-mini="${esc(chaveModelo(indice, l.id))}"></span><a href="${esc(hashModelo(marca.slug, m.slug))}">${esc(`${marca.nome} ${m.nome}`)}</a>`;
      }
      return (
        `<tr><th scope="row">${i + 1}. ${nome}</th>` +
        `<td class="num">${formatarInteiro(l.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(l.qtd, total)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(l.vsBr)}</td>` +
        `<td class="barra-celula"><span class="barra" style="width:${max > 0 ? ((l.qtd / max) * 100).toFixed(1) : 0}%"></span></td></tr>`
      );
    })
    .join("");
  const attrCsv =
    tipo === "marca" ? "data-lug-marcas-csv" : "data-lug-modelos-csv";
  const dataOrdem =
    tipo === "marca" ? "data-lug-marca-ordem" : "data-lug-modelo-ordem";
  const rotuloNome = tipo === "marca" ? "Marca" : "Modelo";
  return (
    `<div data-lug-mm-bloco="${tipo}"><div class="mm-subcabecalho"><h4>${tipo === "marca" ? "Marcas" : "Modelos"} mais comuns</h4>` +
    (cmp
      ? `<a class="cmp-link-cidade" data-lug-mm-comparar="${tipo}" href="${esc(cmp.href)}">Comparar top ${cmp.n}</a>`
      : `<a class="cmp-link-cidade" data-lug-mm-comparar="${tipo}" hidden href="#"></a>`) +
    (itens.length ? botaoCsvTabela(attrCsv) : "") +
    `</div>` +
    `<div class="tabela-rolagem" data-lug-mm-tabela="${tipo}"><table class="tabela tabela-cartoes">` +
    `<thead><tr>` +
    botaoOrdemMmLugar("nome", ordem, rotuloNome, dataOrdem, false) +
    botaoOrdemMmLugar("qtd", ordem, "Quantidade", dataOrdem) +
    botaoOrdemMmLugar("pct", ordem, "% da frota", dataOrdem) +
    botaoOrdemMmLugar("vsBr", ordem, "vs. Brasil", dataOrdem) +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead>` +
    `<tbody>${corpo || `<tr><td colspan="5">Sem dados.</td></tr>`}</tbody></table></div></div>`
  );
}

/** Soma as frotas de marca/modelo de várias UFs. */
export function somarLugaresMM(lugares: FrotaLugarMM[]): {
  modelo: number;
  qtd: number;
}[] {
  const soma = new Map<number, number>();
  for (const l of lugares)
    for (const m of l.modelos)
      soma.set(m.modelo, (soma.get(m.modelo) ?? 0) + m.qtd);
  return [...soma].map(([modelo, qtd]) => ({ modelo, qtd }));
}

/**
 * Carrega arquivos MM das marcas do catálogo de exclusivos (carros OU motos).
 * Reusa o cache LRU de `carregarJsonMm` — sem inventar totais.
 */
async function carregarArquivosMarcasExclusivasEstado(
  indice: IndiceMM,
  categoria: "todas" | "motos-exclusivas",
): Promise<ArquivoMarca[]> {
  const montado = montarExclusivos(indice, categoria);
  const porSlug = new Map(indice.marcas.map((marca) => [marca.slug, marca]));
  const carregados = await Promise.all(
    montado.marcas.map(async (m) => {
      const meta = porSlug.get(m.slug);
      if (!meta) return null;
      try {
        return await carregarMarca(indice, meta.id);
      } catch (erro) {
        console.error(erro);
        return null;
      }
    }),
  );
  return carregados.filter((a): a is ArquivoMarca => a !== null);
}

/**
 * Posições reais do estado no ranking nacional de UFs com exclusivos
 * (carros ≠ motos). Usa a mesma agregação de `#/exclusivos`
 * (`rankingCidadesExclusivos` → soma por UF).
 */
async function carregarPosicoesRankingExclusivosEstado(
  dados: Dados,
  indice: IndiceMM,
  uf: string,
  unidadesEstado: { carros: number; motos: number },
): Promise<PosicoesRankingExclusivosEstado> {
  const precisaCarros = unidadesEstado.carros > 0;
  const precisaMotos = unidadesEstado.motos > 0;
  const [arqCarros, arqMotos] = await Promise.all([
    precisaCarros
      ? carregarArquivosMarcasExclusivasEstado(indice, "todas")
      : Promise.resolve([] as ArquivoMarca[]),
    precisaMotos
      ? carregarArquivosMarcasExclusivasEstado(indice, "motos-exclusivas")
      : Promise.resolve([] as ArquivoMarca[]),
  ]);

  const carros = precisaCarros
    ? calcularPosicaoRankingExclusivosEstado(
        agregarEstadosRankingExclusivos(
          rankingCidadesExclusivos(dados, indice, arqCarros),
        ),
        uf,
        unidadesEstado.carros,
      )
    : null;
  const motos = precisaMotos
    ? calcularPosicaoRankingExclusivosEstado(
        agregarEstadosRankingExclusivos(
          rankingCidadesExclusivos(dados, indice, arqMotos),
        ),
        uf,
        unidadesEstado.motos,
      )
    : null;
  return { carros, motos };
}

/**
 * Posições reais da região no ranking nacional das 5 regiões com
 * exclusivos (carros ≠ motos). Mesma fonte de `#/exclusivos`
 * (`rankingCidadesExclusivos` → UF → região via `regiaoDaUf`).
 */
async function carregarPosicoesRankingExclusivosRegiao(
  dados: Dados,
  indice: IndiceMM,
  slugRegiao: string,
  unidadesRegiao: { carros: number; motos: number },
): Promise<PosicoesRankingExclusivosRegiao> {
  const precisaCarros = unidadesRegiao.carros > 0;
  const precisaMotos = unidadesRegiao.motos > 0;
  const [arqCarros, arqMotos] = await Promise.all([
    precisaCarros
      ? carregarArquivosMarcasExclusivasEstado(indice, "todas")
      : Promise.resolve([] as ArquivoMarca[]),
    precisaMotos
      ? carregarArquivosMarcasExclusivasEstado(indice, "motos-exclusivas")
      : Promise.resolve([] as ArquivoMarca[]),
  ]);

  const carros = precisaCarros
    ? calcularPosicaoRankingExclusivosRegiao(
        agregarRegioesRankingExclusivos(
          agregarEstadosRankingExclusivos(
            rankingCidadesExclusivos(dados, indice, arqCarros),
          ),
        ),
        slugRegiao,
        unidadesRegiao.carros,
      )
    : null;
  const motos = precisaMotos
    ? calcularPosicaoRankingExclusivosRegiao(
        agregarRegioesRankingExclusivos(
          agregarEstadosRankingExclusivos(
            rankingCidadesExclusivos(dados, indice, arqMotos),
          ),
        ),
        slugRegiao,
        unidadesRegiao.motos,
      )
    : null;
  return { carros, motos };
}

async function preencherMM(
  raiz: HTMLElement,
  lugar: Lugar,
  id: number,
  dados: Dados,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".lug-mm");
  if (!el) return;
  try {
    const indice = await carregarIndice();
    const lugares = await Promise.all(
      lugar.ufs.map((u) => carregarUfMM(indice, u)),
    );
    if (id !== renderAtual || !el.isConnected) return;
    const comModelo = lerComModeloDoHash(window.location.hash);
    const modelosLugar = somarLugaresMM(lugares);
    const tops = topsMmLugar(indice, modelosLugar, { comModelo });
    const totalBr = indice.fonte.total_municipios;
    let ordemMarcas: EstadoOrdemMmLugar = { ...ORDEM_MM_LUGAR_PADRAO };
    let ordemModelos: EstadoOrdemMmLugar = { ...ORDEM_MM_LUGAR_PADRAO };

    const htmlTabelas = () =>
      tabelaMM(
        indice,
        "marca",
        tops.marcas,
        tops.totalMarcas,
        totalBr,
        ordemMarcas,
      ) +
      tabelaMM(
        indice,
        "modelo",
        tops.modelos,
        tops.totalModelos,
        totalBr,
        ordemModelos,
      );

    const linkRanking =
      lugar.tipo === "estado"
        ? `<p class="nota"><a href="${esc(hashRanking(lugar.chave))}">Ver o ranking completo de marcas e modelos ${doLugar(lugar)}</a></p>`
        : `<p class="nota"><a href="#/ranking">Ver o ranking de marcas e modelos do Brasil</a></p>`;
    const porUf =
      lugar.tipo === "regiao"
        ? lugar.ufs.map((uf, i) => ({
            uf,
            modelos: lugares[i]!.modelos,
          }))
        : undefined;
    const rankingExcEstado =
      lugar.tipo === "estado"
        ? rankingExclusivosEstado(indice, modelosLugar)
        : null;
    const rankingExcRegiao =
      lugar.tipo === "regiao"
        ? rankingExclusivosRegiao(indice, modelosLugar, porUf)
        : null;
    const unidadesEstadoExc = rankingExcEstado
      ? {
          carros: somarUnidadesExclusivosEstado(rankingExcEstado.carros),
          motos: somarUnidadesExclusivosEstado(rankingExcEstado.motos),
        }
      : null;
    const unidadesRegiaoExc = rankingExcRegiao
      ? {
          carros: somarUnidadesExclusivosRegiao(rankingExcRegiao.carros),
          motos: somarUnidadesExclusivosRegiao(rankingExcRegiao.motos),
        }
      : null;
    const secaoExclusivos = rankingExcEstado
      ? htmlExclusivosEstado(rankingExcEstado, lugar.chave, lugar.nome)
      : rankingExcRegiao
        ? htmlExclusivosRegiao(rankingExcRegiao, lugar.chave, lugar.nome)
        : "";
    el.innerHTML =
      `<section class="secao" data-lug-mm-secao><h2>Marcas e modelos</h2>` +
      `<div class="lug-mm-colunas" data-lug-mm-colunas>${htmlTabelas()}</div>` +
      `<p class="nota">Sem contar reboques e máquinas. "vs. Brasil" compara a participação ${em(lugar)} com a participação no país` +
      (comModelo ? ` (ignorando &quot;Sem modelo informado&quot;)` : "") +
      `. Clique no título de uma coluna para ordenar (de novo para inverter). RENAVAM, ${esc(formatarMes(indice.mes))}.</p>` +
      linkRanking +
      `</section>` +
      secaoExclusivos;
    el.removeAttribute("aria-busy");
    if (rankingExcEstado) ligarExclusivosEstado(el, rankingExcEstado);
    else if (rankingExcRegiao) ligarExclusivosRegiao(el, rankingExcRegiao);
    // Posição nacional entre UFs / 5 regiões: agregação real via arquivos
    // das marcas exclusivas (cache MM). Não bloqueia a pintura inicial;
    // omite se não calculável. Carros ≠ motos; ignora "Sem modelo informado".
    if (
      rankingExcEstado &&
      unidadesEstadoExc &&
      (unidadesEstadoExc.carros > 0 || unidadesEstadoExc.motos > 0)
    ) {
      void carregarPosicoesRankingExclusivosEstado(
        dados,
        indice,
        lugar.chave,
        unidadesEstadoExc,
      ).then((posicoes) => {
        if (id !== renderAtual || !el.isConnected) return;
        if (!el.querySelector("[data-est-exc]")) return;
        aplicarPosicoesRankingExclusivosEstado(el, posicoes);
      });
    }
    if (
      rankingExcRegiao &&
      unidadesRegiaoExc &&
      (unidadesRegiaoExc.carros > 0 || unidadesRegiaoExc.motos > 0)
    ) {
      void carregarPosicoesRankingExclusivosRegiao(
        dados,
        indice,
        lugar.chave,
        unidadesRegiaoExc,
      ).then((posicoes) => {
        if (id !== renderAtual || !el.isConnected) return;
        if (!el.querySelector("[data-reg-exc]")) return;
        aplicarPosicoesRankingExclusivosRegiao(el, posicoes);
      });
    }

    const lugarCsv = {
      tipo: (lugar.tipo === "regiao" ? "regiao" : "estado") as
        "estado" | "regiao",
      chave: lugar.chave,
    };

    const redesenharMm = (
      tipo: "marca" | "modelo",
      manterFoco?: ColunaOrdemMmLugar,
    ) => {
      const colunas = el.querySelector<HTMLElement>("[data-lug-mm-colunas]");
      if (colunas) colunas.innerHTML = htmlTabelas();
      if (manterFoco) {
        const attr =
          tipo === "marca" ? "data-lug-marca-ordem" : "data-lug-modelo-ordem";
        el.querySelector<HTMLButtonElement>(`[${attr}="${manterFoco}"]`)?.focus(
          { preventScroll: true },
        );
      }
      void aplicarFotos(el, () => id === renderAtual);
    };

    const baixarMm = (tipo: "marca" | "modelo") => {
      const itens = tipo === "marca" ? tops.marcas : tops.modelos;
      if (!itens.length) return;
      const total = tipo === "marca" ? tops.totalMarcas : tops.totalModelos;
      const ordem = tipo === "marca" ? ordemMarcas : ordemModelos;
      baixarCsv(
        nomeArquivoCsvMmLugar(lugarCsv, tipo, { comModelo }),
        csvMmLugar(
          tipo,
          ordenarMmLugar(
            linhasMmLugar(indice, tipo, itens, total, totalBr),
            ordem,
          ),
        ),
      );
    };

    el.addEventListener("click", (ev) => {
      const t = (ev.target as Element | null)?.closest?.(
        "[data-lug-marcas-csv], [data-lug-modelos-csv], [data-lug-marca-ordem], [data-lug-modelo-ordem]",
      );
      if (!t || !el.contains(t)) return;
      if (t.matches("[data-lug-marcas-csv]")) {
        baixarMm("marca");
        return;
      }
      if (t.matches("[data-lug-modelos-csv]")) {
        baixarMm("modelo");
        return;
      }
      const colMarca = t.getAttribute("data-lug-marca-ordem") ?? "";
      if (ehColunaOrdemMmLugar(colMarca)) {
        ordemMarcas = proximaOrdemMmLugar(ordemMarcas, colMarca);
        redesenharMm("marca", colMarca);
        return;
      }
      const colModelo = t.getAttribute("data-lug-modelo-ordem") ?? "";
      if (ehColunaOrdemMmLugar(colModelo)) {
        ordemModelos = proximaOrdemMmLugar(ordemModelos, colModelo);
        redesenharMm("modelo", colModelo);
      }
    });
    void aplicarFotos(el, () => id === renderAtual);
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede("Marcas e modelos");
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherMM(raiz, lugar, id, dados));
    }
  }
}

// ---------- perfil da frota ----------

interface LinhaPerfilLugar {
  slug?: string;
  rotulo: string;
  qtd: number;
  pct: number | null;
  pctBr: number | null;
}

function localPesquisaLugar(lugar: Lugar): LocalPesquisa {
  if (lugar.tipo === "regiao")
    return localPesquisaTerritorio({ tipo: "regiao", slug: lugar.chave });
  if (lugar.tipo === "estado")
    return localPesquisaTerritorio({ tipo: "estado", uf: lugar.chave });
  return localPesquisaTerritorio({ tipo: "brasil" });
}

function tabelaPerfil(
  titulo: string,
  linhas: LinhaPerfilLugar[],
  lugar: Lugar,
  nota = "",
  op: {
    cores?: boolean;
    dim?: DimPesquisa;
    progressiva?: boolean;
    /** Âncora do sub-bloco (ex.: `#lug-cores` para a sub-rota `/cores`). */
    id?: string;
  } = {},
): string {
  const max = Math.max(0, ...linhas.flatMap((l) => [l.pct ?? 0, l.pctBr ?? 0]));
  const local = localPesquisaLugar(lugar);
  const explorar = Boolean(op.dim);
  const montar = (recorte: LinhaPerfilLugar[], principal: boolean): string => {
    const corpo = recorte
      .map((l, idx) => {
        const th =
          `<th scope="row">` +
          (op.cores && l.slug ? htmlAmostraCor(l.slug) : "") +
          `${esc(l.rotulo)}</th>`;
        const expl =
          explorar && op.dim && l.slug
            ? htmlCelulaExplorarDimensao(
                local,
                op.dim,
                l.slug,
                titulo,
                l.rotulo,
              )
            : explorar
              ? `<td class="dim-explorar-celula"></td>`
              : "";
        const cls = classesLinhaDim({
          topo: principal && idx === 0 && op.progressiva !== false,
        });
        return (
          `<tr${cls}>${th}` +
          `<td class="num">${pctTxt(l.pct)}</td>` +
          `<td class="num" data-rotulo="Brasil">${pctTxt(l.pctBr)}</td>` +
          `<td class="num" data-rotulo="Quantidade">${formatarInteiro(l.qtd)}</td>` +
          barraDupla(l.pct, l.pctBr, max) +
          expl +
          `</tr>`
        );
      })
      .join("");
    return (
      `<div class="tabela-rolagem"><table class="tabela tabela-cartoes tabela-dim">` +
      `<thead><tr><th scope="col">${esc(titulo)}</th><th scope="col" class="num">${esc(lugar.tipo === "regiao" ? "Região" : "Estado")}</th>` +
      `<th scope="col" class="num">Brasil</th><th scope="col" class="num">Quantidade</th><th scope="col"><span class="sr-only">Gráfico</span></th>` +
      (explorar ? htmlCabecalhoExplorar() : "") +
      `</tr></thead>` +
      `<tbody>${corpo}</tbody></table></div>`
    );
  };
  const { visiveis, resto } =
    op.progressiva === false
      ? { visiveis: linhas, resto: [] as LinhaPerfilLugar[] }
      : partirDimVisivel(linhas);
  const idAttr = op.id
    ? ` id="${esc(op.id)}" class="subsecao mun-secao-alvo"`
    : ` class="subsecao"`;
  return (
    `<div${idAttr}><h4>${esc(titulo)}</h4>` +
    htmlComDimMais(
      montar(visiveis, true),
      resto.length > 0 ? montar(resto, false) : null,
      `Ver todos (${formatarInteiro(linhas.length)})`,
    ) +
    `${nota ? `<p class="nota">${nota}</p>` : ""}</div>`
  );
}

function categoriasPerfil(
  meta: MetaDim,
  dim: string,
  local: Map<string, number> | undefined,
  br: Map<string, number> | undefined,
  excluir: string[] = [],
  n = 8,
  /** Mantém a ordem das categorias em meta.json (ocultando as zeradas) em vez do ranking. */
  ordemOriginal = false,
  /**
   * Bases das porcentagens (local e Brasil). Por padrão, a soma da própria dimensão;
   * em Restrições, a frota total (um veículo pode ter mais de uma restrição).
   */
  bases: { local?: number; br?: number } = {},
): LinhaPerfilLugar[] {
  if (!local) return [];
  const cats = meta.dimensoes[dim]?.categorias ?? [];
  const total = bases.local ?? soma(local.values());
  const totalBr = bases.br ?? (br ? soma(br.values()) : 0);
  const pctBr = (slug: string) =>
    br && totalBr > 0 ? ((br.get(slug) ?? 0) / totalBr) * 100 : null;
  if (ordemOriginal)
    return cats
      .filter((c) => !excluir.includes(c.slug) && (local.get(c.slug) ?? 0) > 0)
      .map((c) => {
        const qtd = local.get(c.slug) ?? 0;
        return {
          slug: c.slug,
          rotulo: c.rotulo,
          qtd,
          pct: total > 0 ? (qtd / total) * 100 : null,
          pctBr: pctBr(c.slug),
        };
      });
  return topItens(
    cats
      .filter((c) => !excluir.includes(c.slug))
      .map((c) => ({
        chave: c.slug,
        rotulo: c.rotulo,
        qtd: local.get(c.slug) ?? 0,
      })),
    total,
    n,
  ).map((t) => ({
    slug: t.chave,
    rotulo: t.rotulo,
    qtd: t.qtd,
    pct: t.pct,
    pctBr: pctBr(t.chave),
  }));
}

export { idadeMediaAnos };

export function secaoPerfil(
  lugar: Lugar,
  meta: MetaDim,
  local: DimensoesMunicipio | null,
  br: DimensoesMunicipio | null,
  /** Frota total do lugar e do Brasil (base das porcentagens de Restrições). */
  frota: { local: number; br: number },
): string {
  if (!local)
    return (
      `<div id="lug-cor-combustivel" class="mun-secao-alvo"><section class="secao"><h2>Cor e combustível</h2><p>Sem dados de perfil para este lugar.</p></section></div>` +
      `<div id="lug-ano-potencia" class="mun-secao-alvo"><section class="secao"><h2>Ano e potência</h2><p>Sem dados de perfil para este lugar.</p></section></div>`
    );
  const anoRef = Number(meta.mes.slice(0, 4));
  const comb = gruposCombustivel(local.categorias.combustivel);
  const combBr = gruposCombustivel(br?.categorias.combustivel);
  const totalComb = local.categorias.combustivel
    ? soma(local.categorias.combustivel.values())
    : 0;
  const totalCombBr = br?.categorias.combustivel
    ? soma(br.categorias.combustivel.values())
    : 0;
  const linhasComb = comb.map((g, i) => ({
    rotulo: g.rotulo,
    qtd: g.qtd,
    pct: totalComb > 0 ? g.pct : null,
    pctBr: totalCombBr > 0 ? (combBr[i]?.pct ?? null) : null,
  }));
  const cores = categoriasPerfil(
    meta,
    "cor",
    local.categorias.cor,
    br?.categorias.cor,
    ["sem-informacao", "nao-identificado"],
    Number.POSITIVE_INFINITY,
  );
  // Mesma ordem da página do município e de #/brasil (ordem das categorias, incluindo "Não informado").
  const eixos = categoriasPerfil(
    meta,
    "eixos",
    local.categorias.eixos,
    br?.categorias.eixos,
    [],
    Number.POSITIVE_INFINITY,
    true,
  );
  const potencia = categoriasPerfil(
    meta,
    "potencia",
    local.categorias.potencia,
    br?.categorias.potencia,
    [],
    Number.POSITIVE_INFINITY,
    true,
  );
  const especie = categoriasPerfil(
    meta,
    "especie",
    local.categorias.especie,
    br?.categorias.especie,
    [],
    Number.POSITIVE_INFINITY,
  );
  // Um veículo pode ter mais de uma restrição: as porcentagens usam a frota total como base.
  const restr = categoriasPerfil(
    meta,
    "restricao",
    local.categorias.restricao,
    br?.categorias.restricao,
    ["sem-restricao"],
    Number.POSITIVE_INFINITY,
    false,
    { local: frota.local, br: frota.br },
  );
  const anosL = resumirAnosDim(local.anos.ano_fabricacao);
  const anosB = resumirAnosDim(br?.anos.ano_fabricacao);
  const idadeL = idadeMediaAnos(local.anos.ano_fabricacao, anoRef);
  const idadeB = idadeMediaAnos(br?.anos.ano_fabricacao, anoRef);
  const idadeFrota = resumirIdadeFrota(local.anos.ano_fabricacao, anoRef);
  const faixa = (
    anos: Map<number, number> | undefined,
    teste: (idade: number) => boolean,
  ) => {
    if (!anos) return null;
    let n = 0;
    let t = 0;
    for (const [ano, q] of anos) {
      if (ano <= 0) continue;
      t += q;
      if (teste(anoRef - ano)) n += q;
    }
    return t > 0 ? (n / t) * 100 : null;
  };
  const idade = (rotulo: string, a: string, b: string) =>
    `<tr><th scope="row">${rotulo}</th><td class="num">${a}</td><td class="num" data-rotulo="Brasil">${b}</td></tr>`;
  const anos = (v: number | null) =>
    v === null ? "–" : `${formatarDecimal(v)} anos`;
  const csv = botaoCsvTabela("data-lug-perfil-csv");
  return (
    `<div id="lug-cor-combustivel" class="mun-secao-alvo"><section class="secao"><div class="mm-subcabecalho"><h2>Cor e combustível</h2>${csv}</div>` +
    `<div class="pagina-colunas">` +
    tabelaPerfil("Combustível", linhasComb, lugar) +
    tabelaPerfil("Cor", cores, lugar, "", {
      cores: true,
      dim: "cor",
      id: "lug-cores",
    }) +
    `</div></section></div>` +
    `<div id="lug-ano-potencia" class="mun-secao-alvo"><section class="secao"><h2>Ano e potência</h2>` +
    `<div class="pagina-colunas">` +
    `<div class="subsecao"><h4>Idade (ano de fabricação)</h4>` +
    htmlResumoIdadePilulas(idadeFrota) +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead><tr><th scope="col">Indicador</th>` +
    `<th scope="col" class="num">${lugar.tipo === "regiao" ? "Região" : "Estado"}</th><th scope="col" class="num">Brasil</th></tr></thead><tbody>` +
    idade("Idade média", anos(idadeL), anos(idadeB)) +
    idade(
      "Ano mediano de fabricação",
      anosL.mediana === null ? "–" : String(anosL.mediana),
      anosB.mediana === null ? "–" : String(anosB.mediana),
    ) +
    idade(
      "Com até 5 anos",
      pctTxt(faixa(local.anos.ano_fabricacao, (i) => i <= 5)),
      pctTxt(faixa(br?.anos.ano_fabricacao, (i) => i <= 5)),
    ) +
    idade(
      "Com mais de 20 anos",
      pctTxt(faixa(local.anos.ano_fabricacao, (i) => i > 20)),
      pctTxt(faixa(br?.anos.ano_fabricacao, (i) => i > 20)),
    ) +
    `</tbody></table></div></div>` +
    tabelaPerfil(
      "Potência",
      potencia,
      lugar,
      "Potência em cv. A cilindrada não está nos dados abertos usados aqui.",
      { dim: "potencia", progressiva: false },
    ) +
    `</div>` +
    `<details class="dim-frota-secundarias">` +
    `<summary>Espécie, eixos e restrições</summary>` +
    `<div class="dim-frota-secundarias-corpo">` +
    `<div class="pagina-colunas">` +
    tabelaPerfil("Espécie", especie, lugar, "", { dim: "especie" }) +
    tabelaPerfil("Eixos", eixos, lugar, "", {
      dim: "eixos",
      progressiva: false,
    }) +
    `</div>` +
    `<div class="pagina-colunas">` +
    tabelaPerfil(
      "Restrições",
      restr,
      lugar,
      `Um veículo pode ter mais de uma restrição. As porcentagens usam a frota como base; "Sem restrição" não é mostrada.`,
      { dim: "restricao" },
    ) +
    `</div>` +
    `</div></details>` +
    `<p class="nota lug-legenda-barras"><span class="lug-amostra"></span> ${esc(lugar.nome)} <span class="lug-amostra lug-amostra-br"></span> Brasil. ` +
    `Combustível: "Elétrico / híbrido" soma os combustíveis elétricos e híbridos. Idade com referência em ${anoRef}. Fonte: SENATRAN, ${esc(formatarMes(meta.mes))}.</p>` +
    `</section></div>`
  );
}

async function preencherPerfil(
  raiz: HTMLElement,
  c: Contexto,
  id: number,
): Promise<void> {
  const lugar = c.lugar;
  const el = raiz.querySelector<HTMLElement>(".lug-perfil");
  if (!el) return;
  try {
    const [meta, nac] = await Promise.all([
      carregarMetaDim(),
      carregarNacionalDim(),
    ]);
    if (id !== renderAtual || !el.isConnected) return;
    const bruto =
      lugar.tipo === "estado"
        ? nac.ufs[lugar.chave]
        : nac.regioes[regiaoPorSlug(lugar.chave)?.nomeDim ?? ""];
    const local = decodificarDimensoes(meta, bruto);
    el.innerHTML = secaoPerfil(
      lugar,
      meta,
      local,
      decodificarDimensoes(meta, nac.brasil),
      { local: c.agregado.total, br: c.brasil.total },
    );
    el.removeAttribute("aria-busy");
    el.querySelector("[data-lug-perfil-csv]")?.addEventListener("click", () => {
      const escopo =
        lugar.tipo === "regiao"
          ? { tipo: "regiao" as const, slug: lugar.chave }
          : { tipo: "estado" as const, uf: lugar.chave };
      baixarCsv(
        nomeArquivoCsvPerfilFrota(escopo),
        csvPerfilFrota(
          linhasPerfilFrotaCsv(meta, local, {
            frotaTotal: c.agregado.total,
          }),
        ),
      );
    });
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML =
        `<div id="lug-cor-combustivel" class="mun-secao-alvo">${markupSecaoErroRede("Cor e combustível")}</div>` +
        `<div id="lug-ano-potencia" class="mun-secao-alvo">${markupSecaoErroRede("Ano e potência")}</div>`;
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherPerfil(raiz, c, id));
    }
  }
}

// ---------- histórico ----------

interface EstadoPaginaLugar {
  ordemEstados: OrdemEstadosRegiao;
  cresc: Map<string, number | null> | null;
}

function redesenharEstadosRegiao(
  raiz: HTMLElement,
  c: Contexto,
  estado: EstadoPaginaLugar,
): void {
  if (c.lugar.tipo !== "regiao") return;
  const el = raiz.querySelector<HTMLElement>("[data-estados]");
  if (el) el.innerHTML = tabelaEstados(c, estado.cresc, estado.ordemEstados);
  const sel = raiz.querySelector<HTMLSelectElement>(".lug-est-ordem");
  if (sel) sel.value = estado.ordemEstados;
  const link = raiz.querySelector<HTMLAnchorElement>(
    "[data-lug-comparar-estados]",
  );
  if (!link) return;
  const cmp = linkCompararTopEstadosRegiao(
    ordenarEstadosRegiao(
      linhasEstadosDoLugar(c),
      estado.ordemEstados,
      estado.cresc,
    ),
  );
  if (cmp) {
    link.href = cmp.href;
    link.textContent = rotuloCompararTopEstadosRegiao(cmp.n);
    link.hidden = false;
  } else {
    link.hidden = true;
  }
}

async function preencherHistorico(
  raiz: HTMLElement,
  c: Contexto,
  id: number,
  estado: EstadoPaginaLugar,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".lug-evolucao");
  try {
    const [meta, nac] = await Promise.all([
      carregarMetaHistorico(),
      carregarNacionalHistorico(),
    ]);
    if (id !== renderAtual || !raiz.isConnected) return;
    const tipos = ordenarTipos(c.dados.meta.tipos);
    if (el) montarEvolucao(el, c.lugar, meta, nac, tipos);
    const sl = nac.series[c.lugar.chaveHistorico]?.TOTAL;
    const sb = nac.series.BR?.TOTAL;
    const i0 = sl
      ? Math.max(
          0,
          sl.findIndex((v) => v !== null),
        )
      : 0;
    const resumo = raiz.querySelector<HTMLElement>("[data-resumo]");
    if (resumo && sl)
      resumo.innerHTML = `<h3 class="lug-resumo-titulo">Em resumo</h3><ul class="destaques">${frasesResumo(
        c,
        {
          lugar: crescimentoSerie(sl),
          brasil: crescimentoSerie(sb),
          desde: mesCurto(meta.meses[i0] ?? ""),
        },
      ).join("")}</ul>`;
    if (c.lugar.tipo === "regiao") {
      const cresc = new Map<string, number | null>();
      for (const u of c.lugar.ufs)
        cresc.set(u, crescimentoSerie(nac.series[u]?.TOTAL));
      cresc.set(c.lugar.chave, crescimentoSerie(sl));
      estado.cresc = cresc;
      redesenharEstadosRegiao(raiz, c, estado);
    }
  } catch (erro) {
    console.error(erro);
    if (id !== renderAtual) return;
    if (el?.isConnected) {
      el.innerHTML = markupSecaoErroRede("Evolução");
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherHistorico(raiz, c, id, estado));
    }
    raiz
      .querySelectorAll<HTMLElement>(".lug-cresc")
      .forEach((td) => (td.textContent = "–"));
  }
}

// ---------- página ----------

/**
 * Na impressão, abre os painéis `<details>` para o conteúdo útil sair no
 * papel/PDF; restaura o estado depois. Liga uma vez por container.
 */
function ligarPaineisImpressaoLugar(container: HTMLElement): void {
  if (container.dataset.lugPrintLigado === "1") return;
  container.dataset.lugPrintLigado = "1";
  const abrir = () => {
    for (const d of container.querySelectorAll<HTMLDetailsElement>(
      "details.lug-painel",
    )) {
      d.dataset.lugPrintOpen = d.open ? "1" : "0";
      d.open = true;
    }
  };
  const restaurar = () => {
    for (const d of container.querySelectorAll<HTMLDetailsElement>(
      "details.lug-painel",
    )) {
      if (d.dataset.lugPrintOpen === "0") d.open = false;
      delete d.dataset.lugPrintOpen;
    }
  };
  window.addEventListener("beforeprint", abrir);
  window.addEventListener("afterprint", restaurar);
}

function fontes(dados: Dados): string {
  const { meta } = dados;
  const publicado = meta.senatran.modificado_em
    ? `, modificado em ${formatarData(meta.senatran.modificado_em)}`
    : "";
  return (
    `<section class="secao fontes"><h2>Fontes</h2><p>` +
    `<a href="${esc(meta.senatran.url)}" rel="noopener">SENATRAN – frota por município e tipo, ${esc(formatarMes(meta.mes_referencia))}</a>${publicado}. ` +
    `População: <a href="https://sidra.ibge.gov.br/tabela/6579" rel="noopener">IBGE, estimativas ${meta.populacao.ano}</a>. ` +
    `Os totais são a soma dos municípios; veículos sem município informado ficam de fora.</p></section>`
  );
}

function naoEncontrado(
  container: HTMLElement,
  oque: "Estado" | "Região",
  valor: string,
  mes: string,
): void {
  container.innerHTML = comCabecalhoImpressao(
    `<p><a href="${esc(linkMapa())}" class="${CLASSE_LINK_MAPA_UX}" data-voltar>← Voltar ao mapa</a> · ${botaoCopiarLink()} · ${botaoImprimir()}</p>` +
      htmlTerritorioNaoEncontrado(oque, valor) +
      htmlNavPillsRegiao(""),
    mes,
  );
  document.title = tituloPagina(
    `${oque} ${oque === "Região" ? "não encontrada" : "não encontrado"}`,
  );
}

/**
 * Rola até a seção de `#/estado/<uf>/<tema>` ou `#/regiao/<slug>/<tema>`
 * depois do DOM local. O `main` remonta a página no `hashchange` de tema;
 * interações internas (`?q=`, `?ord=`) usam `replaceState` e não re-rolam.
 * Sempre instantâneo (`ENTRADA_TEMA_SCROLL_INSTANTANEO`): `smooth` perde
 * o alvo quando a lista de municípios / painéis assíncronos ainda crescem
 * a página. Seguro em jsdom (sem `requestAnimationFrame` / `scrollIntoView`).
 * Exclusivos e histórico podem precisar de uma 2ª tentativa após o
 * preenchimento assíncrono (`preencherMM` / `preencherHistorico`).
 */
export function rolarParaTemaLugarSeHouver(
  container: HTMLElement,
  idRender: number,
  hash: string,
  renderIdAtual: () => number = () => renderAtual,
): void {
  const tema = temaRotaLugar(hash);
  if (!tema) {
    desativarEstadoScrollSubrotaTema();
    return;
  }
  const caminho = hash.split("?")[0] ?? hash;
  const escopo = /^#\/regiao\//i.test(caminho) ? "regiao" : "estado";
  const secaoId = idSecaoTemaLugar(tema, escopo);
  const tentar = () => {
    if (idRender !== renderIdAtual() || !container.isConnected) return;
    // Layout real dos blocos com content-visibility:auto antes do scroll.
    prepararScrollSubrotaTema();
    if (
      rolarParaSecaoTerritorio(
        container,
        secaoId,
        ENTRADA_TEMA_SCROLL_INSTANTANEO,
      )
    ) {
      focarSecaoAposRolagemTema(
        container.querySelector<HTMLElement>("#" + secaoId),
      );
      return;
    }
    // Sub-bloco de Cores pode ainda não existir (esqueleto / vazio).
    if (tema === "cores") {
      if (
        rolarParaSecaoTerritorio(
          container,
          "lug-cor-combustivel",
          ENTRADA_TEMA_SCROLL_INSTANTANEO,
        )
      ) {
        focarSecaoAposRolagemTema(
          container.querySelector<HTMLElement>("#lug-cor-combustivel"),
        );
      }
    }
  };
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(tentar);
  } else {
    tentar();
  }
}

const TECLAS_ROLAGEM_MANUAL = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
]);

/**
 * Re-rola para o tema ativo depois que a lista de municípios entrou no DOM
 * (e o layout dos cartões mobile estabilizou). Dois `requestAnimationFrame`
 * cobrem o crescimento pós-paint; cancela se o render ficou obsoleto, a rota
 * mudou ou o usuário já rolou (wheel / touchmove / teclas de página).
 */
export function agendarReScrollAposListaMunicipios(
  container: HTMLElement,
  idRender: number,
  hash: string,
  renderIdAtual: () => number = () => renderAtual,
): void {
  const tema = temaRotaLugar(hash);
  if (!temaComAncoraAbaixoDaListaMunicipios(tema)) return;

  let cancelado = false;
  const marcarManual = () => {
    cancelado = true;
  };
  const onKey = (ev: KeyboardEvent) => {
    if (TECLAS_ROLAGEM_MANUAL.has(ev.key)) cancelado = true;
  };

  if (
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function"
  ) {
    window.addEventListener("wheel", marcarManual, { passive: true });
    window.addEventListener("touchmove", marcarManual, { passive: true });
    window.addEventListener("keydown", onKey);
  }

  const limpar = () => {
    if (
      typeof window === "undefined" ||
      typeof window.removeEventListener !== "function"
    )
      return;
    window.removeEventListener("wheel", marcarManual);
    window.removeEventListener("touchmove", marcarManual);
    window.removeEventListener("keydown", onKey);
  };

  const tentar = () => {
    limpar();
    if (cancelado) return;
    if (idRender !== renderIdAtual() || !container.isConnected) return;
    const hashAgora =
      typeof window !== "undefined" && window.location
        ? window.location.hash
        : hash;
    if (temaRotaLugar(hashAgora) !== tema) return;
    rolarParaTemaLugarSeHouver(container, idRender, hashAgora, renderIdAtual);
  };

  // Frame 1: DOM da lista; frame 2: layout dos cartões (~360px).
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => {
      requestAnimationFrame(tentar);
    });
  } else {
    tentar();
  }
}

function renderizar(container: HTMLElement, dados: Dados, lugar: Lugar): void {
  const id = ++renderAtual;
  const c: Contexto = {
    dados,
    lugar,
    agregado: agregarLugar(dados, lugar.ufs),
    brasil: agregarLugar(dados, null),
  };
  const estado: EstadoPaginaLugar = {
    ordemEstados: "total",
    cresc: null,
  };
  const titulo =
    lugar.tipo === "estado"
      ? `${lugar.nome} (${lugar.chave})`
      : `Região ${lugar.nome}`;
  const linkDestaques =
    lugar.tipo === "estado"
      ? `<a href="${esc(hashDestaques({ regiao: null, uf: lugar.chave }))}">Destaques do estado</a>`
      : lugar.tipo === "regiao"
        ? `<a href="${esc(hashDestaques({ regiao: lugar.chave, uf: null }))}">Destaques da região</a>`
        : "";
  const linkExtra =
    lugar.tipo === "estado"
      ? `<a href="${esc(hashRanking(lugar.chave))}">Marcas e modelos do estado</a>`
      : `<a href="${esc(
          hashRankingMunicipios({
            indicador: "total",
            tipo: "TOTAL",
            regiao: lugar.chave,
            uf: null,
            pop: 0,
            porte: "",
            ordem: { coluna: "valor", crescente: false },
            q: "",
          }),
        )}">Ranking de municípios</a>`;
  const tituloAleatorio =
    lugar.tipo === "estado"
      ? "Abrir um município aleatório deste estado"
      : "Abrir um município aleatório desta região";
  const botaoAleatorio = botaoMunicipioAleatorio(
    c.agregado.municipios,
    "data-lug-municipio-aleatorio",
    tituloAleatorio,
  );
  const ufsBrasil = Object.keys(dados.meta.ufs);
  const botaoOutroEstado =
    lugar.tipo === "estado" && temEstadosParaSortear(ufsBrasil.length)
      ? `<button type="button" class="copiar-link" data-lug-outro-estado title="Abrir outro estado aleatório do Brasil">Outro estado</button>`
      : "";
  const botaoOutraRegiao =
    lugar.tipo === "regiao" && temRegioesParaSortear(REGIOES.length)
      ? `<button type="button" class="copiar-link" data-lug-outra-regiao title="Abrir outra região aleatória do Brasil">Outra região</button>`
      : "";
  const extrasAcoes = [
    linkExtra,
    linkDestaques,
    botaoCopiarLink(),
    botaoBaixarCsv(),
    botaoSoBaixarCartao(),
    botaoCopiarCartao(),
    botaoImprimir(),
    botaoAleatorio,
    botaoOutroEstado,
    botaoOutraRegiao,
  ].filter((s) => !!s && s.trim());
  container.classList.add("lug-moderno", "lug-pagina-ux");
  container.classList.toggle("lug-pagina-regiao", lugar.tipo === "regiao");
  container.classList.toggle("lug-rc", lugar.tipo === "regiao");
  container.innerHTML = comCabecalhoImpressao(
    secaoHeroLugar(c, titulo, extrasAcoes) +
      secaoVisaoGeralLugar(c) +
      secaoTipos(c) +
      painelLugar(
        "lug-perfil-painel",
        "Cor, combustível, ano e potência",
        "Perfil oficial da frota",
        `<div class="lug-perfil" aria-busy="true">` +
          `<div id="lug-cor-combustivel" class="mun-secao-alvo"><section class="secao"><h2>Cor e combustível</h2>${renderizarSkeletonLista(5)}</section></div>` +
          `<div id="lug-ano-potencia" class="mun-secao-alvo"><section class="secao"><h2>Ano e potência</h2>${renderizarSkeletonLista(4)}</section></div>` +
          `</div>`,
        false,
      ) +
      painelLugar(
        "lug-marcas",
        "Marcas e modelos",
        "Mais comuns e destaques",
        `<div class="lug-mm" aria-busy="true"><section class="secao">${renderizarSkeletonLista(6)}</section></div>`,
        false,
      ) +
      secaoMunicipios(c) +
      painelLugar(
        "lug-evolucao",
        "Evolução",
        "Série histórica da frota",
        `<div class="lug-evolucao" aria-busy="true"><section class="secao">${renderizarSkeletonLista(4)}</section></div>`,
        false,
      ) +
      fontes(dados),
    formatarMes(dados.frota.mes),
  );
  // Título "Em resumo" antes de a série chegar.
  const rt = container.querySelector<HTMLElement>("[data-resumo]");
  if (rt)
    rt.insertAdjacentHTML(
      "afterbegin",
      `<h3 class="lug-resumo-titulo">Em resumo</h3>`,
    );
  // Estado: preserva SEO dinâmico (?indicador= / tema path). Região: título curto.
  if (lugar.tipo === "estado") {
    aplicarMetaSeo(
      metaDocumentEstado(lugar.chave, {
        hash: window.location.hash,
        nomeEstado: lugar.nome,
      }),
    );
  } else {
    document.title = tituloPagina(titulo);
  }
  ligarNavSecoesTerritorio(container);
  ligarMaisAcoesLugar(container);
  ligarPaineisImpressaoLugar(container);
  container
    .querySelector("[data-lug-municipio-aleatorio]")
    ?.addEventListener("click", () => {
      const sorteado = sortearMunicipioAleatorio(c.agregado.lista);
      if (!sorteado) return;
      window.location.hash = hashMunicipio(sorteado.codigo, sorteado.nome);
    });
  container
    .querySelector("[data-lug-outro-estado]")
    ?.addEventListener("click", () => {
      const hash = sortearEstadoAleatorio(ufsBrasil, lugar.chave);
      if (!hash) return;
      window.location.hash = hash;
    });
  container
    .querySelector("[data-lug-outra-regiao]")
    ?.addEventListener("click", () => {
      const hash = sortearRegiaoAleatoria(REGIOES, lugar.chave);
      if (!hash) return;
      window.location.hash = hash;
    });

  conectarCopiarResumo(container, () => {
    const { agregado: a, brasil: br } = c;
    const pctBrasil = br.total > 0 ? (a.total / br.total) * 100 : null;
    const posicaoRanking =
      lugar.tipo === "estado"
        ? posicaoEntre(
            new Map(
              [...resumoPorUf(dados)].map(([u, r]) => [
                u,
                r.total as number | null,
              ]),
            ),
            lugar.chave,
          )
        : posicaoEntre(
            new Map(
              REGIOES.map(
                (r) =>
                  [
                    r.slug,
                    agregarLugar(dados, r.ufs).total as number | null,
                  ] as const,
              ),
            ),
            lugar.chave,
          );
    const tema = temaRotaLugar(window.location.hash);
    return resumoTextoTerritorio({
      tipo: lugar.tipo === "estado" ? "estado" : "regiao",
      nome: lugar.nome,
      uf: lugar.tipo === "estado" ? lugar.chave : undefined,
      mes: dados.frota.mes,
      total: a.total,
      pctBrasil,
      porMil: porMil(a.total, a.populacao),
      posicaoRanking,
      populacao: a.populacao,
      municipios: a.municipios,
      ...(tema ? { tema: rotuloBreadcrumbEstadoRegiaoTema(tema) } : {}),
      url: window.location.href,
    });
  });
  ligarCartaoImagem(container, async (api) => {
    const payload = api.montarPayloadTerritorio(dados, lugar);
    if (!payload) return "falhou";
    return api.gerarECompartilharCartao(payload);
  });

  const hashAtual = window.location.hash;
  const temaAtivoScroll = temaRotaLugar(hashAtual);

  const listaEl = container.querySelector<HTMLElement>(
    "[data-lista-municipios]",
  );
  if (listaEl) {
    const escopo: EscopoTabelaMunicipios =
      lugar.tipo === "estado"
        ? { tipo: "estado", uf: lugar.chave }
        : {
            tipo: "regiao",
            nome: lugar.nome,
            slug: lugar.chave,
            ufs: lugar.ufs,
          };
    montarTabelaMunicipiosEstado(
      listaEl,
      c.agregado.lista,
      escopo,
      c.dados.frota,
    );
    // Histórico (e futuros temas abaixo da lista): re-rola após os cartões
    // mobile expandirem o layout — cancela se o usuário já rolou.
    agendarReScrollAposListaMunicipios(container, id, hashAtual);
  }
  ligarOrdenacaoTipos(container, c);
  if (lugar.tipo === "regiao") {
    container.addEventListener("click", (ev) => {
      const t = ev.target as Element | null;
      if (t?.closest?.("[data-lug-est-aleatorio]")) {
        const hash = sortearEstadoRegiao(lugar.ufs);
        if (hash) window.location.hash = hash;
        return;
      }
      if (t?.closest?.("[data-lug-est-duelo]")) {
        const hash = sortearDueloEstadosRegiao(lugar.ufs);
        if (hash) window.location.hash = hash;
        return;
      }
      const b = t?.closest?.(".lug-est-ordenar");
      if (!b) return;
      const v = b.getAttribute("data-ordem") ?? "";
      if (!ehOrdemEstadosRegiao(v)) return;
      estado.ordemEstados = v;
      redesenharEstadosRegiao(container, c, estado);
      container
        .querySelector<HTMLButtonElement>(`.lug-est-ordenar[data-ordem="${v}"]`)
        ?.focus({ preventScroll: true });
    });
    container.addEventListener("change", (ev) => {
      const s = ev.target as HTMLSelectElement | null;
      if (
        !s?.classList?.contains("lug-est-ordem") ||
        !ehOrdemEstadosRegiao(s.value)
      )
        return;
      estado.ordemEstados = s.value;
      redesenharEstadosRegiao(container, c, estado);
    });
  }
  const hist = preencherHistorico(container, c, id, estado);
  const mm = preencherMM(container, lugar, id, dados);
  void preencherPerfil(container, c, id);

  // Ctrl+K / SEO: `#/estado|regiao/.../<tema>` cai na seção (sync no DOM
  // local; exclusivos só após MM; histórico re-rola após lista + série).
  rolarParaTemaLugarSeHouver(container, id, hashAtual);
  if (temaAtivoScroll === "exclusivos") {
    void mm.then(() => {
      if (id !== renderAtual || !container.isConnected) return;
      rolarParaTemaLugarSeHouver(container, id, window.location.hash);
    });
  } else {
    void mm;
  }
  if (temaAtivoScroll === "historico") {
    void hist.then(() => {
      if (id !== renderAtual || !container.isConnected) return;
      rolarParaTemaLugarSeHouver(container, id, window.location.hash);
    });
  } else {
    void hist;
  }
}

export function renderizarEstado(
  container: HTMLElement,
  dados: Dados,
  uf: string,
): void {
  const u = uf.toUpperCase();
  if (!dados.meta.ufs[u]) {
    ++renderAtual;
    naoEncontrado(container, "Estado", uf, formatarMes(dados.frota.mes));
    return;
  }
  renderizar(container, dados, lugarEstado(u, dados.meta.ufs));
}

export function renderizarRegiao(
  container: HTMLElement,
  dados: Dados,
  slug: string,
): void {
  const r = regiaoPorSlug(slug);
  if (!r) {
    ++renderAtual;
    naoEncontrado(container, "Região", slug, formatarMes(dados.frota.mes));
    return;
  }
  renderizar(container, dados, lugarRegiao(r));
}
