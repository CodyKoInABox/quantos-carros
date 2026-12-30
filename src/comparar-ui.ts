/**
 * UI compartilhada do redesign de `#/comparar` (municípios) e
 * `#/comparar/modelos` (Duelo): menu "Mais ações", inverter A ↔ B no
 * seletor e seções em `<details>` com abertura automática na impressão.
 */

import "./comparar-ui.css";
import "./comparar-fluxo-ux-moderno.css";
import "./mais-acoes-menu-moderno.css";

import { esc } from "./html";

/** Classe de escopo do CSS unificado dos fluxos de comparação. */
export const CLASSE_CMP_FLUXO_UX = "cmp-fluxo-ux";

let contadorMenus = 0;

/**
 * Botão discreto `⇄` entre os seletores A e B.
 * Só aparece com ≥ 2 itens. Mantém `data-inverter-ordem` para o atalho `i`.
 * `dataAttr` é o atributo de dados sem valor (ex.: `data-cmp-inverter-ordem-mun`).
 */
export function botaoInverterSelecao(
  qtdItens: number,
  dataAttr: string,
  titulo = "Inverter A e B",
): string {
  if (!Number.isFinite(qtdItens) || qtdItens < 2) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="cmp-inverter-selecao" ${attr} data-inverter-ordem ` +
    `title="${esc(titulo)}" aria-label="Inverter seleção">⇄</button>`
  );
}

/**
 * Insere o botão de inverter logo após o primeiro item da lista de fichas
 * (entre A e B). Sem botão, devolve as fichas intactas.
 */
export function fichasComInverterEntre(
  fichasHtml: readonly string[],
  botaoHtml: string,
): string {
  if (!fichasHtml.length) return "";
  const botao = botaoHtml.trim();
  if (!botao || fichasHtml.length < 2) return fichasHtml.join("");
  return (
    fichasHtml[0]! +
    `<li class="cmp-inverter-item">${botao}</li>` +
    fichasHtml.slice(1).join("")
  );
}

export type ItemMaisAcoes = {
  /** HTML do controle (botão/link já montado). */
  html: string;
  /** Rótulo curto para o item do menu (opcional; usa o texto do botão). */
  rotulo?: string;
};

/**
 * Menu acessível "Mais ações": usa Popover API quando disponível
 * (Escape + clique fora nativos); fallback com aria-expanded, Escape e
 * clique fora. Devolve o markup do botão + painel.
 */
export function htmlMaisAcoes(
  itens: readonly (string | ItemMaisAcoes)[],
  idBase?: string,
): string {
  const validos = itens
    .map((it) => (typeof it === "string" ? { html: it } : it))
    .filter((it) => it.html.trim().length > 0);
  if (!validos.length) return "";
  contadorMenus += 1;
  const id = (idBase ?? `cmp-mais-acoes-${contadorMenus}`).replace(
    /[^a-zA-Z0-9_-]/g,
    "",
  );
  const painelId = `${id}-painel`;
  const lista = validos
    .map((it) => {
      const corpo = normalizarItemMenu(it.html);
      return `<li class="cmp-mais-acoes-item" role="none">${corpo}</li>`;
    })
    .join("");
  return (
    `<div class="cmp-mais-acoes ${CLASSE_CMP_FLUXO_UX}" data-cmp-mais-acoes>` +
    `<button type="button" class="cmp-mais-acoes-gatilho" ` +
    `id="${esc(id)}" data-cmp-mais-acoes-gatilho ` +
    `aria-haspopup="menu" aria-expanded="false" aria-controls="${esc(painelId)}" ` +
    `popovertarget="${esc(painelId)}" popovertargetaction="toggle">` +
    `Mais ações` +
    `<span class="cmp-mais-acoes-seta" aria-hidden="true"></span>` +
    `</button>` +
    `<div id="${esc(painelId)}" class="cmp-mais-acoes-painel" popover="auto" ` +
    `role="menu" aria-labelledby="${esc(id)}" data-cmp-mais-acoes-painel>` +
    `<ul class="cmp-mais-acoes-lista">${lista}</ul>` +
    `</div></div>`
  );
}

/**
 * Envolve o HTML do controle num wrapper de item de menu.
 * Controles compostos (ex.: `copiar-link-area`) ficam intactos por dentro.
 */
function normalizarItemMenu(html: string): string {
  return (
    `<div class="cmp-mais-acoes-acao" role="menuitem">` + html.trim() + `</div>`
  );
}

/**
 * Barra de topo enxuta: voltar + menu Mais ações (e ações primárias opcionais).
 */
export function htmlTopoComparar(opcoes: {
  hrefVoltar: string;
  maisAcoes: string;
  acoesPrimarias?: string;
}): string {
  return (
    `<div class="cmp-topo ${CLASSE_CMP_FLUXO_UX}">` +
    `<p class="cmp-voltar cmp-voltar-enxuto">` +
    `<a href="${esc(opcoes.hrefVoltar)}" data-voltar>← Voltar ao mapa</a>` +
    `</p>` +
    `<div class="cmp-topo-acoes">` +
    (opcoes.acoesPrimarias ?? "") +
    opcoes.maisAcoes +
    `</div></div>`
  );
}

/**
 * Envolve conteúdo secundário em `<details>` estilizado.
 * `aberto` só para casos excepcionais (padrão: fechado).
 */
export function envolverDetalheComparar(
  titulo: string,
  corpoHtml: string,
  opcoes: { aberto?: boolean; classe?: string; id?: string } = {},
): string {
  const aberto = opcoes.aberto ? " open" : "";
  const classe = ["cmp-detalhe", CLASSE_CMP_FLUXO_UX, opcoes.classe]
    .filter(Boolean)
    .join(" ");
  const idAttr = opcoes.id ? ` id="${esc(opcoes.id)}"` : "";
  return (
    `<details class="${esc(classe)}"${idAttr}${aberto} data-cmp-detalhe>` +
    `<summary class="cmp-detalhe-resumo">` +
    `<span class="cmp-detalhe-titulo">${esc(titulo)}</span>` +
    `</summary>` +
    `<div class="cmp-detalhe-corpo">${corpoHtml}</div>` +
    `</details>`
  );
}

/** Classe do `<details>` de ações/sugestões secundárias no topo. */
export const CLASSE_CMP_TOPO_MAIS = "cmp-topo-mais";

/** Summary padrão do bloco secundário do topo. */
export const SUMARIO_CMP_TOPO_MAIS = "Mais ações";

/** Summary quando o bloco também traz sugestões/atalhos. */
export const SUMARIO_CMP_TOPO_MAIS_SUGESTOES = "Mais ações e sugestões";

/**
 * Divulgação progressiva do chrome secundário no topo das páginas de
 * comparação: copiar link/PNG/CSV, sortear, atalhos e (opcionalmente)
 * sugestões de pares. Fechado por padrão — abre sob demanda.
 * Sem `data-cmp-detalhe` (não forçar abertura na impressão; some no print).
 */
export function htmlAcoesSecundariasTopoComparar(
  itensHtml: readonly string[],
  opcoes: {
    aberto?: boolean;
    sumario?: string;
    sugestoesHtml?: string;
  } = {},
): string {
  const itens = itensHtml.map((s) => s.trim()).filter(Boolean);
  const sugestoes = (opcoes.sugestoesHtml ?? "").trim();
  if (!itens.length && !sugestoes) return "";
  const sumario =
    opcoes.sumario ??
    (sugestoes && itens.length
      ? SUMARIO_CMP_TOPO_MAIS_SUGESTOES
      : sugestoes
        ? "Sugestões e atalhos"
        : SUMARIO_CMP_TOPO_MAIS);
  const aberto = opcoes.aberto ? " open" : "";
  const acoes = itens.length
    ? `<div class="cmp-topo-mais-acoes" role="group" aria-label="${esc(SUMARIO_CMP_TOPO_MAIS)}">` +
      itens.join("") +
      `</div>`
    : "";
  return (
    `<details class="${CLASSE_CMP_TOPO_MAIS} ${CLASSE_CMP_FLUXO_UX}"${aberto} data-cmp-topo-mais>` +
    `<summary class="cmp-topo-mais-resumo">${esc(sumario)}</summary>` +
    `<div class="cmp-topo-mais-corpo">${acoes}${sugestoes}</div>` +
    `</details>`
  );
}

/**
 * Skeleton / conteúdo assíncrono já dentro de um `<details>`.
 * O seletor interno (ex. `.cmp-evolucao`) continua sendo o alvo do fill.
 */
export function htmlDetalheAssincrono(
  titulo: string,
  seletorClasse: string,
  skeletonHtml: string,
): string {
  const classe = seletorClasse.replace(/^\./, "");
  return envolverDetalheComparar(
    titulo,
    `<div class="${esc(classe)}" aria-busy="true">${skeletonHtml}</div>`,
  );
}

const estadosAbertos = new WeakMap<
  HTMLElement,
  Map<HTMLDetailsElement, boolean>
>();

/**
 * Abre todos os `[data-cmp-detalhe]` no `beforeprint` e restaura no
 * `afterprint`. Idempotente por raiz.
 */
export function ligarDetalhesImpressao(raiz: HTMLElement): void {
  if (typeof window === "undefined" || !raiz?.querySelectorAll) return;
  const ds = raiz.dataset as DOMStringMap | undefined;
  if (!ds || ds.cmpDetalhePrint === "1") return;
  ds.cmpDetalhePrint = "1";

  const aoAntes = () => {
    const mapa = new Map<HTMLDetailsElement, boolean>();
    raiz
      .querySelectorAll<HTMLDetailsElement>("[data-cmp-detalhe]")
      .forEach((d) => {
        mapa.set(d, d.open);
        d.open = true;
      });
    estadosAbertos.set(raiz, mapa);
  };
  const aoDepois = () => {
    const mapa = estadosAbertos.get(raiz);
    if (!mapa) return;
    for (const [d, estava] of mapa) {
      if (d.isConnected) d.open = estava;
    }
    estadosAbertos.delete(raiz);
  };
  if (typeof window.addEventListener !== "function") return;
  window.addEventListener("beforeprint", aoAntes);
  window.addEventListener("afterprint", aoDepois);
}

/**
 * Liga o menu "Mais ações": sincroniza aria-expanded com o popover;
 * fallback sem Popover API (Escape + clique fora + toggle).
 */
export function ligarMaisAcoes(raiz: ParentNode): void {
  if (!raiz?.querySelectorAll) return;
  raiz
    .querySelectorAll<HTMLElement>("[data-cmp-mais-acoes]")
    .forEach((wrap) => {
      if (wrap.dataset.cmpMaisAcoesLigado === "1") return;
      wrap.dataset.cmpMaisAcoesLigado = "1";
      const gatilho = wrap.querySelector<HTMLButtonElement>(
        "[data-cmp-mais-acoes-gatilho]",
      );
      const painel = wrap.querySelector<HTMLElement>(
        "[data-cmp-mais-acoes-painel]",
      );
      if (!gatilho || !painel) return;

      const temPopover = typeof painel.showPopover === "function";
      const sincronizar = (aberto: boolean) => {
        gatilho.setAttribute("aria-expanded", aberto ? "true" : "false");
        wrap.classList.toggle("cmp-mais-acoes-aberto", aberto);
      };

      if (temPopover) {
        const posicionar = () => {
          // Sem CSS anchor: coloca o painel sob o gatilho, alinhado à direita.
          const r = gatilho.getBoundingClientRect();
          const largura = Math.max(painel.offsetWidth || 216, 216);
          const left = Math.min(
            Math.max(8, r.right - largura),
            window.innerWidth - largura - 8,
          );
          painel.style.position = "fixed";
          painel.style.margin = "0";
          painel.style.top = `${Math.round(r.bottom + 6)}px`;
          painel.style.left = `${Math.round(left)}px`;
          painel.style.right = "auto";
        };
        painel.addEventListener("toggle", (ev) => {
          const te = ev as ToggleEvent;
          const aberto = te.newState === "open";
          sincronizar(aberto);
          if (aberto) posicionar();
        });
        // Fecha o menu após acionar um item (o popover já faz light-dismiss).
        painel.addEventListener("click", (ev) => {
          const alvo = ev.target as Element | null;
          if (alvo?.closest?.("button, a")) {
            try {
              painel.hidePopover();
            } catch {
              /* ignore */
            }
          }
        });
        return;
      }

      // Fallback sem Popover API.
      gatilho.removeAttribute("popovertarget");
      painel.removeAttribute("popover");
      painel.hidden = true;

      const fechar = () => {
        painel.hidden = true;
        sincronizar(false);
      };
      const abrir = () => {
        painel.hidden = false;
        sincronizar(true);
      };
      const alternar = () => (painel.hidden ? abrir() : fechar());

      gatilho.addEventListener("click", (ev) => {
        ev.preventDefault();
        alternar();
      });
      painel.addEventListener("click", (ev) => {
        const alvo = ev.target as Element | null;
        if (alvo?.closest?.('[role="menuitem"], button, a')) fechar();
      });
      document.addEventListener("click", (ev) => {
        if (painel.hidden) return;
        const t = ev.target as Node | null;
        if (t && !wrap.contains(t)) fechar();
      });
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && !painel.hidden) {
          fechar();
          gatilho.focus();
        }
      });
    });
}
