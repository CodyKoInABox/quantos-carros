/**
 * Placeholders de carregamento (skeletons) e helper de estado vazio leve.
 * Acessíveis via role="status" + aria-busy; animação em CSS (.esqueleto-shimmer).
 * Polimento: feedback-ux-moderno.css + estados-feedback-ux-moderno.css
 * + feedback-toast-moderno.css. Cards de página “não encontrado”:
 * `estado-vazio.ts` + `estado-vazio-moderno.css` (não editar style.css / main.ts).
 */
import "./feedback-ui.css";
import "./feedback-moderno.css";
import "./feedback-ux-moderno.css";
import "./estados-feedback-ux-moderno.css";
import "./feedback-toast-moderno.css";

export type VarianteSkeleton = "pagina" | "lista" | "cards";

export interface OpcoesSkeletonPagina {
  /** Quantidade de cartões KPI (padrão: 4). */
  kpis?: number;
  /** Quantidade de linhas da lista/tabela (padrão: 6). */
  linhas?: number;
  /** Inclui bloco de cartões extras abaixo dos KPIs. */
  cards?: number;
}

export type VarianteEstadoVazio = "vazio" | "erro" | "offline";

export interface AcaoEstadoVazio {
  /** Rótulo do botão ou link de recuperação. */
  rotulo: string;
  /** Se definido, renderiza `<a href="…">`; senão, `<button type="button">`. */
  href?: string;
  /**
   * Atributos extras já escapados pelo chamador (ex.: `data-limpar`).
   * Preferir valores sem aspas; o helper escapa o conteúdo textual.
   */
  attrs?: string;
}

export interface OpcoesEstadoVazio {
  titulo: string;
  texto?: string;
  variante?: VarianteEstadoVazio;
  acao?: AcaoEstadoVazio;
}

const LABEL = "Carregando conteúdo";

/** Escape mínimo para texto inserido no HTML do estado vazio. */
function esc(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}

function ossos(n: number, classe: string): string {
  let html = "";
  for (let i = 0; i < n; i++) {
    html += `<span class="${classe}" aria-hidden="true"></span>`;
  }
  return html;
}

function ossosKpi(n: number): string {
  let html = "";
  for (let i = 0; i < n; i++) {
    html +=
      `<span class="esqueleto-osso esqueleto-osso--kpi" aria-hidden="true">` +
      `<span class="esqueleto-osso esqueleto-osso--kpi-barra"></span>` +
      `<span class="esqueleto-osso esqueleto-osso--kpi-valor"></span>` +
      `</span>`;
  }
  return html;
}

function ossosCard(n: number): string {
  let html = "";
  for (let i = 0; i < n; i++) {
    html +=
      `<span class="esqueleto-osso esqueleto-osso--card" aria-hidden="true">` +
      `<span class="esqueleto-osso esqueleto-osso--card-barra"></span>` +
      `<span class="esqueleto-osso esqueleto-osso--card-barra esqueleto-osso--card-barra-curta"></span>` +
      `</span>`;
  }
  return html;
}

function envoltorio(conteudo: string, variante: VarianteSkeleton): string {
  return (
    `<div class="esqueleto esqueleto--${variante}" role="status" aria-live="polite" aria-busy="true" aria-label="${LABEL}">` +
    `<span class="sr-only">${LABEL}</span>` +
    conteudo +
    `</div>`
  );
}

/**
 * Skeleton de página completa: título + KPIs + lista (reduz CLS na troca de rota).
 */
export function renderizarSkeletonPagina(
  opcoes: OpcoesSkeletonPagina = {},
): string {
  const kpis = Math.max(0, opcoes.kpis ?? 4);
  const linhas = Math.max(0, opcoes.linhas ?? 6);
  const cards = Math.max(0, opcoes.cards ?? 0);
  const corpo =
    `<div class="esqueleto-cabecalho" aria-hidden="true">` +
    `<span class="esqueleto-osso esqueleto-osso--titulo"></span>` +
    `<span class="esqueleto-osso esqueleto-osso--sub"></span>` +
    `</div>` +
    (kpis > 0
      ? `<div class="esqueleto-kpis" aria-hidden="true">${ossosKpi(kpis)}</div>`
      : "") +
    (cards > 0
      ? `<div class="esqueleto-cards" aria-hidden="true">${ossosCard(cards)}</div>`
      : "") +
    (linhas > 0
      ? `<div class="esqueleto-lista" aria-hidden="true">${ossos(linhas, "esqueleto-osso esqueleto-osso--linha")}</div>`
      : "");
  return envoltorio(corpo, "pagina");
}

/** Skeleton de lista/tabela (linhas horizontais). */
export function renderizarSkeletonLista(linhas = 5): string {
  const n = Math.max(1, linhas);
  return envoltorio(
    `<div class="esqueleto-lista" aria-hidden="true">${ossos(n, "esqueleto-osso esqueleto-osso--linha")}</div>`,
    "lista",
  );
}

/** Skeleton de grade de cartões. */
export function renderizarSkeletonCards(qtd = 3): string {
  const n = Math.max(1, qtd);
  return envoltorio(
    `<div class="esqueleto-cards" aria-hidden="true">${ossosCard(n)}</div>`,
    "cards",
  );
}

/**
 * Escolhe um layout próximo da página-alvo (só para a troca de rota em main).
 */
export function renderizarSkeletonParaRota(pagina: string): string {
  switch (pagina) {
    case "brasil":
    case "estado":
    case "regiao":
    case "municipio":
      return renderizarSkeletonPagina({ kpis: 6, linhas: 8, cards: 0 });
    case "ranking":
    case "ranking-municipios":
    case "ranking-estados":
      return renderizarSkeletonPagina({ kpis: 0, linhas: 10 });
    case "exclusivos":
    case "destaques":
      return renderizarSkeletonPagina({ kpis: 0, linhas: 4, cards: 4 });
    case "comparar":
      return renderizarSkeletonPagina({ kpis: 4, linhas: 5, cards: 0 });
    case "pesquisa":
      return renderizarSkeletonPagina({ kpis: 3, linhas: 6, cards: 0 });
    case "favoritos":
      return renderizarSkeletonLista(6);
    case "marca":
    case "modelo":
      return renderizarSkeletonPagina({ kpis: 4, linhas: 8 });
    case "sobre":
      return renderizarSkeletonLista(4);
    default:
      return renderizarSkeletonPagina();
  }
}

/**
 * Estado vazio calmo (sem resultados, erro de carregamento ou offline)
 * com hierarquia limpa e ação opcional de recuperação.
 * Para cards de página (município/estado/marca ausentes), preferir
 * `htmlMunicipioNaoEncontrado` / etc. em `estado-vazio.ts`.
 */
export function renderizarEstadoVazio(opcoes: OpcoesEstadoVazio): string {
  const variante: VarianteEstadoVazio = opcoes.variante ?? "vazio";
  const titulo = esc(opcoes.titulo.trim() || "Nada por aqui");
  const texto = opcoes.texto?.trim() ? esc(opcoes.texto.trim()) : "";
  const acao = opcoes.acao;
  let acaoHtml = "";
  if (acao?.rotulo.trim()) {
    const rotulo = esc(acao.rotulo.trim());
    const extras = acao.attrs?.trim() ? ` ${acao.attrs.trim()}` : "";
    if (acao.href) {
      acaoHtml =
        `<a class="qc-estado-vazio-acao" href="${esc(acao.href)}"${extras}>` +
        `${rotulo}</a>`;
    } else {
      acaoHtml =
        `<button type="button" class="qc-estado-vazio-acao"${extras}>` +
        `${rotulo}</button>`;
    }
  }

  return (
    `<div class="qc-estado-vazio qc-estado-vazio--${variante}" ` +
    `role="status" aria-live="polite">` +
    `<span class="qc-estado-vazio-marca" aria-hidden="true"></span>` +
    `<p class="qc-estado-vazio-titulo">${titulo}</p>` +
    (texto ? `<p class="qc-estado-vazio-texto">${texto}</p>` : "") +
    acaoHtml +
    `</div>`
  );
}
