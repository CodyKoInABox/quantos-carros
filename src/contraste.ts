/**
 * Contraste WCAG relativo (razão) entre duas cores sRGB hex (#rgb / #rrggbb).
 * Usado para auditar a paleta claro/escuro (>= 4,5:1 texto normal; >= 3:1 grande).
 * Pares de `#/sobre` + a11y de rota vivem em `sobre-a11y-ux-moderno.css`.
 */

import "./sobre-a11y-ux-moderno.css";

/** Converte um canal 0–255 para luminância linear. */
function canalLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** Expande #rgb → #rrggbb; devolve null se inválido. */
export function normalizarHex(hex: string): string | null {
  const h = hex.trim().toLowerCase();
  const m3 = /^#([0-9a-f]{3})$/.exec(h);
  if (m3) {
    const [r, g, b] = m3[1]!;
    return `#${r}${r}${g}${g}${b}${b}`;
  }
  const m6 = /^#([0-9a-f]{6})$/.exec(h);
  return m6 ? `#${m6[1]}` : null;
}

/** Luminância relativa WCAG (0–1) de uma cor hex opaca. */
export function luminanciaRelativa(hex: string): number | null {
  const n = normalizarHex(hex);
  if (!n) return null;
  const r = parseInt(n.slice(1, 3), 16);
  const g = parseInt(n.slice(3, 5), 16);
  const b = parseInt(n.slice(5, 7), 16);
  return (
    0.2126 * canalLinear(r) + 0.7152 * canalLinear(g) + 0.0722 * canalLinear(b)
  );
}

/**
 * Razão de contraste entre duas cores hex opacas (maior / menor).
 * Devolve null se alguma cor for inválida.
 */
export function razaoContraste(frente: string, fundo: string): number | null {
  const L1 = luminanciaRelativa(frente);
  const L2 = luminanciaRelativa(fundo);
  if (L1 === null || L2 === null) return null;
  const claro = Math.max(L1, L2);
  const escuro = Math.min(L1, L2);
  return (claro + 0.05) / (escuro + 0.05);
}

/** Limiar WCAG AA para texto normal (< 18pt / < 14pt bold). */
export const CONTRASTE_AA_NORMAL = 4.5;

/** Limiar WCAG AA para texto grande / controles gráficos. */
export const CONTRASTE_AA_GRANDE = 3;

/** Pares texto/fundo da paleta do app (claro e escuro) que devem passar AA normal. */
export const PARES_CONTRASTE_AA: readonly {
  id: string;
  frente: string;
  fundo: string;
  minimo: number;
}[] = [
  // Tema claro
  {
    id: "claro-texto",
    frente: "#1f2328",
    fundo: "#ffffff",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-suave",
    frente: "#57606a",
    fundo: "#ffffff",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-suave-superficie",
    frente: "#57606a",
    fundo: "#f6f8fa",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-apagado",
    frente: "#656d76",
    fundo: "#ffffff",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-apagado-superficie",
    frente: "#656d76",
    fundo: "#f6f8fa",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-link",
    frente: "#0969da",
    fundo: "#ffffff",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-sobre-acento",
    frente: "#ffffff",
    fundo: "#2171b5",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-rm-podio-1",
    frente: "#78350f",
    fundo: "#fef3c7",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-rm-podio-2",
    frente: "#1f2937",
    fundo: "#e5e7eb",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-rm-podio-3",
    frente: "#9a3412",
    fundo: "#ffedd5",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-mark-busca-global",
    frente: "#78350f",
    fundo: "#fef3c7",
    minimo: CONTRASTE_AA_NORMAL,
  },
  // Tema escuro
  {
    id: "escuro-texto",
    frente: "#e2e8f0",
    fundo: "#0f172a",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-suave",
    frente: "#a3b1c2",
    fundo: "#0f172a",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-suave-superficie",
    frente: "#a3b1c2",
    fundo: "#1e293b",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-apagado",
    frente: "#94a3b8",
    fundo: "#0f172a",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-apagado-superficie",
    frente: "#94a3b8",
    fundo: "#1e293b",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-link",
    frente: "#60a5fa",
    fundo: "#0f172a",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-link-realce",
    frente: "#60a5fa",
    fundo: "#1e3a5f",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-sobre-acento",
    frente: "#ffffff",
    fundo: "#2563eb",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-rm-podio-1",
    frente: "#fef3c7",
    fundo: "#92400e",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-rm-podio-2",
    frente: "#f8fafc",
    fundo: "#475569",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-rm-podio-3",
    frente: "#ffedd5",
    fundo: "#9a3412",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-mark-busca-global",
    frente: "#fef3c7",
    fundo: "#92400e",
    minimo: CONTRASTE_AA_NORMAL,
  },
  // Sobre + a11y UX (selos / hints / superfícies — tokens --sa11y-*)
  {
    id: "claro-sobre-selo",
    frente: "#57606a",
    fundo: "#f6f8fa",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-sobre-hint",
    frente: "#656d76",
    fundo: "#ffffff",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "claro-sobre-hint-superficie",
    frente: "#656d76",
    fundo: "#f6f8fa",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-sobre-selo",
    frente: "#a3b1c2",
    fundo: "#1e293b",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-sobre-hint",
    frente: "#94a3b8",
    fundo: "#0f172a",
    minimo: CONTRASTE_AA_NORMAL,
  },
  {
    id: "escuro-sobre-hint-superficie",
    frente: "#94a3b8",
    fundo: "#1e293b",
    minimo: CONTRASTE_AA_NORMAL,
  },
];
