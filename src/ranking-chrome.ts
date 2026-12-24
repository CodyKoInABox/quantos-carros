/**
 * Chrome compartilhado das páginas de Rankings: abas segmentadas,
 * painel "Filtros" recolhível (com badge) e menu "Mais ações"
 * (teclado, Escape, clique fora). HTML puro + wiring DOM mínimo.
 * Polimento visual do ranking de municípios: `ranking-municipios-moderno.css`.
 */

import "./ranking-municipios-moderno.css";
import "./mais-acoes-menu-moderno.css";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import {
  ESTADO_PADRAO,
  hashRankingMunicipios,
} from "./ranking-municipios-estado";

/** Classe do chrome com polimento tipográfico / divulgação progressiva. */
export const CLASSE_CHROME_RANKING_MODERNO = "rm-chrome rmm-chrome";

/** Classe da barra (abas + busca + Filtros) no layout moderno. */
export const CLASSE_BARRA_RANKING_MODERNO = "rm-barra rmm-barra";

/** Aba ativa do seletor principal (ou `resumo` = visão geral MM). */
export type AbaRankingAtiva =
  "estados" | "municipios" | "marcas" | "modelos" | "resumo";

/** Prefixo estável dos ids do menu Mais ações. */
export const ID_RM_MAIS_ACOES_BOTAO = "rm-mais-acoes-botao";
export const ID_RM_MAIS_ACOES_MENU = "rm-mais-acoes-menu";

/** Prefixo estável do painel Filtros. */
export const ID_RM_FILTROS_BOTAO = "rm-filtros-botao";
export const ID_RM_FILTROS_PAINEL = "rm-filtros-painel";

/** Hash canônico de Marcas / Modelos (sem puxar `ranking-mm`). */
export function hashAbaRankingMM(
  tipo: "marcas" | "modelos",
  uf: string | null = null,
): string {
  const base = uf ? `#/ranking/${uf.toLowerCase()}` : "#/ranking";
  return `${base}?tipo=${tipo}`;
}

/**
 * Seletor segmentado: Estados | Municípios | Marcas | Modelos.
 * Em `resumo` (visão geral `#/ranking`), nenhuma aba fica `aria-current`.
 */
export function abasRanking(ativa: AbaRankingAtiva, uf: string | null): string {
  const aba = (
    chave: Exclude<AbaRankingAtiva, "resumo">,
    href: string,
    texto: string,
  ) => {
    const ligada = chave === ativa;
    return (
      '<a class="aba-ranking' +
      (ligada ? " aba-ativa" : "") +
      '" href="' +
      esc(href) +
      '"' +
      (ligada ? ' aria-current="page"' : "") +
      ">" +
      texto +
      "</a>"
    );
  };
  return (
    '<nav class="abas-ranking abas-ranking-segmento" aria-label="Tipo de ranking">' +
    aba("estados", "#/ranking/estados", "Estados") +
    aba(
      "municipios",
      hashRankingMunicipios({ ...ESTADO_PADRAO, uf }),
      "Municípios",
    ) +
    aba("marcas", hashAbaRankingMM("marcas", uf), "Marcas") +
    aba("modelos", hashAbaRankingMM("modelos", uf), "Modelos") +
    "</nav>"
  );
}

/** Link discreto "← Voltar ao mapa" (sem empilhar ações ao lado). */
export function htmlVoltarRanking(extraHtml = ""): string {
  const extra = extraHtml.trim()
    ? ` <span class="rm-chrome-sep" aria-hidden="true">·</span> ${extraHtml}`
    : "";
  return (
    `<p class="rm-chrome-voltar">` +
    `<a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a>` +
    extra +
    `</p>`
  );
}

export interface OpcoesPainelFiltrosRanking {
  /** Quantidade de filtros secundários ativos (badge). */
  ativos: number;
  /** Conteúdo interno (selects, chips, presets…). */
  corpo: string;
  /** Painel começa aberto (ex.: há filtros ativos). */
  aberto?: boolean;
  /** Sufixo de id quando há mais de um painel na página. */
  idSufixo?: string;
}

/**
 * Botão "Filtros" + painel recolhível. Badge só aparece com `ativos > 0`.
 * Usa `<details>` nativo (teclado + Esc via UA em alguns browsers; wiring
 * extra em {@link ligarPainelFiltrosRanking} sincroniza `aria-expanded`).
 */
export function htmlPainelFiltrosRanking(
  o: OpcoesPainelFiltrosRanking,
): string {
  const sufixo = o.idSufixo ? `-${esc(o.idSufixo)}` : "";
  const idPainel = `${ID_RM_FILTROS_PAINEL}${sufixo}`;
  const n = Math.max(0, Math.trunc(o.ativos));
  const badge =
    n > 0
      ? `<span class="rm-filtros-badge" aria-label="${n} filtro${n === 1 ? "" : "s"} ativo${n === 1 ? "" : "s"}">${n}</span>`
      : "";
  return (
    `<details class="rm-filtros${n > 0 ? " rm-filtros-ativos" : ""}"` +
    (o.aberto || n > 0 ? " open" : "") +
    ` id="${idPainel}">` +
    `<summary class="rm-filtros-botao" id="${ID_RM_FILTROS_BOTAO}${sufixo}">` +
    `<span class="rm-filtros-rotulo">Filtros</span>${badge}` +
    `</summary>` +
    `<div class="rm-filtros-corpo">${o.corpo}</div>` +
    `</details>`
  );
}

export interface OpcoesMaisAcoesRanking {
  /** Itens já renderizados (botões/links) dentro do menu. */
  itensHtml: string;
  /** Sufixo de id. */
  idSufixo?: string;
}

/**
 * Menu "Mais ações": trigger + painel `hidden` (fecha com Esc / clique fora
 * via {@link ligarMaisAcoesRanking}).
 */
export function htmlMaisAcoesRanking(o: OpcoesMaisAcoesRanking): string {
  const sufixo = o.idSufixo ? `-${esc(o.idSufixo)}` : "";
  const idBotao = `${ID_RM_MAIS_ACOES_BOTAO}${sufixo}`;
  const idMenu = `${ID_RM_MAIS_ACOES_MENU}${sufixo}`;
  if (!o.itensHtml.trim()) return "";
  return (
    `<div class="rm-mais-acoes">` +
    `<button type="button" class="rm-mais-acoes-botao" id="${idBotao}"` +
    ` aria-haspopup="true" aria-expanded="false" aria-controls="${idMenu}">` +
    `Mais ações <span class="rm-mais-acoes-seta" aria-hidden="true">▾</span>` +
    `</button>` +
    `<div class="rm-mais-acoes-menu" id="${idMenu}" role="group"` +
    ` aria-label="Mais ações" hidden>` +
    o.itensHtml +
    `</div></div>`
  );
}

/** Barra principal: abas + busca + filtros (uma linha no desktop). */
export function htmlBarraRanking(opcoes: {
  abasHtml: string;
  buscaHtml: string;
  filtrosHtml: string;
}): string {
  return (
    `<div class="${CLASSE_BARRA_RANKING_MODERNO}">` +
    opcoes.abasHtml +
    `<div class="rm-barra-direita">` +
    opcoes.buscaHtml +
    opcoes.filtrosHtml +
    `</div></div>`
  );
}

/** Cabeçalho enxuto: voltar + mais ações | título | subtítulo. */
export function htmlTopoRanking(opcoes: {
  titulo: string;
  subtitulo?: string;
  voltarExtraHtml?: string;
  maisAcoesHtml: string;
  classCabecalho?: string;
}): string {
  const sub = opcoes.subtitulo
    ? `<p class="municipio-sub">${opcoes.subtitulo}</p>`
    : "";
  const cls = opcoes.classCabecalho
    ? `municipio-cabecalho ${opcoes.classCabecalho}`
    : "municipio-cabecalho";
  return (
    `<div class="${CLASSE_CHROME_RANKING_MODERNO}">` +
    `<div class="rm-chrome-topo">` +
    htmlVoltarRanking(opcoes.voltarExtraHtml ?? "") +
    opcoes.maisAcoesHtml +
    `</div>` +
    `<header class="${esc(cls)}">` +
    `<h2 class="municipio-titulo">${opcoes.titulo}</h2>` +
    sub +
    `</header></div>`
  );
}

export interface ControleMaisAcoesRanking {
  aberto(): boolean;
  abrir(): void;
  fechar(): void;
  alternar(): void;
}

/**
 * Liga o menu Mais ações: clique alterna, Esc fecha, Tab/clique fora fecha.
 * Espelha o contrato de `ligarNavExplorar`.
 */
export function ligarMaisAcoesRanking(opcoes: {
  botao: HTMLElement;
  menu: HTMLElement;
  doc?: Document;
}): ControleMaisAcoesRanking {
  const { botao, menu } = opcoes;
  const doc =
    opcoes.doc ??
    (typeof document !== "undefined"
      ? document
      : (null as unknown as Document));

  const itens = (): HTMLElement[] =>
    Array.from(
      menu.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
    );

  const sincronizar = (aberto: boolean) => {
    botao.setAttribute("aria-expanded", aberto ? "true" : "false");
    menu.hidden = !aberto;
  };

  const aberto = () => botao.getAttribute("aria-expanded") === "true";

  const abrir = () => sincronizar(true);
  const fechar = () => {
    if (!aberto()) return;
    sincronizar(false);
  };
  const alternar = () => (aberto() ? fechar() : abrir());

  sincronizar(false);

  botao.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    alternar();
  });

  botao.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown" || ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (!aberto()) abrir();
      itens()[0]?.focus();
      return;
    }
    if (ev.key === "Escape") {
      ev.preventDefault();
      fechar();
    }
  });

  menu.addEventListener("keydown", (ev) => {
    const lista = itens();
    if (!lista.length) return;
    const atual = doc.activeElement as HTMLElement | null;
    const idx = atual ? lista.indexOf(atual) : -1;
    if (ev.key === "Escape") {
      ev.preventDefault();
      fechar();
      botao.focus();
      return;
    }
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      lista[(idx + 1) % lista.length]?.focus();
      return;
    }
    if (ev.key === "ArrowUp") {
      ev.preventDefault();
      lista[(idx <= 0 ? lista.length : idx) - 1]?.focus();
      return;
    }
    if (ev.key === "Home") {
      ev.preventDefault();
      lista[0]?.focus();
      return;
    }
    if (ev.key === "End") {
      ev.preventDefault();
      lista[lista.length - 1]?.focus();
    }
  });

  if (doc) {
    doc.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && aberto()) {
        ev.preventDefault();
        fechar();
        botao.focus();
      }
    });
    doc.addEventListener("click", (ev) => {
      if (!aberto()) return;
      const alvo = ev.target as Node | null;
      if (!alvo) return;
      if (botao.contains(alvo) || menu.contains(alvo)) return;
      fechar();
    });
  }

  return { aberto, abrir, fechar, alternar };
}

/** Liga todos os menus `.rm-mais-acoes` dentro de `raiz`. */
export function ligarMaisAcoesNaPagina(raiz: ParentNode): void {
  for (const wrap of raiz.querySelectorAll<HTMLElement>(".rm-mais-acoes")) {
    const botao = wrap.querySelector<HTMLElement>(".rm-mais-acoes-botao");
    const menu = wrap.querySelector<HTMLElement>(".rm-mais-acoes-menu");
    if (!botao || !menu) continue;
    ligarMaisAcoesRanking({ botao, menu });
  }
}
