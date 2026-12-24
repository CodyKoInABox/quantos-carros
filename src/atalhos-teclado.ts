/**
 * Janela de ajuda dos atalhos de teclado (dialog nativo com a lista de teclas).
 * Carregada sob demanda por atalhos.ts / acessibilidade.ts na primeira vez que
 * o usuário abre a ajuda ("?" ou botão "Atalhos"), fora do chunk inicial.
 */

import "./atalhos-teclado.css";
import "./atalhos-moderno.css";
import "./atalhos-ux-moderno.css";
import "./atalhos-modal-moderno.css";

const ID_TITULO_AJUDA = "atalhos-ajuda-titulo";

/** Linha da ajuda: teclas (cada uma vira um <kbd>) e descrição. */
export type LinhaAjudaAtalhos = {
  teclas: readonly string[];
  texto: string;
};

/** Grupo enxuto da ajuda (título + linhas). */
export type GrupoAjudaAtalhos = {
  id: string;
  titulo: string;
  linhas: readonly LinhaAjudaAtalhos[];
};

/** Agrupamento enxuto exibido no modal `?`. */
export const GRUPOS_AJUDA: ReadonlyArray<GrupoAjudaAtalhos> = [
  {
    id: "busca",
    titulo: "Busca e ajuda",
    linhas: [
      { teclas: ["Ctrl", "K"], texto: "Abrir a busca global (⌘K no Mac)" },
      { teclas: ["/"], texto: "Abrir a busca global" },
      {
        teclas: ["f"],
        texto: "Focar filtro da página ou dos presets do mapa",
      },
      { teclas: ["Esc"], texto: "Fechar modais, menus, busca ou painéis" },
      { teclas: ["?"], texto: "Abrir ou fechar esta ajuda" },
    ],
  },
  {
    id: "mapa",
    titulo: "Mapa e gráficos",
    linhas: [
      { teclas: ["←", "→"], texto: "Navegar pontos nos gráficos interativos" },
      { teclas: ["a"], texto: "Cidade aleatória no mapa" },
      { teclas: ["+", "="], texto: "Aproximar o mapa" },
      { teclas: ["-"], texto: "Afastar o mapa" },
      { teclas: ["0"], texto: "Centralizar no Brasil" },
    ],
  },
  {
    id: "acoes",
    titulo: "Ações rápidas",
    linhas: [
      { teclas: ["t"], texto: "Alternar tema claro/escuro" },
      { teclas: ["l"], texto: "Copiar link da página" },
      {
        teclas: ["r"],
        texto: "Copiar resumo da página ou cidade selecionada",
      },
      { teclas: ["c"], texto: "Baixar CSV da visão atual" },
      { teclas: ["p"], texto: "Baixar cartão PNG da visão atual" },
      { teclas: ["i"], texto: "Inverter ordem no comparador" },
      {
        teclas: ["s"],
        texto: "Sortear duelo no comparador ou preset no mapa",
      },
      {
        teclas: ["m"],
        // Espelha ROTULO_IGNORAR_SEM_MODELO (dados-mm) — sem import de valor
        // para manter o chunk da ajuda leve (bundle-inicial).
        texto: 'Alternar Ignorar "Sem modelo informado"',
      },
      { teclas: ["v"], texto: "Favoritar ou desfavoritar a cidade atual" },
    ],
  },
  {
    id: "ir",
    titulo: "Ir para",
    linhas: [
      { teclas: ["g", "m"], texto: "Ir para o Mapa" },
      { teclas: ["g", "b"], texto: "Ir para o Brasil" },
      { teclas: ["g", "r"], texto: "Ir para Rankings" },
      { teclas: ["g", "u"], texto: "Ir para Ranking de municípios" },
      { teclas: ["g", "e"], texto: "Ir para Ranking de estados" },
      { teclas: ["g", "c"], texto: "Ir para o Comparador" },
      { teclas: ["g", "d"], texto: "Ir para Destaques" },
      { teclas: ["g", "x"], texto: "Ir para Exclusivos" },
      { teclas: ["g", "p"], texto: "Ir para Pesquisa" },
      { teclas: ["g", "s"], texto: "Ir para Sobre" },
    ],
  },
];

/** Seletores de elementos focáveis dentro do dialog (focus-trap). */
export const SELETOR_FOCAVEL_AJUDA =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Lista plana de linhas (compatibilidade / testes). */
export const LINHAS_AJUDA: ReadonlyArray<LinhaAjudaAtalhos> =
  GRUPOS_AJUDA.flatMap((g) => g.linhas);

function escaparKbd(t: string): string {
  return t === "<" ? "&lt;" : t;
}

function markupLinha(l: LinhaAjudaAtalhos): string {
  const kbd = l.teclas.map((t) => `<kbd>${escaparKbd(t)}</kbd>`).join(" ");
  return (
    `<li><span class="atalhos-ajuda-teclas">${kbd}</span>` +
    `<span class="atalhos-ajuda-desc">${l.texto}</span></li>`
  );
}

function markupGrupo(g: GrupoAjudaAtalhos): string {
  const idTitulo = `atalhos-ajuda-grupo-${g.id}`;
  const itens = g.linhas.map(markupLinha).join("");
  return (
    `<section class="atalhos-ajuda-grupo" aria-labelledby="${idTitulo}">` +
    `<h3 id="${idTitulo}" class="atalhos-ajuda-grupo-titulo">${g.titulo}</h3>` +
    `<ul class="atalhos-ajuda-lista">${itens}</ul>` +
    `</section>`
  );
}

/** Markup da janela de atalhos (dialog nativo + grupos com <kbd>). */
export function markupAjudaAtalhos(): string {
  const grupos = GRUPOS_AJUDA.map(markupGrupo).join("");
  return (
    `<dialog class="atalhos-ajuda atalhos-ajuda-moderna atalhos-ajuda-ux atalhos-ajuda-modal" role="dialog" aria-modal="true"` +
    ` aria-labelledby="${ID_TITULO_AJUDA}" closedby="any">` +
    `<div class="atalhos-ajuda-caixa">` +
    `<div class="atalhos-ajuda-cabecalho">` +
    `<div class="atalhos-ajuda-titulo-bloco">` +
    `<h2 id="${ID_TITULO_AJUDA}">Atalhos de teclado</h2>` +
    `<p class="atalhos-ajuda-lead">Teclas rápidas do site. Esc ou clique fora fecha.</p>` +
    `</div>` +
    `<button type="button" class="atalhos-ajuda-fechar" aria-label="Fechar" data-atalhos-fechar>×</button>` +
    `</div>` +
    `<div class="atalhos-ajuda-corpo">${grupos}</div>` +
    `</div></dialog>`
  );
}

export interface DialogoAjuda extends HTMLElement {
  open: boolean;
  showModal(): void;
  close(): void;
}

export interface ControleAjudaAtalhos {
  aberta(): boolean;
  abrir(): void;
  fechar(): void;
}

/**
 * Elementos focáveis visíveis dentro de `raiz` (para o focus-trap do modal).
 * Filtra `[hidden]` e `disabled`; ignora nós fora da árvore.
 */
export function focaveisNoDialog(raiz: ParentNode): HTMLElement[] {
  const nos = raiz.querySelectorAll?.<HTMLElement>(SELETOR_FOCAVEL_AJUDA);
  if (!nos) return [];
  const out: HTMLElement[] = [];
  for (const el of nos) {
    if ((el as HTMLButtonElement).disabled) continue;
    if (typeof el.closest === "function" && el.closest("[hidden]")) continue;
    out.push(el);
  }
  return out;
}

/**
 * Mantém o Tab/Shift+Tab dentro do dialog. Devolve `true` se tratou
 * (chame `preventDefault`). Sem focáveis, engole o Tab para não escapar.
 */
export function prenderFocoNoTab(
  ev: { key: string; shiftKey?: boolean; defaultPrevented?: boolean },
  dialog: { contains?(el: Node | null): boolean },
  ativo: Element | null | undefined,
  focaveis: readonly HTMLElement[],
): boolean {
  if (ev.key !== "Tab" || ev.defaultPrevented) return false;
  if (!focaveis.length) return true;
  const primeiro = focaveis[0]!;
  const ultimo = focaveis[focaveis.length - 1]!;
  const dentro =
    !!ativo &&
    (typeof dialog.contains === "function"
      ? dialog.contains(ativo)
      : focaveis.includes(ativo as HTMLElement));

  if (ev.shiftKey) {
    if (!dentro || ativo === primeiro) {
      ultimo.focus();
      return true;
    }
    return false;
  }
  if (!dentro || ativo === ultimo) {
    primeiro.focus();
    return true;
  }
  return false;
}

/**
 * Monta (ou reaproveita) o dialog de ajuda em `raiz` e liga o botão ×, o
 * fechamento ao clicar fora, o focus-trap e a restauração do foco. `aoAbrir`
 * é chamado antes de abrir (ex.: limpar o acorde "g"). Null se o dialog não
 * puder ser criado.
 */
export function criarAjudaAtalhos(
  doc: Document,
  raiz: HTMLElement,
  aoAbrir?: () => void,
): ControleAjudaAtalhos | null {
  let dialog = raiz.querySelector<DialogoAjuda>("dialog.atalhos-ajuda");
  if (!dialog) {
    const wrap = doc.createElement("div");
    wrap.innerHTML = markupAjudaAtalhos();
    dialog = wrap.querySelector("dialog") as DialogoAjuda | null;
    if (dialog) raiz.appendChild(dialog);
  }
  if (!dialog) return null;
  const d = dialog;

  // Fallback de light-dismiss onde closedby ainda não existe (ex.: Safari).
  const temClosedBy =
    typeof HTMLDialogElement !== "undefined" &&
    "closedBy" in HTMLDialogElement.prototype;
  if (!temClosedBy) {
    const fora = (e: MouseEvent, r: DOMRect) =>
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom;
    let pressionouFora = false;
    d.addEventListener("pointerdown", (e) => {
      pressionouFora = fora(e as PointerEvent, d.getBoundingClientRect());
    });
    d.addEventListener("pointerup", (e) => {
      if (pressionouFora && fora(e as PointerEvent, d.getBoundingClientRect()))
        d.close();
    });
  }

  let focoAnterior: HTMLElement | null = null;

  const abrir = () => {
    if (d.open) return;
    aoAbrir?.();
    const ativo = doc.activeElement as HTMLElement | null;
    // Duck-type: evita `instanceof HTMLElement` (inexistente no ambiente dos testes).
    focoAnterior =
      ativo &&
      ativo !== doc.body &&
      typeof (ativo as HTMLElement).focus === "function"
        ? ativo
        : null;
    d.showModal();
    const fechar = d.querySelector<HTMLElement>("[data-atalhos-fechar]");
    fechar?.focus();
  };

  const fechar = () => {
    if (!d.open) return;
    d.close();
  };

  d.addEventListener("close", () => {
    const restaurar = focoAnterior;
    focoAnterior = null;
    if (restaurar && typeof restaurar.focus === "function") {
      try {
        restaurar.focus();
      } catch {
        /* elemento pode ter sumido */
      }
    }
  });

  d.querySelector("[data-atalhos-fechar]")?.addEventListener("click", () =>
    fechar(),
  );

  // Focus-trap: reforço ao trap nativo do <dialog> (útil em mocks / Safari antigo).
  d.addEventListener("keydown", (ev) => {
    if (!d.open) return;
    const tecla = ev as KeyboardEvent;
    if (tecla.key !== "Tab") return;
    const focaveis = focaveisNoDialog(d);
    if (prenderFocoNoTab(tecla, d, doc.activeElement, focaveis)) {
      tecla.preventDefault();
    }
  });

  return { aberta: () => !!d.open, abrir, fechar };
}
