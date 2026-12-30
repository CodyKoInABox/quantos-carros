/**
 * UX compartilhada de Comparar e Rankings: chips populares, placar A×B e
 * atalhos para #/pesquisa. Contas e HTML puros — sem puxar rankings pesados.
 */

import { hashComparar } from "./comparar";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";
import { formatarInteiro, formatarPorMil, formatarVariacaoPct } from "./format";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import { linkMapaFoco } from "./foco-mapa";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type EstadoPesquisa,
  type LocalPesquisa,
} from "./pesquisa";
import {
  ESTADO_PADRAO,
  hashRankingMunicipios,
  type EstadoRankingMunicipios,
} from "./ranking-municipios-estado";
import { CLASSE_BARRAS_SPARKLINES } from "./barras-sparklines";
import "./comparar-ux-moderno.css";
import "./comparar-hierarquia-moderno.css";

// ---------- pares populares (códigos / slugs reais) ----------

/**
 * Pares de municípios (IBGE) para chips de 1 clique no estado vazio.
 * Códigos verificados em `public/data/municipios.json`.
 */
export const PARES_COMPARAR_MUNICIPIOS: readonly {
  codigos: readonly [string, string];
  rotulo: string;
}[] = [
  { codigos: ["3550308", "3304557"], rotulo: "São Paulo × Rio de Janeiro" },
  { codigos: ["4106902", "4314902"], rotulo: "Curitiba × Porto Alegre" },
  { codigos: ["3509502", "3518800"], rotulo: "Campinas × Guarulhos" },
  { codigos: ["5300108", "5208707"], rotulo: "Brasília × Goiânia" },
];

/** Pares de UFs para chips de 1 clique. */
export const PARES_COMPARAR_ESTADOS: readonly {
  itens: readonly [string, string];
  rotulo: string;
}[] = [
  { itens: ["SP", "MG"], rotulo: "SP × MG" },
  { itens: ["RJ", "BA"], rotulo: "RJ × BA" },
  { itens: ["PR", "RS"], rotulo: "PR × RS" },
  { itens: ["SC", "CE"], rotulo: "SC × CE" },
];

/** Pares de regiões (slugs) para chips de 1 clique. */
export const PARES_COMPARAR_REGIOES: readonly {
  itens: readonly [string, string];
  rotulo: string;
}[] = [
  { itens: ["sudeste", "nordeste"], rotulo: "Sudeste × Nordeste" },
  { itens: ["sul", "centro-oeste"], rotulo: "Sul × Centro-Oeste" },
  { itens: ["norte", "nordeste"], rotulo: "Norte × Nordeste" },
];

/**
 * Pares de marcas. `comModelo` marca duelos de carros exclusivos
 * (`?com_modelo=1`). Motos (Honda × Yamaha) ficam sem o flag.
 * Nunca inclui "Sem modelo informado".
 */
export const PARES_COMPARAR_MARCAS: readonly {
  itens: readonly [string, string];
  rotulo: string;
  comModelo: boolean;
}[] = [
  {
    itens: ["volkswagen", "fiat"],
    rotulo: "Volkswagen × Fiat",
    comModelo: false,
  },
  {
    itens: ["ferrari", "porsche"],
    rotulo: "Ferrari × Porsche",
    comModelo: true,
  },
  { itens: ["honda", "yamaha"], rotulo: "Honda × Yamaha", comModelo: false },
];

/**
 * Modelos populares (slugs marca/modelo verificados no índice).
 * `grupo` separa carros e motos (nunca misturados na mesma faixa de chips).
 * Nunca inclui `"Sem modelo informado"`.
 */
export const PARES_COMPARAR_MODELOS: readonly {
  itens: readonly [string, string];
  rotulo: string;
  grupo: "carros" | "motos";
}[] = [
  {
    itens: ["volkswagen/gol", "fiat/uno"],
    rotulo: "Volkswagen Gol × Fiat Uno",
    grupo: "carros",
  },
  {
    itens: ["toyota/corolla", "honda/civic"],
    rotulo: "Toyota Corolla × Honda Civic",
    grupo: "carros",
  },
  {
    itens: ["chevrolet/onix", "hyundai/hb20"],
    rotulo: "Chevrolet Onix × Hyundai HB20",
    grupo: "carros",
  },
  {
    itens: ["fiat/strada", "volkswagen/saveiro"],
    rotulo: "Fiat Strada × Volkswagen Saveiro",
    grupo: "carros",
  },
  {
    itens: ["jeep/compass", "toyota/hilux"],
    rotulo: "Jeep Compass × Toyota Hilux",
    grupo: "carros",
  },
  {
    itens: ["honda/cg", "yamaha/factor"],
    rotulo: "Honda CG × Yamaha Factor",
    grupo: "motos",
  },
  {
    itens: ["honda/biz", "yamaha/fazer"],
    rotulo: "Honda Biz × Yamaha Fazer",
    grupo: "motos",
  },
  {
    itens: ["honda/bros", "yamaha/crosser"],
    rotulo: "Honda Bros × Yamaha Crosser",
    grupo: "motos",
  },
  {
    itens: ["honda/xre", "yamaha/lander"],
    rotulo: "Honda XRE × Yamaha Lander",
    grupo: "motos",
  },
];

// ---------- placar A × B ----------

export type LiderPlacar = "a" | "b" | "empate" | "indisponivel";

export interface LinhaPlacar {
  id: string;
  rotulo: string;
  valorA: number | null;
  valorB: number | null;
  textoA: string;
  textoB: string;
  diffAbs: number | null;
  diffPct: number | null;
  lider: LiderPlacar;
}

export interface LadoPlacarTerritorial {
  nome: string;
  total: number | null;
  porMil: number | null;
  automoveis: number | null;
  motocicletas: number | null;
}

export interface LadoPlacarMM {
  nome: string;
  total: number | null;
  municipios: number | null;
  /** Sigla da UF líder. */
  ufLider: string | null;
  ufLiderNome?: string | null;
  /** Quantidade na UF líder (para decidir o placar). */
  ufLiderQtd: number | null;
  /** UFs com pelo menos 1 veículo (quando a geo está carregada). */
  ufsPresentes?: number | null;
  /**
   * Quantidade de UFs em que este lado lidera no duelo A×B
   * (quando a geo está carregada).
   */
  ufsLideradas?: number | null;
}

/**
 * Diferença absoluta e percentual (em relação ao menor valor positivo).
 * Empate quando valores finitos iguais; divisão por zero → `diffPct` null.
 */
export function calcularLinhaPlacar(
  id: string,
  rotulo: string,
  valorA: number | null | undefined,
  valorB: number | null | undefined,
  formatar: (v: number) => string = formatarInteiro,
): LinhaPlacar {
  const a =
    valorA === null || valorA === undefined || !Number.isFinite(valorA)
      ? null
      : valorA;
  const b =
    valorB === null || valorB === undefined || !Number.isFinite(valorB)
      ? null
      : valorB;
  const textoA = a === null ? "–" : formatar(a);
  const textoB = b === null ? "–" : formatar(b);
  if (a === null || b === null) {
    return {
      id,
      rotulo,
      valorA: a,
      valorB: b,
      textoA,
      textoB,
      diffAbs: null,
      diffPct: null,
      lider: "indisponivel",
    };
  }
  const diffAbs = Math.abs(a - b);
  const base = Math.min(a, b);
  const diffPct = base > 0 ? (diffAbs / base) * 100 : null;
  let lider: LiderPlacar;
  if (a === b) lider = "empate";
  else if (a > b) lider = "a";
  else lider = "b";
  return {
    id,
    rotulo,
    valorA: a,
    valorB: b,
    textoA,
    textoB,
    diffAbs,
    diffPct,
    lider,
  };
}

/** Indicadores territoriais do placar (municípios / estados / regiões). */
export function calcularPlacarTerritorial(
  a: LadoPlacarTerritorial,
  b: LadoPlacarTerritorial,
): LinhaPlacar[] {
  return [
    calcularLinhaPlacar("frota", "Frota total", a.total, b.total),
    calcularLinhaPlacar(
      "por-mil",
      "Veículos por 1.000 hab.",
      a.porMil,
      b.porMil,
      formatarPorMil,
    ),
    calcularLinhaPlacar("automoveis", "Automóveis", a.automoveis, b.automoveis),
    calcularLinhaPlacar(
      "motocicletas",
      "Motocicletas",
      a.motocicletas,
      b.motocicletas,
    ),
  ];
}

/** Indicadores do duelo de marcas/modelos. */
export function calcularPlacarMM(
  a: LadoPlacarMM,
  b: LadoPlacarMM,
): LinhaPlacar[] {
  const frota = calcularLinhaPlacar("frota", "Frota total", a.total, b.total);
  const cidades = calcularLinhaPlacar(
    "cidades",
    "Municípios com presença",
    a.municipios,
    b.municipios,
  );
  const ufsPresentes = calcularLinhaPlacar(
    "ufs-presentes",
    "UFs com presença",
    a.ufsPresentes ?? null,
    b.ufsPresentes ?? null,
  );
  const ufsLideradas = calcularLinhaPlacar(
    "ufs-lideradas",
    "Estados em que lidera",
    a.ufsLideradas ?? null,
    b.ufsLideradas ?? null,
  );
  const uf = calcularLinhaPlacar(
    "uf-lider",
    "UF líder",
    a.ufLiderQtd,
    b.ufLiderQtd,
  );
  const rotuloUf = (lado: LadoPlacarMM) => {
    if (!lado.ufLider) return "–";
    const nome = lado.ufLiderNome?.trim();
    return nome ? `${nome} (${lado.ufLider})` : lado.ufLider;
  };
  const linhas: LinhaPlacar[] = [frota, cidades];
  if (a.ufsPresentes != null || b.ufsPresentes != null) {
    linhas.push(ufsPresentes);
  }
  if (a.ufsLideradas != null || b.ufsLideradas != null) {
    linhas.push(ufsLideradas);
  }
  linhas.push({
    ...uf,
    textoA: rotuloUf(a),
    textoB: rotuloUf(b),
  });
  return linhas;
}

/** Larguras percentuais das barras A/B (soma 100 quando há valores). */
export function largurasBarrasPlacar(
  valorA: number | null,
  valorB: number | null,
): { a: number; b: number } | null {
  if (
    valorA === null ||
    valorB === null ||
    !Number.isFinite(valorA) ||
    !Number.isFinite(valorB)
  ) {
    return null;
  }
  const soma = Math.max(0, valorA) + Math.max(0, valorB);
  if (soma <= 0) return { a: 50, b: 50 };
  return {
    a: (Math.max(0, valorA) / soma) * 100,
    b: (Math.max(0, valorB) / soma) * 100,
  };
}

/** Partes tipográficas da diferença (absoluta vs. relativa). */
export type PartesDiffPlacar =
  | { tipo: "empate" }
  | { tipo: "vazio" }
  | { tipo: "valor"; abs: string; rel: string | null };

/**
 * Separa o valor principal da diferença relativa para hierarquia visual.
 * `textoDiffPlacar` continua a juntar as partes em prosa (aria / CSV).
 */
export function partesDiffPlacar(linha: LinhaPlacar): PartesDiffPlacar {
  if (linha.lider === "empate") return { tipo: "empate" };
  if (linha.lider === "indisponivel" || linha.diffAbs === null) {
    return { tipo: "vazio" };
  }
  const abs =
    linha.id === "por-mil"
      ? `+${formatarPorMil(linha.diffAbs)}`
      : `+${formatarInteiro(linha.diffAbs)}`;
  const rel =
    linha.diffPct === null ? null : `(${formatarVariacaoPct(linha.diffPct)})`;
  return { tipo: "valor", abs, rel };
}

/** Texto da diferença (absoluta + %); vazio em indisponível. */
export function textoDiffPlacar(linha: LinhaPlacar): string {
  const partes = partesDiffPlacar(linha);
  if (partes.tipo === "empate") return "Empate";
  if (partes.tipo === "vazio") return "";
  return partes.rel ? `${partes.abs} ${partes.rel}` : partes.abs;
}

/**
 * Markup hierárquico da diferença: abs em destaque, relativa secundária.
 * Usado no placar e na coluna Diferença das tabelas A×B.
 */
export function htmlDiffHierarquia(
  partes: PartesDiffPlacar,
  classeExterna: string,
): string {
  if (partes.tipo === "vazio") {
    return `<span class="${classeExterna} cmp-diff-vazia cmp-placar-diff-vazia">–</span>`;
  }
  if (partes.tipo === "empate") {
    return (
      `<span class="${classeExterna}">` +
      `<span class="cmp-diff-abs">Empate</span></span>`
    );
  }
  const rel = partes.rel
    ? ` <span class="cmp-diff-rel">${esc(partes.rel)}</span>`
    : "";
  return (
    `<span class="${classeExterna}">` +
    `<span class="cmp-diff-abs">${esc(partes.abs)}</span>${rel}</span>`
  );
}

/**
 * Cabeçalho da coluna "Diferença" — só em comparações A × B (2 itens).
 */
export function htmlCabecalhoDiff(nItens: number): string {
  if (nItens !== 2) return "";
  return `<th scope="col" class="num cmp-diff-cab">Diferença</th>`;
}

/**
 * Célula com diferença absoluta/% em pt-BR entre A e B.
 * Com `menorMelhor` (posições), o líder é o menor valor.
 * Retorna string vazia se não houver exatamente 2 itens a comparar
 * (a página só chama com 2 valores; use `nItens` no cabeçalho).
 */
export function htmlCelulaDiffComparacao(
  valorA: number | null | undefined,
  valorB: number | null | undefined,
  opcoes: {
    formatar?: (v: number) => string;
    menorMelhor?: boolean;
    id?: string;
  } = {},
): string {
  const brutoA =
    valorA === null || valorA === undefined || !Number.isFinite(valorA)
      ? null
      : valorA;
  const brutoB =
    valorB === null || valorB === undefined || !Number.isFinite(valorB)
      ? null
      : valorB;
  const a = opcoes.menorMelhor && brutoA !== null ? -brutoA : brutoA;
  const b = opcoes.menorMelhor && brutoB !== null ? -brutoB : brutoB;
  const linha = calcularLinhaPlacar(
    opcoes.id ?? "diff",
    "Diferença",
    a,
    b,
    opcoes.formatar,
  );
  // Com valores invertidos, diffAbs continua correto; restaura abs real.
  if (
    opcoes.menorMelhor &&
    brutoA !== null &&
    brutoB !== null &&
    linha.diffAbs !== null
  ) {
    linha.diffAbs = Math.abs(brutoA - brutoB);
    const base = Math.min(brutoA, brutoB);
    linha.diffPct = base > 0 ? (linha.diffAbs / base) * 100 : null;
  }
  let partes: PartesDiffPlacar;
  if (linha.lider === "empate") partes = { tipo: "empate" };
  else if (linha.lider === "indisponivel" || linha.diffAbs === null) {
    partes = { tipo: "vazio" };
  } else if (opcoes.formatar) {
    partes = {
      tipo: "valor",
      abs: `+${opcoes.formatar(linha.diffAbs)}`,
      rel:
        linha.diffPct === null
          ? null
          : `(${formatarVariacaoPct(linha.diffPct)})`,
    };
  } else {
    partes = partesDiffPlacar(linha);
  }
  if (partes.tipo === "vazio") {
    return (
      `<td class="num cmp-diff-celula">` +
      `<span class="cmp-diff-hint cmp-diff-vazia">–</span></td>`
    );
  }
  const texto =
    partes.tipo === "empate"
      ? "Empate"
      : partes.rel
        ? `${partes.abs} ${partes.rel}`
        : partes.abs;
  const aria =
    linha.lider === "empate"
      ? "Empate"
      : linha.lider === "a"
        ? `A lidera por ${texto}`
        : linha.lider === "b"
          ? `B lidera por ${texto}`
          : texto;
  return (
    `<td class="num cmp-diff-celula" aria-label="${esc(aria)}">` +
    htmlDiffHierarquia(partes, "cmp-diff-hint") +
    `</td>`
  );
}

/** Summary do `<details>` com ações secundárias do placar. */
export const SUMARIO_PLACAR_MAIS = "Mais opções";

/**
 * Card "Placar da comparação" com A × B, barras proporcionais, líderes e
 * botão Inverter A ↔ B.
 * `dataInverter` é o atributo data-* do botão (ex.: `data-cmp-inverter-ordem-mun`).
 */
export function htmlPlacarComparacao(
  nomeA: string,
  nomeB: string,
  linhas: readonly LinhaPlacar[],
  dataInverter: string,
  hrefPesquisa: string,
): string {
  const attr = dataInverter.trim();
  const botaoInverter = /^data-[a-z0-9-]+$/i.test(attr)
    ? `<button type="button" class="mun-acao cmp-placar-inverter" ${attr} data-inverter-ordem ` +
      `title="Trocar A e B" aria-label="Trocar A e B">Trocar A ↔ B</button>`
    : "";
  const cards = linhas
    .map((l) => {
      const partes = partesDiffPlacar(l);
      const classeA =
        l.lider === "a"
          ? " cmp-placar-lider"
          : l.lider === "empate"
            ? " cmp-placar-empate"
            : "";
      const classeB =
        l.lider === "b"
          ? " cmp-placar-lider"
          : l.lider === "empate"
            ? " cmp-placar-empate"
            : "";
      const aria =
        l.lider === "a"
          ? `${l.rotulo}: ${nomeA} lidera`
          : l.lider === "b"
            ? `${l.rotulo}: ${nomeB} lidera`
            : l.lider === "empate"
              ? `${l.rotulo}: empate`
              : l.rotulo;
      const barras = largurasBarrasPlacar(l.valorA, l.valorB);
      const barraHtml = barras
        ? `<div class="cmp-placar-barra ${CLASSE_BARRAS_SPARKLINES}" aria-hidden="true">` +
          `<span class="cmp-placar-barra-a" style="width:${barras.a.toFixed(1)}%"></span>` +
          `<span class="cmp-placar-barra-b" style="width:${barras.b.toFixed(1)}%"></span>` +
          `</div>`
        : "";
      return (
        `<li class="cmp-placar-linha" data-placar-id="${esc(l.id)}">` +
        `<span class="cmp-placar-rotulo">${esc(l.rotulo)}</span>` +
        `<span class="cmp-placar-valores" aria-label="${esc(aria)}">` +
        `<span class="cmp-placar-a${classeA}">${esc(l.textoA)}</span>` +
        `<span class="cmp-placar-vs" aria-hidden="true">×</span>` +
        `<span class="cmp-placar-b${classeB}">${esc(l.textoB)}</span>` +
        `</span>` +
        barraHtml +
        htmlDiffHierarquia(partes, "cmp-placar-diff") +
        `</li>`
      );
    })
    .join("");
  const acoesSecundarias = botaoInverter
    ? `<details class="cmp-placar-mais">` +
      `<summary>${esc(SUMARIO_PLACAR_MAIS)}</summary>` +
      `<div class="cmp-placar-mais-corpo">${botaoInverter}</div>` +
      `</details>`
    : "";
  return (
    `<section class="cmp-placar cmp-ux-placar cmp-hierarquia" aria-label="Placar da comparação">` +
    `<div class="cmp-placar-cabecalho">` +
    `<h3 class="cmp-placar-titulo">Placar da comparação</h3>` +
    `<p class="cmp-placar-duelo"><span class="cmp-placar-lado-a">${esc(nomeA)}</span>` +
    `<span class="cmp-placar-vs" aria-hidden="true">×</span>` +
    `<span class="cmp-placar-lado-b">${esc(nomeB)}</span></p>` +
    `</div>` +
    `<ul class="cmp-placar-lista">${cards}</ul>` +
    `<div class="mun-acoes-rapidas cmp-placar-acoes" role="group" aria-label="Ações do placar">` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(hrefPesquisa)}">Abrir na Pesquisa</a>` +
    acoesSecundarias +
    `</div></section>`
  );
}

/** Máximo de chips no estado vazio (limpo, sem poluição). */
export const MAX_CHIPS_SUGESTOES_VAZIAS = 4;

/** Chips de ranking visíveis antes do `<details>` "Mais rankings". */
export const MAX_CHIPS_RANKING_POPULARES = 4;

/** Summary do `<details>` com atalhos de ranking secundários. */
export const SUMARIO_RANKING_MAIS = "Mais rankings";

/** Summary do `<details>` com sugestões de comparação secundárias. */
export const SUMARIO_CHIPS_MAIS = "Mais sugestões";

function htmlChipCompararItem(chip: { href: string; rotulo: string }): string {
  return (
    `<li><a class="cmp-exemplo preset-chip" href="${esc(chip.href)}">` +
    `${esc(chip.rotulo)}</a></li>`
  );
}

/** Faixa de chips de comparações populares (extras sob `<details>`). */
export function htmlChipsComparar(
  titulo: string,
  chips: readonly { href: string; rotulo: string }[],
  limite = MAX_CHIPS_SUGESTOES_VAZIAS,
): string {
  if (!chips.length) return "";
  const max =
    Number.isFinite(limite) && limite > 0 ? Math.floor(limite) : chips.length;
  const primarios = chips.slice(0, max);
  const extras = chips.slice(max);
  if (!primarios.length) return "";
  const itens = primarios.map(htmlChipCompararItem).join("");
  const mais = extras.length
    ? `<details class="cmp-chips-mais">` +
      `<summary>${esc(SUMARIO_CHIPS_MAIS)}</summary>` +
      `<ul class="cmp-chips-mais-lista">${extras.map(htmlChipCompararItem).join("")}</ul>` +
      `</details>`
    : "";
  return (
    `<div class="cmp-exemplos cmp-populares cmp-sugestoes-vazias cmp-hierarquia rm-presets" role="group" aria-label="${esc(titulo)}">` +
    `<span class="cmp-chips-titulo">${esc(titulo)}</span>` +
    `<ul class="cmp-chips-primarios">${itens}</ul>${mais}</div>`
  );
}

export function chipsMunicipiosPopulares(
  existe?: (codigo: string) => boolean,
): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_MUNICIPIOS.filter(
    (p) => !existe || (existe(p.codigos[0]) && existe(p.codigos[1])),
  ).map((p) => ({
    href: hashComparar([...p.codigos]),
    rotulo: p.rotulo,
  }));
}

export function chipsEstadosPopulares(
  existe?: (uf: string) => boolean,
): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_ESTADOS.filter(
    (p) => !existe || (existe(p.itens[0]) && existe(p.itens[1])),
  ).map((p) => ({
    href: hashCompararEstados([...p.itens]),
    rotulo: p.rotulo,
  }));
}

export function chipsRegioesPopulares(): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_REGIOES.map((p) => ({
    href: hashCompararRegioes([...p.itens]),
    rotulo: p.rotulo,
  }));
}

export function chipsMarcasPopulares(
  existe?: (slug: string) => boolean,
): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_MARCAS.filter(
    (p) => !existe || (existe(p.itens[0]) && existe(p.itens[1])),
  ).map((p) => ({
    href: hashCompararMM("marcas", [...p.itens], { comModelo: p.comModelo }),
    rotulo: p.rotulo,
  }));
}

function chipsDeParesModelos(
  grupo: "carros" | "motos" | "todos",
  existe?: (chave: string) => boolean,
): { href: string; rotulo: string; grupo: "carros" | "motos" }[] {
  return PARES_COMPARAR_MODELOS.filter(
    (p) =>
      (grupo === "todos" || p.grupo === grupo) &&
      (!existe || (existe(p.itens[0]) && existe(p.itens[1]))),
  ).map((p) => ({
    href: hashCompararMM("modelos", [...p.itens]),
    rotulo: p.rotulo,
    grupo: p.grupo,
  }));
}

export function chipsModelosPopulares(
  existe?: (chave: string) => boolean,
): { href: string; rotulo: string; grupo: "carros" | "motos" }[] {
  return chipsDeParesModelos("todos", existe);
}

/** Duelos populares só de carros (nunca mistura motos). */
export function chipsModelosPopularesCarros(
  existe?: (chave: string) => boolean,
): { href: string; rotulo: string }[] {
  return chipsDeParesModelos("carros", existe).map(({ href, rotulo }) => ({
    href,
    rotulo,
  }));
}

/** Duelos populares só de motos (nunca mistura carros). */
export function chipsModelosPopularesMotos(
  existe?: (chave: string) => boolean,
): { href: string; rotulo: string }[] {
  return chipsDeParesModelos("motos", existe).map(({ href, rotulo }) => ({
    href,
    rotulo,
  }));
}

/**
 * Valida um par popular: ambos os slugs existem, nenhum é
 * `"Sem modelo informado"`, e o grupo (carros/motos) é respeitado.
 */
export function validarParDueloModelo(
  itens: readonly [string, string],
  grupo: "carros" | "motos",
  existe: (chave: string) => boolean,
): boolean {
  if (itens[0] === itens[1]) return false;
  for (const chave of itens) {
    const modelo = chave.split("/")[1] ?? "";
    if (!chave || /sem-modelo|sem modelo/i.test(chave + " " + modelo))
      return false;
    if (!existe(chave)) return false;
  }
  const esperado = PARES_COMPARAR_MODELOS.find(
    (p) => p.itens[0] === itens[0] && p.itens[1] === itens[1],
  );
  return !esperado || esperado.grupo === grupo;
}

/**
 * Hero de ações do duelo de modelos. Por padrão só as ações primárias
 * (Duelo aleatório + Abrir na Pesquisa); Trocar / Compartilhar ficam no
 * menu "Mais ações" da página limpa. Passe `secundarias: true` para o
 * layout antigo com todos os botões no hero.
 */
export function htmlAcoesRapidasDuelo(opcoes: {
  podeTrocar: boolean;
  podeSortear: boolean;
  hrefPesquisa: string;
  botaoCompartilhar: string;
  dataTrocar?: string;
  dataSortear?: string;
  /** Inclui Trocar e Compartilhar no hero (padrão: false). */
  secundarias?: boolean;
}): string {
  const dataTrocar = (opcoes.dataTrocar ?? "data-mm-inverter-ordem").trim();
  const dataSortear = (opcoes.dataSortear ?? "data-mm-sortear-duelo").trim();
  const comSecundarias = opcoes.secundarias === true;
  const trocar =
    comSecundarias && opcoes.podeTrocar && /^data-[a-z0-9-]+$/i.test(dataTrocar)
      ? `<button type="button" class="mun-acao" ${dataTrocar} data-inverter-ordem ` +
        `title="Trocar A e B" aria-label="Trocar A e B">Trocar A ↔ B</button>`
      : "";
  const sortear =
    opcoes.podeSortear && /^data-[a-z0-9-]+$/i.test(dataSortear)
      ? `<button type="button" class="mun-acao duelo-aleatorio" ${dataSortear} data-sortear-duelo ` +
        `title="Sortear um duelo aleatório" aria-label="Duelo aleatório">Duelo aleatório</button>`
      : "";
  const compartilhar = comSecundarias
    ? opcoes.botaoCompartilhar.includes("mun-acao")
      ? opcoes.botaoCompartilhar
      : opcoes.botaoCompartilhar.replace(
          'class="copiar-link"',
          'class="copiar-link mun-acao"',
        )
    : "";
  return (
    `<div class="mun-acoes-rapidas cmp-duelo-acoes" role="group" aria-label="Ações do duelo">` +
    trocar +
    sortear +
    compartilhar +
    `<a class="mun-acao mun-acao-destaque" href="${esc(opcoes.hrefPesquisa)}">Abrir na Pesquisa</a>` +
    `</div>`
  );
}

/** Link `#/pesquisa` a partir de um local territorial. */
export function hashPesquisaComparar(local: LocalPesquisa): string {
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO, local });
}

/**
 * Pesquisa a partir da comparação: com ≥1 município abre no primeiro;
 * sem seleção, Brasil.
 */
export function hashPesquisaDaComparacaoMunicipios(
  codigos: readonly string[],
): string {
  if (codigos.length >= 1 && /^\d{7}$/.test(codigos[0]!))
    return hashPesquisaComparar({ tipo: "municipio", codigo: codigos[0]! });
  return hashPesquisaComparar({ tipo: "brasil" });
}

export function hashPesquisaDaComparacaoEstados(
  ufs: readonly string[],
): string {
  if (ufs.length >= 1)
    return hashPesquisaComparar({ tipo: "uf", uf: ufs[0]!.toUpperCase() });
  return hashPesquisaComparar({ tipo: "brasil" });
}

export function hashPesquisaDaComparacaoRegioes(
  slugs: readonly string[],
): string {
  if (slugs.length >= 1)
    return hashPesquisaComparar({ tipo: "regiao", slug: slugs[0]! });
  return hashPesquisaComparar({ tipo: "brasil" });
}

export function hashPesquisaDaComparacaoMM(
  aba: "marcas" | "modelos",
  itens: readonly string[],
  comModelo = false,
): string {
  const primeiro = itens[0];
  if (!primeiro) return hashPesquisaComparar({ tipo: "brasil" });
  if (aba === "marcas") {
    return hashPesquisa({
      ...ESTADO_PESQUISA_PADRAO,
      marca: primeiro,
      comModelo,
    });
  }
  const [marca, modelo] = primeiro.split("/");
  if (!marca || !modelo) return hashPesquisaComparar({ tipo: "brasil" });
  return hashPesquisa({
    ...ESTADO_PESQUISA_PADRAO,
    marca,
    modelo,
  });
}

// ---------- rankings: atalhos populares ----------

export type AtalhoRanking =
  | {
      id: string;
      rotulo: string;
      destino: "ranking-municipios";
      estado: Partial<EstadoRankingMunicipios>;
    }
  | {
      id: string;
      rotulo: string;
      destino: "pesquisa";
      pesquisa: Partial<EstadoPesquisa>;
    };

/**
 * Chips de rankings / recortes populares.
 * Dimensões (potência, coleção, cor) abrem `#/pesquisa` com slugs de
 * `public/data/dim/meta.json`.
 */
export const ATALHOS_RANKING_POPULARES: readonly AtalhoRanking[] = [
  {
    id: "frota-total",
    rotulo: "Maior frota",
    destino: "ranking-municipios",
    estado: { indicador: "total", tipo: "TOTAL", pop: 0 },
  },
  {
    id: "carros-por-mil",
    rotulo: "Mais carros / 1.000 hab.",
    destino: "ranking-municipios",
    estado: {
      indicador: "automoveis-por-mil",
      tipo: "TOTAL",
      pop: 10_000,
    },
  },
  {
    id: "motocicletas",
    rotulo: "Mais motocicletas",
    destino: "ranking-municipios",
    estado: { indicador: "total", tipo: "MOTOCICLETA", pop: 0 },
  },
  {
    id: "eletricos",
    rotulo: "Mais elétricos",
    destino: "ranking-municipios",
    estado: { indicador: "eletricos", tipo: "TOTAL", pop: 10_000 },
  },
  {
    id: "acima-500",
    rotulo: "Mais acima de 500 cv",
    destino: "pesquisa",
    pesquisa: { potencia: "acima-500" },
  },
  {
    id: "colecao",
    rotulo: "Mais veículos de coleção",
    destino: "pesquisa",
    pesquisa: { especie: "colecao" },
  },
  {
    id: "vermelhos",
    rotulo: "Mais carros vermelhos",
    destino: "pesquisa",
    pesquisa: { cor: "vermelha", tipo: "AUTOMOVEL" },
  },
];

/** Href de um atalho, preservando UF/região do ranking atual quando aplicável. */
export function hrefAtalhoRanking(
  atalho: AtalhoRanking,
  base: Pick<EstadoRankingMunicipios, "uf" | "regiao"> = {
    uf: null,
    regiao: null,
  },
): string {
  if (atalho.destino === "pesquisa") {
    const local: LocalPesquisa = base.uf
      ? { tipo: "uf", uf: base.uf }
      : base.regiao
        ? { tipo: "regiao", slug: base.regiao }
        : { tipo: "brasil" };
    return hashPesquisa({
      ...ESTADO_PESQUISA_PADRAO,
      local,
      ...atalho.pesquisa,
    });
  }
  return hashRankingMunicipios({
    ...ESTADO_PADRAO,
    uf: base.uf,
    regiao: base.regiao,
    ...atalho.estado,
  });
}

/** Markup de um chip de atalho de ranking (primário ou sob details). */
function htmlChipAtalhoRanking(
  atalho: AtalhoRanking,
  href: string,
  ativoId: string | null,
): string {
  const ligado = atalho.id === ativoId;
  return (
    `<a class="preset-chip${ligado ? " ativo" : ""}" href="${esc(href)}"` +
    (ligado ? ' aria-current="true"' : ' aria-current="false"') +
    `>${esc(atalho.rotulo)}</a>`
  );
}

/**
 * Faixa de chips de rankings populares com divulgação progressiva:
 * os primeiros {@link MAX_CHIPS_RANKING_POPULARES} ficam visíveis; o resto
 * sob `<details>` "Mais rankings".
 */
function htmlFaixaRankingPopulares(
  chips: readonly { atalho: AtalhoRanking; href: string }[],
  ativoId: string | null,
): string {
  if (!chips.length) return "";
  const limite = MAX_CHIPS_RANKING_POPULARES;
  const primarios = chips.slice(0, limite);
  const extras = chips.slice(limite);
  let html =
    `<div class="rm-presets rm-populares cmp-ux-rank-atalhos" role="group" aria-label="Rankings populares">` +
    primarios
      .map((c) => htmlChipAtalhoRanking(c.atalho, c.href, ativoId))
      .join("");
  if (extras.length) {
    html +=
      `<details class="rm-populares-mais">` +
      `<summary>${esc(SUMARIO_RANKING_MAIS)}</summary>` +
      `<div class="rm-populares-mais-lista">` +
      extras
        .map((c) => htmlChipAtalhoRanking(c.atalho, c.href, ativoId))
        .join("") +
      `</div></details>`;
  }
  return html + `</div>`;
}

export function htmlChipsRankingPopulares(
  base: Pick<EstadoRankingMunicipios, "uf" | "regiao"> = {
    uf: null,
    regiao: null,
  },
  ativoId: string | null = null,
): string {
  return htmlFaixaRankingPopulares(
    ATALHOS_RANKING_POPULARES.map((a) => ({
      atalho: a,
      href: hrefAtalhoRanking(a, base),
    })),
    ativoId,
  );
}

/** Id do atalho de ranking que casa com o estado atual (só destino ranking). */
export function atalhoRankingAtivo(e: EstadoRankingMunicipios): string | null {
  for (const a of ATALHOS_RANKING_POPULARES) {
    if (a.destino !== "ranking-municipios") continue;
    const alvo = {
      ...ESTADO_PADRAO,
      ...a.estado,
    };
    if (
      e.indicador === alvo.indicador &&
      e.tipo === alvo.tipo &&
      (a.estado.pop === undefined || e.pop === (a.estado.pop ?? 0))
    ) {
      return a.id;
    }
  }
  return null;
}

/** `#/pesquisa` espelhando o recorte geográfico do ranking. */
export function hashPesquisaDoRankingMunicipios(
  e: Pick<EstadoRankingMunicipios, "uf" | "regiao">,
): string {
  const local: LocalPesquisa = e.uf
    ? { tipo: "uf", uf: e.uf }
    : e.regiao
      ? { tipo: "regiao", slug: e.regiao }
      : { tipo: "brasil" };
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO, local });
}

export function hashPesquisaDoRankingEstados(regiao: string | null): string {
  const local: LocalPesquisa = regiao
    ? { tipo: "regiao", slug: regiao }
    : { tipo: "brasil" };
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO, local });
}

/** Bloco de ações rápidas (pesquisa + mapa) — hrefs já resolvidos pela página. */
export function htmlAcoesRapidasRanking(
  hrefPesquisa: string,
  hrefMapa: string,
): string {
  return (
    `<div class="mun-acoes-rapidas rm-acoes-rapidas" role="group" aria-label="Ações rápidas">` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(hrefPesquisa)}">Abrir recorte na Pesquisa</a>` +
    `<a class="mun-acao rm-ver-mapa" href="${esc(hrefMapa)}">Ver no mapa</a>` +
    `</div>`
  );
}

export function htmlAcoesRapidasRankingResumo(uf: string | null): string {
  const pesquisa = uf
    ? hashPesquisa({
        ...ESTADO_PESQUISA_PADRAO,
        local: { tipo: "uf", uf: uf.toUpperCase() },
      })
    : hashPesquisa({ ...ESTADO_PESQUISA_PADRAO });
  const mapa = uf
    ? linkMapaFoco({ tipo: "uf", uf: uf.toUpperCase() })
    : linkMapa();
  return htmlAcoesRapidasRanking(pesquisa, mapa);
}

/**
 * Href de atalho para `#/ranking/estados` (montagem leve, sem importar
 * ranking-estados.ts). Só escreve tipo/indicador/região.
 */
export function hrefAtalhoRankingEstadosLeve(
  atalho: AtalhoRanking,
  regiao: string | null = null,
): string {
  if (atalho.destino === "pesquisa") {
    return hashPesquisa({
      ...ESTADO_PESQUISA_PADRAO,
      local: regiao ? { tipo: "regiao", slug: regiao } : { tipo: "brasil" },
      ...atalho.pesquisa,
    });
  }
  const p = new URLSearchParams();
  const tipo = atalho.estado.tipo ?? "TOTAL";
  const indicador = atalho.estado.indicador ?? "total";
  if (tipo !== "TOTAL") p.set("tipo", tipo.toLowerCase().replace(/\s+/g, "-"));
  if (indicador !== "total") p.set("indicador", indicador);
  if (regiao) p.set("regiao", regiao);
  const qs = p.toString().replace(/\+/g, "%20");
  return "#/ranking/estados" + (qs ? "?" + qs : "");
}

export function htmlChipsRankingEstadosPopulares(
  regiao: string | null = null,
  ativoId: string | null = null,
): string {
  return htmlFaixaRankingPopulares(
    ATALHOS_RANKING_POPULARES.map((a) => ({
      atalho: a,
      href: hrefAtalhoRankingEstadosLeve(a, regiao),
    })),
    ativoId,
  );
}

/** Quantidade de uma coluna SENATRAN na linha do município. */
export function qtdColunaFrota(
  colunas: readonly string[],
  linha: readonly number[] | undefined,
  coluna: string,
): number | null {
  if (!linha) return null;
  const i = colunas.indexOf(coluna);
  if (i < 0) return null;
  return linha[i] ?? 0;
}

// ---------- ranking territorial: posição, barra e limpar ----------

/**
 * Largura percentual (0–100) da mini-barra em relação ao líder do ranking.
 * Valor 0 / inválido / líder ≤ 0 → 0%; empate com o líder → 100%.
 */
export function larguraBarraRanking(
  valor: number | null | undefined,
  maxLider: number,
): number {
  if (
    valor === null ||
    valor === undefined ||
    !Number.isFinite(valor) ||
    valor <= 0 ||
    !Number.isFinite(maxLider) ||
    maxLider <= 0
  ) {
    return 0;
  }
  return Math.min(100, Math.max(0, (valor / maxLider) * 100));
}

/** Texto oficial `#N` (ex.: `#1`, `#42`, `#1.203`) — nunca renumerado ao filtrar. */
export function textoPosicaoOficialRanking(posicao: number): string {
  const n = Number.isFinite(posicao) ? Math.max(0, Math.trunc(posicao)) : 0;
  return `#${formatarInteiro(n)}`;
}

/**
 * Badge de posição no ranking completo. Pódio (#1–#3) ganha classe
 * `rm-pos-podio-N` para destaque acessível.
 */
export function htmlPosicaoOficialRanking(posicao: number): string {
  const n = Number.isFinite(posicao) ? Math.trunc(posicao) : 0;
  const podio = n >= 1 && n <= 3 ? ` rm-pos-podio-${n}` : "";
  const aria =
    n >= 1 && n <= 3
      ? ` aria-label="Posição ${textoPosicaoOficialRanking(n)} no pódio"`
      : "";
  return (
    `<span class="rm-pos${podio}"${aria}>` +
    esc(textoPosicaoOficialRanking(n)) +
    `</span>`
  );
}

/**
 * Célula do valor principal com mini-barra proporcional CSS pura abaixo
 * (ou ao lado, via CSS). `textoValor` já vem escapado/formatado.
 */
export function htmlCelulaValorComBarra(
  textoValor: string,
  larguraPct: number,
  opcoes?: { classExtra?: string; dataRotulo?: string },
): string {
  const w = Number.isFinite(larguraPct)
    ? Math.min(100, Math.max(0, larguraPct))
    : 0;
  const extra = opcoes?.classExtra?.trim()
    ? " " + opcoes.classExtra.trim()
    : "";
  const rotulo = opcoes?.dataRotulo
    ? ` data-rotulo="${esc(opcoes.dataRotulo)}"`
    : "";
  return (
    `<td class="num rm-valor-celula${extra}"${rotulo}>` +
    `<span class="rm-valor-num">${textoValor}</span>` +
    `<span class="rm-barra-inline ${CLASSE_BARRAS_SPARKLINES}" aria-hidden="true">` +
    `<span class="barra" style="width:${w.toFixed(1)}%"></span>` +
    `</span></td>`
  );
}

/**
 * Botão "Limpar" ao lado da contagem / no estado vazio.
 * `dataAttr` é o atributo data-* completo (ex.: `data-re-limpar`).
 */
export function botaoLimparFiltroRanking(
  dataAttr: string,
  rotulo = "Limpar",
): string {
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="filtro-limpar" ${attr}>` +
    esc(rotulo) +
    `</button>`
  );
}
