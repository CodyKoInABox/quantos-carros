/**
 * Placeholders de carregamento (skeletons) alinhados à estrutura das páginas.
 * Acessíveis via role="status" + aria-busy; animação em CSS (.esqueleto-shimmer).
 */

export type VarianteSkeleton = "pagina" | "lista" | "cards";

export interface OpcoesSkeletonPagina {
  /** Quantidade de cartões KPI (padrão: 4). */
  kpis?: number;
  /** Quantidade de linhas da lista/tabela (padrão: 6). */
  linhas?: number;
  /** Inclui bloco de cartões extras abaixo dos KPIs. */
  cards?: number;
}

const LABEL = "Carregando conteúdo";

function ossos(n: number, classe: string): string {
  let html = "";
  for (let i = 0; i < n; i++) {
    html += `<span class="${classe}" aria-hidden="true"></span>`;
  }
  return html;
}

function envoltorio(conteudo: string, variante: VarianteSkeleton): string {
  return (
    `<div class="esqueleto esqueleto--${variante}" role="status" aria-busy="true" aria-label="${LABEL}">` +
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
      ? `<div class="esqueleto-kpis" aria-hidden="true">${ossos(kpis, "esqueleto-osso esqueleto-osso--kpi")}</div>`
      : "") +
    (cards > 0
      ? `<div class="esqueleto-cards" aria-hidden="true">${ossos(cards, "esqueleto-osso esqueleto-osso--card")}</div>`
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
    `<div class="esqueleto-cards" aria-hidden="true">${ossos(n, "esqueleto-osso esqueleto-osso--card")}</div>`,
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
