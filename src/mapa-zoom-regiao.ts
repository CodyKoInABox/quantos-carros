/**
 * Atalhos rápidos de enquadramento/zoom por grande região no mapa (#/).
 * Lista pura + HTML leve; o enquadramento real usa a malha via `definirFoco`
 * / `caixaDoFoco` (as caixas estáticas validam e documentam os bounds).
 */

import type { Caixa, Foco } from "./foco-mapa";
import { escaparHtml } from "./html";
import { duracaoEnquadramento } from "./mapa-estado";
import { REGIOES } from "./regiao-estado-base";

/** Ids das pílulas: Brasil + as 5 grandes regiões do IBGE. */
export type IdZoomRegiao =
  "brasil" | "norte" | "nordeste" | "centro-oeste" | "sudeste" | "sul";

export interface OpcaoZoomRegiao {
  id: IdZoomRegiao;
  rotulo: string;
  /**
   * Bounding box `[minLng, minLat, maxLng, maxLat]` derivado da malha
   * municipal (`municipios.topo.json` + UFs da região).
   */
  caixa: Caixa;
}

/**
 * Envelope do território brasileiro usado na validação geográfica
 * (continental + ilhas próximas; alinhado a `localizar-municipio.ts`).
 */
export const LIMITES_BRASIL: Caixa = [-74.5, -34.5, -28.5, 5.5];

/**
 * Ordem da UI: Brasil, Norte, Nordeste, Centro-Oeste, Sudeste, Sul.
 * Caixas arredondadas a 4 casas a partir da malha real.
 */
export const OPCOES_ZOOM_REGIAO: readonly OpcaoZoomRegiao[] = [
  {
    id: "brasil",
    rotulo: "Brasil",
    caixa: [-73.9831, -33.7439, -32.4026, 5.2673],
  },
  {
    id: "norte",
    rotulo: "Norte",
    caixa: [-73.9831, -13.6931, -45.6992, 5.2673],
  },
  {
    id: "nordeste",
    rotulo: "Nordeste",
    caixa: [-48.7551, -18.3371, -32.4026, -1.0526],
  },
  {
    id: "centro-oeste",
    rotulo: "Centro-Oeste",
    caixa: [-61.628, -24.0682, -45.9072, -7.349],
  },
  {
    id: "sudeste",
    rotulo: "Sudeste",
    caixa: [-53.1078, -25.3104, -39.6676, -14.2404],
  },
  {
    id: "sul",
    rotulo: "Sul",
    caixa: [-57.6035, -33.7439, -48.0235, -22.5164],
  },
];

const IDS_ZOOM = new Set<string>(OPCOES_ZOOM_REGIAO.map((o) => o.id));
const SLUGS_REGIAO = new Set(REGIOES.map((r) => r.slug));

/** True se o id é uma das 6 opções. */
export function ehIdZoomRegiao(id: string): id is IdZoomRegiao {
  return IDS_ZOOM.has(id);
}

/** Opção pelo id, ou undefined. */
export function opcaoZoomRegiao(id: string): OpcaoZoomRegiao | undefined {
  return OPCOES_ZOOM_REGIAO.find((o) => o.id === id);
}

/** Bounding box estático da opção (fallback / testes). */
export function caixaZoomRegiao(id: IdZoomRegiao): Caixa {
  return opcaoZoomRegiao(id)!.caixa;
}

/**
 * Valida caixa geográfica: min &lt; max e dentro do envelope do Brasil.
 */
export function caixaZoomValida(
  caixa: Caixa,
  limites: Caixa = LIMITES_BRASIL,
): boolean {
  const [minLng, minLat, maxLng, maxLat] = caixa;
  if (!(minLng < maxLng) || !(minLat < maxLat)) return false;
  if (minLng < limites[0] || maxLng > limites[2]) return false;
  if (minLat < limites[1] || maxLat > limites[3]) return false;
  return true;
}

/**
 * Próximo estado ativo após um clique:
 * - Brasil → Brasil;
 * - região já ativa → Brasil (toggle);
 * - outra região → essa região.
 */
export function proximoAtivoZoomRegiao(
  atual: IdZoomRegiao | null,
  clicado: IdZoomRegiao,
): IdZoomRegiao {
  if (clicado === "brasil") return "brasil";
  if (atual === clicado) return "brasil";
  return clicado;
}

/**
 * Pílula destacada a partir do foco da URL (`?regiao=` / Brasil todo).
 * UF ou município → nenhuma pílula (`null`).
 */
export function ativoZoomDoFoco(foco: Foco | null): IdZoomRegiao | null {
  if (!foco) return "brasil";
  if (foco.tipo === "regiao" && SLUGS_REGIAO.has(foco.slug)) {
    return foco.slug as IdZoomRegiao;
  }
  return null;
}

/** Foco do mapa correspondente à pílula (Brasil → null). */
export function focoDoZoomRegiao(id: IdZoomRegiao): Foco | null {
  if (id === "brasil") return null;
  return { tipo: "regiao", slug: id };
}

/**
 * Duração do `fitBounds` para o zoom por região.
 * Respeita `prefers-reduced-motion` via `duracaoEnquadramento`.
 */
export function duracaoZoomRegiao(reduzirMovimento: boolean, ms = 600): number {
  return duracaoEnquadramento(true, reduzirMovimento, ms);
}

/** HTML de uma pílula. */
export function htmlPilulaZoomRegiao(
  opcao: OpcaoZoomRegiao,
  ativo: IdZoomRegiao | null,
): string {
  const pressed = opcao.id === ativo ? "true" : "false";
  return (
    `<button type="button" class="mapa-zoom-regiao-pilula" ` +
    `data-zoom-regiao="${escaparHtml(opcao.id)}" ` +
    `aria-pressed="${pressed}">` +
    `${escaparHtml(opcao.rotulo)}</button>`
  );
}

/** Conteúdo completo da faixa `#mapa-zoom-regiao`. */
export function htmlZoomRegiao(ativo: IdZoomRegiao | null = "brasil"): string {
  return (
    '<div class="mapa-zoom-regiao-faixa" role="group" ' +
    'aria-label="Zoom rápido por região">' +
    OPCOES_ZOOM_REGIAO.map((o) => htmlPilulaZoomRegiao(o, ativo)).join("") +
    "</div>"
  );
}

/** Controle devolvido por `montarZoomRegiaoUi`. */
export interface ControleZoomRegiaoUi {
  /** Reaplica `aria-pressed` nas pílulas. */
  sincronizarAtivo(): void;
}

/**
 * Monta a faixa em `raiz` e liga cliques.
 * `aoEscolher` recebe o id já resolvido (toggle/Brasil incluso);
 * o caller aplica o foco/URL e chama `sincronizarAtivo` depois.
 */
export function montarZoomRegiaoUi(
  raiz: HTMLElement,
  obterAtivo: () => IdZoomRegiao | null,
  aoEscolher: (id: IdZoomRegiao) => void,
): ControleZoomRegiaoUi {
  raiz.innerHTML = htmlZoomRegiao(obterAtivo());

  function sincronizarAtivo(): void {
    const ativo = obterAtivo();
    for (const btn of raiz.querySelectorAll<HTMLButtonElement>(
      "[data-zoom-regiao]",
    )) {
      btn.setAttribute(
        "aria-pressed",
        btn.dataset.zoomRegiao === ativo ? "true" : "false",
      );
    }
  }

  raiz.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    if (!alvo || typeof alvo.closest !== "function") return;
    const btn = alvo.closest<HTMLButtonElement>("[data-zoom-regiao]");
    if (!btn || !raiz.contains(btn)) return;
    const id = btn.dataset.zoomRegiao ?? "";
    if (!ehIdZoomRegiao(id)) return;
    aoEscolher(proximoAtivoZoomRegiao(obterAtivo(), id));
  });

  return { sincronizarAtivo };
}
