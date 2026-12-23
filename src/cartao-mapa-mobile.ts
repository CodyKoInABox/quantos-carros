/**
 * Cartão rápido (bottom preview) ao tocar em um município no mapa mobile.
 * Viewport estreita (≤768px) ou dispositivo de toque: destaca via feature-state
 * e mostra um cartão compacto ancorado na base — sem abrir a ficha completa.
 */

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

/** Id do cartão no DOM (`#info`). */
export const ID_CARTAO_MAPA = "info";

/** Rótulo acessível do cartão. */
export const ARIA_LABEL_CARTAO_MAPA = "Prévia do município no mapa";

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

/**
 * HTML interno do cartão (cabeçalho + métricas + ações).
 * Favoritar usa `botaoFavorito` (`data-favorito` / integração com favoritos.ts).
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
    `<a class="info-link info-link-ficha" href="${escapar(hrefFicha)}">Ver ficha completa →</a>` +
    `</div>` +
    `<details class="info-mais">` +
    `<summary>Mais opções</summary>` +
    `<div class="info-mais-corpo">` +
    `<a class="info-link info-link-pesquisa" href="${escapar(hrefPesquisa)}">Pesquisar na cidade</a>` +
    `<a class="info-link info-link-comparar" href="${escapar(hrefComparar)}">Comparar</a>` +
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
  /** Abre/atualiza o cartão com o HTML gerado. */
  mostrar(dados: DadosCartaoMapaMobile): void;
  /** Atualiza só o conteúdo (mesmo município ou troca). */
  atualizar(dados: DadosCartaoMapaMobile): void;
  fechar(): void;
  /** Remove listeners (tecla Escape). */
  destruir(): void;
}

/**
 * Liga o cartão ao DOM: Escape, ×, classe da legenda e destaque no mapa.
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

  raiz.setAttribute("role", "region");
  raiz.setAttribute("aria-label", ARIA_LABEL_CARTAO_MAPA);
  raiz.setAttribute("aria-live", "polite");

  const sincronizarPalco = (aberto: boolean) => {
    if (!palco) return;
    palco.classList.toggle(CLASSE_CARTAO_MAPA_ABERTO, aberto);
  };

  const fechar = () => {
    if (raiz.hidden && codigoAtual === null) return;
    raiz.hidden = true;
    const conteudo = raiz.querySelector(".info-conteudo");
    if (conteudo) conteudo.innerHTML = "";
    codigoAtual = null;
    sincronizarPalco(false);
    destacar?.(null);
    aoFechar?.();
  };

  const preencher = (dados: DadosCartaoMapaMobile) => {
    const html = htmlCartaoMapaMobile(dados);
    if (!html) {
      fechar();
      return;
    }
    let corpo = raiz.querySelector<HTMLElement>(".info-conteudo");
    if (!corpo) {
      corpo = doc.createElement("div");
      corpo.className = "info-conteudo";
      raiz.appendChild(corpo);
    }
    // Remove × legado do shell HTML (o botão passa a viver no cabeçalho).
    for (const legado of raiz.querySelectorAll(":scope > .info-fechar")) {
      legado.remove();
    }
    corpo.innerHTML = html;
    codigoAtual = dados.codigo;
    raiz.hidden = false;
    sincronizarPalco(true);
    destacar?.(dados.codigo);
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

  return {
    codigo: () => codigoAtual,
    aberto: () => !raiz.hidden && codigoAtual !== null,
    mostrar: preencher,
    atualizar: preencher,
    fechar,
    destruir: () => {
      raiz.removeEventListener("click", aoClique);
      if (escutarEscape) win.removeEventListener("keydown", aoTecla);
      fechar();
    },
  };
}

/** Reexport útil para quem monta o texto de % da frota fora do módulo. */
export { formatarPctDaFrota };
