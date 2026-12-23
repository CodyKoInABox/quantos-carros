/**
 * Janela de ajuda dos atalhos de teclado (dialog nativo com a lista de teclas).
 * Carregada sob demanda por atalhos.ts / acessibilidade.ts na primeira vez que
 * o usuário abre a ajuda ("?" ou botão "Atalhos"), fora do chunk inicial.
 */

import "./atalhos-teclado.css";

const ID_TITULO_AJUDA = "atalhos-ajuda-titulo";

/** Linhas da janela de ajuda: teclas (cada uma vira um <kbd>) e descrição. */
const LINHAS_AJUDA: ReadonlyArray<{
  teclas: readonly string[];
  texto: string;
}> = [
  { teclas: ["Ctrl", "K"], texto: "Abrir a busca global (⌘K no Mac)" },
  { teclas: ["/"], texto: "Abrir a busca global" },
  { teclas: ["f"], texto: "Focar filtro da página ou dos presets do mapa" },
  { teclas: ["Esc"], texto: "Fechar modais, menus, busca ou painéis" },
  { teclas: ["?"], texto: "Abrir ou fechar esta ajuda" },
  { teclas: ["←", "→"], texto: "Navegar pontos nos gráficos interativos" },
  { teclas: ["a"], texto: "Cidade aleatória no mapa" },
  { teclas: ["+", "="], texto: "Aproximar o mapa" },
  { teclas: ["-"], texto: "Afastar o mapa" },
  { teclas: ["0"], texto: "Resetar visão do mapa (Brasil)" },
  { teclas: ["t"], texto: "Alternar tema claro/escuro" },
  { teclas: ["l"], texto: "Copiar link da página" },
  { teclas: ["r"], texto: "Copiar resumo da página ou cidade selecionada" },
  { teclas: ["c"], texto: "Baixar CSV da visão atual" },
  { teclas: ["p"], texto: "Baixar cartão PNG da visão atual" },
  { teclas: ["i"], texto: "Inverter ordem no comparador" },
  { teclas: ["s"], texto: "Sortear duelo no comparador ou preset no mapa" },
  {
    teclas: ["m"],
    texto: 'Alternar Ignorar "Sem modelo informado"',
  },
  { teclas: ["v"], texto: "Favoritar ou desfavoritar a cidade atual" },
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
];

/** Markup da janela de atalhos (dialog nativo + lista com <kbd>). */
export function markupAjudaAtalhos(): string {
  const itens = LINHAS_AJUDA.map((l) => {
    const kbd = l.teclas
      .map((t) => `<kbd>${t === "<" ? "&lt;" : t}</kbd>`)
      .join(" ");
    return `<li><span class="atalhos-ajuda-teclas">${kbd}</span><span class="atalhos-ajuda-desc">${l.texto}</span></li>`;
  }).join("");
  return (
    `<dialog class="atalhos-ajuda" role="dialog" aria-modal="true"` +
    ` aria-labelledby="${ID_TITULO_AJUDA}" closedby="any">` +
    `<div class="atalhos-ajuda-caixa">` +
    `<div class="atalhos-ajuda-cabecalho">` +
    `<h2 id="${ID_TITULO_AJUDA}">Atalhos de teclado</h2>` +
    `<button type="button" class="atalhos-ajuda-fechar" aria-label="Fechar" data-atalhos-fechar>×</button>` +
    `</div>` +
    `<ul class="atalhos-ajuda-lista">${itens}</ul>` +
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
 * Monta (ou reaproveita) o dialog de ajuda em `raiz` e liga o botão ×, o
 * fechamento ao clicar fora e a restauração do foco. `aoAbrir` é chamado
 * antes de abrir (ex.: limpar o acorde "g"). Null se o dialog não puder ser criado.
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

  return { aberta: () => !!d.open, abrir, fechar };
}
