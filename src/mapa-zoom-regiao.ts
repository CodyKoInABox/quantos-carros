/**
 * Atalhos rápidos de enquadramento/zoom por grande região no mapa (#/).
 * Lista pura + HTML leve com divulgação progressiva; o enquadramento real
 * usa a malha via `definirFoco` / `caixaDoFoco` (caixas estáticas validam
 * e documentam os bounds). Estilos: `mapa-zoom-moderno.css`.
 */

import type { Caixa, Foco } from "./foco-mapa";
import { escaparHtml } from "./html";
import { duracaoEnquadramento } from "./mapa-estado";
import "./mapa-zoom-moderno.css";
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

/**
 * Primárias sempre visíveis (Brasil + macrorregiões mais consultadas).
 * Norte e Centro-Oeste ficam sob “Mais regiões”.
 */
export const IDS_ZOOM_REGIAO_PRIMARIAS: readonly IdZoomRegiao[] = [
  "brasil",
  "sudeste",
  "nordeste",
  "sul",
];

/** Rótulo do grupo e do disclosure (pt-BR). */
export const ROTULO_GRUPO_ZOOM_REGIAO = "Zoom rápido por região";
export const ROTULO_MAIS_REGIOES = "Mais regiões";

/** True se o id é uma das 6 opções. */
export function ehIdZoomRegiao(id: string): id is IdZoomRegiao {
  return IDS_ZOOM.has(id);
}

/** aria-label claro da pílula (pt-BR). */
export function ariaLabelZoomRegiao(opcao: OpcaoZoomRegiao): string {
  if (opcao.id === "brasil") return "Enquadrar o Brasil todo";
  return `Enquadrar a região ${opcao.rotulo}`;
}

/**
 * Parte opções em faixa principal + extras (divulgação progressiva).
 * Ordem das primárias segue `IDS_ZOOM_REGIAO_PRIMARIAS`; extras na ordem
 * de `OPCOES_ZOOM_REGIAO`.
 */
export function partirZoomRegiao(
  opcoes: readonly OpcaoZoomRegiao[] = OPCOES_ZOOM_REGIAO,
  primarias: readonly IdZoomRegiao[] = IDS_ZOOM_REGIAO_PRIMARIAS,
): { primarias: OpcaoZoomRegiao[]; extras: OpcaoZoomRegiao[] } {
  const setPrim = new Set<string>(primarias);
  const porId = new Map(opcoes.map((o) => [o.id, o]));
  const prim: OpcaoZoomRegiao[] = [];
  for (const id of primarias) {
    const o = porId.get(id);
    if (o) prim.push(o);
  }
  const extras = opcoes.filter((o) => !setPrim.has(o.id));
  return { primarias: prim, extras };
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
  const aria = escaparHtml(ariaLabelZoomRegiao(opcao));
  return (
    `<button type="button" class="mapa-zoom-regiao-pilula" ` +
    `data-zoom-regiao="${escaparHtml(opcao.id)}" ` +
    `aria-label="${aria}" ` +
    `aria-pressed="${pressed}">` +
    `${escaparHtml(opcao.rotulo)}</button>`
  );
}

/** True se o ativo está entre as extras (abre o `<details>`). */
export function ativoZoomRegiaoNasExtras(
  ativo: IdZoomRegiao | null,
  extras: readonly OpcaoZoomRegiao[],
): boolean {
  if (!ativo) return false;
  return extras.some((o) => o.id === ativo);
}

/** Conteúdo completo da faixa `#mapa-zoom-regiao`. */
export function htmlZoomRegiao(ativo: IdZoomRegiao | null = "brasil"): string {
  const { primarias, extras } = partirZoomRegiao();
  const partes = primarias.map((o) => htmlPilulaZoomRegiao(o, ativo));
  if (extras.length > 0) {
    const aberto = ativoZoomRegiaoNasExtras(ativo, extras) ? " open" : "";
    partes.push(
      `<details class="mapa-zoom-regiao-mais"${aberto}>` +
        `<summary>${escaparHtml(ROTULO_MAIS_REGIOES)}</summary>` +
        `<div class="mapa-zoom-regiao-mais-corpo" role="group" ` +
        `aria-label="${escaparHtml(ROTULO_MAIS_REGIOES)}">` +
        extras.map((o) => htmlPilulaZoomRegiao(o, ativo)).join("") +
        `</div></details>`,
    );
  }
  return (
    `<div class="mapa-zoom-regiao-faixa" role="group" ` +
    `aria-label="${escaparHtml(ROTULO_GRUPO_ZOOM_REGIAO)}">` +
    partes.join("") +
    "</div>"
  );
}

/** Controle devolvido por `montarZoomRegiaoUi`. */
export interface ControleZoomRegiaoUi {
  /** Reaplica `aria-pressed` nas pílulas e abre extras se preciso. */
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
    const details = raiz.querySelector<HTMLDetailsElement>(
      ".mapa-zoom-regiao-mais",
    );
    if (details) {
      const extras = [
        ...details.querySelectorAll<HTMLButtonElement>("[data-zoom-regiao]"),
      ].map((b) => b.dataset.zoomRegiao ?? "");
      if (ativo && extras.includes(ativo)) details.open = true;
    }
  }

  raiz.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    if (!alvo || typeof alvo.closest !== "function") return;
    // Clique no summary só abre/fecha o disclosure — não escolhe região.
    if (alvo.closest("summary")) return;
    const btn = alvo.closest<HTMLButtonElement>("[data-zoom-regiao]");
    if (!btn || !raiz.contains(btn)) return;
    const id = btn.dataset.zoomRegiao ?? "";
    if (!ehIdZoomRegiao(id)) return;
    aoEscolher(proximoAtivoZoomRegiao(obterAtivo(), id));
  });

  return { sincronizarAtivo };
}
