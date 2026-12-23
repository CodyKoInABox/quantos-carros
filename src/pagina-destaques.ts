/** Página "Destaques e recordes do Brasil" (#/destaques), carregada sob demanda. */

import "./destaques-favoritos-ui.css";
import "./destaques-filtros.css";
import "./destaques-favoritos-moderno.css";
import type { Dados } from "./dados";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import { linkMapaFoco } from "./foco-mapa";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoDestaques } from "./copiar-resumo-destaques";
import { botaoImprimir } from "./imprimir";
import { botaoBaixarCsv } from "./csv";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import {
  atualizarCacheCartaoDestaques,
  lerCacheCartaoDestaques,
} from "./cartao-destaques-png";
import { lerComModeloDoHash } from "./dados-mm";
import {
  badgeTemaCartao,
  filtrarModelosInformados,
  htmlContextoComparacao,
  htmlSkeletonCartaoDestaque,
  linkExplorarNaPesquisa,
  primeiroModeloInformado,
  textoContextoComparacao,
} from "./destaques-ux";
import { tituloPagina } from "./titulos";
import { hashExclusivos } from "./exclusivos";
import {
  acoesCartaoModelosDestaques,
  acoesCartaoMunicipioDestaques,
  acoesCartaoRankingMunicipiosDestaques,
  coletarDestinosSurpresaDestaques,
  sortearMeSurpreenda,
  temDestinosMeSurpreenda,
  type DestinoSurpresaDestaques,
  type ModeloAcaoDestaque,
} from "./destaques-acoes";
import {
  htmlBarraDescobertaDestaques,
  htmlBotoesSorteioSecundarioDestaques,
  listarModelosExclusivosParaSorteio,
  sortearCidadeDestaques,
  sortearExclusivoDestaques,
  type ModeloExclusivoParaSorteio,
} from "./destaques-descoberta";
import { temMunicipiosParaSortear } from "./municipio-aleatorio";
import {
  HASH_BRASIL,
  HASH_EXCLUSIVOS,
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRanking,
  hashRegiao,
} from "./rotas";
import type { IndiceMM } from "./mm";
import {
  FILTRO_DESTAQUES_PADRAO,
  MINIMO_AUTOMATICO,
  POP_MINIMA_DESTAQUES,
  TEMA_DESTAQUES_PADRAO,
  atalhosRegiaoDestaques,
  atalhosTemaDestaques,
  ehTemaDestaques,
  contagemCartoesPorTema,
  filtrarCartoesPorBusca,
  hashDestaques,
  hashRankingMarcasEspalhadosDestaques,
  hashRankingMarcasIdadeDestaques,
  hashRankingMarcasImportadosDestaques,
  hashRankingModelosDestaques,
  hashRankingModelosEspalhadosDestaques,
  hashRankingModelosIdadeDestaques,
  hashRankingModelosImportadosDestaques,
  htmlNomeMunicipioDestaques,
  lerBuscaDestaques,
  lerFiltroDestaques,
  lerTemaDestaques,
  sincronizarUrlDestaques,
  linkCompararTopMM,
  linkMapaAutomoveisPct,
  linkMapaCaminhoesPct,
  linkMapaCaminhonetesPct,
  linkMapaCombustivel,
  linkMapaCrescimento,
  linkMapaDimensao,
  linkMapaMotosPct,
  linkMapaOnibusPct,
  montarDestaques,
  secaoTemCartoesNoTema,
  secaoTemCartoesVisiveis,
  SLUG_ALTA_POTENCIA_MAPA,
  SLUG_POTENCIA_ACIMA_500,
  SLUG_POTENCIA_301_500,
  SLUG_POTENCIA_201_300,
  SLUG_POTENCIA_151_200,
  SLUG_POTENCIA_126_150,
  SLUG_POTENCIA_101_125,
  SLUG_POTENCIA_76_100,
  SLUG_POTENCIA_51_75,
  SLUG_POTENCIA_21_50,
  SLUG_POTENCIA_ATE_20,
  SLUG_ALIENACAO_FIDUCIARIA,
  SLUG_BRANCA,
  SLUG_CARGA,
  SLUG_COLECAO,
  SLUG_MISTO,
  SLUG_TRACAO,
  SLUG_ESPECIAL,
  SLUG_CORRIDA,
  SLUG_PASSAGEIRO,
  SLUG_DIESEL,
  SLUG_EIXOS_PESADOS_MAPA,
  SLUG_2_EIXOS,
  SLUG_1_EIXO,
  SLUG_3_EIXOS,
  SLUG_4_EIXOS,
  SLUG_5_OU_MAIS_EIXOS,
  SLUG_ETANOL,
  SLUG_FLEX,
  SLUG_GASOLINA,
  SLUG_GASOLINA_ALCOOL_ELETRICO,
  SLUG_GASOLINA_ELETRICO,
  SLUG_FLEX_GNV,
  SLUG_GASOLINA_GNV,
  SLUG_HIBRIDO,
  SLUG_DIESEL_ELETRICO,
  SLUG_ALCOOL_GNV,
  SLUG_ELETRICO_FONTE_EXTERNA,
  SLUG_ELETRICO_FONTE_INTERNA,
  SLUG_GASOLINA_GAS_NATURAL,
  SLUG_ALCOOL_GAS_NATURAL,
  SLUG_DIESEL_GNV,
  SLUG_GASOGENIO,
  SLUG_GNL,
  SLUG_DIESEL_GAS_NATURAL,
  SLUG_CELULA_COMBUSTIVEL,
  SLUG_ETANOL_ELETRICO,
  SLUG_HIBRIDO_GNV,
  SLUG_GAS_METANO,
  SLUG_HIBRIDO_PLUG_IN,
  SLUG_PRETA,
  SLUG_PRATA,
  SLUG_VERMELHA,
  SLUG_CINZA,
  SLUG_AZUL,
  SLUG_VERDE,
  SLUG_AMARELA,
  SLUG_MARROM,
  SLUG_LARANJA,
  SLUG_BEGE,
  SLUG_DOURADA,
  SLUG_ROXA,
  SLUG_ROSA,
  SLUG_GRENA,
  SLUG_FANTASIA,
  SLUG_ARRENDAMENTO,
  SLUG_RESTRICAO_ADMINISTRATIVA,
  SLUG_RESERVA_DE_DOMINIO,
  SLUG_PENHOR,
  SLUG_BAIXA_ALIENACAO_JUDICIAL,
  SLUG_BENEFICIO_TRIBUTARIO,
  SLUG_RESTRICAO_JUDICIAL,
  SLUG_RESTRICAO_ROUBO_FURTO,
  SLUG_SEM_RESTRICAO,
  resumirRecorteDestaques,
  rotuloRecorteDestaques,
  temRecorteDestaques,
  textoContagemDestaques,
  tituloDestaques,
  type CategoriaPredominante,
  type DestaquesCalculados,
  type ExtrasDestaques,
  type FiltroDestaques,
  type IdCartaoDestaque,
  type ItemMarcaDestaque,
  type ItemMarcaEspalhadosDestaque,
  type ItemMarcaIdadeDestaque,
  type ItemMarcaImportadosDestaque,
  type ItemModeloDestaque,
  type ItemModeloEspalhadosDestaque,
  type ItemModeloIdadeDestaque,
  type ItemModeloImportadosDestaque,
  type RecordeMunicipio,
  type TemaDestaques,
} from "./destaques";
import { carregarDetalhesMM } from "./ranking-mm";
import { anos } from "./municipio-mm";
import {
  FILTROS_REGIAO_MUNICIPIOS,
  hashRankingMunicipios,
  reconciliarRegiaoUf,
  type ExtrasRanking,
} from "./ranking-municipios";
import { regiaoDaUf, regiaoPorSlug } from "./regiao-estado";
import { carregarTipoHistorico, mesCurto } from "./historico";
import { carregarMetaDim, carregarNacionalDim } from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import { carregarIndice } from "./mm";

let renderAtual = 0;

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctVar = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

function navegacao(): string {
  return (
    `<nav class="lug-migalhas" aria-label="Você está em">` +
    `<a href="${esc(linkMapa())}" data-voltar>Mapa</a>` +
    `<span aria-hidden="true"> › </span>` +
    `<a href="${HASH_BRASIL}">Brasil</a>` +
    `<span aria-hidden="true"> › </span>` +
    `<span aria-current="page">Destaques</span></nav>`
  );
}

function fmtValor(
  v: number,
  formato: "inteiro" | "por-mil" | "pct" | "pct-variacao",
): string {
  switch (formato) {
    case "inteiro":
      return formatarInteiro(v);
    case "por-mil":
      return formatarPorMil(v);
    case "pct":
      return pct1.format(v) + "%";
    case "pct-variacao":
      return pctVar.format(v) + "%";
  }
}

function popTxt(p: number): string {
  return formatarInteiro(p) + " hab.";
}

function acoesCartao(links: string[]): string {
  const limpos = links.filter((l) => l.length > 0);
  if (!limpos.length) return "";
  // Separador tipográfico leve; CSS do df-ui trata o espaçamento.
  return `<nav class="dst-acoes" aria-label="Ações do destaque">${limpos.join('<span class="df-acoes-sep" aria-hidden="true"> · </span>')}</nav>`;
}

function cartaoSimples(opcoes: {
  id?: IdCartaoDestaque;
  titulo: string;
  corpo: string;
  acoes?: string[];
  nota?: string;
  contexto?: string;
  filtro?: FiltroDestaques;
}): string {
  const attr = opcoes.id ? ` data-dst-cartao="${esc(opcoes.id)}"` : "";
  const badge = opcoes.id ? badgeTemaCartao(opcoes.id) : "";
  const acoes = [...(opcoes.acoes ?? [])];
  if (
    opcoes.id &&
    opcoes.filtro &&
    !acoes.some((a) => a.includes("Explorar na Pesquisa"))
  ) {
    acoes.push(linkExplorarNaPesquisa(opcoes.id, opcoes.filtro));
  }
  return (
    `<article class="dst-cartao"${attr}>` +
    (badge ? `<p class="dst-cartao-topo">${badge}</p>` : "") +
    `<h4 class="dst-cartao-titulo">${esc(opcoes.titulo)}</h4>` +
    `<div class="dst-cartao-corpo">${opcoes.corpo}</div>` +
    (opcoes.contexto ? htmlContextoComparacao(opcoes.contexto) : "") +
    (opcoes.nota ? `<p class="nota dst-nota">${opcoes.nota}</p>` : "") +
    acoesCartao(acoes) +
    `</article>`
  );
}

/**
 * Mantém a assinatura `seTema(tema, id, html)` exigida pelos testes de fonte.
 * O filtro por tema é aplicado no DOM (`aplicarFiltrosDestaques`), para trocar
 * de tema sem remontar a página nem perder o foco do teclado.
 */
function seTema(
  _tema: TemaDestaques,
  _id: IdCartaoDestaque,
  html: string,
): string {
  return html;
}

function metaRecorde(l: RecordeMunicipio): string {
  if (typeof l.absoluto === "number")
    return (
      esc(formatarInteiro(l.absoluto)) +
      " " +
      esc(l.absolutoRotulo ?? "unidades") +
      " · " +
      esc(formatarInteiro(l.total)) +
      " veículos · " +
      esc(popTxt(l.populacao))
    );
  return (
    esc(popTxt(l.populacao)) +
    " · " +
    esc(formatarInteiro(l.total)) +
    " veículos"
  );
}

function podium(
  linhas: RecordeMunicipio[],
  formato: "inteiro" | "por-mil" | "pct" | "pct-variacao",
  vazio = "Sem dados para este recorde.",
): string {
  if (!linhas.length) return `<p class="nota">${esc(vazio)}</p>`;
  return (
    `<ol class="dst-podium">` +
    linhas
      .map(
        (l, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          // Estrela compacta ao lado do link (btn-favorito soIcone); oculta em @media print.
          `${htmlNomeMunicipioDestaques(l)}` +
          `<span class="dst-valor${i === 0 ? " dst-valor-lider" : ""}">${esc(fmtValor(l.valor, formato))}</span>` +
          `<span class="dst-meta">${metaRecorde(l)}</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function compararTop3(linhas: RecordeMunicipio[]): string {
  return acoesCartaoRankingMunicipiosDestaques(linhas)[0] ?? "";
}

function compararTop3MM(href: string | null): string {
  if (!href) return "";
  return `<a class="dst-acao-rapida" href="${esc(href)}" title="Comparar">Comparar</a>`;
}

/** Converte item de destaque de modelo para o formato das ações rápidas. */
function modeloParaAcao(
  m: Pick<ItemModeloDestaque, "nome" | "slug" | "marcaSlug" | "marcaNome">,
): ModeloAcaoDestaque {
  return {
    marcaSlug: m.marcaSlug,
    modeloSlug: m.slug,
    nome: `${m.marcaNome} ${m.nome}`,
  };
}

function verRanking(
  indicador:
    | "automoveis-por-mil"
    | "motocicletas-por-mil"
    | "motos-pct"
    | "crescimento"
    | "eletricos"
    | "total"
    | "por-mil"
    | "tipo-pct",
  filtro: FiltroDestaques,
  pop = POP_MINIMA_DESTAQUES,
  ordem: "desc" | "asc" = "desc",
  tipo = "TOTAL",
): string {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  return `<a href="${esc(
    hashRankingMunicipios({
      indicador,
      tipo,
      regiao,
      uf,
      pop,
      porte: "",
      ordem: { coluna: "valor", crescente: ordem === "asc" },
      q: "",
    }),
  )}">Ver ranking</a>`;
}

function linkMapaRecorte(filtro: FiltroDestaques): string {
  if (filtro.uf)
    return `<a href="${esc(linkMapaFoco({ tipo: "uf", uf: filtro.uf }))}">Ver no mapa</a>`;
  if (filtro.regiao)
    return `<a href="${esc(linkMapaFoco({ tipo: "regiao", slug: filtro.regiao }))}">Ver no mapa</a>`;
  return `<a href="${esc(linkMapa())}" data-voltar>Ver no mapa</a>`;
}

/** Pílulas rápidas Brasil / Grande Região (recordes municipais). */
function faixaPresets(
  filtro: FiltroDestaques,
  tema: TemaDestaques,
  q: string,
): string {
  return (
    '<nav class="rm-presets dst-regioes" aria-label="Filtrar recordes por Grande Região">' +
    '<div class="mun-nav-secoes-rolagem" role="group">' +
    atalhosRegiaoDestaques(filtro, tema, q)
      .map((p) => {
        return (
          '<a class="preset-chip mun-nav-pill' +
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
    "</div></nav>"
  );
}

/** Pílulas de filtro por tema (rolagem horizontal, alvo ≥ 44px). */
function faixaTemas(
  filtro: FiltroDestaques,
  tema: TemaDestaques,
  q: string,
): string {
  return (
    '<nav class="mun-nav-secoes dst-temas dst-filtros-temas" aria-label="Filtrar por tema">' +
    '<div class="mun-nav-secoes-rolagem" role="group">' +
    atalhosTemaDestaques(filtro, tema, q)
      .map((p) => {
        return (
          '<button type="button" class="mun-nav-pill' +
          (p.ativo ? " ativo" : "") +
          '" data-dst-tema="' +
          esc(p.id) +
          '"' +
          (p.ativo ? ' aria-pressed="true"' : ' aria-pressed="false"') +
          ">" +
          esc(p.rotulo) +
          ' <span class="dst-tema-contagem">(' +
          esc(formatarInteiro(p.contagem)) +
          ")</span></button>"
        );
      })
      .join("") +
    "</div></nav>"
  );
}

/** Faixa com totais do recorte geográfico e link para a página do lugar. */
function faixaResumoRecorte(dados: Dados, filtro: FiltroDestaques): string {
  const r = resumirRecorteDestaques(dados, filtro);
  const partes: string[] = [
    formatarInteiro(r.municipios) +
      (r.municipios === 1 ? " município" : " municípios"),
    formatarInteiro(r.frota) + " veículos",
  ];
  if (r.porMil !== null)
    partes.push(formatarPorMil(r.porMil) + " por 1.000 hab.");
  if (r.pctBrasil !== null)
    partes.push(pct1.format(r.pctBrasil) + "% da frota do Brasil");

  let link = "";
  if (filtro.uf) {
    link =
      ' · <a href="' +
      esc(hashEstado(filtro.uf)) +
      '">Abrir página do estado</a>';
  } else if (filtro.regiao) {
    link =
      ' · <a href="' +
      esc(hashRegiao(filtro.regiao)) +
      '">Abrir página da região</a>';
  }

  return (
    '<p class="rm-resumo-recorte" aria-live="polite">' +
    esc(partes.join(" • ")) +
    link +
    "</p>"
  );
}

function controles(
  dados: Dados,
  filtro: FiltroDestaques,
  tema: TemaDestaques,
  q: string,
): { presetsEBusca: string; recorteFino: string } {
  const regiaoUi =
    filtro.regiao ?? (filtro.uf ? (regiaoDaUf(filtro.uf)?.slug ?? null) : null);
  const ufsPermitidas = regiaoUi
    ? new Set(regiaoPorSlug(regiaoUi)?.ufs ?? [])
    : null;
  const ufs = Object.entries(dados.meta.ufs)
    .filter(([s]) => !ufsPermitidas || ufsPermitidas.has(s))
    .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  const rotuloTodos = regiaoUi ? "Todos da região" : "Todo o Brasil";
  const sel = (v: boolean) => (v ? " selected" : "");
  const buscaVisivel =
    '<div class="lista-controles dst-controles df-busca-principal" role="search" aria-label="Buscar destaques">' +
    '<label class="sr-only" for="dst-busca">Filtrar destaques, cidades ou temas</label>' +
    '<input type="search" id="dst-busca" placeholder="Filtrar destaques…" aria-label="Filtrar destaques, cidades ou temas" autocomplete="off" value="' +
    esc(q) +
    '" />' +
    "</div>";
  const selectsFinos =
    '<div class="lista-controles dst-controles" role="group" aria-label="Recorte geográfico fino">' +
    '<label>Região <select id="dst-regiao">' +
    FILTROS_REGIAO_MUNICIPIOS.map((f) => {
      const marcada = f.slug === null ? !regiaoUi : f.slug === regiaoUi;
      return (
        '<option value="' +
        (f.slug ?? "") +
        '"' +
        sel(marcada) +
        ">" +
        esc(f.rotulo) +
        "</option>"
      );
    }).join("") +
    "</select></label>" +
    '<label>Estado <select id="dst-uf"><option value="">' +
    esc(rotuloTodos) +
    "</option>" +
    ufs
      .map(
        ([s, n]) =>
          '<option value="' +
          s +
          '"' +
          sel(s === filtro.uf) +
          ">" +
          esc(n) +
          " (" +
          s +
          ")</option>",
      )
      .join("") +
    "</select></label>" +
    "</div>";
  return {
    presetsEBusca: faixaPresets(filtro, tema, q) + buscaVisivel,
    recorteFino:
      `<details class="df-filtros-finos">` +
      `<summary>Recorte fino (região e estado)</summary>` +
      selectsFinos +
      `</details>`,
  };
}

/** Id estável do popover "Mais ações" em `#/destaques`. */
const ID_MAIS_ACOES_DESTAQUES = "dst-mais-acoes-menu";

function itemMaisAcoesDestaques(html: string): string {
  const t = html.trim();
  return t ? `<div class="df-mais-acoes-item">${t}</div>` : "";
}

function comClasseMaisAcoesDestaques(html: string): string {
  return html
    .replace(/class="copiar-link"/g, 'class="copiar-link df-mais-acoes-ctrl"')
    .replace(/class="copiar-link /g, 'class="copiar-link df-mais-acoes-ctrl ')
    .replace(/class="rm-csv"/g, 'class="rm-csv df-mais-acoes-ctrl"')
    .replace(/class="rm-csv /g, 'class="rm-csv df-mais-acoes-ctrl ')
    .replace(
      /class="cartao-imagem"/g,
      'class="cartao-imagem df-mais-acoes-ctrl"',
    )
    .replace(
      /class="cartao-imagem /g,
      'class="cartao-imagem df-mais-acoes-ctrl ',
    );
}

/** Overflow do hero: sorteios secundários + exportar / imprimir / mapa. */
function htmlMaisAcoesDestaques(
  filtro: FiltroDestaques,
  sorteios: {
    temCidade: boolean;
    temCarro: boolean;
    temMoto: boolean;
  },
): string {
  const itens = [
    ...htmlBotoesSorteioSecundarioDestaques(sorteios),
    linkMapaRecorte(filtro),
    comClasseMaisAcoesDestaques(botaoCopiarLink()),
    comClasseMaisAcoesDestaques(botaoCopiarResumo()),
    comClasseMaisAcoesDestaques(botaoBaixarCsv()),
    comClasseMaisAcoesDestaques(botaoBaixarCartao()),
    comClasseMaisAcoesDestaques(botaoImprimir()),
  ].map(itemMaisAcoesDestaques);
  return (
    `<div class="df-mais-acoes">` +
    `<button type="button" class="mun-acao df-mais-acoes-btn" ` +
    `popovertarget="${ID_MAIS_ACOES_DESTAQUES}" aria-expanded="false" ` +
    `aria-haspopup="true" aria-controls="${ID_MAIS_ACOES_DESTAQUES}" ` +
    `data-df-mais-acoes-btn>Mais ações</button>` +
    `<div id="${ID_MAIS_ACOES_DESTAQUES}" popover="auto" class="df-mais-acoes-menu" ` +
    `data-df-mais-acoes role="group" aria-label="Mais ações">` +
    itens.join("") +
    `</div></div>`
  );
}

/** Popover Mais ações: aria + fallback sem Popover API. */
function ligarMaisAcoesDestaques(container: HTMLElement): void {
  const btn = container.querySelector<HTMLButtonElement>(
    "[data-df-mais-acoes-btn]",
  );
  const menu = container.querySelector<HTMLElement>("[data-df-mais-acoes]");
  if (!btn || !menu) return;
  if (btn.dataset.dfMaisLigado === "1") return;
  btn.dataset.dfMaisLigado = "1";

  const sincronizarAria = (aberto: boolean) => {
    btn.setAttribute("aria-expanded", aberto ? "true" : "false");
  };

  const posicionarPertoDoBotao = () => {
    if (
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("anchor-name", "--qc-df-mais")
    ) {
      return;
    }
    const r = btn.getBoundingClientRect();
    const mw = menu.offsetWidth || 220;
    const mh = menu.offsetHeight || 160;
    const top = Math.min(r.bottom + 6, window.innerHeight - mh - 8);
    const left = Math.min(Math.max(8, r.left), window.innerWidth - mw - 8);
    menu.style.position = "fixed";
    menu.style.margin = "0";
    menu.style.inset = "auto";
    menu.style.top = `${Math.max(8, top)}px`;
    menu.style.left = `${left}px`;
  };

  const temPopover =
    typeof (menu as HTMLElement & { showPopover?: () => void }).showPopover ===
    "function";

  if (temPopover) {
    menu.addEventListener("toggle", (ev) => {
      const aberto =
        "newState" in ev
          ? (ev as ToggleEvent).newState === "open"
          : menu.matches(":popover-open");
      sincronizarAria(aberto);
      if (aberto) posicionarPertoDoBotao();
    });
    return;
  }

  menu.hidden = true;
  btn.removeAttribute("popovertarget");
  const fechar = () => {
    menu.hidden = true;
    sincronizarAria(false);
  };
  const abrir = () => {
    menu.hidden = false;
    sincronizarAria(true);
    posicionarPertoDoBotao();
  };
  btn.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    if (menu.hidden) abrir();
    else fechar();
  });
  document.addEventListener("pointerdown", (ev) => {
    if (menu.hidden) return;
    const t = ev.target as Node | null;
    if (t && (menu.contains(t) || btn.contains(t))) return;
    fechar();
  });
  document.addEventListener("keydown", (ev) => {
    if (ev.key !== "Escape" || menu.hidden) return;
    fechar();
    btn.focus();
  });
}

/** Na impressão, abre os painéis `<details>` para o conteúdo útil sair no papel. */
function ligarPaineisImpressaoDestaques(container: HTMLElement): void {
  const abrir = () => {
    for (const el of container.querySelectorAll<HTMLDetailsElement>(
      "details.df-painel",
    )) {
      el.open = true;
    }
  };
  const mql = window.matchMedia("print");
  const onChange = () => {
    if (mql.matches) abrir();
  };
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", onChange);
  } else {
    mql.addListener(onChange);
  }
  window.addEventListener("beforeprint", abrir);
}

/** Título curto na UI; o `document.title` continua com o título completo. */
function tituloCurtoDestaques(
  filtro: FiltroDestaques,
  tituloCheio: string,
): string {
  if (!temRecorteDestaques(filtro)) return "Destaques";
  const traco = tituloCheio.indexOf("—");
  if (traco >= 0) return `Destaques — ${tituloCheio.slice(traco + 1).trim()}`;
  return "Destaques";
}

/** Contagem ao vivo + estado vazio da busca instantânea. */
function faixaBuscaStatus(
  filtro: FiltroDestaques,
  tema: TemaDestaques,
  q: string,
): string {
  const limparTema =
    tema !== TEMA_DESTAQUES_PADRAO
      ? ` · <a href="${esc(hashDestaques(filtro, TEMA_DESTAQUES_PADRAO, q))}">Limpar tema</a>`
      : "";
  return (
    '<p class="nota dst-busca-contagem" aria-live="polite" hidden></p>' +
    '<div class="dst-busca-vazio" hidden>' +
    '<p class="rm-vazio">Nenhum destaque corresponde a este filtro. ' +
    '<button type="button" class="filtro-limpar" data-dst-busca-limpar>Limpar filtro</button>' +
    limparTema +
    "</p></div>"
  );
}

/**
 * Atualiza os `href` dos chips de região/tema (e “Limpar tema”) para
 * preservar o `?q=` ao trocar de recorte ou categoria.
 */
function atualizarHrefsChipsDestaques(
  container: HTMLElement,
  filtro: FiltroDestaques,
  tema: TemaDestaques,
  q: string,
): void {
  const regioes = container.querySelectorAll<HTMLAnchorElement>(
    ".rm-presets:not(.dst-temas) a.preset-chip",
  );
  const atalhosR = atalhosRegiaoDestaques(filtro, tema, q);
  regioes.forEach((a, i) => {
    const href = atalhosR[i]?.href;
    if (href) a.setAttribute("href", href);
  });
  // Pills de tema são <button data-dst-tema> (sem href); só a região usa <a>.
  const limparTema =
    container.querySelector<HTMLAnchorElement>(".dst-busca-vazio a");
  if (limparTema) {
    limparTema.setAttribute(
      "href",
      hashDestaques(filtro, TEMA_DESTAQUES_PADRAO, q),
    );
  }
}

/** Desabilita CSV / Copiar resumo / Cartão PNG quando a busca zera os cartões. */
function atualizarBotoesExportacaoDestaques(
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

/**
 * Aplica a busca instantânea: esconde cartões que não batem, atualiza a
 * contagem e o estado vazio, omite seções sem cartões visíveis e desabilita
 * as exportações quando não há cartões visíveis.
 */
function atualizarPillsTema(container: HTMLElement, tema: TemaDestaques): void {
  for (const btn of container.querySelectorAll<HTMLButtonElement>(
    "[data-dst-tema]",
  )) {
    const id = btn.getAttribute("data-dst-tema");
    const ativo = id === tema;
    btn.classList.toggle("ativo", ativo);
    btn.setAttribute("aria-pressed", ativo ? "true" : "false");
  }
}

/**
 * Aplica tema + busca: esconde cartões que não batem, atualiza contagem /
 * estado vazio / seções e desabilita exportações quando não há cartões.
 */
function aplicarBuscaDestaques(
  container: HTMLElement,
  tema: TemaDestaques,
  d: DestaquesCalculados,
  consulta: string,
): void {
  const ids = filtrarCartoesPorBusca(tema, consulta, d);
  const visiveis = new Set(ids);
  const totalTema = contagemCartoesPorTema()[tema];
  const filtrando = consulta.trim().length > 0;

  for (const el of container.querySelectorAll<HTMLElement>(
    "[data-dst-cartao]",
  )) {
    const id = el.getAttribute("data-dst-cartao") as IdCartaoDestaque | null;
    if (!id) continue;
    el.hidden = !visiveis.has(id);
  }

  for (const secao of container.querySelectorAll<HTMLElement>(".dst-secao")) {
    const mun = secao.querySelector("[data-dst-municipios]");
    const evo = secao.querySelector("[data-dst-evolucao]");
    const mm = secao.querySelector("[data-dst-marcas]");
    let chave: "municipios" | "evolucao" | "marcas" | null = null;
    if (mun) chave = "municipios";
    else if (evo) chave = "evolucao";
    else if (mm) chave = "marcas";
    if (!chave) continue;
    secao.hidden = !secaoTemCartoesVisiveis(chave, visiveis);
  }

  const contagem = container.querySelector<HTMLElement>(".dst-busca-contagem");
  if (contagem) {
    if (filtrando || tema !== TEMA_DESTAQUES_PADRAO) {
      contagem.hidden = false;
      contagem.textContent = textoContagemDestaques(
        ids.length,
        totalTema,
        filtrando || tema !== TEMA_DESTAQUES_PADRAO,
      );
    } else {
      contagem.hidden = true;
      contagem.textContent = "";
    }
  }

  const vazio = container.querySelector<HTMLElement>(".dst-busca-vazio");
  if (vazio)
    vazio.hidden = !(
      ids.length === 0 &&
      (filtrando || tema !== TEMA_DESTAQUES_PADRAO)
    );

  atualizarBotoesExportacaoDestaques(container, ids.length > 0);

  const cache = lerCacheCartaoDestaques();
  if (cache) {
    atualizarCacheCartaoDestaques({ ...cache, consulta });
  }
}

function cartaoExtremo(
  id: IdCartaoDestaque,
  titulo: string,
  r: RecordeMunicipio | null,
  ordem: "maior" | "menor",
  filtro: FiltroDestaques,
): string {
  if (!r)
    return cartaoSimples({
      id,
      titulo,
      corpo: `<p class="nota">Sem dados.</p>`,
      filtro,
    });
  return cartaoSimples({
    id,
    titulo,
    corpo:
      // Estrela compacta ao lado do link (btn-favorito soIcone); oculta em @media print.
      `<p class="dst-destaque">${htmlNomeMunicipioDestaques(r)}</p>` +
      `<p class="dst-numero" aria-label="Valor do recorde">${esc(formatarInteiro(r.valor))} <span class="dst-numero-unidade">veículos</span></p>` +
      `<p class="dst-subtitulo">${esc(popTxt(r.populacao))} · ${esc(r.uf)}</p>`,
    contexto: textoContextoComparacao({
      liderNome: r.nome,
      liderUf: r.uf,
      valorLider: r.valor,
      formato: "inteiro",
    }),
    filtro,
    acoes: [
      ...acoesCartaoMunicipioDestaques({ codigo: r.codigo, nome: r.nome }),
      verRanking("total", filtro, 0, ordem === "maior" ? "desc" : "asc"),
    ],
  });
}

/** Nota discreta quando o recorte tem poucos municípios ≥ 50 mil (não vazios). */
function notaPisoRecorte(
  linhas: RecordeMunicipio[],
  filtro: FiltroDestaques,
): string | undefined {
  if (!temRecorteDestaques(filtro)) return undefined;
  if (linhas.length === 0) return undefined;
  if (linhas.length < 3)
    return `Só ${formatarInteiro(linhas.length)} município${linhas.length === 1 ? "" : "s"} com pelo menos ${formatarInteiro(POP_MINIMA_DESTAQUES)} habitantes neste recorte.`;
  return undefined;
}

function juntarNotas(...partes: (string | undefined)[]): string | undefined {
  const limpas = partes.filter((p): p is string => !!p && p.length > 0);
  return limpas.length ? limpas.join(" ") : undefined;
}

function cartaoPodio(opcoes: {
  id: IdCartaoDestaque;
  titulo: string;
  linhas: RecordeMunicipio[];
  formato: "por-mil" | "pct" | "pct-variacao";
  /**
   * Indicador do “Ver ranking”. Omitir quando o cartão só tem mapa
   * (ex.: diesel / GNV / flex / etanol / gasolina — sem indicador dedicado
   * no ranking de municípios).
   */
  indicadorRanking?:
    | "automoveis-por-mil"
    | "motocicletas-por-mil"
    | "motos-pct"
    | "crescimento"
    | "eletricos"
    | "por-mil"
    | "tipo-pct";
  filtro: FiltroDestaques;
  nota?: string;
  acoesExtra?: string[];
  /** Coluna SENATRAN no ranking (padrão TOTAL; ex.: CAMINHAO). */
  tipoRanking?: string;
  /** Direção do “Ver ranking” (padrão desc; use asc em “Menos …”). */
  ordemRanking?: "desc" | "asc";
}): string {
  const vazio = temRecorteDestaques(opcoes.filtro)
    ? `Nenhum município com pelo menos ${formatarInteiro(POP_MINIMA_DESTAQUES)} habitantes neste recorte.`
    : "Sem dados para este recorde.";
  const lider = opcoes.linhas[0];
  return cartaoSimples({
    id: opcoes.id,
    titulo: opcoes.titulo,
    corpo: podium(opcoes.linhas, opcoes.formato, vazio),
    nota: opcoes.nota,
    contexto: lider
      ? textoContextoComparacao({
          liderNome: lider.nome,
          liderUf: lider.uf,
          valorLider: lider.valor,
          formato: opcoes.formato,
        })
      : undefined,
    filtro: opcoes.filtro,
    acoes: [
      compararTop3(opcoes.linhas),
      ...(opcoes.acoesExtra ?? []),
      ...(opcoes.indicadorRanking
        ? [
            verRanking(
              opcoes.indicadorRanking,
              opcoes.filtro,
              POP_MINIMA_DESTAQUES,
              opcoes.ordemRanking ?? "desc",
              opcoes.tipoRanking ?? "TOTAL",
            ),
          ]
        : []),
    ],
  });
}

function listaMarcas(itens: ItemMarcaDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de marcas.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(formatarInteiro(m.total))}</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

const fmtAnoMedio = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function listaMarcasIdade(itens: ItemMarcaIdadeDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de marcas.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(fmtAnoMedio.format(m.anoMedio))} · ${esc(anos(m.idade))}</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoMarcasIdade(
  id: IdCartaoDestaque,
  titulo: string,
  itens: ItemMarcaIdadeDestaque[],
  ordem: "mais-novos" | "mais-antigos",
  filtro: FiltroDestaques,
): string {
  return cartaoSimples({
    id,
    titulo,
    corpo: listaMarcasIdade(itens),
    nota: `Entre marcas com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos (mesmo critério do ranking).`,
    filtro,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "marcas",
          itens.map((m) => m.slug),
        ),
      ),
      `<a href="${esc(hashRankingMarcasIdadeDestaques(ordem))}">Ver ranking</a>`,
    ],
  });
}

function listaMarcasImportadas(itens: ItemMarcaImportadosDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de marcas.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(pct1.format(m.pctImportados * 100))}% importados</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoMarcasImportadas(
  itens: ItemMarcaImportadosDestaque[],
  filtro: FiltroDestaques,
): string {
  return cartaoSimples({
    id: "marcas-mais-importadas",
    titulo: "Marcas mais importadas",
    corpo: listaMarcasImportadas(itens),
    nota: `Entre marcas com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos (mesmo critério do ranking).`,
    filtro,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "marcas",
          itens.map((m) => m.slug),
        ),
      ),
      `<a href="${esc(hashRankingMarcasImportadosDestaques())}">Ver ranking</a>`,
    ],
  });
}

function listaMarcasEspalhadas(itens: ItemMarcaEspalhadosDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de marcas.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(formatarInteiro(m.municipios))} município${m.municipios === 1 ? "" : "s"}</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoMarcasEspalhadas(
  itens: ItemMarcaEspalhadosDestaque[],
  filtro: FiltroDestaques,
): string {
  return cartaoSimples({
    id: "marcas-mais-espalhadas",
    titulo: "Marcas mais espalhadas no Brasil",
    corpo: listaMarcasEspalhadas(itens),
    nota: `Entre marcas com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos (mesmo critério do ranking com esse piso).`,
    filtro,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "marcas",
          itens.map((m) => m.slug),
        ),
      ),
      `<a href="${esc(hashRankingMarcasEspalhadosDestaques())}">Ver ranking</a>`,
    ],
  });
}

function listaModelosIdade(itens: ItemModeloIdadeDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de modelos.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashModelo(m.marcaSlug, m.slug))}">${esc(m.marcaNome)} ${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(fmtAnoMedio.format(m.anoMedio))} · ${esc(anos(m.idade))}</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoModelosIdade(
  id: IdCartaoDestaque,
  titulo: string,
  itens: ItemModeloIdadeDestaque[],
  ordem: "mais-novos" | "mais-antigos",
  filtro: FiltroDestaques,
): string {
  return cartaoSimples({
    id,
    titulo,
    corpo: listaModelosIdade(itens),
    nota: `Entre modelos com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos, sem “Sem modelo informado” (mesmo critério do ranking).`,
    filtro,
    acoes: [
      ...acoesCartaoModelosDestaques(itens.map(modeloParaAcao)),
      `<a href="${esc(hashRankingModelosIdadeDestaques(ordem))}">Ver ranking</a>`,
    ],
  });
}

function listaModelosImportados(itens: ItemModeloImportadosDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de modelos.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashModelo(m.marcaSlug, m.slug))}">${esc(m.marcaNome)} ${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(pct1.format(m.pctImportados * 100))}% importados</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoModelosImportados(
  itens: ItemModeloImportadosDestaque[],
  filtro: FiltroDestaques,
): string {
  return cartaoSimples({
    id: "modelos-mais-importados",
    titulo: "Modelos mais importados",
    corpo: listaModelosImportados(itens),
    nota: `Entre modelos com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos, sem “Sem modelo informado” (mesmo critério do ranking).`,
    filtro,
    acoes: [
      ...acoesCartaoModelosDestaques(itens.map(modeloParaAcao)),
      `<a href="${esc(hashRankingModelosImportadosDestaques())}">Ver ranking</a>`,
    ],
  });
}

function listaModelosEspalhados(itens: ItemModeloEspalhadosDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de modelos.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashModelo(m.marcaSlug, m.slug))}">${esc(m.marcaNome)} ${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(formatarInteiro(m.municipios))} município${m.municipios === 1 ? "" : "s"}</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoModelosEspalhados(
  itens: ItemModeloEspalhadosDestaque[],
  filtro: FiltroDestaques,
): string {
  return cartaoSimples({
    id: "modelos-mais-espalhados",
    titulo: "Modelos mais espalhados no Brasil",
    corpo: listaModelosEspalhados(itens),
    nota: `Entre modelos com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos, sem “Sem modelo informado” (mesmo critério do ranking com esse piso).`,
    filtro,
    acoes: [
      ...acoesCartaoModelosDestaques(itens.map(modeloParaAcao)),
      `<a href="${esc(hashRankingModelosEspalhadosDestaques())}">Ver ranking</a>`,
    ],
  });
}

function listaModelos(itens: ItemModeloDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de modelos.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashModelo(m.marcaSlug, m.slug))}">${esc(m.marcaNome)} ${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(formatarInteiro(m.total))}</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoCategoria(
  id: IdCartaoDestaque,
  titulo: string,
  cat: CategoriaPredominante | null,
  dim: "cor" | "combustivel",
): string {
  if (!cat)
    return cartaoSimples({
      id,
      titulo,
      corpo: `<p class="nota">Sem dados.</p>`,
    });
  const mapa =
    window.location.pathname +
    `?dim=${encodeURIComponent(dim)}&valor=${encodeURIComponent(cat.slug)}`;
  return cartaoSimples({
    id,
    titulo,
    corpo:
      `<p class="dst-destaque">${esc(cat.rotulo)}</p>` +
      `<p class="dst-numero">${esc(pct1.format(cat.pct))}%</p>` +
      `<p class="dst-meta">${esc(formatarInteiro(cat.qtd))} veículos</p>`,
    acoes: [`<a href="${esc(mapa)}">Ver no mapa</a>`],
  });
}

/**
 * Seção com divulgação progressiva (`<details>`).
 * Municípios ficam abertos; blocos longos começam recolhidos.
 */
function secao(
  titulo: string,
  grade: string,
  intro = "",
  aberto = true,
  resumo = "",
): string {
  return (
    `<details class="df-painel secao dst-secao"${aberto ? " open" : ""}>` +
    `<summary class="df-painel-sumario">` +
    `<span class="df-painel-titulo">${esc(titulo)}</span>` +
    (resumo ? `<span class="df-painel-resumo">${esc(resumo)}</span>` : "") +
    `</summary>` +
    `<div class="df-painel-corpo">` +
    (intro ? `<p class="dst-intro">${intro}</p>` : "") +
    `<div class="dst-grade">${grade}</div>` +
    `</div></details>`
  );
}

function notaPiso(): string {
  return `Entre municípios com pelo menos ${formatarInteiro(POP_MINIMA_DESTAQUES)} habitantes.`;
}

function escopoFrase(filtro: FiltroDestaques): {
  doLugar: string;
  noLugarTodo: string;
} {
  if (filtro.uf) return { doLugar: "do estado", noLugarTodo: "No estado todo" };
  if (filtro.regiao)
    return { doLugar: "da região", noLugarTodo: "Na região toda" };
  return { doLugar: "do país", noLugarTodo: "No país todo" };
}

function htmlMunicipios(
  d: DestaquesCalculados,
  filtro: FiltroDestaques,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
): string {
  const escopo = escopoFrase(filtro);
  const notaGeral = d.autosPorMilGeral
    ? `${escopo.noLugarTodo} (sem piso de população), a liderança fica com ${esc(d.autosPorMilGeral.nome)} (${esc(d.autosPorMilGeral.uf)}), com ${esc(formatarPorMil(d.autosPorMilGeral.valor))} automóveis por 1.000 hab. e ${esc(popTxt(d.autosPorMilGeral.populacao))}.`
    : undefined;
  return (
    seTema(
      tema,
      "maior-frota",
      cartaoExtremo(
        "maior-frota",
        `Maior frota ${escopo.doLugar}`,
        d.maiorFrota,
        "maior",
        filtro,
      ),
    ) +
    seTema(
      tema,
      "menor-frota",
      cartaoExtremo(
        "menor-frota",
        `Menor frota ${escopo.doLugar}`,
        d.menorFrota,
        "menor",
        filtro,
      ),
    ) +
    seTema(
      tema,
      "menos-veiculos-por-mil",
      cartaoPodio({
        id: "menos-veiculos-por-mil",
        titulo: "Menos veículos por 1.000 hab.",
        linhas: d.menosVeiculosPorMil,
        formato: "por-mil",
        indicadorRanking: "por-mil",
        filtro,
        ordemRanking: "asc",
        nota: juntarNotas(
          `${notaPiso()} Menor motorização (frota total / população).`,
          notaPisoRecorte(d.menosVeiculosPorMil, filtro),
        ),
      }),
    ) +
    seTema(
      tema,
      "autos-por-mil",
      cartaoPodio({
        id: "autos-por-mil",
        titulo: "Mais automóveis por 1.000 hab.",
        linhas: d.autosPorMil,
        formato: "por-mil",
        indicadorRanking: "automoveis-por-mil",
        filtro,
        nota: juntarNotas(notaGeral, notaPisoRecorte(d.autosPorMil, filtro)),
      }),
    ) +
    seTema(
      tema,
      "autos-pct",
      cartaoPodio({
        id: "autos-pct",
        titulo: "Maior fatia de automóveis",
        linhas: d.autosPct,
        formato: "pct",
        indicadorRanking: "tipo-pct",
        filtro,
        tipoRanking: "AUTOMOVEL",
        nota: juntarNotas(
          `${notaPiso()} Participação de automóveis no total da frota.`,
          notaPisoRecorte(d.autosPct, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaAutomoveisPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
        ],
      }),
    ) +
    seTema(
      tema,
      "motos-por-mil",
      cartaoPodio({
        id: "motos-por-mil",
        titulo: "Mais motocicletas por 1.000 hab.",
        linhas: d.motosPorMil,
        formato: "por-mil",
        indicadorRanking: "motocicletas-por-mil",
        filtro,
        nota: notaPisoRecorte(d.motosPorMil, filtro),
      }),
    ) +
    seTema(
      tema,
      "motos-pct",
      cartaoPodio({
        id: "motos-pct",
        titulo: "Maior fatia de motocicletas",
        linhas: d.motosPct,
        formato: "pct",
        indicadorRanking: "motos-pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de motocicletas no total da frota.`,
          notaPisoRecorte(d.motosPct, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaMotosPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
        ],
      }),
    ) +
    seTema(
      tema,
      "caminhoes-por-mil",
      cartaoPodio({
        id: "caminhoes-por-mil",
        titulo: "Mais caminhões por 1.000 hab.",
        linhas: d.caminhoesPorMil,
        formato: "por-mil",
        indicadorRanking: "por-mil",
        filtro,
        tipoRanking: "CAMINHAO",
        nota: notaPisoRecorte(d.caminhoesPorMil, filtro),
      }),
    ) +
    seTema(
      tema,
      "caminhoes-pct",
      cartaoPodio({
        id: "caminhoes-pct",
        titulo: "Maior fatia de caminhões",
        linhas: d.caminhoesPct,
        formato: "pct",
        indicadorRanking: "tipo-pct",
        filtro,
        tipoRanking: "CAMINHAO",
        nota: juntarNotas(
          `${notaPiso()} Participação de caminhões no total da frota.`,
          notaPisoRecorte(d.caminhoesPct, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCaminhoesPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
        ],
      }),
    ) +
    seTema(
      tema,
      "onibus-por-mil",
      cartaoPodio({
        id: "onibus-por-mil",
        titulo: "Mais ônibus por 1.000 hab.",
        linhas: d.onibusPorMil,
        formato: "por-mil",
        indicadorRanking: "por-mil",
        filtro,
        tipoRanking: "ONIBUS",
        nota: notaPisoRecorte(d.onibusPorMil, filtro),
      }),
    ) +
    seTema(
      tema,
      "onibus-pct",
      cartaoPodio({
        id: "onibus-pct",
        titulo: "Maior fatia de ônibus",
        linhas: d.onibusPct,
        formato: "pct",
        indicadorRanking: "tipo-pct",
        filtro,
        tipoRanking: "ONIBUS",
        nota: juntarNotas(
          `${notaPiso()} Participação de ônibus no total da frota.`,
          notaPisoRecorte(d.onibusPct, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaOnibusPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
        ],
      }),
    ) +
    seTema(
      tema,
      "caminhonetes-por-mil",
      cartaoPodio({
        id: "caminhonetes-por-mil",
        titulo: "Mais caminhonetes por 1.000 hab.",
        linhas: d.caminhonetesPorMil,
        formato: "por-mil",
        indicadorRanking: "por-mil",
        filtro,
        tipoRanking: "CAMINHONETE",
        nota: notaPisoRecorte(d.caminhonetesPorMil, filtro),
      }),
    ) +
    seTema(
      tema,
      "caminhonetes-pct",
      cartaoPodio({
        id: "caminhonetes-pct",
        titulo: "Maior fatia de caminhonetes",
        linhas: d.caminhonetesPct,
        formato: "pct",
        indicadorRanking: "tipo-pct",
        filtro,
        tipoRanking: "CAMINHONETE",
        nota: juntarNotas(
          `${notaPiso()} Participação de caminhonetes no total da frota.`,
          notaPisoRecorte(d.caminhonetesPct, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCaminhonetesPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
        ],
      }),
    )
  );
}

function sufixoNacional(filtro: FiltroDestaques): string {
  return temRecorteDestaques(filtro) ? " (no Brasil inteiro)" : " no Brasil";
}

function cartaoCarregando(
  id: IdCartaoDestaque,
  titulo: string,
  msg: string,
): string {
  return (
    `<article class="dst-cartao" data-dst-cartao="${esc(id)}" aria-busy="true" aria-label="${esc(msg)}">` +
    `<p class="dst-cartao-topo">${badgeTemaCartao(id)}</p>` +
    `<h4 class="dst-cartao-titulo">${esc(titulo)}</h4>` +
    htmlSkeletonCartaoDestaque(3) +
    `</article>`
  );
}

function htmlEvolucao(
  d: DestaquesCalculados,
  periodo: string | null,
  filtro: FiltroDestaques,
  combustivelPronto = false,
  potenciaPronto = false,
  especiePronto = false,
  restricaoPronto = false,
  corMapaPronto = false,
  eixosPronto = false,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
): string {
  const notaCrescimento = (linhas: RecordeMunicipio[]) =>
    juntarNotas(
      periodo
        ? `Variação do total de veículos (${esc(periodo)}). ${notaPiso()}`
        : notaPiso(),
      notaPisoRecorte(linhas, filtro),
    );
  const linkMapaCresc = `<a href="${esc(linkMapaCrescimento(window.location.pathname, filtro))}">Ver no mapa</a>`;
  const carregando =
    periodo === null
      ? cartaoCarregando(
          "crescimento",
          "Maior crescimento 2013 → 2026",
          "Carregando a série histórica…",
        )
      : cartaoPodio({
          id: "crescimento",
          titulo: "Maior crescimento 2013 → 2026",
          linhas: d.crescimento,
          formato: "pct-variacao",
          indicadorRanking: "crescimento",
          filtro,
          nota: notaCrescimento(d.crescimento),
          acoesExtra: [linkMapaCresc],
        });
  const carregandoMenor =
    periodo === null
      ? cartaoCarregando(
          "menor-crescimento",
          "Menor crescimento 2013 → 2026",
          "Carregando a série histórica…",
        )
      : cartaoPodio({
          id: "menor-crescimento",
          titulo: "Menor crescimento 2013 → 2026",
          linhas: d.menorCrescimento,
          formato: "pct-variacao",
          indicadorRanking: "crescimento",
          filtro,
          ordemRanking: "asc",
          nota: notaCrescimento(d.menorCrescimento),
          acoesExtra: [linkMapaCresc],
        });
  const elet = combustivelPronto
    ? cartaoPodio({
        id: "eletricos",
        titulo: "Mais elétricos e híbridos (%)",
        linhas: d.eletricos,
        formato: "pct",
        indicadorRanking: "eletricos",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação na frota com combustível informado.`,
          notaPisoRecorte(d.eletricos, filtro),
        ),
      })
    : cartaoCarregando(
        "eletricos",
        "Mais elétricos e híbridos (%)",
        "Carregando o perfil de combustível…",
      );
  const diesel = combustivelPronto
    ? cartaoPodio({
        id: "diesel",
        titulo: "Mais veículos a diesel (%)",
        linhas: d.diesel,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Diesel (slug ${SLUG_DIESEL}) — sem diesel/elétrico nem misturas com GNV.`,
          notaPisoRecorte(d.diesel, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, SLUG_DIESEL, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "diesel",
        "Mais veículos a diesel (%)",
        "Carregando o perfil de combustível…",
      );
  const gnv = combustivelPronto
    ? cartaoPodio({
        id: "gnv",
        titulo: "Mais veículos a GNV (%)",
        linhas: d.gnv,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Soma de todas as categorias com gás natural veicular (GNV), inclusive misturas.`,
          notaPisoRecorte(d.gnv, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, "gas-natural-veicular", filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gnv",
        "Mais veículos a GNV (%)",
        "Carregando o perfil de combustível…",
      );
  const flex = combustivelPronto
    ? cartaoPodio({
        id: "flex",
        titulo: "Mais veículos flex (%)",
        linhas: d.flex,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Álcool / Gasolina (flex) (slug ${SLUG_FLEX}) — sem flex+GNV nem híbrido flex.`,
          notaPisoRecorte(d.flex, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, SLUG_FLEX, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "flex",
        "Mais veículos flex (%)",
        "Carregando o perfil de combustível…",
      );
  const etanol = combustivelPronto
    ? cartaoPodio({
        id: "etanol",
        titulo: "Mais veículos a etanol (%)",
        linhas: d.etanol,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Álcool (slug ${SLUG_ETANOL}) — sem álcool+GNV nem etanol/elétrico.`,
          notaPisoRecorte(d.etanol, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, SLUG_ETANOL, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "etanol",
        "Mais veículos a etanol (%)",
        "Carregando o perfil de combustível…",
      );
  const gasolina = combustivelPronto
    ? cartaoPodio({
        id: "gasolina",
        titulo: "Mais veículos a gasolina (%)",
        linhas: d.gasolina,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Gasolina (slug ${SLUG_GASOLINA}) — sem flex, gasolina+GNV nem gasolina/elétrico.`,
          notaPisoRecorte(d.gasolina, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, SLUG_GASOLINA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gasolina",
        "Mais veículos a gasolina (%)",
        "Carregando o perfil de combustível…",
      );
  const gasolinaEletrico = combustivelPronto
    ? cartaoPodio({
        id: "gasolina-eletrico",
        titulo: "Mais veículos híbridos gasolina/elétrico (%)",
        linhas: d.gasolinaEletrico,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Gasolina / Elétrico (híbrido) (slug ${SLUG_GASOLINA_ELETRICO}) — sem híbrido flex, diesel/elétrico, plug-in nem a categoria “Híbrido”. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.gasolinaEletrico, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOLINA_ELETRICO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gasolina-eletrico",
        "Mais veículos híbridos gasolina/elétrico (%)",
        "Carregando o perfil de combustível…",
      );
  const gasolinaAlcoolEletrico = combustivelPronto
    ? cartaoPodio({
        id: "gasolina-alcool-eletrico",
        titulo: "Mais veículos híbridos flex (%)",
        linhas: d.gasolinaAlcoolEletrico,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Gasolina / Álcool / Elétrico (híbrido flex) (slug ${SLUG_GASOLINA_ALCOOL_ELETRICO}) — sem híbrido gasolina/elétrico, diesel/elétrico, plug-in nem a categoria “Híbrido”. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.gasolinaAlcoolEletrico, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOLINA_ALCOOL_ELETRICO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gasolina-alcool-eletrico",
        "Mais veículos híbridos flex (%)",
        "Carregando o perfil de combustível…",
      );
  const hibridoPlugIn = combustivelPronto
    ? cartaoPodio({
        id: "hibrido-plug-in",
        titulo: "Mais veículos híbridos plug-in (%)",
        linhas: d.hibridoPlugIn,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Híbrido plug-in (slug ${SLUG_HIBRIDO_PLUG_IN}) — sem híbrido gasolina/elétrico, híbrido flex, diesel/elétrico nem a categoria “Híbrido”. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.hibridoPlugIn, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_HIBRIDO_PLUG_IN, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "hibrido-plug-in",
        "Mais veículos híbridos plug-in (%)",
        "Carregando o perfil de combustível…",
      );
  const flexGnv = combustivelPronto
    ? cartaoPodio({
        id: "gasolina-alcool-gas-natural",
        titulo: "Mais veículos flex + GNV (%)",
        linhas: d.flexGnv,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Gasolina / Álcool / Gás natural (flex + GNV, slug ${SLUG_FLEX_GNV}) — sem flex puro, gasolina+GNV, álcool+GNV nem outras misturas com gás natural. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.flexGnv, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_FLEX_GNV, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gasolina-alcool-gas-natural",
        "Mais veículos flex + GNV (%)",
        "Carregando o perfil de combustível…",
      );
  const gasolinaGnv = combustivelPronto
    ? cartaoPodio({
        id: "gasolina-gas-natural-veicular",
        titulo: "Mais veículos gasolina + GNV (%)",
        linhas: d.gasolinaGnv,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Gasolina / Gás natural veicular (GNV, slug ${SLUG_GASOLINA_GNV}) — sem gasolina pura, flex+GNV, álcool+GNV nem outras misturas com gás natural. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.gasolinaGnv, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOLINA_GNV, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gasolina-gas-natural-veicular",
        "Mais veículos gasolina + GNV (%)",
        "Carregando o perfil de combustível…",
      );
  const hibrido = combustivelPronto
    ? cartaoPodio({
        id: "hibrido",
        titulo: "Mais veículos híbridos (%)",
        linhas: d.hibrido,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN HIBRIDO (slug ${SLUG_HIBRIDO}) — distinta de GASOLINA/ELETRICO, GASOLINA/ALCOOL/ELETRICO e HIBRIDO PLUG-IN, e sem híbrido+GNV. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.hibrido, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_HIBRIDO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "hibrido",
        "Mais veículos híbridos (%)",
        "Carregando o perfil de combustível…",
      );
  const dieselEletrico = combustivelPronto
    ? cartaoPodio({
        id: "diesel-eletrico",
        titulo: "Mais veículos híbridos diesel/elétrico (%)",
        linhas: d.dieselEletrico,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN DIESEL/ELETRICO (slug ${SLUG_DIESEL_ELETRICO}) — híbrido diesel/elétrico, distinto de DIESEL e de HIBRIDO. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.dieselEletrico, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_DIESEL_ELETRICO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "diesel-eletrico",
        "Mais veículos híbridos diesel/elétrico (%)",
        "Carregando o perfil de combustível…",
      );
  const alcoolGnv = combustivelPronto
    ? cartaoPodio({
        id: "alcool-gas-natural-veicular",
        titulo: "Mais veículos álcool + GNV (%)",
        linhas: d.alcoolGnv,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN ALCOOL/GAS NATURAL VEICULAR (slug ${SLUG_ALCOOL_GNV}) — álcool + GNV, distinta de álcool puro e das outras misturas com gás natural. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.alcoolGnv, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ALCOOL_GNV, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "alcool-gas-natural-veicular",
        "Mais veículos álcool + GNV (%)",
        "Carregando o perfil de combustível…",
      );
  const eletricoFonteExterna = combustivelPronto
    ? cartaoPodio({
        id: "eletrico-fonte-externa",
        titulo: "Mais veículos elétricos (fonte externa) (%)",
        linhas: d.eletricoFonteExterna,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN ELETRICO/FONTE EXTERNA (slug ${SLUG_ELETRICO_FONTE_EXTERNA}) — elétricos puros recarregáveis na tomada, distinta do agregado de elétricos e híbridos e das outras categorias elétricas. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.eletricoFonteExterna, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ELETRICO_FONTE_EXTERNA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "eletrico-fonte-externa",
        "Mais veículos elétricos (fonte externa) (%)",
        "Carregando o perfil de combustível…",
      );
  const eletricoFonteInterna = combustivelPronto
    ? cartaoPodio({
        id: "eletrico-fonte-interna",
        titulo: "Mais veículos elétricos (fonte interna) (%)",
        linhas: d.eletricoFonteInterna,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN ELETRICO/FONTE INTERNA (slug ${SLUG_ELETRICO_FONTE_INTERNA}) — veículos elétricos de fonte interna, distinta do agregado de elétricos e híbridos e das outras categorias elétricas. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.eletricoFonteInterna, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ELETRICO_FONTE_INTERNA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "eletrico-fonte-interna",
        "Mais veículos elétricos (fonte interna) (%)",
        "Carregando o perfil de combustível…",
      );
  const gasolinaGasNatural = combustivelPronto
    ? cartaoPodio({
        id: "gasol-gas-natural-combustivel",
        titulo: "Mais veículos gasolina / gás natural (%)",
        linhas: d.gasolinaGasNatural,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN GASOL/GAS NATURAL COMBUSTIVEL (slug ${SLUG_GASOLINA_GAS_NATURAL}) — veículos a gasolina / gás natural, distinta de Gasolina / Gás natural veicular (GNV). Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.gasolinaGasNatural, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOLINA_GAS_NATURAL, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gasol-gas-natural-combustivel",
        "Mais veículos gasolina / gás natural (%)",
        "Carregando o perfil de combustível…",
      );
  const gasMetano = combustivelPronto
    ? cartaoPodio({
        id: "gas-metano",
        titulo: "Mais veículos a gás metano (%)",
        linhas: d.gasMetano,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN GAS METANO (slug ${SLUG_GAS_METANO}) — veículos a gás metano, distinta das categorias com gás natural / GNV. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.gasMetano, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GAS_METANO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gas-metano",
        "Mais veículos a gás metano (%)",
        "Carregando o perfil de combustível…",
      );
  const alcoolGasNatural = combustivelPronto
    ? cartaoPodio({
        id: "alcool-gas-natural-combustivel",
        titulo: "Mais veículos álcool / gás natural (%)",
        linhas: d.alcoolGasNatural,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN ALCOOL/GAS NATURAL COMBUSTIVEL (slug ${SLUG_ALCOOL_GAS_NATURAL}) — veículos a álcool / gás natural, distinta de Álcool / Gás natural veicular (GNV). Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.alcoolGasNatural, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ALCOOL_GAS_NATURAL, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "alcool-gas-natural-combustivel",
        "Mais veículos álcool / gás natural (%)",
        "Carregando o perfil de combustível…",
      );
  const dieselGnv = combustivelPronto
    ? cartaoPodio({
        id: "diesel-gas-natural-veicular",
        titulo: "Mais veículos diesel + GNV (%)",
        linhas: d.dieselGnv,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN DIESEL/GAS NATURAL VEICULAR (slug ${SLUG_DIESEL_GNV}) — diesel + GNV, distinta de diesel puro e das outras misturas com gás natural. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.dieselGnv, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_DIESEL_GNV, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "diesel-gas-natural-veicular",
        "Mais veículos diesel + GNV (%)",
        "Carregando o perfil de combustível…",
      );
  const gasogenio = combustivelPronto
    ? cartaoPodio({
        id: "gasogenio",
        titulo: "Mais veículos a gasogênio (%)",
        linhas: d.gasogenio,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN GASOGENIO (slug ${SLUG_GASOGENIO}) — veículos a gasogênio (gás de madeira). Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.gasogenio, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GASOGENIO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gasogenio",
        "Mais veículos a gasogênio (%)",
        "Carregando o perfil de combustível…",
      );
  const gnl = combustivelPronto
    ? cartaoPodio({
        id: "gas-natural-liquefeito",
        titulo: "Mais veículos a GNL (%)",
        linhas: d.gnl,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN GAS/NATURAL/LIQUEFEITO (slug ${SLUG_GNL}) — veículos a gás natural liquefeito (GNL). Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.gnl, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_GNL, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "gas-natural-liquefeito",
        "Mais veículos a GNL (%)",
        "Carregando o perfil de combustível…",
      );
  const dieselGasNatural = combustivelPronto
    ? cartaoPodio({
        id: "diesel-gas-natural-combustivel",
        titulo: "Mais veículos diesel / gás natural (%)",
        linhas: d.dieselGasNatural,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN DIESEL/GAS NATURAL COMBUSTIVEL (slug ${SLUG_DIESEL_GAS_NATURAL}) — veículos a diesel / gás natural, distinta de diesel puro e de Diesel / Gás natural veicular (GNV). Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.dieselGasNatural, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_DIESEL_GAS_NATURAL, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "diesel-gas-natural-combustivel",
        "Mais veículos diesel / gás natural (%)",
        "Carregando o perfil de combustível…",
      );
  const celulaCombustivel = combustivelPronto
    ? cartaoPodio({
        id: "celula-combustivel",
        titulo: "Mais veículos a célula de combustível (%)",
        linhas: d.celulaCombustivel,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN CELULA COMBUSTIVEL (slug ${SLUG_CELULA_COMBUSTIVEL}) — veículos a célula de combustível. Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.celulaCombustivel, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_CELULA_COMBUSTIVEL, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "celula-combustivel",
        "Mais veículos a célula de combustível (%)",
        "Carregando o perfil de combustível…",
      );
  const etanolEletrico = combustivelPronto
    ? cartaoPodio({
        id: "etanol-eletrico",
        titulo: "Mais veículos etanol / elétrico (%)",
        linhas: d.etanolEletrico,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN ETANOL/ELETRICO (slug ${SLUG_ETANOL_ELETRICO}, “Etanol / Elétrico (híbrido)”) — veículos etanol / elétrico (híbridos), distinta de etanol puro e de híbrido flex (gasolina / álcool / elétrico). Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.etanolEletrico, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_ETANOL_ELETRICO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "etanol-eletrico",
        "Mais veículos etanol / elétrico (%)",
        "Carregando o perfil de combustível…",
      );
  const hibridoGnv = combustivelPronto
    ? cartaoPodio({
        id: "hibrido-gas-natural-veicular",
        titulo: "Mais veículos híbrido + GNV (%)",
        linhas: d.hibridoGnv,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria SENATRAN HIBRIDO/GAS NATURAL VEICULAR (slug ${SLUG_HIBRIDO_GNV}, “Híbrido / Gás natural veicular (GNV)”) — veículos híbridos também movidos a gás natural veicular (GNV), distinta de híbrido puro e das demais misturas com GNV (gasolina + GNV, flex + GNV, diesel + GNV). Dividida pela frota total da dimensão combustível.`,
          notaPisoRecorte(d.hibridoGnv, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "combustivel", SLUG_HIBRIDO_GNV, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "hibrido-gas-natural-veicular",
        "Mais veículos híbrido + GNV (%)",
        "Carregando o perfil de combustível…",
      );
  const altaPot = potenciaPronto
    ? cartaoPodio({
        id: "alta-potencia",
        titulo: "Mais veículos de alta potência (200+ cv, %)",
        linhas: d.altaPotencia,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Soma das faixas 201–300, 301–500 e acima de 500 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de combustível).`,
          notaPisoRecorte(d.altaPotencia, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_ALTA_POTENCIA_MAPA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "alta-potencia",
        "Mais veículos de alta potência (200+ cv, %)",
        "Carregando o perfil de potência…",
      );
  const potAcima500 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-acima-500",
        titulo: "Mais veículos acima de 500 cv (%)",
        linhas: d.potenciaAcima500,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa acima de 500 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potenciaAcima500, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_ACIMA_500, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-acima-500",
        "Mais veículos acima de 500 cv (%)",
        "Carregando o perfil de potência…",
      );
  const pot301a500 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-301-500",
        titulo: "Mais veículos de 301 a 500 cv (%)",
        linhas: d.potencia301a500,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa de 301 a 500 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potencia301a500, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_301_500, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-301-500",
        "Mais veículos de 301 a 500 cv (%)",
        "Carregando o perfil de potência…",
      );
  const pot201a300 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-201-300",
        titulo: "Mais veículos de 201 a 300 cv (%)",
        linhas: d.potencia201a300,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa de 201 a 300 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potencia201a300, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_201_300, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-201-300",
        "Mais veículos de 201 a 300 cv (%)",
        "Carregando o perfil de potência…",
      );
  const pot151a200 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-151-200",
        titulo: "Mais veículos de 151 a 200 cv (%)",
        linhas: d.potencia151a200,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa 151 a 200 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potencia151a200, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_151_200, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-151-200",
        "Mais veículos de 151 a 200 cv (%)",
        "Carregando o perfil de potência…",
      );
  const pot126a150 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-126-150",
        titulo: "Mais veículos de 126 a 150 cv (%)",
        linhas: d.potencia126a150,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa 126 a 150 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potencia126a150, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_126_150, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-126-150",
        "Mais veículos de 126 a 150 cv (%)",
        "Carregando o perfil de potência…",
      );
  const pot101a125 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-101-125",
        titulo: "Mais veículos de 101 a 125 cv (%)",
        linhas: d.potencia101a125,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa 101 a 125 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potencia101a125, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_101_125, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-101-125",
        "Mais veículos de 101 a 125 cv (%)",
        "Carregando o perfil de potência…",
      );
  const pot76a100 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-76-100",
        titulo: "Mais veículos de 76 a 100 cv (%)",
        linhas: d.potencia76a100,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa 76 a 100 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potencia76a100, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_76_100, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-76-100",
        "Mais veículos de 76 a 100 cv (%)",
        "Carregando o perfil de potência…",
      );
  const pot51a75 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-51-75",
        titulo: "Mais veículos de 51 a 75 cv (%)",
        linhas: d.potencia51a75,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa 51 a 75 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potencia51a75, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_51_75, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-51-75",
        "Mais veículos de 51 a 75 cv (%)",
        "Carregando o perfil de potência…",
      );
  const pot21a50 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-21-50",
        titulo: "Mais veículos de 21 a 50 cv (%)",
        linhas: d.potencia21a50,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa 21 a 50 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potencia21a50, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_21_50, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-21-50",
        "Mais veículos de 21 a 50 cv (%)",
        "Carregando o perfil de potência…",
      );
  const potAte20 = potenciaPronto
    ? cartaoPodio({
        id: "potencia-ate-20",
        titulo: "Mais veículos de até 20 cv (%)",
        linhas: d.potenciaAte20,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa até 20 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de alta potência e combustível).`,
          notaPisoRecorte(d.potenciaAte20, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_POTENCIA_ATE_20, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "potencia-ate-20",
        "Mais veículos de até 20 cv (%)",
        "Carregando o perfil de potência…",
      );
  const colecao = especiePronto
    ? cartaoPodio({
        id: "colecao",
        titulo: "Mais veículos de coleção (por 100 mil hab.)",
        linhas: d.colecao,
        formato: "por-mil",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Categoria Coleção (placa preta / antigomobilismo) por 100 mil habitantes; municípios sem veículos de coleção ficam de fora.`,
          notaPisoRecorte(d.colecao, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "especie", SLUG_COLECAO, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "colecao",
        "Mais veículos de coleção (por 100 mil hab.)",
        "Carregando o perfil de espécie…",
      );
  const carga = especiePronto
    ? cartaoPodio({
        id: "carga",
        titulo: "Mais veículos de carga (%)",
        linhas: d.carga,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da espécie Carga (slug ${SLUG_CARGA}) na frota do município, dividida pela frota total da dimensão espécie (todas as categorias, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.carga, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "especie", SLUG_CARGA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "carga",
        "Mais veículos de carga (%)",
        "Carregando o perfil de espécie…",
      );
  const misto = especiePronto
    ? cartaoPodio({
        id: "misto",
        titulo: "Mais veículos mistos (%)",
        linhas: d.misto,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da espécie Misto (slug ${SLUG_MISTO}) na frota do município, dividida pela frota total da dimensão espécie (todas as categorias, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.misto, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "especie", SLUG_MISTO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "misto",
        "Mais veículos mistos (%)",
        "Carregando o perfil de espécie…",
      );
  const tracao = especiePronto
    ? cartaoPodio({
        id: "tracao",
        titulo: "Mais veículos de tração (%)",
        linhas: d.tracao,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da espécie Tração (slug ${SLUG_TRACAO}) na frota do município, dividida pela frota total da dimensão espécie (todas as categorias, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.tracao, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "especie", SLUG_TRACAO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "tracao",
        "Mais veículos de tração (%)",
        "Carregando o perfil de espécie…",
      );
  const especial = especiePronto
    ? cartaoPodio({
        id: "especial",
        titulo: "Mais veículos especiais (%)",
        linhas: d.especial,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da espécie Especial (slug ${SLUG_ESPECIAL}) na frota do município, dividida pela frota total da dimensão espécie (todas as categorias, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.especial, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "especie", SLUG_ESPECIAL, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "especial",
        "Mais veículos especiais (%)",
        "Carregando o perfil de espécie…",
      );
  const corrida = especiePronto
    ? cartaoPodio({
        id: "corrida",
        titulo: "Mais veículos de corrida (%)",
        linhas: d.corrida,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da espécie Corrida (slug ${SLUG_CORRIDA}) na frota do município, dividida pela frota total da dimensão espécie (todas as categorias, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.corrida, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "especie", SLUG_CORRIDA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "corrida",
        "Mais veículos de corrida (%)",
        "Carregando o perfil de espécie…",
      );
  const passageiro = especiePronto
    ? cartaoPodio({
        id: "passageiro",
        titulo: "Mais veículos de passageiros (%)",
        linhas: d.passageiro,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da espécie Passageiro (slug ${SLUG_PASSAGEIRO}) na frota do município, dividida pela frota total da dimensão espécie (todas as categorias, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.passageiro, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "especie", SLUG_PASSAGEIRO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "passageiro",
        "Mais veículos de passageiros (%)",
        "Carregando o perfil de espécie…",
      );
  const alienacao = restricaoPronto
    ? cartaoPodio({
        id: "alienacao-fiduciaria",
        titulo: "Mais veículos financiados (alienação fiduciária, %)",
        linhas: d.alienacaoFiduciaria,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com alienação fiduciária na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.alienacaoFiduciaria, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_ALIENACAO_FIDUCIARIA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "alienacao-fiduciaria",
        "Mais veículos financiados (alienação fiduciária, %)",
        "Carregando o perfil de restrição…",
      );
  const judicial = restricaoPronto
    ? cartaoPodio({
        id: "restricao-judicial",
        titulo: "Mais veículos com restrição judicial (%)",
        linhas: d.restricaoJudicial,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com restrição judicial na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.restricaoJudicial, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_RESTRICAO_JUDICIAL, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "restricao-judicial",
        "Mais veículos com restrição judicial (%)",
        "Carregando o perfil de restrição…",
      );
  const rouboFurto = restricaoPronto
    ? cartaoPodio({
        id: "restricao-roubo-furto",
        titulo: "Mais veículos com restrição de roubo/furto (%)",
        linhas: d.restricaoRouboFurto,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com restrição por roubo e furto na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.restricaoRouboFurto, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_RESTRICAO_ROUBO_FURTO, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "restricao-roubo-furto",
        "Mais veículos com restrição de roubo/furto (%)",
        "Carregando o perfil de restrição…",
      );
  const semRestricao = restricaoPronto
    ? cartaoPodio({
        id: "sem-restricao",
        titulo: "Mais veículos sem restrição (%)",
        linhas: d.semRestricao,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos sem restrição na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.semRestricao, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_SEM_RESTRICAO, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "sem-restricao",
        "Mais veículos sem restrição (%)",
        "Carregando o perfil de restrição…",
      );
  const beneficioTributario = restricaoPronto
    ? cartaoPodio({
        id: "beneficio-tributario",
        titulo: "Mais benefício tributário (%)",
        linhas: d.beneficioTributario,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com benefício tributário (isenção fiscal: PCD, táxis etc.) na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.beneficioTributario, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_BENEFICIO_TRIBUTARIO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "beneficio-tributario",
        "Mais benefício tributário (%)",
        "Carregando o perfil de restrição…",
      );
  const arrendamento = restricaoPronto
    ? cartaoPodio({
        id: "arrendamento",
        titulo: "Mais veículos em leasing (%)",
        linhas: d.arrendamento,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos em arrendamento (leasing) na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.arrendamento, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_ARRENDAMENTO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "arrendamento",
        "Mais veículos em leasing (%)",
        "Carregando o perfil de restrição…",
      );
  const restricaoAdministrativa = restricaoPronto
    ? cartaoPodio({
        id: "restricao-administrativa",
        titulo: "Mais veículos com restrição administrativa (%)",
        linhas: d.restricaoAdministrativa,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com restrição administrativa na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.restricaoAdministrativa, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_RESTRICAO_ADMINISTRATIVA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "restricao-administrativa",
        "Mais veículos com restrição administrativa (%)",
        "Carregando o perfil de restrição…",
      );
  const reservaDeDominio = restricaoPronto
    ? cartaoPodio({
        id: "reserva-de-dominio",
        titulo: "Mais veículos com reserva de domínio (%)",
        linhas: d.reservaDeDominio,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com reserva de domínio na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.reservaDeDominio, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_RESERVA_DE_DOMINIO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "reserva-de-dominio",
        "Mais veículos com reserva de domínio (%)",
        "Carregando o perfil de restrição…",
      );
  const penhor = restricaoPronto
    ? cartaoPodio({
        id: "penhor",
        titulo: "Mais veículos com penhor (%)",
        linhas: d.penhor,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com penhor na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.penhor, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_PENHOR, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "penhor",
        "Mais veículos com penhor (%)",
        "Carregando o perfil de restrição…",
      );
  const baixaAlienacaoJudicial = restricaoPronto
    ? cartaoPodio({
        id: "baixa-alienacao-judicial",
        titulo: "Mais veículos com baixa de alienação judicial (%)",
        linhas: d.baixaAlienacaoJudicial,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com baixa de alienação por ordem judicial na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.baixaAlienacaoJudicial, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_BAIXA_ALIENACAO_JUDICIAL, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "baixa-alienacao-judicial",
        "Mais veículos com baixa de alienação judicial (%)",
        "Carregando o perfil de restrição…",
      );
  const brancos = corMapaPronto
    ? cartaoPodio({
        id: "brancos",
        titulo: "Mais veículos brancos (%)",
        linhas: d.brancos,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Branca (slug ${SLUG_BRANCA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.brancos, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_BRANCA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "brancos",
        "Mais veículos brancos (%)",
        "Carregando o perfil de cor…",
      );
  const pretos = corMapaPronto
    ? cartaoPodio({
        id: "pretos",
        titulo: "Mais veículos pretos (%)",
        linhas: d.pretos,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Preta (slug ${SLUG_PRETA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.pretos, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_PRETA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "pretos",
        "Mais veículos pretos (%)",
        "Carregando o perfil de cor…",
      );
  const prata = corMapaPronto
    ? cartaoPodio({
        id: "prata",
        titulo: "Mais veículos prata (%)",
        linhas: d.prata,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Prata (slug ${SLUG_PRATA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.prata, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_PRATA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "prata",
        "Mais veículos prata (%)",
        "Carregando o perfil de cor…",
      );
  const vermelhos = corMapaPronto
    ? cartaoPodio({
        id: "vermelhos",
        titulo: "Mais veículos vermelhos (%)",
        linhas: d.vermelhos,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Vermelha (slug ${SLUG_VERMELHA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.vermelhos, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_VERMELHA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "vermelhos",
        "Mais veículos vermelhos (%)",
        "Carregando o perfil de cor…",
      );
  const cinza = corMapaPronto
    ? cartaoPodio({
        id: "cinza",
        titulo: "Mais veículos cinza (%)",
        linhas: d.cinza,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Cinza (slug ${SLUG_CINZA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.cinza, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_CINZA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "cinza",
        "Mais veículos cinza (%)",
        "Carregando o perfil de cor…",
      );
  const azul = corMapaPronto
    ? cartaoPodio({
        id: "azul",
        titulo: "Mais veículos azuis (%)",
        linhas: d.azul,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Azul (slug ${SLUG_AZUL}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.azul, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_AZUL, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "azul",
        "Mais veículos azuis (%)",
        "Carregando o perfil de cor…",
      );
  const verde = corMapaPronto
    ? cartaoPodio({
        id: "verde",
        titulo: "Mais veículos verdes (%)",
        linhas: d.verde,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Verde (slug ${SLUG_VERDE}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.verde, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_VERDE, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "verde",
        "Mais veículos verdes (%)",
        "Carregando o perfil de cor…",
      );
  const amarelo = corMapaPronto
    ? cartaoPodio({
        id: "amarelo",
        titulo: "Mais veículos amarelos (%)",
        linhas: d.amarelo,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Amarela (slug ${SLUG_AMARELA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.amarelo, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_AMARELA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "amarelo",
        "Mais veículos amarelos (%)",
        "Carregando o perfil de cor…",
      );
  const marrom = corMapaPronto
    ? cartaoPodio({
        id: "marrom",
        titulo: "Mais veículos marrons (%)",
        linhas: d.marrom,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Marrom (slug ${SLUG_MARROM}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.marrom, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_MARROM, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "marrom",
        "Mais veículos marrons (%)",
        "Carregando o perfil de cor…",
      );
  const laranja = corMapaPronto
    ? cartaoPodio({
        id: "laranja",
        titulo: "Mais veículos laranjas (%)",
        linhas: d.laranja,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Laranja (slug ${SLUG_LARANJA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.laranja, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_LARANJA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "laranja",
        "Mais veículos laranjas (%)",
        "Carregando o perfil de cor…",
      );
  const bege = corMapaPronto
    ? cartaoPodio({
        id: "bege",
        titulo: "Mais veículos beges (%)",
        linhas: d.bege,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Bege (slug ${SLUG_BEGE}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.bege, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_BEGE, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "bege",
        "Mais veículos beges (%)",
        "Carregando o perfil de cor…",
      );
  const dourada = corMapaPronto
    ? cartaoPodio({
        id: "dourada",
        titulo: "Mais veículos dourados (%)",
        linhas: d.dourada,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Dourada (slug ${SLUG_DOURADA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.dourada, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_DOURADA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "dourada",
        "Mais veículos dourados (%)",
        "Carregando o perfil de cor…",
      );
  const roxa = corMapaPronto
    ? cartaoPodio({
        id: "roxa",
        titulo: "Mais veículos roxos (%)",
        linhas: d.roxa,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Roxa (slug ${SLUG_ROXA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.roxa, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_ROXA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "roxa",
        "Mais veículos roxos (%)",
        "Carregando o perfil de cor…",
      );
  const rosa = corMapaPronto
    ? cartaoPodio({
        id: "rosa",
        titulo: "Mais veículos rosas (%)",
        linhas: d.rosa,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Rosa (slug ${SLUG_ROSA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.rosa, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_ROSA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "rosa",
        "Mais veículos rosas (%)",
        "Carregando o perfil de cor…",
      );
  const grena = corMapaPronto
    ? cartaoPodio({
        id: "grena",
        titulo: "Mais veículos grená (%)",
        linhas: d.grena,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Grená (slug ${SLUG_GRENA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.grena, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_GRENA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "grena",
        "Mais veículos grená (%)",
        "Carregando o perfil de cor…",
      );
  const fantasia = corMapaPronto
    ? cartaoPodio({
        id: "fantasia",
        titulo: "Mais veículos fantasia (%)",
        linhas: d.fantasia,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Fantasia (slug ${SLUG_FANTASIA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.fantasia, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_FANTASIA, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "fantasia",
        "Mais veículos fantasia (%)",
        "Carregando o perfil de cor…",
      );
  const pesados = eixosPronto
    ? cartaoPodio({
        id: "pesados",
        titulo: "Mais veículos pesados (3+ eixos, %)",
        linhas: d.pesados,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Soma das faixas 3 eixos, 4 eixos e 5 ou mais eixos, dividida pela frota total da dimensão eixos (todas as faixas, inclusive não informado — mesmo critério de combustível).`,
          notaPisoRecorte(d.pesados, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "eixos", SLUG_EIXOS_PESADOS_MAPA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "pesados",
        "Mais veículos pesados (3+ eixos, %)",
        "Carregando o perfil de eixos…",
      );
  const eixos2 = eixosPronto
    ? cartaoPodio({
        id: "eixos-2",
        titulo: "Mais veículos de 2 eixos (%)",
        linhas: d.eixos2,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa de 2 eixos, dividida pela frota total da dimensão eixos (todas as faixas, inclusive não informado — mesmo critério de veículos pesados e combustível).`,
          notaPisoRecorte(d.eixos2, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "eixos", SLUG_2_EIXOS, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "eixos-2",
        "Mais veículos de 2 eixos (%)",
        "Carregando o perfil de eixos…",
      );
  const eixos1 = eixosPronto
    ? cartaoPodio({
        id: "eixos-1",
        titulo: "Mais veículos de 1 eixo (%)",
        linhas: d.eixos1,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa de 1 eixo, dividida pela frota total da dimensão eixos (todas as faixas, inclusive não informado — mesmo critério de veículos pesados e combustível).`,
          notaPisoRecorte(d.eixos1, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "eixos", SLUG_1_EIXO, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "eixos-1",
        "Mais veículos de 1 eixo (%)",
        "Carregando o perfil de eixos…",
      );
  const eixos3 = eixosPronto
    ? cartaoPodio({
        id: "eixos-3",
        titulo: "Mais veículos de 3 eixos (%)",
        linhas: d.eixos3,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa de 3 eixos, dividida pela frota total da dimensão eixos (todas as faixas, inclusive não informado — mesmo critério de veículos pesados e combustível).`,
          notaPisoRecorte(d.eixos3, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "eixos", SLUG_3_EIXOS, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "eixos-3",
        "Mais veículos de 3 eixos (%)",
        "Carregando o perfil de eixos…",
      );
  const eixos4 = eixosPronto
    ? cartaoPodio({
        id: "eixos-4",
        titulo: "Mais veículos de 4 eixos (%)",
        linhas: d.eixos4,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa de 4 eixos, dividida pela frota total da dimensão eixos (todas as faixas, inclusive não informado — mesmo critério de veículos pesados e combustível).`,
          notaPisoRecorte(d.eixos4, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "eixos", SLUG_4_EIXOS, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "eixos-4",
        "Mais veículos de 4 eixos (%)",
        "Carregando o perfil de eixos…",
      );
  const eixos5OuMais = eixosPronto
    ? cartaoPodio({
        id: "eixos-5-ou-mais",
        titulo: "Mais veículos de 5 ou mais eixos (%)",
        linhas: d.eixos5OuMais,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a faixa de 5 ou mais eixos, dividida pela frota total da dimensão eixos (todas as faixas, inclusive não informado — mesmo critério de veículos pesados e combustível).`,
          notaPisoRecorte(d.eixos5OuMais, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "eixos", SLUG_5_OU_MAIS_EIXOS, filtro, "pct"))}">Ver no mapa</a>`,
        ],
      })
    : cartaoCarregando(
        "eixos-5-ou-mais",
        "Mais veículos de 5 ou mais eixos (%)",
        "Carregando o perfil de eixos…",
      );

  const tituloCor = "Cor predominante" + sufixoNacional(filtro);
  const tituloComb = "Combustível predominante" + sufixoNacional(filtro);
  const cor = d.corPredominante
    ? cartaoCategoria("cor-predominante", tituloCor, d.corPredominante, "cor")
    : cartaoCarregando("cor-predominante", tituloCor, "Carregando…");
  const comb = d.combustivelPredominante
    ? cartaoCategoria(
        "combustivel-predominante",
        tituloComb,
        d.combustivelPredominante,
        "combustivel",
      )
    : cartaoCarregando("combustivel-predominante", tituloComb, "Carregando…");
  return (
    seTema(tema, "crescimento", carregando) +
    seTema(tema, "menor-crescimento", carregandoMenor) +
    seTema(tema, "eletricos", elet) +
    seTema(tema, "diesel", diesel) +
    seTema(tema, "gnv", gnv) +
    seTema(tema, "flex", flex) +
    seTema(tema, "etanol", etanol) +
    seTema(tema, "gasolina", gasolina) +
    seTema(tema, "gasolina-eletrico", gasolinaEletrico) +
    seTema(tema, "gasolina-alcool-eletrico", gasolinaAlcoolEletrico) +
    seTema(tema, "hibrido-plug-in", hibridoPlugIn) +
    seTema(tema, "gasolina-alcool-gas-natural", flexGnv) +
    seTema(tema, "gasolina-gas-natural-veicular", gasolinaGnv) +
    seTema(tema, "hibrido", hibrido) +
    seTema(tema, "diesel-eletrico", dieselEletrico) +
    seTema(tema, "alcool-gas-natural-veicular", alcoolGnv) +
    seTema(tema, "eletrico-fonte-externa", eletricoFonteExterna) +
    seTema(tema, "eletrico-fonte-interna", eletricoFonteInterna) +
    seTema(tema, "gasol-gas-natural-combustivel", gasolinaGasNatural) +
    seTema(tema, "gas-metano", gasMetano) +
    seTema(tema, "alcool-gas-natural-combustivel", alcoolGasNatural) +
    seTema(tema, "diesel-gas-natural-veicular", dieselGnv) +
    seTema(tema, "gasogenio", gasogenio) +
    seTema(tema, "gas-natural-liquefeito", gnl) +
    seTema(tema, "diesel-gas-natural-combustivel", dieselGasNatural) +
    seTema(tema, "celula-combustivel", celulaCombustivel) +
    seTema(tema, "etanol-eletrico", etanolEletrico) +
    seTema(tema, "hibrido-gas-natural-veicular", hibridoGnv) +
    seTema(tema, "alta-potencia", altaPot) +
    seTema(tema, "potencia-acima-500", potAcima500) +
    seTema(tema, "potencia-301-500", pot301a500) +
    seTema(tema, "potencia-201-300", pot201a300) +
    seTema(tema, "potencia-151-200", pot151a200) +
    seTema(tema, "potencia-126-150", pot126a150) +
    seTema(tema, "potencia-101-125", pot101a125) +
    seTema(tema, "potencia-76-100", pot76a100) +
    seTema(tema, "potencia-51-75", pot51a75) +
    seTema(tema, "potencia-21-50", pot21a50) +
    seTema(tema, "potencia-ate-20", potAte20) +
    seTema(tema, "colecao", colecao) +
    seTema(tema, "carga", carga) +
    seTema(tema, "misto", misto) +
    seTema(tema, "tracao", tracao) +
    seTema(tema, "especial", especial) +
    seTema(tema, "corrida", corrida) +
    seTema(tema, "passageiro", passageiro) +
    seTema(tema, "alienacao-fiduciaria", alienacao) +
    seTema(tema, "restricao-judicial", judicial) +
    seTema(tema, "restricao-roubo-furto", rouboFurto) +
    seTema(tema, "sem-restricao", semRestricao) +
    seTema(tema, "beneficio-tributario", beneficioTributario) +
    seTema(tema, "arrendamento", arrendamento) +
    seTema(tema, "restricao-administrativa", restricaoAdministrativa) +
    seTema(tema, "reserva-de-dominio", reservaDeDominio) +
    seTema(tema, "penhor", penhor) +
    seTema(tema, "baixa-alienacao-judicial", baixaAlienacaoJudicial) +
    seTema(tema, "brancos", brancos) +
    seTema(tema, "pretos", pretos) +
    seTema(tema, "prata", prata) +
    seTema(tema, "vermelhos", vermelhos) +
    seTema(tema, "cinza", cinza) +
    seTema(tema, "azul", azul) +
    seTema(tema, "verde", verde) +
    seTema(tema, "amarelo", amarelo) +
    seTema(tema, "marrom", marrom) +
    seTema(tema, "laranja", laranja) +
    seTema(tema, "bege", bege) +
    seTema(tema, "dourada", dourada) +
    seTema(tema, "roxa", roxa) +
    seTema(tema, "rosa", rosa) +
    seTema(tema, "grena", grena) +
    seTema(tema, "fantasia", fantasia) +
    seTema(tema, "pesados", pesados) +
    seTema(tema, "eixos-2", eixos2) +
    seTema(tema, "eixos-1", eixos1) +
    seTema(tema, "eixos-3", eixos3) +
    seTema(tema, "eixos-4", eixos4) +
    seTema(tema, "eixos-5-ou-mais", eixos5OuMais) +
    seTema(tema, "cor-predominante", cor) +
    seTema(tema, "combustivel-predominante", comb)
  );
}

function htmlMarcas(
  d: DestaquesCalculados,
  pronto: boolean,
  filtro: FiltroDestaques,
  idadePronta = false,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
): string {
  if (!secaoTemCartoesNoTema("marcas", tema)) return "";
  const sufixo = temRecorteDestaques(filtro) ? " no Brasil inteiro" : "";
  const notaNacional = temRecorteDestaques(filtro)
    ? "Totais nacionais do RENAVAM — não filtrados pelo recorte geográfico."
    : undefined;
  const brasil = !temRecorteDestaques(filtro);
  const cartoesIdade = (): string => {
    if (!brasil) return "";
    if (!pronto || !idadePronta)
      return (
        cartaoCarregando(
          "marcas-mais-novas",
          "Marcas com frota mais nova",
          "Carregando idade média das marcas…",
        ) +
        cartaoCarregando(
          "marcas-mais-antigas",
          "Marcas com frota mais antiga",
          "Carregando…",
        ) +
        cartaoCarregando(
          "marcas-mais-importadas",
          "Marcas mais importadas",
          "Carregando importados das marcas…",
        ) +
        cartaoCarregando(
          "marcas-mais-espalhadas",
          "Marcas mais espalhadas no Brasil",
          "Carregando…",
        ) +
        cartaoCarregando(
          "modelos-mais-novos",
          "Modelos com frota mais nova",
          "Carregando idade média dos modelos…",
        ) +
        cartaoCarregando(
          "modelos-mais-antigos",
          "Modelos com frota mais antiga",
          "Carregando…",
        ) +
        cartaoCarregando(
          "modelos-mais-importados",
          "Modelos mais importados",
          "Carregando importados dos modelos…",
        ) +
        cartaoCarregando(
          "modelos-mais-espalhados",
          "Modelos mais espalhados no Brasil",
          "Carregando…",
        )
      );
    return (
      cartaoMarcasIdade(
        "marcas-mais-novas",
        "Marcas com frota mais nova",
        d.marcasMaisNovas,
        "mais-novos",
        filtro,
      ) +
      cartaoMarcasIdade(
        "marcas-mais-antigas",
        "Marcas com frota mais antiga",
        d.marcasMaisAntigas,
        "mais-antigos",
        filtro,
      ) +
      cartaoMarcasImportadas(d.marcasMaisImportadas, filtro) +
      cartaoMarcasEspalhadas(d.marcasMaisEspalhadas, filtro) +
      cartaoModelosIdade(
        "modelos-mais-novos",
        "Modelos com frota mais nova",
        d.modelosMaisNovos,
        "mais-novos",
        filtro,
      ) +
      cartaoModelosIdade(
        "modelos-mais-antigos",
        "Modelos com frota mais antiga",
        d.modelosMaisAntigos,
        "mais-antigos",
        filtro,
      ) +
      cartaoModelosImportados(d.modelosMaisImportados, filtro) +
      cartaoModelosEspalhados(d.modelosMaisEspalhados, filtro)
    );
  };
  if (!pronto)
    return (
      cartaoCarregando(
        "marcas-lideres",
        "Marcas líderes" + sufixo,
        "Carregando marcas e modelos…",
      ) +
      cartaoCarregando(
        "modelos-lideres",
        "Modelos líderes" + sufixo,
        "Carregando…",
      ) +
      cartoesIdade() +
      cartaoCarregando(
        "carros-exclusivos",
        "Carros exclusivos" + sufixo,
        "Carregando…",
      ) +
      cartaoCarregando(
        "motos-exclusivas",
        "Motos exclusivas" + sufixo,
        "Carregando…",
      )
    );
  return (
    cartaoSimples({
      id: "marcas-lideres",
      titulo: "Marcas líderes" + sufixo,
      corpo: listaMarcas(d.marcas),
      nota: notaNacional,
      filtro,
      acoes: [
        compararTop3MM(
          linkCompararTopMM(
            "marcas",
            d.marcas.map((m) => m.slug),
          ),
        ),
        `<a href="${esc(hashRanking(null))}">Ver ranking</a>`,
      ],
    }) +
    cartaoSimples({
      id: "modelos-lideres",
      titulo: "Modelos líderes" + sufixo,
      corpo: listaModelos(filtrarModelosInformados(d.modelos)),
      nota: notaNacional,
      filtro,
      acoes: [
        ...acoesCartaoModelosDestaques(
          filtrarModelosInformados(d.modelos).map(modeloParaAcao),
        ),
        `<a href="${esc(hashRankingModelosDestaques())}">Ver ranking</a>`,
      ],
    }) +
    cartoesIdade() +
    cartaoSimples({
      id: "carros-exclusivos",
      titulo: "Carros exclusivos" + sufixo,
      corpo: listaMarcas(d.exclusivasCarros),
      nota: notaNacional,
      filtro,
      acoes: [
        compararTop3MM(
          linkCompararTopMM(
            "marcas",
            d.exclusivasCarros.map((m) => m.slug),
          ),
        ),
        `<a href="${HASH_EXCLUSIVOS}">Ver todas em Exclusivos →</a>`,
      ],
    }) +
    cartaoSimples({
      id: "motos-exclusivas",
      titulo: "Motos exclusivas" + sufixo,
      corpo: listaMarcas(d.exclusivasMotos),
      nota: notaNacional,
      filtro,
      acoes: [
        compararTop3MM(
          linkCompararTopMM(
            "marcas",
            d.exclusivasMotos.map((m) => m.slug),
          ),
        ),
        `<a href="${esc(hashExclusivos("motos-exclusivas"))}">Ver todas em Exclusivos →</a>`,
      ],
    })
  );
}

function guardarCacheCartao(
  dados: Dados,
  d: DestaquesCalculados,
  filtro: FiltroDestaques,
  consulta = "",
): void {
  atualizarCacheCartaoDestaques({
    filtro,
    destaques: d,
    mes: dados.frota.mes,
    ufs: dados.meta.ufs,
    consulta,
  });
}

/** Rótulo do recorte no título do Copiar resumo. */
function rotuloResumoDestaques(
  filtro: FiltroDestaques,
  ufs: Record<string, string>,
): string {
  if (filtro.uf) {
    const nome = ufs[filtro.uf] ?? filtro.uf;
    return `${nome} (${filtro.uf})`;
  }
  const rotulo = rotuloRecorteDestaques(filtro, ufs);
  return rotulo ?? "Brasil";
}

function municipioResumo(
  r: RecordeMunicipio | null | undefined,
): { nome: string; uf: string; valor: number } | null {
  if (!r) return null;
  return { nome: r.nome, uf: r.uf, valor: r.valor };
}

/** Monta o texto do Copiar resumo a partir do cache/atual da página. */
function montarTextoResumoDestaques(
  dados: Dados,
  filtro: FiltroDestaques,
  d: DestaquesCalculados,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  consulta = "",
): string {
  const comModelo = lerComModeloDoHash(window.location.hash);
  const autos = d.autosPorMil[0] ?? d.autosPorMilGeral;
  const modelo = primeiroModeloInformado(d.modelos);
  const carro = d.exclusivasCarros[0] ?? null;
  const moto = d.exclusivasMotos[0] ?? null;
  const busca = consulta.trim();
  const idsBusca = busca
    ? new Set(filtrarCartoesPorBusca(tema, consulta, d))
    : undefined;
  return resumoTextoDestaques({
    recorte: rotuloResumoDestaques(filtro, dados.meta.ufs),
    mes: dados.frota.mes,
    tema,
    busca: busca || undefined,
    idsBusca,
    autosPorMil: municipioResumo(autos),
    motosPorMil: municipioResumo(d.motosPorMil[0]),
    caminhoesPorMil: municipioResumo(d.caminhoesPorMil[0]),
    crescimento: municipioResumo(d.crescimento[0]),
    marcaLider: d.marcas[0]
      ? { nome: d.marcas[0].nome, total: d.marcas[0].total }
      : null,
    modeloLider: modelo
      ? {
          nome: `${modelo.marcaNome} ${modelo.nome}`,
          total: modelo.total,
        }
      : null,
    carroExclusivo: carro ? { nome: carro.nome, total: carro.total } : null,
    motoExclusiva: moto ? { nome: moto.nome, total: moto.total } : null,
    comModelo,
    url: window.location.href,
  });
}

function redesenhar(
  container: HTMLElement,
  d: DestaquesCalculados,
  periodo: string | null,
  mmPronto: boolean,
  filtro: FiltroDestaques,
  combustivelPronto: boolean,
  dados: Dados,
  idadePronta = false,
  potenciaPronto = false,
  especiePronto = false,
  restricaoPronto = false,
  corMapaPronto = false,
  eixosPronto = false,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  consulta = "",
): void {
  const mun = container.querySelector<HTMLElement>("[data-dst-municipios]");
  const evo = container.querySelector<HTMLElement>("[data-dst-evolucao]");
  const mm = container.querySelector<HTMLElement>("[data-dst-marcas]");
  if (mun) mun.innerHTML = htmlMunicipios(d, filtro, tema);
  if (evo)
    evo.innerHTML = htmlEvolucao(
      d,
      periodo,
      filtro,
      combustivelPronto,
      potenciaPronto,
      especiePronto,
      restricaoPronto,
      corMapaPronto,
      eixosPronto,
      tema,
    );
  if (mm) mm.innerHTML = htmlMarcas(d, mmPronto, filtro, idadePronta, tema);
  guardarCacheCartao(dados, d, filtro, consulta);
  aplicarBuscaDestaques(container, tema, d, consulta);
}

async function carregarExtras(): Promise<
  ExtrasDestaques & { periodo: string | null }
> {
  const [
    historico,
    metaDim,
    mapaComb,
    mapaPot,
    mapaEsp,
    mapaRest,
    mapaCor,
    mapaEixos,
    nacional,
    indice,
  ] = await Promise.all([
    carregarTipoHistorico("total").catch(() => null),
    carregarMetaDim().catch(() => null),
    carregarMapaDim("combustivel").catch(() => null),
    carregarMapaDim("potencia").catch(() => null),
    carregarMapaDim("especie").catch(() => null),
    carregarMapaDim("restricao").catch(() => null),
    carregarMapaDim("cor").catch(() => null),
    carregarMapaDim("eixos").catch(() => null),
    carregarNacionalDim().catch(() => null),
    carregarIndice().catch(() => null),
  ]);

  const combustivel: ExtrasRanking["combustivel"] =
    metaDim && mapaComb
      ? {
          mapa: mapaComb,
          categorias: (metaDim.dimensoes.combustivel?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const potencia =
    metaDim && mapaPot
      ? {
          mapa: mapaPot,
          categorias: (metaDim.dimensoes.potencia?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const especie =
    metaDim && mapaEsp
      ? {
          mapa: mapaEsp,
          categorias: (metaDim.dimensoes.especie?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const restricao =
    metaDim && mapaRest
      ? {
          mapa: mapaRest,
          categorias: (metaDim.dimensoes.restricao?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const cor =
    metaDim && mapaCor
      ? {
          mapa: mapaCor,
          categorias: (metaDim.dimensoes.cor?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const eixos =
    metaDim && mapaEixos
      ? {
          mapa: mapaEixos,
          categorias: (metaDim.dimensoes.eixos?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const meses = historico?.meses ?? [];
  const periodo =
    meses.length >= 2
      ? mesCurto(meses[0]!) + " → " + mesCurto(meses[meses.length - 1]!)
      : null;

  return {
    historico,
    combustivel,
    potencia,
    especie,
    restricao,
    cor,
    eixos,
    indice,
    nacionalDim: nacional,
    categoriasCor: metaDim?.dimensoes.cor?.categorias ?? [],
    categoriasCombustivel: metaDim?.dimensoes.combustivel?.categorias ?? [],
    periodo,
  };
}

/** Municípios do recorte ativo (Brasil, região ou UF) para o sorteio. */
function municipiosDoRecorte(
  dados: Dados,
  filtro: FiltroDestaques,
): { codigo: string; nome: string }[] {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const ufsRegiao =
    !uf && regiao ? new Set(regiaoPorSlug(regiao)?.ufs ?? []) : null;
  const lista: { codigo: string; nome: string }[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    if (uf && m.uf !== uf) continue;
    if (ufsRegiao && !ufsRegiao.has(m.uf)) continue;
    lista.push({ codigo, nome: m.nome });
  }
  return lista;
}

/** Atualiza habilitação dos botões de exclusivos na barra Surpreenda-me. */
function atualizarBotoesExclusivosDescoberta(
  container: HTMLElement,
  temCarro: boolean,
  temMoto: boolean,
): void {
  const carro = container.querySelector<HTMLButtonElement>(
    "[data-dst-carro-exclusivo-aleatorio]",
  );
  const moto = container.querySelector<HTMLButtonElement>(
    "[data-dst-moto-exclusiva-aleatoria]",
  );
  if (carro) carro.disabled = !temCarro;
  if (moto) moto.disabled = !temMoto;
}

/** Destinos reais (cidade / modelo / exclusivo) a partir dos destaques carregados. */
function destinosMeSurpreendaAtuais(
  d: DestaquesCalculados,
  filtro: FiltroDestaques,
  dados: Dados,
  exclusivosCarro: readonly ModeloExclusivoParaSorteio[],
  exclusivosMoto: readonly ModeloExclusivoParaSorteio[],
): DestinoSurpresaDestaques[] {
  const municipios = municipiosDoRecorte(dados, filtro);
  const lideres: { codigo: string; nome: string }[] = [];
  const vistos = new Set<string>();
  const pushMun = (r: RecordeMunicipio | null | undefined): void => {
    if (!r || vistos.has(r.codigo)) return;
    vistos.add(r.codigo);
    lideres.push({ codigo: r.codigo, nome: r.nome });
  };
  pushMun(d.maiorFrota);
  pushMun(d.menorFrota);
  for (const lista of [
    d.autosPorMil,
    d.motosPorMil,
    d.crescimento,
    d.eletricos,
  ]) {
    for (const r of lista.slice(0, 3)) pushMun(r);
  }

  return coletarDestinosSurpresaDestaques({
    municipios: lideres.length ? lideres : municipios,
    modelos: filtrarModelosInformados(d.modelos).map(modeloParaAcao),
    exclusivosCarros: exclusivosCarro.map((m) => ({
      marcaSlug: m.marcaSlug,
      modeloSlug: m.modeloSlug,
      nome: m.nome,
      grupo: "carros" as const,
    })),
    exclusivosMotos: exclusivosMoto.map((m) => ({
      marcaSlug: m.marcaSlug,
      modeloSlug: m.modeloSlug,
      nome: m.nome,
      grupo: "motos" as const,
    })),
  });
}

function atualizarBotaoMeSurpreenda(
  container: HTMLElement,
  habilitado: boolean,
): void {
  const btn = container.querySelector<HTMLButtonElement>(
    "[data-dst-me-surpreenda]",
  );
  if (btn) btn.disabled = !habilitado;
}

function ligarControles(
  container: HTMLElement,
  dados: Dados,
  filtro: FiltroDestaques,
  obterTema: () => TemaDestaques,
  setTema: (tema: TemaDestaques) => void,
  obterDestaques: () => DestaquesCalculados,
  obterConsulta: () => string,
  setConsulta: (q: string) => void,
  obterModelosCarro: () => readonly ModeloExclusivoParaSorteio[],
  obterModelosMoto: () => readonly ModeloExclusivoParaSorteio[],
): void {
  const regiaoSel = document.querySelector<HTMLSelectElement>("#dst-regiao");
  const ufSel = document.querySelector<HTMLSelectElement>("#dst-uf");
  if (regiaoSel) {
    regiaoSel.addEventListener("change", () => {
      const regiao = regiaoSel.value || null;
      let uf = ufSel?.value || null;
      if (regiao && uf) {
        const r = regiaoPorSlug(regiao);
        if (r && !r.ufs.includes(uf)) uf = null;
      }
      const q = obterConsulta();
      const tema = obterTema();
      if (!regiao) {
        window.location.hash = hashDestaques(
          uf ? { regiao: null, uf } : FILTRO_DESTAQUES_PADRAO,
          tema,
          q,
        );
        return;
      }
      window.location.hash = hashDestaques(
        reconciliarRegiaoUf(regiao, uf),
        tema,
        q,
      );
    });
  }
  if (ufSel) {
    ufSel.addEventListener("change", () => {
      const uf = ufSel.value || null;
      const q = obterConsulta();
      const tema = obterTema();
      if (uf) {
        window.location.hash = hashDestaques({ regiao: null, uf }, tema, q);
        return;
      }
      const regiao =
        filtro.regiao ??
        (filtro.uf ? (regiaoDaUf(filtro.uf)?.slug ?? null) : null);
      window.location.hash = hashDestaques({ uf: null, regiao }, tema, q);
    });
  }

  let ultimoMunicipio: string | undefined;
  let ultimoCarro: string | undefined;
  let ultimaMoto: string | undefined;
  let ultimoSurpresa: string | undefined;

  container
    .querySelector("[data-dst-me-surpreenda]")
    ?.addEventListener("click", () => {
      const destinos = destinosMeSurpreendaAtuais(
        obterDestaques(),
        filtro,
        dados,
        obterModelosCarro(),
        obterModelosMoto(),
      );
      const sorteado = sortearMeSurpreenda(destinos, ultimoSurpresa);
      if (!sorteado) return;
      ultimoSurpresa = sorteado.id;
      window.location.hash = sorteado.href;
    });

  container
    .querySelector("[data-dst-cidade-aleatoria]")
    ?.addEventListener("click", () => {
      const sorteado = sortearCidadeDestaques(
        municipiosDoRecorte(dados, filtro),
        ultimoMunicipio,
      );
      if (!sorteado) return;
      ultimoMunicipio = sorteado.codigo;
      window.location.hash = hashMunicipio(sorteado.codigo, sorteado.nome);
    });

  container
    .querySelector("[data-dst-carro-exclusivo-aleatorio]")
    ?.addEventListener("click", () => {
      const sorteado = sortearExclusivoDestaques(
        obterModelosCarro(),
        ultimoCarro,
      );
      if (!sorteado) return;
      ultimoCarro = sorteado.chave;
      window.location.hash = hashModelo(
        sorteado.marcaSlug,
        sorteado.modeloSlug,
      );
    });

  container
    .querySelector("[data-dst-moto-exclusiva-aleatoria]")
    ?.addEventListener("click", () => {
      const sorteado = sortearExclusivoDestaques(
        obterModelosMoto(),
        ultimaMoto,
      );
      if (!sorteado) return;
      ultimaMoto = sorteado.chave;
      window.location.hash = hashModelo(
        sorteado.marcaSlug,
        sorteado.modeloSlug,
      );
    });

  const aoBuscar = () => {
    const busca = container.querySelector<HTMLInputElement>("#dst-busca");
    const q = busca?.value ?? "";
    const tema = obterTema();
    setConsulta(q);
    sincronizarUrlDestaques(filtro, tema, q);
    atualizarHrefsChipsDestaques(container, filtro, tema, q);
    aplicarBuscaDestaques(container, tema, obterDestaques(), q);
  };
  const limparBusca = () => {
    const busca = container.querySelector<HTMLInputElement>("#dst-busca");
    if (busca) busca.value = "";
    setConsulta("");
    const tema = obterTema();
    sincronizarUrlDestaques(filtro, tema, "");
    atualizarHrefsChipsDestaques(container, filtro, tema, "");
    aplicarBuscaDestaques(container, tema, obterDestaques(), "");
    busca?.focus({ preventScroll: true });
  };
  const aoTema = (btn: HTMLButtonElement) => {
    const raw = btn.getAttribute("data-dst-tema") ?? "";
    if (!ehTemaDestaques(raw)) return;
    const tema = raw;
    setTema(tema);
    const q = obterConsulta();
    sincronizarUrlDestaques(filtro, tema, q);
    atualizarPillsTema(container, tema);
    atualizarHrefsChipsDestaques(container, filtro, tema, q);
    aplicarBuscaDestaques(container, tema, obterDestaques(), q);
    btn.focus({ preventScroll: true });
  };
  container.addEventListener("input", (ev) => {
    const el = ev.target as HTMLElement | null;
    if (el?.id === "dst-busca") aoBuscar();
  });
  container.addEventListener("search", (ev) => {
    const el = ev.target as HTMLElement | null;
    if (el?.id === "dst-busca") aoBuscar();
  });
  container.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    const limpar = alvo?.closest?.("[data-dst-busca-limpar]");
    if (limpar) {
      limparBusca();
      return;
    }
    const pill = alvo?.closest?.<HTMLButtonElement>("[data-dst-tema]");
    if (pill) aoTema(pill);
  });
  // Reaplica se o browser restaurou texto no campo (bfcache / autocomplete)
  // ou se a URL já vinha com ?q= / ?tema=.
  aoBuscar();
}

export function renderizarDestaques(
  container: HTMLElement,
  dados: Dados,
): void {
  const id = ++renderAtual;
  const filtro = lerFiltroDestaques(window.location.hash);
  const tema = lerTemaDestaques(window.location.hash);
  let consultaBusca = lerBuscaDestaques(window.location.hash);
  const inicial = montarDestaques(dados, {}, filtro);
  let atuais = inicial;
  const titulo = tituloDestaques(filtro, dados.meta.ufs);
  const rotulo = rotuloRecorteDestaques(filtro, dados.meta.ufs);
  const introRecorte = rotulo
    ? `Recordes dos municípios ${filtro.uf ? "do " + rotulo : "da " + rotulo}. Marcas, modelos, cor e combustível continuam nacionais.`
    : "Uma porta de entrada editorial para a frota brasileira: cada cartão mostra números reais e leva direto à cidade, ao ranking, ao comparador ou ao mapa.";

  // Sempre monta as 3 seções; o filtro por tema/busca esconde cartões no DOM.
  // Municípios abertos; demais recolhidos (divulgação progressiva).
  const secoes: string[] = [
    secao(
      "Municípios",
      `<div data-dst-municipios>${htmlMunicipios(inicial, filtro, tema)}</div>`,
      notaPiso() + " Nos extremos de frota, entram todos os municípios.",
      true,
      "Recordes locais",
    ),
    secao(
      "Evolução e eletrificação",
      `<div data-dst-evolucao>${htmlEvolucao(inicial, null, filtro, false, false, false, false, false, false, tema)}</div>`,
      "",
      false,
      "Crescimento, combustíveis e mais",
    ),
    secao(
      "Marcas e modelos",
      `<div data-dst-marcas>${htmlMarcas(inicial, false, filtro, false, tema)}</div>`,
      temRecorteDestaques(filtro)
        ? "Totais nacionais do RENAVAM (grupo veículo) — no Brasil inteiro, independente do recorte."
        : "Totais nacionais do RENAVAM (grupo veículo, sem reboques e máquinas).",
      false,
      "Rankings nacionais",
    ),
  ];

  const qtdMunRecorte = municipiosDoRecorte(dados, filtro).length;
  let modelosCarro: ModeloExclusivoParaSorteio[] = [];
  let modelosMoto: ModeloExclusivoParaSorteio[] = [];
  const destinosIniciais = destinosMeSurpreendaAtuais(
    inicial,
    filtro,
    dados,
    modelosCarro,
    modelosMoto,
  );
  const tituloCurto = tituloCurtoDestaques(filtro, titulo);

  const ctrl = controles(dados, filtro, tema, consultaBusca);
  container.classList?.add("df-ui");
  container.innerHTML =
    navegacao() +
    `<header class="municipio-cabecalho df-cabecalho mun-hero">` +
    `<div class="mun-hero-topo df-hero-topo">` +
    `<div class="mun-hero-identidade df-hero-identidade">` +
    `<h2 class="municipio-titulo">${esc(tituloCurto)}</h2>` +
    `<p class="municipio-sub mun-hero-meta">` +
    `<span class="sub-info">Recordes da frota registrada</span>` +
    `<span class="sep-acao"> · </span>` +
    `<span class="sub-data">Dados de ${esc(formatarMes(dados.frota.mes))}</span></p>` +
    `</div>` +
    htmlBarraDescobertaDestaques({
      temSurpresa: temDestinosMeSurpreenda(destinosIniciais.length),
      temCidade: temMunicipiosParaSortear(qtdMunRecorte),
      temCarro: false,
      temMoto: false,
      extraAcoes: htmlMaisAcoesDestaques(filtro, {
        temCidade: temMunicipiosParaSortear(qtdMunRecorte),
        temCarro: false,
        temMoto: false,
      }),
    }) +
    `</div></header>` +
    faixaTemas(filtro, tema, consultaBusca) +
    ctrl.presetsEBusca +
    `<div class="df-meta-faixa" aria-label="Recorte e contexto">` +
    ctrl.recorteFino +
    faixaResumoRecorte(dados, filtro) +
    `<details class="df-filtros-finos df-intro-pagina">` +
    `<summary>Sobre estes destaques</summary>` +
    `<p class="dst-intro-pagina">${esc(introRecorte)}</p>` +
    `</details>` +
    `</div>` +
    faixaBuscaStatus(filtro, tema, consultaBusca) +
    secoes.join("") +
    `<p class="nota dst-rodape-nota">Fonte: SENATRAN (frota por município e tipo, combustível, cor, marcas/modelos) e IBGE (população). ` +
    `<a href="${HASH_BRASIL}">Visão geral do Brasil</a> · <a href="${esc(hashRanking(null))}">Rankings</a> · ` +
    `<a href="${HASH_EXCLUSIVOS}">Exclusivos</a>.</p>`;

  document.title = tituloPagina(titulo);
  ligarMaisAcoesDestaques(container);
  ligarPaineisImpressaoDestaques(container);
  let temaAtivo = tema;
  ligarControles(
    container,
    dados,
    filtro,
    () => temaAtivo,
    (novo) => {
      temaAtivo = novo;
    },
    () => atuais,
    () => consultaBusca,
    (q) => {
      consultaBusca = q;
    },
    () => modelosCarro,
    () => modelosMoto,
  );

  const aplicarIndiceDescoberta = (indice: IndiceMM | null | undefined) => {
    if (!indice) return;
    modelosCarro = listarModelosExclusivosParaSorteio(indice, "carros");
    modelosMoto = listarModelosExclusivosParaSorteio(indice, "motos");
    atualizarBotoesExclusivosDescoberta(
      container,
      modelosCarro.length > 0,
      modelosMoto.length > 0,
    );
    const destinos = destinosMeSurpreendaAtuais(
      atuais,
      filtro,
      dados,
      modelosCarro,
      modelosMoto,
    );
    atualizarBotaoMeSurpreenda(
      container,
      temDestinosMeSurpreenda(destinos.length),
    );
  };
  guardarCacheCartao(dados, inicial, filtro, consultaBusca);
  conectarCopiarResumo(container, () => {
    const cache = lerCacheCartaoDestaques();
    const d = cache?.destaques ?? atuais;
    const filtroAtual = cache?.filtro ?? filtro;
    const temaAtual = lerTemaDestaques(window.location.hash);
    const consultaAtual = cache?.consulta ?? consultaBusca;
    return montarTextoResumoDestaques(
      dados,
      filtroAtual,
      d,
      temaAtual,
      consultaAtual,
    );
  });

  void carregarExtras().then(async (extras) => {
    if (id !== renderAtual) return;
    const { periodo, ...resto } = extras;
    aplicarIndiceDescoberta(resto.indice);
    const completo = montarDestaques(dados, resto, filtro);
    atuais = completo;
    redesenhar(
      container,
      completo,
      periodo,
      !!resto.indice,
      filtro,
      resto.combustivel != null,
      dados,
      false,
      resto.potencia != null,
      resto.especie != null,
      resto.restricao != null,
      resto.cor != null,
      resto.eixos != null,
      lerTemaDestaques(window.location.hash),
      lerBuscaDestaques(window.location.hash) || consultaBusca,
    );

    // Idade média das marcas só no Brasil (detalhes dos arquivos de marca).
    if (!resto.indice || temRecorteDestaques(filtro)) return;
    const detalhes = await carregarDetalhesMM(resto.indice).catch(() => null);
    if (id !== renderAtual || !detalhes) return;
    const comIdade = montarDestaques(dados, { ...resto, detalhes }, filtro);
    atuais = comIdade;
    redesenhar(
      container,
      comIdade,
      periodo,
      true,
      filtro,
      resto.combustivel != null,
      dados,
      true,
      resto.potencia != null,
      resto.especie != null,
      resto.restricao != null,
      resto.cor != null,
      resto.eixos != null,
      lerTemaDestaques(window.location.hash),
      lerBuscaDestaques(window.location.hash) || consultaBusca,
    );
  });
}
