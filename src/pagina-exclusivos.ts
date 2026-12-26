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
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoExclusivos } from "./copiar-resumo-paginas";
import { baixarCsv, botaoBaixarCsv } from "./csv";
import {
  botaoLimparFiltrosExclusivos,
  chipsFiltrosAtivosExclusivosHtml,
  ctxLugarExclusivosDeMunicipios,
  htmlSelectOrdemToolbarExclusivos,
  limparFiltrosExclusivosPreservandoAba,
  temFiltrosListagemExclusivosAtivos,
} from "./exclusivos-filtros";
import "./exclusivos-celula-moderno.css";
import "./exclusivos-mobile-moderno.css";
import "./exclusivos-moderno.css";
import "./mais-acoes-menu-moderno.css";
import { htmlCheckboxComModelo } from "./filtro-modelo";
import {
  CATALOGO_EXCLUSIVOS,
  ESTADO_EXCLUSIVOS_PADRAO,
  LIMIAR_RARIDADE,
  LIMITE_MODELOS_EXPANDIDO,
  LIMITE_MODELOS_PADRAO,
  ORDENS_MODELOS_EXCLUSIVOS,
  ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
  botaoModeloAleatorioExclusivos,
  botaoSortearDueloExclusivos,
  botaoSortearDueloModelosExclusivos,
  chipsCategoriaExclusivos,
  chipsRaridadeExclusivos,
  composicaoCategoriasExclusivas,
  composicaoPaisesExclusivos,
  csvLinhasModelosExclusivos,
  descricaoSeoExclusivos,
  direcaoInicialOrdemExclusivos,
  direcaoInicialOrdemModelosExclusivos,
  ehCategoriaMoto,
  ehCodigoIbgeMunicipio,
  ehColunaOrdemExclusivos,
  ehColunaOrdemModelosExclusivos,
  ehFaixaRaridadeExclusivos,
  filtrandoListagemExclusivos,
  filtrarModelosExclusivos,
  filtrarOrdenarExclusivos,
  formatarOrdModelosExclusivos,
  hashExclusivos,
  hashExclusivosEstado,
  hashExclusivosUf,
  lerEstadoExclusivos,
  lerOrdModelosExclusivos,
  linkCompararTopExclusivos,
  linkCompararTopModelosExclusivos,
  montarExclusivosEstado,
  nomeArquivoCsvModelosExclusivos,
  nomePaisExclusivo,
  ordenarLinhasModelosExclusivos,
  paisesExclusivos,
  pctSegmentoExclusivo,
  proximaOrdemExclusivos,
  proximaOrdemModelosExclusivos,
  renderizarOrigemClicavel,
  sincronizarUrlExclusivos,
  sincronizarUrlOrdTabelasExclusivos,
  sortearDueloExclusivos,
  sortearDueloModelosExclusivos,
  sortearModeloExclusivo,
  textoContagemMarcasExclusivos,
  textoContagemModelosExclusivos,
  tipoExclusivoDaCategoria,
  tituloSeoExclusivos,
  topModelosExclusivos,
  type CategoriaExclusivos,
  type ColunaOrdemExclusivos,
  type ColunaOrdemModelosExclusivos,
  type EstadoExclusivos,
  type EstadoOrdemExclusivos,
  type EstadoOrdemModelosExclusivos,
  type ExclusivosMontados,
  type FatiaComposicaoExclusivos,
  type FatiaComposicaoPaisExclusivos,
  type ItemModeloExclusivo,
  type MarcaExclusiva,
  type PaisExclusivo,
  type TipoExclusivo,
  badgeRaridadeExclusivos,
} from "./exclusivos";
import { ligarCartaoImagem } from "./cartao-imagem-botao";
import {
  blocoModeloDaMarca,
  csvDistribuicaoModeloExclusivo,
  idModeloNoIndice,
  lerChaveDetalheExclusivo,
  marcaCasaComGeo,
  montarDadosCartaoModeloExclusivo,
  montarIndiceGeoMarca,
  nomeCsvDistribuicaoModeloExclusivo,
  pegadaDoModelo,
  textoResumoDetalheExclusivo,
  totalMarcaNaCidade,
  vizinhosDetalheExclusivo,
  type IndiceGeoMarcaExclusivo,
  type PegadaExclusivo,
} from "./exclusivos-detalhe";
import { URL_CANONICA, aplicarMetaSeo } from "./seo-meta";
import {
  htmlBadgesLinhaModelo,
  htmlPainelModeloExclusivo,
  ligarImpressaoBlocosExclusivos,
} from "./exclusivos-painel";
import {
  botaoSortearExclusivoListagem,
  chaveSorteioExclusivoListagem,
  poolSorteioExclusivoListagem,
  sortearExclusivoListagem,
} from "./exclusivos-sorteio";
import { ligarCartogramaUf } from "./mapa-uf-cartograma";
import { REGIOES } from "./regiao-estado-base";
import {
  agregarExclusivosPorLocal,
  botaoCidadeAleatoriaExclusivos,
  botaoEstadoAleatorioExclusivos,
  botaoSortearDueloCidadesExclusivos,
  botaoSortearDueloEstadosExclusivos,
  csvEstadosExclusivos,
  csvExclusivosGeoCidades,
  direcaoInicialOrdemCidadesExclusivos,
  direcaoInicialOrdemEstadosExclusivos,
  ehColunaOrdemCidadesExclusivos,
  ehColunaOrdemEstadosExclusivos,
  atalhoCompararTopCidadesExclusivos,
  filtrarCidadesExclusivos,
  formatarOrdCidadesExclusivos,
  htmlNomeMunicipioExclusivos,
  lerOrdCidadesExclusivos,
  linkCompararRegioesExclusivos,
  linkCompararTopEstadosExclusivos,
  nomeArquivoCsvExclusivosGeo,
  nomeCsvEstadosExclusivos,
  ORDENS_CIDADES_EXCLUSIVOS,
  ORDENS_ESTADOS_EXCLUSIVOS,
  ORDEM_ESTADOS_EXCLUSIVOS_PADRAO,
  ordenarLinhasCidadesExclusivos,
  ordenarLinhasEstadosExclusivos,
  POP_MINIMA_EXCLUSIVOS_PER_CAPITA,
  proximaOrdemCidadesExclusivos,
  proximaOrdemEstadosExclusivos,
  somarAnosMarcas,
  somarPosicoesMarcas,
  sortearCidadeExclusivos,
  sortearDueloCidadesExclusivos,
  sortearDueloEstadosExclusivos,
  sortearEstadoExclusivos,
  taxaPor100MilCidadeExclusivos,
  temOrdCidadesExclusivosValido,
  textoContagemCidadesExclusivos,
  TOP_EXPANDIDO_CIDADES_EXCLUSIVOS_GEO,
  TOP_UI_EXCLUSIVOS_GEO,
  valorBarraCidadesExclusivos,
  valorBarraEstadosExclusivos,
  type AgregacaoExclusivosGeo,
  type CidadeExclusivosGeo,
  type ColunaOrdemCidadesExclusivos,
  type ColunaOrdemEstadosExclusivos,
  type EstadoExclusivosGeo,
  type EstadoOrdemCidadesExclusivos,
  type EstadoOrdemEstadosExclusivos,
  type RegiaoExclusivosGeo,
} from "./exclusivos-geo";
import { formatarPctConcentracao } from "./exclusivos-raridade";
import {
  ligarFiltroRankingCidadesExclusivos,
  montarSecaoRankingCidadesExclusivos,
} from "./exclusivos-cidades-ranking";
import {
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPct,
} from "./format";
import { aplicarFotos, chaveModelo } from "./fotos";
import { mostrarErroRede } from "./erro-rede";
import { esc } from "./html";
import { botaoImprimir } from "./imprimir";
import { comportamentoScrollSuave } from "./movimento";
import { agruparAnos, carregarIndice, carregarMarca, resumirAnos } from "./mm";
import type { ArquivoMarca, Histograma, IndiceMM } from "./mm";
import { anos, pct } from "./municipio-mm";
import {
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRegiao,
  HASH_PESQUISA,
} from "./rotas";
import { linkMapaVeiculo } from "./selecao";
import { renderizarSkeletonLista } from "./skeleton";
import { tituloPagina } from "./titulos";

let renderAtual = 0;

/** Home canônica para a trilha (`Início › …`). */
export const HASH_INICIO_EXCLUSIVOS = "#/";

/** `aria-label` da trilha / faixa de escopo. */
export const ARIA_ESCOPO_EXCLUSIVOS = "Escopo ativo";

/** Ranking nacional de marcas de carros exclusivos (`?exclusivas=carros`). */
export const HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS =
  "#/ranking?tipo=marcas&exclusivas=carros";

/** Ranking nacional de modelos de carros exclusivos. */
export const HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS =
  "#/ranking?tipo=modelos&exclusivas=carros";

/** Ranking nacional de marcas de motos exclusivas (`?exclusivas=motos`). */
export const HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS =
  "#/ranking?tipo=marcas&exclusivas=motos";

/** Ranking nacional de modelos de motos exclusivas. */
export const HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS =
  "#/ranking?tipo=modelos&exclusivas=motos";

/** Id estável da faixa de descoberta em `#/exclusivos`. */
export const ID_EXC_DESCOBERTA = "exc-descoberta-atalhos";

/** `aria-label` da faixa Explorar (carros ≠ motos). */
export const ARIA_DESCOBERTA_EXCLUSIVOS_CARROS =
  "Rankings completos de carros exclusivos";
export const ARIA_DESCOBERTA_EXCLUSIVOS_MOTOS =
  "Rankings completos de motos exclusivas";

/** Item da faixa de descoberta (marcas / modelos do grupo ativo). */
export interface AtalhoDescobertaExclusivos {
  href: string;
  rotulo: string;
}

/** Contexto de rótulos territoriais (cidade / UF / região). */
export type CtxLugarExclusivos = {
  nomeCidade: string | null;
  ufCidade: string | null;
  nomeRegiao: string | null;
};

/** Há recorte territorial ativo (`?cidade=` / `?uf=` / `?regiao=`). */
export function temRecorteTerritorialExclusivos(
  estado: EstadoExclusivos,
): boolean {
  return (
    estado.cidade.trim() !== "" ||
    estado.uf.trim() !== "" ||
    estado.regiao.trim() !== ""
  );
}

/**
 * Limpa só o recorte territorial, preservando a aba carros/motos e demais
 * filtros (busca, país, raridade…).
 */
export function limparTerritorioExclusivosPreservandoCategoria(
  estado: EstadoExclusivos,
): EstadoExclusivos {
  return { ...estado, cidade: "", uf: "", regiao: "" };
}

/** Rótulo curto da categoria ativa (carros ≠ motos). */
export function rotuloCategoriaExclusivos(
  categoria: CategoriaExclusivos | "todas",
): string {
  return ehCategoriaMoto(categoria) ? "Motos exclusivas" : "Carros exclusivos";
}

/**
 * Rótulo do território ativo: `Curitiba (PR)`, `São Paulo (SP)`, `Região Sul`.
 * Prioridade: cidade › UF › região.
 */
export function rotuloTerritorioExclusivos(
  estado: EstadoExclusivos,
  ctx: CtxLugarExclusivos,
  nomesUf: Readonly<Record<string, string>> = {},
): string | null {
  const cidade = estado.cidade.trim();
  if (cidade) {
    const nome = (ctx.nomeCidade ?? "").trim();
    const uf = (ctx.ufCidade ?? "").trim().toUpperCase();
    if (nome && uf) return `${nome} (${uf})`;
    if (nome) return nome;
    return cidade;
  }
  const uf = estado.uf.trim().toUpperCase();
  if (uf) {
    const nome = (nomesUf[uf] ?? "").trim();
    return nome ? `${nome} (${uf})` : uf;
  }
  const regiao = estado.regiao.trim().toLowerCase();
  if (regiao) {
    const nome =
      (ctx.nomeRegiao ?? "").trim() ||
      REGIOES.find((r) => r.slug === regiao)?.nome ||
      regiao;
    return nome.toLowerCase().startsWith("região") ? nome : `Região ${nome}`;
  }
  return null;
}

/**
 * Hash da página completa do território (`#/municipio/:cod/exclusivos`,
 * `#/estado/:uf/exclusivos` ou `#/regiao/:slug/exclusivos`). `null` no
 * escopo nacional. Abre direto na seção de exclusivos da ficha.
 */
export function hrefTerritorioExclusivos(
  estado: EstadoExclusivos,
  ctx: CtxLugarExclusivos = {
    nomeCidade: null,
    ufCidade: null,
    nomeRegiao: null,
  },
): string | null {
  const cidade = estado.cidade.trim();
  if (cidade && ehCodigoIbgeMunicipio(cidade)) {
    return hashMunicipio(cidade, ctx.nomeCidade ?? undefined, "exclusivos");
  }
  if (cidade) return null;
  const uf = estado.uf.trim().toUpperCase();
  if (uf) return hashEstado(uf, "exclusivos");
  const regiao = estado.regiao.trim().toLowerCase();
  if (regiao) return hashRegiao(regiao, "exclusivos");
  return null;
}

/** Hash de `#/exclusivos` na mesma aba, sem filtro territorial. */
export function hashExclusivosBrasilPreservandoCategoria(
  estado: EstadoExclusivos,
): string {
  return hashExclusivosEstado(
    limparTerritorioExclusivosPreservandoCategoria(estado),
  );
}

/**
 * Hash do ranking MM de marcas/modelos exclusivos do grupo (carros ≠ motos).
 * Usa `exclusivas=carros|motos` (nunca mistura os dois).
 */
export function hashRankingExclusivas(
  tipo: "marcas" | "modelos",
  exclusivas: TipoExclusivo,
): string {
  return `#/ranking?tipo=${tipo}&exclusivas=${exclusivas}`;
}

/**
 * Atalhos de descoberta para a aba ativa: só carros ou só motos.
 * Ordem fixa — ranking completo de marcas, depois de modelos.
 */
export function atalhosDescobertaExclusivos(
  categoria: CategoriaExclusivos | "todas",
): readonly AtalhoDescobertaExclusivos[] {
  const grupo = tipoExclusivoDaCategoria(categoria);
  if (grupo === "motos") {
    return [
      {
        href: HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS,
        rotulo: "Ranking completo de marcas",
      },
      {
        href: HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS,
        rotulo: "Ranking completo de modelos",
      },
    ];
  }
  return [
    {
      href: HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS,
      rotulo: "Ranking completo de marcas",
    },
    {
      href: HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS,
      rotulo: "Ranking completo de modelos",
    },
  ];
}

/**
 * Faixa enxuta Explorar: rankings completos de marcas e modelos do grupo
 * ativo (carros exclusivos ≠ motos exclusivas). Sem empilhar blocos.
 */
export function htmlDescobertaExclusivos(
  categoria: CategoriaExclusivos | "todas",
): string {
  const grupo = tipoExclusivoDaCategoria(categoria);
  const aria =
    grupo === "motos"
      ? ARIA_DESCOBERTA_EXCLUSIVOS_MOTOS
      : ARIA_DESCOBERTA_EXCLUSIVOS_CARROS;
  const itens = atalhosDescobertaExclusivos(categoria);
  const links = itens
    .map((a, i) => {
      const link =
        `<a class="exc-descoberta-atalho" href="${esc(a.href)}">` +
        `${esc(a.rotulo)}</a>`;
      if (i >= itens.length - 1) return link;
      return (
        link + ` <span class="exc-descoberta-sep" aria-hidden="true">·</span> `
      );
    })
    .join("");
  return (
    `<nav class="exc-descoberta" id="${ID_EXC_DESCOBERTA}" ` +
    `aria-label="${esc(aria)}">` +
    `<span class="exc-descoberta-rotulo">Explorar</span>` +
    `<span class="exc-descoberta-links">${links}</span>` +
    `</nav>`
  );
}

/**
 * Trilha discreta (Brasil) ou faixa de escopo territorial: categoria,
 * recorte, link para a página do território e 1 clique “Brasil inteiro”
 * (preserva carros vs motos). Sem caixas pesadas.
 */
export function htmlEscopoExclusivos(
  estado: EstadoExclusivos,
  ctx: CtxLugarExclusivos,
  nomesUf: Readonly<Record<string, string>> = {},
): string {
  const rotuloCat = rotuloCategoriaExclusivos(estado.categoria);
  const hrefCat = hashExclusivos(estado.categoria);
  const territorio = rotuloTerritorioExclusivos(estado, ctx, nomesUf);
  const hrefTerritorio = hrefTerritorioExclusivos(estado, ctx);
  const hrefBrasil = hashExclusivosBrasilPreservandoCategoria(estado);

  if (!territorio) {
    return (
      `<nav class="lug-migalhas exc-migalhas exc-escopo" aria-label="${ARIA_ESCOPO_EXCLUSIVOS}">` +
      `<a href="${esc(HASH_INICIO_EXCLUSIVOS)}">Início</a>` +
      `<span aria-hidden="true"> › </span>` +
      `<span aria-current="page">${esc(rotuloCat)}</span>` +
      `</nav>`
    );
  }

  const linkTerritorio = hrefTerritorio
    ? `<a class="exc-escopo-territorio" href="${esc(hrefTerritorio)}">${esc(
        territorio,
      )}</a>`
    : `<span class="exc-escopo-territorio">${esc(territorio)}</span>`;
  const verPagina = hrefTerritorio
    ? `<a class="exc-escopo-abrir" href="${esc(hrefTerritorio)}">` +
      `Abrir página</a>`
    : "";

  return (
    `<div class="exc-escopo exc-escopo--territorio" aria-label="${ARIA_ESCOPO_EXCLUSIVOS}">` +
    `<nav class="lug-migalhas exc-migalhas" aria-label="Você está em">` +
    `<a href="${esc(HASH_INICIO_EXCLUSIVOS)}">Início</a>` +
    `<span aria-hidden="true"> › </span>` +
    `<a href="${esc(hrefCat)}">${esc(rotuloCat)}</a>` +
    `<span aria-hidden="true"> › </span>` +
    `<span aria-current="page">${esc(territorio)}</span>` +
    `</nav>` +
    `<p class="exc-escopo-meta">` +
    `<span class="exc-escopo-recorte">` +
    `Vendo <strong>${esc(rotuloCat)}</strong> em ${linkTerritorio}` +
    `</span>` +
    (verPagina
      ? `<span class="exc-escopo-sep" aria-hidden="true">·</span>${verPagina}`
      : "") +
    `<span class="exc-escopo-sep" aria-hidden="true">·</span>` +
    `<button type="button" class="exc-escopo-brasil" data-exc-brasil ` +
    `data-exc-brasil-href="${esc(hrefBrasil)}" ` +
    `aria-label="Voltar ao Brasil inteiro (manter ${esc(rotuloCat)})">` +
    `Brasil inteiro</button>` +
    `</p>` +
    `</div>`
  );
}

/** Desabilita CSV / Copiar resumo / Cartão PNG quando o recorte zera as marcas. */
function atualizarBotoesExportacaoExclusivos(
  container: HTMLElement,
  ativo: boolean,
): void {
  for (const sel of [
    "[data-baixar-csv]",
    "[data-copiar-resumo]",
    "[data-baixar-cartao]",
  ] as const) {
    for (const botao of container.querySelectorAll<HTMLButtonElement>(sel)) {
      botao.disabled = !ativo;
    }
  }
}

/** Cache em memória: slug → arquivo da marca (ou null se falhou). */
const cacheMarcasExc = new Map<string, ArquivoMarca | null>();

/** Seção "Onde estão no Brasil?" já foi pedida nesta sessão. */
let geoAtivado = false;

type ModoGeo = "total" | "por100mil";

/** Preferência da barra de composição quando categoria e país têm ≥ 2 grupos. */
type ModoComposicaoExc = "categoria" | "pais";
let modoComposicaoExc: ModoComposicaoExc = "categoria";

/** Participação 0–100 na barra de composição (reusa `formatarPct`). */
export function formatarPctComp(p: number): string {
  return formatarPct(p, 1);
}

const IDS_CATEGORIA_EXC = new Set<string>(CATALOGO_EXCLUSIVOS.map((c) => c.id));

function tituloExclusivos(categoria: CategoriaExclusivos | "todas"): string {
  return rotuloCategoriaExclusivos(categoria);
}

function subtituloExclusivos(categoria: CategoriaExclusivos | "todas"): string {
  return ehCategoriaMoto(categoria)
    ? "Marcas de motos premium e icônicas registradas no RENAVAM"
    : "Superesportivos, alto luxo, ícones e elétricos exclusivos registrados no RENAVAM";
}

/**
 * Seletor Carros | Motos: preserva o recorte territorial ativo ao alternar,
 * sem misturar totais entre as abas.
 */
function abasExclusivos(estado: EstadoExclusivos): string {
  const tipo = tipoExclusivoDaCategoria(estado.categoria);
  const aba = (chave: "carros" | "motos", href: string, texto: string) =>
    `<a class="aba-ranking exc-tipo-seg-item${chave === tipo ? " aba-ativa" : ""}" href="${esc(href)}"` +
    (chave === tipo ? ' aria-current="page"' : "") +
    ` role="tab"${chave === tipo ? ' aria-selected="true"' : ' aria-selected="false"'}>` +
    `${esc(texto)}</a>`;
  const hrefCarros = hashExclusivosEstado({ ...estado, categoria: "todas" });
  const hrefMotos = hashExclusivosEstado({
    ...estado,
    categoria: "motos-exclusivas",
  });
  return (
    `<nav class="abas-ranking abas-exclusivos exc-tipo-seg" role="tablist" aria-label="Tipo de exclusivos">` +
    aba("carros", hrefCarros, "Carros exclusivos") +
    aba("motos", hrefMotos, "Motos exclusivas") +
    `</nav>`
  );
}

/** KPIs do topo: valor principal limpo (só o número nas raridades). */
export function htmlFaixaResumoExclusivos(
  m: ExclusivosMontados,
  comModelo = false,
): string {
  const r = m.resumo;
  const raros = r.raridades;
  const exemplos = raros
    .slice(0, 2)
    .map((x) => x.nome)
    .join(", ");
  const raridadeValor =
    raros.length === 0 ? "0" : formatarInteiro(raros.length);
  let raridadeSub =
    raros.length === 0
      ? `nenhuma marca com menos de ${LIMIAR_RARIDADE} unidades`
      : raros.length === 1
        ? `marca com menos de ${LIMIAR_RARIDADE} unidades`
        : `marcas com menos de ${LIMIAR_RARIDADE} unidades`;
  if (exemplos) raridadeSub += ` · ${exemplos}`;
  const liderHtml = r.lider
    ? `<a class="exc-kpi-link" href="${esc(hashMarca(r.lider.slug, { comModelo }))}">${esc(r.lider.nome)}</a>`
    : esc("–");
  const liderSub = r.lider
    ? formatarInteiro(r.lider.total) +
      (r.lider.total === 1 ? " veículo" : " veículos")
    : "";
  const marcasSub = ehCategoriaMoto(m.categoria)
    ? "de motos exclusivas"
    : m.categoria === "todas"
      ? "nas quatro categorias de carros"
      : "nesta categoria de carros";

  return (
    `<dl class="resumo resumo-4 exc-resumo" aria-label="Resumo do recorte">` +
    `<div><dt>${esc("Veículos no recorte")}</dt>` +
    `<dd><span class="exc-kpi-valor">${esc(formatarInteiro(r.totalVeiculos))}</span>` +
    `<span class="sub">${esc("emplacados no Brasil")}</span></dd></div>` +
    `<div><dt>${esc("Marcas reunidas")}</dt>` +
    `<dd><span class="exc-kpi-valor">${esc(formatarInteiro(r.totalMarcas))}</span>` +
    `<span class="sub">${esc(marcasSub)}</span></dd></div>` +
    `<div><dt>${esc(`Raridades (< ${LIMIAR_RARIDADE})`)}</dt>` +
    `<dd><span class="exc-kpi-valor">${esc(raridadeValor)}</span>` +
    `<span class="sub">${esc(raridadeSub)}</span></dd></div>` +
    `<div><dt>${esc("Marca líder")}</dt>` +
    `<dd><span class="exc-kpi-valor">${liderHtml}</span>` +
    (liderSub ? `<span class="sub">${esc(liderSub)}</span>` : "") +
    `</dd></div></dl>`
  );
}

function atalhoComparar(m: ExclusivosMontados, comModelo = false): string {
  const href = linkCompararTopExclusivos(m.marcas, comModelo);
  if (!href) return "";
  const n = Math.min(3, m.marcas.length);
  const rotulo = n === 2 ? "Comparar top 2" : "Comparar top 3";
  return (
    `<p class="exc-atalhos rm-acoes">` +
    `<a class="preset-chip" href="${esc(href)}">${esc(rotulo)}</a>` +
    `</p>`
  );
}

/**
 * Contagem de filtros secundários para o badge do botão Filtros.
 * Ordenação fica na toolbar — não entra no badge nem abre o painel.
 */
function contarFiltrosSecundariosExclusivos(estado: EstadoExclusivos): number {
  let n = 0;
  if (estado.pais.trim()) n++;
  if (estado.regiao.trim()) n++;
  if (estado.uf.trim()) n++;
  if (estado.cidade.trim()) n++;
  if (estado.faixaRaridade !== "todos") n++;
  if (estado.raras) n++;
  if (estado.comModelo) n++;
  if (!ehCategoriaMoto(estado.categoria) && estado.categoria !== "todas") n++;
  return n;
}

/**
 * Sortear carro/moto exclusivo na barra (modelo, sem "Sem modelo informado").
 * O duelo de marcas fica em "Mais ações".
 */
function acoesSorteioExclusivos(
  marcasVisiveis: readonly MarcaExclusiva[],
  marcasAba: readonly MarcaExclusiva[],
  categoria: CategoriaExclusivos | "todas",
  indice: IndiceMM,
  busca = "",
): string {
  const tipo = tipoExclusivoDaCategoria(categoria);
  const visiveis = filtrarModelosExclusivos(
    topModelosExclusivos(indice, marcasVisiveis, Infinity, false).itens,
    busca,
  );
  const aba = topModelosExclusivos(indice, marcasAba, Infinity, false).itens;
  const qtd = poolSorteioExclusivoListagem(visiveis, aba).length;
  return (
    `<span data-exc-sorteios>` +
    botaoSortearExclusivoListagem(tipo, qtd) +
    `</span>`
  );
}

/** Menu compacto de ações secundárias (exportar / imprimir / duelo). */
function htmlMaisAcoesExclusivos(
  marcasVisiveis: readonly MarcaExclusiva[],
  marcasAba: readonly MarcaExclusiva[],
  categoria: CategoriaExclusivos | "todas",
): string {
  const tipo = tipoExclusivoDaCategoria(categoria);
  const qtdDuelo =
    marcasVisiveis.length >= 2 ? marcasVisiveis.length : marcasAba.length;
  const duelo = botaoSortearDueloExclusivos(qtdDuelo, tipo);
  return (
    `<details class="exc-mais-acoes">` +
    `<summary class="exc-mais-acoes-resumo">Mais ações</summary>` +
    `<div class="exc-mais-acoes-corpo" role="group" aria-label="Mais ações">` +
    `${botaoCopiarLink()}` +
    `${botaoCopiarResumo()}` +
    `${botaoBaixarCsv()}` +
    `${botaoBaixarCartao()}` +
    `${botaoImprimir()}` +
    (duelo || "") +
    `</div></details>`
  );
}

function rotuloTooltipComp(f: FatiaComposicaoExclusivos): string {
  const veic = formatarInteiro(f.veiculos);
  const marcas = formatarInteiro(f.marcas);
  const rotuloMarca = f.marcas === 1 ? "marca" : "marcas";
  return (
    `${f.rotulo}: ${veic} veículos · ${marcas} ${rotuloMarca} ` +
    `(${formatarPctComp(f.percentual)})`
  );
}

function rotuloTooltipPais(f: FatiaComposicaoPaisExclusivos): string {
  const veic = formatarInteiro(f.total);
  const marcas = formatarInteiro(f.marcas);
  const rotuloMarca = f.marcas === 1 ? "marca" : "marcas";
  return (
    `${f.nome}: ${veic} veículos · ${marcas} ${rotuloMarca} ` +
    `(${formatarPctComp(f.pct)})`
  );
}

function htmlBarraCategorias(fatias: readonly FatiaComposicaoExclusivos[]): {
  segmentos: string;
  legenda: string;
  aria: string;
} {
  const aria = `Composição por categoria: ${fatias
    .map((f) => `${f.rotulo} ${formatarPctComp(f.percentual)}`)
    .join("; ")}`;
  const segmentos = fatias
    .map((f) => {
      const tip = rotuloTooltipComp(f);
      return (
        `<button type="button" class="composicao-seg composicao-seg--${esc(f.id)} exc-comp-seg" ` +
        `style="flex-grow:${f.veiculos}" data-exc-comp-cat="${esc(f.id)}" ` +
        `title="${esc(tip)}" aria-label="${esc(`Filtrar por ${tip}`)}"></button>`
      );
    })
    .join("");
  const legenda = fatias
    .map((f) => {
      const tip = rotuloTooltipComp(f);
      const rotuloMarca = f.marcas === 1 ? "marca" : "marcas";
      return (
        `<li class="composicao-item">` +
        `<button type="button" class="exc-comp-legenda" data-exc-comp-cat="${esc(f.id)}" ` +
        `title="${esc(tip)}" aria-label="${esc(`Filtrar por ${tip}`)}">` +
        `<span class="composicao-ponto composicao-ponto--${esc(f.id)}" aria-hidden="true"></span>` +
        `<span class="composicao-rotulo">${esc(f.rotulo)}</span>` +
        `<span class="composicao-qtd">${esc(formatarInteiro(f.veiculos))} · ${esc(formatarInteiro(f.marcas))} ${rotuloMarca}</span>` +
        `<span class="composicao-pct">${esc(formatarPctComp(f.percentual))}</span>` +
        `</button></li>`
      );
    })
    .join("");
  return { segmentos, legenda, aria };
}

function htmlBarraPaises(fatias: readonly FatiaComposicaoPaisExclusivos[]): {
  segmentos: string;
  legenda: string;
  aria: string;
} {
  const aria = `Composição por país de origem: ${fatias
    .map((f) => `${f.nome} ${formatarPctComp(f.pct)}`)
    .join("; ")}`;
  const segmentos = fatias
    .map((f) => {
      const tip = rotuloTooltipPais(f);
      return (
        `<button type="button" class="composicao-seg composicao-seg--pais-${esc(f.slug)} exc-comp-seg" ` +
        `style="flex-grow:${f.total}" data-exc-comp-pais="${esc(f.slug)}" ` +
        `title="${esc(tip)}" aria-label="${esc(`Filtrar por ${tip}`)}"></button>`
      );
    })
    .join("");
  const legenda = fatias
    .map((f) => {
      const tip = rotuloTooltipPais(f);
      const rotuloMarca = f.marcas === 1 ? "marca" : "marcas";
      return (
        `<li class="composicao-item">` +
        `<button type="button" class="exc-comp-legenda" data-exc-comp-pais="${esc(f.slug)}" ` +
        `title="${esc(tip)}" aria-label="${esc(`Filtrar por ${tip}`)}">` +
        `<span class="composicao-ponto composicao-ponto--pais-${esc(f.slug)}" aria-hidden="true"></span>` +
        `<span class="composicao-rotulo">${esc(f.nome)}</span>` +
        `<span class="composicao-qtd">${esc(formatarInteiro(f.total))} · ${esc(formatarInteiro(f.marcas))} ${rotuloMarca}</span>` +
        `<span class="composicao-pct">${esc(formatarPctComp(f.pct))}</span>` +
        `</button></li>`
      );
    })
    .join("");
  return { segmentos, legenda, aria };
}

/**
 * Barra empilhada interativa: por categoria e/ou por país de origem,
 * conforme o recorte (respeita busca/raridades/país/categoria já filtrados).
 * Com ≥ 2 grupos nos dois eixos, mostra toggle; com só um eixo, exibe direto.
 */
function secaoComposicao(m: ExclusivosMontados): string {
  const fatiasCat = composicaoCategoriasExclusivas(m.marcas);
  const fatiasPais = composicaoPaisesExclusivos(m.marcas);
  const temCat = fatiasCat.length >= 2;
  const temPais = fatiasPais.length >= 2;
  if (!temCat && !temPais) return "";

  const modo: ModoComposicaoExc =
    temCat && temPais ? modoComposicaoExc : temCat ? "categoria" : "pais";
  const mostrarToggle = temCat && temPais;
  const titulo =
    modo === "categoria"
      ? "Composição por categoria"
      : "Composição por país de origem";
  const barra =
    modo === "categoria"
      ? htmlBarraCategorias(fatiasCat)
      : htmlBarraPaises(fatiasPais);

  const toggle = mostrarToggle
    ? `<div class="exc-comp-modos" role="group" aria-label="Modo da composição">` +
      `<button type="button" class="exc-comp-modo${modo === "categoria" ? " ativo" : ""}" ` +
      `data-exc-comp-modo="categoria"` +
      (modo === "categoria"
        ? ' aria-pressed="true"'
        : ' aria-pressed="false"') +
      `>Por categoria</button>` +
      `<button type="button" class="exc-comp-modo${modo === "pais" ? " ativo" : ""}" ` +
      `data-exc-comp-modo="pais"` +
      (modo === "pais" ? ' aria-pressed="true"' : ' aria-pressed="false"') +
      `>Por país de origem</button>` +
      `</div>`
    : "";

  return (
    `<details class="exc-bloco-recolhivel exc-comp-wrap">` +
    `<summary class="exc-bloco-recolhivel-resumo">${esc(titulo)}</summary>` +
    `<section class="composicao-frota exc-comp" aria-label="${esc(titulo)}">` +
    `<div class="exc-comp-cabeca">` +
    `<h3 class="composicao-titulo">${esc(titulo)}</h3>` +
    toggle +
    `</div>` +
    `<div class="composicao-barra" role="group" aria-label="${esc(barra.aria)}">${barra.segmentos}</div>` +
    `<ul class="composicao-legenda">${barra.legenda}</ul>` +
    `</section></details>`
  );
}

function chipsFiltro(estado: EstadoExclusivos): string {
  if (ehCategoriaMoto(estado.categoria)) return "";
  return (
    '<div class="rm-presets exc-filtros" role="group" aria-label="Filtrar por categoria de carros">' +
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

/** Contexto de rótulos para chips/SEO a partir de `dados.municipios` + REGIOES. */
function ctxLugarExclusivos(
  estado: EstadoExclusivos,
  municipios: Dados["municipios"],
): {
  nomeCidade: string | null;
  ufCidade: string | null;
  nomeRegiao: string | null;
} {
  return ctxLugarExclusivosDeMunicipios(estado, municipios);
}

function opcoesPais(
  paises: readonly PaisExclusivo[],
  selecionado: string,
): string {
  const todos =
    `<option value=""` +
    (selecionado === "" ? " selected" : "") +
    `>Todos os países</option>`;
  const opts = paises
    .map((p) => {
      const rotulo = `${p.nome} (${formatarInteiro(p.marcas)})`;
      return (
        `<option value="${esc(p.slug)}"` +
        (selecionado === p.slug ? " selected" : "") +
        `>${esc(rotulo)}</option>`
      );
    })
    .join("");
  const extra =
    selecionado && !paises.some((p) => p.slug === selecionado)
      ? `<option value="${esc(selecionado)}" selected>${esc(
          (nomePaisExclusivo(selecionado) ?? selecionado) + " (0)",
        )}</option>`
      : "";
  return todos + opts + extra;
}

function opcoesRegiao(selecionado: string): string {
  const todos =
    `<option value=""` +
    (selecionado === "" ? " selected" : "") +
    `>Todas as regiões</option>`;
  return (
    todos +
    REGIOES.map(
      (r) =>
        `<option value="${esc(r.slug)}"${r.slug === selecionado ? " selected" : ""}>${esc(r.nome)}</option>`,
    ).join("")
  );
}

function opcoesUf(selecionado: string, regiao: string): string {
  const ufs = (
    regiao
      ? (REGIOES.find((r) => r.slug === regiao)?.ufs ?? [])
      : REGIOES.flatMap((r) => r.ufs)
  ).slice();
  ufs.sort((a, b) => a.localeCompare(b, "pt-BR"));
  const todos =
    `<option value=""` +
    (selecionado === "" ? " selected" : "") +
    `>Todos os estados</option>`;
  return (
    todos +
    ufs
      .map(
        (uf) =>
          `<option value="${esc(uf)}"${uf === selecionado ? " selected" : ""}>${esc(uf)}</option>`,
      )
      .join("")
  );
}

/**
 * Chips rápidos de raridade (Todos · 1 único · 2 a 5 · 6 a 10).
 * `aria-pressed` + alvo ≥ 44px (CSS). Sincroniza com `?raridade=`.
 */
function chipsRaridadeHtml(estado: EstadoExclusivos): string {
  return (
    `<div class="exc-raridade-chips" role="group" aria-label="Filtrar por faixa de raridade">` +
    chipsRaridadeExclusivos(estado)
      .map((c) => {
        return (
          `<button type="button" class="exc-raridade-chip${c.ativo ? " ativo" : ""}" ` +
          `id="exc-raridade-${esc(c.id)}" data-exc-raridade="${esc(c.id)}"` +
          (c.ativo ? ' aria-pressed="true"' : ' aria-pressed="false"') +
          `>${esc(c.rotulo)}</button>`
        );
      })
      .join("") +
    `</div>`
  );
}

function controles(
  estado: EstadoExclusivos,
  qtdRaras: number,
  paises: readonly PaisExclusivo[],
  opcoes: {
    sorteiosHtml: string;
    maisAcoesHtml: string;
    /** Mantém o painel aberto após re-render (ex.: digitação na busca). */
    painelAberto?: boolean;
  },
): string {
  const contagem = qtdRaras > 0 ? ` (${formatarInteiro(qtdRaras)})` : "";
  const nFiltros = contarFiltrosSecundariosExclusivos(estado);
  const painelAberto = opcoes.painelAberto === true || nFiltros > 0;
  const tipo = tipoExclusivoDaCategoria(estado.categoria);
  /* Placeholder curto para caber em 360px; aria-label separa carros vs. motos. */
  const placeholder = "Buscar marca ou modelo…";
  const ariaBusca =
    tipo === "motos"
      ? "Buscar marca ou modelo em Motos exclusivas"
      : "Buscar marca ou modelo em Carros exclusivos";
  const badge =
    nFiltros > 0
      ? `<span class="exc-filtros-badge" aria-hidden="true">${esc(formatarInteiro(nFiltros))}</span>`
      : "";
  const ariaFiltros =
    nFiltros > 0 ? `Filtros (${formatarInteiro(nFiltros)} ativos)` : "Filtros";
  return (
    `<div class="exc-controles" data-exc-controles>` +
    `<div class="exc-toolbar" role="group" aria-label="Busca e ações">` +
    `<input type="search" id="exc-busca" class="exc-toolbar-busca" placeholder="${esc(placeholder)}" ` +
    `aria-label="${esc(ariaBusca)}" autocomplete="off" value="${esc(estado.busca)}" />` +
    htmlSelectOrdemToolbarExclusivos(estado.ordem) +
    `<input type="checkbox" id="exc-filtros-toggle" class="exc-filtros-toggle"` +
    `${painelAberto ? " checked" : ""} />` +
    `<label class="exc-filtros-btn" for="exc-filtros-toggle" aria-label="${esc(ariaFiltros)}">` +
    `Filtros${badge}</label>` +
    opcoes.sorteiosHtml +
    opcoes.maisAcoesHtml +
    `</div>` +
    `<div class="exc-filtros-painel" id="exc-filtros-painel">` +
    chipsFiltro(estado) +
    chipsRaridadeHtml(estado) +
    `<div class="exc-filtros-painel-grades">` +
    `<label class="controle">País <select id="exc-pais" aria-label="País de origem">` +
    opcoesPais(paises, estado.pais) +
    `</select></label>` +
    `<label class="controle">Região <select id="exc-regiao" aria-label="Região">` +
    opcoesRegiao(estado.regiao) +
    `</select></label>` +
    `<label class="controle">Estado <select id="exc-uf" aria-label="Estado">` +
    opcoesUf(estado.uf, estado.regiao) +
    `</select></label>` +
    `</div>` +
    `<div class="exc-filtros-painel-checks">` +
    `<label class="rm-favoritas"><input type="checkbox" id="exc-raras"` +
    (estado.raras ? " checked" : "") +
    ` /> Só raridades (&lt; ${LIMIAR_RARIDADE})${esc(contagem)}</label>` +
    htmlCheckboxComModelo({
      id: "exc-com-modelo",
      checked: estado.comModelo,
    }) +
    `</div></div></div>`
  );
}

function chipsComparativos(m: ExclusivosMontados): string {
  if (!m.comparativos.length) return "";
  return (
    `<div class="rm-presets exc-comparativos" role="list">` +
    m.comparativos
      .map(
        (c) =>
          `<a class="preset-chip" role="listitem" href="${esc(c.href)}">${esc(c.titulo)}</a>`,
      )
      .join("") +
    `</div>`
  );
}

/**
 * "Comparar top 3" + chips de comparativos prontos, recolhidos por padrão
 * para a primeira tabela ficar acima da dobra.
 */
export function htmlComparativosRecolhidosExclusivos(
  m: ExclusivosMontados,
  comModelo = false,
): string {
  const atalho = atalhoComparar(m, comModelo);
  const chips = chipsComparativos(m);
  if (!atalho && !chips) return "";
  return (
    `<details class="exc-bloco-recolhivel exc-comparativos-wrap">` +
    `<summary class="exc-bloco-recolhivel-resumo">Comparativos prontos</summary>` +
    `<div class="exc-comparativos-corpo">` +
    `<p class="exc-intro">Abra o comparador de marcas com um clique.</p>` +
    atalho +
    chips +
    `</div></details>`
  );
}

/**
 * Barra compacta de 1 linha: composição + comparativos (ambos `<details>`).
 */
export function htmlBarraSecundariaExclusivos(
  m: ExclusivosMontados,
  comModelo = false,
): string {
  const composicao = secaoComposicao(m);
  const comparativos = htmlComparativosRecolhidosExclusivos(m, comModelo);
  if (!composicao && !comparativos) return "";
  return (
    `<div class="exc-barra-secundaria">` + composicao + comparativos + `</div>`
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

/**
 * Célula de marca/modelo na tabela de `#/exclusivos`:
 * link principal limpo + selos compactos; modelos e “Ver no mapa”
 * sob divulgação progressiva (sem empilhar “Ver marca” duplicado).
 */
export function htmlCelulaMarcaExclusiva(
  marca: MarcaExclusiva,
  comModelo: boolean,
): string {
  const mapa = linkMapaVeiculo(window.location.pathname, marca.slug);
  const raroBadge = badgeRaridadeExclusivos(marca.total);
  const selo = raroBadge
    ? `<span class="exc-badge-raridade exc-badge-raridade--${raroBadge.nivel}">${esc(raroBadge.rotulo)}</span>`
    : marca.raridade
      ? `<span class="exc-selo">Raridade</span>`
      : "";
  const pegada =
    marca.qtdCidades != null && marca.qtdUfs != null
      ? `<span class="exc-badge-geo">Em ${esc(formatarInteiro(marca.qtdCidades))} ${marca.qtdCidades === 1 ? "cidade" : "cidades"} · ${esc(formatarInteiro(marca.qtdUfs))} ${marca.qtdUfs === 1 ? "UF" : "UFs"}</span>`
      : "";
  const local =
    marca.totalLocal != null && marca.totalLocal > 0
      ? `<span class="exc-badge-geo exc-badge-local">${esc(formatarInteiro(marca.totalLocal))} ${marca.totalLocal === 1 ? "unidade" : "unidades"} nesta cidade</span>`
      : "";
  const selos = [selo, pegada, local].filter(Boolean).join("");
  const hrefMarca = hashMarca(marca.slug, { comModelo });
  const top = listaTopModelos(marca);
  const resumoMais = top ? "Modelos e mapa" : "Ver no mapa";
  return (
    `<div class="exc-celula-marca">` +
    `<div class="exc-celula-marca-principal">` +
    `<a href="${esc(hrefMarca)}" class="exc-nome-link">${esc(marca.nome)}</a>` +
    (selos ? `<span class="exc-celula-marca-selos">${selos}</span>` : "") +
    `</div>` +
    `<details class="exc-celula-marca-mais">` +
    `<summary class="exc-celula-marca-mais-resumo">${esc(resumoMais)}</summary>` +
    `<div class="exc-celula-marca-mais-corpo">` +
    (top ? top : "") +
    `<p class="exc-acoes">` +
    `<a class="exc-celula-marca-mapa" href="${esc(mapa)}">Ver no mapa</a>` +
    `</p>` +
    `</div>` +
    `</details>` +
    `</div>`
  );
}

function botaoOrdemExclusivos(
  coluna: ColunaOrdemExclusivos,
  atual: EstadoOrdemExclusivos,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === atual.coluna;
  const aria = ativo ? (atual.crescente ? "ascending" : "descending") : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar exc-ordenar${numerico ? "" : " exc-ordenar-nome"}${ativo ? " ativo" : ""}" data-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.crescente ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function linhaMarcaExclusiva(
  marca: MarcaExclusiva,
  maxTotal: number,
  totalSegmento: number,
  comModelo: boolean,
): string {
  const pctBarra = maxTotal > 0 ? (marca.total / maxTotal) * 100 : 0;
  const pctSeg = pctSegmentoExclusivo(marca.total, totalSegmento);
  return (
    `<tr>` +
    `<th scope="row">` +
    htmlCelulaMarcaExclusiva(marca, comModelo) +
    `</th>` +
    `<td data-rotulo="País">${renderizarOrigemClicavel(marca.origem)}</td>` +
    `<td class="num" data-rotulo="Veículos">${esc(formatarInteiro(marca.total))}</td>` +
    `<td class="num" data-rotulo="% do segmento">${pctSeg === null ? "–" : esc(formatarPct(pctSeg, 2))}</td>` +
    `<td class="num" data-rotulo="Modelos">${esc(formatarInteiro(marca.qtdModelos))}</td>` +
    `<td class="num" data-rotulo="Raridade">${marca.raridade ? "sim" : "não"}</td>` +
    `<td class="num" data-rotulo="Cidades">${marca.qtdCidades != null ? esc(formatarInteiro(marca.qtdCidades)) : "–"}</td>` +
    `<td class="barra-celula"><span class="barra" style="width:${pctBarra.toFixed(1)}%"></span></td>` +
    `</tr>`
  );
}

function cabecalhoTabelaExclusivos(ordem: EstadoOrdemExclusivos): string {
  return (
    `<thead><tr>` +
    botaoOrdemExclusivos("marca", ordem, "Marca", false) +
    botaoOrdemExclusivos("pais", ordem, "País", false) +
    botaoOrdemExclusivos("veiculos", ordem, "Veículos") +
    botaoOrdemExclusivos("pct", ordem, "% do segmento") +
    botaoOrdemExclusivos("modelos", ordem, "Modelos") +
    botaoOrdemExclusivos("raridade", ordem, "Raridade") +
    botaoOrdemExclusivos("cidades", ordem, "Cidades") +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead>`
  );
}

function tabelaMarcasExclusivos(
  marcas: readonly MarcaExclusiva[],
  ordem: EstadoOrdemExclusivos,
  totalSegmento: number,
  comModelo: boolean,
): string {
  if (!marcas.length) return "";
  const max = Math.max(...marcas.map((m) => m.total));
  return (
    `<div class="tabela-rolagem">` +
    `<table class="tabela tabela-cartoes exc-tabela-marcas">` +
    cabecalhoTabelaExclusivos(ordem) +
    `<tbody>` +
    marcas
      .map((m) => linhaMarcaExclusiva(m, max, totalSegmento, comModelo))
      .join("") +
    `</tbody></table></div>`
  );
}

function secaoTabelaMarcas(
  titulo: string,
  marcas: readonly MarcaExclusiva[],
  estado: EstadoExclusivos,
  totalSegmento: number,
  catAttr?: string,
): string {
  const attr = catAttr ? ` data-exc-cat="${esc(catAttr)}"` : "";
  return (
    `<section class="secao exc-secao"${attr}>` +
    `<h3>${esc(titulo)}</h3>` +
    tabelaMarcasExclusivos(
      marcas,
      estado.ordem,
      totalSegmento,
      estado.comModelo,
    ) +
    `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use Ordenar por). O CSV acompanha o filtro e a ordem ativa.</p>` +
    `</section>`
  );
}

function filtroAtivo(estado: EstadoExclusivos): boolean {
  return temFiltrosListagemExclusivosAtivos(estado);
}

function soBuscaAtiva(estado: EstadoExclusivos): boolean {
  return (
    estado.busca.trim() !== "" &&
    !estado.raras &&
    !estado.comModelo &&
    estado.pais.trim() === "" &&
    estado.regiao.trim() === "" &&
    estado.uf.trim() === "" &&
    estado.cidade.trim() === "" &&
    estado.faixaRaridade === "todos"
  );
}

/**
 * Estado vazio amigável. Com filtro de cidade e UF conhecida, oferece
 * "Ver todos no estado (UF)" além de Limpar filtros.
 */
function vazioFiltrado(
  estado: EstadoExclusivos,
  ctx: { ufCidade: string | null } = { ufCidade: null },
): string {
  if (soBuscaAtiva(estado)) {
    return (
      `<p class="rm-vazio">Nenhuma marca corresponde a este filtro. ` +
      botaoLimparFiltrosExclusivos("Limpar filtro") +
      `</p>`
    );
  }
  const ufFallback = (
    estado.uf.trim() || (ctx.ufCidade ?? "").trim()
  ).toUpperCase();
  const verEstado =
    estado.cidade.trim() && ufFallback
      ? ` <a class="exc-vazio-estado" href="${esc(hashExclusivosUf(ufFallback))}">Ver todos no estado (${esc(ufFallback)})</a>`
      : "";
  return (
    `<p class="rm-vazio">Nenhum modelo exclusivo encontrado com estes filtros.` +
    verEstado +
    ` ` +
    botaoLimparFiltrosExclusivos("Limpar filtros") +
    `</p>`
  );
}

function contagemMarcasCatalogo(
  filtrados: number,
  totalSemBusca: number,
  filtrando: boolean,
): string {
  return `<p class="nota" data-exc-marcas-contagem aria-live="polite">${esc(
    textoContagemMarcasExclusivos(filtrados, totalSemBusca, filtrando),
  )}</p>`;
}

/**
 * Total de referência da contagem ao vivo: sem `?q=` nem `?raridade=` quando
 * a listagem está filtrada por busca/raridade; mantém país/geo/`raras`/etc.
 */
function totalReferenciaListagemExclusivos(
  base: ExclusivosMontados,
  estado: EstadoExclusivos,
  geoPorSlug: ReadonlyMap<string, IndiceGeoMarcaExclusivo>,
  filtradoLen: number,
): number {
  if (!filtrandoListagemExclusivos(estado)) return filtradoLen;
  return montarFiltradoComGeo(
    base,
    { ...estado, busca: "", faixaRaridade: "todos" },
    geoPorSlug,
  ).marcas.length;
}

function corpo(
  m: ExclusivosMontados,
  estado: EstadoExclusivos,
  totalSemBusca: number,
  ctxVazio: { ufCidade: string | null } = { ufCidade: null },
): string {
  const filtrando = filtrandoListagemExclusivos(estado);
  const contagem = contagemMarcasCatalogo(
    m.marcas.length,
    totalSemBusca,
    filtrando,
  );
  if (!m.marcas.length) {
    if (filtroAtivo(estado)) return contagem + vazioFiltrado(estado, ctxVazio);
    return m.categoria === "todas"
      ? `<p class="nota">Nenhuma marca exclusiva encontrada no índice.</p>`
      : `<p class="nota">Nenhuma marca desta categoria no índice atual.</p>`;
  }
  const totalSeg = m.resumo.totalVeiculos;
  if (m.categoria === "todas") {
    return (
      contagem +
      m.grupos
        .map((g) =>
          secaoTabelaMarcas(g.rotulo, g.marcas, estado, totalSeg, g.id),
        )
        .join("")
    );
  }
  const rotulo =
    CATALOGO_EXCLUSIVOS.find((c) => c.id === m.categoria)?.rotulo ??
    "Marcas exclusivas";
  return contagem + secaoTabelaMarcas(rotulo, m.marcas, estado, totalSeg);
}

function opcoesOrdemModelosExclusivos(
  ordem: EstadoOrdemModelosExclusivos,
): string {
  return ORDENS_MODELOS_EXCLUSIVOS.map(
    (o) =>
      `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
  ).join("");
}

function cartaoModeloExclusivo(
  item: ItemModeloExclusivo,
  i: number,
  indice: IndiceMM,
  pegada: PegadaExclusivo | null,
  detalheAtivo: string,
): string {
  const chave = `${item.marcaSlug}/${item.modeloSlug}`;
  const aberto = detalheAtivo === chave;
  const badges = htmlBadgesLinhaModelo(item.total, pegada);
  const unidades =
    item.total === 1 ? "1 unidade" : `${formatarInteiro(item.total)} unidades`;
  return (
    `<li class="exc-cartao-modelo${aberto ? " exc-cartao-modelo--aberto" : ""}" ` +
    `data-exc-modelo-chave="${esc(chave)}">` +
    `<span class="exc-cartao-modelo-pos" aria-hidden="true">${esc(formatarInteiro(i + 1))}</span>` +
    `<span class="exc-cartao-modelo-foto" data-foto-mini="${esc(chaveModelo(indice, item.modeloId))}"></span>` +
    `<div class="exc-cartao-modelo-corpo">` +
    `<button type="button" class="exc-modelo-detalhe-btn" data-exc-abrir-detalhe="${esc(chave)}" ` +
    `aria-expanded="${aberto ? "true" : "false"}" ` +
    `aria-controls="exc-painel-detalhe">` +
    `${esc(item.modeloNome)}</button>` +
    `<a class="exc-cartao-modelo-marca" href="${esc(item.hrefMarca)}">${esc(item.marcaNome)}</a>` +
    badges +
    `<p class="exc-cartao-modelo-total">${esc(unidades)}</p>` +
    `</div></li>`
  );
}

function secaoTopModelos(
  indice: IndiceMM,
  m: ExclusivosMontados,
  expandido: boolean,
  comModelo = false,
  ordem: EstadoOrdemModelosExclusivos = ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
  busca = "",
  pegadasPorModelo: ReadonlyMap<string, PegadaExclusivo> = new Map(),
  detalheAtivo = "",
  painelHtml = "",
): string {
  const limite = expandido ? LIMITE_MODELOS_EXPANDIDO : LIMITE_MODELOS_PADRAO;
  const { itens: todos, totalModelos } = topModelosExclusivos(
    indice,
    m.marcas,
    Infinity,
    comModelo,
  );
  if (!todos.length && !busca.trim() && !painelHtml) return "";

  const filtrando = Boolean(busca.trim());
  const filtrados = filtrarModelosExclusivos(todos, busca);
  const ordenados = ordenarLinhasModelosExclusivos(filtrados, ordem);
  const itens = ordenados.slice(0, limite);
  const compararTop3 = linkCompararTopModelosExclusivos(ordenados);

  const nTop = itens.length;
  const meta =
    `Top ${esc(formatarInteiro(nTop))} de ` +
    `${esc(formatarInteiro(filtrando ? filtrados.length : totalModelos))} ` +
    ((filtrando ? filtrados.length : totalModelos) === 1
      ? "modelo registrado"
      : "modelos registrados") +
    `. Clique no nome para abrir o painel com localização e perfil da frota local.`;
  const nCmp = Math.min(3, ordenados.length);
  const comparar = compararTop3
    ? `<a class="cmp-link-cidade" href="${esc(compararTop3)}">${esc(
        nCmp === 2 ? "Comparar top 2 modelos" : "Comparar top 3 modelos",
      )}</a>`
    : "";
  const modeloAleatorio = botaoModeloAleatorioExclusivos(ordenados);
  const dueloModelos = botaoSortearDueloModelosExclusivos(ordenados);
  const atalhosSorteioModelos =
    modeloAleatorio || dueloModelos
      ? `<span class="exc-modelos-sorteios" data-exc-modelos-sorteios>` +
        modeloAleatorio +
        (modeloAleatorio && dueloModelos ? " · " : "") +
        dueloModelos +
        `</span>`
      : "";
  const atalhosAcoes = comparar + atalhosSorteioModelos;

  const baseParaMais = filtrando ? filtrados.length : totalModelos;
  const btnMais =
    baseParaMais > LIMITE_MODELOS_PADRAO
      ? `<button type="button" class="copiar-link exc-modelos-mais" data-exc-modelos-mais>` +
        (expandido
          ? `Mostrar só top ${LIMITE_MODELOS_PADRAO}`
          : baseParaMais <= LIMITE_MODELOS_EXPANDIDO
            ? `Ver todos os ${esc(formatarInteiro(baseParaMais))} modelos`
            : `Ver top ${LIMITE_MODELOS_EXPANDIDO} modelos`) +
        `</button>`
      : "";
  const btnCsv =
    ordenados.length > 0 || filtrando
      ? `<button type="button" class="copiar-link baixar-csv exc-modelos-csv" data-exc-modelos-csv` +
        (ordenados.length === 0 ? " disabled" : "") +
        ` title="Baixar os modelos deste recorte em CSV (filtro e ordem ativos)">` +
        `Baixar CSV (modelos)</button>`
      : "";
  const vazio =
    filtrando && !ordenados.length
      ? `<p class="rm-vazio">Nenhum modelo corresponde a este filtro. ` +
        `<button type="button" class="filtro-limpar" data-exc-modelos-limpar>Limpar filtro</button></p>`
      : "";
  const acoes =
    btnMais || btnCsv || vazio
      ? `<div class="exc-modelos-acoes">${vazio}${
          btnMais || btnCsv
            ? `<p>${btnMais}${btnMais && btnCsv ? " · " : ""}${btnCsv}</p>`
            : ""
        }</div>`
      : "";
  const seletor =
    `<label class="controle br-ordem-seletor exc-modelos-ordem-seletor"><span>Ordenar por</span>` +
    `<select data-exc-modelos-ordem-sel aria-label="Ordenar modelos">` +
    opcoesOrdemModelosExclusivos(ordem) +
    `</select></label>`;
  const controlesMod =
    `<div class="lista-controles">` +
    `<label class="sr-only" for="exc-modelos-busca">Filtrar modelo ou marca</label>` +
    `<input id="exc-modelos-busca" type="search" data-exc-modelos-busca ` +
    `placeholder="Filtrar modelo ou marca..." autocomplete="off" ` +
    `aria-label="Filtrar modelo ou marca" value="${esc(busca)}" />` +
    seletor +
    `</div>` +
    `<p class="nota" data-exc-modelos-contagem aria-live="polite">${esc(
      textoContagemModelosExclusivos(filtrados.length, totalModelos, filtrando),
    )}</p>`;

  return (
    `<section class="secao exc-secao exc-modelos-top" data-exc-modelos-top aria-label="Modelos mais comuns neste recorte">` +
    `<div class="mm-subcabecalho">` +
    `<h3>Modelos mais comuns neste recorte</h3>` +
    atalhosAcoes +
    `</div>` +
    `<p class="exc-intro">${meta}</p>` +
    controlesMod +
    (ordenados.length
      ? `<ul class="exc-grade-modelos" aria-label="Lista de modelos exclusivos">` +
        itens
          .map((item, i) =>
            cartaoModeloExclusivo(
              item,
              i,
              indice,
              pegadasPorModelo.get(`${item.marcaSlug}/${item.modeloSlug}`) ??
                null,
              detalheAtivo,
            ),
          )
          .join("") +
        `</ul>`
      : "") +
    acoes +
    `<div id="exc-painel-detalhe" data-exc-painel-detalhe>${painelHtml}</div>` +
    `<p class="nota">Clique no nome do modelo para o painel completo (localização e perfil oficial da frota na cidade líder). O CSV acompanha o filtro e a ordem ativa.</p>` +
    `</section>`
  );
}

function blocoDinamico(
  indice: IndiceMM,
  m: ExclusivosMontados,
  estado: EstadoExclusivos,
  modelosExpandidos: boolean,
  ordemModelos: EstadoOrdemModelosExclusivos = ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
  buscaModelos = "",
  totalSemBusca = m.marcas.length,
  pegadasPorModelo: ReadonlyMap<string, PegadaExclusivo> = new Map(),
  painelHtml = "",
  ctxVazio: { ufCidade: string | null } = { ufCidade: null },
): string {
  return (
    htmlFaixaResumoExclusivos(m, estado.comModelo) +
    htmlBarraSecundariaExclusivos(m, estado.comModelo) +
    `<div data-exc-corpo>${corpo(m, estado, totalSemBusca, ctxVazio)}</div>` +
    secaoTopModelos(
      indice,
      m,
      modelosExpandidos,
      estado.comModelo,
      ordemModelos,
      buscaModelos,
      pegadasPorModelo,
      estado.detalhe,
      painelHtml,
    )
  );
}

/** Enriquece marcas com qtdCidades/qtdUfs (e totalLocal se `?cidade=` IBGE). */
function aplicarGeoNasMarcas(
  marcas: readonly MarcaExclusiva[],
  geoPorSlug: ReadonlyMap<string, IndiceGeoMarcaExclusivo>,
  cidadeIbge = "",
): MarcaExclusiva[] {
  if (!geoPorSlug.size) return [...marcas];
  const codigo = cidadeIbge.trim();
  const comLocal = ehCodigoIbgeMunicipio(codigo);
  return marcas.map((m) => {
    const g = geoPorSlug.get(m.slug);
    if (!g) return m;
    const totalLocal = comLocal
      ? (totalMarcaNaCidade(g, codigo) ?? undefined)
      : undefined;
    return {
      ...m,
      qtdCidades: g.pegada.qtdCidades,
      qtdUfs: g.pegada.qtdUfs,
      ...(totalLocal != null && totalLocal > 0 ? { totalLocal } : {}),
    };
  });
}

function montarFiltradoComGeo(
  base: ExclusivosMontados,
  estado: EstadoExclusivos,
  geoPorSlug: ReadonlyMap<string, IndiceGeoMarcaExclusivo>,
): ExclusivosMontados {
  const textoLocalPorSlug = new Map<string, string>();
  for (const [slug, g] of geoPorSlug) textoLocalPorSlug.set(slug, g.textoLocal);

  const temFiltroGeo = Boolean(
    estado.regiao.trim() || estado.uf.trim() || estado.cidade.trim(),
  );
  const passaGeo =
    temFiltroGeo && geoPorSlug.size
      ? (slug: string) =>
          marcaCasaComGeo(geoPorSlug.get(slug), {
            regiao: estado.regiao,
            uf: estado.uf,
            cidade: estado.cidade,
          })
      : undefined;

  const comGeo: ExclusivosMontados = {
    ...base,
    grupos: base.grupos.map((g) => ({
      ...g,
      marcas: aplicarGeoNasMarcas(g.marcas, geoPorSlug, estado.cidade),
    })),
    marcas: aplicarGeoNasMarcas(base.marcas, geoPorSlug, estado.cidade),
  };

  return filtrarOrdenarExclusivos(comGeo, {
    ...estado,
    passaGeo,
    textoLocalPorSlug,
  });
}

function secaoGeoInicial(): string {
  return (
    `<section class="secao exc-geo" data-exc-geo>` +
    `<h3>Onde estão no Brasil?</h3>` +
    `<p class="exc-intro">Veja quais cidades e estados concentram os veículos deste recorte e a idade da frota.</p>` +
    `<button type="button" class="botao-mais exc-geo-carregar" data-exc-geo-carregar>` +
    `Carregar cidades e estados líderes</button>` +
    `</section>`
  );
}

function secaoGeoCarregando(): string {
  return (
    `<section class="secao exc-geo" data-exc-geo>` +
    `<h3>Onde estão no Brasil?</h3>` +
    renderizarSkeletonLista(5) +
    `</section>`
  );
}

function barraGeo(pct: number): string {
  const w = Math.max(0, Math.min(100, pct));
  return (
    `<span class="exc-barra exc-geo-barra" aria-hidden="true">` +
    `<span class="exc-barra-preenchida" style="width:${w.toFixed(1)}%"></span>` +
    `</span>`
  );
}

function botaoOrdemCidadesExclusivos(
  coluna: ColunaOrdemCidadesExclusivos,
  atual: EstadoOrdemCidadesExclusivos,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === atual.coluna;
  const aria = ativo ? (atual.crescente ? "ascending" : "descending") : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar${numerico ? "" : " exc-ordenar-nome"}${ativo ? " ativo" : ""}" data-exc-cidades-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.crescente ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function opcoesOrdemCidadesExclusivos(
  ordem: EstadoOrdemCidadesExclusivos,
): string {
  return ORDENS_CIDADES_EXCLUSIVOS.map(
    (o) =>
      `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
  ).join("");
}

function linhasTbodyCidadesGeo(
  cidades: readonly CidadeExclusivosGeo[],
  ordem: EstadoOrdemCidadesExclusivos,
): string {
  const valores = cidades.map((c) =>
    valorBarraCidadesExclusivos(c, ordem.coluna),
  );
  const max = Math.max(0, ...valores);
  return cidades
    .map((c, i) => {
      const v = valores[i]!;
      const pctBarra = max > 0 ? (v / max) * 100 : 0;
      const taxa = taxaPor100MilCidadeExclusivos(c);
      return (
        `<tr>` +
        `<th scope="row">${htmlNomeMunicipioExclusivos(c)}</th>` +
        `<td data-rotulo="UF">${esc(c.uf)}</td>` +
        `<td class="num" data-rotulo="Veículos">${esc(formatarInteiro(c.total))}</td>` +
        `<td class="num" data-rotulo="Por 100 mil hab.">${
          taxa === null ? "–" : esc(formatarDecimal(taxa))
        }</td>` +
        `<td class="num" data-rotulo="% do recorte">${esc(formatarPctConcentracao(c.pct))}</td>` +
        `<td class="barra-celula"><span class="barra" style="width:${pctBarra.toFixed(1)}%"></span></td>` +
        `</tr>`
      );
    })
    .join("");
}

function listaCidadesGeo(
  cidades: readonly CidadeExclusivosGeo[],
  ordem: EstadoOrdemCidadesExclusivos,
  opcoes: {
    totalRecorte: number;
    filtrados: number;
    busca?: string;
  },
): string {
  const busca = opcoes.busca ?? "";
  const filtrando = Boolean(busca.trim());
  if (!cidades.length && !filtrando && opcoes.totalRecorte === 0) {
    return `<p class="nota">Nenhuma cidade com veículos neste recorte.</p>`;
  }
  const seletor =
    `<label class="controle br-ordem-seletor exc-cidades-ordem-seletor"><span>Ordenar por</span>` +
    `<select data-exc-cidades-ordem-sel aria-label="Ordenar cidades">` +
    opcoesOrdemCidadesExclusivos(ordem) +
    `</select></label>`;
  const controles =
    `<div class="lista-controles">` +
    `<label class="sr-only" for="exc-cidades-busca">Filtrar cidade ou UF</label>` +
    `<input id="exc-cidades-busca" type="search" data-exc-cidades-busca ` +
    `placeholder="Filtrar cidade ou UF..." autocomplete="off" ` +
    `aria-label="Filtrar cidade ou UF" value="${esc(busca)}" />` +
    seletor +
    `</div>` +
    `<p class="nota" data-exc-cidades-contagem aria-live="polite">${esc(
      textoContagemCidadesExclusivos(
        opcoes.filtrados,
        opcoes.totalRecorte,
        filtrando,
      ),
    )}</p>`;

  if (!cidades.length) {
    return (
      controles +
      `<div class="rm-acoes exc-cidades-acoes">` +
      (filtrando
        ? `<p class="rm-vazio">Nenhuma cidade corresponde a este filtro. ` +
          `<button type="button" class="filtro-limpar" data-exc-cidades-limpar>Limpar filtro</button></p>`
        : `<p class="nota">Nenhuma cidade com veículos neste recorte.</p>`) +
      `</div>` +
      `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use Ordenar por). Comparar top e o CSV acompanham o filtro e a ordem ativa. Os chips Total / Por 100 mil hab. acompanham a coluna correspondente.</p>`
    );
  }

  return (
    controles +
    `<div class="tabela-rolagem">` +
    `<table class="tabela tabela-cartoes exc-tabela-cidades">` +
    `<thead><tr>` +
    botaoOrdemCidadesExclusivos("nome", ordem, "Município", false) +
    botaoOrdemCidadesExclusivos("uf", ordem, "UF", false) +
    botaoOrdemCidadesExclusivos("qtd", ordem, "Veículos") +
    botaoOrdemCidadesExclusivos("por100mil", ordem, "Por 100 mil hab.") +
    botaoOrdemCidadesExclusivos("pct", ordem, "% do recorte") +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead>` +
    `<tbody>` +
    linhasTbodyCidadesGeo(cidades, ordem) +
    `</tbody></table></div>` +
    `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use Ordenar por). Comparar top e o CSV acompanham o filtro e a ordem ativa. Os chips Total / Por 100 mil hab. acompanham a coluna correspondente.</p>`
  );
}

function botaoOrdemEstadosExclusivos(
  coluna: ColunaOrdemEstadosExclusivos,
  atual: EstadoOrdemEstadosExclusivos,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === atual.coluna;
  const aria = ativo ? (atual.crescente ? "ascending" : "descending") : "none";
  return (
    `<th scope="col"${numerico ? ' class="num"' : ""} aria-sort="${aria}">` +
    `<button type="button" class="br-ordenar${numerico ? "" : " exc-ordenar-nome"}${ativo ? " ativo" : ""}" data-exc-estados-ordem="${coluna}" aria-description="Ordenável">${esc(rotulo)}${
      ativo
        ? ` <span aria-hidden="true">${atual.crescente ? "▲" : "▼"}</span>`
        : ""
    }</button></th>`
  );
}

function opcoesOrdemEstadosExclusivos(
  ordem: EstadoOrdemEstadosExclusivos,
): string {
  return ORDENS_ESTADOS_EXCLUSIVOS.map(
    (o) =>
      `<option value="${o.valor}"${o.valor === ordem.coluna ? " selected" : ""}>${esc(o.rotulo)}</option>`,
  ).join("");
}

function listaEstadosGeo(
  estados: readonly EstadoExclusivosGeo[],
  ordem: EstadoOrdemEstadosExclusivos,
): string {
  if (!estados.length) {
    return `<p class="nota">Nenhum estado com veículos neste recorte.</p>`;
  }
  const valores = estados.map((e) =>
    valorBarraEstadosExclusivos(e, ordem.coluna),
  );
  const max = Math.max(0, ...valores);
  const seletor =
    `<label class="controle br-ordem-seletor exc-estados-ordem-seletor"><span>Ordenar por</span>` +
    `<select data-exc-estados-ordem-sel aria-label="Ordenar estados">` +
    opcoesOrdemEstadosExclusivos(ordem) +
    `</select></label>`;
  return (
    seletor +
    `<div class="tabela-rolagem">` +
    `<table class="tabela tabela-cartoes exc-tabela-estados">` +
    `<thead><tr>` +
    botaoOrdemEstadosExclusivos("nome", ordem, "Estado", false) +
    botaoOrdemEstadosExclusivos("total", ordem, "Veículos") +
    botaoOrdemEstadosExclusivos("por100mil", ordem, "Por 100 mil hab.") +
    botaoOrdemEstadosExclusivos("pct", ordem, "% do recorte") +
    botaoOrdemEstadosExclusivos("populacao", ordem, "População") +
    `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
    `</tr></thead>` +
    `<tbody>` +
    estados
      .map((e, i) => {
        const v = valores[i]!;
        const pctBarra = max > 0 ? (v / max) * 100 : 0;
        return (
          `<tr>` +
          `<th scope="row">` +
          `<a href="${esc(hashEstado(e.uf, "exclusivos"))}">${esc(e.nome)} (${esc(e.uf)})</a>` +
          `</th>` +
          `<td class="num" data-rotulo="Veículos">${esc(formatarInteiro(e.total))}</td>` +
          `<td class="num" data-rotulo="Por 100 mil hab.">${esc(formatarDecimal(e.por100Mil))}</td>` +
          `<td class="num" data-rotulo="% do recorte">${esc(formatarPctConcentracao(e.pct))}</td>` +
          `<td class="num" data-rotulo="População">${esc(formatarInteiro(e.populacao))}</td>` +
          `<td class="barra-celula"><span class="barra" style="width:${pctBarra.toFixed(1)}%"></span></td>` +
          `</tr>`
        );
      })
      .join("") +
    `</tbody></table></div>` +
    `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use Ordenar por). O CSV acompanha a ordem ativa.</p>`
  );
}

function listaRegioesGeo(regioes: readonly RegiaoExclusivosGeo[]): string {
  if (!regioes.length) {
    return `<p class="nota">Nenhuma região com veículos neste recorte.</p>`;
  }
  const max = Math.max(...regioes.map((r) => r.total));
  return (
    `<ol class="exc-geo-lista">` +
    regioes
      .map((r, i) => {
        const pctBarra = max > 0 ? (r.total / max) * 100 : 0;
        return (
          `<li class="exc-geo-item">` +
          `<span class="exc-geo-pos">${esc(formatarInteiro(i + 1))}.</span>` +
          `<a class="exc-geo-nome" href="${esc(hashRegiao(r.slug, "exclusivos"))}">${esc(r.nome)}</a>` +
          barraGeo(pctBarra) +
          `<span class="exc-geo-nums">` +
          `${esc(formatarInteiro(r.total))}` +
          ` · ${esc(formatarDecimal(r.por100Mil))}/100&nbsp;mil` +
          ` · ${esc(formatarPctConcentracao(r.pct))}` +
          `</span></li>`
        );
      })
      .join("") +
    `</ol>`
  );
}

function barraAnosCelula(v: number, max: number): string {
  return `<td class="barra-celula"><span class="barra" style="width:${max > 0 ? ((v / max) * 100).toFixed(1) : 0}%"></span></td>`;
}

const COL_GRAF_ANOS = `<th scope="col"><span class="sr-only">Gráfico</span></th>`;

function blocoAnosGeo(
  anosHist: Histograma | null,
  semAno: number,
  anoRef: number,
  anosBrasil: Histograma | null,
): string {
  if (!anosHist) return "";
  const r = resumirAnos(anosHist, anoRef);
  if (r.total <= 0) return "";
  const br = resumirAnos(anosBrasil, anoRef);
  const faixas = agruparAnos(anosHist, 5);
  const max = Math.max(...faixas.map((f) => f.qtd));
  const rotulo = (de: number, ate: number) =>
    de <= 1950
      ? `até ${ate}`
      : ate >= anoRef
        ? `${de} a ${anoRef}`
        : `${de} a ${ate}`;
  return (
    `<div class="exc-geo-bloco">` +
    `<h4>Anos de fabricação neste recorte</h4>` +
    `<p>Idade média de <strong>${anos(r.idadeMedia)}</strong> (frota do Brasil: <strong>${anos(br.idadeMedia)}</strong>). Ano mais comum: <strong>${r.anoMaisComum ?? "–"}</strong>. ` +
    `${pct(r.ate5, 1)} têm até 5 anos e ${pct(r.mais20, 1)} têm mais de 20.</p>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead><tr><th scope="col">Ano de fabricação</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">%</th>${COL_GRAF_ANOS}</tr></thead><tbody>` +
    faixas
      .map(
        (f) =>
          `<tr><th scope="row">${rotulo(f.de, f.ate)}</th><td class="num">${formatarInteiro(f.qtd)}</td><td class="num" data-rotulo="%">${pct(f.qtd, r.total)}</td>${barraAnosCelula(f.qtd, max)}</tr>`,
      )
      .join("") +
    `</tbody></table></div>` +
    (semAno > 0
      ? `<p class="nota">${esc(formatarInteiro(semAno))} veículos sem ano informado.</p>`
      : "") +
    `</div>`
  );
}

function secaoGeoResultado(
  agg: AgregacaoExclusivosGeo,
  ordemCidades: EstadoOrdemCidadesExclusivos,
  ordemEstados: EstadoOrdemEstadosExclusivos,
  cidadesExpandidas: boolean,
  estadosExpandidos: boolean,
  anosHist: Histograma | null,
  semAno: number,
  anoRef: number,
  anosBrasil: Histograma | null,
  buscaCidades = "",
): string {
  const cidadesFiltradas = filtrarCidadesExclusivos(
    agg.cidadesPorTotal,
    buscaCidades,
  );
  const todasCidades = ordenarLinhasCidadesExclusivos(
    cidadesFiltradas,
    ordemCidades,
  );
  const todosEstados = ordenarLinhasEstadosExclusivos(
    agg.estados,
    ordemEstados,
  );
  const limCid = cidadesExpandidas
    ? TOP_EXPANDIDO_CIDADES_EXCLUSIVOS_GEO
    : TOP_UI_EXCLUSIVOS_GEO;
  const cidades = todasCidades.slice(0, limCid);
  const estados = estadosExpandidos
    ? todosEstados
    : todosEstados.slice(0, TOP_UI_EXCLUSIVOS_GEO);
  const cmpCid = atalhoCompararTopCidadesExclusivos(todasCidades);
  const botaoCidAleatoria = botaoCidadeAleatoriaExclusivos(todasCidades);
  const botaoCidDuelo = botaoSortearDueloCidadesExclusivos(todasCidades);
  const hrefEst = linkCompararTopEstadosExclusivos(todosEstados);
  const botaoEstAleatoria = botaoEstadoAleatorioExclusivos(todosEstados);
  const botaoEstDuelo = botaoSortearDueloEstadosExclusivos(todosEstados);
  const hrefReg = linkCompararRegioesExclusivos(agg.regioes);
  const nEst = Math.min(3, todosEstados.length);
  const nReg = Math.min(3, agg.regioes.length);
  const tituloCid = cidadesExpandidas
    ? `Cidades líderes (Top ${TOP_EXPANDIDO_CIDADES_EXCLUSIVOS_GEO})`
    : `Cidades líderes (Top ${TOP_UI_EXCLUSIVOS_GEO})`;
  const tituloEst = estadosExpandidos
    ? "Estados líderes"
    : `Estados líderes (Top ${TOP_UI_EXCLUSIVOS_GEO})`;
  const chipAtivo =
    ordemCidades.coluna === "por100mil"
      ? "por100mil"
      : ordemCidades.coluna === "qtd"
        ? "total"
        : null;
  const chip = (valor: ModoGeo, rotulo: string) =>
    `<button type="button" class="preset-chip${chipAtivo === valor ? " ativo" : ""}" ` +
    `data-exc-geo-modo="${valor}"` +
    (chipAtivo === valor ? ' aria-pressed="true"' : ' aria-pressed="false"') +
    `>${esc(rotulo)}</button>`;

  const filtrandoCid = Boolean(buscaCidades.trim());
  const btnMaisCid =
    todasCidades.length > TOP_UI_EXCLUSIVOS_GEO
      ? `<button type="button" class="copiar-link exc-geo-mais" data-exc-geo-mais-cidades>` +
        (cidadesExpandidas
          ? `Voltar ao top ${TOP_UI_EXCLUSIVOS_GEO}`
          : `Ver top ${TOP_EXPANDIDO_CIDADES_EXCLUSIVOS_GEO}`) +
        `</button>`
      : "";
  const btnCsv =
    todasCidades.length > 0 || filtrandoCid
      ? `<button type="button" class="copiar-link baixar-csv exc-geo-csv" data-exc-geo-csv` +
        (todasCidades.length === 0 ? " disabled" : "") +
        ` title="Baixar as cidades deste recorte em CSV (filtro e ordem ativos)">` +
        `Baixar CSV (cidades)</button>`
      : "";
  const acoesCid =
    btnMaisCid || btnCsv
      ? `<p class="exc-geo-acoes">${btnMaisCid}${btnMaisCid && btnCsv ? " · " : ""}${btnCsv}</p>`
      : "";

  const btnMaisEst =
    todosEstados.length > TOP_UI_EXCLUSIVOS_GEO
      ? `<button type="button" class="copiar-link exc-geo-mais" data-exc-geo-mais-estados>` +
        (estadosExpandidos
          ? `Voltar ao top ${TOP_UI_EXCLUSIVOS_GEO}`
          : `Ver todos os estados (${esc(formatarInteiro(todosEstados.length))})`) +
        `</button>`
      : "";
  const btnCsvEst =
    todosEstados.length > 0
      ? `<button type="button" class="copiar-link baixar-csv exc-geo-csv" data-exc-geo-csv-estados ` +
        `title="Baixar todos os estados deste recorte em CSV (para Excel)">` +
        `Baixar CSV (estados)</button>`
      : "";
  const acoesEst =
    btnMaisEst || btnCsvEst
      ? `<p class="exc-geo-acoes">${btnMaisEst}${btnMaisEst && btnCsvEst ? " · " : ""}${btnCsvEst}</p>`
      : "";

  return (
    `<section class="secao exc-geo" data-exc-geo data-exc-geo-pronto>` +
    `<h3>Onde estão no Brasil?</h3>` +
    `<p class="exc-geo-resumo">` +
    (agg.cidadesComRegistro === 0
      ? "Nenhuma cidade do Brasil tem veículos deste recorte."
      : agg.cidadesComRegistro === 1
        ? "1 cidade do Brasil tem ao menos 1 veículo deste recorte."
        : `${esc(formatarInteiro(agg.cidadesComRegistro))} cidades do Brasil têm ao menos 1 veículo deste recorte.`) +
    `</p>` +
    `<div class="exc-geo-bloco">` +
    `<div class="exc-geo-subcab">` +
    `<h4>${esc(tituloCid)}</h4>` +
    (cmpCid
      ? `<a class="cmp-link-cidade" data-exc-cidades-comparar href="${esc(cmpCid.href)}">${esc(cmpCid.rotulo)}</a>`
      : "") +
    botaoCidAleatoria +
    botaoCidDuelo +
    `</div>` +
    `<div class="rm-presets exc-geo-modos" role="group" aria-label="Ordenar cidades por">` +
    chip("total", "Total") +
    chip("por100mil", "Por 100 mil hab.") +
    `</div>` +
    (ordemCidades.coluna === "por100mil"
      ? `<p class="nota exc-geo-nota">Municípios com ${esc(formatarInteiro(POP_MINIMA_EXCLUSIVOS_PER_CAPITA))} hab. ou mais entram na taxa; os demais ficam no fim (–).</p>`
      : "") +
    listaCidadesGeo(cidades, ordemCidades, {
      totalRecorte: agg.cidadesPorTotal.length,
      filtrados: cidadesFiltradas.length,
      busca: buscaCidades,
    }) +
    acoesCid +
    `</div>` +
    `<div class="exc-geo-bloco">` +
    `<div class="exc-geo-subcab">` +
    `<h4>${esc(tituloEst)}</h4>` +
    (hrefEst
      ? `<a class="cmp-link-cidade" href="${esc(hrefEst)}">${esc(
          nEst >= 3 ? "Comparar top 3" : "Comparar top 2",
        )}</a>`
      : "") +
    botaoEstAleatoria +
    botaoEstDuelo +
    `</div>` +
    listaEstadosGeo(estados, ordemEstados) +
    acoesEst +
    `</div>` +
    `<div class="exc-geo-bloco">` +
    `<div class="exc-geo-subcab">` +
    `<h4>Por região</h4>` +
    (hrefReg
      ? `<a class="cmp-link-cidade" href="${esc(hrefReg)}">${esc(
          nReg >= 3 ? "Comparar top 3" : "Comparar top 2",
        )}</a>`
      : "") +
    `</div>` +
    listaRegioesGeo(agg.regioes) +
    `</div>` +
    blocoAnosGeo(anosHist, semAno, anoRef, anosBrasil) +
    `</section>`
  );
}

async function carregarArquivosMarcas(
  indice: IndiceMM,
  marcas: readonly MarcaExclusiva[],
): Promise<ArquivoMarca[]> {
  const porSlug = new Map(indice.marcas.map((m) => [m.slug, m]));
  const faltando = marcas.filter((m) => !cacheMarcasExc.has(m.slug));
  if (faltando.length) {
    await Promise.all(
      faltando.map(async (m) => {
        const meta = porSlug.get(m.slug);
        if (!meta) {
          cacheMarcasExc.set(m.slug, null);
          return;
        }
        try {
          const arq = await carregarMarca(indice, meta.id);
          cacheMarcasExc.set(m.slug, arq);
        } catch (erro) {
          console.error(erro);
          cacheMarcasExc.set(m.slug, null);
        }
      }),
    );
  }
  const out: ArquivoMarca[] = [];
  for (const m of marcas) {
    const arq = cacheMarcasExc.get(m.slug);
    if (arq) out.push(arq);
  }
  return out;
}

function desenhar(
  container: HTMLElement,
  dados: Dados,
  indice: IndiceMM,
): void {
  const idDesenho = renderAtual;
  const estado = lerEstadoExclusivos(window.location.hash);
  let base = montarExclusivosEstado(indice, estado);
  const listaPaises = paisesExclusivos(
    montarExclusivosEstado(indice, { ...estado, comModelo: false }).marcas,
  );
  /** Índice geo por slug de marca (preenchido ao carregar arquivos). */
  const geoPorSlug = new Map<string, IndiceGeoMarcaExclusivo>();
  /** Pegada por `marca/modelo` para badges na lista. */
  const pegadasPorModelo = new Map<string, PegadaExclusivo>();
  let painelHtml = "";
  let buscaCidadesDetalhe = "";
  let filtroUfDetalhe = "";
  let sedePerfil = "";
  let pegadaDetalheAtual: PegadaExclusivo | null = null;
  let itemDetalheAtual: ItemModeloExclusivo | null = null;

  const m = montarFiltradoComGeo(base, estado, geoPorSlug);
  const totalSemBuscaInicial = totalReferenciaListagemExclusivos(
    base,
    estado,
    geoPorSlug,
    m.marcas.length,
  );
  const ctxLugar = ctxLugarExclusivos(estado, dados.municipios);
  const tituloSeo = tituloSeoExclusivos(estado, ctxLugar);
  const titulo = tituloExclusivos(estado.categoria);
  const mesFmt = formatarMes(indice.mes || dados.frota.mes);
  const cartao = prepararCartaoExclusivos(
    m,
    mesFmt,
    estado.pais,
    estado.busca,
    estado.comModelo,
  );
  if (cartao) atualizarCacheCartaoExclusivos({ dados: cartao });
  else limparCacheCartaoExclusivos();

  let modelosExpandidos = false;
  let buscaModelos = "";
  let buscaCidades = "";
  // Carregamento inicial: ?ord_modelos= / ?ord_cidades= (aba ativa; fallback seguro).
  let ordemModelos: EstadoOrdemModelosExclusivos = lerOrdModelosExclusivos(
    window.location.hash,
  );
  let ordemCidades: EstadoOrdemCidadesExclusivos = lerOrdCidadesExclusivos(
    window.location.hash,
  );
  let ordemEstados: EstadoOrdemEstadosExclusivos = {
    ...ORDEM_ESTADOS_EXCLUSIVOS_PADRAO,
  };
  // Deep-link com ?ord_cidades= / filtro territorial abre a seção geo.
  if (
    temOrdCidadesExclusivosValido(window.location.hash) ||
    estado.regiao.trim() ||
    estado.uf.trim() ||
    estado.cidade.trim()
  ) {
    geoAtivado = true;
  }

  const sincronizarOrdCidadesUrl = () => {
    sincronizarUrlOrdTabelasExclusivos({
      ordCidades: formatarOrdCidadesExclusivos(ordemCidades),
    });
  };
  const sincronizarOrdModelosUrl = () => {
    sincronizarUrlOrdTabelasExclusivos({
      ordModelos: formatarOrdModelosExclusivos(ordemModelos),
    });
  };

  const nomesUf = dados.meta.ufs;
  const linkOutroTipo = ehCategoriaMoto(estado.categoria)
    ? `<a href="${esc(hashExclusivosEstado({ ...estado, categoria: "todas" }))}">Ver carros exclusivos</a>`
    : `<a href="${esc(hashExclusivosEstado({ ...estado, categoria: "motos-exclusivas" }))}">Ver motos exclusivas</a>`;
  const atalhosRanking = atalhosDescobertaExclusivos(estado.categoria);
  const linksRankingRodape = atalhosRanking
    .map((a) => `<a href="${esc(a.href)}">${esc(a.rotulo)}</a>`)
    .join(" · ");

  const sorteiosIni = acoesSorteioExclusivos(
    m.marcas,
    base.marcas,
    estado.categoria,
    indice,
    estado.busca,
  );
  const maisAcoesIni = htmlMaisAcoesExclusivos(
    m.marcas,
    base.marcas,
    estado.categoria,
  );

  container.innerHTML =
    htmlEscopoExclusivos(estado, ctxLugar, nomesUf) +
    htmlDescobertaExclusivos(estado.categoria) +
    `<header class="exc-cabecalho municipio-cabecalho">` +
    `<h2 class="municipio-titulo">${esc(titulo)}</h2>` +
    abasExclusivos(estado) +
    `<p class="exc-cabecalho-sub municipio-sub">` +
    `<span class="sub-info">${esc(subtituloExclusivos(estado.categoria))}</span>` +
    `<span class="sep-acao"> · </span>` +
    `<span class="sub-data">Dados de ${esc(mesFmt)}</span></p>` +
    controles(estado, base.resumo.raridades.length, listaPaises, {
      sorteiosHtml: sorteiosIni,
      maisAcoesHtml: maisAcoesIni,
    }) +
    `</header>` +
    chipsFiltrosAtivosExclusivosHtml(estado, ctxLugar) +
    `<div data-exc-dinamico>${blocoDinamico(indice, m, estado, modelosExpandidos, ordemModelos, buscaModelos, totalSemBuscaInicial, pegadasPorModelo, painelHtml, { ufCidade: ctxLugar.ufCidade })}</div>` +
    `<div data-exc-cidades-ranking-host></div>` +
    (geoAtivado ? secaoGeoCarregando() : secaoGeoInicial()) +
    `<p class="nota exc-rodape">Curadoria editorial cruzada com totais reais do índice de marcas e modelos. Localização exata vem dos arquivos de marca; cor/ano/potência/combustível são o perfil oficial SENATRAN da localidade (não cruzados por modelo). ` +
    `${linkOutroTipo} · ` +
    `${linksRankingRodape} · ` +
    `<a href="${esc(HASH_PESQUISA)}">Pesquisa avançada</a>.</p>`;

  document.title = tituloPagina(tituloSeo);
  aplicarMetaSeo({
    titulo: tituloPagina(tituloSeo),
    descricao: descricaoSeoExclusivos(estado, ctxLugar).slice(0, 300),
    url: URL_CANONICA + hashExclusivosEstado(estado),
  });

  const dinInicial = container.querySelector<HTMLElement>(
    "[data-exc-dinamico]",
  );
  if (dinInicial)
    void aplicarFotos(dinInicial, () => idDesenho === renderAtual);

  let geoSeq = 0;
  let recorteAtual = m;
  let geoCidadesExpandidas = false;
  let geoEstadosExpandidos = false;
  let geoAnos: Histograma | null = null;
  let geoSemAno = 0;
  const anoRef = Number((indice.mes || dados.frota.mes).slice(0, 4));
  const mesCsv = indice.mes || dados.frota.mes;

  type FocoGeo =
    | { tabela: "cidades"; coluna: ColunaOrdemCidadesExclusivos }
    | { tabela: "estados"; coluna: ColunaOrdemEstadosExclusivos };

  const pintarGeo = (
    agg: AgregacaoExclusivosGeo,
    manterFoco?: FocoGeo | "busca-cidades",
  ) => {
    const el = container.querySelector<HTMLElement>("[data-exc-geo]");
    if (!el) return;
    el.outerHTML = secaoGeoResultado(
      agg,
      ordemCidades,
      ordemEstados,
      geoCidadesExpandidas,
      geoEstadosExpandidos,
      geoAnos,
      geoSemAno,
      anoRef,
      indice.anos,
      buscaCidades,
    );
    ligarGeoInteracoes(agg);
    if (manterFoco === "busca-cidades") {
      const input = container.querySelector<HTMLInputElement>(
        "[data-exc-cidades-busca]",
      );
      if (input) {
        input.focus({ preventScroll: true });
        const fim = input.value.length;
        input.setSelectionRange(fim, fim);
      }
    } else if (manterFoco?.tabela === "cidades") {
      container
        .querySelector<HTMLButtonElement>(
          `[data-exc-cidades-ordem="${manterFoco.coluna}"]`,
        )
        ?.focus({ preventScroll: true });
    } else if (manterFoco?.tabela === "estados") {
      container
        .querySelector<HTMLButtonElement>(
          `[data-exc-estados-ordem="${manterFoco.coluna}"]`,
        )
        ?.focus({ preventScroll: true });
    }
  };

  const ligarGeoInteracoes = (agg: AgregacaoExclusivosGeo) => {
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-geo-modo]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.dataset.excGeoModo;
          ordemCidades =
            v === "por100mil"
              ? { coluna: "por100mil", crescente: false }
              : { coluna: "qtd", crescente: false };
          sincronizarOrdCidadesUrl();
          pintarGeo(agg);
        });
      });
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-cidades-ordem]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.getAttribute("data-exc-cidades-ordem") ?? "";
          if (!ehColunaOrdemCidadesExclusivos(v)) return;
          ordemCidades = proximaOrdemCidadesExclusivos(ordemCidades, v);
          sincronizarOrdCidadesUrl();
          pintarGeo(agg, { tabela: "cidades", coluna: v });
        });
      });
    container
      .querySelector<HTMLSelectElement>("[data-exc-cidades-ordem-sel]")
      ?.addEventListener("change", (ev) => {
        const v = (ev.target as HTMLSelectElement).value;
        if (!ehColunaOrdemCidadesExclusivos(v)) return;
        ordemCidades = {
          coluna: v,
          crescente: direcaoInicialOrdemCidadesExclusivos(v),
        };
        sincronizarOrdCidadesUrl();
        pintarGeo(agg);
      });
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-estados-ordem]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.getAttribute("data-exc-estados-ordem") ?? "";
          if (!ehColunaOrdemEstadosExclusivos(v)) return;
          ordemEstados = proximaOrdemEstadosExclusivos(ordemEstados, v);
          pintarGeo(agg, { tabela: "estados", coluna: v });
        });
      });
    container
      .querySelector<HTMLSelectElement>("[data-exc-estados-ordem-sel]")
      ?.addEventListener("change", (ev) => {
        const v = (ev.target as HTMLSelectElement).value;
        if (!ehColunaOrdemEstadosExclusivos(v)) return;
        ordemEstados = {
          coluna: v,
          crescente: direcaoInicialOrdemEstadosExclusivos(v),
        };
        pintarGeo(agg);
      });
    container
      .querySelector("[data-exc-geo-mais-cidades]")
      ?.addEventListener("click", () => {
        geoCidadesExpandidas = !geoCidadesExpandidas;
        pintarGeo(agg);
      });
    container
      .querySelector("[data-exc-geo-mais-estados]")
      ?.addEventListener("click", () => {
        geoEstadosExpandidos = !geoEstadosExpandidos;
        pintarGeo(agg);
      });
    container
      .querySelector("[data-exc-geo-csv]")
      ?.addEventListener("click", () => {
        const cidades = ordenarLinhasCidadesExclusivos(
          filtrarCidadesExclusivos(agg.cidadesPorTotal, buscaCidades),
          ordemCidades,
        );
        if (!cidades.length) return;
        const estado = estadoAtual();
        baixarCsv(
          nomeArquivoCsvExclusivosGeo(
            estado,
            ordemCidades.coluna,
            mesCsv,
            buscaCidades,
          ),
          csvExclusivosGeoCidades(cidades, mesCsv),
        );
      });
    container
      .querySelector("[data-exc-geo-csv-estados]")
      ?.addEventListener("click", () => {
        const estados = ordenarLinhasEstadosExclusivos(
          agg.estados,
          ordemEstados,
        );
        const estado = estadoAtual();
        baixarCsv(
          nomeCsvEstadosExclusivos(estado, ordemEstados.coluna, mesCsv),
          csvEstadosExclusivos(estados),
        );
      });
    const cidadesFiltradasAgora = () =>
      filtrarCidadesExclusivos(agg.cidadesPorTotal, buscaCidades);
    container
      .querySelector("[data-exc-cid-aleatoria]")
      ?.addEventListener("click", () => {
        const hash = sortearCidadeExclusivos(cidadesFiltradasAgora());
        if (hash) window.location.hash = hash;
      });
    container
      .querySelector("[data-exc-cid-duelo]")
      ?.addEventListener("click", () => {
        const hash = sortearDueloCidadesExclusivos(cidadesFiltradasAgora());
        if (hash) window.location.hash = hash;
      });
    container
      .querySelector("[data-exc-est-aleatoria]")
      ?.addEventListener("click", () => {
        const hash = sortearEstadoExclusivos(agg.estados);
        if (hash) window.location.hash = hash;
      });
    container
      .querySelector("[data-exc-est-duelo]")
      ?.addEventListener("click", () => {
        const hash = sortearDueloEstadosExclusivos(agg.estados);
        if (hash) window.location.hash = hash;
      });
    const inputCid = container.querySelector<HTMLInputElement>(
      "[data-exc-cidades-busca]",
    );
    const limparCid = () => {
      buscaCidades = "";
      pintarGeo(agg, "busca-cidades");
    };
    inputCid?.addEventListener("input", () => {
      buscaCidades = inputCid.value;
      pintarGeo(agg, "busca-cidades");
    });
    inputCid?.addEventListener("search", () => {
      buscaCidades = inputCid.value;
      pintarGeo(agg, "busca-cidades");
    });
    container
      .querySelector("[data-exc-cidades-limpar]")
      ?.addEventListener("click", limparCid);
  };

  const popularGeoPorSlug = (marcas: readonly MarcaExclusiva[]): void => {
    for (const m of marcas) {
      if (geoPorSlug.has(m.slug)) continue;
      const arq = cacheMarcasExc.get(m.slug);
      if (!arq) continue;
      geoPorSlug.set(m.slug, montarIndiceGeoMarca(dados, m.slug, arq));
    }
  };

  /**
   * Bloco recolhível “Cidades com mais exclusivos de [carros|motos]”.
   * Usa o recorte filtrado atual (nunca mistura carros e motos) e os
   * arquivos já em cache; respeita UF/região/cidade da URL.
   */
  const pintarRankingCidades = () => {
    const host = container.querySelector<HTMLElement>(
      "[data-exc-cidades-ranking-host]",
    );
    if (!host) return;
    const est = estadoAtual();
    const tipo = tipoExclusivoDaCategoria(est.categoria);
    const arquivos: ArquivoMarca[] = [];
    for (const m of recorteAtual.marcas) {
      const arq = cacheMarcasExc.get(m.slug);
      if (arq) arquivos.push(arq);
    }
    if (!arquivos.length) {
      host.innerHTML = "";
      return;
    }
    const secao = montarSecaoRankingCidadesExclusivos(
      dados,
      indice,
      arquivos,
      tipo,
      {
        uf: est.uf,
        regiao: est.regiao,
        cidade: est.cidade,
      },
    );
    host.innerHTML = secao.html;
    ligarFiltroRankingCidadesExclusivos(host, secao.cidades);
  };

  const popularPegadasModelosVisiveis = (limite = LIMITE_MODELOS_EXPANDIDO) => {
    const est = estadoAtual();
    const { itens } = topModelosExclusivos(
      indice,
      recorteAtual.marcas.length ? recorteAtual.marcas : base.marcas,
      limite,
      est.comModelo,
    );
    for (const item of itens) {
      const chave = `${item.marcaSlug}/${item.modeloSlug}`;
      if (pegadasPorModelo.has(chave)) continue;
      const arq = cacheMarcasExc.get(item.marcaSlug);
      if (!arq) continue;
      pegadasPorModelo.set(chave, pegadaDoModelo(dados, arq, item.modeloId));
    }
  };

  /** Itens da mesma categoria (carros OU motos) para contexto/descoberta. */
  const itensSugestaoDetalhe = () => {
    const { itens } = topModelosExclusivos(
      indice,
      recorteAtual.marcas.length ? recorteAtual.marcas : base.marcas,
      Infinity,
      estadoAtual().comModelo,
    );
    return itens;
  };

  let indiceGeoSeq = 0;

  /** Carrega arquivos das marcas da aba e atualiza badges/filtros (sem UI geo). */
  const carregarIndiceGeo = async (reaplicar = true) => {
    const seq = ++indiceGeoSeq;
    await carregarArquivosMarcas(indice, base.marcas);
    if (seq !== indiceGeoSeq || idDesenho !== renderAtual) return;
    popularGeoPorSlug(base.marcas);
    popularPegadasModelosVisiveis();
    if (!reaplicar) {
      pintarRankingCidades();
      return;
    }
    const est = estadoAtual();
    const filtrado = montarFiltradoComGeo(base, est, geoPorSlug);
    recorteAtual = filtrado;
    const ctxGeo = ctxLugarExclusivos(est, dados.municipios);
    const totalSemBusca = totalReferenciaListagemExclusivos(
      base,
      est,
      geoPorSlug,
      filtrado.marcas.length,
    );
    const din = container.querySelector<HTMLElement>("[data-exc-dinamico]");
    if (din) {
      din.innerHTML = blocoDinamico(
        indice,
        filtrado,
        est,
        modelosExpandidos,
        ordemModelos,
        buscaModelos,
        totalSemBusca,
        pegadasPorModelo,
        painelHtml,
        { ufCidade: ctxGeo.ufCidade },
      );
      void aplicarFotos(din, () => idDesenho === renderAtual);
    }
    // Reaplica chips de filtros ativos (cidade resolvida / contagens).
    const chipsAtivosHtml = chipsFiltrosAtivosExclusivosHtml(est, ctxGeo);
    const chipsAtivosAntigos = container.querySelector(".exc-chips-ativos");
    if (chipsAtivosAntigos) {
      if (chipsAtivosHtml) chipsAtivosAntigos.outerHTML = chipsAtivosHtml;
      else chipsAtivosAntigos.remove();
    } else if (chipsAtivosHtml) {
      container
        .querySelector(".exc-cabecalho, .municipio-cabecalho")
        ?.insertAdjacentHTML("afterend", chipsAtivosHtml);
    }
    pintarRankingCidades();
    ligarFiltrosControles();
    ligarLimpar();
    ligarComposicao();
    ligarTopModelos();
    ligarPainelDetalhe();
    if (est.detalhe) {
      await montarPainelDeChave(est.detalhe);
      if (seq !== indiceGeoSeq || idDesenho !== renderAtual) return;
      pintarTopModelos();
      void carregarPerfilNoSlot();
    }
  };

  const carregarGeo = async (recorte: ExclusivosMontados) => {
    const seq = ++geoSeq;
    buscaCidades = "";
    const el = container.querySelector<HTMLElement>("[data-exc-geo]");
    if (el) el.outerHTML = secaoGeoCarregando();
    await carregarArquivosMarcas(indice, base.marcas);
    if (seq !== geoSeq || idDesenho !== renderAtual) return;
    popularGeoPorSlug(base.marcas);
    popularPegadasModelosVisiveis();
    const arquivosRecorte = await carregarArquivosMarcas(
      indice,
      recorte.marcas,
    );
    if (seq !== geoSeq || idDesenho !== renderAtual) return;
    const porPosicao = somarPosicoesMarcas(arquivosRecorte);
    const agg = agregarExclusivosPorLocal(dados, porPosicao);
    const somados = somarAnosMarcas(arquivosRecorte);
    geoAnos = somados.anos;
    geoSemAno = somados.semAno;
    pintarRankingCidades();
    pintarGeo(agg);
  };

  const ligarGeoCarregar = () => {
    container
      .querySelector("[data-exc-geo-carregar]")
      ?.addEventListener("click", () => {
        geoAtivado = true;
        void carregarGeo(recorteAtual);
      });
  };

  const pintarTopModelos = (
    manterFoco?: ColunaOrdemModelosExclusivos | "busca-modelos" | "detalhe",
  ) => {
    const el = container.querySelector<HTMLElement>("[data-exc-modelos-top]");
    if (!el) return;
    el.outerHTML = secaoTopModelos(
      indice,
      recorteAtual,
      modelosExpandidos,
      estadoAtual().comModelo,
      ordemModelos,
      buscaModelos,
      pegadasPorModelo,
      estadoAtual().detalhe,
      painelHtml,
    );
    ligarTopModelos();
    ligarPainelDetalhe();
    const novo = container.querySelector<HTMLElement>("[data-exc-modelos-top]");
    if (novo) void aplicarFotos(novo, () => idDesenho === renderAtual);
    if (manterFoco === "busca-modelos") {
      const input = container.querySelector<HTMLInputElement>(
        "[data-exc-modelos-busca]",
      );
      if (input) {
        input.focus({ preventScroll: true });
        const fim = input.value.length;
        input.setSelectionRange(fim, fim);
      }
    } else if (manterFoco === "detalhe") {
      const painel = container.querySelector<HTMLElement>("[data-exc-detalhe]");
      if (painel) {
        painel.focus({ preventScroll: true });
        // Sem isto o painel abre fora da viewport e parece que o clique não fez nada.
        painel.scrollIntoView({
          block: "nearest",
          behavior: comportamentoScrollSuave(),
        });
      }
    } else if (manterFoco) {
      container
        .querySelector<HTMLButtonElement>(
          `[data-exc-modelos-ordem="${manterFoco}"]`,
        )
        ?.focus({ preventScroll: true });
    }
  };

  const carregarPerfilNoSlot = async () => {
    const slot = container.querySelector<HTMLElement>("[data-exc-perfil-slot]");
    if (!slot || !sedePerfil || !pegadaDetalheAtual) return;
    const est = estadoAtual();
    try {
      const mod = await import("./exclusivos-perfil-local");
      if (idDesenho !== renderAtual) return;
      let resumo;
      if (sedePerfil.startsWith("uf:")) {
        const uf = sedePerfil.slice(3);
        const nome =
          pegadaDetalheAtual.estados.find((e) => e.uf === uf)?.nome ?? uf;
        resumo = await mod.carregarResumoPerfilUf(uf, nome);
      } else {
        const cid = pegadaDetalheAtual.cidades.find(
          (c) => c.codigo === sedePerfil,
        );
        if (!cid) {
          slot.innerHTML = mod.htmlPerfilLocalErro(sedePerfil);
          return;
        }
        resumo = await mod.carregarResumoPerfilMunicipio(
          cid.codigo,
          cid.uf,
          cid.nome,
        );
      }
      if (idDesenho !== renderAtual) return;
      if (!resumo) {
        slot.innerHTML = mod.htmlPerfilLocalErro(sedePerfil);
        return;
      }
      slot.innerHTML = mod.htmlPerfilLocalExclusivo(resumo, {
        marcaSlug: itemDetalheAtual?.marcaSlug,
        comModelo: est.comModelo,
      });
    } catch (erro) {
      console.error(erro);
      if (idDesenho !== renderAtual) return;
      const { htmlPerfilLocalErro } = await import("./exclusivos-perfil-local");
      slot.innerHTML = htmlPerfilLocalErro(sedePerfil);
    }
  };

  /** Anterior/Próximo na aba ativa (carros ou motos); nunca mistura os dois. */
  const navDetalheAtual = (item: ItemModeloExclusivo) => {
    const { itens } = topModelosExclusivos(
      indice,
      recorteAtual.marcas.length ? recorteAtual.marcas : base.marcas,
      Infinity,
      estadoAtual().comModelo,
    );
    return vizinhosDetalheExclusivo(itens, item);
  };

  const montarPainelDeChave = async (chave: string) => {
    const parsed = lerChaveDetalheExclusivo(chave);
    if (!parsed) {
      painelHtml = "";
      pegadaDetalheAtual = null;
      itemDetalheAtual = null;
      return;
    }
    const { itens } = topModelosExclusivos(
      indice,
      recorteAtual.marcas.length ? recorteAtual.marcas : base.marcas,
      Infinity,
      estadoAtual().comModelo,
    );
    const item =
      itens.find(
        (x) =>
          x.marcaSlug === parsed.marcaSlug &&
          x.modeloSlug === parsed.modeloSlug,
      ) ?? null;
    const modeloId = idModeloNoIndice(
      indice,
      parsed.marcaSlug,
      parsed.modeloSlug,
    );
    if (!item || modeloId == null) {
      painelHtml = `<p class="nota">Modelo não encontrado neste recorte.</p>`;
      return;
    }
    itemDetalheAtual = item;
    const marcasRecorte = recorteAtual.marcas.length
      ? recorteAtual.marcas
      : base.marcas;
    await carregarArquivosMarcas(indice, marcasRecorte);
    if (idDesenho !== renderAtual) return;
    popularGeoPorSlug(marcasRecorte);
    popularPegadasModelosVisiveis(Infinity);
    const arq = cacheMarcasExc.get(parsed.marcaSlug);
    if (!arq) {
      painelHtml = `<p class="nota">Não foi possível carregar a geografia deste modelo.</p>`;
      return;
    }
    if (!geoPorSlug.has(parsed.marcaSlug)) {
      geoPorSlug.set(
        parsed.marcaSlug,
        montarIndiceGeoMarca(dados, parsed.marcaSlug, arq),
      );
    }
    const pegada = pegadaDoModelo(dados, arq, modeloId);
    pegadaDetalheAtual = pegada;
    pegadasPorModelo.set(chave, pegada);
    const bloco = blocoModeloDaMarca(arq, modeloId);
    if (!sedePerfil) {
      sedePerfil =
        pegada.cidadeLider?.codigo ??
        (pegada.ufLider ? `uf:${pegada.ufLider.uf}` : "");
    }
    const populacaoLider =
      pegada.cidadeLider && dados.municipios[pegada.cidadeLider.codigo]
        ? dados.municipios[pegada.cidadeLider.codigo]!.populacao
        : undefined;
    painelHtml = htmlPainelModeloExclusivo({
      marcaSlug: item.marcaSlug,
      marcaNome: item.marcaNome,
      modeloSlug: item.modeloSlug,
      modeloNome: item.modeloNome,
      total: item.total,
      comModelo: estadoAtual().comModelo,
      tipo: tipoExclusivoDaCategoria(estadoAtual().categoria),
      pegada,
      bloco,
      buscaCidades: buscaCidadesDetalhe,
      filtroUf: filtroUfDetalhe,
      sedePerfil,
      nomesUf: dados.meta.ufs,
      nav: navDetalheAtual(item),
      sugestoes: itensSugestaoDetalhe(),
      pegadasSugestoes: pegadasPorModelo,
      populacaoLider,
    });
  };

  const abrirDetalhe = async (chave: string, focar = true) => {
    const proximo = { ...estadoAtual(), detalhe: chave };
    sincronizarUrlExclusivos(proximo);
    buscaCidadesDetalhe = "";
    filtroUfDetalhe = "";
    sedePerfil = "";
    await montarPainelDeChave(chave);
    if (idDesenho !== renderAtual) return;
    pintarTopModelos(focar ? "detalhe" : undefined);
    void carregarPerfilNoSlot();
  };

  const fecharDetalhe = () => {
    const proximo = { ...estadoAtual(), detalhe: "" };
    sincronizarUrlExclusivos(proximo);
    painelHtml = "";
    pegadaDetalheAtual = null;
    itemDetalheAtual = null;
    buscaCidadesDetalhe = "";
    filtroUfDetalhe = "";
    sedePerfil = "";
    pintarTopModelos();
  };

  const repintarPainelDetalhe = (foco: "busca" | "uf" | null = null) => {
    if (!itemDetalheAtual || !pegadaDetalheAtual) return;
    const arq = cacheMarcasExc.get(itemDetalheAtual.marcaSlug);
    const modeloId = idModeloNoIndice(
      indice,
      itemDetalheAtual.marcaSlug,
      itemDetalheAtual.modeloSlug,
    );
    popularPegadasModelosVisiveis(Infinity);
    const populacaoLider =
      pegadaDetalheAtual.cidadeLider &&
      dados.municipios[pegadaDetalheAtual.cidadeLider.codigo]
        ? dados.municipios[pegadaDetalheAtual.cidadeLider.codigo]!.populacao
        : undefined;
    painelHtml = htmlPainelModeloExclusivo({
      marcaSlug: itemDetalheAtual.marcaSlug,
      marcaNome: itemDetalheAtual.marcaNome,
      modeloSlug: itemDetalheAtual.modeloSlug,
      modeloNome: itemDetalheAtual.modeloNome,
      total: itemDetalheAtual.total,
      comModelo: estadoAtual().comModelo,
      tipo: tipoExclusivoDaCategoria(estadoAtual().categoria),
      pegada: pegadaDetalheAtual,
      bloco: arq && modeloId != null ? blocoModeloDaMarca(arq, modeloId) : null,
      buscaCidades: buscaCidadesDetalhe,
      filtroUf: filtroUfDetalhe,
      sedePerfil,
      nomesUf: dados.meta.ufs,
      nav: navDetalheAtual(itemDetalheAtual),
      sugestoes: itensSugestaoDetalhe(),
      pegadasSugestoes: pegadasPorModelo,
      populacaoLider,
    });
    pintarTopModelos(foco === "busca" ? "busca-modelos" : undefined);
    if (foco === "busca") {
      const novo = container.querySelector<HTMLInputElement>(
        "[data-exc-det-cidades-busca]",
      );
      if (novo) {
        novo.focus({ preventScroll: true });
        const fim = novo.value.length;
        novo.setSelectionRange(fim, fim);
      }
    } else if (foco === "uf") {
      container
        .querySelector<HTMLSelectElement>("[data-exc-det-uf]")
        ?.focus({ preventScroll: true });
    }
    void carregarPerfilNoSlot();
  };

  const ligarPainelDetalhe = () => {
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-abrir-detalhe]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const chave = btn.getAttribute("data-exc-abrir-detalhe") ?? "";
          if (!chave) return;
          if (estadoAtual().detalhe === chave) {
            fecharDetalhe();
            return;
          }
          void abrirDetalhe(chave);
        });
      });
    container
      .querySelector("[data-exc-det-fechar]")
      ?.addEventListener("click", () => fecharDetalhe());
    container
      .querySelector("[data-exc-det-copiar]")
      ?.addEventListener("click", async () => {
        if (!itemDetalheAtual || !pegadaDetalheAtual) return;
        const texto = textoResumoDetalheExclusivo({
          marcaNome: itemDetalheAtual.marcaNome,
          modeloNome: itemDetalheAtual.modeloNome,
          total: itemDetalheAtual.total,
          pegada: pegadaDetalheAtual,
          mes: mesCsv,
          url: window.location.href,
        });
        try {
          await navigator.clipboard.writeText(texto);
        } catch (erro) {
          console.error(erro);
        }
      });
    container
      .querySelector("[data-exc-det-csv]")
      ?.addEventListener("click", () => {
        if (!itemDetalheAtual || !pegadaDetalheAtual) return;
        baixarCsv(
          nomeCsvDistribuicaoModeloExclusivo(
            itemDetalheAtual.marcaSlug,
            itemDetalheAtual.modeloSlug,
            mesCsv,
          ),
          csvDistribuicaoModeloExclusivo(pegadaDetalheAtual.cidades, mesCsv),
        );
      });
    const inputCid = container.querySelector<HTMLInputElement>(
      "[data-exc-det-cidades-busca]",
    );
    inputCid?.addEventListener("input", () => {
      buscaCidadesDetalhe = inputCid.value;
      repintarPainelDetalhe("busca");
    });
    container
      .querySelector("[data-exc-det-cidades-limpar]")
      ?.addEventListener("click", () => {
        buscaCidadesDetalhe = "";
        filtroUfDetalhe = "";
        repintarPainelDetalhe("busca");
      });
    const selUf =
      container.querySelector<HTMLSelectElement>("[data-exc-det-uf]");
    selUf?.addEventListener("change", () => {
      filtroUfDetalhe = selUf.value.trim().toUpperCase();
      repintarPainelDetalhe("uf");
    });
    const cartouf = container.querySelector<HTMLElement>("[data-cartouf]");
    if (cartouf) {
      ligarCartogramaUf(cartouf, {
        ufInicial: filtroUfDetalhe,
        onFiltro: (uf) => {
          filtroUfDetalhe = uf;
          repintarPainelDetalhe(null);
        },
      });
    }
    container
      .querySelector<HTMLSelectElement>("[data-exc-det-sede]")
      ?.addEventListener("change", (ev) => {
        sedePerfil = (ev.target as HTMLSelectElement).value;
        void carregarPerfilNoSlot();
      });
    const painelCartao =
      container.querySelector<HTMLElement>("[data-exc-detalhe]");
    if (painelCartao) {
      ligarCartaoImagem(painelCartao, async (api) => {
        if (!itemDetalheAtual || !pegadaDetalheAtual) return "falhou";
        const dadosCartao = montarDadosCartaoModeloExclusivo({
          tipo: tipoExclusivoDaCategoria(estadoAtual().categoria),
          marcaNome: itemDetalheAtual.marcaNome,
          modeloNome: itemDetalheAtual.modeloNome,
          marcaSlug: itemDetalheAtual.marcaSlug,
          modeloSlug: itemDetalheAtual.modeloSlug,
          total: itemDetalheAtual.total,
          pegada: pegadaDetalheAtual,
        });
        const payload = api.montarPayloadExclusivoModelo({
          categoria: dadosCartao.categoria,
          titulo: dadosCartao.titulo,
          subtitulo: dadosCartao.subtitulo,
          metricas: dadosCartao.metricas,
          mes: mesCsv,
          partesArquivo: dadosCartao.partesArquivo,
        });
        if (!payload) return "falhou";
        return api.gerarECompartilharCartao(payload);
      });
    }
  };

  const linhasModelosAtuais = (): ItemModeloExclusivo[] => {
    const est = estadoAtual();
    const { itens } = topModelosExclusivos(
      indice,
      recorteAtual.marcas,
      Infinity,
      est.comModelo,
    );
    return ordenarLinhasModelosExclusivos(
      filtrarModelosExclusivos(itens, buscaModelos),
      ordemModelos,
    );
  };

  const ligarTopModelos = () => {
    container
      .querySelector("[data-exc-modelos-mais]")
      ?.addEventListener("click", () => {
        modelosExpandidos = !modelosExpandidos;
        pintarTopModelos();
      });
    container
      .querySelector("[data-exc-modelos-csv]")
      ?.addEventListener("click", () => {
        const est = estadoAtual();
        const ordenados = linhasModelosAtuais();
        if (!ordenados.length) return;
        baixarCsv(
          nomeArquivoCsvModelosExclusivos(
            { ...est, busca: buscaModelos },
            mesCsv,
          ),
          csvLinhasModelosExclusivos(ordenados, recorteAtual.marcas, mesCsv),
        );
      });
    let ultimoModeloExclusivo: string | undefined;
    container
      .querySelector("[data-exc-modelo-aleatorio]")
      ?.addEventListener("click", () => {
        const hash = sortearModeloExclusivo(linhasModelosAtuais(), {
          excluirChave: ultimoModeloExclusivo,
        });
        if (!hash) return;
        const partes = hash.match(/^#\/modelo\/([^/]+)\/(.+)$/);
        if (partes) {
          ultimoModeloExclusivo = `${partes[1]}/${partes[2]}`;
        }
        window.location.hash = hash;
      });
    container
      .querySelector("[data-exc-modelos-duelo]")
      ?.addEventListener("click", () => {
        const hash = sortearDueloModelosExclusivos(linhasModelosAtuais());
        if (hash) window.location.hash = hash;
      });
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-modelos-ordem]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.getAttribute("data-exc-modelos-ordem") ?? "";
          if (!ehColunaOrdemModelosExclusivos(v)) return;
          ordemModelos = proximaOrdemModelosExclusivos(ordemModelos, v);
          sincronizarOrdModelosUrl();
          const sel = container.querySelector<HTMLSelectElement>(
            "[data-exc-modelos-ordem-sel]",
          );
          if (sel) sel.value = ordemModelos.coluna;
          pintarTopModelos(v);
        });
      });
    container
      .querySelector<HTMLSelectElement>("[data-exc-modelos-ordem-sel]")
      ?.addEventListener("change", (ev) => {
        const v = (ev.target as HTMLSelectElement).value;
        if (!ehColunaOrdemModelosExclusivos(v)) return;
        ordemModelos = {
          coluna: v,
          crescente: direcaoInicialOrdemModelosExclusivos(v),
        };
        sincronizarOrdModelosUrl();
        pintarTopModelos();
      });
    const inputMod = container.querySelector<HTMLInputElement>(
      "[data-exc-modelos-busca]",
    );
    const limparMod = () => {
      buscaModelos = "";
      pintarTopModelos("busca-modelos");
    };
    inputMod?.addEventListener("input", () => {
      buscaModelos = inputMod.value;
      pintarTopModelos("busca-modelos");
    });
    inputMod?.addEventListener("search", () => {
      buscaModelos = inputMod.value;
      pintarTopModelos("busca-modelos");
    });
    container
      .querySelector("[data-exc-modelos-limpar]")
      ?.addEventListener("click", limparMod);
  };

  const estadoAtual = (): EstadoExclusivos =>
    lerEstadoExclusivos(window.location.hash);

  let ultimoSorteioExclusivo: string | undefined;

  const ligarSorteios = () => {
    container
      .querySelector("[data-exc-sortear]")
      ?.addEventListener("click", () => {
        const est = estadoAtual();
        const visiveis = filtrarModelosExclusivos(
          topModelosExclusivos(indice, recorteAtual.marcas, Infinity, false)
            .itens,
          est.busca,
        );
        const aba = topModelosExclusivos(
          indice,
          base.marcas,
          Infinity,
          false,
        ).itens;
        const hash = sortearExclusivoListagem(visiveis, aba, {
          excluirChave: ultimoSorteioExclusivo,
        });
        if (!hash) return;
        const partes = hash.match(/^#\/modelo\/([^/]+)\/(.+)$/);
        if (partes) {
          ultimoSorteioExclusivo = chaveSorteioExclusivoListagem({
            marcaSlug: partes[1]!,
            modeloSlug: partes[2]!,
          });
        }
        window.location.hash = hash;
      });
    container
      .querySelector("[data-exc-duelo]")
      ?.addEventListener("click", () => {
        const lista =
          recorteAtual.marcas.length >= 2 ? recorteAtual.marcas : base.marcas;
        const hash = sortearDueloExclusivos(lista, {
          comModelo: estadoAtual().comModelo,
        });
        if (hash) window.location.hash = hash;
      });
  };

  const atualizar = (
    proximo: EstadoExclusivos,
    focarBusca = false,
    focarId?: string,
  ) => {
    sincronizarUrlExclusivos(proximo);
    base = montarExclusivosEstado(indice, proximo);
    const filtrado = montarFiltradoComGeo(base, proximo, geoPorSlug);
    recorteAtual = filtrado;
    geoCidadesExpandidas = false;
    geoEstadosExpandidos = false;
    modelosExpandidos = false;
    buscaModelos = "";
    buscaCidades = "";
    // Troca de filtros fecha o painel (exceto se detalhe foi preservado).
    if (!proximo.detalhe) {
      painelHtml = "";
      pegadaDetalheAtual = null;
      itemDetalheAtual = null;
    }
    const cartaoNovo = prepararCartaoExclusivos(
      filtrado,
      mesFmt,
      proximo.pais,
      proximo.busca,
      proximo.comModelo,
    );
    if (cartaoNovo) atualizarCacheCartaoExclusivos({ dados: cartaoNovo });
    else limparCacheCartaoExclusivos();
    // 0 marcas no recorte → desabilita CSV, resumo e PNG (como #/destaques).
    atualizarBotoesExportacaoExclusivos(container, filtrado.marcas.length > 0);

    const ctx = ctxLugarExclusivos(proximo, dados.municipios);
    const seoTitulo = tituloSeoExclusivos(proximo, ctx);
    document.title = tituloPagina(seoTitulo);
    aplicarMetaSeo({
      titulo: tituloPagina(seoTitulo),
      descricao: descricaoSeoExclusivos(proximo, ctx).slice(0, 300),
      url: URL_CANONICA + hashExclusivosEstado(proximo),
    });

    const escopoHtml = htmlEscopoExclusivos(proximo, ctx, nomesUf);
    const escopoAntigo = container.querySelector(".exc-escopo");
    if (escopoAntigo) escopoAntigo.outerHTML = escopoHtml;
    else
      container
        .querySelector(".exc-cabecalho, .municipio-cabecalho")
        ?.insertAdjacentHTML("beforebegin", escopoHtml);

    const abasAntigas = container.querySelector(".abas-exclusivos");
    if (abasAntigas) abasAntigas.outerHTML = abasExclusivos(proximo);

    const chipsAtivosHtml = chipsFiltrosAtivosExclusivosHtml(proximo, ctx);
    const chipsAtivosAntigos = container.querySelector(".exc-chips-ativos");
    if (chipsAtivosAntigos) {
      if (chipsAtivosHtml) chipsAtivosAntigos.outerHTML = chipsAtivosHtml;
      else chipsAtivosAntigos.remove();
    } else if (chipsAtivosHtml) {
      container
        .querySelector(".exc-cabecalho, .municipio-cabecalho")
        ?.insertAdjacentHTML("afterend", chipsAtivosHtml);
    }

    const ctrls = container.querySelector(".exc-controles");
    if (ctrls) {
      const painelAberto = !!container.querySelector<HTMLInputElement>(
        "#exc-filtros-toggle",
      )?.checked;
      const sorteiosHtml = acoesSorteioExclusivos(
        filtrado.marcas,
        base.marcas,
        proximo.categoria,
        indice,
        proximo.busca,
      );
      const maisAcoesHtml = htmlMaisAcoesExclusivos(
        filtrado.marcas,
        base.marcas,
        proximo.categoria,
      );
      ctrls.outerHTML = controles(
        proximo,
        base.resumo.raridades.length,
        listaPaises,
        { sorteiosHtml, maisAcoesHtml, painelAberto },
      );
    }

    const totalSemBusca = totalReferenciaListagemExclusivos(
      base,
      proximo,
      geoPorSlug,
      filtrado.marcas.length,
    );
    const din = container.querySelector<HTMLElement>("[data-exc-dinamico]");
    if (din) {
      din.innerHTML = blocoDinamico(
        indice,
        filtrado,
        proximo,
        modelosExpandidos,
        ordemModelos,
        buscaModelos,
        totalSemBusca,
        pegadasPorModelo,
        painelHtml,
        { ufCidade: ctx.ufCidade },
      );
      void aplicarFotos(din, () => idDesenho === renderAtual);
    }

    pintarRankingCidades();
    ligarSorteios();

    if (proximo.regiao.trim() || proximo.uf.trim() || proximo.cidade.trim()) {
      geoAtivado = true;
    }

    ligarFiltrosControles();
    ligarLimpar();
    ligarComposicao();
    ligarTopModelos();
    ligarPainelDetalhe();
    if (geoAtivado) void carregarGeo(filtrado);
    if (focarBusca)
      container.querySelector<HTMLInputElement>("#exc-busca")?.focus();
    else if (focarId)
      container
        .querySelector<HTMLElement>("#" + focarId)
        ?.focus({ preventScroll: true });
  };

  const ligarLimpar = () => {
    container.querySelectorAll("[data-exc-limpar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        atualizar(limparFiltrosExclusivosPreservandoAba(estadoAtual()), true);
      });
    });
    container.querySelectorAll("[data-exc-brasil]").forEach((btn) => {
      btn.addEventListener("click", () => {
        atualizar(
          limparTerritorioExclusivosPreservandoCategoria(estadoAtual()),
          true,
        );
      });
    });
  };

  const ligarFiltrosControles = () => {
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-remover]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.excRemover ?? "";
          const atual = estadoAtual();
          if (id === "busca") atualizar({ ...atual, busca: "" }, true);
          else if (id === "cidade") atualizar({ ...atual, cidade: "" });
          else if (id === "uf") atualizar({ ...atual, uf: "" });
          else if (id === "regiao")
            atualizar({ ...atual, regiao: "", uf: atual.uf });
          else if (id === "raridade")
            atualizar({ ...atual, faixaRaridade: "todos" });
          else if (id === "pais") atualizar({ ...atual, pais: "" });
          else if (id === "raras") atualizar({ ...atual, raras: false });
          else if (id === "com_modelo")
            atualizar({ ...atual, comModelo: false });
          else if (id === "ordem")
            atualizar({
              ...atual,
              ordem: { ...ESTADO_EXCLUSIVOS_PADRAO.ordem },
            });
        });
      });
    container
      .querySelector<HTMLInputElement>("#exc-busca")
      ?.addEventListener("input", (ev) => {
        const busca = (ev.target as HTMLInputElement).value;
        atualizar({ ...estadoAtual(), busca }, false, "exc-busca");
        const input = container.querySelector<HTMLInputElement>("#exc-busca");
        if (input) {
          input.focus({ preventScroll: true });
          const fim = input.value.length;
          input.setSelectionRange(fim, fim);
        }
      });
    container
      .querySelector<HTMLSelectElement>("#exc-pais")
      ?.addEventListener("change", (ev) => {
        const pais = (ev.target as HTMLSelectElement).value;
        atualizar({ ...estadoAtual(), pais }, false, "exc-pais");
      });
    container
      .querySelector<HTMLSelectElement>("#exc-regiao")
      ?.addEventListener("change", (ev) => {
        const regiao = (ev.target as HTMLSelectElement).value;
        const ufAtual = estadoAtual().uf;
        const ufsRegiao = REGIOES.find((r) => r.slug === regiao)?.ufs;
        const uf =
          regiao && ufsRegiao && ufAtual && !ufsRegiao.includes(ufAtual)
            ? ""
            : ufAtual;
        atualizar({ ...estadoAtual(), regiao, uf }, false, "exc-regiao");
      });
    container
      .querySelector<HTMLSelectElement>("#exc-uf")
      ?.addEventListener("change", (ev) => {
        const uf = (ev.target as HTMLSelectElement).value;
        atualizar({ ...estadoAtual(), uf }, false, "exc-uf");
      });
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-raridade]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.dataset.excRaridade ?? "";
          const faixaRaridade = ehFaixaRaridadeExclusivos(v) ? v : "todos";
          atualizar(
            { ...estadoAtual(), faixaRaridade },
            false,
            `exc-raridade-${faixaRaridade}`,
          );
        });
      });
    container
      .querySelector<HTMLSelectElement>("#exc-ordem")
      ?.addEventListener("change", (ev) => {
        const v = (ev.target as HTMLSelectElement).value;
        if (v === "__raros") {
          atualizar(
            {
              ...estadoAtual(),
              ordem: { coluna: "veiculos", crescente: true },
            },
            false,
            "exc-ordem",
          );
          return;
        }
        if (!ehColunaOrdemExclusivos(v)) return;
        atualizar(
          {
            ...estadoAtual(),
            ordem: {
              coluna: v,
              crescente: direcaoInicialOrdemExclusivos(v),
            },
          },
          false,
          "exc-ordem",
        );
      });
    container
      .querySelector<HTMLInputElement>("#exc-raras")
      ?.addEventListener("change", (ev) => {
        atualizar(
          {
            ...estadoAtual(),
            raras: (ev.target as HTMLInputElement).checked,
          },
          false,
          "exc-raras",
        );
      });
    container
      .querySelector<HTMLInputElement>("#exc-com-modelo")
      ?.addEventListener("change", (ev) => {
        atualizar(
          {
            ...estadoAtual(),
            comModelo: (ev.target as HTMLInputElement).checked,
          },
          false,
          "exc-com-modelo",
        );
      });
  };

  /** Clique na barra/legenda = filtro `?cat=` / `?pais=` (remount via hash). */
  const ligarComposicao = () => {
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-comp-cat]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.excCompCat ?? "";
          if (!IDS_CATEGORIA_EXC.has(id)) return;
          window.location.hash = hashExclusivosEstado({
            ...estadoAtual(),
            categoria: id as CategoriaExclusivos,
          });
        });
      });
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-comp-pais]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const slug = (btn.dataset.excCompPais ?? "").trim();
          if (!slug) return;
          window.location.hash = hashExclusivosEstado({
            ...estadoAtual(),
            pais: slug,
          });
        });
      });
    container
      .querySelectorAll<HTMLButtonElement>("[data-exc-comp-modo]")
      .forEach((btn) => {
        btn.addEventListener("click", () => {
          const v = btn.dataset.excCompModo;
          if (v !== "categoria" && v !== "pais") return;
          if (v === modoComposicaoExc) return;
          modoComposicaoExc = v;
          const din = container.querySelector<HTMLElement>(
            "[data-exc-dinamico]",
          );
          if (din) {
            const est = estadoAtual();
            const totalSemBuscaComp = totalReferenciaListagemExclusivos(
              base,
              est,
              geoPorSlug,
              recorteAtual.marcas.length,
            );
            din.innerHTML = blocoDinamico(
              indice,
              recorteAtual,
              est,
              modelosExpandidos,
              ordemModelos,
              buscaModelos,
              totalSemBuscaComp,
              pegadasPorModelo,
              painelHtml,
            );
            void aplicarFotos(din, () => idDesenho === renderAtual);
          }
          ligarLimpar();
          ligarComposicao();
          ligarTopModelos();
          ligarPainelDetalhe();
        });
      });
  };

  container.addEventListener("click", (ev) => {
    const t = ev.target as Element | null;
    const b = t?.closest?.(".exc-ordenar");
    if (!b || !container.contains(b)) return;
    const v = b.getAttribute("data-ordem") ?? "";
    if (!ehColunaOrdemExclusivos(v)) return;
    const proximo = {
      ...estadoAtual(),
      ordem: proximaOrdemExclusivos(estadoAtual().ordem, v),
    };
    atualizar(proximo);
    container
      .querySelector<HTMLButtonElement>(`.exc-ordenar[data-ordem="${v}"]`)
      ?.focus();
  });

  conectarCopiarResumo(container, () => {
    const est = estadoAtual();
    const r = recorteAtual.resumo;
    return resumoTextoExclusivos({
      tipo: tipoExclusivoDaCategoria(est.categoria),
      mes: indice.mes || dados.frota.mes,
      totalVeiculos: r.totalVeiculos,
      totalMarcas: r.totalMarcas,
      marcas: recorteAtual.marcas.map((marca) => ({
        nome: marca.nome,
        total: marca.total,
      })),
      paisNome: est.pais ? nomePaisExclusivo(est.pais) : null,
      comModelo: est.comModelo,
      busca: est.busca.trim() || undefined,
      url: window.location.href,
    });
  });

  atualizarBotoesExportacaoExclusivos(container, m.marcas.length > 0);

  ligarFiltrosControles();
  ligarLimpar();
  ligarComposicao();
  ligarTopModelos();
  ligarPainelDetalhe();
  ligarSorteios();
  ligarGeoCarregar();
  ligarImpressaoBlocosExclusivos(container);
  // Índice geo em background (busca por cidade, badges, painel ?detalhe=).
  void carregarIndiceGeo(true);
  if (geoAtivado) void carregarGeo(m);
}

export function renderizarExclusivos(
  container: HTMLElement,
  dados: Dados,
): void {
  const id = ++renderAtual;
  // Trocar a aba (carros/motos) muda só a query e redesenha a página: se o foco
  // estava numa aba, devolve para a aba ativa depois de montar.
  const focoAba =
    !!container.ownerDocument.activeElement?.closest(".abas-exclusivos");
  const estado = lerEstadoExclusivos(window.location.hash);
  const titulo = tituloExclusivos(estado.categoria);

  const ctxCarregando: CtxLugarExclusivos = {
    nomeCidade: null,
    ufCidade: null,
    nomeRegiao: null,
  };
  const escopoCarregando = htmlEscopoExclusivos(
    estado,
    ctxLugarExclusivos(estado, dados.municipios),
    dados.meta.ufs,
  );

  container.innerHTML =
    escopoCarregando +
    `<header class="exc-cabecalho municipio-cabecalho">` +
    `<h2 class="municipio-titulo">${esc(titulo)}</h2>` +
    abasExclusivos(estado) +
    `<p class="exc-cabecalho-sub municipio-sub">Carregando ${esc(titulo.toLowerCase())}…</p></header>` +
    renderizarSkeletonLista(8);

  document.title = tituloPagina(titulo);

  void carregarIndice().then(
    (indice) => {
      if (id !== renderAtual) return;
      desenhar(container, dados, indice);
      if (focoAba)
        container
          .querySelector<HTMLElement>('.abas-exclusivos a[aria-current="page"]')
          ?.focus({ preventScroll: true });
    },
    (erro: unknown) => {
      if (id !== renderAtual) return;
      console.error(erro);
      mostrarErroRede(container, () => renderizarExclusivos(container, dados), {
        prefixoHtml: htmlEscopoExclusivos(estado, ctxCarregando),
      });
    },
  );
}
