/**
 * Chrome das páginas `#/marca/:slug` e `#/modelo/:slug`:
 * hero enxuto, KPIs, menu "Mais ações" e painéis com divulgação progressiva.
 * Estilos isolados em `mm-detalhe-ui.css` + polimento em
 * `mm-podio-moderno.css` / `mm-detalhe-moderno.css` /
 * `marca-modelo-detalhe-moderno.css` (via `pagina-mm.ts`).
 */

import "./mm-detalhe-ui.css";
import "./mm-podio-moderno.css";
import "./mm-detalhe-moderno.css";

import { hashCompararMM } from "./comparar-mm-rotas";
import { eModeloSemInformacao } from "./dados-mm";
import { HASH_DUELO } from "./duelo-sugestoes";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";

/** Id estável do popover "Mais ações" nas fichas de marca/modelo. */
export const ID_MAIS_ACOES_MM = "mm-mais-acoes-menu";

/**
 * Mínimo de itens para o filtro rápido enxuto nas listas internas
 * (modelos da marca / cidades do modelo). Equivale a “mais de 8”.
 */
export const MIN_ITENS_FILTRO_RAPIDO_MM = 9;

/** Exibe filtro rápido quando a lista tem itens suficientes (> 8). */
export function temFiltroRapidoMm(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_ITENS_FILTRO_RAPIDO_MM;
}

/**
 * Modelo de maior frota elegível para Duelo — nunca
 * `"Sem modelo informado"`.
 */
export function modeloTopoElegivelDueloMm(
  modelos: readonly { slug: string; nome: string; total: number }[],
): { slug: string; nome: string; total: number } | null {
  const elegiveis = modelos
    .filter((m) => {
      const slug = m.slug.trim();
      if (!slug) return false;
      return !eModeloSemInformacao({ nome: m.nome, slug });
    })
    .sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug, "pt-BR"));
  return elegiveis[0] ?? null;
}

/**
 * Atalho discreto `"Duelar"` para o menu Mais ações.
 * Abre o Duelo real (`#/comparar/modelos?itens=marca/modelo`), excluindo
 * `"Sem modelo informado"`. String vazia se inválido.
 */
export function htmlAtalhoDuelarMaisAcoesMm(opts: {
  marcaSlug: string;
  modeloSlug: string;
  /** Nome só para rejeitar Sem modelo informado / aria. */
  modeloNome?: string;
}): string {
  const marca = opts.marcaSlug.trim().toLowerCase();
  const modelo = opts.modeloSlug.trim().toLowerCase();
  if (!marca || !modelo) return "";
  if (
    eModeloSemInformacao({
      nome: opts.modeloNome ?? "",
      slug: modelo,
    })
  ) {
    return "";
  }
  const href = hashCompararMM("modelos", [`${marca}/${modelo}`]);
  if (!href.startsWith(HASH_DUELO)) return "";
  if (!href.includes("itens=")) return "";
  if (href.toLowerCase().includes("sem-modelo")) return "";
  return (
    `<a class="copiar-link" href="${esc(href)}" data-mm-duelar ` +
    `title="Abrir o Duelo com este modelo pré-selecionado" ` +
    `aria-label="Duelar no Duelo de Modelos">Duelar</a>`
  );
}

/** Empacota um atalho como item do menu Mais ações. */
export function itemMaisAcoesMm(html: string): string {
  const t = html.trim();
  return t ? `<div class="mm-mais-acoes-item">${t}</div>` : "";
}

/** Classe extra nos controles reutilizados dentro do menu Mais ações. */
export function comClasseMaisAcoesMm(html: string): string {
  return html
    .replace(/class="copiar-link"/g, 'class="copiar-link mm-mais-acoes-ctrl"')
    .replace(/class="copiar-link /g, 'class="copiar-link mm-mais-acoes-ctrl ');
}

/**
 * Menu overflow. Popover API (Esc + clique fora nativos);
 * ver {@link ligarMaisAcoesMm} para fallback e aria.
 */
export function htmlMaisAcoesMm(itens: readonly string[]): string {
  const corpo = itens.map(itemMaisAcoesMm).filter(Boolean).join("");
  if (!corpo) return "";
  return (
    `<div class="mm-mais-acoes">` +
    `<button type="button" class="mun-acao mm-mais-acoes-btn" ` +
    `popovertarget="${ID_MAIS_ACOES_MM}" aria-expanded="false" ` +
    `aria-haspopup="true" aria-controls="${ID_MAIS_ACOES_MM}" ` +
    `data-mm-mais-acoes-btn>Mais ações</button>` +
    `<div id="${ID_MAIS_ACOES_MM}" popover="auto" class="mm-mais-acoes-menu" ` +
    `data-mm-mais-acoes role="group" aria-label="Mais ações">` +
    corpo +
    `</div></div>`
  );
}

/**
 * Liga o menu Mais ações: `aria-expanded`, posicionamento sem anchor, e
 * fallback sem Popover API (toggle + Escape + clique fora).
 */
export function ligarMaisAcoesMm(container: HTMLElement): void {
  const btn = container.querySelector<HTMLButtonElement>(
    "[data-mm-mais-acoes-btn]",
  );
  const menu = container.querySelector<HTMLElement>("[data-mm-mais-acoes]");
  if (!btn || !menu) return;
  if (btn.dataset.mmMaisLigado === "1") return;
  btn.dataset.mmMaisLigado = "1";

  const sincronizarAria = (aberto: boolean) => {
    btn.setAttribute("aria-expanded", aberto ? "true" : "false");
  };

  const posicionarPertoDoBotao = () => {
    // Com CSS Anchor Positioning o UA posiciona; senão, fixamos perto do botão.
    if (
      typeof CSS !== "undefined" &&
      typeof CSS.supports === "function" &&
      CSS.supports("anchor-name", "--mm-mais")
    ) {
      return;
    }
    const r = btn.getBoundingClientRect();
    const mw = menu.offsetWidth || 220;
    const mh = menu.offsetHeight || 160;
    const top = Math.min(r.bottom + 6, window.innerHeight - mh - 8);
    // Alinha à direita do botão quando cabe; senão encosta na margem.
    const leftIdeal = r.right - mw;
    const left = Math.min(Math.max(8, leftIdeal), window.innerWidth - mw - 8);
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

/**
 * Seletores dos `<details>` que participam do acordeão (um aberto por vez)
 * nas fichas de marca/modelo — evita empilhar listas longas abertas.
 */
export const SELETORES_PAINEIS_ACORDEAO_MM =
  "details.mm-painel, details.mm-bloco-recolhivel, details.lista-completa, details.mm-geo-mais, details.mm-modelo-regioes-mais";

/**
 * Divulgação progressiva em acordeão: ao abrir um painel, fecha os demais
 * no mesmo container. Ignora o ciclo de impressão (`data-mm-imprimindo`).
 */
export function ligarPaineisAcordeaoMm(container: HTMLElement): void {
  if (container.dataset.mmAcordeaoLigado === "1") return;
  container.dataset.mmAcordeaoLigado = "1";

  const emImpressao = () =>
    container.dataset.mmImprimindo === "1" ||
    (typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("print").matches);

  for (const det of container.querySelectorAll<HTMLDetailsElement>(
    SELETORES_PAINEIS_ACORDEAO_MM,
  )) {
    det.addEventListener("toggle", () => {
      if (!det.open || emImpressao()) return;
      for (const outro of container.querySelectorAll<HTMLDetailsElement>(
        SELETORES_PAINEIS_ACORDEAO_MM,
      )) {
        // Não fecha ancestrais nem descendentes: «Ver todas» (lista-completa)
        // vive dentro do painel «Cidades com mais» — fechar o pai ao abrir o
        // filho destruía o input de busca e o foco ao digitar ?q=.
        if (
          outro !== det &&
          outro.open &&
          !outro.contains(det) &&
          !det.contains(outro)
        ) {
          outro.open = false;
        }
      }
    });
  }
}

/**
 * Na impressão, abre os painéis `<details>` (e blocos recolhíveis) para o
 * conteúdo útil sair no papel. Também liga o acordeão de divulgação
 * progressiva (desligado durante o print).
 */
export function ligarPaineisImpressaoMm(container: HTMLElement): void {
  ligarPaineisAcordeaoMm(container);

  const abrir = () => {
    container.dataset.mmImprimindo = "1";
    for (const el of container.querySelectorAll<HTMLDetailsElement>(
      "details.mm-painel, details.mm-bloco-recolhivel, details.lista-completa, details.mm-geo-mais, details.mm-modelo-regioes-mais",
    )) {
      el.open = true;
    }
  };
  const liberar = () => {
    delete container.dataset.mmImprimindo;
  };
  const mql = window.matchMedia("print");
  const onChange = () => {
    if (mql.matches) abrir();
    else liberar();
  };
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", onChange);
  } else {
    mql.addListener(onChange);
  }
  window.addEventListener("beforeprint", abrir);
  window.addEventListener("afterprint", liberar);
}

/**
 * Painel com divulgação progressiva (`<details>`). Aberto = conteúdo
 * imediato; fechado = bloco analítico complementar.
 */
export function painelMmDetalhe(
  id: string,
  titulo: string,
  resumo: string,
  corpo: string,
  aberto = false,
): string {
  if (!corpo.trim()) return "";
  return (
    `<details class="mm-painel mm-detalhe-cartao" id="${esc(id)}" data-mm-painel${aberto ? " open" : ""}>` +
    `<summary class="mm-painel-sumario">` +
    `<span class="mm-painel-titulo">${esc(titulo)}</span>` +
    (resumo ? `<span class="mm-painel-resumo">${esc(resumo)}</span>` : "") +
    `</summary>` +
    `<div class="mm-painel-corpo">${corpo}</div>` +
    `</details>`
  );
}

/** Link discreto "← Voltar ao mapa" (sem empilhar ações ao lado). */
export function htmlVoltarMmDetalhe(extraHtml = ""): string {
  const extra = extraHtml.trim()
    ? ` <span class="mm-detalhe-sep" aria-hidden="true">·</span> ${extraHtml}`
    : "";
  return (
    `<p class="mm-detalhe-voltar">` +
    `<a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a>` +
    extra +
    `</p>`
  );
}

/** Item da faixa de KPIs. */
export interface KpiMmDetalhe {
  rotulo: string;
  /** Valor principal (já formatado; pode conter HTML seguro). */
  valor: string;
  /** Texto auxiliar curto (opcional). */
  detalhe?: string;
}

/** Faixa de 3–4 KPIs com `tabular-nums` e pouco texto auxiliar. */
export function htmlKpisMmDetalhe(itens: readonly KpiMmDetalhe[]): string {
  if (!itens.length) return "";
  const cells = itens
    .map((k) => {
      const detalhe = k.detalhe?.trim()
        ? `<span class="mm-kpi-detalhe">${k.detalhe}</span>`
        : "";
      return (
        `<div class="mm-kpi">` +
        `<dt>${esc(k.rotulo)}</dt>` +
        `<dd><span class="mm-kpi-valor">${k.valor}</span>${detalhe}</dd>` +
        `</div>`
      );
    })
    .join("");
  return (
    `<dl class="mm-detalhe-kpis" aria-label="Indicadores">` + cells + `</dl>`
  );
}

export interface OpcoesHeroMmDetalhe {
  /** Título já escapado ou markup seguro (ex.: nome + tag). */
  tituloHtml: string;
  /** Subtítulo (HTML seguro). */
  subtituloHtml: string;
  /** Slot de mídia (foto do modelo / ícone); vazio se não houver. */
  mediaHtml?: string;
  /** Badges / selos abaixo do subtítulo. */
  extrasHtml?: string;
  /** Ações principais (1–2) + menu Mais ações. */
  acoesHtml: string;
}

/** Cabeçalho enxuto: mídia opcional + título + ações. */
export function htmlHeroMmDetalhe(o: OpcoesHeroMmDetalhe): string {
  const media = o.mediaHtml?.trim()
    ? `<div class="mm-detalhe-media">${o.mediaHtml}</div>`
    : "";
  const extras = o.extrasHtml?.trim() ?? "";
  return (
    `<header class="mm-detalhe-hero mm-detalhe-hero-fino">` +
    `<div class="mm-detalhe-hero-corpo">` +
    media +
    `<div class="mm-detalhe-hero-texto">` +
    `<h2 class="mm-detalhe-titulo municipio-titulo">${o.tituloHtml}</h2>` +
    `<p class="mm-detalhe-sub municipio-sub">${o.subtituloHtml}</p>` +
    extras +
    `</div></div>` +
    o.acoesHtml +
    `</header>`
  );
}

/**
 * Barra de ações do hero: principais visíveis + overflow "Mais ações".
 * `principais` já vêm com classes `mun-acao`; `secundarias` vão ao menu.
 */
export function htmlAcoesHeroMmDetalhe(opcoes: {
  principais: readonly string[];
  secundarias: readonly string[];
  ariaLabel?: string;
}): string {
  const principais = opcoes.principais.filter((s) => !!s && s.trim()).join("");
  const secundarias = opcoes.secundarias
    .filter((s) => !!s && s.trim())
    .map(comClasseMaisAcoesMm);
  const label = opcoes.ariaLabel ?? "Ações da ficha";
  return (
    `<div class="mun-acoes-rapidas mm-detalhe-acoes" role="group" aria-label="${esc(label)}">` +
    principais +
    htmlMaisAcoesMm(secundarias) +
    `</div>`
  );
}

/** Seção principal mantida aberta (sem `<details>`). */
export function secaoAbertaMmDetalhe(
  id: string,
  corpo: string,
  classeExtra = "",
): string {
  if (!corpo.trim()) return "";
  const cls = ["mm-secao-aberta", classeExtra.trim()].filter(Boolean).join(" ");
  return `<div class="${esc(cls)}" id="${esc(id)}">${corpo}</div>`;
}
