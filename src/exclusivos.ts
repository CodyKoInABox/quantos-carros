/**
 * Curadoria de marcas exclusivas, superesportivos e alto luxo no Brasil.
 * Contas puras a partir do índice MM — sem DOM e sem inventar totais.
 */

import { hashCompararMM } from "./comparar-mm-rotas";
import { gerarCsv } from "./csv";
import type { IndiceMM, Marca, Modelo } from "./mm";
import { HASH_EXCLUSIVOS } from "./rotas";

/** Marcas com menos unidades que este limiar ganham o selo de raridade. */
export const LIMIAR_RARIDADE = 10;

export type CategoriaExclusivos =
  | "superesportivos"
  | "alto-luxo"
  | "esportivos-iconicos"
  | "eletricos-exclusivos"
  | "motos-exclusivas";

export interface EntradaCurada {
  slug: string;
  /** Nome de exibição (corrige capitalização do índice quando preciso). */
  nome: string;
  /** Origem / perfil curto em português. */
  origem: string;
}

export interface CategoriaCurada {
  id: CategoriaExclusivos;
  rotulo: string;
  marcas: readonly EntradaCurada[];
}

/** Catálogo curado: slugs exatamente como em `indice.json`. */
export const CATALOGO_EXCLUSIVOS: readonly CategoriaCurada[] = [
  {
    id: "superesportivos",
    rotulo: "Superesportivos e hipercarros",
    marcas: [
      { slug: "ferrari", nome: "Ferrari", origem: "Itália · superesportivos" },
      {
        slug: "lamborghini",
        nome: "Lamborghini",
        origem: "Itália · superesportivos",
      },
      {
        slug: "mclaren",
        nome: "McLaren",
        origem: "Reino Unido · superesportivos",
      },
      { slug: "bugatti", nome: "Bugatti", origem: "França · hipercarros" },
      {
        slug: "lotus",
        nome: "Lotus",
        origem: "Reino Unido · esportivos leves",
      },
      {
        slug: "detomaso",
        nome: "De Tomaso",
        origem: "Itália · esportivos clássicos",
      },
      {
        slug: "tvr",
        nome: "TVR",
        origem: "Reino Unido · esportivos artesanais",
      },
      { slug: "pagani", nome: "Pagani", origem: "Itália · hipercarros" },
      { slug: "spyker", nome: "Spyker", origem: "Países Baixos · hipercarros" },
      {
        slug: "caterham",
        nome: "Caterham",
        origem: "Reino Unido · esportivos leves",
      },
      { slug: "alpine", nome: "Alpine", origem: "França · esportivos" },
    ],
  },
  {
    id: "alto-luxo",
    rotulo: "Alto luxo",
    marcas: [
      { slug: "maserati", nome: "Maserati", origem: "Itália · luxo esportivo" },
      {
        slug: "rolls-royce",
        nome: "Rolls-Royce",
        origem: "Reino Unido · ultra-luxo",
      },
      {
        slug: "aston-martin",
        nome: "Aston Martin",
        origem: "Reino Unido · gran turismo",
      },
      { slug: "bentley", nome: "Bentley", origem: "Reino Unido · luxo" },
      {
        slug: "morgan",
        nome: "Morgan",
        origem: "Reino Unido · clássicos artesanais",
      },
      { slug: "maybach", nome: "Maybach", origem: "Alemanha · ultra-luxo" },
    ],
  },
  {
    id: "esportivos-iconicos",
    rotulo: "Esportivos e ícones",
    marcas: [
      { slug: "porsche", nome: "Porsche", origem: "Alemanha · esportivos" },
      { slug: "jaguar", nome: "Jaguar", origem: "Reino Unido · gran turismo" },
      { slug: "cadillac", nome: "Cadillac", origem: "EUA · luxo americano" },
      { slug: "alfa-romeo", nome: "Alfa Romeo", origem: "Itália · esportivos" },
      { slug: "delorean", nome: "DeLorean", origem: "EUA/Irlanda · ícone pop" },
      { slug: "corvette", nome: "Corvette", origem: "EUA · esportivos" },
      { slug: "shelby", nome: "Shelby", origem: "EUA · muscle cars" },
      { slug: "hummer", nome: "Hummer", origem: "EUA · off-road icônico" },
    ],
  },
  {
    id: "eletricos-exclusivos",
    rotulo: "Elétricos exclusivos",
    marcas: [
      { slug: "tesla", nome: "Tesla", origem: "EUA · elétricos premium" },
      { slug: "zeekr", nome: "Zeekr", origem: "China · elétricos premium" },
      { slug: "denza", nome: "Denza", origem: "China · elétricos premium" },
      { slug: "rivian", nome: "Rivian", origem: "EUA · elétricos off-road" },
      {
        slug: "yangwang",
        nome: "Yangwang",
        origem: "China · elétricos de luxo",
      },
    ],
  },
  {
    id: "motos-exclusivas",
    rotulo: "Motos exclusivas",
    marcas: [
      { slug: "ducati", nome: "Ducati", origem: "Itália · motos esportivas" },
      {
        slug: "mv-agusta",
        nome: "MV Agusta",
        origem: "Itália · motos premium",
      },
      { slug: "indian", nome: "Indian", origem: "EUA · cruisers clássicas" },
      {
        slug: "harley-davidson",
        nome: "Harley-Davidson",
        origem: "EUA · cruisers icônicas",
      },
      {
        slug: "triumph",
        nome: "Triumph",
        origem: "Reino Unido · motos clássicas",
      },
    ],
  },
];

const IDS_CATEGORIA = new Set<string>(CATALOGO_EXCLUSIVOS.map((c) => c.id));

/** Comparativos prontos (slugs filtrados contra o índice na hora de montar). */
export const COMPARATIVOS_EXCLUSIVOS: readonly {
  titulo: string;
  slugs: readonly string[];
}[] = [
  {
    titulo: "Ferrari × Lamborghini × McLaren",
    slugs: ["ferrari", "lamborghini", "mclaren"],
  },
  {
    titulo: "Rolls-Royce × Bentley × Aston Martin",
    slugs: ["rolls-royce", "bentley", "aston-martin"],
  },
  {
    titulo: "Porsche × Ferrari × Maserati",
    slugs: ["porsche", "ferrari", "maserati"],
  },
  {
    titulo: "Tesla × Rivian × Zeekr",
    slugs: ["tesla", "rivian", "zeekr"],
  },
  {
    titulo: "Ducati × MV Agusta × Indian",
    slugs: ["ducati", "mv-agusta", "indian"],
  },
];

export interface TopModeloExclusivo {
  nome: string;
  slug: string;
  total: number;
}

export interface MarcaExclusiva {
  slug: string;
  nome: string;
  origem: string;
  total: number;
  categoria: CategoriaExclusivos;
  raridade: boolean;
  /** Até 3 modelos de maior frota (sem genéricos). */
  topModelos: TopModeloExclusivo[];
  /** Quantidade de modelos válidos (não genéricos) no índice. */
  qtdModelos: number;
}

export interface GrupoExclusivos {
  id: CategoriaExclusivos;
  rotulo: string;
  marcas: MarcaExclusiva[];
  /** Maior total do grupo (para barras proporcionais). */
  maxTotal: number;
}

export interface ResumoExclusivos {
  totalVeiculos: number;
  totalMarcas: number;
  raridades: MarcaExclusiva[];
  lider: MarcaExclusiva | null;
}

export interface ComparativoExclusivo {
  titulo: string;
  slugs: string[];
  href: string;
}

export interface ExclusivosMontados {
  categoria: CategoriaExclusivos | "todas";
  grupos: GrupoExclusivos[];
  /** Lista plana do recorte (ordenada por total desc). */
  marcas: MarcaExclusiva[];
  resumo: ResumoExclusivos;
  comparativos: ComparativoExclusivo[];
}

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/** A página `#/exclusivos`? Aceita barra final e ignora query. */
export function ehRotaExclusivos(hash: string): boolean {
  const caminho = partesHash(hash)[0]!;
  return /^#\/exclusivos\/?$/i.test(caminho);
}

/**
 * Lê a categoria do hash. Valores inválidos caem em `"todas"`.
 */
export function lerCategoriaExclusivos(
  hash: string,
): CategoriaExclusivos | "todas" {
  if (!ehRotaExclusivos(hash)) return "todas";
  const cat = new URLSearchParams(partesHash(hash)[1]).get("cat") ?? "";
  if (IDS_CATEGORIA.has(cat)) return cat as CategoriaExclusivos;
  return "todas";
}

/** Hash canônico de `#/exclusivos` (com `?cat=` quando filtrado). */
export function hashExclusivos(
  categoria: CategoriaExclusivos | "todas" = "todas",
): string {
  if (!categoria || categoria === "todas") return HASH_EXCLUSIVOS;
  return HASH_EXCLUSIVOS + "?cat=" + categoria;
}

function mapaMarcas(indice: IndiceMM): Map<string, Marca> {
  const m = new Map<string, Marca>();
  for (const marca of indice.marcas) m.set(marca.slug, marca);
  return m;
}

/** Entrada genérica do RENAVAM (sem modelo útil para listar). */
export function modeloGenerico(m: Pick<Modelo, "nome" | "slug">): boolean {
  const slug = (m.slug ?? "").trim().toLowerCase();
  if (!slug || slug === "sem-modelo-informado") return true;
  return m.nome.trim().toLowerCase() === "sem modelo informado";
}

function modelosDaMarca(
  indice: IndiceMM,
  marcaId: number,
): { topModelos: TopModeloExclusivo[]; qtdModelos: number } {
  const validos: TopModeloExclusivo[] = [];
  for (const mod of indice.modelos) {
    if (mod.marca !== marcaId || modeloGenerico(mod)) continue;
    validos.push({ nome: mod.nome, slug: mod.slug, total: mod.total });
  }
  validos.sort(
    (a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return { topModelos: validos.slice(0, 3), qtdModelos: validos.length };
}

function ordenarPorTotal(a: MarcaExclusiva, b: MarcaExclusiva): number {
  return b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR");
}

function rotuloCategoria(id: CategoriaExclusivos): string {
  return CATALOGO_EXCLUSIVOS.find((c) => c.id === id)?.rotulo ?? id;
}

function formatarTopModelosCsv(top: readonly TopModeloExclusivo[]): string {
  return top.map((m) => `${m.nome} (${m.total})`).join(" | ");
}

/** Comparativos com pelo menos 2 slugs presentes e com frota > 0. */
export function montarComparativosExclusivos(
  indice: IndiceMM,
): ComparativoExclusivo[] {
  const mapa = mapaMarcas(indice);
  const out: ComparativoExclusivo[] = [];
  for (const c of COMPARATIVOS_EXCLUSIVOS) {
    const slugs = c.slugs.filter((s) => {
      const m = mapa.get(s);
      return !!m && m.total > 0;
    });
    if (slugs.length < 2) continue;
    out.push({
      titulo: c.titulo,
      slugs,
      href: hashCompararMM("marcas", slugs),
    });
  }
  return out;
}

/**
 * Cruza o catálogo curado com `indice.marcas`, ignora slugs ausentes ou
 * `total <= 0`, ordena por frota e calcula o resumo do recorte.
 */
export function montarExclusivos(
  indice: IndiceMM,
  categoria: CategoriaExclusivos | "todas" = "todas",
): ExclusivosMontados {
  const mapa = mapaMarcas(indice);
  const cats =
    categoria === "todas"
      ? CATALOGO_EXCLUSIVOS
      : CATALOGO_EXCLUSIVOS.filter((c) => c.id === categoria);

  const grupos: GrupoExclusivos[] = [];
  for (const cat of cats) {
    const marcas: MarcaExclusiva[] = [];
    for (const e of cat.marcas) {
      const m = mapa.get(e.slug);
      if (!m || m.total <= 0) continue;
      const { topModelos, qtdModelos } = modelosDaMarca(indice, m.id);
      marcas.push({
        slug: e.slug,
        nome: e.nome,
        origem: e.origem,
        total: m.total,
        categoria: cat.id,
        raridade: m.total < LIMIAR_RARIDADE,
        topModelos,
        qtdModelos,
      });
    }
    marcas.sort(ordenarPorTotal);
    if (!marcas.length) continue;
    grupos.push({
      id: cat.id,
      rotulo: cat.rotulo,
      marcas,
      maxTotal: marcas[0]!.total,
    });
  }

  const marcas = grupos.flatMap((g) => g.marcas).sort(ordenarPorTotal);
  const raridades = marcas.filter((m) => m.raridade);
  const lider = marcas[0] ?? null;
  const totalVeiculos = marcas.reduce((s, m) => s + m.total, 0);

  return {
    categoria,
    grupos,
    marcas,
    resumo: {
      totalVeiculos,
      totalMarcas: marcas.length,
      raridades,
      lider,
    },
    comparativos: montarComparativosExclusivos(indice),
  };
}

/** Chip de filtro por categoria na página. */
export interface ChipCategoriaExclusivos {
  id: CategoriaExclusivos | "todas";
  rotulo: string;
  href: string;
  ativo: boolean;
}

export function chipsCategoriaExclusivos(
  ativa: CategoriaExclusivos | "todas",
): ChipCategoriaExclusivos[] {
  return [
    {
      id: "todas",
      rotulo: "Todas",
      href: hashExclusivos("todas"),
      ativo: ativa === "todas",
    },
    ...CATALOGO_EXCLUSIVOS.map((c) => ({
      id: c.id as CategoriaExclusivos | "todas",
      rotulo: c.rotulo,
      href: hashExclusivos(c.id),
      ativo: ativa === c.id,
    })),
  ];
}

const COLUNAS_CSV_EXCLUSIVOS = [
  "marca",
  "categoria",
  "origem",
  "veiculos",
  "modelos_registrados",
  "top_modelos",
  "raridade",
  "mes_referencia",
] as const;

/**
 * CSV do recorte de `#/exclusivos` (UTF-8 com BOM, separador `;`).
 * Uma linha por marca do recorte já filtrado/ordenado.
 */
export function csvExclusivos(dados: ExclusivosMontados, mes: string): string {
  const linhas = dados.marcas.map((m) => [
    m.nome,
    rotuloCategoria(m.categoria),
    m.origem,
    m.total,
    m.qtdModelos,
    formatarTopModelosCsv(m.topModelos),
    m.raridade ? "sim" : "nao",
    mes,
  ]);
  return gerarCsv(COLUNAS_CSV_EXCLUSIVOS, linhas);
}

/** Nome do arquivo CSV conforme a categoria filtrada. */
export function nomeArquivoCsvExclusivos(
  categoria: CategoriaExclusivos | "todas" = "todas",
): string {
  if (!categoria || categoria === "todas")
    return "quantos-carros-exclusivos.csv";
  return "quantos-carros-exclusivos-" + categoria + ".csv";
}
