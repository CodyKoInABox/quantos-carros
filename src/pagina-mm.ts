/** Páginas de marca (#/marca/<slug>) e de modelo (#/modelo/<marca>/<slug>). */

import "./marcas-moderno.css";
import "./marcas-leitura-moderno.css";
import "./marca-modelo-detalhe-moderno.css";

import type { Dados } from "./dados";
import {
  comModeloMarcaNoHash,
  eModeloSemInformacao,
  lerComModeloMarcaDoHash,
  somarModelosDefinidos,
} from "./dados-mm";
import {
  htmlCheckboxComModelo,
  htmlDetalheComModelo,
  htmlVazioModelosMarca,
} from "./filtro-modelo";
import {
  formatarContagem,
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
} from "./format";
import { mostrarErroRede } from "./erro-rede";
import { esc } from "./html";
import {
  criarBotaoFavorito,
  itemFavoritoMarca,
  itemFavoritoModelo,
  lerFavoritos,
} from "./favoritos";
import { normalizar } from "./busca";
import { montarLista } from "./lista";
import {
  agregarRegioesDeUfs,
  agrupar,
  cidadesDoRanking,
  csvCidadesMM,
  csvRegioesMM,
  direcaoPadraoColunaCidadesMM,
  direcaoPadraoColunaGeoMM,
  ehColunaOrdemCidadesMM,
  ehColunaOrdemGeoMM,
  ehColunaOrdemModelosMM,
  atalhoCompararTopCidadesMM,
  botaoCidadeAleatoriaMM,
  botaoEstadoAleatorioMM,
  botaoSortearDueloCidadesMM,
  botaoSortearDueloEstadosMM,
  htmlSorteiosModelosMarcaMM,
  formatarOrdMmCidades,
  formatarOrdMmModelos,
  htmlNomeMunicipioMm,
  lerBuscaMmCidades,
  lerOrdMmCidades,
  lerOrdMmModelos,
  linkCompararTopCidadesMM,
  linkCompararTopModelos,
  linhaCidadeMM,
  linhaGeoDeGrupo,
  linhaGeoDeRegiao,
  montarGeografia,
  nomeArquivoCsvCidadesMM,
  nomeArquivoCsvRegioesMM,
  ORDEM_CIDADES_MM_PADRAO,
  ORDEM_GEO_MM_PADRAO,
  ORDEM_MODELOS_MM_PADRAO,
  ORDENS_CIDADES_MM,
  ORDENS_GRUPOS_MM,
  ordemGruposDeGeoMM,
  ordenarCidadesMM,
  ordenarGruposMM,
  ordenarGruposPorGeoMM,
  ordenarLinhasModelosMM,
  ordenarRegioesMM,
  ordenarRegioesPorGeoMM,
  porUf,
  proximaOrdemCidadesMM,
  proximaOrdemGeoMM,
  proximaOrdemModelosMM,
  rotuloCompararTopCidadesMM,
  rotuloCompararTopEstadosMM,
  rotuloCompararTopModelos,
  rotuloCompararTopRegioesMM,
  sincronizarUrlMmCidades,
  somarCidades,
  sortearCidadeMM,
  sortearDueloCidadesMM,
  sortearDueloEstadosMM,
  sortearDueloModelosMM,
  sortearEstadoMM,
  sortearModeloMM,
  temFiltroRapidoCidadesMM,
  temOrdMmCidadesValido,
  textoContagemCidadesMM,
  htmlFiltroRapidoBuscaCidadesMM,
  valorBarraGeoMM,
  valorBarraGrupoMM,
  valorBarraRegiaoMM,
} from "./mm-geo";
import type {
  CidadeNoRanking,
  ColunaOrdemCidadesMM,
  ColunaOrdemGeoMM,
  ColunaOrdemModelosMM,
  EscopoUrlMmCidades,
  EstadoOrdemCidadesMM,
  EstadoOrdemGeoMM,
  EstadoOrdemModelosMM,
  Geografia,
  Grupo,
  LinhaCidadeMM,
  LinhaModeloMarcaMM,
  OrdemGruposMM,
  RegiaoMM,
} from "./mm-geo";
import {
  agruparAnos,
  carregarIndice,
  carregarMarca,
  marcasVizinhas,
  modelosPorteParecido,
  outrosModelosDaMarca,
  resumirAnos,
  somarHistogramas,
  textoRazao,
} from "./mm";
import type { Histograma, IndiceMM, Modelo, ModeloDaMarca } from "./mm";
import { aplicarFotoRuntime, aplicarFotos, chaveModelo } from "./fotos";
import { sortearMarcaAleatoria } from "./marca-aleatoria";
import { sortearModeloAleatorio } from "./modelo-aleatorio";
import { anos, pct } from "./municipio-mm";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoMarca, resumoTextoModelo } from "./copiar-resumo-paginas";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import { botaoCartaoImagem, ligarCartaoImagem } from "./cartao-imagem-botao";
import { baixarCsv, botaoBaixarCsv } from "./csv";
import { botaoImprimir } from "./imprimir";
import { htmlMarcaModeloNaoEncontrado } from "./estado-vazio";
import { renderizarSkeletonPagina } from "./skeleton";
import { tituloPagina } from "./titulos";
import { linkMapaVeiculo } from "./selecao";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";
import {
  buscarCatalogoExclusivo,
  ehCategoriaMoto,
  hashExclusivosDoGrupo,
  montarExclusivos,
  renderizarOrigemClicavel,
  sortearMarcaExclusiva,
  tipoExclusivoDaCategoria,
  vizinhasExclusivas,
  type ItemCatalogoExclusivo,
} from "./exclusivos";
import {
  filtrarCidadesMmEnriquecido,
  hashPesquisaMm,
  htmlBadgesHeroMm,
  htmlResumoConcentracaoMm,
  htmlSecaoPerfilLocalMm,
  badgesHeroMm,
  opcoesRegiaoMm,
  opcoesSedePerfilMm,
  ranquearCidadesMmComPosicaoOficial,
  resumoConcentracaoMm,
  resumoGeoDeCidadesMm,
  rotuloPctCidadeNoAlvo,
  rotuloSedePerfilMm,
  sedePadraoPerfilMm,
  slugRegiaoDaUfMm,
  ufsDasCidadesMm,
} from "./mm-enriquecido";
import {
  aplicarBuscaCidadesSecaoMm,
  htmlBuscaCidadesMarca,
} from "./marca-cidades-busca";
import {
  htmlCartogramaUf,
  ligarCartogramaUf,
  totalNacionalUf,
  totaisPorUfDeCidades,
} from "./mapa-uf-cartograma";
import { htmlSecaoRegioesModelo } from "./modelo-regioes";
import {
  atribuirPosicoesOficiaisModelosMarca,
  botaoLimparBuscaModelosMarca,
  filtrarModelosMarcaPorBusca,
  htmlAtalhoDueloTopModelosMarca,
  htmlCelulaParticipacaoMarca,
  htmlContagemModelosMarca,
  htmlControlesBuscaModelosMarca,
  htmlPosicaoModeloMarca,
  temBuscaModelosMarca,
  textoContagemModelosMarca,
} from "./marca-modelos-ux";
import {
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRanking,
  hashRegiao,
} from "./rotas";
import { htmlNavegacaoMarca, htmlNavegacaoModelo } from "./marca-navegacao";
import {
  htmlAcoesHeroMmDetalhe,
  htmlAtalhoDuelarMaisAcoesMm,
  htmlHeroMmDetalhe,
  htmlKpisMmDetalhe,
  htmlVoltarMmDetalhe,
  ligarMaisAcoesMm,
  ligarPaineisImpressaoMm,
  modeloTopoElegivelDueloMm,
  painelMmDetalhe,
  secaoAbertaMmDetalhe,
  type KpiMmDetalhe,
} from "./mm-detalhe-ui";

/** População mínima para entrar no ranking "por 1.000 hab." (evita distorção de cidades minúsculas). */
export const POP_MINIMA_POR_MIL = 5_000;

/**
 * Nota sobre veículos sem ano informado na página de marca/modelo.
 * Concordância real: "1 veículo …" / "N veículos …".
 */
export function notaVeiculosSemAnoInformado(semAno: number): string {
  return `${formatarContagem(semAno, "veículo", "veículos")} sem ano informado.`;
}

let geoCache: { dados: Dados; geo: Geografia } | null = null;
function geografia(dados: Dados): Geografia {
  if (geoCache?.dados !== dados)
    geoCache = { dados, geo: montarGeografia(dados) };
  return geoCache.geo;
}

let renderAtual = 0;

function ordinal(n: number, feminino = true): string {
  return formatarInteiro(n) + (feminino ? "ª" : "º");
}

function porMil(qtd: number, pop: number): string {
  return pop > 0 ? formatarPorMil((qtd / pop) * 1000) : "–";
}

function barra(v: number, max: number): string {
  return `<td class="barra-celula"><span class="barra" style="width:${max > 0 ? ((v / max) * 100).toFixed(1) : 0}%"></span></td>`;
}

const COL_GRAF = `<th scope="col"><span class="sr-only">Gráfico</span></th>`;

function linkCidade(c: { codigo: string; nome: string; uf: string }): string {
  return `<a href="${hashMunicipio(c.codigo, c.nome)}">${esc(c.nome)}</a> <span class="busca-uf">${esc(c.uf)}</span>`;
}

/** O que as duas páginas têm em comum. */
interface Alvo {
  tipo: "marca" | "modelo";
  /** "a marca" / "o modelo" */
  artigo: string;
  nome: string;
  porPosicao: Map<number, number>;
  total: number;
  anos: Histograma | null;
  semAno: number;
  importados: number;
  versoes: [string, number][];
  /** Só na página da marca. */
  modelos: ModeloDaMarca[];
}

interface Ctx {
  dados: Dados;
  indice: IndiceMM;
  geo: Geografia;
  alvo: Alvo;
  ufs: Grupo[];
  regioes: RegiaoMM[];
  cidades: CidadeNoRanking[];
  populacaoBr: number;
  frotaBr: number;
  anoRef: number;
}

function montarCtx(dados: Dados, indice: IndiceMM, alvo: Alvo): Ctx {
  const geo = geografia(dados);
  const ufs = agrupar(geo, alvo.porPosicao, porUf(geo));
  return {
    dados,
    indice,
    geo,
    alvo,
    ufs,
    regioes: agregarRegioesDeUfs(ufs, alvo.total),
    cidades: cidadesDoRanking(geo, alvo.porPosicao),
    populacaoBr: geo.populacao.reduce((a, b) => a + b, 0),
    frotaBr: geo.frota.reduce((a, b) => a + b, 0),
    anoRef: Number(indice.mes.slice(0, 4)),
  };
}

function secaoDestaques(c: Ctx): string {
  const { alvo } = c;
  const frases: string[] = [];
  const shareBr = alvo.total / c.frotaBr;
  const ufMais = c.ufs
    .filter((u) => u.frota > 0)
    .map((u) => ({ ...u, s: u.qtd / u.frota }))
    .sort((a, b) => b.s - a.s);
  const nomeUf = (uf: string) => c.dados.meta.ufs[uf] ?? uf;
  if (ufMais.length && alvo.total > 0) {
    const a = ufMais[0]!;
    const z = ufMais[ufMais.length - 1]!;
    frases.push(
      "Estado onde é proporcionalmente mais comum: <strong>" +
        esc(nomeUf(a.chave)) +
        "</strong> (" +
        pct(a.qtd, a.frota) +
        " da frota, " +
        textoRazao(a.s / shareBr) +
        " que no Brasil). Onde é menos comum: <strong>" +
        esc(nomeUf(z.chave)) +
        "</strong> (" +
        pct(z.qtd, z.frota) +
        ").",
    );
  }
  const r = c.regioes.find((x) => x.total > 0);
  if (r && alvo.total > 0)
    frases.push(
      `A região <strong>${esc(r.nome)}</strong> concentra ${pct(r.total, alvo.total)} dos veículos d${alvo.artigo}.`,
    );
  const topAbs = c.cidades.slice().sort((a, b) => b.qtd - a.qtd)[0];
  if (topAbs)
    frases.push(
      `A cidade com mais é <strong>${linkCidade(topAbs)}</strong>, com ${formatarInteiro(topAbs.qtd)} (${pct(topAbs.qtd, alvo.total)} do país).`,
    );
  const topMil = c.cidades
    .filter((x) => c.geo.populacao[x.posicao]! >= POP_MINIMA_POR_MIL)
    .sort((a, b) => b.porMil - a.porMil)[0];
  if (topMil)
    frases.push(
      `Em relação à população, lidera <strong>${linkCidade(topMil)}</strong>: ${formatarPorMil(topMil.porMil)} por 1.000 hab. (Brasil: ${porMil(alvo.total, c.populacaoBr)}).`,
    );
  const comVeic = c.cidades.length;
  frases.push(
    `Aparece em ${formatarInteiro(comVeic)} dos ${formatarInteiro(c.geo.codigos.length)} municípios (${pct(comVeic, c.geo.codigos.length)}).`,
  );
  return `<ul class="destaques">${frases.map((f) => `<li>${f}</li>`).join("")}</ul>`;
}

/** Índice da coluna destacada no modo avançado do seletor (0 = Estado…). */
const COLUNA_ORDEM_UF: Record<OrdemGruposMM, number> = {
  nome: 0,
  qtd: 1,
  "pct-frota": 3,
  "por-mil": 4,
  "vs-brasil": 5,
};

/** Modo de ordenação da geografia: colunas clicáveis ou seletor avançado. */
type ModoOrdemGeo =
  | { tipo: "geo"; ordem: EstadoOrdemGeoMM }
  | { tipo: "grupos"; ordem: OrdemGruposMM };

const MODO_ORDEM_GEO_PADRAO: ModoOrdemGeo = {
  tipo: "geo",
  ordem: ORDEM_GEO_MM_PADRAO,
};

function botaoOrdemGeo(
  coluna: ColunaOrdemGeoMM,
  atual: EstadoOrdemGeoMM | null,
  rotulo: string,
  numerico = true,
): string {
  const ativo = atual !== null && atual.coluna === coluna;
  const aria = ativo
    ? atual!.direcao === "asc"
      ? "ascending"
      : "descending"
    : "none";
  const classes = [numerico ? "num" : "", ativo ? "mm-col-ordenada" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    `<th scope="col"${classes ? ` class="${classes}"` : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar mm-geo-ordenar${numerico ? "" : " lug-mun-ordenar-nome"}${ativo ? " ativo" : ""}" data-mm-geo-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual!.direcao === "asc" ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function thAvancado(rotulo: string, destaque: boolean): string {
  const classes = ["num", destaque ? "mm-col-ordenada" : ""]
    .filter(Boolean)
    .join(" ");
  return `<th scope="col" class="${classes}">${esc(rotulo)}</th>`;
}

function cabecalhoGrupos(
  rotulo: string,
  modo: ModoOrdemGeo = MODO_ORDEM_GEO_PADRAO,
): string {
  const geo = modo.tipo === "geo" ? modo.ordem : null;
  const avancado = modo.tipo === "grupos" ? modo.ordem : null;
  const iAvancado = avancado ? COLUNA_ORDEM_UF[avancado] : -1;
  return (
    `<tr>` +
    botaoOrdemGeo("nome", geo, rotulo, false) +
    botaoOrdemGeo("total", geo, "Veículos") +
    botaoOrdemGeo("pct", geo, "% do total") +
    thAvancado("% da frota local", iAvancado === 3) +
    botaoOrdemGeo("por100k", geo, "Por 100 mil hab.") +
    thAvancado("vs. Brasil", iAvancado === 5) +
    COL_GRAF +
    `</tr>`
  );
}

function linhasGrupos(
  c: Ctx,
  grupos: readonly Grupo[],
  nome: (k: string) => string,
  link: ((k: string) => string) | undefined,
  modo: ModoOrdemGeo,
): string {
  const { alvo } = c;
  const shareBr = alvo.total / c.frotaBr;
  const ordenados =
    modo.tipo === "geo"
      ? ordenarGruposPorGeoMM(grupos, modo.ordem, alvo.total, nome)
      : ordenarGruposMM(grupos, modo.ordem, { shareBr, nome });
  const valores =
    modo.tipo === "geo"
      ? ordenados.map((g) =>
          valorBarraGeoMM(
            linhaGeoDeGrupo(g, nome(g.chave), alvo.total),
            modo.ordem.coluna,
          ),
        )
      : ordenados.map((g) => valorBarraGrupoMM(g, modo.ordem, shareBr));
  const max = Math.max(0, ...valores);
  return ordenados
    .map((g, i) => {
      const v = valores[i]!;
      const por100k = g.populacao > 0 ? (g.qtd / g.populacao) * 100_000 : 0;
      return (
        `<tr><th scope="row">${
          link
            ? `<a href="${esc(link(g.chave))}">${esc(nome(g.chave))}</a>`
            : esc(nome(g.chave))
        }</th>` +
        `<td class="num">${formatarInteiro(g.qtd)}</td>` +
        `<td class="num" data-rotulo="% do total d${alvo.artigo}">${pct(g.qtd, alvo.total)}</td>` +
        `<td class="num" data-rotulo="% da frota local">${pct(g.qtd, g.frota)}</td>` +
        `<td class="num" data-rotulo="Por 100 mil hab.">${formatarDecimal(por100k)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(g.frota > 0 && shareBr > 0 ? g.qtd / g.frota / shareBr : null)}</td>` +
        barra(v, max) +
        `</tr>`
      );
    })
    .join("");
}

function tabelaGrupos(
  c: Ctx,
  grupos: Grupo[],
  rotulo: string,
  nome: (k: string) => string,
  link?: (k: string) => string,
  modo: ModoOrdemGeo = MODO_ORDEM_GEO_PADRAO,
  comOrdem = false,
): string {
  const { alvo } = c;
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"${comOrdem ? ' data-mm-uf-tabela="1"' : ""}><thead>${cabecalhoGrupos(rotulo, comOrdem ? modo : MODO_ORDEM_GEO_PADRAO)}</thead>` +
    `<tbody>${linhasGrupos(c, grupos, nome, link, modo)}</tbody>` +
    `<tfoot><tr><th scope="row">Brasil</th><td class="num">${formatarInteiro(alvo.total)}</td><td class="num">100%</td><td class="num">${pct(alvo.total, c.frotaBr)}</td><td class="num">${formatarDecimal(c.populacaoBr > 0 ? (alvo.total / c.populacaoBr) * 100_000 : 0)}</td><td></td><td></td></tr></tfoot>` +
    `</table></div>`
  );
}
function ordemGruposDoModo(modo: ModoOrdemGeo): OrdemGruposMM {
  return modo.tipo === "geo" ? ordemGruposDeGeoMM(modo.ordem) : modo.ordem;
}

function ufsOrdenadosDoModo(c: Ctx, modo: ModoOrdemGeo): Grupo[] {
  const nome = nomeEstado(c);
  if (modo.tipo === "geo")
    return ordenarGruposPorGeoMM(c.ufs, modo.ordem, c.alvo.total, nome);
  return ordenarGruposMM(c.ufs, modo.ordem, {
    shareBr: c.frotaBr > 0 ? c.alvo.total / c.frotaBr : 0,
    nome,
  });
}

/** Comparar top 2/3 na ordem já aplicada (respeita asc/desc das colunas). */
function compararTopEstadosOrdenados(
  ufsOrdenados: readonly Grupo[],
): { href: string; n: number } | null {
  const top = ufsOrdenados.slice(0, 3).map((g) => g.chave);
  if (top.length < 2) return null;
  return { href: hashCompararEstados(top), n: top.length };
}

function compararTopRegioesOrdenadas(
  regioesOrdenadas: readonly RegiaoMM[],
): { href: string; n: number } | null {
  const top = regioesOrdenadas
    .filter((r) => r.total > 0)
    .slice(0, 3)
    .map((r) => r.slug);
  if (top.length < 2) return null;
  return { href: hashCompararRegioes(top), n: top.length };
}

function seletorOrdemEstados(
  c: Ctx,
  modo: ModoOrdemGeo = MODO_ORDEM_GEO_PADRAO,
): string {
  const ordemSel = ordemGruposDoModo(modo);
  const comparar = compararTopEstadosOrdenados(ufsOrdenadosDoModo(c, modo));
  const estadoAleatorio = botaoEstadoAleatorioMM(c.ufs);
  const dueloEstados = botaoSortearDueloEstadosMM(c.ufs);
  return (
    `<div class="lista-controles mm-uf-ordem">` +
    `<label class="controle br-ordem-seletor mm-uf-ordem-seletor"><span>Ordenar por</span> <select data-mm-uf-ordem aria-label="Ordenar estados por">` +
    ORDENS_GRUPOS_MM.map(
      (o) =>
        `<option value="${o.valor}"${o.valor === ordemSel ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    ).join("") +
    `</select></label>` +
    (comparar
      ? `<a class="cmp-link-cidade" data-mm-uf-comparar href="${esc(comparar.href)}">${esc(rotuloCompararTopEstadosMM(comparar.n))}</a>`
      : "") +
    estadoAleatorio +
    dueloEstados +
    `</div>`
  );
}

function nomeEstado(c: Ctx): (k: string) => string {
  return (k) => `${c.dados.meta.ufs[k] ?? k} (${k})`;
}

function cabecalhoRegioesTabela(modo: ModoOrdemGeo): string {
  const geo = modo.tipo === "geo" ? modo.ordem : null;
  return (
    `<tr>` +
    botaoOrdemGeo("nome", geo, "Região", false) +
    botaoOrdemGeo("total", geo, "Veículos") +
    botaoOrdemGeo("pct", geo, "% do total") +
    botaoOrdemGeo("por100k", geo, "Por 100 mil hab.") +
    COL_GRAF +
    `</tr>`
  );
}

function regioesOrdenadasDoModo(
  regioes: readonly RegiaoMM[],
  modo: ModoOrdemGeo,
  shareBr: number,
): RegiaoMM[] {
  if (modo.tipo === "geo") return ordenarRegioesPorGeoMM(regioes, modo.ordem);
  return ordenarRegioesMM(regioes, modo.ordem, shareBr);
}

function linhasRegioesMM(
  regioes: readonly RegiaoMM[],
  modo: ModoOrdemGeo,
  shareBr: number,
): string {
  const ordenadas = regioesOrdenadasDoModo(regioes, modo, shareBr);
  const valores =
    modo.tipo === "geo"
      ? ordenadas.map((r) =>
          valorBarraGeoMM(linhaGeoDeRegiao(r), modo.ordem.coluna),
        )
      : ordenadas.map((r) => valorBarraRegiaoMM(r, modo.ordem, shareBr));
  const max = Math.max(0, ...valores);
  return ordenadas
    .map((r, i) => {
      const v = valores[i]!;
      return (
        `<tr><th scope="row"><a href="${esc(hashRegiao(r.slug))}">${esc(r.nome)}</a></th>` +
        `<td class="num">${formatarInteiro(r.total)}</td>` +
        `<td class="num" data-rotulo="% do total">${pct(r.pct, 1)}</td>` +
        `<td class="num" data-rotulo="Por 100 mil hab.">${esc(formatarDecimal(r.por100Mil))}</td>` +
        barra(v, max) +
        `</tr>`
      );
    })
    .join("");
}

function tabelaRegioesMM(
  regioes: readonly RegiaoMM[],
  modo: ModoOrdemGeo,
  shareBr: number,
): string {
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes" data-mm-reg-tabela>` +
    `<thead>${cabecalhoRegioesTabela(modo)}</thead>` +
    `<tbody>${linhasRegioesMM(regioes, modo, shareBr)}</tbody>` +
    `</table></div>`
  );
}

/** Regiões do bloco Por região; com ?com_modelo=1 na marca, ignora "Sem modelo informado". */
function regioesParaExibicao(
  c: Ctx,
  comModelo: boolean,
): {
  regioes: RegiaoMM[];
  total: number;
} {
  if (!comModelo || c.alvo.tipo !== "marca")
    return { regioes: c.regioes, total: c.alvo.total };
  const vis = modelosDaMarcaVisiveis(c, true);
  const porPosicao = somarCidades(vis.modelos.map((m) => m.cidades));
  const ufs = agrupar(c.geo, porPosicao, porUf(c.geo));
  return {
    regioes: agregarRegioesDeUfs(ufs, vis.total),
    total: vis.total,
  };
}

function botaoCsvRegioesMM(): string {
  return (
    `<button type="button" class="copiar-link baixar-csv" data-mm-reg-csv ` +
    `title="Baixar a distribuição por região em CSV (para Excel)">Baixar CSV</button>`
  );
}

function cabecalhoRegioesMM(
  regioes: readonly RegiaoMM[],
  modo: ModoOrdemGeo,
  shareBr: number,
): string {
  const comparar = compararTopRegioesOrdenadas(
    regioesOrdenadasDoModo(regioes, modo, shareBr),
  );
  const linkCmp = comparar
    ? `<a class="cmp-link-cidade" data-mm-reg-comparar href="${esc(comparar.href)}">${esc(rotuloCompararTopRegioesMM(comparar.n))}</a>`
    : `<a class="cmp-link-cidade" data-mm-reg-comparar hidden href="#"></a>`;
  return (
    `<div class="exc-geo-subcab mm-subcabecalho">` +
    `<h3>Por região</h3>` +
    linkCmp +
    botaoCsvRegioesMM() +
    `</div>`
  );
}

function secaoGeografia(c: Ctx, comModelo = false): string {
  const nomeUf = nomeEstado(c);
  const { regioes, total } = regioesParaExibicao(c, comModelo);
  const shareBr = c.frotaBr > 0 ? total / c.frotaBr : 0;
  const modo = MODO_ORDEM_GEO_PADRAO;
  return (
    `<section class="secao" data-mm-reg-secao>` +
    cabecalhoRegioesMM(regioes, modo, shareBr) +
    tabelaRegioesMM(regioes, modo, shareBr) +
    `</section>` +
    `<section class="secao" data-mm-uf-secao><h3>Por estado</h3>${seletorOrdemEstados(c, modo)}` +
    tabelaGrupos(c, c.ufs, "Estado", nomeUf, hashEstado, modo, true) +
    `<p class="nota">Clique no título de uma coluna para ordenar (de novo para inverter). "% da frota local" e "vs. Brasil" usam a frota total do lugar (arquivo por tipo do SENATRAN) — escolha-os no seletor Ordenar por.</p></section>`
  );
}

function tabelaCidades(
  lista: CidadeNoRanking[],
  totalAlvo: number,
  rotuloPctAlvo: string,
): string {
  return (
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes mm-tabela-municipios"><thead><tr>` +
    `<th scope="col">Cidade</th><th scope="col" class="num">Quantidade</th>` +
    `<th scope="col" class="num">${esc(rotuloPctAlvo)}</th>` +
    `<th scope="col" class="num">Por 1.000 hab.</th><th scope="col" class="num">% da frota</th>` +
    `</tr></thead><tbody>` +
    lista
      .map(
        (x, i) =>
          // Estrela compacta ao lado do link (btn-favorito soIcone); oculta em @media print.
          `<tr><th scope="row">${htmlNomeMunicipioMm(x, { posicao: i + 1, mostrarUf: true })}</th>` +
          `<td class="num">${formatarInteiro(x.qtd)}</td>` +
          `<td class="num" data-rotulo="${esc(rotuloPctAlvo)}">${esc(rotuloPctCidadeNoAlvo(x.qtd, totalAlvo))}</td>` +
          `<td class="num" data-rotulo="Por 1.000 hab.">${formatarPorMil(x.porMil)}</td>` +
          `<td class="num" data-rotulo="% da frota">${pct(x.participacao, 1)}</td>` +
          `</tr>`,
      )
      .join("") +
    `</tbody></table></div>`
  );
}

function cabecalhoCidades(
  titulo: string,
  comparar: { href: string; n: number } | null,
): string {
  return (
    `<div class="mm-subcabecalho"><h4>${esc(titulo)}</h4>` +
    (comparar
      ? `<a class="cmp-link-cidade" href="${esc(comparar.href)}">${esc(rotuloCompararTopCidadesMM(comparar.n))}</a>`
      : "") +
    `</div>`
  );
}

/** Cidades da seção; com ?com_modelo=1 na marca, ignora "Sem modelo informado". */
function cidadesParaExibicao(c: Ctx, comModelo: boolean): CidadeNoRanking[] {
  if (!comModelo || c.alvo.tipo !== "marca") return c.cidades;
  const vis = modelosDaMarcaVisiveis(c, true);
  const porPosicao = somarCidades(vis.modelos.map((m) => m.cidades));
  return cidadesDoRanking(c.geo, porPosicao);
}

function totalAlvoCidades(c: Ctx, comModelo: boolean): number {
  if (!comModelo || c.alvo.tipo !== "marca") return c.alvo.total;
  return modelosDaMarcaVisiveis(c, true).total;
}

function rotuloPctAlvoMm(c: Ctx): string {
  return c.alvo.tipo === "marca" ? "% da marca" : "% do modelo";
}

function secaoCidades(c: Ctx, comModelo = false): string {
  const cidades = cidadesParaExibicao(c, comModelo);
  const totalAlvo = totalAlvoCidades(c, comModelo);
  const rotuloPct = rotuloPctAlvoMm(c);
  const abs = cidades
    .slice()
    .sort((a, b) => b.qtd - a.qtd)
    .slice(0, 15);
  const mil = cidades
    .filter((x) => c.geo.populacao[x.posicao]! >= POP_MINIMA_POR_MIL)
    .sort((a, b) => b.porMil - a.porMil)
    .slice(0, 15);
  const buscaInicial = lerBuscaMmCidades(
    typeof window !== "undefined" ? window.location.hash : "",
  );
  return (
    `<section class="secao" data-mm-cidades-secao><h3>Cidades com mais</h3>` +
    `<div class="lista-controles mm-cidades-busca-secao mm-filtro-rapido" data-mm-cidades-busca-secao role="search" aria-label="Buscar cidade ou UF da marca">` +
    htmlBuscaCidadesMarca({
      id: "mm-cidades-busca-secao",
      valor: buscaInicial,
    }) +
    `</div>` +
    `<div data-mm-cidades-busca-painel></div>` +
    `<div class="pagina-colunas"><div>${cabecalhoCidades("Em quantidade", linkCompararTopCidadesMM(abs))}${tabelaCidades(abs, totalAlvo, rotuloPct)}</div>` +
    `<div>${cabecalhoCidades("Por 1.000 habitantes", linkCompararTopCidadesMM(mil))}${tabelaCidades(mil, totalAlvo, rotuloPct)}` +
    `<p class="nota">Só cidades com pelo menos ${formatarInteiro(POP_MINIMA_POR_MIL)} habitantes. Frotas de locadoras e empresas costumam ser registradas em poucas cidades, o que pode puxar alguns números para cima.</p></div></div>` +
    `<details class="lista-completa" data-lista="cidades"><summary>Ver todas as ${formatarInteiro(cidades.length)} cidades</summary><div class="lista-corpo"></div></details>` +
    `</section>`
  );
}

function secaoAnos(c: Ctx): string {
  const h = c.alvo.anos;
  if (!h) return "";
  const r = resumirAnos(h, c.anoRef);
  const br = resumirAnos(c.indice.anos, c.anoRef);
  const faixas = agruparAnos(h, 5);
  const max = Math.max(...faixas.map((f) => f.qtd));
  const rotulo = (de: number, ate: number) =>
    de <= 1950
      ? `até ${ate}`
      : ate >= c.anoRef
        ? `${de} a ${c.anoRef}`
        : `${de} a ${ate}`;
  return (
    `<section class="secao"><h3>Anos de fabricação</h3>` +
    `<p>Idade média de <strong>${anos(r.idadeMedia)}</strong> (frota do Brasil: ${anos(br.idadeMedia)}). Ano mais comum: <strong>${r.anoMaisComum ?? "–"}</strong>. ` +
    `${pct(r.ate5, 1)} têm até 5 anos e ${pct(r.mais20, 1)} têm mais de 20.</p>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead><tr><th scope="col">Ano de fabricação</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">%</th>${COL_GRAF}</tr></thead><tbody>` +
    faixas
      .map(
        (f) =>
          `<tr><th scope="row">${rotulo(f.de, f.ate)}</th><td class="num">${formatarInteiro(f.qtd)}</td><td class="num" data-rotulo="%">${pct(f.qtd, r.total)}</td>${barra(f.qtd, max)}</tr>`,
      )
      .join("") +
    `</tbody></table></div>` +
    (c.alvo.semAno
      ? `<p class="nota">${notaVeiculosSemAnoInformado(c.alvo.semAno)}</p>`
      : "") +
    `</section>`
  );
}

function secaoVersoes(c: Ctx): string {
  const v = c.alvo.versoes.slice().sort((a, b) => b[1] - a[1]);
  if (!v.length) return "";
  const max = v[0]![1];
  return (
    `<section class="secao"><h3>Versões mais registradas</h3>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead><tr><th scope="col">Versão (como no RENAVAM)</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% d${c.alvo.artigo}</th>${COL_GRAF}</tr></thead><tbody>` +
    v
      .slice(0, 15)
      .map(
        ([t, q]) =>
          `<tr><th scope="row">${esc(t)}</th><td class="num">${formatarInteiro(q)}</td><td class="num" data-rotulo="%">${pct(q, c.alvo.total)}</td>${barra(q, max)}</tr>`,
      )
      .join("") +
    `</tbody></table></div>` +
    (v.length > 15
      ? `<details class="lista-completa" data-lista="versoes"><summary>Ver todas as ${formatarInteiro(v.length)} versões</summary><div class="lista-corpo"></div></details>`
      : "") +
    `<p class="nota">Texto da versão como aparece no arquivo do RENAVAM (só o prefixo de importado/marca é removido).</p></section>`
  );
}

function notaFonte(c: Ctx): string {
  const f = c.indice.fonte;
  return (
    `<section class="secao fontes"><h3>Fontes</h3><p><a href="${esc(f.pagina)}" rel="noopener">RENAVAM – frota por município, marca/modelo e ano de fabricação</a>, ${esc(formatarMes(c.indice.mes))}. ` +
    `Marca e modelo foram padronizados a partir do texto do arquivo (ex.: "VW/GOL 1.0" → Volkswagen Gol). ` +
    `Ficam de fora ${formatarInteiro(f.sem_municipio)} veículos sem município informado. População: IBGE.</p></section>`
  );
}

function modoDeSelect(valor: string): ModoOrdemGeo {
  const ordem = (valor as OrdemGruposMM) || "qtd";
  if (ordem === "pct-frota" || ordem === "vs-brasil")
    return { tipo: "grupos", ordem };
  if (ordem === "nome")
    return { tipo: "geo", ordem: { coluna: "nome", direcao: "asc" } };
  if (ordem === "por-mil")
    return { tipo: "geo", ordem: { coluna: "por100k", direcao: "desc" } };
  return { tipo: "geo", ordem: { coluna: "total", direcao: "desc" } };
}

function sincronizarSelect(
  sel: HTMLSelectElement | null,
  modo: ModoOrdemGeo,
): void {
  if (!sel) return;
  sel.value = ordemGruposDoModo(modo);
}

function ligarOrdenacaoEstados(
  el: HTMLElement,
  c: Ctx,
  comModelo = false,
): void {
  const sel = el.querySelector<HTMLSelectElement>("[data-mm-uf-ordem]");
  const tabelaUf = el.querySelector<HTMLTableElement>("[data-mm-uf-tabela]");
  const tabelaReg = el.querySelector<HTMLTableElement>("[data-mm-reg-tabela]");
  if (!tabelaUf) return;
  const tbodyUf = tabelaUf.tBodies[0];
  const theadUf = tabelaUf.tHead;
  if (!tbodyUf || !theadUf) return;
  const nomeUf = nomeEstado(c);
  const linkComparar = el.querySelector<HTMLAnchorElement>(
    "[data-mm-uf-comparar]",
  );
  const linkReg = el.querySelector<HTMLAnchorElement>("[data-mm-reg-comparar]");
  const { regioes, total } = regioesParaExibicao(c, comModelo);
  const shareBrReg = c.frotaBr > 0 ? total / c.frotaBr : 0;
  let modo: ModoOrdemGeo = MODO_ORDEM_GEO_PADRAO;

  const atualizarComparar = (
    link: HTMLAnchorElement | null,
    cmp: { href: string; n: number } | null,
    rotulo: (n: number) => string,
  ) => {
    if (!link) return;
    if (cmp) {
      link.href = cmp.href;
      link.textContent = rotulo(cmp.n);
      link.hidden = false;
    } else {
      link.hidden = true;
    }
  };

  const aplicar = (manterFoco?: ColunaOrdemGeoMM) => {
    theadUf.innerHTML = cabecalhoGrupos("Estado", modo);
    tbodyUf.innerHTML = linhasGrupos(c, c.ufs, nomeUf, hashEstado, modo);
    sincronizarSelect(sel, modo);
    atualizarComparar(
      linkComparar,
      compararTopEstadosOrdenados(ufsOrdenadosDoModo(c, modo)),
      rotuloCompararTopEstadosMM,
    );

    if (tabelaReg) {
      const theadReg = tabelaReg.tHead;
      const tbodyReg = tabelaReg.tBodies[0];
      if (theadReg && tbodyReg) {
        theadReg.innerHTML = cabecalhoRegioesTabela(modo);
        tbodyReg.innerHTML = linhasRegioesMM(regioes, modo, shareBrReg);
      }
    }
    atualizarComparar(
      linkReg,
      compararTopRegioesOrdenadas(
        regioesOrdenadasDoModo(regioes, modo, shareBrReg),
      ),
      rotuloCompararTopRegioesMM,
    );

    if (manterFoco)
      el.querySelector<HTMLButtonElement>(
        `.mm-geo-ordenar[data-mm-geo-ordem="${manterFoco}"]`,
      )?.focus({ preventScroll: true });
  };

  sel?.addEventListener("change", () => {
    modo = modoDeSelect(sel.value);
    aplicar();
  });

  el.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-mm-est-aleatoria]")) {
      const hash = sortearEstadoMM(c.ufs);
      if (hash) window.location.hash = hash;
      return;
    }
    if (t?.closest?.("[data-mm-est-duelo]")) {
      const hash = sortearDueloEstadosMM(c.ufs);
      if (hash) window.location.hash = hash;
      return;
    }
    const b = t?.closest?.(".mm-geo-ordenar");
    if (!b) return;
    const col = b.getAttribute("data-mm-geo-ordem") ?? "";
    if (!ehColunaOrdemGeoMM(col)) return;
    modo =
      modo.tipo === "geo"
        ? { tipo: "geo", ordem: proximaOrdemGeoMM(modo.ordem, col) }
        : {
            tipo: "geo",
            ordem: {
              coluna: col,
              direcao: direcaoPadraoColunaGeoMM(col),
            },
          };
    aplicar(col);
  });
}

function ligarCsvRegioes(
  el: HTMLElement,
  c: Ctx,
  opcoes: {
    marcaSlug: string;
    modeloSlug?: string;
    comModelo?: boolean;
  },
): void {
  el.querySelector("[data-mm-reg-csv]")?.addEventListener("click", () => {
    const comModelo = !!opcoes.comModelo;
    const { regioes, total } = regioesParaExibicao(c, comModelo);
    const shareBr = c.frotaBr > 0 ? total / c.frotaBr : 0;
    const thAtivo = el.querySelector<HTMLTableCellElement>(
      "[data-mm-reg-tabela] thead th[aria-sort]:not([aria-sort='none'])",
    );
    const btn = thAtivo?.querySelector<HTMLButtonElement>(
      "[data-mm-geo-ordem]",
    );
    const col = btn?.getAttribute("data-mm-geo-ordem") ?? "";
    const aria = thAtivo?.getAttribute("aria-sort");
    let ordenadas: RegiaoMM[];
    if (
      ehColunaOrdemGeoMM(col) &&
      (aria === "ascending" || aria === "descending")
    ) {
      ordenadas = ordenarRegioesPorGeoMM(regioes, {
        coluna: col,
        direcao: aria === "ascending" ? "asc" : "desc",
      });
    } else {
      const ordem =
        (el.querySelector<HTMLSelectElement>("[data-mm-uf-ordem]")
          ?.value as OrdemGruposMM) || "qtd";
      ordenadas = ordenarRegioesMM(regioes, ordem, shareBr);
    }
    baixarCsv(
      nomeArquivoCsvRegioesMM({
        tipo: opcoes.modeloSlug ? "modelo" : "marca",
        marcaSlug: opcoes.marcaSlug,
        modeloSlug: opcoes.modeloSlug,
        comModelo,
      }),
      csvRegioesMM(ordenadas),
    );
  });
}

function botaoOrdemCidades(
  coluna: ColunaOrdemCidadesMM,
  atual: EstadoOrdemCidadesMM,
  rotulo: string,
  numerico = true,
): string {
  const ativo = atual.coluna === coluna;
  const aria = ativo
    ? atual.direcao === "asc"
      ? "ascending"
      : "descending"
    : "none";
  const classes = [numerico ? "num" : "", ativo ? "mm-col-ordenada" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    `<th scope="col"${classes ? ` class="${classes}"` : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar mm-cidades-ordenar${numerico ? "" : " mm-cidades-ordenar-nome"}${ativo ? " ativo" : ""}" data-mm-cidades-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.direcao === "asc" ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function cabecalhoCidadesLista(
  ordem: EstadoOrdemCidadesMM = ORDEM_CIDADES_MM_PADRAO,
  rotuloPctAlvo = "% da marca",
): string {
  return (
    `<tr>` +
    botaoOrdemCidades("nome", ordem, "Município", false) +
    botaoOrdemCidades("uf", ordem, "UF", false) +
    botaoOrdemCidades("qtd", ordem, "Veículos") +
    `<th scope="col" class="num">${esc(rotuloPctAlvo)}</th>` +
    botaoOrdemCidades("porMil", ordem, "Por 1.000 hab.") +
    botaoOrdemCidades("pct", ordem, "% da frota") +
    `</tr>`
  );
}

function opcoesOrdemCidades(ordem: EstadoOrdemCidadesMM): string {
  return ORDENS_CIDADES_MM.map(
    (o) =>
      `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
  ).join("");
}

/** Linha de UI + dados normalizados para ordenar a lista completa de cidades. */
interface LinhaCidadeUi {
  sort: LinhaCidadeMM;
  html: string;
  grupo: string;
  /** Slug IBGE da macrorregião (filtro Região). */
  regiao: string;
  destaque: boolean;
  /** Posição no ranking por qtd (1-based); preservada ao filtrar/reordenar. */
  posicaoOficial: number;
}

function linhasCidadesUi(
  c: Ctx,
  cidades: readonly CidadeNoRanking[],
  favoritos: ReadonlySet<string>,
  totalAlvo: number,
): LinhaCidadeUi[] {
  const rotuloPct = rotuloPctAlvoMm(c);
  // Ranqueia por qtd antes de montar o HTML: o filtro/reordenação posteriores
  // reutilizam a mesma célula (posição oficial preservada).
  const ranqueadas = ranquearCidadesMmComPosicaoOficial(
    cidades.map((x) => ({
      codigo: x.codigo,
      nome: x.nome,
      uf: x.uf,
      qtd: x.qtd,
      cidade: x,
    })),
  );
  return ranqueadas.map((r) => {
    const x = r.cidade;
    const pop = c.geo.populacao[x.posicao]!;
    const sort = linhaCidadeMM(x, pop);
    return {
      sort,
      grupo: x.uf,
      regiao: slugRegiaoDaUfMm(x.uf),
      destaque: favoritos.has(x.codigo),
      posicaoOficial: r.posicaoOficial,
      // Estrela compacta + posição oficial (btn-favorito soIcone); oculta em @media print.
      html:
        `<tr><th scope="row">${htmlNomeMunicipioMm(x, { posicao: r.posicaoOficial })}</th>` +
        `<td data-rotulo="UF">${esc(x.uf)}</td>` +
        `<td class="num">${formatarInteiro(x.qtd)}</td>` +
        `<td class="num" data-rotulo="${esc(rotuloPct)}">${esc(rotuloPctCidadeNoAlvo(x.qtd, totalAlvo))}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${
          sort.porMil === null ? "–" : formatarPorMil(sort.porMil)
        }</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(x.participacao, 1)}</td></tr>`,
    };
  });
}

function cidadesOrdenadasUi(
  linhas: readonly LinhaCidadeUi[],
  ordem: EstadoOrdemCidadesMM,
): LinhaCidadeUi[] {
  const porId = new Map(linhas.map((l) => [l.sort.id, l]));
  return ordenarCidadesMM(
    linhas.map((l) => l.sort),
    ordem,
  ).map((s) => porId.get(s.id)!);
}

/**
 * Lista completa de cidades com busca, filtros, ordenação clicável (aria-sort),
 * seletor mobile, Comparar top 2/3 cidades e Baixar CSV na ordem/filtro ativos.
 * A busca textual espelha `?q=` na URL (replaceState ao digitar / limpar).
 */
function montarListaCidadesMM(
  el: HTMLElement,
  linhas: readonly LinhaCidadeUi[],
  getOrdem: () => EstadoOrdemCidadesMM,
  onOrdem: (ordem: EstadoOrdemCidadesMM, foco?: ColunaOrdemCidadesMM) => void,
  opcoes: {
    marcaSlug: string;
    modeloSlug?: string;
    comModelo?: boolean;
    rotuloPctAlvo?: string;
    /** Busca já está na seção (evita campo duplicado dentro do details). */
    buscaExterna?: HTMLInputElement | null;
  },
): void {
  const id = "lista-cidades";
  const passo = 100;
  const rotuloPctAlvo = opcoes.rotuloPctAlvo ?? "% da marca";
  const escopoUrl: EscopoUrlMmCidades = opcoes.modeloSlug
    ? {
        tipo: "modelo",
        marca: opcoes.marcaSlug,
        modelo: opcoes.modeloSlug,
      }
    : { tipo: "marca", marca: opcoes.marcaSlug };
  // Carregamento inicial: preenche o campo a partir de ?q=.
  const buscaInicial = lerBuscaMmCidades(window.location.hash);
  const temFavoritas = linhas.some((l) => l.destaque);
  const htmlOpcoesUf = (regiao: string, ufSel: string) => {
    const ufs = ufsDasCidadesMm(
      linhas.map((l) => ({ uf: l.grupo })),
      regiao,
    );
    return (
      `<option value="">Todos os estados</option>` +
      ufs
        .map(
          (u) =>
            `<option value="${esc(u)}"${u === ufSel ? " selected" : ""}>${esc(u)}</option>`,
        )
        .join("")
    );
  };
  const usaBuscaExterna = Boolean(opcoes.buscaExterna);
  const comFiltroRapido =
    !usaBuscaExterna && temFiltroRapidoCidadesMM(linhas.length);
  const buscaRapida = usaBuscaExterna
    ? ""
    : htmlFiltroRapidoBuscaCidadesMM(linhas.length, {
        id: `${id}-busca`,
        valor: buscaInicial,
      });
  el.innerHTML =
    `<div class="lista-controles mm-cidades-controles${comFiltroRapido ? " mm-filtro-rapido" : ""}"${comFiltroRapido ? " data-mm-filtro-rapido" : ""}>` +
    buscaRapida +
    `<label>Região <select id="${id}-regiao" aria-label="Filtrar por região">${opcoesRegiaoMm()}</select></label>` +
    `<label>Estado <select id="${id}-grupo" aria-label="Filtrar por estado">${htmlOpcoesUf("", "")}</select></label>` +
    (temFavoritas
      ? `<label class="rm-favoritas"><input type="checkbox" id="${id}-destaque" /> Só favoritas</label>`
      : "") +
    `<label class="controle br-ordem-seletor mm-cidades-ordem-seletor"><span>Ordenar por</span>` +
    `<select id="${id}-ordem" data-mm-cidades-ordem-sel aria-label="Ordenar cidades por">` +
    opcoesOrdemCidades(getOrdem()) +
    `</select></label>` +
    `</div>` +
    `<p class="nota mm-cidades-contagem mm-filtro-rapido-contagem" id="${id}-contagem" aria-live="polite"></p>` +
    `<div class="rm-acoes mm-cidades-acoes"></div>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes mm-tabela-municipios" data-mm-cidades-lista><thead></thead><tbody></tbody></table></div>` +
    `<button type="button" class="botao-mais" hidden>Mostrar mais</button>` +
    `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use Ordenar por). A busca preserva a posição oficial no ranking por quantidade. Comparar top e o CSV acompanham o filtro, o cartograma de UFs e a ordem ativa.</p>`;

  const busca =
    opcoes.buscaExterna ?? el.querySelector<HTMLInputElement>(`#${id}-busca`);
  const selRegiao = el.querySelector<HTMLSelectElement>(`#${id}-regiao`)!;
  const selGrupo = el.querySelector<HTMLSelectElement>(`#${id}-grupo`)!;
  const chkDestaque = el.querySelector<HTMLInputElement>(`#${id}-destaque`);
  const selOrdem = el.querySelector<HTMLSelectElement>(
    "[data-mm-cidades-ordem-sel]",
  )!;
  const btnLimpar = usaBuscaExterna
    ? null
    : el.querySelector<HTMLButtonElement>(
        ".mm-cidades-limpar[data-mm-cidades-limpar]",
      );
  const thead = el.querySelector("thead")!;
  const tbody = el.querySelector("tbody")!;
  const contagem = el.querySelector<HTMLElement>(`#${id}-contagem`)!;
  const acoes = el.querySelector<HTMLElement>(".mm-cidades-acoes")!;
  const mais = el.querySelector<HTMLButtonElement>(".botao-mais")!;
  let atuais: LinhaCidadeUi[] = [];
  let mostradas = 0;

  const filtrar = (): LinhaCidadeUi[] => {
    const regiao = selRegiao.value || "";
    const grupo = selGrupo.value || "";
    const soDestaque = Boolean(chkDestaque?.checked);
    const baseUi = linhas.filter((l) => {
      if (soDestaque && !l.destaque) return false;
      return true;
    });
    // Filtro AND com busca + UF (cartograma) + região; posição oficial
    // fica no HTML pré-montado e não é renumerada.
    const filtradas = filtrarCidadesMmEnriquecido(
      baseUi.map((l) => ({
        codigo: l.sort.id,
        nome: l.sort.nome,
        uf: l.sort.uf,
        qtd: l.sort.qtd,
        posicaoOficial: l.posicaoOficial,
        linha: l,
      })),
      { busca: busca?.value ?? "", uf: grupo, regiao },
    );
    return filtradas.map((f) => f.linha);
  };

  const mostrarMais = () => {
    const prox = atuais.slice(mostradas, mostradas + passo);
    tbody.insertAdjacentHTML("beforeend", prox.map((l) => l.html).join(""));
    mostradas += prox.length;
    mais.hidden = mostradas >= atuais.length;
    mais.textContent = `Mostrar mais (${(atuais.length - mostradas).toLocaleString("pt-BR")} restantes)`;
  };

  const atualizar = (manterFoco?: ColunaOrdemCidadesMM) => {
    const ordem = getOrdem();
    const filtradas = filtrar();
    atuais = cidadesOrdenadasUi(filtradas, ordem);
    thead.innerHTML = cabecalhoCidadesLista(ordem, rotuloPctAlvo);
    selOrdem.innerHTML = opcoesOrdemCidades(ordem);
    tbody.innerHTML = "";
    mostradas = 0;
    const filtrando =
      Boolean(busca?.value.trim()) ||
      Boolean(selRegiao.value) ||
      Boolean(selGrupo.value) ||
      Boolean(chkDestaque?.checked);
    if (btnLimpar) btnLimpar.hidden = !filtrando;
    const baseContagem = textoContagemCidadesMM(
      atuais.length,
      linhas.length,
      filtrando,
    );
    contagem.textContent =
      filtrando && atuais.length > 0
        ? `${baseContagem} (posição mantida no ranking completo)`
        : baseContagem;
    if (atuais.length) {
      const sortLinhas = atuais.map((l) => l.sort);
      const cmp = atalhoCompararTopCidadesMM(sortLinhas);
      const links: string[] = [];
      if (cmp)
        links.push(
          `<a class="cmp-link-cidade" data-mm-cidades-comparar href="${esc(cmp.href)}">${esc(cmp.rotulo)}</a>`,
        );
      const cidadeAleatoria = botaoCidadeAleatoriaMM(sortLinhas);
      if (cidadeAleatoria) links.push(cidadeAleatoria);
      const duelo = botaoSortearDueloCidadesMM(sortLinhas);
      if (duelo) links.push(duelo);
      links.push(
        `<button type="button" class="cmp-link-cidade rm-csv" data-mm-cidades-csv title="Baixar a lista de cidades em CSV (filtro e ordem ativos)">Baixar CSV</button>`,
      );
      acoes.innerHTML = links.join("");
      acoes.hidden = false;
      mostrarMais();
    } else {
      acoes.innerHTML = filtrando
        ? `<p class="rm-vazio">Nenhuma cidade corresponde a este filtro. ` +
          `<button type="button" class="filtro-limpar" data-mm-cidades-limpar>Limpar</button></p>` +
          `<button type="button" class="cmp-link-cidade rm-csv" data-mm-cidades-csv disabled title="Baixar a lista de cidades em CSV (filtro e ordem ativos)">Baixar CSV</button>`
        : "";
      acoes.hidden = !filtrando;
      mais.hidden = true;
    }
    const csvCidades = el.querySelector<HTMLButtonElement>(
      "[data-mm-cidades-csv]",
    );
    if (csvCidades) csvCidades.disabled = atuais.length === 0;
    if (manterFoco)
      el.querySelector<HTMLButtonElement>(
        `.mm-cidades-ordenar[data-mm-cidades-ordem="${manterFoco}"]`,
      )?.focus({ preventScroll: true });
  };

  const aoBuscar = () => {
    if (!usaBuscaExterna) {
      sincronizarUrlMmCidades(escopoUrl, busca?.value ?? "");
    }
    atualizar();
  };

  const limparFiltros = () => {
    if (busca) busca.value = "";
    selRegiao.value = "";
    selGrupo.innerHTML = htmlOpcoesUf("", "");
    if (chkDestaque) chkDestaque.checked = false;
    if (!usaBuscaExterna) sincronizarUrlMmCidades(escopoUrl, "");
    atualizar();
    if (usaBuscaExterna) {
      // A seção dona do campo sincroniza painel, URL e botão Limpar.
      busca?.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      busca?.focus({ preventScroll: true });
    }
  };

  // Com busca na seção, o input/search fica a cargo de ligarOrdenacaoCidades.
  if (!usaBuscaExterna) {
    busca?.addEventListener("input", aoBuscar);
    busca?.addEventListener("search", aoBuscar);
  }
  selRegiao.addEventListener("change", () => {
    const ufAtual = selGrupo.value;
    const ufsOk = new Set(
      ufsDasCidadesMm(
        linhas.map((l) => ({ uf: l.grupo })),
        selRegiao.value,
      ),
    );
    const ufSel = ufAtual && ufsOk.has(ufAtual) ? ufAtual : "";
    selGrupo.innerHTML = htmlOpcoesUf(selRegiao.value, ufSel);
    atualizar();
  });
  selGrupo.addEventListener("change", () => atualizar());
  chkDestaque?.addEventListener("change", () => atualizar());
  selOrdem.addEventListener("change", () => {
    const col = selOrdem.value;
    if (!ehColunaOrdemCidadesMM(col)) return;
    onOrdem({ coluna: col, direcao: direcaoPadraoColunaCidadesMM(col) }, col);
  });
  mais.addEventListener("click", mostrarMais);
  el.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-mm-cidades-limpar]")) {
      limparFiltros();
      return;
    }
    if (t?.closest?.("[data-mm-cid-aleatoria]")) {
      const hash = sortearCidadeMM(atuais.map((l) => l.sort));
      if (hash) window.location.hash = hash;
      return;
    }
    if (t?.closest?.("[data-mm-cid-duelo]")) {
      const hash = sortearDueloCidadesMM(atuais.map((l) => l.sort));
      if (hash) window.location.hash = hash;
      return;
    }
    if (t?.closest?.("[data-mm-cidades-csv]")) {
      if (!atuais.length) return;
      baixarCsv(
        nomeArquivoCsvCidadesMM({
          tipo: opcoes.modeloSlug ? "modelo" : "marca",
          marcaSlug: opcoes.marcaSlug,
          modeloSlug: opcoes.modeloSlug,
          comModelo: opcoes.comModelo,
          busca: busca?.value ?? "",
        }),
        csvCidadesMM(atuais.map((l) => l.sort)),
      );
      return;
    }
    const b = t?.closest?.(".mm-cidades-ordenar");
    if (!b || !el.contains(b)) return;
    const col = b.getAttribute("data-mm-cidades-ordem") ?? "";
    if (!ehColunaOrdemCidadesMM(col)) return;
    onOrdem(proximaOrdemCidadesMM(getOrdem(), col), col);
  });
  (
    el as HTMLElement & { _mmCidadesAtualizar?: typeof atualizar }
  )._mmCidadesAtualizar = atualizar;
  atualizar();
}

function ligarOrdenacaoCidades(
  el: HTMLElement,
  c: Ctx,
  opcoes: {
    marcaSlug: string;
    modeloSlug?: string;
    comModelo?: boolean;
  },
): void {
  const secao = el.querySelector<HTMLElement>("[data-mm-cidades-secao]");
  if (!secao) return;
  const det = secao.querySelector<HTMLDetailsElement>(
    'details.lista-completa[data-lista="cidades"]',
  );
  const corpo = det?.querySelector<HTMLElement>(".lista-corpo") ?? null;
  if (!det || !corpo) return;

  const comModelo = !!opcoes.comModelo;
  const cidades = cidadesParaExibicao(c, comModelo);
  const totalAlvo = totalAlvoCidades(c, comModelo);
  const favoritos = new Set(lerFavoritos());
  const linhas = linhasCidadesUi(c, cidades, favoritos, totalAlvo);
  const escopoUrl: EscopoUrlMmCidades = opcoes.modeloSlug
    ? {
        tipo: "modelo",
        marca: opcoes.marcaSlug,
        modelo: opcoes.modeloSlug,
      }
    : { tipo: "marca", marca: opcoes.marcaSlug };
  // Em #/modelo, ?ord= ordena a lista de cidades; em #/marca a ordenação
  // da lista de cidades não vai para a URL (lá ?ord= é dos modelos).
  const persisteOrd = Boolean(opcoes.modeloSlug);
  let ordem: EstadoOrdemCidadesMM = persisteOrd
    ? lerOrdMmCidades(window.location.hash)
    : { ...ORDEM_CIDADES_MM_PADRAO };

  const setOrdem = (
    prox: EstadoOrdemCidadesMM,
    foco?: ColunaOrdemCidadesMM,
  ) => {
    ordem = prox;
    if (persisteOrd) {
      sincronizarUrlMmCidades(
        escopoUrl,
        lerBuscaMmCidades(window.location.hash),
        {
          ord: formatarOrdMmCidades(ordem),
        },
      );
    }
    if (det.dataset.montada === "1") {
      const atualizar = (
        corpo as HTMLElement & {
          _mmCidadesAtualizar?: (foco?: ColunaOrdemCidadesMM) => void;
        }
      )._mmCidadesAtualizar;
      atualizar?.(foco);
    }
  };

  // Ranking oficial por qtd (respeita ?com_modelo=1 via cidadesParaExibicao).
  const ranqueadas = ranquearCidadesMmComPosicaoOficial(
    cidades.map((x) => ({
      codigo: x.codigo,
      nome: x.nome,
      uf: x.uf,
      qtd: x.qtd,
    })),
  );
  const buscaSecao = secao.querySelector<HTMLInputElement>(
    "[data-mm-cidades-busca-secao-input]",
  );
  const btnLimparSecao = secao.querySelector<HTMLButtonElement>(
    "[data-mm-cidades-busca-secao-limpar]",
  );
  const painelBusca = secao.querySelector<HTMLElement>(
    "[data-mm-cidades-busca-painel]",
  );
  // Painel recolhível «Cidades com mais» (só em #/marca; em #/modelo a
  // seção já fica aberta via secaoAbertaMmDetalhe).
  const painelSecao =
    secao.closest<HTMLDetailsElement>("details.mm-painel") ??
    el.querySelector<HTMLDetailsElement>("#mm-cidades");

  const atualizarListaSeMontada = () => {
    if (det.dataset.montada !== "1") return;
    const atualizar = (
      corpo as HTMLElement & {
        _mmCidadesAtualizar?: (foco?: ColunaOrdemCidadesMM) => void;
      }
    )._mmCidadesAtualizar;
    atualizar?.();
  };

  const montarSeAbertoComBusca = () => {
    if (!det.open || det.dataset.montada) return;
    det.dataset.montada = "1";
    montarListaCidadesMM(
      corpo,
      linhas,
      () => ordem,
      (prox, foco) => setOrdem(prox, foco),
      {
        ...opcoes,
        rotuloPctAlvo: rotuloPctAlvoMm(c),
        buscaExterna: buscaSecao,
      },
    );
  };

  const atualizarBuscaSecao = () => {
    // In-place: painel rápido + replaceState. Não abre «Ver todas» ao
    // digitar — isso fechava o mm-painel via acordeão e tirava o foco.
    aplicarBuscaCidadesSecaoMm({
      valor: buscaSecao?.value ?? "",
      ranqueadas,
      painel: painelBusca,
      btnLimpar: btnLimparSecao,
      painelSecao,
      sincronizarUrl: (valor) => {
        sincronizarUrlMmCidades(escopoUrl, valor, {
          ord: persisteOrd ? formatarOrdMmCidades(ordem) : undefined,
        });
      },
      atualizarListaMontada: atualizarListaSeMontada,
    });
  };

  // Substitui montarSeAberto para reutilizar a busca da seção.
  det.addEventListener("toggle", montarSeAbertoComBusca);
  buscaSecao?.addEventListener("input", atualizarBuscaSecao);
  buscaSecao?.addEventListener("search", atualizarBuscaSecao);
  secao.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (!t?.closest?.("[data-mm-cidades-busca-secao-limpar]")) return;
    if (buscaSecao) buscaSecao.value = "";
    atualizarBuscaSecao();
    buscaSecao?.focus({ preventScroll: true });
  });

  // Link compartilhável com ?q= ou ?ord= válido: abre o painel (e a lista
  // completa quando há ord / q compartilhado) e aplica o filtro.
  const hash = window.location.hash;
  const qInicial = lerBuscaMmCidades(hash);
  if (qInicial || (persisteOrd && temOrdMmCidadesValido(hash))) {
    if (painelSecao) painelSecao.open = true;
    det.open = true;
    montarSeAbertoComBusca();
    if (qInicial) atualizarBuscaSecao();
  } else if (buscaSecao?.value.trim()) {
    atualizarBuscaSecao();
  }
}

/** Sincroniza cartograma ↔ seletor Estado da lista completa de cidades. */
function ligarCartogramaModelo(el: HTMLElement): void {
  const secao = el.querySelector<HTMLElement>("[data-mm-cartouf-secao]");
  if (!secao) return;
  const cartouf = secao.querySelector<HTMLElement>("[data-cartouf]");
  if (!cartouf) return;

  const aplicarFiltroNaLista = (uf: string) => {
    const det = el.querySelector<HTMLDetailsElement>(
      'details.lista-completa[data-lista="cidades"]',
    );
    if (det && !det.open) det.open = true;
    const sel = el.querySelector<HTMLSelectElement>("#lista-cidades-grupo");
    if (!sel) return;
    const valor = uf.toUpperCase();
    if (valor && ![...sel.options].some((o) => o.value === valor)) {
      const opt = document.createElement("option");
      opt.value = valor;
      opt.textContent = valor;
      sel.appendChild(opt);
    }
    sel.value = valor;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  };

  const ctrl = ligarCartogramaUf(cartouf, {
    onFiltro: (uf) => aplicarFiltroNaLista(uf),
  });

  el.addEventListener("change", (ev) => {
    const t = ev.target as Element | null;
    if (!t || !(t instanceof HTMLSelectElement)) return;
    if (t.id !== "lista-cidades-grupo") return;
    ctrl.setUf(t.value, true);
  });
}

function ligarListas(
  el: HTMLElement,
  c: Ctx,
  opcoes: {
    marcaSlug: string;
    modeloSlug?: string;
    comModelo?: boolean;
  },
): void {
  ligarOrdenacaoEstados(el, c, !!opcoes.comModelo);
  ligarOrdenacaoModelos(el, c, !!opcoes.comModelo);
  ligarOrdenacaoCidades(el, c, opcoes);
  ligarCartogramaModelo(el);
  ligarCsvRegioes(el, c, opcoes);
  for (const det of el.querySelectorAll<HTMLDetailsElement>(
    "details.lista-completa",
  )) {
    det.addEventListener("toggle", () => {
      if (!det.open || det.dataset.montada) return;
      const tipo = det.dataset.lista;
      // Modelos e cidades: montagem e ordem ficam em ligarOrdenacao*.
      if (tipo === "modelos" || tipo === "cidades") return;
      det.dataset.montada = "1";
      const corpo = det.querySelector<HTMLElement>(".lista-corpo")!;
      if (tipo === "versoes") {
        montarLista(
          corpo,
          c.alvo.versoes.map(([t, q]) => ({
            busca: t,
            ordem: { qtd: q, nome: t },
            html: `<tr><th scope="row">${esc(t)}</th><td class="num">${formatarInteiro(q)}</td><td class="num" data-rotulo="%">${pct(q, c.alvo.total)}</td></tr>`,
          })),
          {
            id: "lista-versoes",
            rotuloBusca: "Buscar versão",
            cabecalho: `<tr><th scope="col">Versão</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">%</th></tr>`,
            ordens: [
              { chave: "qtd", rotulo: "Quantidade" },
              { chave: "nome", rotulo: "Nome (A–Z)", crescente: true },
            ],
          },
        );
      }
    });
  }
}

// ---------- marca ----------

function botaoOrdemModelos(
  coluna: ColunaOrdemModelosMM,
  atual: EstadoOrdemModelosMM,
  rotulo: string,
  numerico = true,
): string {
  const ativo = atual.coluna === coluna;
  const aria = ativo
    ? atual.direcao === "asc"
      ? "ascending"
      : "descending"
    : "none";
  const classes = [numerico ? "num" : "", ativo ? "mm-col-ordenada" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    `<th scope="col"${classes ? ` class="${classes}"` : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar mm-modelos-ordenar${numerico ? "" : " mm-modelos-ordenar-nome"}${ativo ? " ativo" : ""}" data-mm-modelos-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.direcao === "asc" ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function cabecalhoModelos(
  ordem: EstadoOrdemModelosMM = ORDEM_MODELOS_MM_PADRAO,
): string {
  return (
    `<tr>` +
    `<th scope="col" class="num mm-modelos-pos"><span class="sr-only">Posição</span></th>` +
    botaoOrdemModelos("nome", ordem, "Modelo", false) +
    botaoOrdemModelos("qtd", ordem, "Quantidade") +
    botaoOrdemModelos("pct", ordem, "% da marca") +
    botaoOrdemModelos("idade", ordem, "Idade média") +
    botaoOrdemModelos("ano", ordem, "Ano mais comum") +
    `</tr>`
  );
}

function modelosDaMarcaVisiveis(
  c: Ctx,
  comModelo: boolean,
): {
  modelos: ModeloDaMarca[];
  total: number;
  ignorados: number;
  qtdIgnorados: number;
} {
  const todos = c.alvo.modelos.map((m) => {
    const mod = c.indice.modelos[m.modelo]!;
    return { bloco: m, nome: mod.nome, slug: mod.slug, total: mod.total };
  });
  const soma = somarModelosDefinidos(todos);
  if (!comModelo) {
    return {
      modelos: c.alvo.modelos,
      total: c.alvo.total,
      ignorados: soma.ignorados,
      qtdIgnorados: soma.qtdIgnorados,
    };
  }
  return {
    modelos: todos.filter((m) => !eModeloSemInformacao(m)).map((m) => m.bloco),
    total: soma.total,
    ignorados: soma.ignorados,
    qtdIgnorados: soma.qtdIgnorados,
  };
}

/** Linha de UI + dados normalizados para ordenar a tabela de modelos. */
interface LinhaModeloUi {
  sort: LinhaModeloMarcaMM;
  /** Posição oficial `#N` no ranking por frota da marca (preservada no filtro). */
  pos: number;
  html: string;
  busca: string;
}

function linhasModelosUi(
  c: Ctx,
  modelos: ModeloDaMarca[],
  totalBase: number,
): LinhaModeloUi[] {
  if (!modelos.length) return [];
  const marca = c.indice.marcas[c.indice.modelos[modelos[0]!.modelo]!.marca]!;
  const base = modelos.map((m) => {
    const mod = c.indice.modelos[m.modelo]!;
    const r = resumirAnos(m.anos, c.anoRef);
    const sort: LinhaModeloMarcaMM = {
      id: mod.slug,
      nome: mod.nome,
      qtd: mod.total,
      pct: totalBase > 0 ? mod.total / totalBase : 0,
      idade: r.idadeMedia,
      ano: r.anoMaisComum,
    };
    return { m, mod, r, sort };
  });
  const comPos = atribuirPosicoesOficiaisModelosMarca(
    base.map((x) => ({ id: x.sort.id, nome: x.sort.nome, qtd: x.sort.qtd })),
  );
  const posPorId = new Map(comPos.map((l) => [l.id, l.pos]));
  return base.map(({ m, mod, r, sort }) => {
    const pos = posPorId.get(sort.id) ?? 0;
    return {
      sort,
      pos,
      busca: mod.nome,
      html:
        `<tr><td class="num mm-modelos-pos">${htmlPosicaoModeloMarca(pos)}</td>` +
        `<th scope="row"><span data-foto-mini="${chaveModelo(c.indice, m.modelo)}"></span><a href="${hashModelo(marca.slug, mod.slug)}">${esc(mod.nome)}</a></th>` +
        `<td class="num" data-rotulo="Quantidade">${formatarInteiro(mod.total)}</td>` +
        htmlCelulaParticipacaoMarca(
          pct(mod.total, totalBase),
          mod.total,
          totalBase,
        ) +
        `<td class="num" data-rotulo="Idade média">${anos(r.idadeMedia)}</td>` +
        `<td class="num" data-rotulo="Ano mais comum">${r.anoMaisComum ?? "–"}</td></tr>`,
    };
  });
}

function modelosOrdenadosUi(
  linhas: readonly LinhaModeloUi[],
  ordem: EstadoOrdemModelosMM,
): LinhaModeloUi[] {
  const porId = new Map(linhas.map((l) => [l.sort.id, l]));
  return ordenarLinhasModelosMM(
    linhas.map((l) => l.sort),
    ordem,
  ).map((s) => porId.get(s.id)!);
}

function secaoModelosDaMarca(
  c: Ctx,
  comModelo: boolean,
  ordem: EstadoOrdemModelosMM = ORDEM_MODELOS_MM_PADRAO,
): string {
  if (!c.alvo.modelos.length) return "";
  const marca =
    c.indice.marcas[c.indice.modelos[c.alvo.modelos[0]!.modelo]!.marca]!;
  const vis = modelosDaMarcaVisiveis(c, comModelo);
  const linhasBase = linhasModelosUi(c, vis.modelos, vis.total);
  const linhas = modelosOrdenadosUi(linhasBase, ordem);
  const topModelos = linhas.slice(0, 3).map((l) => ({ slug: l.sort.id }));
  const comparar = linkCompararTopModelos(marca.slug, topModelos);
  const sorteios = htmlSorteiosModelosMarcaMM(linhas.map((l) => l.sort));
  const dueloTop = htmlAtalhoDueloTopModelosMarca(
    marca.slug,
    linhasBase.map((l) => ({
      id: l.sort.id,
      nome: l.sort.nome,
      qtd: l.sort.qtd,
    })),
  );
  const filtro =
    vis.qtdIgnorados > 0
      ? htmlCheckboxComModelo({
          id: "mm-com-modelo",
          checked: comModelo,
          qtdIgnorados: vis.qtdIgnorados,
        })
      : "";
  const nota =
    vis.qtdIgnorados > 0
      ? htmlDetalheComModelo(
          comModelo
            ? `${esc(formatarInteiro(vis.total))} com modelo definido · ${esc(formatarInteiro(vis.ignorados))} ignorados (total SENATRAN: ${esc(formatarInteiro(c.alvo.total))})`
            : `${esc(formatarInteiro(c.alvo.total))} no total SENATRAN · ${esc(formatarInteiro(vis.total))} com modelo definido · ${esc(formatarInteiro(vis.ignorados))} em &quot;Sem modelo informado&quot;`,
        )
      : "";
  const busca =
    htmlControlesBuscaModelosMarca(linhas.length) +
    htmlContagemModelosMarca(linhas.length, linhas.length, false);
  const atalhosSecundarios =
    `<details class="mm-bloco-recolhivel mm-modelos-atalhos">` +
    `<summary>Comparar, duelo e sorteios</summary>` +
    `<div class="mm-bloco-recolhivel-corpo">` +
    `<p class="municipio-comparar mm-comparar-modelos">` +
    (comparar
      ? `<a class="cmp-link-cidade" data-mm-modelos-comparar href="${esc(comparar)}">${esc(rotuloCompararTopModelos(topModelos.length))}</a>`
      : `<a class="cmp-link-cidade" data-mm-modelos-comparar hidden href="#"></a>`) +
    (dueloTop ? ` <span data-mm-duelo-top-wrap>${dueloTop}</span>` : "") +
    `<span data-mm-modelos-sorteios>${sorteios}</span>` +
    `</p></div></details>`;
  const notaOrdenacao = linhas.length
    ? `<details class="mm-bloco-recolhivel mm-nota-recolhida">` +
      `<summary>Sobre a ordenação e o CSV</summary>` +
      `<div class="mm-bloco-recolhivel-corpo">` +
      `<p class="nota">Clique no título de uma coluna para ordenar (de novo para inverter). A busca e o Baixar CSV da página seguem a ordem ativa; a posição #N é a oficial da marca.</p>` +
      `</div></details>`
    : "";
  return (
    `<section class="secao" data-mm-modelos-secao><h3>Modelos da marca</h3>` +
    (filtro ? `<div class="lista-controles">${filtro}</div>` : "") +
    nota +
    busca +
    (linhas.length
      ? `<div class="tabela-rolagem"><table class="tabela tabela-cartoes" data-mm-modelos-tabela><thead>${cabecalhoModelos(ordem)}</thead><tbody>` +
        linhas
          .slice(0, 15)
          .map((l) => l.html)
          .join("") +
        `</tbody></table></div>` +
        (linhas.length > 15
          ? `<details class="lista-completa" data-lista="modelos"><summary>Ver todos os ${formatarInteiro(linhas.length)} modelos</summary><div class="lista-corpo"></div></details>`
          : "") +
        atalhosSecundarios +
        notaOrdenacao
      : htmlVazioModelosMarca({
          comModelo,
          qtdIgnorados: vis.qtdIgnorados,
        })) +
    `</section>`
  );
}

/** Lista completa de modelos com busca e a mesma ordenação clicável da tabela. */
function montarListaModelosMarca(
  el: HTMLElement,
  linhas: readonly LinhaModeloUi[],
  getOrdem: () => EstadoOrdemModelosMM,
  onOrdem: (ordem: EstadoOrdemModelosMM, foco?: ColunaOrdemModelosMM) => void,
  onFiltrar?: (filtradas: readonly LinhaModeloUi[]) => void,
): void {
  const id = "lista-modelos-marca";
  const passo = 100;
  const comBusca = temBuscaModelosMarca(linhas.length);
  el.innerHTML =
    (comBusca
      ? `<div class="lista-controles mm-modelos-busca-controles mm-filtro-rapido" data-mm-filtro-rapido>` +
        `<label class="sr-only" for="${id}-busca">Filtrar modelo</label>` +
        `<input id="${id}-busca" type="search" class="mm-modelos-busca" ` +
        `placeholder="Filtrar modelo…" autocomplete="off" spellcheck="false" ` +
        `aria-label="Filtrar modelo" aria-controls="${id}-contagem" />` +
        `<button type="button" class="filtro-limpar mm-filtro-rapido-limpar" ` +
        `data-mm-modelos-limpar-lista hidden>Limpar</button>` +
        `</div>`
      : "") +
    `<p class="nota mm-modelos-contagem mm-filtro-rapido-contagem" id="${id}-contagem" aria-live="polite"></p>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes" data-mm-modelos-lista><thead></thead><tbody></tbody></table></div>` +
    `<button type="button" class="botao-mais" hidden>Mostrar mais</button>`;
  const busca = el.querySelector<HTMLInputElement>(`#${id}-busca`);
  const btnLimparLista = el.querySelector<HTMLButtonElement>(
    "[data-mm-modelos-limpar-lista]",
  );
  const thead = el.querySelector("thead")!;
  const tbody = el.querySelector("tbody")!;
  const contagem = el.querySelector<HTMLElement>(`#${id}-contagem`)!;
  const mais = el.querySelector<HTMLButtonElement>(".botao-mais")!;
  let atuais: LinhaModeloUi[] = [];
  let mostradas = 0;

  const mostrarMais = () => {
    const prox = atuais.slice(mostradas, mostradas + passo);
    tbody.insertAdjacentHTML("beforeend", prox.map((l) => l.html).join(""));
    mostradas += prox.length;
    mais.hidden = mostradas >= atuais.length;
    mais.textContent = `Mostrar mais (${(atuais.length - mostradas).toLocaleString("pt-BR")} restantes)`;
  };

  const pintarContagem = (filtrando: boolean) => {
    if (btnLimparLista) btnLimparLista.hidden = !filtrando;
    contagem.innerHTML =
      esc(textoContagemModelosMarca(atuais.length, linhas.length, filtrando)) +
      (filtrando && atuais.length === 0
        ? ` <button type="button" class="filtro-limpar" data-mm-modelos-limpar-lista>Limpar</button>`
        : filtrando
          ? ` <button type="button" class="filtro-limpar" data-mm-modelos-limpar-lista>Limpar</button>`
          : "");
  };

  const atualizar = (manterFoco?: ColunaOrdemModelosMM) => {
    const ordem = getOrdem();
    const consulta = busca?.value ?? "";
    const filtrando = Boolean(normalizar(consulta));
    const filtradas = filtrarModelosMarcaPorBusca(
      linhas.map((l) => ({ ...l, nome: l.busca })),
      consulta,
    );
    atuais = modelosOrdenadosUi(filtradas, ordem);
    thead.innerHTML = cabecalhoModelos(ordem);
    tbody.innerHTML = "";
    mostradas = 0;
    pintarContagem(filtrando);
    if (filtrando && atuais.length === 0) {
      mais.hidden = true;
    } else {
      mostrarMais();
    }
    onFiltrar?.(atuais);
    if (manterFoco)
      el.querySelector<HTMLButtonElement>(
        `.mm-modelos-ordenar[data-mm-modelos-ordem="${manterFoco}"]`,
      )?.focus({ preventScroll: true });
  };

  busca?.addEventListener("input", () => atualizar());
  busca?.addEventListener("search", () => atualizar());
  mais.addEventListener("click", mostrarMais);
  el.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-mm-modelos-limpar-lista]")) {
      if (busca) busca.value = "";
      atualizar();
      busca?.focus({ preventScroll: true });
      return;
    }
    const b = t?.closest?.(".mm-modelos-ordenar");
    if (!b || !el.contains(b)) return;
    const col = b.getAttribute("data-mm-modelos-ordem") ?? "";
    if (!ehColunaOrdemModelosMM(col)) return;
    onOrdem(proximaOrdemModelosMM(getOrdem(), col), col);
  });
  (
    el as HTMLElement & { _mmModelosAtualizar?: typeof atualizar }
  )._mmModelosAtualizar = atualizar;
  atualizar();
}

function ligarOrdenacaoModelos(
  el: HTMLElement,
  c: Ctx,
  comModelo: boolean,
): void {
  const secao = el.querySelector<HTMLElement>("[data-mm-modelos-secao]");
  if (!secao) return;
  const tabela = secao.querySelector<HTMLTableElement>(
    "[data-mm-modelos-tabela]",
  );
  if (!tabela) return;
  const thead = tabela.tHead;
  const tbody = tabela.tBodies[0];
  if (!thead || !tbody) return;

  const marca =
    c.indice.marcas[c.indice.modelos[c.alvo.modelos[0]!.modelo]!.marca]!;
  const vis = modelosDaMarcaVisiveis(c, comModelo);
  const linhas = linhasModelosUi(c, vis.modelos, vis.total);
  const escopoUrl: EscopoUrlMmCidades = {
    tipo: "marca",
    marca: marca.slug,
  };
  // Carregamento inicial: ?ord= da tabela principal de modelos (aria-sort).
  let ordem: EstadoOrdemModelosMM = lerOrdMmModelos(window.location.hash);
  const linkComparar = secao.querySelector<HTMLAnchorElement>(
    "[data-mm-modelos-comparar]",
  );
  const sorteiosEl = secao.querySelector<HTMLElement>(
    "[data-mm-modelos-sorteios]",
  );
  const campoBusca = secao.querySelector<HTMLInputElement>("#mm-modelos-busca");
  const det = secao.querySelector<HTMLDetailsElement>(
    'details.lista-completa[data-lista="modelos"]',
  );
  const corpo = det?.querySelector<HTMLElement>(".lista-corpo") ?? null;
  /** Recorte atual para sorteio (lista filtrada, senão todos). */
  let linhasSorteio: readonly LinhaModeloUi[] = linhas;

  const pintarSorteios = (atuais: readonly LinhaModeloUi[]) => {
    linhasSorteio = atuais;
    if (sorteiosEl)
      sorteiosEl.innerHTML = htmlSorteiosModelosMarcaMM(
        atuais.map((l) => l.sort),
      );
  };

  const pintarContagemSecao = (
    filtradas: readonly LinhaModeloUi[],
    filtrando: boolean,
  ) => {
    const alvo = secao.querySelector<HTMLElement>("[data-mm-modelos-contagem]");
    const btnLimparCampo = secao.querySelector<HTMLButtonElement>(
      ".mm-modelos-busca-controles [data-mm-modelos-limpar]",
    );
    if (btnLimparCampo) btnLimparCampo.hidden = !filtrando;
    if (!alvo) return;
    const texto = textoContagemModelosMarca(
      filtradas.length,
      linhas.length,
      filtrando,
    );
    const limpar = filtrando ? ` ${botaoLimparBuscaModelosMarca()}` : "";
    alvo.innerHTML = esc(texto) + limpar;
  };

  const aplicar = (manterFoco?: ColunaOrdemModelosMM) => {
    const consulta = campoBusca?.value ?? "";
    const filtrando = Boolean(normalizar(consulta));
    const filtradas = filtrarModelosMarcaPorBusca(
      linhas.map((l) => ({ ...l, nome: l.busca })),
      consulta,
    );
    const ordenadas = modelosOrdenadosUi(filtradas, ordem);
    thead.innerHTML = cabecalhoModelos(ordem);
    if (filtrando && ordenadas.length === 0) {
      tbody.innerHTML =
        `<tr><td colspan="6"><p class="rm-vazio">Nenhum modelo corresponde a este filtro. ` +
        `<button type="button" class="filtro-limpar" data-mm-modelos-limpar>Limpar</button></p></td></tr>`;
    } else {
      tbody.innerHTML = ordenadas
        .slice(0, filtrando ? ordenadas.length : 15)
        .map((l) => l.html)
        .join("");
    }
    pintarContagemSecao(ordenadas, filtrando);

    if (linkComparar) {
      const top = ordenadas.slice(0, 3).map((l) => ({ slug: l.sort.id }));
      const href = linkCompararTopModelos(marca.slug, top);
      if (href) {
        linkComparar.href = href;
        linkComparar.textContent = rotuloCompararTopModelos(top.length);
        linkComparar.hidden = false;
      } else {
        linkComparar.hidden = true;
      }
    }

    if (corpo && det?.dataset.montada === "1") {
      const atualizar = (
        corpo as HTMLElement & {
          _mmModelosAtualizar?: (foco?: ColunaOrdemModelosMM) => void;
        }
      )._mmModelosAtualizar;
      atualizar?.(manterFoco);
    } else {
      pintarSorteios(ordenadas);
    }

    if (manterFoco)
      secao
        .querySelector<HTMLButtonElement>(
          `[data-mm-modelos-tabela] .mm-modelos-ordenar[data-mm-modelos-ordem="${manterFoco}"]`,
        )
        ?.focus({ preventScroll: true });
  };

  const setOrdem = (
    prox: EstadoOrdemModelosMM,
    foco?: ColunaOrdemModelosMM,
  ) => {
    ordem = prox;
    sincronizarUrlMmCidades(
      escopoUrl,
      lerBuscaMmCidades(window.location.hash),
      {
        ord: formatarOrdMmModelos(ordem),
      },
    );
    aplicar(foco);
  };

  const limparBuscaSecao = () => {
    if (campoBusca) campoBusca.value = "";
    aplicar();
    campoBusca?.focus({ preventScroll: true });
  };

  campoBusca?.addEventListener("input", () => aplicar());
  campoBusca?.addEventListener("search", () => aplicar());

  secao.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-mm-modelos-limpar]")) {
      limparBuscaSecao();
      return;
    }
    if (t?.closest?.("[data-mm-mod-aleatorio]")) {
      const hash = sortearModeloMM(
        marca.slug,
        linhasSorteio.map((l) => l.sort),
      );
      if (hash) window.location.hash = hash;
      return;
    }
    if (t?.closest?.("[data-mm-mod-duelo]")) {
      const hash = sortearDueloModelosMM(
        marca.slug,
        linhasSorteio.map((l) => l.sort),
      );
      if (hash) window.location.hash = hash;
      return;
    }
    const b = t?.closest?.(".mm-modelos-ordenar");
    if (!b || !tabela.contains(b)) return;
    const col = b.getAttribute("data-mm-modelos-ordem") ?? "";
    if (!ehColunaOrdemModelosMM(col)) return;
    setOrdem(proximaOrdemModelosMM(ordem, col), col);
  });

  det?.addEventListener("toggle", () => {
    if (!det.open) {
      // Ao fechar "Ver todos", volta ao recorte da seção (filtro ativo).
      const consulta = campoBusca?.value ?? "";
      const filtradas = filtrarModelosMarcaPorBusca(
        linhas.map((l) => ({ ...l, nome: l.busca })),
        consulta,
      );
      pintarSorteios(modelosOrdenadosUi(filtradas, ordem));
      return;
    }
    if (!corpo) return;
    if (det.dataset.montada === "1") {
      const atualizar = (
        corpo as HTMLElement & {
          _mmModelosAtualizar?: (foco?: ColunaOrdemModelosMM) => void;
        }
      )._mmModelosAtualizar;
      atualizar?.();
      return;
    }
    det.dataset.montada = "1";
    montarListaModelosMarca(
      corpo,
      linhas,
      () => ordem,
      (prox, foco) => setOrdem(prox, foco),
      pintarSorteios,
    );
  });
}

/** Link "Comparar com outra marca/outro modelo" (vai para Mais ações / atalhos). */
function linkCompararMm(
  aba: "marcas" | "modelos",
  chave: string,
  comModelo = false,
): string {
  const texto =
    aba === "marcas" ? "Comparar com outra marca" : "Comparar com outro modelo";
  return (
    `<a class="mun-acao" href="` +
    esc(
      hashCompararMM(aba, [chave], {
        comModelo: comModelo && aba === "marcas",
      }),
    ) +
    `">${texto}</a>`
  );
}

/** Atalho "Duelar" para o menu Mais ações (Duelo real pré-selecionado). */
function linkDuelarMaisAcoesMm(
  marcaSlug: string,
  modeloSlug: string,
  modeloNome?: string,
): string {
  return htmlAtalhoDuelarMaisAcoesMm({
    marcaSlug,
    modeloSlug,
    modeloNome,
  });
}

/** UFs do cartograma; com ?com_modelo=1 na marca, ignora "Sem modelo informado". */
function ufsParaCartograma(c: Ctx, comModelo: boolean): Grupo[] {
  if (!comModelo || c.alvo.tipo !== "marca") return c.ufs;
  const vis = modelosDaMarcaVisiveis(c, true);
  const porPosicao = somarCidades(vis.modelos.map((m) => m.cidades));
  return agrupar(c.geo, porPosicao, porUf(c.geo));
}

/** Cartão de concentração + cartograma de UFs em `#/marca/...` e `#/modelo/...`. */
function secaoCartogramaMm(
  c: Ctx,
  opts: {
    marcaSlug: string;
    modeloSlug?: string;
    nomeAlvo: string;
    comModelo?: boolean;
  },
): string {
  const comModelo = !!opts.comModelo;
  const cidades = cidadesParaExibicao(c, comModelo);
  const totalAlvo = totalAlvoCidades(c, comModelo);
  const conc = resumoConcentracaoMm(
    cidades,
    totalAlvo,
    (uf) => c.dados.meta.ufs[uf] ?? uf,
  );
  const totais = totaisPorUfDeCidades(
    ufsParaCartograma(c, comModelo).map((g) => ({ uf: g.chave, qtd: g.qtd })),
  );
  const temCartograma = totalNacionalUf(totais) > 0;
  const cardConc = htmlResumoConcentracaoMm(conc, {
    rotuloAlvo: opts.modeloSlug ? "modelo" : "marca",
  });
  if (!temCartograma && !cardConc) return "";
  const ehModelo = Boolean(opts.modeloSlug);
  const idPrefixo = ehModelo
    ? `mm-${opts.marcaSlug}-${opts.modeloSlug}`
    : `mm-${opts.marcaSlug}`;
  const cartograma = temCartograma
    ? htmlCartogramaUf({
        totais,
        nomes: c.dados.meta.ufs,
        idPrefixo,
        titulo: "Mapa de concentração por UF",
        ariaLabel: `Distribuição de ${opts.nomeAlvo} pelas 27 UFs do Brasil`,
      })
    : "";
  const tituloSecao = ehModelo
    ? "Onde o modelo se concentra"
    : "Onde a marca se concentra";
  return (
    `<section class="secao mm-cartouf-secao" data-mm-cartouf-secao>` +
    `<h3>${tituloSecao}</h3>` +
    cardConc +
    (temCartograma
      ? `<p class="nota">Clique numa UF para filtrar a lista completa de municípios. ` +
        `Clique de novo ou em &quot;Todas as UFs&quot; para limpar.</p>` +
        cartograma
      : "") +
    `</section>`
  );
}

/** Selo discreto ligando a página ao catálogo `#/exclusivos`. */
function seloExclusivo(info: ItemCatalogoExclusivo | null): string {
  if (!info) return "";
  const grupo = tipoExclusivoDaCategoria(info.categoria);
  const hrefGrupo = hashExclusivosDoGrupo(grupo);
  const rotuloGrupo =
    grupo === "motos" ? "Motos exclusivas" : "Carros exclusivos";
  return (
    `<p class="exc-selo-mm">` +
    `<a class="exc-selo-link" href="${esc(hrefGrupo)}">${esc(rotuloGrupo)}</a>` +
    `<a class="exc-selo-link" href="${esc(info.hrefCategoria)}">${esc(info.rotuloCategoria)}</a>` +
    `<span class="exc-selo-origem">${renderizarOrigemClicavel(info.origem)}</span>` +
    `</p>`
  );
}

/** Badges de raridade + pegada geográfica no hero (marca ou modelo). */
function htmlHeroBadgesMm(
  c: Ctx,
  totalAlvo: number,
  comModelo: boolean,
  exclusivos: ItemCatalogoExclusivo | null,
): string {
  const cidades = cidadesParaExibicao(c, comModelo);
  const geo = resumoGeoDeCidadesMm(
    cidades,
    totalAlvo,
    (uf) => c.dados.meta.ufs[uf] ?? uf,
  );
  const grupoExc = exclusivos
    ? tipoExclusivoDaCategoria(exclusivos.categoria)
    : null;
  const badges = badgesHeroMm({
    total: totalAlvo,
    qtdCidades: geo.qtdCidades,
    qtdUfs: geo.qtdUfs,
    cidadeLider: geo.cidadeLider,
    ufLider: geo.ufLider,
    exclusivos: grupoExc
      ? {
          rotulo:
            grupoExc === "motos" ? "Motos exclusivas" : "Carros exclusivos",
          href: hashExclusivosDoGrupo(grupoExc),
        }
      : null,
  });
  return htmlBadgesHeroMm(badges);
}

/** Cascas + seletor da seção de perfil oficial SENATRAN da localidade sede. */
function secaoPerfilLocalMm(
  c: Ctx,
  totalAlvo: number,
  comModelo: boolean,
): string {
  const cidades = cidadesParaExibicao(c, comModelo);
  const geo = resumoGeoDeCidadesMm(
    cidades,
    totalAlvo,
    (uf) => c.dados.meta.ufs[uf] ?? uf,
  );
  const opcoes = opcoesSedePerfilMm({
    cidadeLider: geo.cidadeLider,
    ufLider: geo.ufLider
      ? { uf: geo.ufLider.uf, nome: geo.ufLider.nome }
      : null,
    topCidades: geo.topCidades,
  });
  const sede = sedePadraoPerfilMm({
    cidadeLider: geo.cidadeLider,
    ufLider: geo.ufLider,
  });
  if (!opcoes.length || !sede) return "";
  return htmlSecaoPerfilLocalMm({
    sede,
    opcoes,
    rotuloSede: rotuloSedePerfilMm(sede, {
      cidades: geo.topCidades,
      ufs: geo.ufLider ? [{ uf: geo.ufLider.uf, nome: geo.ufLider.nome }] : [],
    }),
  });
}

/**
 * Carrega o perfil dim sob demanda (`import()`) no slot `[data-mm-perfil-slot]`.
 * Mantém `exclusivos-perfil-local` fora do chunk inicial de marca/modelo.
 */
function ligarPerfilLocalMm(
  container: HTMLElement,
  c: Ctx,
  opts: {
    marcaSlug: string;
    modeloSlug?: string;
    comModelo: boolean;
    totalAlvo: number;
    idRender: number;
  },
): void {
  const secao = container.querySelector<HTMLElement>("[data-mm-perfil-secao]");
  if (!secao) return;
  const sel = secao.querySelector<HTMLSelectElement>("[data-mm-perfil-sede]");
  const slot = secao.querySelector<HTMLElement>("[data-mm-perfil-slot]");
  if (!sel || !slot) return;

  const cidades = cidadesParaExibicao(c, opts.comModelo);
  const geo = resumoGeoDeCidadesMm(
    cidades,
    opts.totalAlvo,
    (uf) => c.dados.meta.ufs[uf] ?? uf,
  );
  const ufsLista = geo.ufLider
    ? [{ uf: geo.ufLider.uf, nome: geo.ufLider.nome }]
    : [];
  // Completa nomes de UFs a partir dos estados agregados do Ctx.
  for (const g of c.ufs) {
    if (!ufsLista.some((u) => u.uf === g.chave)) {
      ufsLista.push({
        uf: g.chave,
        nome: c.dados.meta.ufs[g.chave] ?? g.chave,
      });
    }
  }

  let seq = 0;
  const carregar = async () => {
    const minha = ++seq;
    const sede = sel.value;
    const lugar = rotuloSedePerfilMm(sede, {
      cidades: geo.topCidades,
      ufs: ufsLista,
    });
    slot.innerHTML =
      `<section class="exc-perfil-local" aria-busy="true">` +
      `<h4 class="exc-perfil-titulo">Perfil oficial da frota em ${esc(lugar)}</h4>` +
      `<p class="carregando-mm">Carregando cor, ano, potência e combustível…</p>` +
      `</section>`;
    try {
      const mod = await import("./exclusivos-perfil-local");
      if (minha !== seq || opts.idRender !== renderAtual) return;
      let resumo;
      if (sede.startsWith("uf:")) {
        const uf = sede.slice(3);
        const nome =
          ufsLista.find((e) => e.uf === uf)?.nome ?? c.dados.meta.ufs[uf] ?? uf;
        resumo = await mod.carregarResumoPerfilUf(uf, nome);
      } else {
        const cid = geo.topCidades.find((x) => x.codigo === sede);
        if (!cid) {
          slot.innerHTML = mod.htmlPerfilLocalErro(lugar);
          return;
        }
        resumo = await mod.carregarResumoPerfilMunicipio(
          cid.codigo,
          cid.uf,
          cid.nome,
        );
      }
      if (minha !== seq || opts.idRender !== renderAtual) return;
      if (!resumo) {
        slot.innerHTML = mod.htmlPerfilLocalErro(lugar);
        return;
      }
      slot.innerHTML = mod.htmlPerfilLocalExclusivo(resumo, {
        marcaSlug: opts.marcaSlug,
        comModelo: opts.comModelo,
      });
    } catch (erro) {
      console.error(erro);
      if (minha !== seq || opts.idRender !== renderAtual) return;
      const { htmlPerfilLocalErro } = await import("./exclusivos-perfil-local");
      slot.innerHTML = htmlPerfilLocalErro(lugar);
    }
  };

  sel.addEventListener("change", () => {
    void carregar();
  });
  void carregar();
}

/**
 * Atalho "Explorar na Pesquisa avançada" para o menu Mais ações
 * (acima da dobra ficava empurrando o catálogo).
 */
function linkPesquisaMaisAcoesMm(
  marcaSlug: string,
  modeloSlug: string | null | undefined,
  comModelo: boolean,
  c: Ctx,
  totalAlvo: number,
): string {
  const cidades = cidadesParaExibicao(c, comModelo);
  const geo = resumoGeoDeCidadesMm(cidades, totalAlvo);
  const local = geo.cidadeLider
    ? ({
        tipo: "municipio" as const,
        codigo: geo.cidadeLider.codigo,
      } as const)
    : geo.ufLider
      ? ({ tipo: "uf" as const, uf: geo.ufLider.uf } as const)
      : ({ tipo: "brasil" as const } as const);
  const href = hashPesquisaMm({
    marcaSlug,
    modeloSlug: modeloSlug ?? null,
    comModelo,
    local,
  });
  return (
    `<a class="copiar-link" href="${esc(href)}" data-mm-pesquisa ` +
    `title="Abrir a Pesquisa avançada com este recorte">` +
    `Explorar na Pesquisa avançada</a>`
  );
}

/** Favorito tipado com classe de ação rápida do hero. */
function botaoFavoritoHeroMm(
  item: Parameters<typeof criarBotaoFavorito>[0],
): string {
  return criarBotaoFavorito(item, undefined, { classeExtra: "mun-acao" });
}

/** Link "Ver no mapa" com filtro de marca/modelo. */
function linkVerNoMapaMm(marca: string, modelo: string | null): string {
  const alvo = linkMapaVeiculo(window.location.pathname, marca, modelo);
  return `<a class="mun-acao mun-acao-destaque" href="${esc(alvo)}">Ver no mapa</a>`;
}

/**
 * KPIs enxutos: frota, participação nacional, UF líder e posição.
 * Pouco texto auxiliar; números com tabular-nums via CSS.
 */
function kpisMmDetalhe(opcoes: {
  total: number;
  frotaBr: number;
  ufLider: { nome: string; uf: string; pct: number } | null;
  posicao: number;
  de: number;
  rotuloPosicao: string;
  detalheFrota?: string;
}): KpiMmDetalhe[] {
  const part = opcoes.frotaBr > 0 ? pct(opcoes.total, opcoes.frotaBr) : "–";
  const uf = opcoes.ufLider
    ? {
        rotulo: "UF líder",
        valor: esc(opcoes.ufLider.uf),
        detalhe: `${esc(opcoes.ufLider.nome)} · ${pct(opcoes.ufLider.pct, 1)}`,
      }
    : { rotulo: "UF líder", valor: "–" };
  return [
    {
      rotulo: "Frota no Brasil",
      valor: formatarInteiro(opcoes.total),
      detalhe: opcoes.detalheFrota,
    },
    {
      rotulo: "Participação nacional",
      valor: part,
    },
    uf,
    {
      rotulo: opcoes.rotuloPosicao,
      valor: ordinal(opcoes.posicao, false),
      detalhe: `de ${formatarInteiro(opcoes.de)}`,
    },
  ];
}

/** Faixa compacta com marcas irmãs da mesma categoria (só na página da marca). */
function faixaVizinhasExclusivas(
  indice: IndiceMM,
  marcaSlug: string,
  info: ItemCatalogoExclusivo,
  comModelo = false,
): string {
  const viz = vizinhasExclusivas(indice, marcaSlug, 6, comModelo);
  if (!viz || !viz.vizinhas.length) return "";
  const chips = viz.vizinhas
    .map(
      (v) =>
        `<a class="exc-vizinha-chip" href="${hashMarca(v.slug, { comModelo })}">${esc(v.nome)} (${formatarInteiro(v.total)})</a>`,
    )
    .join("");
  const comparar = viz.compararConcorrentes
    ? `<a class="cmp-link-cidade" href="${esc(viz.compararConcorrentes)}">Comparar com concorrentes</a>`
    : "";
  const verTodos = `<a href="${esc(info.hrefCategoria)}">Ver todos os exclusivos →</a>`;
  const acoes = [comparar, verTodos].filter(Boolean).join(" · ");
  return (
    `<section class="secao exc-vizinhas">` +
    `<h3>Outras marcas em ${esc(info.rotuloCategoria)}</h3>` +
    `<div class="exc-vizinhas-chips">${chips}</div>` +
    (acoes ? `<p class="exc-vizinhas-acoes">${acoes}</p>` : "") +
    `</section>`
  );
}

/** Faixa compacta com marcas do mesmo grupo e frota parecida (marcas fora de Exclusivos). */
function faixaMarcasVizinhas(
  indice: IndiceMM,
  marcaSlug: string,
  comModelo = false,
): string {
  const viz = marcasVizinhas(indice, marcaSlug, 6, comModelo);
  if (!viz || !viz.vizinhas.length) return "";
  const chips = viz.vizinhas
    .map(
      (v) =>
        `<a class="exc-vizinha-chip" href="${hashMarca(v.slug, { comModelo })}">${esc(v.nome)} (${formatarInteiro(v.total)})</a>`,
    )
    .join("");
  const comparar = viz.compararVizinhas
    ? `<a class="cmp-link-cidade" href="${esc(viz.compararVizinhas)}">Comparar com marcas vizinhas</a>`
    : "";
  const verRanking = `<a href="${esc(hashRanking(null))}">Ver ranking de marcas →</a>`;
  const acoes = [comparar, verRanking].filter(Boolean).join(" · ");
  return (
    `<section class="secao exc-vizinhas">` +
    `<h3>Marcas de porte parecido</h3>` +
    `<div class="exc-vizinhas-chips">${chips}</div>` +
    (acoes ? `<p class="exc-vizinhas-acoes">${acoes}</p>` : "") +
    `</section>`
  );
}

/** Faixa compacta com outros modelos da mesma marca (página `#/modelo/...`). */
function faixaOutrosModelos(
  indice: IndiceMM,
  marcaSlug: string,
  marcaNome: string,
  modeloSlug: string,
): string {
  const res = outrosModelosDaMarca(indice, marcaSlug, modeloSlug);
  if (!res || !res.modelos.length) return "";
  const chips = res.modelos
    .map(
      (x) =>
        `<a class="exc-vizinha-chip" href="${hashModelo(marcaSlug, x.slug)}">${esc(x.nome)} (${formatarInteiro(x.total)})</a>`,
    )
    .join("");
  const comparar = res.compararOutros
    ? `<a class="cmp-link-cidade" href="${esc(res.compararOutros)}">Comparar modelos da marca</a>`
    : "";
  const verTodos = `<a href="${hashMarca(marcaSlug)}">Ver todos os ${formatarInteiro(res.totalNaMarca)} modelos →</a>`;
  const acoes = [comparar, verTodos].filter(Boolean).join(" · ");
  return (
    `<section class="secao exc-vizinhas">` +
    `<h3>Outros modelos de ${esc(marcaNome)}</h3>` +
    `<div class="exc-vizinhas-chips">${chips}</div>` +
    (acoes ? `<p class="exc-vizinhas-acoes">${acoes}</p>` : "") +
    `</section>`
  );
}

/** Faixa com modelos de outras marcas e frota nacional parecida. */
function faixaModelosPorteParecido(indice: IndiceMM, modelo: Modelo): string {
  const res = modelosPorteParecido(modelo, indice);
  if (!res || !res.modelos.length) return "";
  const chips = res.modelos
    .map(
      (x) =>
        `<a class="exc-vizinha-chip" href="${hashModelo(x.marcaSlug, x.slug)}">${esc(x.marcaNome)} ${esc(x.nome)} (${formatarInteiro(x.total)})</a>`,
    )
    .join("");
  const comparar = res.compararSemelhantes
    ? `<a class="cmp-link-cidade" href="${esc(res.compararSemelhantes)}">Comparar com semelhantes</a>`
    : "";
  return (
    `<section class="secao exc-vizinhas">` +
    `<h3>Modelos de porte parecido</h3>` +
    `<div class="exc-vizinhas-chips">${chips}</div>` +
    (comparar ? `<p class="exc-vizinhas-acoes">${comparar}</p>` : "") +
    `</section>`
  );
}

/** Voltar mínimo (erros / skeleton); ficha completa usa marca-navegacao. */
function voltar(veiculo?: {
  marca: string;
  modelo: string | null;
  nomeMarca?: string;
  nomeModelo?: string;
}): string {
  if (!veiculo) {
    return (
      htmlVoltarMmDetalhe() +
      `<span class="sr-only">${botaoCopiarLink()} ${botaoImprimir()}</span>`
    );
  }
  // Breadcrumb Início › Marcas › … + atalhos enxutos (coluna 64rem).
  // Marcas do catálogo de exclusivos ganham atalho contextual filtrado
  // (carros ≠ motos); marcas comuns ficam sem atalho falso de exclusivos.
  if (veiculo.modelo) {
    return htmlNavegacaoModelo({
      marcaSlug: veiculo.marca,
      nomeMarca: veiculo.nomeMarca ?? veiculo.marca,
      modeloSlug: veiculo.modelo,
      nomeModelo: veiculo.nomeModelo ?? veiculo.modelo,
    });
  }
  return htmlNavegacaoMarca({
    slug: veiculo.marca,
    nome: veiculo.nomeMarca ?? veiculo.marca,
  });
}

/** Ações secundárias compartilhadas (menu Mais ações). */
function secundariasMmDetalhe(extras: readonly string[] = []): string[] {
  return [
    botaoCopiarLink(),
    botaoCopiarResumo(),
    botaoCartaoImagem("copiar-link cartao-imagem"),
    botaoBaixarCsv(),
    botaoBaixarCartao(),
    botaoImprimir(),
    ...extras,
  ].filter((s) => !!s && s.trim());
}

function naoEncontrado(container: HTMLElement, o: "Marca" | "Modelo"): void {
  const adj = o === "Marca" ? "encontrada" : "encontrado";
  container.innerHTML = `${voltar()}${htmlMarcaModeloNaoEncontrado(o)}`;
  document.title = tituloPagina(`${o} não ${adj}`);
}

async function preparar(container: HTMLElement): Promise<number> {
  const id = ++renderAtual;
  container.innerHTML = `${voltar()}${renderizarSkeletonPagina({ kpis: 4, linhas: 8 })}`;
  return id;
}

function erro(
  container: HTMLElement,
  e: unknown,
  aoTentar: () => void | Promise<void>,
): void {
  console.error(e);
  mostrarErroRede(container, aoTentar, { prefixoHtml: voltar() });
}

export async function renderizarMarca(
  container: HTMLElement,
  dados: Dados,
  slug: string,
): Promise<void> {
  const id = await preparar(container);
  try {
    const indice = await carregarIndice();
    const marca = indice.marcas.find((m) => m.slug === slug);
    if (id !== renderAtual) return;
    if (!marca) return naoEncontrado(container, "Marca");
    const arq = await carregarMarca(indice, marca.id);
    if (id !== renderAtual) return;
    const versoes = arq.modelos.flatMap((m) => m.versoes);
    const alvo: Alvo = {
      tipo: "marca",
      artigo: "a marca",
      nome: marca.nome,
      porPosicao: somarCidades(arq.modelos.map((m) => m.cidades)),
      total: marca.total,
      anos: somarHistogramas(arq.modelos.map((m) => m.anos)),
      semAno: arq.modelos.reduce((a, m) => a + m.semAno, 0),
      importados: arq.modelos.reduce((a, m) => a + m.importados, 0),
      versoes,
      modelos: arq.modelos,
    };
    const c = montarCtx(dados, indice, alvo);
    const hashInicial = window.location.hash;
    const comModelo = lerComModeloMarcaDoHash(hashInicial);
    const ordemModelos = lerOrdMmModelos(hashInicial);
    const visModelos = modelosDaMarcaVisiveis(c, comModelo);
    const poolTop = visModelos.modelos.length
      ? visModelos.modelos
      : arq.modelos;
    const topModelo = poolTop.reduce((a, b) =>
      indice.modelos[b.modelo]!.total > indice.modelos[a.modelo]!.total ? b : a,
    );
    const tm = indice.modelos[topModelo.modelo]!;
    // KPIs/cabeçalho: sempre o total SENATRAN da marca. Recortes filtrados
    // (geo/cidades/perfil) usam totalCartao quando o filtro está ligado.
    const totalOficial = marca.total;
    const totalCartao = comModelo ? visModelos.total : marca.total;
    const tag =
      marca.grupo === "reboque"
        ? ` <span class="tag">reboques</span>`
        : marca.grupo === "maquina"
          ? ` <span class="tag">máquinas</span>`
          : "";
    const exclusivos = buscarCatalogoExclusivo(marca.slug);
    const cidadesVis = cidadesParaExibicao(c, comModelo);
    const geoHero = resumoGeoDeCidadesMm(
      cidadesVis,
      totalCartao,
      (uf) => c.dados.meta.ufs[uf] ?? uf,
    );
    const fav = botaoFavoritoHeroMm(itemFavoritoMarca(marca.slug, marca.nome));
    const aleatoria = exclusivos
      ? `<button type="button" class="copiar-link" data-mm-exclusiva-aleatoria>Outra marca exclusiva</button>`
      : `<button type="button" class="copiar-link" data-mm-marca-aleatoria title="Abrir outra marca aleatória do Brasil">Outra marca</button>`;
    const topoDuelo = modeloTopoElegivelDueloMm(
      visModelos.modelos.map((m) => {
        const meta = indice.modelos[m.modelo]!;
        return { slug: meta.slug, nome: meta.nome, total: meta.total };
      }),
    );
    const duelarMarca = topoDuelo
      ? linkDuelarMaisAcoesMm(marca.slug, topoDuelo.slug, topoDuelo.nome)
      : "";
    const pesquisa = linkPesquisaMaisAcoesMm(
      marca.slug,
      null,
      comModelo,
      c,
      totalCartao,
    );
    const acoes = htmlAcoesHeroMmDetalhe({
      principais: [fav, linkVerNoMapaMm(marca.slug, null)],
      secundarias: [
        duelarMarca,
        linkCompararMm("marcas", marca.slug, comModelo),
        pesquisa,
        ...secundariasMmDetalhe([aleatoria]),
      ],
      ariaLabel: "Ações da marca",
    });
    const kpis = kpisMmDetalhe({
      total: totalOficial,
      frotaBr: c.frotaBr,
      ufLider: geoHero.ufLider
        ? {
            nome: geoHero.ufLider.nome,
            uf: geoHero.ufLider.uf,
            pct: geoHero.ufLider.pct,
          }
        : null,
      posicao: marca.id + 1,
      de: indice.marcas.length,
      rotuloPosicao: "Posição no Brasil",
      detalheFrota:
        comModelo && visModelos.qtdIgnorados > 0
          ? `${formatarInteiro(visModelos.ignorados)} em "Sem modelo informado" omitidos na tabela de modelos`
          : undefined,
    });
    container.innerHTML =
      `<div class="mm-detalhe mm-moderno marcas-leitura marca-modelo-detalhe">` +
      voltar({ marca: marca.slug, modelo: null, nomeMarca: marca.nome }) +
      htmlHeroMmDetalhe({
        tituloHtml: `${esc(marca.nome)}${tag}`,
        subtituloHtml:
          `Marca · ${ordinal(marca.id + 1)} no Brasil · ${esc(formatarMes(indice.mes))}` +
          ` · Mais comum: <a href="${hashModelo(marca.slug, tm.slug)}">${esc(tm.nome)}</a>`,
        extrasHtml:
          seloExclusivo(exclusivos) +
          htmlHeroBadgesMm(c, totalOficial, comModelo, exclusivos),
        acoesHtml: acoes,
      }) +
      htmlKpisMmDetalhe(kpis) +
      secaoAbertaMmDetalhe(
        "mm-modelos-aberta",
        secaoModelosDaMarca(c, comModelo, ordemModelos),
      ) +
      painelMmDetalhe(
        "mm-resumo",
        "Em resumo",
        "Onde é mais e menos comum",
        `<section class="secao"><h3>Em resumo</h3>${secaoDestaques(c)}</section>`,
      ) +
      painelMmDetalhe(
        "mm-vizinhas",
        exclusivos
          ? `Outras marcas em ${exclusivos.rotuloCategoria}`
          : "Marcas de porte parecido",
        "Concorrentes e atalhos de comparação",
        exclusivos
          ? faixaVizinhasExclusivas(indice, marca.slug, exclusivos, comModelo)
          : faixaMarcasVizinhas(indice, marca.slug, comModelo),
      ) +
      painelMmDetalhe(
        "mm-geo",
        "Distribuição por região e estado",
        "Tabelas ordenáveis e CSV",
        secaoGeografia(c, comModelo),
      ) +
      painelMmDetalhe(
        "mm-concentracao",
        "Onde a marca se concentra",
        "Cartograma das 27 UFs",
        secaoCartogramaMm(c, {
          marcaSlug: marca.slug,
          nomeAlvo: marca.nome,
          comModelo,
        }),
      ) +
      painelMmDetalhe(
        "mm-cidades",
        "Cidades com mais",
        `${formatarInteiro(cidadesVis.length)} municípios · filtro por UF`,
        secaoCidades(c, comModelo),
        // ?q= compartilhável: painel já aberto no primeiro paint.
        Boolean(
          lerBuscaMmCidades(
            typeof window !== "undefined" ? window.location.hash : "",
          ),
        ),
      ) +
      painelMmDetalhe(
        "mm-perfil",
        "Perfil oficial da frota local",
        "Cor, ano, potência e combustível",
        secaoPerfilLocalMm(c, totalCartao, comModelo),
      ) +
      painelMmDetalhe(
        "mm-anos",
        "Anos de fabricação",
        "Idade média e faixas",
        secaoAnos(c),
      ) +
      painelMmDetalhe(
        "mm-versoes",
        "Versões mais registradas",
        "Texto do RENAVAM",
        secaoVersoes(c),
      ) +
      painelMmDetalhe("mm-fontes", "Fontes", "SENATRAN e IBGE", notaFonte(c)) +
      `</div>`;
    document.title = tituloPagina(marca.nome);
    if (exclusivos) {
      container
        .querySelector("[data-mm-exclusiva-aleatoria]")
        ?.addEventListener("click", () => {
          const poolCat = ehCategoriaMoto(exclusivos.categoria)
            ? "motos-exclusivas"
            : "todas";
          const slugSorteado = sortearMarcaExclusiva(
            montarExclusivos(indice, poolCat).marcas,
            marca.slug,
          );
          if (!slugSorteado) return;
          window.location.hash = hashMarca(slugSorteado, { comModelo });
        });
    } else {
      container
        .querySelector("[data-mm-marca-aleatoria]")
        ?.addEventListener("click", () => {
          const sorteada = sortearMarcaAleatoria(indice.marcas, marca.slug);
          if (!sorteada) return;
          window.location.hash = hashMarca(sorteada.slug, { comModelo });
        });
    }
    const sincronizarComModeloMarca = (ligado: boolean) => {
      window.location.hash = comModeloMarcaNoHash(window.location.hash, ligado);
    };
    container
      .querySelector<HTMLInputElement>("#mm-com-modelo")
      ?.addEventListener("change", (ev) => {
        sincronizarComModeloMarca((ev.target as HTMLInputElement).checked);
      });
    container
      .querySelector<HTMLButtonElement>("[data-mm-mostrar-sem-modelo]")
      ?.addEventListener("click", () => {
        sincronizarComModeloMarca(false);
      });
    conectarCopiarResumo(container, () => {
      const ufLider = c.ufs.find((u) => u.qtd > 0)?.chave ?? null;
      return resumoTextoMarca({
        nome: marca.nome,
        mes: indice.mes,
        total: totalOficial,
        modelos: visModelos.modelos.length,
        municipios: cidadesVis.length,
        ufLider,
        comModelo,
        url: window.location.href,
      });
    });
    ligarCartaoImagem(container, async (api) => {
      const payload = api.montarPayloadMm({
        tipo: "marca",
        titulo: marca.nome,
        subtitulo: `${ordinal(marca.id + 1)} com mais veículos no Brasil`,
        total: totalOficial,
        frotaBrasil: c.frotaBr,
        municipios: cidadesVis.length,
        posicao: marca.id + 1,
        mes: indice.mes,
        partesArquivo: ["marca", marca.slug],
      });
      return api.gerarECompartilharCartao(payload);
    });
    ligarListas(container, c, { marcaSlug: marca.slug, comModelo });
    ligarPerfilLocalMm(container, c, {
      marcaSlug: marca.slug,
      comModelo,
      totalAlvo: totalCartao,
      idRender: id,
    });
    ligarMaisAcoesMm(container);
    ligarPaineisImpressaoMm(container);
    void aplicarFotos(container, () => id === renderAtual);
    window.scrollTo(0, 0);
  } catch (e) {
    if (id === renderAtual)
      erro(container, e, () => renderizarMarca(container, dados, slug));
  }
}

export async function renderizarModelo(
  container: HTMLElement,
  dados: Dados,
  marcaSlug: string,
  modeloSlug: string,
): Promise<void> {
  const id = await preparar(container);
  try {
    const indice = await carregarIndice();
    if (id !== renderAtual) return;
    const marca = indice.marcas.find((m) => m.slug === marcaSlug);
    const modelo =
      marca &&
      indice.modelos.find((m) => m.marca === marca.id && m.slug === modeloSlug);
    if (!marca || !modelo) return naoEncontrado(container, "Modelo");
    const arq = await carregarMarca(indice, marca.id);
    if (id !== renderAtual) return;
    const m = arq.modelos.find((x) => x.modelo === modelo.id);
    if (!m) return naoEncontrado(container, "Modelo");
    const alvo: Alvo = {
      tipo: "modelo",
      artigo: "o modelo",
      nome: `${marca.nome} ${modelo.nome}`,
      porPosicao: somarCidades([m.cidades]),
      total: modelo.total,
      anos: m.anos,
      semAno: m.semAno,
      importados: m.importados,
      versoes: m.versoes,
      modelos: [],
    };
    const c = montarCtx(dados, indice, alvo);
    const naMarca =
      indice.modelos.filter(
        (x) => x.marca === marca.id && x.total > modelo.total,
      ).length + 1;
    const exclusivos = buscarCatalogoExclusivo(marca.slug);
    const geoHero = resumoGeoDeCidadesMm(
      c.cidades,
      modelo.total,
      (uf) => c.dados.meta.ufs[uf] ?? uf,
    );
    const fav = botaoFavoritoHeroMm(
      itemFavoritoModelo(marca.slug, modelo.slug, alvo.nome),
    );
    const duelar = linkDuelarMaisAcoesMm(marca.slug, modelo.slug, modelo.nome);
    const verMapa = linkVerNoMapaMm(marca.slug, modelo.slug);
    const pesquisa = linkPesquisaMaisAcoesMm(
      marca.slug,
      modelo.slug,
      false,
      c,
      modelo.total,
    );
    const secundariasExtra = [
      duelar,
      linkCompararMm("modelos", `${marca.slug}/${modelo.slug}`),
      pesquisa,
      `<button type="button" class="copiar-link" data-mm-modelo-aleatorio title="Abrir outro modelo aleatório do Brasil">Outro modelo</button>`,
    ];
    const acoes = htmlAcoesHeroMmDetalhe({
      principais: [fav, verMapa],
      secundarias: secundariasMmDetalhe(secundariasExtra),
      ariaLabel: "Ações do modelo",
    });
    const kpis = kpisMmDetalhe({
      total: modelo.total,
      frotaBr: c.frotaBr,
      ufLider: geoHero.ufLider
        ? {
            nome: geoHero.ufLider.nome,
            uf: geoHero.ufLider.uf,
            pct: geoHero.ufLider.pct,
          }
        : null,
      posicao: modelo.id + 1,
      de: indice.modelos.length,
      rotuloPosicao: "Posição no Brasil",
      detalheFrota: `${pct(modelo.total, marca.total)} da marca · ${ordinal(naMarca, false)} nela`,
    });
    const mediaHtml =
      `<div class="foto-modelo-espaco" data-foto-cartao="${chaveModelo(indice, modelo.id)}" ` +
      `data-foto-nome="${esc(alvo.nome)}" ` +
      `data-foto-runtime="${esc(chaveModelo(indice, modelo.id))}" ` +
      `data-foto-alvo="${esc([marca.nome, modelo.nome, modelo.grupo].map(encodeURIComponent).join("|"))}" hidden></div>`;
    container.innerHTML =
      `<div class="mm-detalhe mm-moderno marcas-leitura marca-modelo-detalhe">` +
      voltar({
        marca: marca.slug,
        modelo: modelo.slug,
        nomeMarca: marca.nome,
        nomeModelo: alvo.nome,
      }) +
      htmlHeroMmDetalhe({
        tituloHtml: esc(alvo.nome),
        subtituloHtml:
          `Modelo de <a href="${hashMarca(marca.slug)}">${esc(marca.nome)}</a> · ` +
          `${ordinal(modelo.id + 1, false)} no Brasil · ${ordinal(naMarca, false)} da marca · ${esc(formatarMes(indice.mes))}`,
        mediaHtml,
        extrasHtml:
          seloExclusivo(exclusivos) +
          htmlHeroBadgesMm(c, modelo.total, false, exclusivos),
        acoesHtml: acoes,
      }) +
      htmlKpisMmDetalhe(kpis) +
      secaoAbertaMmDetalhe(
        "mm-regioes-aberta",
        htmlSecaoRegioesModelo({
          porUf: c.ufs.map((u) => ({ uf: u.chave, qtd: u.qtd })),
          marcaSlug: marca.slug,
          modeloSlug: modelo.slug,
          modeloNome: modelo.nome,
        }),
      ) +
      secaoAbertaMmDetalhe("mm-cidades-aberta", secaoCidades(c)) +
      painelMmDetalhe(
        "mm-resumo",
        "Em resumo",
        "Onde é mais e menos comum",
        `<section class="secao"><h3>Em resumo</h3>${secaoDestaques(c)}</section>`,
      ) +
      painelMmDetalhe(
        "mm-outros-modelos",
        `Outros modelos de ${marca.nome}`,
        "Atalhos da mesma marca",
        faixaOutrosModelos(indice, marca.slug, marca.nome, modelo.slug),
      ) +
      painelMmDetalhe(
        "mm-porte",
        "Modelos de porte parecido",
        "Outras marcas, frota similar",
        faixaModelosPorteParecido(indice, modelo),
      ) +
      painelMmDetalhe(
        "mm-geo",
        "Distribuição por região e estado",
        "Tabelas ordenáveis e CSV",
        secaoGeografia(c),
      ) +
      painelMmDetalhe(
        "mm-concentracao",
        "Onde o modelo se concentra",
        "Cartograma das 27 UFs",
        secaoCartogramaMm(c, {
          marcaSlug: marca.slug,
          modeloSlug: modelo.slug,
          nomeAlvo: alvo.nome,
        }),
      ) +
      painelMmDetalhe(
        "mm-perfil",
        "Perfil oficial da frota local",
        "Cor, ano, potência e combustível",
        secaoPerfilLocalMm(c, modelo.total, false),
      ) +
      painelMmDetalhe(
        "mm-anos",
        "Anos de fabricação",
        "Idade média e faixas",
        secaoAnos(c),
      ) +
      painelMmDetalhe(
        "mm-versoes",
        "Versões mais registradas",
        "Texto do RENAVAM",
        secaoVersoes(c),
      ) +
      painelMmDetalhe("mm-fontes", "Fontes", "SENATRAN e IBGE", notaFonte(c)) +
      `</div>`;
    document.title = tituloPagina(alvo.nome);
    container
      .querySelector("[data-mm-modelo-aleatorio]")
      ?.addEventListener("click", () => {
        const chaveAtual = `${marca.slug}/${modelo.slug}`;
        const pool = indice.modelos.map((mod) => {
          const marcaDoModelo = indice.marcas[mod.marca]!;
          return {
            chave: `${marcaDoModelo.slug}/${mod.slug}`,
            nome: mod.nome,
            marcaSlug: marcaDoModelo.slug,
            modeloSlug: mod.slug,
          };
        });
        const sorteado = sortearModeloAleatorio(pool, chaveAtual);
        if (!sorteado) return;
        window.location.hash = hashModelo(
          sorteado.marcaSlug,
          sorteado.modeloSlug,
        );
      });
    conectarCopiarResumo(container, () => {
      const ufLider = c.ufs.find((u) => u.qtd > 0)?.chave ?? null;
      return resumoTextoModelo({
        nome: alvo.nome,
        mes: indice.mes,
        total: modelo.total,
        municipios: c.cidades.length,
        ufLider,
        url: window.location.href,
      });
    });
    ligarCartaoImagem(container, async (api) => {
      const payload = api.montarPayloadMm({
        tipo: "modelo",
        titulo: alvo.nome,
        subtitulo: `Modelo da ${marca.nome} · ${ordinal(modelo.id + 1, false)} do Brasil`,
        total: modelo.total,
        frotaBrasil: c.frotaBr,
        municipios: c.cidades.length,
        posicao: modelo.id + 1,
        mes: indice.mes,
        partesArquivo: ["modelo", marca.slug, modelo.slug],
      });
      return api.gerarECompartilharCartao(payload);
    });
    ligarListas(container, c, {
      marcaSlug: marca.slug,
      modeloSlug: modelo.slug,
    });
    ligarPerfilLocalMm(container, c, {
      marcaSlug: marca.slug,
      modeloSlug: modelo.slug,
      comModelo: false,
      totalAlvo: modelo.total,
      idRender: id,
    });
    ligarMaisAcoesMm(container);
    ligarPaineisImpressaoMm(container);
    void aplicarFotos(container, () => id === renderAtual).then(() =>
      aplicarFotoRuntime(container, () => id === renderAtual),
    );
    window.scrollTo(0, 0);
  } catch (e) {
    if (id === renderAtual)
      erro(container, e, () =>
        renderizarModelo(container, dados, marcaSlug, modeloSlug),
      );
  }
}
