/**
 * Cartão rápido (bottom sheet) ao tocar em um município no mapa mobile.
 * Viewport estreita (≤768px) ou dispositivo de toque: destaca via feature-state
 * e mostra um painel deslizante ancorado na base — sem abrir a ficha completa.
 *
 * Snaps: recolhido (pílula) ↔ expandido (~45% da tela); arrastar além do
 * limiar fecha. Sem cidade selecionada o painel fica oculto para o mapa respirar.
 */

import "./bottom-sheet-ui.css";
import "./mapa-card-moderno.css";
import "./painel-municipio-home-moderno.css";
import "./mapa-mobile-moderno.css";
import "./mapa-mobile-ux-moderno.css";

import { hashComparar } from "./comparar";
import { botaoFavorito } from "./favoritos";
import { formatarInteiro, formatarPorMil } from "./format";
import { esc as escapar } from "./html";
import { formatarPctDaFrota, formatarValorLegenda } from "./legenda";
import { renderizarComposicaoMapaCompacta } from "./composicao-mapa-compact";
import { regiaoDaUf } from "./regiao-estado-base";
import { HASH_PESQUISA, hashMunicipio } from "./rotas";
import type { Metrica } from "./selecao";
import { pctDaFrota, porMilHabitantes } from "./selecao";

/** Largura máxima (px) em que o cartão rápido substitui a navegação direta. */
export const LARGURA_CARTAO_MAPA_MOBILE_PX = 768;

/** Consulta alinhada a telas estreitas (CSS `@media (max-width: 768px)`). */
export const QUERY_CARTAO_MAPA_LARGURA = `(max-width: ${LARGURA_CARTAO_MAPA_MOBILE_PX}px)`;

/** Dispositivos sem hover real (toque). */
export const QUERY_CARTAO_MAPA_TOQUE = "(hover: none)";

/** Classe no palco do mapa enquanto o cartão está aberto (reposiciona legenda). */
export const CLASSE_CARTAO_MAPA_ABERTO = "mapa-palco--cartao-aberto";

/** Classe base do shell com comportamento de bottom sheet. */
export const CLASSE_INFO_SHEET = "info--sheet";

/** Classe de snap expandido (~45% da tela). */
export const CLASSE_INFO_EXPANDIDO = "info--expandido";

/** Classe de snap recolhido (pílula compacta). */
export const CLASSE_INFO_RECOLHIDO = "info--recolhido";

/** Classe enquanto o dedo arrasta a alça. */
export const CLASSE_INFO_ARRASTANDO = "info--arrastando";

/** Id do cartão no DOM (`#info`). */
export const ID_CARTAO_MAPA = "info";

/** Rótulo acessível do cartão. */
export const ARIA_LABEL_CARTAO_MAPA = "Prévia do município no mapa";

/** Rótulo acessível da alça de arrastar. */
export const ARIA_LABEL_ALCA_SHEET =
  "Alça da prévia. Arraste para cima ou para baixo; toque para expandir ou recolher.";

/** Fração da viewport para o snap expandido (42–48%). */
export const FRACAO_ALTURA_SHEET_EXPANDIDO = 0.45;

/** Altura fixa do snap recolhido (px). */
export const ALTURA_SHEET_RECOLHIDO_PX = 78;

/** Deslocamento mínimo (px) para distinguir arraste de toque. */
export const LIMIAR_ARRASTE_SHEET_PX = 8;

/** Estado de snap do bottom sheet (cidade selecionada). */
export type EstadoSheetCartao = "recolhido" | "expandido";

/** Resultado do snap após soltar a alça (pode fechar). */
export type SnapSheetCartao = EstadoSheetCartao | "fechar";

/** Métrica complementar do cartão (rótulo + valor já formatados). */
export interface MetricaCartaoMapa {
  rotulo: string;
  valor: string;
}

/** Dados mínimos para montar o cartão (tudo já carregado no cliente). */
export interface DadosCartaoMapaMobile {
  codigo: string;
  nome: string;
  uf: string;
  /** Nome da região (ex.: "Sudeste"); omitido se vazio. */
  regiao?: string;
  /** Ano da estimativa populacional (IBGE), quando houver. */
  anoPopulacao?: number;
  populacao?: number;
  /** Valor em destaque da dimensão/métrica ativa no mapa. */
  principal: MetricaCartaoMapa;
  /** 1–2 métricas de apoio (frota total, por 1.000 hab., etc.). */
  complementares?: readonly MetricaCartaoMapa[];
  /** Href da ficha `#/municipio/...`. */
  hrefFicha?: string;
  /** Href `#/pesquisa?local=municipio:...`. */
  hrefPesquisa?: string;
  /** Href `#/comparar?cidades=...` (ou `#/comparar`). */
  hrefComparar?: string;
  /**
   * Valores por coluna SENATRAN para a mini barra de composição.
   * Só preenchidos na seleção de cidade (nunca no hover do mapa).
   */
  valoresComposicao?: Readonly<Record<string, number>>;
  /** Total da frota para a composição; omitido ou ≤0 → sem barra. */
  totalComposicao?: number;
}

/** Entrada tipada a partir dos dados do mapa (camada + município). */
export interface EntradaMetricasCartao {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  anoPopulacao: number;
  /** Nome curto da camada ativa (ex.: "Automóveis", "Frota total"). */
  nomeCamada: string;
  /** Título da camada (pode incluir contexto). */
  tituloCamada: string;
  metrica: Metrica;
  /** Valor bruto da camada no município (undefined = sem dados). */
  valorCamada: number | undefined;
  /** Frota total do município (coluna TOTAL), quando disponível. */
  frotaTotal: number | undefined;
  /** Modo crescimento: valor já é variação %; rótulo especial. */
  crescimento?: { rotulo: string; valorFormatado: string } | null;
}

/**
 * Verdadeiro quando o toque no mapa deve abrir o cartão (não navegar).
 * Injetável nos testes.
 */
export function viewportCartaoMapaMobile(
  consultar: () => boolean = () => {
    try {
      return (
        window.matchMedia(QUERY_CARTAO_MAPA_LARGURA).matches ||
        window.matchMedia(QUERY_CARTAO_MAPA_TOQUE).matches
      );
    } catch {
      return false;
    }
  },
): boolean {
  return consultar();
}

/** Nome da região a partir da UF (string vazia se desconhecida). */
export function regiaoDoMunicipio(uf: string): string {
  return regiaoDaUf(uf)?.nome ?? "";
}

/** Link `#/pesquisa?local=municipio:<ibge>` pré-filtrado para a cidade. */
export function hashPesquisaCartao(codigo: string): string {
  if (!/^\d{7}$/.test(codigo)) return HASH_PESQUISA;
  return HASH_PESQUISA + "?local=" + encodeURIComponent("municipio:" + codigo);
}

/**
 * Monta rótulo/valor principal + complementares a partir da seleção atual.
 * Usa só dados já em memória (sem fetch).
 */
export function metricasDoCartao(
  e: EntradaMetricasCartao,
): Pick<DadosCartaoMapaMobile, "principal" | "complementares"> {
  if (e.crescimento) {
    const complementares: MetricaCartaoMapa[] = [];
    if (e.frotaTotal !== undefined) {
      complementares.push({
        rotulo: "Frota total",
        valor: formatarInteiro(e.frotaTotal),
      });
    }
    if (e.populacao > 0) {
      complementares.push({
        rotulo: `População (${e.anoPopulacao})`,
        valor: formatarInteiro(e.populacao),
      });
    }
    return {
      principal: {
        rotulo: e.crescimento.rotulo,
        valor: e.crescimento.valorFormatado,
      },
      complementares: complementares.slice(0, 2),
    };
  }

  const bruto = e.valorCamada;
  let principal: MetricaCartaoMapa;
  if (bruto === undefined) {
    principal = { rotulo: e.nomeCamada, valor: "sem dados" };
  } else if (e.metrica === "pct") {
    const pct = pctDaFrota(bruto, e.frotaTotal);
    principal = {
      rotulo: `${e.nomeCamada} (% da frota)`,
      valor: pct === null ? "–" : formatarValorLegenda("pct", pct),
    };
  } else if (e.metrica === "por1000") {
    const taxa = porMilHabitantes(bruto, e.populacao);
    principal = {
      rotulo: `${e.tituloCamada} por 1.000 hab.`,
      valor: taxa === null ? "–" : formatarPorMil(taxa),
    };
  } else {
    principal = {
      rotulo: e.nomeCamada,
      valor: formatarInteiro(bruto),
    };
  }

  const complementares: MetricaCartaoMapa[] = [];
  const total = e.frotaTotal;
  const porMil =
    total !== undefined ? porMilHabitantes(total, e.populacao) : null;

  if (e.metrica === "total") {
    if (porMil !== null) {
      complementares.push({
        rotulo: "Por 1.000 hab.",
        valor: formatarPorMil(porMil),
      });
    }
    if (e.populacao > 0) {
      complementares.push({
        rotulo: `População (${e.anoPopulacao})`,
        valor: formatarInteiro(e.populacao),
      });
    }
  } else if (e.metrica === "por1000") {
    if (total !== undefined) {
      complementares.push({
        rotulo: "Frota total",
        valor: formatarInteiro(total),
      });
    }
    if (e.populacao > 0) {
      complementares.push({
        rotulo: `População (${e.anoPopulacao})`,
        valor: formatarInteiro(e.populacao),
      });
    }
  } else if (e.metrica === "pct") {
    if (bruto !== undefined) {
      complementares.push({
        rotulo: e.nomeCamada,
        valor: formatarInteiro(bruto),
      });
    }
    if (total !== undefined) {
      complementares.push({
        rotulo: "Frota total",
        valor: formatarInteiro(total),
      });
    } else if (porMil !== null) {
      complementares.push({
        rotulo: "Por 1.000 hab.",
        valor: formatarPorMil(porMil),
      });
    }
  }

  // Se a camada não é a frota total e ainda cabe uma métrica útil:
  if (
    complementares.length < 2 &&
    e.nomeCamada !== "Frota total" &&
    total !== undefined &&
    !complementares.some((c) => c.rotulo === "Frota total")
  ) {
    complementares.push({
      rotulo: "Frota total",
      valor: formatarInteiro(total),
    });
  }

  return { principal, complementares: complementares.slice(0, 2) };
}

/** Links canônicos das ações rápidas do cartão. */
export function linksAcoesCartao(
  codigo: string,
  nome?: string,
): {
  ficha: string;
  pesquisa: string;
  comparar: string;
} {
  return {
    ficha: hashMunicipio(codigo, nome),
    pesquisa: hashPesquisaCartao(codigo),
    comparar: hashComparar([codigo]),
  };
}

/** Altura em px do snap expandido para uma viewport. */
export function alturaSheetExpandidoPx(
  alturaViewport: number,
  fracao: number = FRACAO_ALTURA_SHEET_EXPANDIDO,
): number {
  const h = Number.isFinite(alturaViewport) ? Math.max(0, alturaViewport) : 0;
  return Math.round(h * fracao);
}

/** Alterna entre recolhido e expandido (toque na alça). */
export function alternarEstadoSheet(
  atual: EstadoSheetCartao,
): EstadoSheetCartao {
  return atual === "expandido" ? "recolhido" : "expandido";
}

/**
 * Decide o snap ao soltar o arraste: fecha se muito baixo, senão o ponto
 * mais próximo entre recolhido e expandido (com viés leve pela velocidade).
 */
export function decidirSnapSheet(opcoes: {
  alturaAtualPx: number;
  alturaRecolhidoPx?: number;
  alturaExpandidoPx: number;
  /** Velocidade vertical em px/ms; positivo = dedo descendo. */
  velocidadeY?: number;
}): SnapSheetCartao {
  const recolhido = opcoes.alturaRecolhidoPx ?? ALTURA_SHEET_RECOLHIDO_PX;
  const expandido = Math.max(recolhido, opcoes.alturaExpandidoPx);
  const atual = opcoes.alturaAtualPx;
  const vel = opcoes.velocidadeY ?? 0;
  const limiarFechar = recolhido * 0.55;

  if (atual <= limiarFechar) return "fechar";
  if (vel > 1.1 && atual < recolhido * 1.15) return "fechar";

  const meio = (recolhido + expandido) / 2;
  if (vel > 0.55 && atual < meio + (expandido - recolhido) * 0.15) {
    return atual <= limiarFechar ? "fechar" : "recolhido";
  }
  if (vel < -0.55 && atual > meio - (expandido - recolhido) * 0.15) {
    return "expandido";
  }
  return atual < meio ? "recolhido" : "expandido";
}

/** Mensagem curta para a região aria-live ao mudar o snap. */
export function mensagemSnapSheet(snap: SnapSheetCartao): string {
  if (snap === "fechar") return "Prévia do município fechada";
  if (snap === "recolhido") return "Prévia recolhida";
  return "Prévia expandida";
}

/**
 * HTML interno do cartão (cabeçalho + métricas + ações).
 * Favoritar usa `botaoFavorito` (`data-favorito` / integração com favoritos.ts).
 * A alça do sheet vive no shell (`ligarCartaoMapaMobile`), não neste markup.
 */
export function htmlCartaoMapaMobile(dados: DadosCartaoMapaMobile): string {
  const codigo = dados.codigo.trim();
  if (!/^\d{7}$/.test(codigo)) return "";

  const links = linksAcoesCartao(codigo, dados.nome);
  const hrefFicha = dados.hrefFicha ?? links.ficha;
  const hrefPesquisa = dados.hrefPesquisa ?? links.pesquisa;
  const hrefComparar = dados.hrefComparar ?? links.comparar;
  const regiao = (dados.regiao ?? regiaoDoMunicipio(dados.uf)).trim();
  const sub = regiao
    ? `${escapar(dados.uf)} · ${escapar(regiao)}`
    : escapar(dados.uf);

  const favorito = botaoFavorito(codigo, undefined, {
    nome: dados.nome,
    uf: dados.uf,
    soIcone: true,
    classeExtra: "info-favorito",
  });

  const comps = (dados.complementares ?? [])
    .slice(0, 2)
    .map(
      (m) =>
        `<li class="info-metrica">` +
        `<span class="info-metrica-rotulo">${escapar(m.rotulo)}</span>` +
        `<span class="info-metrica-valor">${escapar(m.valor)}</span>` +
        `</li>`,
    )
    .join("");

  const totalComp = dados.totalComposicao;
  const composicao =
    dados.valoresComposicao && typeof totalComp === "number" && totalComp > 0
      ? renderizarComposicaoMapaCompacta(dados.valoresComposicao, totalComp)
      : "";

  return (
    `<div class="info-cabecalho">` +
    `<div class="info-identidade">` +
    `<strong class="info-nome">${escapar(dados.nome)}</strong>` +
    `<span class="info-local">${sub}</span>` +
    `</div>` +
    `<div class="info-cabecalho-acoes">` +
    favorito +
    `<button type="button" class="info-fechar" aria-label="Fechar prévia do município">×</button>` +
    `</div>` +
    `</div>` +
    `<div class="info-principal" aria-label="${escapar(dados.principal.rotulo)}">` +
    `<span class="info-principal-rotulo">${escapar(dados.principal.rotulo)}</span>` +
    `<span class="info-principal-valor">${escapar(dados.principal.valor)}</span>` +
    `</div>` +
    (comps ? `<ul class="info-complementares">${comps}</ul>` : "") +
    composicao +
    `<div class="info-acoes">` +
    `<a class="info-link info-link-ficha" href="${escapar(hrefFicha)}">Abrir ficha</a>` +
    `</div>` +
    `<details class="info-mais">` +
    `<summary>Mais opções</summary>` +
    `<div class="info-mais-corpo">` +
    `<a class="info-link info-link-comparar" href="${escapar(hrefComparar)}">Comparar</a>` +
    `<a class="info-link info-link-pesquisa" href="${escapar(hrefPesquisa)}">Pesquisar na cidade</a>` +
    `</div>` +
    `</details>`
  );
}

/** Opções do controlador do cartão no DOM. */
export interface OpcoesCartaoMapaMobile {
  /** Elemento `#info` (ou stub nos testes). */
  raiz: HTMLElement;
  /** Palco do mapa que recebe `mapa-palco--cartao-aberto` (opcional). */
  palco?: HTMLElement | null;
  /** Destaca o município no mapa (feature-state hover). */
  destacar?: (codigo: string | null) => void;
  /** Após fechar (atalhos, limpeza). */
  aoFechar?: () => void;
  /** document para Escape (injetável). */
  doc?: Document;
  /** window para keydown (injetável). */
  win?: Window & typeof globalThis;
  /**
   * Escuta Escape neste módulo. Desligue quando outro handler (ex.: atalhos.ts)
   * já chama `fechar` — evita fechar o cartão antes de fechar ajuda/busca.
   */
  escutarEscape?: boolean;
}

export interface ControleCartaoMapaMobile {
  /** Código do município aberto, ou null. */
  codigo(): string | null;
  aberto(): boolean;
  /** Snap atual do sheet (`null` se fechado). */
  estadoSheet(): EstadoSheetCartao | null;
  /** Abre/atualiza o cartão com o HTML gerado (snap expandido na 1ª abertura). */
  mostrar(dados: DadosCartaoMapaMobile): void;
  /** Atualiza só o conteúdo (mesmo município ou troca); preserva o snap. */
  atualizar(dados: DadosCartaoMapaMobile): void;
  /** Força um snap (sem fechar). */
  definirEstadoSheet(estado: EstadoSheetCartao): void;
  fechar(): void;
  /** Remove listeners (tecla Escape / alça). */
  destruir(): void;
}

function criarElementoStub(
  doc: Document,
  tag: string,
  classe: string,
): HTMLElement {
  const el = doc.createElement(tag);
  el.className = classe;
  return el;
}

/**
 * Liga o cartão ao DOM: Escape, ×, alça com snap, legenda e destaque no mapa.
 * Não decide sozinho quando abrir — `main.ts` chama `mostrar`/`fechar`.
 */
export function ligarCartaoMapaMobile(
  opcoes: OpcoesCartaoMapaMobile,
): ControleCartaoMapaMobile {
  const { raiz, palco = null, destacar, aoFechar } = opcoes;
  const doc = opcoes.doc ?? document;
  const win = opcoes.win ?? window;
  const escutarEscape = opcoes.escutarEscape !== false;
  let codigoAtual: string | null = null;
  let estadoAtual: EstadoSheetCartao | null = null;
  /** Elemento focado antes de abrir — restaurado ao fechar (a11y). */
  let focoAnterior: { focus(): void } | null = null;

  raiz.classList.add(CLASSE_INFO_SHEET);
  raiz.setAttribute("role", "region");
  raiz.setAttribute("aria-label", ARIA_LABEL_CARTAO_MAPA);
  raiz.setAttribute("aria-live", "polite");

  let alca = raiz.querySelector<HTMLElement>(":scope > .info-alca");
  if (!alca) {
    alca = criarElementoStub(doc, "button", "info-alca");
    alca.setAttribute("type", "button");
    const traco = criarElementoStub(doc, "span", "info-alca-traco");
    traco.setAttribute("aria-hidden", "true");
    alca.appendChild(traco);
    const primeiro = raiz.firstChild;
    if (primeiro) raiz.insertBefore(alca, primeiro);
    else raiz.appendChild(alca);
  }
  alca.setAttribute("type", "button");
  alca.setAttribute("aria-label", ARIA_LABEL_ALCA_SHEET);
  alca.setAttribute("aria-expanded", "false");
  alca.hidden = true;

  let status = raiz.querySelector<HTMLElement>(":scope > .info-sheet-status");
  if (!status) {
    status = criarElementoStub(doc, "div", "info-sheet-status");
    status.setAttribute("aria-live", "polite");
    status.setAttribute("aria-atomic", "true");
    raiz.appendChild(status);
  }

  const sincronizarPalco = (aberto: boolean) => {
    if (!palco) return;
    palco.classList.toggle(CLASSE_CARTAO_MAPA_ABERTO, aberto);
  };

  const limparAlturaArraste = () => {
    raiz.style.removeProperty("--info-sheet-altura");
    raiz.classList.remove(CLASSE_INFO_ARRASTANDO);
  };

  const anunciar = (snap: SnapSheetCartao) => {
    if (status) status.textContent = mensagemSnapSheet(snap);
  };

  const aplicarEstado = (estado: EstadoSheetCartao, anunciarMudanca = true) => {
    estadoAtual = estado;
    limparAlturaArraste();
    raiz.classList.toggle(CLASSE_INFO_EXPANDIDO, estado === "expandido");
    raiz.classList.toggle(CLASSE_INFO_RECOLHIDO, estado === "recolhido");
    alca?.setAttribute(
      "aria-expanded",
      estado === "expandido" ? "true" : "false",
    );
    if (alca) alca.hidden = false;
    if (anunciarMudanca) anunciar(estado);
  };

  const restaurarFoco = () => {
    const alvo = focoAnterior;
    focoAnterior = null;
    if (!alvo) return;
    try {
      alvo.focus();
    } catch {
      /* ignore */
    }
  };

  const fechar = (anunciarFechamento = true) => {
    if (raiz.hidden && codigoAtual === null) return;
    raiz.hidden = true;
    const conteudo = raiz.querySelector(".info-conteudo");
    if (conteudo) conteudo.innerHTML = "";
    codigoAtual = null;
    estadoAtual = null;
    limparAlturaArraste();
    raiz.classList.remove(CLASSE_INFO_EXPANDIDO, CLASSE_INFO_RECOLHIDO);
    if (alca) {
      alca.hidden = true;
      alca.setAttribute("aria-expanded", "false");
    }
    sincronizarPalco(false);
    destacar?.(null);
    if (anunciarFechamento) anunciar("fechar");
    restaurarFoco();
    aoFechar?.();
  };

  const preencher = (dados: DadosCartaoMapaMobile, preservarSnap: boolean) => {
    const html = htmlCartaoMapaMobile(dados);
    if (!html) {
      fechar();
      return;
    }
    let corpo = raiz.querySelector<HTMLElement>(".info-conteudo");
    if (!corpo) {
      corpo = criarElementoStub(doc, "div", "info-conteudo");
      raiz.appendChild(corpo);
    }
    // Remove × legado do shell HTML (o botão passa a viver no cabeçalho).
    for (const legado of raiz.querySelectorAll(":scope > .info-fechar")) {
      legado.remove();
    }
    const jaAberto = !raiz.hidden && codigoAtual !== null;
    if (!jaAberto) {
      const ativo = doc.activeElement as { focus?: () => void } | null;
      focoAnterior =
        ativo && typeof ativo.focus === "function" && ativo !== raiz
          ? (ativo as { focus(): void })
          : null;
    }
    corpo.innerHTML = html;
    codigoAtual = dados.codigo;
    raiz.hidden = false;
    sincronizarPalco(true);
    destacar?.(dados.codigo);
    if (preservarSnap && jaAberto && estadoAtual) {
      aplicarEstado(estadoAtual, false);
    } else {
      aplicarEstado("expandido", !jaAberto);
    }
  };

  const aoClique = (ev: Event) => {
    const alvo = ev.target as Element | null;
    if (alvo?.closest?.(".info-fechar")) {
      ev.preventDefault();
      fechar();
    }
  };
  raiz.addEventListener("click", aoClique);

  const aoTecla = (ev: KeyboardEvent) => {
    if (ev.key !== "Escape") return;
    if (raiz.hidden) return;
    ev.preventDefault();
    fechar();
  };
  if (escutarEscape) win.addEventListener("keydown", aoTecla);

  // —— Alça: arrastar (snap) + toque (alternar) + setas ——
  let arrasteAtivo = false;
  let pointerIdAtivo: number | null = null;
  let yInicial = 0;
  let alturaInicial = 0;
  let ultimoY = 0;
  let ultimoTs = 0;
  let velocidadeY = 0;
  let moveuAlémLimiar = false;

  const alturaExpandidoAtual = () =>
    alturaSheetExpandidoPx(
      win.innerHeight ?? ALTURA_SHEET_RECOLHIDO_PX * 8,
      FRACAO_ALTURA_SHEET_EXPANDIDO,
    );

  const alturaDoEstado = (estado: EstadoSheetCartao) =>
    estado === "recolhido" ? ALTURA_SHEET_RECOLHIDO_PX : alturaExpandidoAtual();

  const aoPointerDownAlca = (ev: PointerEvent) => {
    if (ev.button !== 0) return;
    if (raiz.hidden || !estadoAtual) return;
    arrasteAtivo = true;
    pointerIdAtivo = ev.pointerId;
    yInicial = ev.clientY;
    ultimoY = ev.clientY;
    ultimoTs = ev.timeStamp || Date.now();
    velocidadeY = 0;
    moveuAlémLimiar = false;
    alturaInicial =
      raiz.getBoundingClientRect?.().height || alturaDoEstado(estadoAtual);
    raiz.classList.add(CLASSE_INFO_ARRASTANDO);
    try {
      alca?.setPointerCapture?.(ev.pointerId);
    } catch {
      /* ignore */
    }
    ev.preventDefault();
  };

  const aoPointerMoveAlca = (ev: PointerEvent) => {
    if (!arrasteAtivo || pointerIdAtivo !== ev.pointerId) return;
    const dy = ev.clientY - yInicial;
    if (Math.abs(dy) >= LIMIAR_ARRASTE_SHEET_PX) moveuAlémLimiar = true;
    const max = alturaExpandidoAtual();
    const min = Math.round(ALTURA_SHEET_RECOLHIDO_PX * 0.35);
    const proxima = Math.min(max, Math.max(min, alturaInicial - dy));
    raiz.style.setProperty("--info-sheet-altura", `${Math.round(proxima)}px`);
    const agora = ev.timeStamp || Date.now();
    const dt = Math.max(1, agora - ultimoTs);
    velocidadeY = (ev.clientY - ultimoY) / dt;
    ultimoY = ev.clientY;
    ultimoTs = agora;
  };

  const finalizarArraste = (ev: PointerEvent) => {
    if (!arrasteAtivo || pointerIdAtivo !== ev.pointerId) return;
    arrasteAtivo = false;
    pointerIdAtivo = null;
    try {
      alca?.releasePointerCapture?.(ev.pointerId);
    } catch {
      /* ignore */
    }

    if (!estadoAtual) {
      limparAlturaArraste();
      return;
    }

    if (!moveuAlémLimiar) {
      aplicarEstado(alternarEstadoSheet(estadoAtual));
      return;
    }

    const alturaAtual =
      parseFloat(raiz.style.getPropertyValue("--info-sheet-altura")) ||
      raiz.getBoundingClientRect?.().height ||
      alturaDoEstado(estadoAtual);
    const snap = decidirSnapSheet({
      alturaAtualPx: alturaAtual,
      alturaRecolhidoPx: ALTURA_SHEET_RECOLHIDO_PX,
      alturaExpandidoPx: alturaExpandidoAtual(),
      velocidadeY,
    });
    if (snap === "fechar") fechar();
    else aplicarEstado(snap);
  };

  const aoPointerCancelAlca = (ev: PointerEvent) => {
    if (!arrasteAtivo || pointerIdAtivo !== ev.pointerId) return;
    arrasteAtivo = false;
    pointerIdAtivo = null;
    if (estadoAtual) aplicarEstado(estadoAtual, false);
    else limparAlturaArraste();
  };

  const aoTeclaAlca = (ev: KeyboardEvent) => {
    if (raiz.hidden || !estadoAtual) return;
    if (ev.key === "ArrowUp") {
      ev.preventDefault();
      aplicarEstado("expandido");
    } else if (ev.key === "ArrowDown") {
      ev.preventDefault();
      if (estadoAtual === "expandido") aplicarEstado("recolhido");
      else fechar();
    } else if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      aplicarEstado(alternarEstadoSheet(estadoAtual));
    }
  };

  alca.addEventListener("pointerdown", aoPointerDownAlca as EventListener);
  alca.addEventListener("pointermove", aoPointerMoveAlca as EventListener);
  alca.addEventListener("pointerup", finalizarArraste as EventListener);
  alca.addEventListener("pointercancel", aoPointerCancelAlca as EventListener);
  alca.addEventListener("keydown", aoTeclaAlca as EventListener);

  return {
    codigo: () => codigoAtual,
    aberto: () => !raiz.hidden && codigoAtual !== null,
    estadoSheet: () => (raiz.hidden ? null : estadoAtual),
    mostrar: (dados) => preencher(dados, false),
    atualizar: (dados) => preencher(dados, true),
    definirEstadoSheet: (estado) => {
      if (raiz.hidden || codigoAtual === null) return;
      aplicarEstado(estado);
    },
    fechar: () => fechar(),
    destruir: () => {
      raiz.removeEventListener("click", aoClique);
      if (escutarEscape) win.removeEventListener("keydown", aoTecla);
      alca?.removeEventListener(
        "pointerdown",
        aoPointerDownAlca as EventListener,
      );
      alca?.removeEventListener(
        "pointermove",
        aoPointerMoveAlca as EventListener,
      );
      alca?.removeEventListener("pointerup", finalizarArraste as EventListener);
      alca?.removeEventListener(
        "pointercancel",
        aoPointerCancelAlca as EventListener,
      );
      alca?.removeEventListener("keydown", aoTeclaAlca as EventListener);
      fechar(false);
    },
  };
}

/** Reexport útil para quem monta o texto de % da frota fora do módulo. */
export { formatarPctDaFrota };
