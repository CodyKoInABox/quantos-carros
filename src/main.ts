import "./style.css";
import "./auditoria-visual-r4.css";
import "./design-system.css";

import { carregarDados, valoresPorCodigo } from "./dados";
import type { Dados, MunicipioFeature } from "./dados";
import {
  CORES_DIVERGENTE,
  COR_SEM_DADOS,
  LIMITES_CRESCIMENTO,
  expressaoCorComNegativos,
  faixas,
} from "./escala";
import {
  ligarMapaCarregando,
  TEXTO_CARREGANDO_DADOS,
  TEXTO_CARREGANDO_MAPA,
  TEXTO_ERRO_DADOS,
  TEXTO_ERRO_MAPA,
} from "./mapa-carregando";
import { chaveBaseCamada, obterPinturaIndicador } from "./mapa-indicador-cache";
import {
  agendarAquecimentoOcioso,
  agendarPrefetchOcioso,
  ligarPrefetchNavegacao,
} from "./prefetch";
import { desativarEstadoScrollSubrotaTema } from "./foco-secao-tema";
import {
  formatarData,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
  formatarVariacaoPct,
} from "./format";
import {
  alternarEstadoLegenda,
  aplicarEstadoLegenda,
  deveIniciarLegendaExpandida,
  formatarExtremaLegenda,
  formatarPctDaFrota,
  formatarRotuloFaixa,
  formatarValorLegenda,
  htmlCabecalhoLegenda,
  htmlCorpoLegenda,
  legendaEstaExpandida,
  LARGURA_LEGENDA_COMPACTA_PX,
} from "./legenda";
import {
  atualizarResumoMapa,
  deveMostrarOnboarding,
  hashPesquisaDoMapa,
  textoResumoContextual,
  unidadeLegenda,
} from "./onboarding-mapa";
import { criarMapaPreguicoso } from "./mapa-preguicoso";
import { agruparPorQuadro, posicaoDica } from "./hover-mapa";
import {
  criarIndice,
  criarIndiceExclusivos,
  criarIndiceLugares,
  criarIndiceVeiculos,
} from "./busca";
import { criarBusca } from "./busca-ui";
import {
  acionarAtalhoFavoritar,
  ligarAtalhos,
  ligarCidadeAleatoria,
} from "./atalhos";
import { mostrarErroRede } from "./erro-rede";
import {
  codigoExcluirSorteioMapa,
  sortearMunicipioAleatorio,
} from "./municipio-aleatorio";
import {
  HASH_DESTAQUES,
  HASH_SOBRE,
  chavePaginaRota,
  hashAliasCanonico,
  hashMunicipio,
  lerRota,
} from "./rotas";
import { acionarCopiarLink, ligarCopiarLink } from "./copiar-link";
import { acionarCopiarResumo } from "./copiar-resumo";
import { acionarBaixarCsv } from "./csv";
import { acionarBaixarCartao } from "./cartao-resumo-botao";
import { ligarBotoesFavorito } from "./favoritos";
import { ligarBadgeFavoritosNav } from "./nav-favoritos-badge";
import {
  ligarCartaoMapaMobile,
  metricasDoCartao,
  regiaoDoMunicipio,
  viewportCartaoMapaMobile,
  type ControleCartaoMapaMobile,
} from "./cartao-mapa-mobile";
import { valoresPorTipoDeLinha } from "./composicao-mapa-compact";
import {
  canonicalizarBuscaMapa,
  escreverEstadoMapa,
  navegacaoMapa,
} from "./estado-url-mapa";
import { guardarBuscaMapa } from "./memoria-mapa";
import { TITULO_MAPA, tituloPagina } from "./titulos";
import {
  aplicarCompetenciaDataset,
  atualizarMetaPorRota,
  metaPorRota,
} from "./seo-meta";
import { alternarTema, iniciarTema } from "./tema";
import { ligarVoltarTopo } from "./voltar-topo";
import { aoTrocarPaginaA11y, iniciarA11yNavegacao } from "./a11y-navegacao";
import { atualizarNavTopo, paginaNavAtiva } from "./nav-topo";
import { ligarNavExplorar } from "./nav-explorar";
import {
  atualizarNavMobileInferior,
  paginaNavMobileAtiva,
} from "./nav-mobile-inferior";
import { aplicarClasseEmPagina, rotaEmPagina } from "./layout-pagina";
import { camadaDoTipo, carregarCamadaVeiculo, tituloDaLegenda } from "./camada";
import { renderizarSkeletonParaRota } from "./skeleton";
import type { Camada } from "./camada";
import {
  lerSelecao,
  metricaOuPadrao,
  metricaPctAplicavel,
  ordenarTipos,
  pctDaFrota,
  porMilHabitantes,
  rotuloOpcaoTipoMapa,
} from "./selecao";
import type { Selecao, Tipo } from "./selecao";
import type { MetaDim } from "./dados-dim";
import { DIMENSOES_MAPA } from "./selecao";
import {
  PERIODO_ATUAL,
  TIPOS_LINHA_TEMPO,
  lerPeriodo,
  mesmoPeriodo,
  passosAnimacao,
} from "./periodo-mapa";
import type { Periodo } from "./periodo-mapa";
import { mesCurto } from "./mes-formato";
import {
  caixaDoFoco,
  codigosDoFoco,
  criarIndiceCodigosPorUf,
  descreverFoco,
  formatarResumoFoco,
  focoDoSeletor,
  lerFoco,
  mesmoFoco,
  opcoesSeletor,
  resumoFoco,
  valorSeletor,
  zoomMaximoDoFoco,
} from "./foco-mapa";
import type { Foco } from "./foco-mapa";
import {
  ativoZoomDoFoco,
  focoDoZoomRegiao,
  montarZoomRegiaoUi,
} from "./mapa-zoom-regiao";
import { hashRankingDoMapa } from "./ranking-para-mapa";

/** Índice MM sob demanda (não entra no chunk inicial). */
const carregarIndice = () => import("./mm").then((m) => m.carregarIndice());
/** Loaders de dimensão sob demanda. */
const carregarMetaDim = () =>
  import("./dados-dim").then((m) => m.carregarMetaDim());
const carregarNacionalDim = () =>
  import("./dados-dim").then((m) => m.carregarNacionalDim());
const carregarCamadaDimensao = (
  dados: import("./dados").Dados,
  f: import("./selecao").FiltroDimensao,
) => import("./dim-mapa").then((m) => m.carregarCamadaDimensao(dados, f));
/** Séries históricas sob demanda (linha do tempo / ?mes / ?comparar). */
const carregarMetaHistorico = () =>
  import("./historico").then((m) => m.carregarMetaHistorico());
const carregarTipoHistorico = (slug: string) =>
  import("./historico").then((m) => m.carregarTipoHistorico(slug));
const carregarLinhaTempoDados = () => import("./linha-tempo");

/** Alinhado a `QUERY_FILTROS_MOBILE` (módulo carregado sob demanda). */
const QUERY_FILTROS_MOBILE = "(max-width: 600px)";

const CLASSES = 7;

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Elemento #${id} não encontrado`);
  return e as T;
}

function escapar(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}

function conteudoMunicipio(
  dados: Dados,
  camada: Camada,
  frotaTotal: Map<string, number>,
  codigo: string,
  toque: boolean,
  lt: DetalheTempo | null = null,
  mostrarPct = false,
): string {
  const m = dados.municipios[codigo];
  if (!m) return "";
  if (lt) return conteudoTempo(dados, camada, codigo, toque, lt);
  const v = camada.base.get(codigo);
  const porMil = v === undefined ? null : porMilHabitantes(v, m.populacao);
  const linhas = [
    `<strong>${escapar(m.nome)} – ${escapar(m.uf)}</strong>`,
    `${escapar(camada.nome)}: ${v === undefined ? "sem dados" : formatarInteiro(v)}`,
    `Por 1.000 hab.: ${porMil === null ? "–" : formatarPorMil(porMil)}`,
  ];
  if (mostrarPct || camada.pagina || camada.participacao) {
    const pct = v === undefined ? null : pctDaFrota(v, frotaTotal.get(codigo));
    linhas.push(pct === null ? "% da frota: –" : formatarPctDaFrota(pct));
  }
  linhas.push(
    `População (${dados.meta.populacao.ano}): ${formatarInteiro(m.populacao)}`,
  );
  if (!toque) {
    linhas.push(
      `<div class="dica-acao">Clique para ver a página da cidade</div>`,
    );
  }
  return linhas.map((l) => `<div>${l}</div>`).join("");
}

/** Informações da linha do tempo para o balão do mapa. */
interface DetalheTempo {
  periodo: Periodo;
  meses: string[];
  series: Map<string, (number | null)[]>;
}

function conteudoTempo(
  dados: Dados,
  camada: Camada,
  codigo: string,
  toque: boolean,
  lt: DetalheTempo,
): string {
  const m = dados.municipios[codigo]!;
  const s = lt.series.get(codigo);
  const linhas = [`<strong>${escapar(m.nome)} – ${escapar(m.uf)}</strong>`];
  const ult = lt.meses.length - 1;
  if (lt.periodo.modo === "crescimento") {
    const i = lt.meses.indexOf(lt.periodo.de);
    const a = s?.[i];
    const b = s?.[ult];
    const g = camada.base.get(codigo);
    linhas.push(
      `Crescimento ${escapar(mesCurto(lt.periodo.de))} → ${escapar(mesCurto(lt.meses[ult]!))}: ${
        g === undefined
          ? typeof a !== "number"
            ? "sem dados neste período"
            : "–"
          : formatarVariacaoPct(g)
      }`,
    );
    linhas.push(
      `${escapar(camada.nome)} em ${escapar(mesCurto(lt.periodo.de))}: ${typeof a === "number" ? formatarInteiro(a) : "sem dados"}`,
    );
    linhas.push(
      `${escapar(camada.nome)} em ${escapar(mesCurto(lt.meses[ult]!))}: ${typeof b === "number" ? formatarInteiro(b) : "sem dados"}`,
    );
  } else if (lt.periodo.modo === "mes") {
    const i = lt.meses.indexOf(lt.periodo.mes);
    const v = s?.[i];
    const quando = escapar(mesCurto(lt.periodo.mes));
    if (typeof v !== "number") {
      linhas.push(
        `${escapar(camada.nome)} em ${quando}: sem dados neste período`,
      );
    } else {
      linhas.push(
        `${escapar(camada.nome)} em ${quando}: ${formatarInteiro(v)}`,
      );
      const pm = porMilHabitantes(v, m.populacao);
      linhas.push(
        `Por 1.000 hab. (população ${dados.meta.populacao.ano}): ${pm === null ? "–" : formatarPorMil(pm)}`,
      );
    }
  }
  if (!toque) {
    linhas.push(
      `<div class="dica-acao">Clique para ver a página da cidade</div>`,
    );
  }
  return linhas.map((l) => `<div>${l}</div>`).join("");
}

/** Preferência/viewport na 1ª montagem; depois preserva o aria ao remontar. */
function expandidaAoMontarLegenda(leg: HTMLElement): boolean {
  if (leg.querySelector(".legenda-toggle")) return legendaEstaExpandida(leg);
  const largura =
    typeof window !== "undefined"
      ? window.innerWidth
      : LARGURA_LEGENDA_COMPACTA_PX + 1;
  return deveIniciarLegendaExpandida(largura);
}

function montarLegenda(
  valores: number[],
  limites: number[],
  cores: string[],
  titulo: string,
  metrica: Selecao["metrica"],
  mes: string,
  opcoes: {
    formato?: (v: number) => string;
    nota?: string;
    semDados?: boolean;
  } = {},
): void {
  const fmt =
    opcoes.formato ?? ((v: number) => formatarValorLegenda(metrica, v));
  const faixasEscalas = faixas(valores, limites, cores);
  const itens = faixasEscalas
    .map((f) => {
      const texto = formatarRotuloFaixa(fmt(f.min), fmt(f.max));
      return `<li><span class="cor" style="background:${f.cor}"></span>${texto}</li>`;
    })
    .join("");
  const primeira = faixasEscalas[0];
  const ultima = faixasEscalas[faixasEscalas.length - 1];
  const extrema =
    primeira && ultima
      ? formatarExtremaLegenda(fmt(primeira.min), fmt(ultima.max))
      : "";
  const coresVisiveis = faixasEscalas.map((f) => f.cor);
  const leg = el("legenda");
  const expandida = expandidaAoMontarLegenda(leg);
  leg.innerHTML =
    htmlCabecalhoLegenda(
      titulo,
      unidadeLegenda(metrica),
      extrema,
      expandida,
      coresVisiveis,
    ) +
    htmlCorpoLegenda({
      itensHtml: itens,
      nota: opcoes.nota ?? formatarMes(mes),
      semDados: opcoes.semDados,
      corSemDados: COR_SEM_DADOS,
    });
  aplicarEstadoLegenda(leg, expandida);
}

const pct0 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** Legenda da visão de crescimento, com faixas fixas e a cor de "sem dados". */
function montarLegendaCrescimento(
  valores: number[],
  titulo: string,
  nota: string,
  semDados: boolean,
): void {
  const lim = LIMITES_CRESCIMENTO;
  const f = (v: number) => `${pct0.format(v)}%`;
  const rotulos = [
    `queda (menos de ${f(lim[0]!)})`,
    ...lim.slice(0, -1).map((a, i) => `${f(a)} a ${f(lim[i + 1]!)}`),
    `${f(lim[lim.length - 1]!)} ou mais`,
  ];
  const itens = rotulos
    .map(
      (r, i) =>
        `<li><span class="cor" style="background:${CORES_DIVERGENTE[i]}"></span>${escapar(r)}</li>`,
    )
    .join("");
  void valores;
  const extrema = formatarExtremaLegenda(
    f(lim[0]!),
    `${f(lim[lim.length - 1]!)}+`,
  );
  const leg = el("legenda");
  const expandida = expandidaAoMontarLegenda(leg);
  leg.innerHTML =
    htmlCabecalhoLegenda(
      titulo,
      unidadeLegenda("total", true),
      extrema,
      expandida,
      CORES_DIVERGENTE,
    ) +
    htmlCorpoLegenda({
      itensHtml: itens,
      nota,
      semDados,
      corSemDados: COR_SEM_DADOS,
    });
  aplicarEstadoLegenda(leg, expandida);
}

function montarRodape(dados: Dados): void {
  const { meta } = dados;
  const publicado = meta.senatran.modificado_em
    ? `, modificado em ${formatarData(meta.senatran.modificado_em)}`
    : "";
  const naoInf = meta.senatran.municipio_nao_informado.total;
  el("rodape").innerHTML =
    `<p>Fontes: <a href="${escapar(meta.senatran.url)}" rel="noopener">SENATRAN – frota por município e tipo, ` +
    `${escapar(formatarMes(meta.mes_referencia))}</a>${publicado}. ` +
    `<a href="https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html" rel="noopener">IBGE – malha municipal</a> e ` +
    `<a href="https://sidra.ibge.gov.br/tabela/6579" rel="noopener">estimativa de população ${meta.populacao.ano}</a>.` +
    (naoInf > 0
      ? ` ${formatarInteiro(naoInf)} veículo(s) sem município informado não aparecem no mapa.`
      : "") +
    `</p><p>Código sob licença <a href="https://github.com/CodyKoInABox/quantos-carros/blob/main/LICENSE" rel="noopener">GPL-3.0</a>. ` +
    `Dados: SENATRAN e IBGE. <a href="${HASH_DESTAQUES}">Destaques e recordes</a> · ` +
    `<a href="${HASH_SOBRE}">Sobre os dados e metodologia</a>` +
    `<span class="atalhos-rodape-area"><span aria-hidden="true"> · </span>` +
    `<button type="button" class="atalhos-rodape" data-atalhos-ajuda aria-label="Atalhos de teclado" title="Atalhos de teclado (?)">Atalhos</button></span></p>`;
}

const TITULO_PCT_DESABILITADA =
  "Escolha um tipo de veículo específico para ver a fatia da frota";
const TITULO_PCT_HISTORICO =
  "% da frota só está disponível no período atual (mês de referência)";

/** Opções de `#tipo` montadas uma vez — `aplicar` só sincroniza value/disabled. */
let opcoesTipoMontadas = false;

function montarControles(
  tipos: Tipo[],
  selecao: Selecao,
  periodoAtual = true,
): void {
  const select = el<HTMLSelectElement>("tipo");
  if (!opcoesTipoMontadas) {
    select.innerHTML = tipos
      .map(
        (t) =>
          `<option value="${escapar(t.coluna)}">${escapar(rotuloOpcaoTipoMapa(t))}</option>`,
      )
      .join("");
    opcoesTipoMontadas = true;
  }
  select.value = selecao.tipo;
  select.disabled = selecao.veiculo !== null || !!selecao.dimensao;
  const pctOk = metricaPctAplicavel(selecao) && periodoAtual;
  const labelPct = el<HTMLLabelElement>("metrica-pct");
  const radioPct = labelPct.querySelector<HTMLInputElement>(
    'input[name="metrica"]',
  )!;
  radioPct.disabled = !pctOk;
  labelPct.title = pctOk
    ? "Participação do tipo (ou filtro) na frota do município"
    : !metricaPctAplicavel(selecao)
      ? TITULO_PCT_DESABILITADA
      : TITULO_PCT_HISTORICO;
  for (const r of document.querySelectorAll<HTMLInputElement>(
    'input[name="metrica"]',
  )) {
    r.checked = r.value === selecao.metrica;
  }
}

iniciarTema();
iniciarA11yNavegacao();
ligarVoltarTopo();
// Banner offline + SW: chunk/CSS próprios — fora do CSS/JS crítico do mapa.
void import("./offline-banner").then((m) => m.ligarOfflineBanner());

async function iniciar(): Promise<void> {
  const overlayMapa = ligarMapaCarregando(el("carregando"));
  overlayMapa.mostrar(TEXTO_CARREGANDO_DADOS);
  try {
    const dados = await carregarDados();
    // Dataset JSON-LD: temporalCoverage = competência real do meta.json.
    aplicarCompetenciaDataset(dados.meta.mes_referencia);
    montarRodape(dados);
    criarBusca(
      el("busca"),
      criarIndice(dados.municipios)
        .concat(criarIndiceLugares(dados.meta.ufs))
        .concat(criarIndiceExclusivos()),
      {
        carregarMais: () => carregarIndice().then(criarIndiceVeiculos),
        dicaAtalho: true,
        painelQuandoVazio: true,
        municipios: dados.municipios,
        frota: dados.frota,
      },
    );
    ligarCidadeAleatoria(dados.municipios);

    const tipos = ordenarTipos(dados.meta.tipos).filter((t) =>
      dados.frota.colunas.includes(t.coluna),
    );
    let selecao = lerSelecao(window.location.search, tipos);
    montarControles(tipos, selecao);

    const porTipo = new Map<string, Map<string, number>>();
    const valoresDoTipo = (coluna: string) => {
      let v = porTipo.get(coluna);
      if (!v) {
        v = valoresPorCodigo(dados.frota, coluna);
        porTipo.set(coluna, v);
      }
      return v;
    };

    /**
     * Malha GeoJSON só quando o mapa (ou a geolocalização) precisa —
     * `topojson-client` fica no chunk do mapa, fora do index inicial.
     */
    let malhaMunicipios: MunicipioFeature | null = null;
    let malhaPromise: Promise<MunicipioFeature> | null = null;
    const garantirMalha = (): Promise<MunicipioFeature> => {
      if (malhaMunicipios) return Promise.resolve(malhaMunicipios);
      if (!malhaPromise) {
        malhaPromise = import("./dados-geo").then((geo) => {
          malhaMunicipios = geo.municipiosGeoJSON(dados.topo);
          return malhaMunicipios;
        });
        malhaPromise.catch(() => {
          malhaPromise = null;
        });
      }
      return malhaPromise;
    };

    const dica = el("dica");
    const info = el("info");
    const area = el("mapa-area");
    const palcoMapa = area.querySelector<HTMLElement>(".mapa-palco");
    const toque = window.matchMedia("(hover: none)").matches;
    /** Cartão rápido: telas ≤768px ou toque (sem hover real). */
    const usarCartaoRapido = () => viewportCartaoMapaMobile();
    let htmlDica: string | null = null;
    let tamanhoDica: {
      largura: number;
      altura: number;
      areaLargura: number;
      areaAltura: number;
    } | null = null;
    let posicaoDicaCss: { esquerda: number; topo: number } | null = null;
    // Área do mapa (e a dica) mudam de tamanho sem necessariamente disparar resize
    // da janela (gaveta mobile, rotação, etc.): invalida o cache sem medir no mousemove.
    const invalidarTamanhoDica = () => {
      tamanhoDica = null;
      posicaoDicaCss = null;
    };
    window.addEventListener("resize", invalidarTamanhoDica);
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(invalidarTamanhoDica).observe(area);
    }
    const nMunicipios = Object.keys(dados.municipios).length;
    const codigosPorUf = criarIndiceCodigosPorUf(dados.municipios);
    let cartaoMapa: ControleCartaoMapaMobile | null = null;
    const codigoInfoAtual = () => cartaoMapa?.codigo() ?? null;

    let camadaAtual: Camada = camadaDoTipo(
      tipos,
      selecao.tipo,
      valoresDoTipo(selecao.tipo),
    );
    // ----- Linha do tempo (período) -----
    let periodo: Periodo = PERIODO_ATUAL;
    let mesesLT: string[] = [];
    let detalheTempo: DetalheTempo | null = null;
    const seriesLT = new Map<string, Promise<Map<string, (number | null)[]>>>();
    const linhaTempoDisponivel = () =>
      !selecao.veiculo &&
      !selecao.dimensao &&
      selecao.tipo in TIPOS_LINHA_TEMPO;

    const carregarSeriesLT = (slug: string) => {
      let p = seriesLT.get(slug);
      if (!p) {
        p = Promise.all([
          carregarTipoHistorico(slug),
          carregarLinhaTempoDados(),
        ]).then(([arq, lt]) => lt.decodificarTipo(arq));
        seriesLT.set(slug, p);
        p.catch(() => seriesLT.delete(slug));
      }
      return p;
    };

    const conteudoAtual = (codigo: string) =>
      conteudoMunicipio(
        dados,
        camadaAtual,
        valoresDoTipo("TOTAL"),
        codigo,
        toque,
        detalheTempo,
        selecao.metrica === "pct" || metricaPctAplicavel(selecao),
      );

    /** Monta os dados do cartão rápido a partir da seleção/camada atuais. */
    const dadosCartaoMunicipio = (codigo: string) => {
      const m = dados.municipios[codigo];
      if (!m) return null;
      const bruto = camadaAtual.base.get(codigo);
      const frotaTotal = valoresDoTipo("TOTAL").get(codigo);
      let nomeCamada = camadaAtual.nome;
      let tituloCamada = camadaAtual.titulo;
      const presetId = presetsMod?.presetAtivo({ selecao, periodo });
      const preset = presetId ? presetsMod?.presetPorId(presetId) : undefined;
      if (preset && presetId !== "frota-total") {
        nomeCamada = preset.rotulo
          .replace(" (% da frota)", "")
          .replace(" / 1.000 hab.", "");
        tituloCamada = nomeCamada;
      }
      const crescimento =
        periodo.modo === "crescimento"
          ? {
              rotulo: `Crescimento ${mesCurto(periodo.de)}→${mesCurto(
                mesesLT.length ? mesesLT[mesesLT.length - 1]! : dados.frota.mes,
              )}`,
              valorFormatado:
                bruto === undefined ? "sem dados" : formatarVariacaoPct(bruto),
            }
          : null;
      const { principal, complementares } = metricasDoCartao({
        codigo,
        nome: m.nome,
        uf: m.uf,
        populacao: m.populacao,
        anoPopulacao: dados.meta.populacao.ano,
        nomeCamada,
        tituloCamada,
        metrica: selecao.metrica,
        valorCamada: bruto,
        frotaTotal,
        crescimento,
      });
      // Mini barra de composição: só na seleção (clique/busca), nunca no hover.
      const linhaFrota = dados.frota.municipios[codigo];
      const iTotal = dados.frota.colunas.indexOf("TOTAL");
      const totalComposicao =
        linhaFrota && iTotal >= 0 && typeof linhaFrota[iTotal] === "number"
          ? linhaFrota[iTotal]!
          : frotaTotal;
      const valoresComposicao = linhaFrota
        ? valoresPorTipoDeLinha(dados.frota.colunas, linhaFrota)
        : undefined;
      return {
        codigo,
        nome: m.nome,
        uf: m.uf,
        regiao: regiaoDoMunicipio(m.uf),
        anoPopulacao: dados.meta.populacao.ano,
        populacao: m.populacao,
        principal,
        complementares,
        valoresComposicao,
        totalComposicao,
      };
    };

    /** Abre ou atualiza o cartão rápido do município. */
    const preencherPainelMunicipio = (codigo: string) => {
      const payload = dadosCartaoMunicipio(codigo);
      if (!payload || !cartaoMapa) return;
      cartaoMapa.mostrar(payload);
    };

    const periodoEhAtual = () => periodo.modo === "atual";

    /** Garante que "% da frota" só fique ativa quando faz sentido. */
    const ajustarMetrica = (): boolean => {
      let metrica = metricaOuPadrao(selecao);
      if (
        metrica === "pct" &&
        !periodoEhAtual() &&
        !selecao.veiculo &&
        !selecao.dimensao
      ) {
        metrica = "por1000";
      }
      if (metrica === selecao.metrica) return false;
      selecao = { ...selecao, metrica };
      return true;
    };

    const pinturaInicial = obterPinturaIndicador(
      {
        base: chaveBaseCamada({ tipo: selecao.tipo }),
        metrica: selecao.metrica,
        classes: CLASSES,
      },
      valoresDoTipo(selecao.tipo),
      dados.municipios,
      valoresDoTipo("TOTAL"),
    );

    // Presets / filtros mobile: carregados sob demanda (não entram no index-*.js).
    let presetsMod: typeof import("./presets-mapa") | null = null;
    let sincronizarPresets = (): void => {};
    type FiltrosMapaApi = {
      fechar: () => void;
      aberta: () => boolean;
      atualizarResumo: (estado: {
        selecao: Selecao;
        periodo: Periodo;
        foco: Foco | null;
      }) => void;
      sincronizarViewport: () => void;
    };
    let filtrosMapaMobile: FiltrosMapaApi = {
      fechar: () => {},
      aberta: () => false,
      atualizarResumo: () => {},
      sincronizarViewport: () => {},
    };

    /** Resetar visão (Brasil) via controles/atalho 0 — preenchido após definirFoco. */
    let resetarVisaoBrasil = () => {};

    // O MapLibre só é baixado quando o mapa aparece (ver garantirMapa).
    const mapaPreguicoso = criarMapaPreguicoso(() => ({
      container: el("mapa"),
      topo: dados.topo,
      cor: pinturaInicial.cor,
      aoResetarBrasil: () => resetarVisaoBrasil(),
      aoApontar: (codigo, x, y) => {
        if (toque) return;
        if (codigo === null) {
          dica.hidden = true;
          posicaoDicaCss = null;
          return;
        }
        // Só troca o conteúdo (e remede a dica) quando o HTML muda; dentro do mesmo
        // município o innerHTML repetido invalidava o layout a cada movimento.
        const html = conteudoAtual(codigo);
        if (html !== htmlDica) {
          dica.innerHTML = html;
          htmlDica = html;
          tamanhoDica = null;
          posicaoDicaCss = null;
        }
        dica.hidden = false;
        tamanhoDica ??= {
          largura: dica.offsetWidth,
          altura: dica.offsetHeight,
          areaLargura: area.clientWidth,
          areaAltura: area.clientHeight,
        };
        const { esquerda, topo } = posicaoDica(
          x,
          y,
          tamanhoDica.largura,
          tamanhoDica.altura,
          tamanhoDica.areaLargura,
          tamanhoDica.areaAltura,
        );
        // Evita writes de style quando o cursor só se move dentro da mesma célula.
        if (
          posicaoDicaCss &&
          posicaoDicaCss.esquerda === esquerda &&
          posicaoDicaCss.topo === topo
        ) {
          return;
        }
        posicaoDicaCss = { esquerda, topo };
        dica.style.left = `${esquerda}px`;
        dica.style.top = `${topo}px`;
      },
      aoTocar: (codigo) => {
        // Desktop com hover: clique abre a ficha. Mobile / tela estreita: cartão rápido.
        if (!usarCartaoRapido()) {
          if (codigo !== null && dados.municipios[codigo]) {
            window.location.hash = hashMunicipio(
              codigo,
              dados.municipios[codigo]?.nome,
            );
          }
          return;
        }
        if (codigo === null || !dados.municipios[codigo]) {
          cartaoMapa?.fechar();
          return;
        }
        preencherPainelMunicipio(codigo);
      },
    }));
    const mapa = mapaPreguicoso.controle;

    cartaoMapa = ligarCartaoMapaMobile({
      raiz: info,
      palco: palcoMapa,
      // Escape fica a cargo de atalhos.ts (prioridade ajuda → busca → filtros → info).
      escutarEscape: false,
      destacar: (codigo) => {
        mapa.destacar(codigo);
      },
    });

    // ----- Recorte geográfico (município, estado ou região em foco) -----
    const contextoUrl = {
      tipos,
      municipios: dados.municipios,
      ufs: dados.meta.ufs,
    };
    /** Query na chegada (antes de restaurar memória) — decide o banner de boas-vindas. */
    const buscaNaChegada = window.location.search;
    let foco: Foco | null = lerFoco(
      window.location.search,
      dados.municipios,
      dados.meta.ufs,
    );
    const selRecorte = el<HTMLSelectElement>("recorte");
    selRecorte.innerHTML = opcoesSeletor(dados.meta.ufs);
    const avisoFoco = el("foco-mapa");
    const resumoMapaEl = el("resumo-mapa");
    const onboardingMapaEl = el("onboarding-mapa");
    const linkVerRanking = el<HTMLAnchorElement>("ver-ranking");
    const semAnimacao = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    /** Atualiza o atalho "Ver ranking" com os filtros/foco atuais do mapa. */
    const sincronizarVerRanking = () => {
      linkVerRanking.href = hashRankingDoMapa(
        selecao,
        periodo,
        foco,
        dados.municipios,
      );
    };

    /** Pílula com o que o mapa mostra + atalho para #/pesquisa. */
    const sincronizarResumoContextual = () => {
      const assunto =
        selecao.tipo === "TOTAL" && !selecao.veiculo && !selecao.dimensao
          ? "Frota total"
          : camadaAtual.titulo;
      const lugar = foco
        ? descreverFoco(foco, dados.municipios, dados.meta.ufs).rotulo
        : "Brasil";
      const texto = textoResumoContextual({
        assunto,
        metrica: selecao.metrica,
        lugar,
        crescimento: periodo.modo === "crescimento",
      });
      atualizarResumoMapa(
        resumoMapaEl,
        texto,
        hashPesquisaDoMapa(selecao, foco),
      );
    };

    el("legenda").addEventListener("click", (ev) => {
      const botao = (ev.target as Element | null)?.closest?.(".legenda-toggle");
      if (!botao || !(botao instanceof HTMLElement)) return;
      alternarEstadoLegenda(el("legenda"));
    });

    let sincronizarZoomRegiao = () => {};

    const sincronizarFocoUI = () => {
      const temp = selRecorte.querySelector("option[data-municipio]");
      if (temp) temp.remove();
      if (foco?.tipo === "municipio") {
        const o = document.createElement("option");
        o.dataset.municipio = "";
        o.value = `municipio:${foco.codigo}`;
        o.textContent = descreverFoco(
          foco,
          dados.municipios,
          dados.meta.ufs,
        ).rotulo;
        selRecorte.insertBefore(o, selRecorte.firstChild);
        selRecorte.value = o.value;
      } else selRecorte.value = valorSeletor(foco);
      sincronizarZoomRegiao();
      if (!foco) {
        avisoFoco.hidden = true;
        avisoFoco.innerHTML = "";
        return;
      }
      const d = descreverFoco(foco, dados.municipios, dados.meta.ufs);
      const resumo = formatarResumoFoco(resumoFoco(foco, dados), foco);
      avisoFoco.innerHTML =
        `<span class="foco-mapa-texto">` +
        `<strong>${escapar(d.rotulo)}</strong>` +
        `<span class="foco-mapa-resumo">${escapar(resumo)}</span>` +
        `</span>` +
        `<span class="foco-mapa-acoes">` +
        `<a href="${escapar(d.pagina)}">${escapar(d.abrir)}</a> · ` +
        `<button type="button" class="foco-brasil">Ver Brasil todo</button>` +
        `<button type="button" class="foco-fechar" aria-label="Ver Brasil todo" title="Ver Brasil todo">×</button>` +
        `</span>`;
      avisoFoco.hidden = false;
      for (const b of avisoFoco.querySelectorAll("button"))
        b.addEventListener("click", () => definirFoco(null, true));
    };

    // Pílulas de zoom rápido (Brasil + 5 regiões): sincronizam com ?regiao=.
    const zoomRegiaoUi = montarZoomRegiaoUi(
      el("mapa-zoom-regiao"),
      () => ativoZoomDoFoco(foco),
      (id) => definirFoco(focoDoZoomRegiao(id), true),
    );
    sincronizarZoomRegiao = () => zoomRegiaoUi.sincronizarAtivo();

    /** Enquadra e destaca o foco atual (sem mexer na URL). */
    const mostrarFoco = (animar: boolean) => {
      const malha = malhaMunicipios;
      if (!malha) {
        void garantirMalha().then(() => mostrarFoco(animar));
        return;
      }
      mapa.enquadrar(
        caixaDoFoco(malha, foco, dados.municipios),
        foco ? zoomMaximoDoFoco(foco) : 22,
        animar && !semAnimacao,
      );
      if (!foco) mapa.destacarFoco(null);
      else if (foco.tipo === "municipio")
        mapa.destacarFoco({ municipio: foco.codigo });
      else {
        mapa.destacarFoco({
          codigos: codigosDoFoco(foco, dados.municipios, codigosPorUf),
        });
      }
      sincronizarFocoUI();
      sincronizarVerRanking();
    };

    /** Grava o estado inteiro do mapa na URL (sem criar entrada no histórico). */
    const escreverUrlMapa = () => {
      const busca = escreverEstadoMapa(
        {
          selecao,
          periodo: linhaTempoDisponivel() ? periodo : PERIODO_ATUAL,
          foco,
        },
        window.location.search,
      );
      if (!rotaEhMapa()) {
        // Numa página por hash, a URL fica sem os parâmetros do mapa; eles voltam ao voltar ao mapa.
        guardarBuscaMapa(busca);
        return;
      }
      trocarBusca(busca);
      guardarBuscaMapa(busca);
    };

    const trocarBusca = (busca: string) => {
      const atual =
        window.location.search === "?" ? "" : window.location.search;
      if (busca === atual) return;
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${busca}${window.location.hash}`,
      );
    };

    const rotaEhMapa = () =>
      lerRota(window.location.hash, (c) => c in dados.municipios).pagina ===
      "mapa";

    function definirFoco(novo: Foco | null, atualizarUrl: boolean): void {
      const mudou = !mesmoFoco(novo, foco);
      foco = novo;
      if (atualizarUrl) escreverUrlMapa();
      if (mudou) mostrarFoco(true);
      else sincronizarFocoUI();
    }
    // Botão/tecla 0: limpa o recorte se houver; senão só reenquadra o Brasil.
    resetarVisaoBrasil = () => {
      if (foco !== null) definirFoco(null, true);
      else mapa.enquadrar(null, 22, !semAnimacao);
    };

    selRecorte.addEventListener("change", () => {
      if (selRecorte.value.startsWith("municipio:")) return;
      definirFoco(focoDoSeletor(selRecorte.value), true);
    });

    const filtroAtivo = el("filtro-ativo");
    const limparFiltro = () => {
      selecao = {
        ...selecao,
        veiculo: null,
        dimensao: null,
        metrica: selecao.metrica === "pct" ? "total" : selecao.metrica,
      };
      selecao = { ...selecao, metrica: metricaOuPadrao(selecao) };
      montarControles(tipos, selecao, periodoEhAtual());
      sincronizarMaisFiltros();
      void aplicar(true);
    };
    const mostrarFiltro = () => {
      if (selecao.dimensao && camadaAtual.participacao) {
        filtroAtivo.hidden = false;
        filtroAtivo.innerHTML =
          `Mostrando <strong>${escapar(camadaAtual.nome)}</strong> · ` +
          `<button type="button" class="filtro-limpar">Limpar filtro</button>`;
        filtroAtivo
          .querySelector("button")!
          .addEventListener("click", limparFiltro);
        return;
      }
      if (!selecao.veiculo || !camadaAtual.pagina) {
        filtroAtivo.hidden = true;
        filtroAtivo.innerHTML = "";
        return;
      }
      filtroAtivo.hidden = false;
      filtroAtivo.innerHTML =
        `Mostrando <strong>${escapar(camadaAtual.nome)}</strong> · ` +
        `<a href="${camadaAtual.pagina}">ver página</a> · ` +
        `<button type="button" class="filtro-limpar">Limpar filtro</button>`;
      filtroAtivo
        .querySelector("button")!
        .addEventListener("click", limparFiltro);
    };

    let seq = 0;
    const aplicar = async (atualizarUrl: boolean) => {
      const n = ++seq;
      if (selecao.dimensao) {
        filtroAtivo.hidden = false;
        filtroAtivo.textContent = "Carregando filtro…";
        let c: Camada | null = null;
        try {
          c = await carregarCamadaDimensao(dados, selecao.dimensao);
        } catch (e) {
          console.error(e);
        }
        if (n !== seq) return;
        if (c) camadaAtual = c;
        else {
          selecao = {
            ...selecao,
            dimensao: null,
            metrica: selecao.metrica === "pct" ? "total" : selecao.metrica,
          };
          montarControles(tipos, selecao, periodoEhAtual());
          atualizarUrl = true;
          camadaAtual = camadaDoTipo(
            tipos,
            selecao.tipo,
            valoresDoTipo(selecao.tipo),
          );
        }
        sincronizarMaisFiltros();
      } else if (selecao.veiculo) {
        filtroAtivo.hidden = false;
        filtroAtivo.textContent = "Carregando marca/modelo…";
        let c: Camada | null = null;
        try {
          c = await carregarCamadaVeiculo(dados, selecao.veiculo);
        } catch (e) {
          console.error(e);
        }
        if (n !== seq) return;
        if (c) camadaAtual = c;
        else {
          selecao = {
            ...selecao,
            veiculo: null,
            metrica: selecao.metrica === "pct" ? "total" : selecao.metrica,
          };
          montarControles(tipos, selecao, periodoEhAtual());
          atualizarUrl = true;
          camadaAtual = camadaDoTipo(
            tipos,
            selecao.tipo,
            valoresDoTipo(selecao.tipo),
          );
        }
      } else {
        camadaAtual = camadaDoTipo(
          tipos,
          selecao.tipo,
          valoresDoTipo(selecao.tipo),
        );
      }
      // Linha do tempo: troca a base pelo recorte escolhido, carregando só quando precisa.
      detalheTempo = null;
      let camadaPintada = camadaAtual;
      let crescimentoAtivo = false;
      if (periodo.modo !== "atual" && linhaTempoDisponivel()) {
        try {
          if (mesesLT.length === 0)
            mesesLT = (await carregarMetaHistorico()).meses;
          const [series, lt] = await Promise.all([
            carregarSeriesLT(TIPOS_LINHA_TEMPO[selecao.tipo]!),
            carregarLinhaTempoDados(),
          ]);
          if (n !== seq) return;
          const ult = mesesLT.length - 1;
          if (periodo.modo === "mes") {
            camadaPintada = {
              ...camadaAtual,
              base: lt.valoresNoRecorte(series, mesesLT.indexOf(periodo.mes)),
            };
          } else {
            camadaPintada = {
              ...camadaAtual,
              base: lt.crescimento(series, mesesLT.indexOf(periodo.de), ult),
            };
            crescimentoAtivo = true;
          }
          detalheTempo = { periodo, meses: mesesLT, series };
        } catch (e) {
          console.error(e);
          if (n !== seq) return;
          periodo = PERIODO_ATUAL;
        }
      }
      camadaAtual = camadaPintada;
      if (ajustarMetrica()) {
        montarControles(tipos, selecao, periodoEhAtual());
        atualizarUrl = true;
      } else {
        montarControles(tipos, selecao, periodoEhAtual());
      }
      sincronizarLinhaTempo();

      if (crescimentoAtivo && periodo.modo === "crescimento") {
        const valores = camadaAtual.base;
        const lista = [...valores.values()];
        const limites = LIMITES_CRESCIMENTO;
        const cores = CORES_DIVERGENTE;
        mapa.definirValores(valores);
        mapa.definirCor(expressaoCorComNegativos("valor", limites, cores));
        const ultimo = mesesLT[mesesLT.length - 1]!;
        montarLegendaCrescimento(
          lista,
          `${camadaAtual.titulo}: crescimento (%)`,
          `${mesCurto(periodo.de)} → ${mesCurto(ultimo)}`,
          valores.size < nMunicipios,
        );
      } else {
        const periodoChave =
          periodo.modo === "mes" ? `mes:${periodo.mes}` : "atual";
        const pintura = obterPinturaIndicador(
          {
            base: chaveBaseCamada({
              tipo: selecao.tipo,
              dimensao: selecao.dimensao,
              veiculo: selecao.veiculo,
              periodo: periodoChave,
            }),
            metrica: selecao.metrica,
            classes: CLASSES,
          },
          camadaAtual.base,
          dados.municipios,
          valoresDoTipo("TOTAL"),
        );
        const lista = [...pintura.valores.values()];
        mapa.definirValores(pintura.valores);
        mapa.definirCor(pintura.cor);
        const historico = periodo.modo === "mes" && detalheTempo !== null;
        montarLegenda(
          lista,
          pintura.limites,
          pintura.cores,
          tituloDaLegenda(camadaAtual, selecao.metrica),
          selecao.metrica,
          historico && periodo.modo === "mes" ? periodo.mes : dados.frota.mes,
          historico && periodo.modo === "mes"
            ? {
                nota: formatarMes(periodo.mes),
                semDados: pintura.valores.size < nMunicipios,
              }
            : {},
        );
      }
      if (cartaoMapa?.aberto()) {
        const aberto = cartaoMapa.codigo();
        if (aberto) preencherPainelMunicipio(aberto);
      }
      dica.hidden = true;
      mostrarFiltro();
      sincronizarPresets();
      sincronizarVerRanking();
      sincronizarResumoContextual();
      sincronizarResumoFiltrosMobile();
      if (atualizarUrl) escreverUrlMapa();
    };

    // ----- Salvar / Copiar imagem do mapa (PNG) -----
    const botaoImagem = el<HTMLButtonElement>("salvar-imagem");
    const botaoCopiarImagem = el<HTMLButtonElement>("copiar-imagem");
    const textoImagem = botaoImagem.querySelector<HTMLElement>(
      ".salvar-imagem-texto",
    )!;
    const textoCopiarImagem = botaoCopiarImagem.querySelector<HTMLElement>(
      ".copiar-imagem-texto",
    )!;
    const statusImagem = el("salvar-imagem-status");
    const TEXTO_SALVAR_IMAGEM = "Salvar imagem";
    const TEXTO_COPIAR_IMAGEM = "Copiar imagem";
    const TEXTO_IMAGEM_COPIADA_MAPA = "Imagem copiada";
    const TEXTO_IMAGEM_BAIXADA_MAPA = "Imagem baixada";
    const TEMPO_FEEDBACK_IMAGEM_MS = 1800;
    let exportando = false;

    const montarCanvasMapaPng = async () => {
      await mapaPreguicoso.carregar();
      const exportar = await import("./exportar-mapa-png");
      const capturado = await mapa.capturarImagem();
      if (exportar.imagemVazia(capturado))
        throw new Error("O mapa capturado está vazio");
      const legenda = exportar.lerLegenda(el("legenda"));
      const escopo = exportar.lerEscopo(avisoFoco);
      const tema =
        document.documentElement.getAttribute("data-tema") === "escuro"
          ? "escuro"
          : "claro";
      const areaMapa = el("mapa");
      const canvas = exportar.comporImagemMapa({
        mapa: capturado,
        larguraCss: areaMapa.clientWidth || capturado.width,
        alturaCss: areaMapa.clientHeight || capturado.height,
        titulo: legenda.titulo,
        subtitulo: exportar.montarSubtitulo(escopo, legenda.nota),
        legenda: legenda.itens,
        fonte: exportar.textoFonte(formatarMes(dados.frota.mes)),
        tema,
      });
      const nome = exportar.nomeArquivoPng(
        legenda.titulo,
        escopo,
        legenda.nota,
      );
      return { exportar, canvas, nome };
    };

    botaoImagem.addEventListener("click", async () => {
      if (exportando) return;
      exportando = true;
      botaoImagem.disabled = true;
      botaoCopiarImagem.disabled = true;
      botaoImagem.setAttribute("aria-busy", "true");
      textoImagem.textContent = "Gerando…";
      statusImagem.textContent = "Gerando imagem do mapa…";
      try {
        const { exportar, canvas, nome } = await montarCanvasMapaPng();
        const blob = await exportar.canvasParaBlob(canvas);
        exportar.baixarBlob(blob, nome);
        statusImagem.textContent = "Imagem do mapa salva.";
      } catch (e) {
        console.error(e);
        textoImagem.textContent = "Erro ao salvar";
        statusImagem.textContent = "Não foi possível salvar a imagem do mapa.";
        await new Promise((r) => setTimeout(r, 2500));
      } finally {
        exportando = false;
        botaoImagem.disabled = false;
        botaoCopiarImagem.disabled = false;
        botaoImagem.removeAttribute("aria-busy");
        textoImagem.textContent = TEXTO_SALVAR_IMAGEM;
      }
    });

    botaoCopiarImagem.addEventListener("click", async () => {
      if (exportando) return;
      exportando = true;
      botaoImagem.disabled = true;
      botaoCopiarImagem.disabled = true;
      botaoCopiarImagem.setAttribute("aria-busy", "true");
      textoCopiarImagem.textContent = "Gerando…";
      statusImagem.textContent = "Gerando imagem do mapa…";
      try {
        const { canvas, nome } = await montarCanvasMapaPng();
        const clipboard = await import("./cartao-clipboard");
        const resultado = await clipboard.copiarCanvasPngOuBaixar(canvas, nome);
        textoCopiarImagem.textContent =
          resultado === "copiado"
            ? TEXTO_IMAGEM_COPIADA_MAPA
            : TEXTO_IMAGEM_BAIXADA_MAPA;
        statusImagem.textContent =
          resultado === "copiado"
            ? "Imagem do mapa copiada."
            : "Imagem do mapa baixada.";
        await new Promise((r) => setTimeout(r, TEMPO_FEEDBACK_IMAGEM_MS));
      } catch (e) {
        console.error(e);
        textoCopiarImagem.textContent = "Erro ao copiar";
        statusImagem.textContent = "Não foi possível copiar a imagem do mapa.";
        await new Promise((r) => setTimeout(r, 2500));
      } finally {
        exportando = false;
        botaoImagem.disabled = false;
        botaoCopiarImagem.disabled = false;
        botaoCopiarImagem.removeAttribute("aria-busy");
        textoCopiarImagem.textContent = TEXTO_COPIAR_IMAGEM;
      }
    });

    // ----- Minha cidade (geolocalização + Haversine só no cliente, sob clique) -----
    const areaMinhaCidade = el("minha-cidade-area");
    const botaoMinhaCidade = el<HTMLButtonElement>("minha-cidade");
    const statusMinhaCidade = el("minha-cidade-status");
    let localizandoCidade = false;

    const abrirPainelMunicipio = (codigo: string) => {
      if (!dados.municipios[codigo]) return;
      preencherPainelMunicipio(codigo);
    };

    /** Sorteia um município, foca no mapa e abre o painel (igual à busca / Minha cidade). */
    const irParaCidadeAleatoria = () => {
      if (!rotaEhMapa()) return;
      const lista = Object.entries(dados.municipios).map(([codigo, m]) => ({
        codigo,
        nome: m.nome,
      }));
      const excluir = codigoExcluirSorteioMapa({
        codigoInfo: codigoInfoAtual(),
        infoVisivel: !!cartaoMapa?.aberto(),
        focoMunicipio: foco?.tipo === "municipio" ? foco.codigo : null,
      });
      const sorteado = sortearMunicipioAleatorio(lista, excluir);
      if (!sorteado) return;
      definirFoco({ tipo: "municipio", codigo: sorteado.codigo }, true);
      abrirPainelMunicipio(sorteado.codigo);
    };

    el<HTMLButtonElement>("cidade-aleatoria-mapa").addEventListener(
      "click",
      irParaCidadeAleatoria,
    );

    // Só revela o botão se a API existir — nunca pede permissão nem carrega o
    // módulo de geolocalização no boot (import sob demanda no clique).
    if ("geolocation" in navigator) {
      areaMinhaCidade.hidden = false;
      botaoMinhaCidade.addEventListener("click", () => {
        if (localizandoCidade) return;
        localizandoCidade = true;
        botaoMinhaCidade.disabled = true;
        botaoMinhaCidade.setAttribute("aria-busy", "true");
        botaoMinhaCidade.textContent = "Localizando…";
        statusMinhaCidade.textContent = "";

        void Promise.all([import("./minha-cidade"), garantirMalha()])
          .then(async ([mod, malha]) => {
            const r = await mod.localizarMinhaCidade(malha);
            localizandoCidade = false;
            mod.definirEstadoBotaoLocalizando(botaoMinhaCidade, false);
            if (!r.ok) {
              mod.avisarMinhaCidade(mod.mensagemFalha(r.motivo));
              return;
            }
            if (!dados.municipios[r.codigo]) {
              mod.avisarMinhaCidade(mod.MSG_FALHA_MALHA);
              return;
            }
            mod.avisarMinhaCidade(
              mod.mensagemLocalizado(r.codigo, dados.municipios),
            );
            definirFoco({ tipo: "municipio", codigo: r.codigo }, true);
            abrirPainelMunicipio(r.codigo);
          })
          .catch(() => {
            localizandoCidade = false;
            botaoMinhaCidade.disabled = false;
            botaoMinhaCidade.removeAttribute("aria-busy");
            botaoMinhaCidade.textContent = "Minha cidade";
            statusMinhaCidade.textContent =
              "Não foi possível localizar o município.";
            window.setTimeout(() => {
              if (
                statusMinhaCidade.textContent ===
                "Não foi possível localizar o município."
              ) {
                statusMinhaCidade.textContent = "";
              }
            }, 2800);
          });
      });
    }

    criarBusca(el("filtro-veiculo"), [], {
      id: "filtro-veiculo-campo",
      rotulo: "Filtrar por marca ou modelo",
      carregarMais: () => carregarIndice().then(criarIndiceVeiculos),
      aoEscolher: (item) => {
        const r = lerRota(item.hash);
        if (r.pagina === "marca")
          selecao = {
            ...selecao,
            veiculo: { marca: r.marca, modelo: null },
            dimensao: null,
          };
        else if (r.pagina === "modelo")
          selecao = {
            ...selecao,
            veiculo: { marca: r.marca, modelo: r.modelo },
            dimensao: null,
          };
        else return;
        montarControles(tipos, selecao, periodoEhAtual());
        void aplicar(true);
      },
    });

    // ----- Mais filtros (dimensões) -----
    const maisFiltros = el<HTMLDetailsElement>("mais-filtros");
    const selDim = el<HTMLSelectElement>("dimensao");
    const selValor = el<HTMLSelectElement>("dimensao-valor");
    let metaDim: MetaDim | null = null;
    let metaDimPromise: Promise<void> | null = null;

    const prepararMaisFiltros = () => {
      if (!metaDimPromise) {
        metaDimPromise = carregarMetaDim().then((m) => {
          metaDim = m;
          selDim.innerHTML =
            `<option value="">Escolha…</option>` +
            DIMENSOES_MAPA.filter((d) => m.dimensoes[d])
              .map(
                (d) =>
                  `<option value="${d}">${escapar(m.dimensoes[d]!.nome)}</option>`,
              )
              .join("");
          sincronizarMaisFiltros();
        });
        metaDimPromise.catch(() => {
          metaDimPromise = null;
        });
      }
      return metaDimPromise;
    };

    const preencherValores = (dim: string, valor: string | null) => {
      const cats = metaDim?.dimensoes[dim]?.categorias ?? [];
      selValor.disabled = !dim;
      selValor.innerHTML =
        `<option value="">Escolha…</option>` +
        cats
          .filter((c) => !(dim === "restricao" && c.slug === "sem-restricao"))
          .map(
            (c) =>
              `<option value="${escapar(c.slug)}">${escapar(c.rotulo)}</option>`,
          )
          .join("");
      selValor.value = valor ?? "";
    };

    /** Deixa os selects de acordo com a seleção atual. */
    function sincronizarMaisFiltros(): void {
      const d = selecao.dimensao ?? null;
      maisFiltros.classList.toggle("ativo", d !== null);
      if (!metaDim) {
        if (d) void prepararMaisFiltros();
        return;
      }
      selDim.value = d?.dim ?? "";
      preencherValores(d?.dim ?? selDim.value, d?.valor ?? null);
      if (!d && !selDim.value) preencherValores("", null);
    }

    maisFiltros.addEventListener("toggle", () => {
      if (maisFiltros.open) void prepararMaisFiltros();
    });
    selDim.addEventListener("change", () => {
      preencherValores(selDim.value, null);
    });
    selValor.addEventListener("change", () => {
      if (!selDim.value || !selValor.value) return;
      selecao = {
        ...selecao,
        tipo: "TOTAL",
        veiculo: null,
        dimensao: { dim: selDim.value, valor: selValor.value },
      };
      maisFiltros.open = false;
      montarControles(tipos, selecao, periodoEhAtual());
      void aplicar(true);
    });
    document.addEventListener("click", (e) => {
      if (maisFiltros.open && !maisFiltros.contains(e.target as Node))
        maisFiltros.open = false;
    });
    sincronizarMaisFiltros();

    // ----- Presets rápidos (chunk sob demanda) -----
    const presetsEl = el("presets-mapa");
    const sincronizarResumoFiltrosMobile = () => {
      filtrosMapaMobile.atualizarResumo({ selecao, periodo, foco });
    };
    void Promise.all([
      import("./presets-mapa"),
      import("./presets-mapa-ui"),
      import("./filtros-mapa-mobile"),
    ]).then(([presets, presetsUiMod, filtrosMod]) => {
      presetsMod = presets;
      const presetsUi = presetsUiMod.montarPresetsMapaUi(presetsEl, () =>
        presets.presetAtivo({ selecao, periodo }),
      );
      sincronizarPresets = () => presetsUi.sincronizarAtivo();
      sincronizarPresets();

      filtrosMapaMobile = filtrosMod.ligarFiltrosMapaMobile({
        dialog: el(
          "filtros-mapa-painel",
        ) as unknown as import("./filtros-mapa-mobile").DialogoFiltrosMapa,
        botaoAbrir: el<HTMLButtonElement>("filtros-mapa-abrir"),
        botaoFechar: el<HTMLButtonElement>("filtros-mapa-fechar"),
        badge: el("filtros-mapa-badge"),
        resumo: el<HTMLParagraphElement>("filtros-mapa-resumo"),
        // Abrir a gaveta fecha o cartão rápido (evita sobreposição no mobile).
        aoAbrir: () => cartaoMapa?.fechar(),
      });
      sincronizarResumoFiltrosMobile();
      try {
        window
          .matchMedia(QUERY_FILTROS_MOBILE)
          .addEventListener("change", () => {
            filtrosMapaMobile.sincronizarViewport();
          });
      } catch {
        /* Sem matchMedia: a gaveta só abre sob demanda no clique. */
      }
    });

    // ----- Controles da linha do tempo -----
    const ltCaixa = el<HTMLDetailsElement>("linha-tempo");
    const ltPlay = el<HTMLButtonElement>("lt-play");
    const ltSlider = el<HTMLInputElement>("lt-slider");
    const ltRotulo = el<HTMLOutputElement>("lt-rotulo");
    const ltCresc = el<HTMLInputElement>("lt-crescimento");
    let ltAnimacao: number | null = null;
    let metaLT: Promise<string[]> | null = null;

    /** Carrega a lista de recortes (historico/meta.json) uma vez e prepara o slider. */
    const prepararLinhaTempo = () => {
      if (!metaLT) {
        metaLT = carregarMetaHistorico().then((m) => {
          mesesLT = m.meses;
          ltSlider.max = String(Math.max(0, mesesLT.length - 1));
          return mesesLT;
        });
        metaLT.catch(() => {
          metaLT = null;
        });
      }
      return metaLT;
    };

    function sincronizarLinhaTempo(): void {
      const disp = linhaTempoDisponivel();
      ltCaixa.hidden = !disp;
      if (!disp) {
        pararAnimacao();
        return;
      }
      ltCaixa.classList.toggle("ativo", periodo.modo !== "atual");
      if (mesesLT.length === 0) {
        if (periodo.modo !== "atual" || ltCaixa.open)
          void prepararLinhaTempo().then(sincronizarLinhaTempo, () => {});
        return;
      }
      const ultimo = mesesLT.length - 1;
      const idx =
        periodo.modo === "mes"
          ? mesesLT.indexOf(periodo.mes)
          : periodo.modo === "crescimento"
            ? mesesLT.indexOf(periodo.de)
            : ultimo;
      ltSlider.value = String(Math.max(0, idx));
      ltCresc.checked = periodo.modo === "crescimento";
      ltSlider.disabled = periodo.modo === "crescimento";
      ltPlay.disabled = periodo.modo === "crescimento";
      ltRotulo.textContent =
        periodo.modo === "crescimento"
          ? `${mesCurto(periodo.de)} → ${mesCurto(mesesLT[ultimo]!)}`
          : mesCurto(mesesLT[Math.max(0, idx)]!);
      const cresc = ltCaixa.querySelector(".lt-crescimento-opcao");
      if (cresc)
        cresc.lastChild!.textContent = ` Crescimento ${mesesLT[0]!.slice(0, 4)} → ${mesesLT[ultimo]!.slice(0, 4)}`;
    }

    function pararAnimacao(): void {
      if (ltAnimacao !== null) {
        window.clearInterval(ltAnimacao);
        ltAnimacao = null;
      }
      ltPlay.textContent = "▶";
      ltPlay.setAttribute("aria-label", "Animar ano a ano");
    }

    presetsEl.addEventListener("click", (ev) => {
      const btn = (ev.target as Element | null)?.closest?.<HTMLButtonElement>(
        "[data-preset]",
      );
      if (!btn?.dataset.preset) return;
      const aplicarPreset = (preset: {
        selecao: Selecao;
        periodo: Periodo;
      }) => {
        pararAnimacao();
        selecao = {
          tipo: preset.selecao.tipo,
          metrica: preset.selecao.metrica,
          veiculo: null,
          dimensao: preset.selecao.dimensao ?? null,
        };
        periodo = preset.periodo;
        if (periodo.modo !== "atual") ltCaixa.open = true;
        montarControles(tipos, selecao, periodoEhAtual());
        sincronizarMaisFiltros();
        sincronizarPresets();
        if (periodo.modo !== "atual" && linhaTempoDisponivel()) {
          void prepararLinhaTempo().then(
            () => void aplicar(true),
            () => void aplicar(true),
          );
        } else void aplicar(true);
      };
      const id = btn.dataset.preset;
      if (presetsMod) {
        const preset = presetsMod.presetPorId(id);
        if (!preset) return;
        aplicarPreset(preset);
        return;
      }
      void import("./presets-mapa").then((m) => {
        presetsMod = m;
        const preset = m.presetPorId(id);
        if (preset) aplicarPreset(preset);
      });
    });

    const definirPeriodo = (p: Periodo) => {
      if (mesmoPeriodo(p, periodo)) return;
      periodo = p;
      void aplicar(true);
    };

    ltCaixa.addEventListener("toggle", () => {
      if (ltCaixa.open && linhaTempoDisponivel())
        void prepararLinhaTempo().then(sincronizarLinhaTempo, () => {});
      if (!ltCaixa.open) pararAnimacao();
    });

    ltSlider.addEventListener("input", () => {
      pararAnimacao();
      const i = Number(ltSlider.value);
      const mes = mesesLT[i];
      if (!mes) return;
      definirPeriodo(
        i === mesesLT.length - 1 ? PERIODO_ATUAL : { modo: "mes", mes },
      );
    });

    ltCresc.addEventListener("change", () => {
      pararAnimacao();
      const de = mesesLT[0];
      if (!de) return;
      definirPeriodo(
        ltCresc.checked ? { modo: "crescimento", de } : PERIODO_ATUAL,
      );
    });

    ltPlay.addEventListener("click", () => {
      if (ltAnimacao !== null) {
        pararAnimacao();
        return;
      }
      const passos = passosAnimacao(mesesLT);
      if (passos.length < 2) return;
      let k = 0;
      const mostrar = () => {
        const mes = passos[k]!;
        periodo =
          k === passos.length - 1 ? PERIODO_ATUAL : { modo: "mes", mes };
        void aplicar(true);
        if (k === passos.length - 1) {
          pararAnimacao();
          return;
        }
        k++;
      };
      ltPlay.textContent = "❚❚";
      ltPlay.setAttribute("aria-label", "Pausar animação");
      mostrar();
      ltAnimacao = window.setInterval(mostrar, 1100);
    });

    // Período vindo da URL: só carrega a série histórica se houver ?mes ou ?comparar.
    {
      const p = new URLSearchParams(window.location.search);
      if ((p.has("mes") || p.has("comparar")) && linhaTempoDisponivel()) {
        try {
          periodo = lerPeriodo(
            window.location.search,
            await prepararLinhaTempo(),
          );
          if (periodo.modo !== "atual") ltCaixa.open = true;
        } catch (e) {
          console.error(e);
        }
      }
    }
    // Link direto para o mapa: malha + MapLibre antes de esconder "Carregando dados…".
    if (
      lerRota(window.location.hash, (c) => c in dados.municipios).pagina ===
      "mapa"
    ) {
      await garantirMalha();
      await mapaPreguicoso.carregar();
    }
    await aplicar(false);
    // Deixa a URL canônica: sem parâmetros inválidos, repetidos ou padrão, na ordem fixa.
    {
      const canonica = canonicalizarBuscaMapa(
        window.location.search,
        contextoUrl,
        mesesLT.length ? mesesLT : linhaTempoDisponivel() ? null : [],
      );
      guardarBuscaMapa(canonica);
      if (rotaEhMapa()) trocarBusca(canonica);
    }
    // Enquadra o foco vindo da URL.
    if (foco) mostrarFoco(false);
    else sincronizarFocoUI();

    if (deveMostrarOnboarding(buscaNaChegada)) {
      void Promise.all([
        import("./onboarding-mapa-ui"),
        import("./regiao-estado"),
        import("./brasil-retrato"),
      ]).then(([ui, lugar, retrato]) => {
        const br = lugar.agregarLugar(dados, null);
        const autos = lugar.coluna(dados.frota, br, "AUTOMOVEL");
        const motos = retrato.COLUNAS_MOTOS_RETRATO.reduce(
          (s, c) => s + lugar.coluna(dados.frota, br, c),
          0,
        );
        const autosPorMil =
          br.populacao > 0 ? (autos / br.populacao) * 1000 : null;
        const frotaHero =
          br.total > 0 ? br.total : (dados.meta.senatran.total_nacional ?? 0);
        ui.montarOnboardingMapa({
          raiz: onboardingMapaEl,
          dados: {
            frotaTotal: formatarInteiro(frotaHero),
            kpis: [
              { rotulo: "Automóveis", valor: formatarInteiro(autos) },
              { rotulo: "Motos", valor: formatarInteiro(motos) },
              {
                rotulo: "Autos / 1.000 hab.",
                valor: autosPorMil !== null ? formatarPorMil(autosPorMil) : "—",
              },
            ],
          },
          abrirBusca: () => {
            const botao = document.querySelector<HTMLElement>(
              "[data-busca-global]",
            );
            if (botao) {
              botao.click();
              return;
            }
            const campo = document.getElementById("busca");
            if (campo instanceof HTMLElement) campo.focus();
          },
          abrirMinhaCidade: () => {
            const botao = document.getElementById("minha-cidade");
            if (botao instanceof HTMLButtonElement && !botao.disabled) {
              botao.click();
            }
          },
        });
      });
    }

    /** Coalesce troca rápida de tipo/métrica num único `aplicar` por quadro. */
    const aplicarAposControle = agruparPorQuadro(() => {
      void aplicar(true);
    });
    el<HTMLSelectElement>("tipo").addEventListener("change", (e) => {
      selecao = {
        ...selecao,
        tipo: (e.target as HTMLSelectElement).value,
        dimensao: null,
      };
      // TOTAL + % da frota não faz sentido: volta para total (ou por 1.000 se já estava).
      selecao = {
        ...selecao,
        metrica:
          selecao.metrica === "pct" && !metricaPctAplicavel(selecao)
            ? "por1000"
            : metricaOuPadrao(selecao),
      };
      montarControles(tipos, selecao, periodoEhAtual());
      sincronizarMaisFiltros();
      aplicarAposControle();
    });
    for (const r of document.querySelectorAll<HTMLInputElement>(
      'input[name="metrica"]',
    )) {
      r.addEventListener("change", () => {
        if (!r.checked || r.disabled) return;
        selecao = {
          ...selecao,
          metrica: r.value as Selecao["metrica"],
        };
        aplicarAposControle();
      });
    }
    /** Relê seleção, período e recorte da URL e aplica no mapa (voltar/avançar, restauração). */
    const restaurarDaUrl = () => {
      selecao = lerSelecao(window.location.search, tipos);
      montarControles(tipos, selecao, periodoEhAtual());
      sincronizarMaisFiltros();
      pararAnimacao();
      const restaurar = async () => {
        const p = new URLSearchParams(window.location.search);
        if ((p.has("mes") || p.has("comparar")) && linhaTempoDisponivel()) {
          try {
            periodo = lerPeriodo(
              window.location.search,
              await prepararLinhaTempo(),
            );
          } catch {
            periodo = PERIODO_ATUAL;
          }
        } else periodo = PERIODO_ATUAL;
        void aplicar(false);
      };
      void restaurar();
      definirFoco(
        lerFoco(window.location.search, dados.municipios, dados.meta.ufs),
        false,
      );
    };

    window.addEventListener("popstate", () => {
      // Numa página por hash a query não tem os parâmetros do mapa: mantém o estado.
      if (!rotaEhMapa()) return;
      restaurarDaUrl();
      guardarBuscaMapa(window.location.search);
    });

    const fecharInfo = () => {
      cartaoMapa?.fechar();
    };
    ligarAtalhos({
      busca: el("busca"),
      paineis: [maisFiltros, ltCaixa],
      info,
      fecharInfo,
      filtrosMapaAberto: () => filtrosMapaMobile.aberta(),
      fecharFiltrosMapa: () => filtrosMapaMobile.fechar(),
      buscaGlobal: {
        municipios: dados.municipios,
        ufs: dados.meta.ufs,
        tipos,
        carregarMarcas: () =>
          carregarIndice().then((mm) =>
            criarIndiceVeiculos(mm).filter(
              (i) => i.tipo === "marca" || i.tipo === "modelo",
            ),
          ),
        carregarMalha: () => garantirMalha(),
      },
      aoCidadeAleatoria: irParaCidadeAleatoria,
      aoAlternarTema: alternarTema,
      aoCopiarLink: acionarCopiarLink,
      // Já no index via busca-ui/favoritos — import() dinâmico seria ineficaz.
      aoCopiarResumo: acionarCopiarResumo,
      aoBaixarCsv: acionarBaixarCsv,
      aoBaixarCartaoPng: acionarBaixarCartao,
      aoFavoritar: acionarAtalhoFavoritar,
    });

    // Dica Cmd vs Ctrl no botão da busca global (macOS / iOS).
    const botaoBuscaGlobal = document.getElementById("busca-global-botao");
    if (botaoBuscaGlobal) {
      const mac = /Mac|iPhone|iPod|iPad/.test(
        navigator.platform || navigator.userAgent || "",
      );
      const dica = mac ? "⌘K" : "Ctrl K";
      botaoBuscaGlobal.title = `Buscar (${mac ? "⌘K" : "Ctrl+K"})`;
      const kbd = botaoBuscaGlobal.querySelector(".busca-global-botao-atalho");
      if (kbd) kbd.textContent = dica;
    }
    const pagina = el("pagina-municipio");
    const shellFiltros = document.querySelector<HTMLElement>(
      ".mapa-shell-filtros",
    )!;
    const partesMapa = [el("mapa-area"), shellFiltros];
    let mostrandoMunicipio = false;
    /**
     * Carrega o mapa na primeira vez que ele aparece. Chamadas feitas antes (cores, valores,
     * foco) ficam guardadas e são aplicadas quando o mapa é criado.
     */
    const garantirMapa = () => {
      if (mapaPreguicoso.carregado()) {
        mapa.redimensionar();
        return;
      }
      const jaIniciado = mapaPreguicoso.iniciado();
      if (!jaIniciado) {
        overlayMapa.mostrar(TEXTO_CARREGANDO_MAPA);
      }
      void garantirMalha()
        .then(() => mapaPreguicoso.carregar())
        .then(
          () => {
            overlayMapa.ocultar();
            // Aquecimento ocioso: meta das dimensões (12 KiB) sem competir com a carga inicial.
            agendarAquecimentoOcioso(() => carregarMetaDim());
            // Prefetch ocioso das rotas do nav (1 chunk por idle; Save-Data / 2G).
            agendarPrefetchOcioso({
              aquecedores: {
                indiceMm: () => carregarIndice(),
                nacionalDim: () => carregarNacionalDim(),
              },
            });
            // O contêiner pode ter ficado oculto ou mudado de tamanho durante o carregamento.
            if (!pagina.hidden) return;
            mapa.redimensionar();
          },
          (erro: unknown) => {
            console.error(erro);
            overlayMapa.erro(TEXTO_ERRO_MAPA);
          },
        );
    };
    /**
     * Separa a query do mapa das páginas por hash: ao sair do mapa, guarda e tira os
     * parâmetros do mapa da URL; ao voltar, restaura o estado guardado.
     */
    const sincronizarQueryRota = (ehMapa: boolean) => {
      if (!ehMapa && rotaMapaAnterior) guardarBuscaMapa(window.location.search);
      const nav = navegacaoMapa(ehMapa, window.location.search);
      rotaMapaAnterior = ehMapa;
      if (nav.acao === "manter") return;
      if (!ehMapa) guardarBuscaMapa(window.location.search);
      trocarBusca(nav.busca);
      if (nav.reaplicar) restaurarDaUrl();
      if (ehMapa) guardarBuscaMapa(window.location.search);
    };
    let rotaMapaAnterior = rotaEhMapa();

    const navExplorarBotao = document.getElementById("nav-explorar-botao");
    const navExplorarMenu = document.getElementById("nav-explorar-menu");
    if (navExplorarBotao && navExplorarMenu) {
      ligarNavExplorar({
        botao: navExplorarBotao,
        menu: navExplorarMenu,
      });
    }
    const navTopo = document.querySelector(".nav-topo");
    const navMobileInferior = document.querySelector(".nav-mobile-inferior");
    // Prefetch sob demanda: hover/foco/toque nos links do nav e no botão Ctrl+K.
    ligarPrefetchNavegacao(document, {
      aquecedores: {
        indiceMm: () => carregarIndice(),
        nacionalDim: () => carregarNacionalDim(),
      },
    });
    // (Aquecimento ocioso de dim/meta.json dispara quando o mapa fica pronto.)
    // Foco ao trocar de página: guarda a página anterior para só mover o foco
    // quando o tipo/caminho muda (nunca em filtros ou query da mesma página).
    let chavePaginaAnterior: string | null = null;
    const conteudoPrincipal = document.querySelector<HTMLElement>(
      "#conteudo-principal",
    );
    const mostrarRota = () => {
      // Alias legado (`#/marcas` → `#/ranking?tipo=marcas`) via replaceState
      // para título/canonical/conteúdo baterem com o catálogo (sem hashchange).
      const alias = hashAliasCanonico(window.location.hash);
      if (alias !== null && alias !== window.location.hash) {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}${alias}`,
        );
      }
      const rota = lerRota(window.location.hash, (c) => c in dados.municipios);
      const chavePagina = chavePaginaRota(rota);
      const paginaMudou =
        chavePaginaAnterior === null || chavePagina !== chavePaginaAnterior;
      // Saiu da página: libera content-visibility (sub-rota temática
      // religa via prepararScrollSubrotaTema no auto-scroll).
      if (paginaMudou) desativarEstadoScrollSubrotaTema();
      // Foco + anúncio só em troca de página (não em filtro/query); preserva
      // foco se o usuário estiver digitando em input/select.
      aoTrocarPaginaA11y({
        chaveAnterior: chavePaginaAnterior,
        chaveAtual: chavePagina,
        titulo: metaPorRota(rota).titulo,
        alvoFoco: conteudoPrincipal,
        ativo: document.activeElement,
      });
      chavePaginaAnterior = chavePagina;
      // Metadados SEO (description / Open Graph) alinhados à rota ativa.
      atualizarMetaPorRota(rota);
      // Libera altura do body nas páginas roláveis (evita rodapé no meio do conteúdo).
      aplicarClasseEmPagina(document.body, rotaEmPagina(rota));
      if (navTopo) atualizarNavTopo(navTopo, paginaNavAtiva(rota.pagina));
      if (navMobileInferior) {
        atualizarNavMobileInferior(
          navMobileInferior,
          paginaNavMobileAtiva(rota.pagina),
        );
      }
      sincronizarQueryRota(rota.pagina === "mapa");
      if (rota.pagina !== "ranking-municipios") delete pagina.dataset.rmAba;
      if (rota.pagina !== "ranking-estados") delete pagina.dataset.reAba;
      if (rota.pagina !== "pesquisa") delete pagina.dataset.pqAba;
      if (rota.pagina !== "mapa") {
        // Placeholder estruturado enquanto o chunk da página baixa (evita CLS).
        if (paginaMudou) {
          pagina.innerHTML = renderizarSkeletonParaRota(rota.pagina);
        }
        const erroChunk = (detalhe?: string) => (erro: unknown) => {
          console.error(erro);
          mostrarErroRede(pagina, () => mostrarRota(), {
            detalhe,
          });
        };
        if (rota.pagina === "municipio") {
          const codigo = rota.codigo;
          void Promise.all([import("./municipio"), garantirMalha()]).then(
            ([m, malha]) => {
              // Outra rota (ou outro município) pode ter sido aberta
              // enquanto o módulo carregava.
              const atual = lerRota(
                window.location.hash,
                (c) => c in dados.municipios,
              );
              if (atual.pagina === "municipio" && atual.codigo === codigo)
                m.renderizarMunicipio(pagina, dados, atual.codigo, malha);
            },
            erroChunk("Falha ao carregar a página do município."),
          );
        } else if (rota.pagina === "marca" || rota.pagina === "modelo") {
          const rotaMm = rota;
          void import("./pagina-mm").then((m) => {
            // Outra rota pode ter sido aberta enquanto o módulo carregava.
            const atual = lerRota(window.location.hash);
            if (
              atual.pagina === "marca" &&
              rotaMm.pagina === "marca" &&
              atual.marca === rotaMm.marca
            )
              void m.renderizarMarca(pagina, dados, atual.marca);
            else if (
              atual.pagina === "modelo" &&
              rotaMm.pagina === "modelo" &&
              atual.marca === rotaMm.marca &&
              atual.modelo === rotaMm.modelo
            )
              void m.renderizarModelo(pagina, dados, atual.marca, atual.modelo);
          }, erroChunk());
        } else if (rota.pagina === "comparar") {
          const cidades = rota.cidades;
          void import("./pagina-comparar").then((m) => {
            // Outra rota pode ter sido aberta enquanto o módulo carregava.
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "comparar")
              m.renderizarComparadorAba(
                pagina,
                dados,
                atual.aba,
                cidades,
                atual.itens,
              );
          }, erroChunk("Falha ao carregar o comparador."));
        } else if (rota.pagina === "ranking") {
          const rotaRanking = rota;
          void import("./pagina-ranking").then((m) => {
            // Outra rota (ou outro filtro de UF) pode ter sido aberta
            // enquanto o módulo carregava.
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "ranking" && atual.uf === rotaRanking.uf)
              void m.renderizarRanking(pagina, dados, atual.uf);
          }, erroChunk("Falha ao carregar o ranking."));
        } else if (rota.pagina === "ranking-municipios") {
          void import("./pagina-ranking-municipios").then((m) => {
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "ranking-municipios")
              void m.renderizarRankingMunicipios(pagina, dados);
          }, erroChunk("Falha ao carregar o ranking."));
        } else if (rota.pagina === "ranking-estados") {
          void import("./pagina-ranking-estados").then((m) => {
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "ranking-estados")
              void m.renderizarRankingEstados(pagina, dados);
          }, erroChunk("Falha ao carregar o ranking."));
        } else if (rota.pagina === "brasil") {
          void import("./pagina-brasil").then((m) => {
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "brasil") m.renderizarBrasil(pagina, dados);
          }, erroChunk());
        } else if (rota.pagina === "destaques") {
          void import("./pagina-destaques").then((m) => {
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "destaques")
              m.renderizarDestaques(pagina, dados);
          }, erroChunk());
        } else if (rota.pagina === "exclusivos") {
          void import("./pagina-exclusivos").then((m) => {
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "exclusivos")
              m.renderizarExclusivos(pagina, dados);
          }, erroChunk());
        } else if (rota.pagina === "pesquisa") {
          void import("./pagina-pesquisa").then((m) => {
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "pesquisa")
              void m.renderizarPesquisa(pagina, dados);
          }, erroChunk());
        } else if (rota.pagina === "favoritos") {
          document.title = tituloPagina("Favoritos");
          void import("./pagina-favoritos").then((m) => {
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "favoritos") m.renderizarFavoritos(pagina);
          }, erroChunk("Falha ao carregar os favoritos."));
        } else if (rota.pagina === "sobre") {
          document.title = tituloPagina("Sobre os dados");
          void import("./pagina-sobre").then((m) => {
            const atual = lerRota(window.location.hash);
            if (atual.pagina === "sobre") void m.renderizarSobre(pagina, dados);
          }, erroChunk());
        } else if (rota.pagina === "estado" || rota.pagina === "regiao") {
          const rotaLugar = rota;
          void import("./pagina-regiao-estado").then((m) => {
            // Outra rota pode ter sido aberta enquanto o módulo carregava.
            const atual = lerRota(window.location.hash);
            if (
              atual.pagina === "estado" &&
              rotaLugar.pagina === "estado" &&
              atual.uf === rotaLugar.uf
            )
              m.renderizarEstado(pagina, dados, atual.uf);
            else if (
              atual.pagina === "regiao" &&
              rotaLugar.pagina === "regiao" &&
              atual.slug === rotaLugar.slug
            )
              m.renderizarRegiao(pagina, dados, atual.slug);
          }, erroChunk());
        }
        pagina.hidden = false;
        filtrosMapaMobile.fechar();
        fecharInfo();
        for (const p of partesMapa) p.hidden = true;
        dica.hidden = true;
        mostrandoMunicipio = true;
        window.scrollTo(0, 0);
      } else {
        pagina.hidden = true;
        for (const p of partesMapa) p.hidden = false;
        document.title = TITULO_MAPA;
        if (mostrandoMunicipio || !mapaPreguicoso.carregado()) garantirMapa();
        mostrandoMunicipio = false;
        sincronizarResumoFiltrosMobile();
      }
    };
    ligarCopiarLink();
    // Imprimir só existe nas páginas lazy — binding sob demanda.
    void import("./imprimir").then((m) => m.ligarBotoesImprimir());
    ligarBotoesFavorito();
    ligarBadgeFavoritosNav();
    document.addEventListener("click", (ev) => {
      const botao = (ev.target as Element | null)?.closest?.<HTMLButtonElement>(
        "[data-baixar-csv]",
      );
      if (!botao || botao.disabled) return;
      botao.disabled = true;
      void import("./csv-botao")
        .then((m) => m.baixarCsvDaPagina(dados))
        .catch((erro: unknown) => console.error(erro))
        .finally(() => {
          botao.disabled = false;
        });
    });
    document.addEventListener("click", (ev) => {
      const botao = (ev.target as Element | null)?.closest?.<HTMLButtonElement>(
        "[data-salvar-grafico], [data-copiar-grafico]",
      );
      if (!botao || botao.disabled) return;
      const secao = botao.closest<HTMLElement>("section.secao");
      if (!secao) return;
      const copiar = botao.hasAttribute("data-copiar-grafico");
      const status =
        botao.parentElement?.querySelector<HTMLElement>(
          "[data-salvar-grafico-status]",
        ) ?? null;
      const irmaos = botao.parentElement?.querySelectorAll<HTMLButtonElement>(
        "[data-salvar-grafico], [data-copiar-grafico]",
      );
      irmaos?.forEach((b) => {
        b.disabled = true;
      });
      botao.setAttribute("aria-busy", "true");
      const rotulo = botao.textContent;
      botao.textContent = "Gerando…";
      if (status) status.textContent = "Gerando imagem do gráfico…";
      void import("./exportar-grafico-png")
        .then(async (exportar) => {
          const tema =
            document.documentElement.getAttribute("data-tema") === "escuro"
              ? "escuro"
              : "claro";
          const opcoes = {
            secao,
            mesReferencia: formatarMes(dados.frota.mes),
            tema,
          } as const;
          if (copiar) {
            const r = await exportar.copiarGraficoDaSecao(opcoes);
            botao.textContent =
              r.resultado === "copiado"
                ? exportar.TEXTO_IMAGEM_COPIADA
                : exportar.TEXTO_IMAGEM_BAIXADA;
            if (status)
              status.textContent =
                r.resultado === "copiado"
                  ? "Gráfico copiado."
                  : "Gráfico baixado.";
            await new Promise((res) =>
              setTimeout(res, exportar.TEMPO_FEEDBACK_GRAFICO_MS),
            );
          } else {
            await exportar.salvarGraficoDaSecao(opcoes);
            if (status) status.textContent = "Gráfico salvo.";
          }
        })
        .catch((erro: unknown) => {
          console.error(erro);
          botao.textContent = copiar ? "Erro ao copiar" : "Erro ao salvar";
          if (status)
            status.textContent = copiar
              ? "Não foi possível copiar o gráfico."
              : "Não foi possível salvar o gráfico.";
          return new Promise((r) => setTimeout(r, 2500));
        })
        .finally(() => {
          irmaos?.forEach((b) => {
            b.disabled = false;
          });
          botao.removeAttribute("aria-busy");
          botao.textContent =
            rotulo || (copiar ? "Copiar imagem" : "Salvar gráfico");
        });
    });
    document.addEventListener("click", (ev) => {
      const botao = (ev.target as Element | null)?.closest?.<HTMLButtonElement>(
        "[data-baixar-cartao], [data-copiar-cartao]",
      );
      if (!botao || botao.disabled) return;
      const copiar = botao.hasAttribute("data-copiar-cartao");
      botao.disabled = true;
      botao.setAttribute("aria-busy", "true");
      const rotulo = botao.textContent;
      botao.textContent = "Gerando…";
      void import("./cartao-resumo-png")
        .then(async (cartao) => {
          const tema =
            document.documentElement.getAttribute("data-tema") === "escuro"
              ? "escuro"
              : "claro";
          if (copiar) {
            const r = await cartao.copiarCartaoDaPagina(dados, tema);
            if (!r) throw new Error("Página sem cartão PNG");
            botao.textContent =
              r.resultado === "copiado"
                ? cartao.TEXTO_IMAGEM_COPIADA
                : cartao.TEXTO_CARTAO_BAIXADO;
          } else {
            const nome = await cartao.baixarCartaoDaPagina(dados, tema);
            if (!nome) throw new Error("Página sem cartão PNG");
            botao.textContent = cartao.TEXTO_CARTAO_BAIXADO;
          }
          await new Promise((r) =>
            setTimeout(r, cartao.TEMPO_FEEDBACK_CARTAO_MS),
          );
        })
        .catch((erro: unknown) => {
          console.error(erro);
          botao.textContent = copiar ? "Erro ao copiar" : "Erro ao baixar";
          return new Promise((r) => setTimeout(r, 2500));
        })
        .finally(() => {
          botao.disabled = false;
          botao.removeAttribute("aria-busy");
          botao.textContent =
            rotulo || (copiar ? "Copiar imagem" : "Baixar cartão PNG");
        });
    });
    window.addEventListener("hashchange", mostrarRota);
    mostrarRota();

    // Dados prontos: some o overlay, exceto se o mapa já pediu carga e ainda não terminou.
    if (!mapaPreguicoso.iniciado() || mapaPreguicoso.carregado()) {
      overlayMapa.ocultar();
    }
  } catch (erro) {
    console.error(erro);
    overlayMapa.erro(TEXTO_ERRO_DADOS);
  }
}

void iniciar();
