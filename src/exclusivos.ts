/**
 * Curadoria de marcas exclusivas, superesportivos e alto luxo no Brasil.
 * Contas puras a partir do índice MM — sem DOM e sem inventar totais.
 */

import { normalizar } from "./busca";
import { celulaLider, lideres } from "./comparar";
import { hashCompararMM } from "./comparar-mm-rotas";
import { gerarCsv } from "./csv";
import {
  aplicarComModeloEmParams,
  eModeloSemInformacao,
  somarModelosDefinidos,
} from "./dados-mm";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  aplicarOrdEmParams,
  formatarOrdUrl,
  lerOrdDoHash,
  type DirecaoOrdUrl,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import {
  CHIPS_RARIDADE_EXCLUSIVOS,
  ehFaixaRaridadeExclusivos,
  passaFaixaRaridadeExclusivos,
  rotuloFaixaRaridadeExclusivos,
  type FaixaRaridadeExclusivos,
} from "./exclusivos-raridade";
import { REGIOES } from "./regiao-estado-base";
import { HASH_EXCLUSIVOS, hashMarca, hashModelo, slugNome } from "./rotas";

export { eSemModeloInformado } from "./dados-mm";
export type { FaixaRaridadeExclusivos } from "./exclusivos-raridade";
export {
  CHIPS_RARIDADE_EXCLUSIVOS,
  FAIXAS_RARIDADE_EXCLUSIVOS,
  badgeRaridadeExclusivos,
  badgesPegadaGeografica,
  ehChipRaridadeExclusivos,
  ehFaixaRaridadeExclusivos,
  nivelRaridadeExclusivos,
  passaFaixaRaridadeExclusivos,
  rotuloFaixaRaridadeExclusivos,
  rotuloNivelRaridadeExclusivos,
} from "./exclusivos-raridade";

const SLUGS_REGIAO = new Set(REGIOES.map((r) => r.slug));
const UFS_BRASIL = new Set(REGIOES.flatMap((r) => r.ufs));

/** Marcas com menos unidades que este limiar ganham o selo de raridade. */
export const LIMIAR_RARIDADE = 10;

export type CategoriaExclusivos =
  | "superesportivos"
  | "alto-luxo"
  | "esportivos-iconicos"
  | "eletricos-exclusivos"
  | "motos-exclusivas";

/** As 4 categorias de carros exclusivos (sem motos). */
export const CATEGORIAS_CARROS_EXCLUSIVOS = [
  "superesportivos",
  "alto-luxo",
  "esportivos-iconicos",
  "eletricos-exclusivos",
] as const satisfies readonly CategoriaExclusivos[];

export type CategoriaCarroExclusivo =
  (typeof CATEGORIAS_CARROS_EXCLUSIVOS)[number];

/** Tipo de veículo do recorte de exclusivos. */
export type TipoExclusivo = "carros" | "motos";

/** `true` quando a categoria (ou `"todas"`) é a aba/recorte de motos. */
export function ehCategoriaMoto(
  cat: CategoriaExclusivos | "todas",
): cat is "motos-exclusivas" {
  return cat === "motos-exclusivas";
}

/** `"motos"` só para `motos-exclusivas`; qualquer outro recorte é `"carros"`. */
export function tipoExclusivoDaCategoria(
  cat: CategoriaExclusivos | "todas",
): TipoExclusivo {
  return ehCategoriaMoto(cat) ? "motos" : "carros";
}

/** Rótulos curtos do grupo carro/moto (abas, seções territoriais, filtros). */
export const ROTULO_GRUPO_EXCLUSIVOS: Readonly<Record<TipoExclusivo, string>> =
  {
    carros: "Carros exclusivos",
    motos: "Motos exclusivas",
  };

const SET_CATEGORIAS_CARROS = new Set<string>(CATEGORIAS_CARROS_EXCLUSIVOS);

/**
 * Valores legados de `?ordem=` (ainda lidos/escritos quando equivalem).
 * Preferir {@link EstadoOrdemExclusivos} / colunas clicáveis.
 */
export type OrdemExclusivos = "frota" | "raras" | "nome";

/** Colunas ordenáveis da tabela de marcas em `#/exclusivos`. */
export type ColunaOrdemExclusivos =
  | "marca"
  | "pais"
  | "veiculos"
  | "pct"
  | "modelos"
  | "raridade"
  /** Quantidade de cidades com registro (preencher via geo). */
  | "cidades";

export type EstadoOrdemExclusivos = {
  coluna: ColunaOrdemExclusivos;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_EXCLUSIVOS: {
  valor: ColunaOrdemExclusivos;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "veiculos", rotulo: "Maior frota", crescente: false },
  { valor: "cidades", rotulo: "Mais espalhados (cidades)", crescente: false },
  { valor: "pct", rotulo: "% do segmento", crescente: false },
  { valor: "modelos", rotulo: "Modelos", crescente: false },
  { valor: "raridade", rotulo: "Raridade (selo)", crescente: false },
  { valor: "marca", rotulo: "Ordem alfabética", crescente: true },
  { valor: "pais", rotulo: "País (A–Z)", crescente: true },
];

/** Padrão da tabela: veículos decrescente (maior frota). */
export const ORDEM_EXCLUSIVOS_PADRAO: EstadoOrdemExclusivos = {
  coluna: "veiculos",
  crescente: false,
};

export function ehColunaOrdemExclusivos(v: string): v is ColunaOrdemExclusivos {
  return ORDENS_EXCLUSIVOS.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico/raridade: desc; texto: A–Z). */
export function direcaoInicialOrdemExclusivos(
  coluna: ColunaOrdemExclusivos,
): boolean {
  return ORDENS_EXCLUSIVOS.find((o) => o.valor === coluna)?.crescente ?? false;
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemExclusivos(
  atual: EstadoOrdemExclusivos,
  clicada: ColunaOrdemExclusivos,
): EstadoOrdemExclusivos {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemExclusivos(clicada),
  };
}

/** Converte o legado `frota` / `raras` / `nome` para o estado de colunas. */
export function estadoOrdemDeLegadoExclusivos(
  legado: OrdemExclusivos,
): EstadoOrdemExclusivos {
  if (legado === "nome") return { coluna: "marca", crescente: true };
  if (legado === "raras") return { coluna: "veiculos", crescente: true };
  return { coluna: "veiculos", crescente: false };
}

/**
 * Aceita estado de colunas, legado (`frota`/`raras`/`nome`) ou nome de coluna
 * (com direção padrão). Valores inválidos caem no padrão.
 */
export function normalizarOrdemExclusivos(
  ordem: EstadoOrdemExclusivos | OrdemExclusivos | string,
): EstadoOrdemExclusivos {
  if (typeof ordem === "object" && ordem && "coluna" in ordem) {
    return ehColunaOrdemExclusivos(ordem.coluna)
      ? {
          coluna: ordem.coluna,
          crescente: !!ordem.crescente,
        }
      : { ...ORDEM_EXCLUSIVOS_PADRAO };
  }
  if (ordem === "frota" || ordem === "raras" || ordem === "nome") {
    return estadoOrdemDeLegadoExclusivos(ordem);
  }
  if (ehColunaOrdemExclusivos(ordem)) {
    return {
      coluna: ordem,
      crescente: direcaoInicialOrdemExclusivos(ordem),
    };
  }
  return { ...ORDEM_EXCLUSIVOS_PADRAO };
}

/** Estado de filtros/ordenação da página (além da categoria). */
export interface EstadoExclusivos {
  categoria: CategoriaExclusivos | "todas";
  ordem: EstadoOrdemExclusivos;
  raras: boolean;
  busca: string;
  /** Slug do país de origem (`""` = todos). */
  pais: string;
  /**
   * Ignorar registros `"Sem modelo informado"` ao recalcular totais
   * (`?com_modelo=1`). Desligado por padrão (total oficial SENATRAN).
   */
  comModelo: boolean;
  /** Slug da região IBGE (`""` = todas). Requer geo carregada. */
  regiao: string;
  /** UF (`""` = todos). Requer geo carregada. */
  uf: string;
  /**
   * Município do filtro (`?cidade=`): código IBGE de 7 dígitos ou nome.
   * Requer geo carregada para filtrar. `""` = todas.
   */
  cidade: string;
  /**
   * Faixa de unidades no Brasil (`?raridade=`). Independente de `raras`
   * (limiar editorial &lt; 10).
   */
  faixaRaridade: FaixaRaridadeExclusivos;
  /**
   * Painel de detalhe aberto: `marcaSlug/modeloSlug` (`?detalhe=`).
   * Vazio = nenhum painel.
   */
  detalhe: string;
}

export const ESTADO_EXCLUSIVOS_PADRAO: EstadoExclusivos = {
  categoria: "todas",
  ordem: { ...ORDEM_EXCLUSIVOS_PADRAO },
  raras: false,
  busca: "",
  pais: "",
  comModelo: false,
  regiao: "",
  uf: "",
  cidade: "",
  faixaRaridade: "todos",
  detalhe: "",
};

/** Código IBGE de município (7 dígitos). */
export function ehCodigoIbgeMunicipio(v: string): boolean {
  return /^\d{7}$/.test(v.trim());
}

/**
 * Aliases pt-BR de `?raridade=` → faixa canônica.
 * Chips: `unico` / `de2a5` / `de6a10`. Legado: `ate5` / `ate20` / `acima20`.
 * Aceita `unica`/`ultrarrara`/`rara` e sinônimos dos chips (`2a5`, `6a10`).
 */
const ALIASES_RARIDADE_EXCLUSIVOS: Readonly<
  Record<string, FaixaRaridadeExclusivos>
> = {
  unica: "unico",
  unico: "unico",
  ultrarrara: "ate5",
  ultrararo: "ate5",
  "2a5": "de2a5",
  de2a5: "de2a5",
  "6a10": "de6a10",
  de6a10: "de6a10",
  rara: "ate20",
  raro: "ate20",
  ate5: "ate5",
  ate20: "ate20",
  acima20: "acima20",
};

/** Normaliza `?raridade=` (inclui aliases); inválido → `null`. */
export function normalizarFaixaRaridadeExclusivos(
  bruto: string,
): FaixaRaridadeExclusivos | null {
  const key = bruto.trim().toLowerCase();
  if (!key || key === "todos") return null;
  const alias = ALIASES_RARIDADE_EXCLUSIVOS[key];
  if (alias) return alias;
  return ehFaixaRaridadeExclusivos(key) && key !== "todos" ? key : null;
}

/** Normaliza `?cidade=` (IBGE 7 dígitos ou nome, máx. 80). */
export function normalizarCidadeExclusivos(bruto: string): string {
  const t = bruto.trim();
  if (!t) return "";
  if (ehCodigoIbgeMunicipio(t)) return t;
  return t.slice(0, 80);
}

/** País listado no filtro de `#/exclusivos`. */
export interface PaisExclusivo {
  slug: string;
  nome: string;
  /** Quantidade de marcas do país no recorte. */
  marcas: number;
  /** Soma de veículos das marcas do país. */
  total: number;
}

/**
 * Extrai o país da string de origem curada (parte antes de `" · "`).
 * Ex.: `"Itália · superesportivos"` → `"Itália"`.
 */
export function paisDaOrigem(origem: string): string {
  const i = origem.indexOf(" · ");
  return (i < 0 ? origem : origem.slice(0, i)).trim();
}

/** Slug canônico do país a partir da origem (ex.: `"reino-unido"`). */
export function slugPaisOrigem(origem: string): string {
  return slugNome(paisDaOrigem(origem));
}

/**
 * Partes da origem curada para UI clicável.
 * Ex.: `"Itália · superesportivos"` → país, slug, detalhe e `#/exclusivos?pais=`.
 */
export function partesOrigem(origem: string): {
  pais: string;
  paisSlug: string;
  detalhe: string | null;
  hrefPais: string;
} {
  const i = origem.indexOf(" · ");
  const pais = paisDaOrigem(origem);
  const detalheRaw = i < 0 ? "" : origem.slice(i + 3).trim();
  const detalhe = detalheRaw || null;
  const paisSlug = slugNome(pais);
  const hrefPais = hashExclusivosEstado({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    pais: paisSlug,
  });
  return { pais, paisSlug, detalhe, hrefPais };
}

/**
 * HTML do país de origem como link para `#/exclusivos?pais=<slug>`,
 * preservando o detalhe após `" · "` quando houver.
 */
export function renderizarOrigemClicavel(
  origem: string,
  classeLink = "exc-origem-link",
): string {
  const { pais, detalhe, hrefPais } = partesOrigem(origem);
  let html = `<a class="${classeLink}" href="${esc(hrefPais)}">${esc(pais)}</a>`;
  if (detalhe) html += ` · ${esc(detalhe)}`;
  return html;
}

/**
 * Países únicos presentes nas marcas do recorte, com slug normalizado,
 * ordenados por total de veículos desc (empate: nome A–Z).
 */
export function paisesExclusivos(
  marcas: readonly MarcaExclusiva[],
): PaisExclusivo[] {
  const mapa = new Map<string, PaisExclusivo>();
  for (const m of marcas) {
    const nome = paisDaOrigem(m.origem);
    const slug = slugNome(nome);
    if (!slug) continue;
    const cur = mapa.get(slug);
    if (cur) {
      cur.marcas += 1;
      cur.total += m.total;
    } else {
      mapa.set(slug, { slug, nome, marcas: 1, total: m.total });
    }
  }
  return [...mapa.values()].sort(
    (a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"),
  );
}

/** Nome de exibição do país a partir do slug do catálogo; `null` se desconhecido. */
export function nomePaisExclusivo(slug: string): string | null {
  if (!slug) return null;
  for (const cat of CATALOGO_EXCLUSIVOS) {
    for (const e of cat.marcas) {
      if (slugPaisOrigem(e.origem) === slug) return paisDaOrigem(e.origem);
    }
  }
  return null;
}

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
      { slug: "ruf", nome: "Ruf", origem: "Alemanha · superesportivos" },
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
      {
        slug: "lincoln",
        nome: "Lincoln",
        origem: "EUA · sedãs e SUVs de luxo",
      },
      {
        slug: "infiniti",
        nome: "Infiniti",
        origem: "Japão · divisão de alto luxo",
      },
      {
        slug: "genesis",
        nome: "Genesis",
        origem: "Coreia do Sul · sedãs de alto luxo",
      },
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
      {
        slug: "wiesmann",
        nome: "Wiesmann",
        origem: "Alemanha · roadsters artesanais",
      },
      {
        slug: "jensen",
        nome: "Jensen",
        origem: "Reino Unido · grand tourers clássicos",
      },
      { slug: "lancia", nome: "Lancia", origem: "Itália · clássicos e rali" },
      {
        slug: "abarth",
        nome: "Abarth",
        origem: "Itália · esportivos compactos",
      },
      { slug: "acura", nome: "Acura", origem: "Japão · esportivos e luxo" },
      {
        slug: "miura",
        nome: "Miura",
        origem: "Brasil · esportivos fora-de-série",
      },
      {
        slug: "mp-lafer",
        nome: "MP Lafer",
        origem: "Brasil · conversível fora-de-série",
      },
      {
        slug: "puma",
        nome: "Puma",
        origem: "Brasil · esportivos fora-de-série",
      },
      {
        slug: "santa-matilde",
        nome: "Santa Matilde",
        origem: "Brasil · cupê fora-de-série",
      },
      {
        slug: "lobini",
        nome: "Lobini",
        origem: "Brasil · esportivo artesanal",
      },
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
      {
        slug: "fisker",
        nome: "Fisker",
        origem: "EUA · cupê elétrico de luxo",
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

/** Slugs de país presentes no catálogo curado (para validar `?pais=`). */
const SLUGS_PAIS_CATALOGO: ReadonlySet<string> = (() => {
  const s = new Set<string>();
  for (const cat of CATALOGO_EXCLUSIVOS) {
    for (const e of cat.marcas) {
      const slug = slugPaisOrigem(e.origem);
      if (slug) s.add(slug);
    }
  }
  return s;
})();

/** Comparativos prontos (slugs filtrados contra o índice na hora de montar). */
export const COMPARATIVOS_EXCLUSIVOS: readonly {
  titulo: string;
  slugs: readonly string[];
  tipo: TipoExclusivo;
}[] = [
  {
    titulo: "Ferrari × Lamborghini × McLaren",
    slugs: ["ferrari", "lamborghini", "mclaren"],
    tipo: "carros",
  },
  {
    titulo: "Rolls-Royce × Bentley × Aston Martin",
    slugs: ["rolls-royce", "bentley", "aston-martin"],
    tipo: "carros",
  },
  {
    titulo: "Porsche × Ferrari × Maserati",
    slugs: ["porsche", "ferrari", "maserati"],
    tipo: "carros",
  },
  {
    titulo: "Tesla × Rivian × Zeekr",
    slugs: ["tesla", "rivian", "zeekr"],
    tipo: "carros",
  },
  {
    titulo: "Ducati × MV Agusta × Indian",
    slugs: ["ducati", "mv-agusta", "indian"],
    tipo: "motos",
  },
  {
    titulo: "Harley-Davidson × Triumph × Ducati",
    slugs: ["harley-davidson", "triumph", "ducati"],
    tipo: "motos",
  },
];

/** Rótulos curtos dos chips de subcategoria na aba Carros. */
const ROTULO_CHIP_CARRO: Record<CategoriaCarroExclusivo | "todas", string> = {
  todas: "Todos os carros",
  superesportivos: "Superesportivos",
  "alto-luxo": "Alto luxo",
  "esportivos-iconicos": "Esportivos icônicos",
  "eletricos-exclusivos": "Elétricos exclusivos",
};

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
  /**
   * Municípios com ≥ 1 veículo desta marca no recorte (preenchido quando a
   * geo de exclusivos já carregou o arquivo da marca). Ausente = desconhecido.
   */
  qtdCidades?: number;
  /** UFs com ≥ 1 veículo (mesmo critério de `qtdCidades`). */
  qtdUfs?: number;
  /**
   * Unidades desta marca no município de `?cidade=` (quando o filtro IBGE
   * está ativo e a geo já carregou). Ausente = desconhecido / sem filtro.
   */
  totalLocal?: number;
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
 * Lê filtros/ordenação do hash. Valores inválidos caem no padrão.
 * Retrocompatível com `#/exclusivos`, `?ordem=frota|raras|nome` e
 * `?ordem=<coluna>&dir=asc|desc`.
 */
export function lerEstadoExclusivos(hash: string): EstadoExclusivos {
  const e: EstadoExclusivos = {
    ...ESTADO_EXCLUSIVOS_PADRAO,
    ordem: { ...ORDEM_EXCLUSIVOS_PADRAO },
  };
  if (!ehRotaExclusivos(hash)) return e;
  const p = new URLSearchParams(partesHash(hash)[1]);
  const cat = p.get("cat") ?? "";
  if (IDS_CATEGORIA.has(cat)) e.categoria = cat as CategoriaExclusivos;
  const ordem = p.get("ordem") ?? "";
  const dir = p.get("dir");
  if (ordem === "frota" || ordem === "raras" || ordem === "nome") {
    e.ordem = estadoOrdemDeLegadoExclusivos(ordem);
    if (dir === "asc" || dir === "desc") {
      e.ordem = { ...e.ordem, crescente: dir === "asc" };
    }
  } else if (ehColunaOrdemExclusivos(ordem)) {
    e.ordem = {
      coluna: ordem,
      crescente:
        dir === "asc"
          ? true
          : dir === "desc"
            ? false
            : direcaoInicialOrdemExclusivos(ordem),
    };
  }
  e.raras = p.get("raras") === "1";
  // `?q=` (busca livre) tem prioridade; `?marca=` é atalho canônico das fichas
  // `#/marca` / `#/modelo` para o catálogo filtrado pela marca.
  e.busca = (p.get("q") ?? p.get("marca") ?? "").trim().slice(0, 80);
  const pais = (p.get("pais") ?? "").trim().toLowerCase();
  if (pais && SLUGS_PAIS_CATALOGO.has(pais)) e.pais = pais;
  e.comModelo = p.get("com_modelo") === "1";
  const regiao = (p.get("regiao") ?? "").trim().toLowerCase();
  if (regiao && SLUGS_REGIAO.has(regiao)) e.regiao = regiao;
  const uf = (p.get("uf") ?? "").trim().toUpperCase();
  if (uf && UFS_BRASIL.has(uf)) e.uf = uf;
  e.cidade = normalizarCidadeExclusivos(p.get("cidade") ?? "");
  const faixa = normalizarFaixaRaridadeExclusivos(p.get("raridade") ?? "");
  if (faixa) e.faixaRaridade = faixa;
  const detalhe = (p.get("detalhe") ?? "").trim().toLowerCase();
  if (/^[a-z0-9-]+\/[a-z0-9-]+$/.test(detalhe)) e.detalhe = detalhe;
  return e;
}

/**
 * Lê a categoria do hash. Valores inválidos caem em `"todas"`.
 */
export function lerCategoriaExclusivos(
  hash: string,
): CategoriaExclusivos | "todas" {
  return lerEstadoExclusivos(hash).categoria;
}

/**
 * Serializa a ordenação ativa: omite o padrão (veículos desc); usa aliases
 * legados `raras` / `nome` quando equivalentes; senão `ordem=<coluna>` e
 * `dir=` só quando a direção difere do 1º clique da coluna.
 */
export function serializarOrdemExclusivos(ordem: EstadoOrdemExclusivos): {
  ordem?: string;
  dir?: string;
} {
  const o = normalizarOrdemExclusivos(ordem);
  if (o.coluna === "veiculos" && !o.crescente) return {};
  if (o.coluna === "veiculos" && o.crescente) return { ordem: "raras" };
  if (o.coluna === "marca" && o.crescente) return { ordem: "nome" };
  const padrao = direcaoInicialOrdemExclusivos(o.coluna);
  const out: { ordem: string; dir?: string } = { ordem: o.coluna };
  if (o.crescente !== padrao) out.dir = o.crescente ? "asc" : "desc";
  return out;
}

/**
 * Query params da ordenação das tabelas Cidades líderes / Modelos
 * (aba ativa; nunca misturam Carros ↔ Motos — a troca de aba limpa a query).
 */
export const PARAM_ORD_CIDADES_EXCLUSIVOS = "ord_cidades";
export const PARAM_ORD_MODELOS_EXCLUSIVOS = "ord_modelos";

/** Opções extras de `hashExclusivosEstado` para `?ord_cidades=` / `?ord_modelos=`. */
export type HashExclusivosOrdOpts = {
  /**
   * Hash atual da aba: quando informado, preserva `ord_cidades` / `ord_modelos`
   * que não forem sobrescritos. Sem `hashAtual`, omite os dois (links limpos).
   */
  hashAtual?: string;
  /** `string` define; `null` remove; omitido preserva (se houver `hashAtual`). */
  ordCidades?: string | null;
  /** `string` define; `null` remove; omitido preserva (se houver `hashAtual`). */
  ordModelos?: string | null;
};

function resolverOrdTabelaUrl(
  override: string | null | undefined,
  hashAtual: string | undefined,
  param: string,
): string | null | undefined {
  if (override !== undefined) return override;
  if (!hashAtual || !ehRotaExclusivos(hashAtual)) return null;
  const v = (
    new URLSearchParams(partesHash(hashAtual)[1]).get(param) ?? ""
  ).trim();
  return v || null;
}

/**
 * Hash canônico de `#/exclusivos` com query só quando difere do padrão
 * (`cat`, `ordem`, `dir`, `raras=1`, `q`, `pais`, `com_modelo=1`,
 * `regiao`, `uf`, `cidade`, `raridade`, `detalhe`, `ord_cidades`,
 * `ord_modelos`). Na leitura, `?marca=` é alias de `?q=` (atalhos
 * `#/marca` / `#/modelo`); a serialização continua escrevendo `?q=`.
 */
export function hashExclusivosEstado(
  estado: EstadoExclusivos,
  opts?: HashExclusivosOrdOpts,
): string {
  const p = new URLSearchParams();
  if (estado.categoria && estado.categoria !== "todas")
    p.set("cat", estado.categoria);
  const ser = serializarOrdemExclusivos(estado.ordem);
  if (ser.ordem) p.set("ordem", ser.ordem);
  if (ser.dir) p.set("dir", ser.dir);
  if (estado.raras) p.set("raras", "1");
  const q = estado.busca.trim();
  if (q) p.set("q", q);
  const pais = (estado.pais ?? "").trim();
  if (pais && SLUGS_PAIS_CATALOGO.has(pais)) p.set("pais", pais);
  aplicarComModeloEmParams(p, estado.comModelo);
  const regiao = (estado.regiao ?? "").trim().toLowerCase();
  if (regiao && SLUGS_REGIAO.has(regiao)) p.set("regiao", regiao);
  const uf = (estado.uf ?? "").trim().toUpperCase();
  if (uf && UFS_BRASIL.has(uf)) p.set("uf", uf.toLowerCase());
  const cidade = normalizarCidadeExclusivos(estado.cidade ?? "");
  if (cidade) p.set("cidade", cidade);
  const faixa = estado.faixaRaridade ?? "todos";
  if (faixa !== "todos" && ehFaixaRaridadeExclusivos(faixa))
    p.set("raridade", faixa);
  const detalhe = (estado.detalhe ?? "").trim().toLowerCase();
  if (/^[a-z0-9-]+\/[a-z0-9-]+$/.test(detalhe)) p.set("detalhe", detalhe);
  if (opts) {
    aplicarOrdEmParams(
      p,
      resolverOrdTabelaUrl(
        opts.ordCidades,
        opts.hashAtual,
        PARAM_ORD_CIDADES_EXCLUSIVOS,
      ),
      PARAM_ORD_CIDADES_EXCLUSIVOS,
    );
    aplicarOrdEmParams(
      p,
      resolverOrdTabelaUrl(
        opts.ordModelos,
        opts.hashAtual,
        PARAM_ORD_MODELOS_EXCLUSIVOS,
      ),
      PARAM_ORD_MODELOS_EXCLUSIVOS,
    );
  }
  const qs = p.toString().replace(/\+/g, "%20");
  return qs ? HASH_EXCLUSIVOS + "?" + qs : HASH_EXCLUSIVOS;
}

/** Hash canônico de `#/exclusivos` (com `?cat=` quando filtrado). */
export function hashExclusivos(
  categoria: CategoriaExclusivos | "todas" = "todas",
): string {
  return hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, categoria });
}

/**
 * Atualiza o hash de `#/exclusivos` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 * `?q=` atua só na aba ativa (carros ou motos) — o estado já carrega `cat`.
 * Preserva `?ord_cidades=` / `?ord_modelos=` da URL atual.
 */
export function sincronizarUrlExclusivos(
  estado: EstadoExclusivos,
  deps: {
    hashAtual: string;
    replaceState: (data: unknown, unused: string, url: string) => void;
  } = {
    hashAtual: typeof location !== "undefined" ? location.hash : "",
    replaceState: (data, unused, url) => {
      history.replaceState(data, unused, url);
    },
  },
): string {
  const novo = hashExclusivosEstado(estado, { hashAtual: deps.hashAtual });
  if (novo !== deps.hashAtual) deps.replaceState(null, "", novo);
  return novo;
}

/**
 * Atualiza só `?ord_cidades=` / `?ord_modelos=` via `replaceState`, preservando
 * `?q=` e demais filtros da aba ativa. `string` define; `null` remove (padrão);
 * omitido preserva o valor atual.
 */
export function sincronizarUrlOrdTabelasExclusivos(
  ord: { ordCidades?: string | null; ordModelos?: string | null },
  deps: {
    hashAtual: string;
    replaceState: (data: unknown, unused: string, url: string) => void;
  } = {
    hashAtual: typeof location !== "undefined" ? location.hash : "",
    replaceState: (data, unused, url) => {
      history.replaceState(data, unused, url);
    },
  },
): string {
  const estado = lerEstadoExclusivos(deps.hashAtual);
  const novo = hashExclusivosEstado(estado, {
    hashAtual: deps.hashAtual,
    ordCidades: ord.ordCidades,
    ordModelos: ord.ordModelos,
  });
  if (novo !== deps.hashAtual) deps.replaceState(null, "", novo);
  return novo;
}

function mapaMarcas(indice: IndiceMM): Map<string, Marca> {
  const m = new Map<string, Marca>();
  for (const marca of indice.marcas) m.set(marca.slug, marca);
  return m;
}

/**
 * Entrada genérica do RENAVAM (sem modelo útil para listar).
 * Inclui slug vazio além de {@link eModeloSemInformacao}.
 */
export function modeloGenerico(m: Pick<Modelo, "nome" | "slug">): boolean {
  if (!(m.slug ?? "").trim()) return true;
  return eModeloSemInformacao(m);
}

/**
 * Recalcula totais do recorte excluindo `"Sem modelo informado"`.
 * Marcas que ficam com 0 veículos saem da lista; raridade e resumo
 * acompanham o novo total (ex.: Bugatti 51 → 1).
 */
export function aplicarComModeloExclusivos(
  dados: ExclusivosMontados,
  indice: IndiceMM,
): ExclusivosMontados {
  const porSlug = mapaMarcas(indice);
  const grupos: GrupoExclusivos[] = [];
  for (const g of dados.grupos) {
    const marcas: MarcaExclusiva[] = [];
    for (const marca of g.marcas) {
      const meta = porSlug.get(marca.slug);
      if (!meta) continue;
      const modelos = indice.modelos.filter((m) => m.marca === meta.id);
      const { total } = somarModelosDefinidos(modelos);
      if (!(total > 0)) continue;
      const { topModelos, qtdModelos } = modelosDaMarca(indice, meta.id);
      marcas.push({
        ...marca,
        total,
        raridade: total < LIMIAR_RARIDADE,
        topModelos,
        qtdModelos,
      });
    }
    if (!marcas.length) continue;
    const ordenadas = ordenarMarcas(marcas, "frota");
    grupos.push({
      id: g.id,
      rotulo: g.rotulo,
      marcas: ordenadas,
      maxTotal: ordenadas[0]!.total,
    });
  }
  const marcas = grupos.flatMap((g) => g.marcas).sort(ordenarPorTotal);
  const raridades = marcas.filter((m) => m.raridade);
  return {
    categoria: dados.categoria,
    grupos,
    marcas,
    resumo: {
      totalVeiculos: marcas.reduce((s, m) => s + m.total, 0),
      totalMarcas: marcas.length,
      raridades,
      lider: marcas[0] ?? null,
    },
    comparativos: dados.comparativos.map((c) => ({
      ...c,
      href: hashCompararMM("marcas", c.slugs, { comModelo: true }),
    })),
  };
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

/** % da marca no segmento (frota filtrada); `null` se o total for ≤ 0. */
export function pctSegmentoExclusivo(
  total: number,
  totalSegmento: number,
): number | null {
  if (!(totalSegmento > 0)) return null;
  return (total / totalSegmento) * 100;
}

/**
 * Ordena marcas por qualquer coluna. Nulls (`pct` sem segmento) ficam no fim.
 * Desempate: veículos desc, depois nome A–Z, depois slug.
 * Não muta a lista original.
 */
export function ordenarLinhasMarcasExclusivos(
  marcas: readonly MarcaExclusiva[],
  ordem: EstadoOrdemExclusivos | OrdemExclusivos | string,
  totalSegmento: number,
): MarcaExclusiva[] {
  const { coluna, crescente } = normalizarOrdemExclusivos(ordem);
  const desempate = (a: MarcaExclusiva, b: MarcaExclusiva) =>
    b.total - a.total ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.slug.localeCompare(b.slug, "pt-BR");
  const valorTexto = (m: MarcaExclusiva): string => {
    if (coluna === "marca") return m.nome;
    return paisDaOrigem(m.origem);
  };
  const valorNum = (m: MarcaExclusiva): number | null => {
    if (coluna === "veiculos") return m.total;
    if (coluna === "modelos") return m.qtdModelos;
    if (coluna === "raridade") return m.raridade ? 1 : 0;
    if (coluna === "cidades")
      return m.qtdCidades !== undefined ? m.qtdCidades : null;
    if (coluna === "pct") return pctSegmentoExclusivo(m.total, totalSegmento);
    return null;
  };
  return [...marcas].sort((a, b) => {
    if (coluna === "marca" || coluna === "pais") {
      const c = valorTexto(a).localeCompare(valorTexto(b), "pt-BR");
      return (crescente ? c : -c) || desempate(a, b);
    }
    const va = valorNum(a);
    const vb = valorNum(b);
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    const primario = crescente
      ? (va as number) - (vb as number)
      : (vb as number) - (va as number);
    return primario || desempate(a, b);
  });
}

function ordenarMarcas(
  marcas: readonly MarcaExclusiva[],
  ordem: EstadoOrdemExclusivos | OrdemExclusivos | string,
  totalSegmento?: number,
): MarcaExclusiva[] {
  const total = totalSegmento ?? marcas.reduce((s, m) => s + m.total, 0);
  return ordenarLinhasMarcasExclusivos(marcas, ordem, total);
}

/**
 * Filtro instantâneo por nome de marca, origem, top modelos e/ou local
 * (cidade/UF via `textoLocal` opcional, preenchido pela geo). Insensível a
 * maiúsculas e acentos (NFD). Texto vazio = tudo (cópia rasa).
 */
export function filtrarMarcasExclusivos<
  T extends {
    nome: string;
    origem: string;
    topModelos: readonly { nome: string }[];
    /** Texto normalizado de cidades/UFs/regiões (opcional). */
    textoLocal?: string;
  },
>(linhas: readonly T[], texto: string): T[] {
  const q = normalizar(texto);
  if (!q) return [...linhas];
  return linhas.filter((m) => {
    if (normalizar(m.nome).includes(q)) return true;
    if (normalizar(m.origem).includes(q)) return true;
    if (m.textoLocal && m.textoLocal.includes(q)) return true;
    return m.topModelos.some((mod) => normalizar(mod.nome).includes(q));
  });
}

/**
 * Contagem ao vivo do catálogo de marcas exclusivas.
 * Com filtro ativo: `"Mostrando X de Y marcas"`; sem matches: mensagem clara;
 * sem filtro: `"Y no total"`.
 */
export function textoContagemMarcasExclusivos(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhuma marca corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "marca" : "marcas";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return `${n(total)} no total`;
}

export interface FatiaComposicaoExclusivos {
  id: CategoriaExclusivos;
  rotulo: string;
  /** Quantidade de marcas na categoria (no recorte informado). */
  marcas: number;
  /** Soma de veículos das marcas da categoria. */
  veiculos: number;
  /** Participação em % do total de veículos do recorte. */
  percentual: number;
}

/**
 * Agrega o recorte por categoria do catálogo. Omite categorias com 0 veículos
 * e ordena por frota decrescente (empate: ordem de `CATALOGO_EXCLUSIVOS`).
 * Com lista vazia ou total ≤ 0, devolve `[]`.
 */
export function composicaoCategoriasExclusivas(
  marcas: readonly MarcaExclusiva[],
): FatiaComposicaoExclusivos[] {
  const totalVeiculos = marcas.reduce((s, m) => s + m.total, 0);
  if (!(totalVeiculos > 0)) return [];

  const acumulado = new Map<
    CategoriaExclusivos,
    { marcas: number; veiculos: number }
  >();
  for (const cat of CATALOGO_EXCLUSIVOS) {
    acumulado.set(cat.id, { marcas: 0, veiculos: 0 });
  }
  for (const m of marcas) {
    const slot = acumulado.get(m.categoria);
    if (!slot) continue;
    slot.marcas += 1;
    slot.veiculos += m.total;
  }

  const ordemCat = new Map(
    CATALOGO_EXCLUSIVOS.map((c, i) => [c.id, i] as const),
  );
  const fatias: FatiaComposicaoExclusivos[] = [];
  for (const cat of CATALOGO_EXCLUSIVOS) {
    const slot = acumulado.get(cat.id)!;
    if (!(slot.veiculos > 0)) continue;
    fatias.push({
      id: cat.id,
      rotulo: cat.rotulo,
      marcas: slot.marcas,
      veiculos: slot.veiculos,
      percentual: (slot.veiculos / totalVeiculos) * 100,
    });
  }
  fatias.sort(
    (a, b) =>
      b.veiculos - a.veiculos ||
      (ordemCat.get(a.id) ?? 0) - (ordemCat.get(b.id) ?? 0),
  );
  return fatias;
}

export interface FatiaComposicaoPaisExclusivos {
  slug: string;
  nome: string;
  /** Quantidade de marcas do país no recorte. */
  marcas: number;
  /** Soma de veículos das marcas do país. */
  total: number;
  /** Participação em % do total de veículos do recorte (0–100). */
  pct: number;
}

/**
 * Agrega o recorte por país de origem. Omite países com 0 veículos
 * e ordena por frota decrescente (empate: nome A–Z).
 * Com lista vazia ou total ≤ 0, devolve `[]`.
 */
export function composicaoPaisesExclusivos(
  marcas: readonly MarcaExclusiva[],
): FatiaComposicaoPaisExclusivos[] {
  const paises = paisesExclusivos(marcas).filter((p) => p.total > 0);
  const totalVeiculos = paises.reduce((s, p) => s + p.total, 0);
  if (!(totalVeiculos > 0)) return [];
  return paises.map((p) => ({
    slug: p.slug,
    nome: p.nome,
    marcas: p.marcas,
    total: p.total,
    pct: (p.total / totalVeiculos) * 100,
  }));
}

/**
 * Filtra (país / raridades / busca) e ordena o recorte já montado, recalculando
 * `resumo` e `grupos` (grupos vazios somem). A ordem ativa (coluna + direção)
 * vale para a lista plana e para cada grupo; `% do segmento` usa o total
 * filtrado.
 */
export function filtrarOrdenarExclusivos(
  dados: ExclusivosMontados,
  estado: {
    ordem: EstadoOrdemExclusivos | OrdemExclusivos | string;
    raras: boolean;
    busca: string;
    pais: string;
    faixaRaridade?: FaixaRaridadeExclusivos;
    /**
     * Predicado geo opcional (região/UF). Quando ausente e o filtro geo
     * estiver na URL, o chamador decide se restringe ou espera a geo.
     */
    passaGeo?: (slug: string) => boolean;
    /**
     * Texto local normalizado por slug (cidades/UFs) para a busca `q`
     * também achar exclusivos por município (ex.: "Curitiba", "SC").
     */
    textoLocalPorSlug?: ReadonlyMap<string, string>;
  },
): ExclusivosMontados {
  const pais = (estado.pais ?? "").trim();
  const faixa = estado.faixaRaridade ?? "todos";
  const ordem = normalizarOrdemExclusivos(
    estado.ordem ?? ORDEM_EXCLUSIVOS_PADRAO,
  );
  const filtradosPorGrupo: {
    id: CategoriaExclusivos;
    rotulo: string;
    marcas: MarcaExclusiva[];
  }[] = [];
  for (const g of dados.grupos) {
    const semBusca = g.marcas.filter((m) => {
      if (pais && slugPaisOrigem(m.origem) !== pais) return false;
      if (estado.raras && !m.raridade) return false;
      if (!passaFaixaRaridadeExclusivos(m.total, faixa)) return false;
      if (estado.passaGeo && !estado.passaGeo(m.slug)) return false;
      return true;
    });
    const comLocal = estado.textoLocalPorSlug
      ? semBusca.map((m) => ({
          ...m,
          textoLocal: estado.textoLocalPorSlug!.get(m.slug),
        }))
      : semBusca;
    const marcas = filtrarMarcasExclusivos(comLocal, estado.busca);
    if (!marcas.length) continue;
    filtradosPorGrupo.push({ id: g.id, rotulo: g.rotulo, marcas });
  }

  const marcasFiltradas = filtradosPorGrupo.flatMap((g) => g.marcas);
  const totalVeiculos = marcasFiltradas.reduce((s, m) => s + m.total, 0);
  const grupos: GrupoExclusivos[] = filtradosPorGrupo.map((g) => {
    const marcas = ordenarLinhasMarcasExclusivos(
      g.marcas,
      ordem,
      totalVeiculos,
    );
    return {
      id: g.id,
      rotulo: g.rotulo,
      marcas,
      maxTotal: Math.max(...marcas.map((m) => m.total)),
    };
  });

  const marcas = ordenarLinhasMarcasExclusivos(
    marcasFiltradas,
    ordem,
    totalVeiculos,
  );
  const raridades = marcas.filter((m) => m.raridade);
  const lider =
    ordenarLinhasMarcasExclusivos(
      marcasFiltradas,
      ORDEM_EXCLUSIVOS_PADRAO,
      totalVeiculos,
    )[0] ?? null;

  return {
    categoria: dados.categoria,
    grupos,
    marcas,
    resumo: {
      totalVeiculos,
      totalMarcas: marcas.length,
      raridades,
      lider,
    },
    comparativos: dados.comparativos,
  };
}

/**
 * Atalho para comparar as até 3 primeiras marcas da lista atual.
 * `null` se houver menos de 2 marcas visíveis.
 * Com `comModelo`, preserva `?com_modelo=1` no link do comparador.
 */
export function linkCompararTopExclusivos(
  marcas: readonly MarcaExclusiva[],
  comModelo = false,
): string | null {
  if (marcas.length < 2) return null;
  return hashCompararMM(
    "marcas",
    marcas.slice(0, 3).map((m) => m.slug),
    { comModelo },
  );
}

/** Quantidade padrão na UI de "Modelos mais comuns neste recorte". */
export const LIMITE_MODELOS_PADRAO = 10;

/** Máximo de modelos ao expandir a lista na UI. */
export const LIMITE_MODELOS_EXPANDIDO = 25;

/** Modelo no ranking "mais comuns" do recorte de exclusivos. */
export interface ItemModeloExclusivo {
  modeloId: number;
  marcaSlug: string;
  marcaNome: string;
  modeloSlug: string;
  modeloNome: string;
  total: number;
  href: string;
  hrefMarca: string;
}

/** Colunas ordenáveis da tabela "Modelos mais comuns neste recorte". */
export type ColunaOrdemModelosExclusivos = "modelo" | "marca" | "veiculos";

export type EstadoOrdemModelosExclusivos = {
  coluna: ColunaOrdemModelosExclusivos;
  crescente: boolean;
};

/** Opções do seletor (mobile) e direção padrão no 1º clique. */
export const ORDENS_MODELOS_EXCLUSIVOS: {
  valor: ColunaOrdemModelosExclusivos;
  rotulo: string;
  /** true = A–Z / menor → maior; false = maior → menor. */
  crescente: boolean;
}[] = [
  { valor: "veiculos", rotulo: "Veículos", crescente: false },
  { valor: "modelo", rotulo: "Modelo (A–Z)", crescente: true },
  { valor: "marca", rotulo: "Marca (A–Z)", crescente: true },
];

/** Padrão: mais veículos primeiro. */
export const ORDEM_MODELOS_EXCLUSIVOS_PADRAO: EstadoOrdemModelosExclusivos = {
  coluna: "veiculos",
  crescente: false,
};

/** Colunas válidas de `?ord_modelos=` na tabela de modelos. */
export const COLUNAS_ORD_MODELOS_EXCLUSIVOS: readonly ColunaOrdemModelosExclusivos[] =
  ["modelo", "marca", "veiculos"];

/** Forma URL do padrão (veículos desc). */
export const ORD_MODELOS_EXCLUSIVOS_URL_PADRAO: EstadoOrdUrl<ColunaOrdemModelosExclusivos> =
  {
    coluna: "veiculos",
    direcao: "desc",
  };

export function ehColunaOrdemModelosExclusivos(
  v: string,
): v is ColunaOrdemModelosExclusivos {
  return ORDENS_MODELOS_EXCLUSIVOS.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico: desc; texto: A–Z). */
export function direcaoInicialOrdemModelosExclusivos(
  coluna: ColunaOrdemModelosExclusivos,
): boolean {
  return (
    ORDENS_MODELOS_EXCLUSIVOS.find((o) => o.valor === coluna)?.crescente ??
    false
  );
}

/** Direção padrão da coluna no formato `asc`/`desc` (para `?ord_modelos=`). */
export function direcaoPadraoOrdModelosExclusivos(
  coluna: ColunaOrdemModelosExclusivos,
): DirecaoOrdUrl {
  return direcaoInicialOrdemModelosExclusivos(coluna) ? "asc" : "desc";
}

/**
 * Lê a ordenação da tabela de modelos (`?ord_modelos=`). Coluna inválida →
 * padrão (veículos desc). Fora de `#/exclusivos`, devolve o padrão.
 */
export function lerOrdModelosExclusivos(
  hash: string,
): EstadoOrdemModelosExclusivos {
  if (!ehRotaExclusivos(hash)) return { ...ORDEM_MODELOS_EXCLUSIVOS_PADRAO };
  const u = lerOrdDoHash(
    hash,
    COLUNAS_ORD_MODELOS_EXCLUSIVOS,
    ORD_MODELOS_EXCLUSIVOS_URL_PADRAO,
    direcaoPadraoOrdModelosExclusivos,
    PARAM_ORD_MODELOS_EXCLUSIVOS,
  );
  return { coluna: u.coluna, crescente: u.direcao === "asc" };
}

/**
 * Há `?ord_modelos=` com coluna válida? Usado em testes / deep-link.
 * Inválido / ausente → false.
 */
export function temOrdModelosExclusivosValido(hash: string): boolean {
  if (!ehRotaExclusivos(hash)) return false;
  const raw = (
    new URLSearchParams(partesHash(hash)[1]).get(
      PARAM_ORD_MODELOS_EXCLUSIVOS,
    ) ?? ""
  ).trim();
  if (!raw) return false;
  const m = /^(.*)-(asc|desc)$/i.exec(raw);
  if (m) return ehColunaOrdemModelosExclusivos(m[1]!);
  return ehColunaOrdemModelosExclusivos(raw);
}

/** Serializa ordenação de modelos para `?ord_modelos=` (null = omitir / padrão). */
export function formatarOrdModelosExclusivos(
  estado: EstadoOrdemModelosExclusivos,
): string | null {
  return formatarOrdUrl(
    {
      coluna: estado.coluna,
      direcao: estado.crescente ? "asc" : "desc",
    },
    ORD_MODELOS_EXCLUSIVOS_URL_PADRAO,
    direcaoPadraoOrdModelosExclusivos,
  );
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte.
 */
export function proximaOrdemModelosExclusivos(
  atual: EstadoOrdemModelosExclusivos,
  clicada: ColunaOrdemModelosExclusivos,
): EstadoOrdemModelosExclusivos {
  if (atual.coluna === clicada) {
    return { coluna: clicada, crescente: !atual.crescente };
  }
  return {
    coluna: clicada,
    crescente: direcaoInicialOrdemModelosExclusivos(clicada),
  };
}

/**
 * Ordena linhas de modelos por qualquer coluna. Desempate: veículos desc,
 * marca A–Z, modelo A–Z, id. Não muta a lista original.
 */
export function ordenarLinhasModelosExclusivos(
  itens: readonly ItemModeloExclusivo[],
  ordem: EstadoOrdemModelosExclusivos,
): ItemModeloExclusivo[] {
  const { coluna, crescente } = ordem;
  const desempate = (a: ItemModeloExclusivo, b: ItemModeloExclusivo) =>
    b.total - a.total ||
    a.marcaNome.localeCompare(b.marcaNome, "pt-BR") ||
    a.modeloNome.localeCompare(b.modeloNome, "pt-BR") ||
    a.modeloId - b.modeloId;
  return [...itens].sort((a, b) => {
    if (coluna === "modelo" || coluna === "marca") {
      const ta = coluna === "modelo" ? a.modeloNome : a.marcaNome;
      const tb = coluna === "modelo" ? b.modeloNome : b.marcaNome;
      const c = ta.localeCompare(tb, "pt-BR");
      return (crescente ? c : -c) || desempate(a, b);
    }
    const primario = crescente ? a.total - b.total : b.total - a.total;
    return primario || desempate(a, b);
  });
}

/**
 * Filtro instantâneo por nome de modelo e/ou marca (tabela Modelos em
 * `#/exclusivos`). Insensível a maiúsculas e acentos (NFD). Texto vazio =
 * tudo (cópia rasa). Opera só sobre a lista recebida (já restrita ao modo
 * Carros/Motos e a `?com_modelo=1`).
 */
export function filtrarModelosExclusivos<
  T extends { modeloNome: string; marcaNome: string },
>(linhas: readonly T[], texto: string): T[] {
  const q = normalizar(texto);
  if (!q) return [...linhas];
  return linhas.filter((l) =>
    normalizar(`${l.modeloNome} ${l.marcaNome}`).includes(q),
  );
}

/**
 * Contagem ao vivo da tabela Modelos mais comuns.
 * Com filtro ativo: `"Mostrando X de Y modelos"`; sem matches: mensagem clara;
 * sem filtro: `"Y no total"`.
 */
export function textoContagemModelosExclusivos(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhum modelo corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "modelo" : "modelos";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return `${n(total)} no total`;
}

/**
 * Link do comparador com até 3 modelos na ordem já recebida.
 * Precisa de pelo menos 2 itens.
 */
export function linkCompararTopModelosExclusivos(
  itens: readonly Pick<ItemModeloExclusivo, "marcaSlug" | "modeloSlug">[],
): string | null {
  if (itens.length < 2) return null;
  return hashCompararMM(
    "modelos",
    itens.slice(0, 3).map((x) => `${x.marcaSlug}/${x.modeloSlug}`),
  );
}

export interface TopModelosExclusivos {
  itens: ItemModeloExclusivo[];
  /** Quantidade de modelos distintos no recorte (antes do limite). */
  totalModelos: number;
  /** Hash do comparador com até 3 modelos; `null` se houver menos de 2. */
  compararTop3: string | null;
}

/**
 * Até `limite` modelos mais comuns entre as marcas do recorte (já filtrado).
 * Usa só o índice MM — sem rede. Passe `Infinity` para listar todos (CSV).
 * Com `comModelo`, omite entradas `"Sem modelo informado"`.
 */
export function topModelosExclusivos(
  indice: IndiceMM,
  marcas: readonly MarcaExclusiva[],
  limite = LIMITE_MODELOS_PADRAO,
  comModelo = false,
): TopModelosExclusivos {
  if (!marcas.length) {
    return { itens: [], totalModelos: 0, compararTop3: null };
  }

  const porSlug = new Map(indice.marcas.map((m) => [m.slug, m]));
  const ids = new Set<number>();
  const porId = new Map<number, MarcaExclusiva>();
  for (const marca of marcas) {
    const meta = porSlug.get(marca.slug);
    if (!meta) continue;
    ids.add(meta.id);
    porId.set(meta.id, marca);
  }

  const candidatos: Modelo[] = [];
  for (const m of indice.modelos) {
    if (!ids.has(m.marca) || !(m.total > 0)) continue;
    if (comModelo && eModeloSemInformacao(m)) continue;
    candidatos.push(m);
  }
  candidatos.sort((a, b) => {
    const ma = porId.get(a.marca)!;
    const mb = porId.get(b.marca)!;
    return (
      b.total - a.total ||
      ma.nome.localeCompare(mb.nome, "pt-BR") ||
      a.nome.localeCompare(b.nome, "pt-BR")
    );
  });

  const lim = Math.max(0, limite);
  const top = candidatos.slice(0, lim);
  const itens: ItemModeloExclusivo[] = top.map((m) => {
    const marca = porId.get(m.marca)!;
    return {
      modeloId: m.id,
      marcaSlug: marca.slug,
      marcaNome: marca.nome,
      modeloSlug: m.slug,
      modeloNome: m.nome,
      total: m.total,
      href: hashModelo(marca.slug, m.slug),
      hrefMarca: hashMarca(marca.slug, { comModelo }),
    };
  });

  return {
    itens,
    totalModelos: candidatos.length,
    compararTop3: linkCompararTopModelosExclusivos(itens),
  };
}

/** Rótulo legível da categoria do catálogo de exclusivos. */
export function rotuloCategoriaExclusiva(id: CategoriaExclusivos): string {
  return CATALOGO_EXCLUSIVOS.find((c) => c.id === id)?.rotulo ?? id;
}

function formatarTopModelosCsv(top: readonly TopModeloExclusivo[]): string {
  return top.map((m) => `${m.nome} (${m.total})`).join(" | ");
}

/**
 * Comparativos com pelo menos 2 slugs presentes e com frota > 0.
 * Filtra por tipo: na aba Carros (`"todas"` ou categoria de carro) só
 * comparativos de carros; em `"motos-exclusivas"`, só de motos.
 * Com `comModelo`, os hrefs levam `?com_modelo=1`.
 */
export function montarComparativosExclusivos(
  indice: IndiceMM,
  categoria: CategoriaExclusivos | "todas" = "todas",
  comModelo = false,
): ComparativoExclusivo[] {
  const mapa = mapaMarcas(indice);
  const tipo = tipoExclusivoDaCategoria(categoria);
  const out: ComparativoExclusivo[] = [];
  for (const c of COMPARATIVOS_EXCLUSIVOS) {
    if (c.tipo !== tipo) continue;
    const slugs = c.slugs.filter((s) => {
      const m = mapa.get(s);
      return !!m && m.total > 0;
    });
    if (slugs.length < 2) continue;
    out.push({
      titulo: c.titulo,
      slugs,
      href: hashCompararMM("marcas", slugs, { comModelo }),
    });
  }
  return out;
}

/**
 * Cruza o catálogo curado com `indice.marcas`, ignora slugs ausentes ou
 * `total <= 0`, ordena por frota e calcula o resumo do recorte.
 *
 * `"todas"` = só as 4 categorias de **carros** (nunca mistura motos).
 * `"motos-exclusivas"` = só motos. Demais ids = só aquela categoria de carro.
 */
export function montarExclusivos(
  indice: IndiceMM,
  categoria: CategoriaExclusivos | "todas" = "todas",
): ExclusivosMontados {
  const mapa = mapaMarcas(indice);
  const cats =
    categoria === "todas"
      ? CATALOGO_EXCLUSIVOS.filter((c) => SET_CATEGORIAS_CARROS.has(c.id))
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
    comparativos: montarComparativosExclusivos(indice, categoria),
  };
}

/**
 * Sorteia o slug de uma marca exclusiva. `aleatorio` deve devolver um número
 * em `[0, 1)` (padrão `Math.random`); valores fora disso são clampeados.
 * Com `excluirSlug`, evita repetir essa marca quando houver outra opção.
 */
export function sortearMarcaExclusiva(
  marcas: readonly Pick<MarcaExclusiva, "slug">[],
  excluirSlug?: string,
  aleatorio: () => number = Math.random,
): string | null {
  if (!marcas.length) return null;

  let candidatos = marcas;
  if (excluirSlug !== undefined) {
    const filtradas = marcas.filter((m) => m.slug !== excluirSlug);
    if (!filtradas.length) return null;
    candidatos = filtradas;
  }

  let r = aleatorio();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;

  const i = Math.min(candidatos.length - 1, Math.floor(r * candidatos.length));
  return candidatos[i]?.slug ?? null;
}

/** Mínimo de marcas com frota > 0 para o duelo fazer sentido. */
export const MIN_MARCAS_DUELO_EXCLUSIVOS = 2;

/** Opções do sorteio de duelo em `#/exclusivos`. */
export interface OpcoesSortearDueloExclusivos {
  /**
   * Preserva `?com_modelo=1` no hash de `#/comparar/marcas` quando o filtro
   * Ignorar "Sem modelo informado" estiver ativo.
   */
  comModelo?: boolean;
  /** `() => [0, 1)` para testes determinísticos (padrão `Math.random`). */
  rng?: () => number;
}

function clamparRngExclusivos(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceExclusivos(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngExclusivos(rng) * n));
}

/**
 * Marcas elegíveis ao duelo: slug não vazio e frota > 0 (já refletindo
 * `?com_modelo=1` quando o chamador montou o recorte com esse filtro).
 * Deduplica por slug, preservando a primeira ocorrência.
 */
export function marcasElegiveisDueloExclusivos(
  marcas: readonly Pick<MarcaExclusiva, "slug" | "total">[],
): Pick<MarcaExclusiva, "slug" | "total">[] {
  const out: Pick<MarcaExclusiva, "slug" | "total">[] = [];
  const vistos = new Set<string>();
  for (const m of marcas) {
    const slug = (m.slug ?? "").trim();
    if (!slug || !(m.total > 0) || vistos.has(slug)) continue;
    vistos.add(slug);
    out.push({ slug, total: m.total });
  }
  return out;
}

/**
 * Sorteia 2 marcas distintas com frota > 0 e devolve o hash
 * `#/comparar/marcas?itens=a,b` (+ `&com_modelo=1` se pedido).
 * `null` se houver menos de {@link MIN_MARCAS_DUELO_EXCLUSIVOS} elegíveis.
 *
 * O chamador deve passar só o recorte da aba ativa (carros **ou** motos) —
 * esta função não mistura tipos; só escolhe entre as marcas fornecidas.
 */
export function sortearDueloExclusivos(
  marcas: readonly Pick<MarcaExclusiva, "slug" | "total">[],
  opcoes: OpcoesSortearDueloExclusivos = {},
): string | null {
  const elegiveis = marcasElegiveisDueloExclusivos(marcas);
  if (elegiveis.length < MIN_MARCAS_DUELO_EXCLUSIVOS) return null;

  const rng = opcoes.rng ?? Math.random;
  const i = escolherIndiceExclusivos(elegiveis.length, rng);
  const primeira = elegiveis[i]!;
  const resto = elegiveis.filter((_, j) => j !== i);
  const j = escolherIndiceExclusivos(resto.length, rng);
  const segunda = resto[j];
  if (!segunda) return null;

  return hashCompararMM("marcas", [primeira.slug, segunda.slug], {
    comModelo: opcoes.comModelo === true,
  });
}

/** Só exibe o atalho quando há pelo menos 2 marcas elegíveis. */
export function temMarcasParaDueloExclusivos(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_MARCAS_DUELO_EXCLUSIVOS;
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Marca aleatória).
 * Devolve string vazia se `qtdMarcas` for menor que 2.
 * Texto/aria refletem a aba ativa (carros ou motos).
 */
export function botaoSortearDueloExclusivos(
  qtdMarcas: number,
  tipo: TipoExclusivo,
  dataAttr = "data-exc-duelo",
): string {
  if (!temMarcasParaDueloExclusivos(qtdMarcas)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  const deMotos = tipo === "motos";
  const tip = deMotos
    ? "Sortear duas marcas de motos exclusivas distintas para comparar"
    : "Sortear duas marcas de carros exclusivos distintas para comparar";
  const aria = deMotos
    ? "Sortear duelo entre duas motos exclusivas"
    : "Sortear duelo entre dois carros exclusivos";
  return (
    `<button type="button" class="copiar-link" ${attr} data-sortear-duelo ` +
    `title="${esc(tip)}" aria-label="${esc(aria)}">Sortear duelo</button>`
  );
}

/** Mínimo de modelos válidos para o duelo de modelos em `#/exclusivos`. */
export const MIN_MODELOS_DUELO_EXCLUSIVOS = 2;

/** Entrada mínima para sorteio de modelos na seção Modelos de `#/exclusivos`. */
export type ModeloParaSorteioExclusivos = Pick<
  ItemModeloExclusivo,
  "marcaSlug" | "modeloSlug" | "modeloNome"
> & { total?: number };

/**
 * Modelos elegíveis ao sorteio: sempre exclui `"Sem modelo informado"`
 * (mesmo com `?com_modelo=0`), exige slugs não vazios e frota &gt; 0 quando
 * `total` é informado. Deduplica por `marcaSlug/modeloSlug`.
 *
 * O chamador deve passar só o recorte da aba ativa (carros **ou** motos) —
 * esta função não mistura tipos; só filtra as linhas fornecidas.
 */
export function modelosElegiveisSorteioExclusivos(
  linhas: readonly ModeloParaSorteioExclusivos[],
): ModeloParaSorteioExclusivos[] {
  const out: ModeloParaSorteioExclusivos[] = [];
  const vistos = new Set<string>();
  for (const m of linhas) {
    const marcaSlug = (m.marcaSlug ?? "").trim();
    const modeloSlug = (m.modeloSlug ?? "").trim();
    if (!marcaSlug || !modeloSlug) continue;
    if (modeloGenerico({ nome: m.modeloNome, slug: modeloSlug })) continue;
    if (m.total !== undefined && !(m.total > 0)) continue;
    const chave = `${marcaSlug}/${modeloSlug}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    out.push({
      marcaSlug,
      modeloSlug,
      modeloNome: m.modeloNome,
      ...(m.total !== undefined ? { total: m.total } : {}),
    });
  }
  return out;
}

/** Só exibe o atalho de duelo quando há pelo menos 2 modelos válidos. */
export function temModelosParaDueloExclusivos(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_MODELOS_DUELO_EXCLUSIVOS;
}

/** Opções do sorteio de modelo exclusivo (anti-repetição + RNG injetável). */
export interface OpcoesSortearModeloExclusivo {
  /** Chave `marca/modelo` do último sorteio — ignorada se só houver 1 elegível. */
  excluirChave?: string;
  /** `() => [0, 1)` para testes determinísticos (padrão `Math.random`). */
  rng?: () => number;
}

/**
 * Sorteia um modelo válido do recorte e devolve `#/modelo/<marca>/<modelo>`.
 * Sempre exclui `"Sem modelo informado"`. Com ≥ 2 elegíveis, evita repetir
 * `excluirChave`. `null` se não houver elegível.
 *
 * O 2º argumento aceita `() => number` (legado) ou {@link OpcoesSortearModeloExclusivo}.
 */
export function sortearModeloExclusivo(
  linhas: readonly ModeloParaSorteioExclusivos[],
  rngOuOpcoes: (() => number) | OpcoesSortearModeloExclusivo = Math.random,
): string | null {
  const opcoes: OpcoesSortearModeloExclusivo =
    typeof rngOuOpcoes === "function" ? { rng: rngOuOpcoes } : rngOuOpcoes;
  let elegiveis = modelosElegiveisSorteioExclusivos(linhas);
  if (!elegiveis.length) return null;

  const excluir = (opcoes.excluirChave ?? "").trim();
  if (excluir && elegiveis.length >= 2) {
    const semUltimo = elegiveis.filter(
      (m) => `${m.marcaSlug}/${m.modeloSlug}` !== excluir,
    );
    if (semUltimo.length) elegiveis = semUltimo;
  }

  const rng = opcoes.rng ?? Math.random;
  const i = escolherIndiceExclusivos(elegiveis.length, rng);
  const escolhido = elegiveis[i];
  if (!escolhido) return null;
  return hashModelo(escolhido.marcaSlug, escolhido.modeloSlug);
}

/**
 * Sorteia 2 modelos distintos e válidos e devolve
 * `#/comparar/modelos?itens=<marca/modelo>,…`. Sempre exclui
 * `"Sem modelo informado"`. `null` se houver menos de
 * {@link MIN_MODELOS_DUELO_EXCLUSIVOS} elegíveis.
 */
export function sortearDueloModelosExclusivos(
  linhas: readonly ModeloParaSorteioExclusivos[],
  rng: () => number = Math.random,
): string | null {
  const elegiveis = modelosElegiveisSorteioExclusivos(linhas);
  if (elegiveis.length < MIN_MODELOS_DUELO_EXCLUSIVOS) return null;

  const i = escolherIndiceExclusivos(elegiveis.length, rng);
  const primeiro = elegiveis[i]!;
  const resto = elegiveis.filter((_, j) => j !== i);
  const j = escolherIndiceExclusivos(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashCompararMM("modelos", [
    `${primeiro.marcaSlug}/${primeiro.modeloSlug}`,
    `${segundo.marcaSlug}/${segundo.modeloSlug}`,
  ]);
}

/**
 * Botão discreto "Sortear duelo" para a seção de modelos (estilo Copiar link /
 * Marca aleatória / {@link botaoSortearDueloExclusivos}).
 * Devolve string vazia se houver menos de 2 modelos válidos no recorte
 * (sempre excluindo `"Sem modelo informado"`).
 */
export function botaoSortearDueloModelosExclusivos(
  linhas: readonly ModeloParaSorteioExclusivos[],
  dataAttr = "data-exc-modelos-duelo",
): string {
  const qtd = modelosElegiveisSorteioExclusivos(linhas).length;
  if (!temModelosParaDueloExclusivos(qtd)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="copiar-link" ${attr} data-sortear-duelo ` +
    `title="Sortear dois modelos distintos deste recorte para comparar" ` +
    `aria-label="Sortear duelo entre dois modelos">Sortear duelo</button>`
  );
}

/**
 * Botão discreto "Modelo aleatório" na seção de modelos de `#/exclusivos`.
 * Devolve string vazia se não houver modelo válido (sempre excluindo
 * `"Sem modelo informado"`).
 */
export function botaoModeloAleatorioExclusivos(
  linhas: readonly ModeloParaSorteioExclusivos[],
  dataAttr = "data-exc-modelo-aleatorio",
): string {
  const qtd = modelosElegiveisSorteioExclusivos(linhas).length;
  if (!(Number.isFinite(qtd) && qtd >= 1)) return "";
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  const tip = "Abrir um modelo aleatório deste recorte";
  return (
    `<button type="button" class="copiar-link" ${attr} ` +
    `title="${esc(tip)}" aria-label="${esc(tip)}">` +
    `Modelo aleatório</button>`
  );
}

/** Chip de filtro por categoria na página. */
export interface ChipCategoriaExclusivos {
  id: CategoriaExclusivos | "todas";
  rotulo: string;
  href: string;
  ativo: boolean;
}

/** Chip rápido de faixa de raridade (`?raridade=`). */
export interface ChipRaridadeExclusivos {
  id: FaixaRaridadeExclusivos;
  rotulo: string;
  href: string;
  ativo: boolean;
}

/**
 * Chips de subcategoria da aba **Carros** (sem "Motos exclusivas").
 * Na aba Motos a UI não exibe estes chips.
 */
export function chipsCategoriaExclusivos(
  estado: EstadoExclusivos | CategoriaExclusivos | "todas",
): ChipCategoriaExclusivos[] {
  const atual: EstadoExclusivos =
    typeof estado === "string"
      ? { ...ESTADO_EXCLUSIVOS_PADRAO, categoria: estado }
      : estado;
  const catsCarros = CATALOGO_EXCLUSIVOS.filter((c) =>
    SET_CATEGORIAS_CARROS.has(c.id),
  );
  return [
    {
      id: "todas",
      rotulo: ROTULO_CHIP_CARRO.todas,
      href: hashExclusivosEstado({ ...atual, categoria: "todas" }),
      ativo: atual.categoria === "todas",
    },
    ...catsCarros.map((c) => ({
      id: c.id as CategoriaExclusivos | "todas",
      rotulo: ROTULO_CHIP_CARRO[c.id as CategoriaCarroExclusivo] ?? c.rotulo,
      href: hashExclusivosEstado({ ...atual, categoria: c.id }),
      ativo: atual.categoria === c.id,
    })),
  ];
}

/**
 * Chips rápidos de raridade da listagem principal (Todos · 1 · 2–5 · 6–10).
 * Preserva os demais filtros da aba ativa; nunca mistura carros e motos
 * (a categoria já está no `estado`).
 */
export function chipsRaridadeExclusivos(
  estado: EstadoExclusivos,
): ChipRaridadeExclusivos[] {
  const atual = estado.faixaRaridade ?? "todos";
  return CHIPS_RARIDADE_EXCLUSIVOS.map((f) => ({
    id: f.valor,
    rotulo: f.rotulo,
    href: hashExclusivosEstado({ ...estado, faixaRaridade: f.valor }),
    // Legado (ate5/ate20/acima20) não marca chip rápido — só "Todos" quando
    // a faixa ativa é exatamente um dos chips.
    ativo: atual === f.valor,
  }));
}

/**
 * Busca textual e/ou faixa de raridade ativos? Usado na contagem ao vivo
 * (`aria-live`) da listagem principal.
 */
export function filtrandoListagemExclusivos(estado: EstadoExclusivos): boolean {
  return (
    estado.busca.trim() !== "" || (estado.faixaRaridade ?? "todos") !== "todos"
  );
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
    rotuloCategoriaExclusiva(m.categoria),
    m.origem,
    m.total,
    m.qtdModelos,
    formatarTopModelosCsv(m.topModelos),
    m.raridade ? "sim" : "nao",
    mes,
  ]);
  return gerarCsv(COLUNAS_CSV_EXCLUSIVOS, linhas);
}

/**
 * Slug seguro/curto da busca textual para nomes de arquivo (CSV/PNG).
 * Vazio quando a consulta está em branco. Ex.: `"Ferrari!"` → `"ferrari"`.
 */
export function slugBuscaExclusivos(consulta: string, maxLen = 40): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/**
 * Nome do arquivo CSV conforme categoria, país, `?com_modelo=1` e busca (`?q=`).
 * Ex.: `quantos-carros-exclusivos-italia.csv`,
 * `quantos-carros-exclusivos-superesportivos-italia.csv`,
 * `quantos-carros-exclusivos-ferrari.csv`.
 */
export function nomeArquivoCsvExclusivos(
  categoria: CategoriaExclusivos | "todas" = "todas",
  pais = "",
  comModelo = false,
  busca = "",
): string {
  const partes = ["quantos-carros-exclusivos"];
  if (categoria && categoria !== "todas") partes.push(categoria);
  const p = pais.trim();
  if (p) partes.push(p);
  if (comModelo) partes.push("com-modelo");
  const slugBusca = slugBuscaExclusivos(busca);
  if (slugBusca) partes.push(slugBusca);
  return partes.join("-") + ".csv";
}

/**
 * Monta o recorte de exclusivos já com `com_modelo` aplicado quando pedido.
 * Use antes de `filtrarOrdenarExclusivos`.
 */
export function montarExclusivosEstado(
  indice: IndiceMM,
  estado: Pick<EstadoExclusivos, "categoria" | "comModelo">,
): ExclusivosMontados {
  const base = montarExclusivos(indice, estado.categoria);
  return estado.comModelo ? aplicarComModeloExclusivos(base, indice) : base;
}

const COLUNAS_CSV_MODELOS_EXCLUSIVOS = [
  "posicao",
  "marca",
  "modelo",
  "categoria",
  "origem",
  "veiculos",
  "mes_referencia",
] as const;

/**
 * CSV a partir de uma lista já filtrada/ordenada de modelos (UTF-8 com BOM, `;`).
 * Uma linha por item na ordem recebida — sem truncar em 10/25.
 */
export function csvLinhasModelosExclusivos(
  itens: readonly ItemModeloExclusivo[],
  marcas: readonly MarcaExclusiva[],
  mes: string,
): string {
  const porSlug = new Map(marcas.map((m) => [m.slug, m]));
  const linhas = itens.map((item, i) => {
    const marca = porSlug.get(item.marcaSlug);
    return [
      i + 1,
      item.marcaNome,
      item.modeloNome,
      marca ? rotuloCategoriaExclusiva(marca.categoria) : "",
      marca?.origem ?? "",
      item.total,
      mes,
    ];
  });
  return gerarCsv(COLUNAS_CSV_MODELOS_EXCLUSIVOS, linhas);
}

/**
 * CSV de todos os modelos do recorte de `#/exclusivos` (UTF-8 com BOM, `;`).
 * Uma linha por modelo na ordem ativa — sem truncar em 10/25.
 * Com `filtro`, exporta só as linhas que passam no filtro de modelo/marca.
 */
export function csvModelosExclusivos(
  indice: IndiceMM,
  marcas: readonly MarcaExclusiva[],
  comModelo = false,
  ordem: EstadoOrdemModelosExclusivos = ORDEM_MODELOS_EXCLUSIVOS_PADRAO,
  filtro = "",
): string {
  const { itens } = topModelosExclusivos(indice, marcas, Infinity, comModelo);
  const filtrados = filtrarModelosExclusivos(itens, filtro);
  const ordenados = ordenarLinhasModelosExclusivos(filtrados, ordem);
  return csvLinhasModelosExclusivos(ordenados, marcas, indice.mes || "");
}

/**
 * Nome do arquivo CSV de modelos conforme filtros do recorte, busca da tabela
 * e mês. Ex.: `quantos-carros-exclusivos-modelos-2026-01.csv`,
 * `quantos-carros-exclusivos-modelos-superesportivos-italia-raras-2026-01.csv`,
 * `quantos-carros-exclusivos-modelos-ferrari-488-2026-02.csv`.
 * Sem busca (omitida/vazia em `estado.busca`): idêntico ao comportamento anterior.
 */
export function nomeArquivoCsvModelosExclusivos(
  estado: EstadoExclusivos,
  mes: string,
): string {
  const partes = ["quantos-carros-exclusivos-modelos"];
  if (estado.categoria && estado.categoria !== "todas")
    partes.push(estado.categoria);
  const pais = (estado.pais ?? "").trim();
  if (pais) partes.push(pais);
  if (estado.raras) partes.push("raras");
  if (estado.comModelo) partes.push("com-modelo");
  const busca = slugBuscaExclusivos(estado.busca ?? "");
  if (busca) partes.push(busca);
  const ref = mes.trim();
  if (ref) partes.push(ref);
  return partes.join("-") + ".csv";
}

/** Item do catálogo curado com href da categoria em `#/exclusivos`. */
export interface ItemCatalogoExclusivo {
  slug: string;
  nomeExibicao: string;
  categoria: CategoriaExclusivos;
  rotuloCategoria: string;
  origem: string;
  /** País extraído de `origem` (antes de `" · "`). */
  pais: string;
  /** Slug canônico do país para `?pais=`. */
  paisSlug: string;
  /** Hash `#/exclusivos?pais=<slug>` (sem request). */
  hrefPais: string;
  hrefCategoria: string;
}

/**
 * Se `slug` pertence ao catálogo de exclusivos, devolve metadados curados;
 * senão `null` (marcas comuns ficam sem selo).
 */
export function buscarCatalogoExclusivo(
  slug: string,
): ItemCatalogoExclusivo | null {
  for (const cat of CATALOGO_EXCLUSIVOS) {
    for (const e of cat.marcas) {
      if (e.slug !== slug) continue;
      const partes = partesOrigem(e.origem);
      return {
        slug: e.slug,
        nomeExibicao: e.nome,
        categoria: cat.id,
        rotuloCategoria: cat.rotulo,
        origem: e.origem,
        pais: partes.pais,
        paisSlug: partes.paisSlug,
        hrefPais: partes.hrefPais,
        hrefCategoria: hashExclusivos(cat.id),
      };
    }
  }
  return null;
}

/**
 * Aceita slug de marca (`ferrari`) ou chave de modelo do comparador
 * (`porsche/911`). Extrai a marca e consulta o catálogo — sem request.
 */
export function buscarCatalogoExclusivoDeChave(
  chave: string,
): ItemCatalogoExclusivo | null {
  const barra = chave.indexOf("/");
  const slug = barra === -1 ? chave : chave.slice(0, barra);
  return buscarCatalogoExclusivo(slug);
}

export interface VizinhaExclusiva {
  slug: string;
  nome: string;
  total: number;
}

export interface VizinhasExclusivas {
  vizinhas: VizinhaExclusiva[];
  /** Hash para comparar a marca com até 2 irmãs da mesma categoria. */
  compararConcorrentes: string | null;
}

/**
 * Outras marcas da mesma categoria (com frota > 0 no índice), ordenadas por
 * total desc. `null` se `slug` não for do catálogo de exclusivos.
 * Com `comModelo`, o link de comparar leva `?com_modelo=1`.
 */
export function vizinhasExclusivas(
  indice: IndiceMM,
  slug: string,
  limite = 6,
  comModelo = false,
): VizinhasExclusivas | null {
  const info = buscarCatalogoExclusivo(slug);
  if (!info) return null;

  const cat = CATALOGO_EXCLUSIVOS.find((c) => c.id === info.categoria);
  if (!cat) return null;

  const mapa = mapaMarcas(indice);
  const vizinhas: VizinhaExclusiva[] = [];
  for (const e of cat.marcas) {
    if (e.slug === slug) continue;
    const m = mapa.get(e.slug);
    if (!m || m.total <= 0) continue;
    vizinhas.push({ slug: e.slug, nome: e.nome, total: m.total });
  }
  vizinhas.sort(
    (a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const limitadas = vizinhas.slice(0, Math.max(0, limite));
  const compararConcorrentes =
    limitadas.length >= 1
      ? hashCompararMM(
          "marcas",
          [slug, ...limitadas.slice(0, 2).map((v) => v.slug)],
          { comModelo },
        )
      : null;

  return { vizinhas: limitadas, compararConcorrentes };
}

export interface MarcaExclusivaLugar {
  slug: string;
  nome: string;
  categoria: CategoriaExclusivos;
  rotuloCategoria: string;
  total: number;
}

export interface ExclusivosDoLugar {
  total: number;
  marcas: MarcaExclusivaLugar[];
  /** Hash para comparar as até 3 primeiras; `null` se houver menos de 2. */
  compararTop: string | null;
}

/**
 * Recalcula total e Comparar top a partir de uma lista já filtrada/ordenada.
 */
function fecharExclusivosDoLugar(
  marcas: MarcaExclusivaLugar[],
): ExclusivosDoLugar {
  const total = marcas.reduce((s, m) => s + m.total, 0);
  const compararTop =
    marcas.length >= 2
      ? hashCompararMM(
          "marcas",
          marcas.slice(0, 3).map((m) => m.slug),
        )
      : null;
  return { total, marcas, compararTop };
}

/**
 * Cruza o mapa marca→quantidade de um lugar com o catálogo de exclusivos.
 * Ignora marcas comuns e quantidades `<= 0`. Sem rede — só o índice e o mapa.
 */
export function exclusivosDoLugar(
  indice: IndiceMM,
  porMarca: ReadonlyMap<number, number>,
): ExclusivosDoLugar {
  const marcas: MarcaExclusivaLugar[] = [];
  for (const [id, qtd] of porMarca) {
    if (qtd <= 0) continue;
    const marca = indice.marcas[id];
    if (!marca) continue;
    const cat = buscarCatalogoExclusivo(marca.slug);
    if (!cat) continue;
    marcas.push({
      slug: cat.slug,
      nome: cat.nomeExibicao,
      categoria: cat.categoria,
      rotuloCategoria: cat.rotuloCategoria,
      total: qtd,
    });
  }
  marcas.sort(
    (a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return fecharExclusivosDoLugar(marcas);
}

/**
 * Filtra o resultado de `exclusivosDoLugar` / `exclusivosDoBrasil` para um
 * só grupo (carros ou motos), recalculando total e Comparar top.
 * Nunca mistura Ferrari com Harley-Davidson no mesmo total/top N.
 */
export function filtrarExclusivosPorGrupo(
  resultado: ExclusivosDoLugar,
  grupo: TipoExclusivo,
): ExclusivosDoLugar {
  return fecharExclusivosDoLugar(
    resultado.marcas.filter(
      (m) => tipoExclusivoDaCategoria(m.categoria) === grupo,
    ),
  );
}

/** Título de seção territorial: `"Carros exclusivos no Brasil"`, etc. */
export function tituloExclusivosLugar(
  grupo: TipoExclusivo,
  lugar: string,
): string {
  return `${ROTULO_GRUPO_EXCLUSIVOS[grupo]} ${lugar}`;
}

/** Hash `#/exclusivos` (carros) ou `#/exclusivos?cat=motos-exclusivas`. */
export function hashExclusivosDoGrupo(grupo: TipoExclusivo): string {
  return hashExclusivos(grupo === "motos" ? "motos-exclusivas" : "todas");
}

/**
 * Deep-link de carros exclusivos num município (`#/exclusivos?cidade=<ibge>`).
 * Mantém carros (aba padrão); nunca mistura com motos.
 */
export function hashExclusivosCidade(codigoIbge: string): string {
  const cidade = normalizarCidadeExclusivos(codigoIbge);
  if (!cidade) return HASH_EXCLUSIVOS;
  return hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, cidade });
}

/**
 * Deep-link de carros exclusivos num estado (`#/exclusivos?uf=<UF>`).
 * Mantém carros (aba padrão); nunca mistura com motos.
 */
export function hashExclusivosUf(uf: string): string {
  const u = uf.trim().toUpperCase();
  if (!u || !UFS_BRASIL.has(u)) return HASH_EXCLUSIVOS;
  return hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, uf: u });
}

/**
 * Deep-link de carros exclusivos numa região (`#/exclusivos?regiao=<slug>`).
 */
export function hashExclusivosRegiao(slug: string): string {
  const regiao = slug.trim().toLowerCase();
  if (!regiao || !SLUGS_REGIAO.has(regiao)) return HASH_EXCLUSIVOS;
  return hashExclusivosEstado({ ...ESTADO_EXCLUSIVOS_PADRAO, regiao });
}

/** Há algum filtro territorial / raridade / busca ativo (além da aba)? */
export function temFiltroExclusivosAtivo(estado: EstadoExclusivos): boolean {
  return (
    estado.raras ||
    estado.comModelo ||
    estado.busca.trim() !== "" ||
    estado.pais.trim() !== "" ||
    estado.regiao.trim() !== "" ||
    estado.uf.trim() !== "" ||
    estado.cidade.trim() !== "" ||
    estado.faixaRaridade !== "todos"
  );
}

/**
 * Título curto pt-BR para SEO / Compartilhar a partir dos filtros ativos.
 * Ex.: `"Carros exclusivos em Curitiba (PR)"`, `"Motos exclusivas · Único no Brasil"`.
 */
export function tituloSeoExclusivos(
  estado: EstadoExclusivos,
  ctx: {
    nomeCidade?: string | null;
    ufCidade?: string | null;
    nomeRegiao?: string | null;
  } = {},
): string {
  const base = ehCategoriaMoto(estado.categoria)
    ? "Motos exclusivas"
    : "Carros exclusivos";
  const partes: string[] = [];
  const cidade = estado.cidade.trim();
  if (cidade) {
    const nome = (ctx.nomeCidade ?? "").trim();
    const uf = (ctx.ufCidade ?? "").trim().toUpperCase();
    if (nome && uf) partes.push(`em ${nome} (${uf})`);
    else if (nome) partes.push(`em ${nome}`);
    else if (ehCodigoIbgeMunicipio(cidade))
      partes.push(`no município ${cidade}`);
    else partes.push(`em ${cidade}`);
  } else if (estado.uf.trim()) {
    partes.push(`em ${estado.uf.trim().toUpperCase()}`);
  } else if (estado.regiao.trim()) {
    const nome = (ctx.nomeRegiao ?? "").trim() || estado.regiao;
    partes.push(`na região ${nome}`);
  }
  if (estado.faixaRaridade !== "todos") {
    partes.push(rotuloFaixaRaridadeExclusivos(estado.faixaRaridade));
  }
  if (estado.pais.trim()) {
    const nome = nomePaisExclusivo(estado.pais) ?? estado.pais;
    partes.push(nome);
  }
  if (estado.busca.trim()) partes.push(`“${estado.busca.trim()}”`);
  if (!partes.length) return base;
  // "em X" já tem preposição; demais usam "·".
  if (
    partes[0]!.startsWith("em ") ||
    partes[0]!.startsWith("na ") ||
    partes[0]!.startsWith("no ")
  ) {
    return `${base} ${partes.join(" · ")}`;
  }
  return `${base} · ${partes.join(" · ")}`;
}

/**
 * Descrição curta pt-BR para SEO / Compartilhar (sem inventar números).
 */
export function descricaoSeoExclusivos(
  estado: EstadoExclusivos,
  ctx: {
    nomeCidade?: string | null;
    ufCidade?: string | null;
    nomeRegiao?: string | null;
  } = {},
): string {
  const tipo = ehCategoriaMoto(estado.categoria)
    ? "motos exclusivas"
    : "carros exclusivos";
  const lugar = (() => {
    const cidade = estado.cidade.trim();
    if (cidade) {
      const nome = (ctx.nomeCidade ?? "").trim();
      const uf = (ctx.ufCidade ?? "").trim().toUpperCase();
      if (nome && uf) return ` em ${nome} (${uf})`;
      if (nome) return ` em ${nome}`;
      if (ehCodigoIbgeMunicipio(cidade)) return ` no município IBGE ${cidade}`;
      return ` em ${cidade}`;
    }
    if (estado.uf.trim()) return ` em ${estado.uf.trim().toUpperCase()}`;
    if (estado.regiao.trim()) {
      const nome = (ctx.nomeRegiao ?? "").trim() || estado.regiao;
      return ` na região ${nome}`;
    }
    return " no Brasil";
  })();
  const extra: string[] = [];
  if (estado.faixaRaridade !== "todos") {
    extra.push(
      rotuloFaixaRaridadeExclusivos(estado.faixaRaridade).toLowerCase(),
    );
  }
  if (estado.pais.trim()) {
    extra.push(nomePaisExclusivo(estado.pais) ?? estado.pais);
  }
  const filtro = extra.length > 0 ? ` Filtro: ${extra.join("; ")}.` : "";
  return (
    `Veículos exclusivos SENATRAN: ${tipo}${lugar}.` +
    filtro +
    " Carros e motos em abas separadas, sem misturar totais."
  );
}

/**
 * Marcas exclusivas no Brasil a partir dos totais nacionais do índice MM.
 * Sem rede — só `indice.marcas`.
 */
export function exclusivosDoBrasil(indice: IndiceMM): ExclusivosDoLugar {
  const mapa = new Map<number, number>();
  for (const marca of indice.marcas) mapa.set(marca.id, marca.total);
  return exclusivosDoLugar(indice, mapa);
}

export interface LinhaExclusivosComparacao {
  slug: string;
  nome: string;
  valores: number[];
}

export interface ComparacaoExclusivosCidades {
  totais: number[];
  qtdMarcas: number[];
  /** Quantas marcas exclusivas distintas existem no conjunto das cidades. */
  totalMarcasEncontradas: number;
  /** Até `limite` marcas com soma > 0, ordenadas pela soma (desc). */
  linhas: LinhaExclusivosComparacao[];
}

/**
 * Compara marcas exclusivas entre cidades a partir dos mapas marca→qtd já
 * carregados (sem rede). `null` em `mapasPorMarca[i]` = cidade sem dados.
 * Com `grupo`, só inclui carros ou só motos (nunca mistura os dois).
 */
export function compararExclusivosCidades(
  indice: IndiceMM,
  mapasPorMarca: readonly (ReadonlyMap<number, number> | null)[],
  limite = 12,
  grupo?: TipoExclusivo,
): ComparacaoExclusivosCidades {
  const n = mapasPorMarca.length;
  const totais = Array.from({ length: n }, () => 0);
  const qtdMarcas = Array.from({ length: n }, () => 0);
  const porSlug = new Map<string, { nome: string; valores: number[] }>();

  for (let i = 0; i < n; i++) {
    const mapa = mapasPorMarca[i];
    if (!mapa) continue;
    for (const [id, qtd] of mapa) {
      if (qtd <= 0) continue;
      const marca = indice.marcas[id];
      if (!marca) continue;
      const cat = buscarCatalogoExclusivo(marca.slug);
      if (!cat) continue;
      if (grupo && tipoExclusivoDaCategoria(cat.categoria) !== grupo) continue;
      let entrada = porSlug.get(cat.slug);
      if (!entrada) {
        entrada = {
          nome: cat.nomeExibicao,
          valores: Array.from({ length: n }, () => 0),
        };
        porSlug.set(cat.slug, entrada);
      }
      entrada.valores[i] = qtd;
      totais[i]! += qtd;
      qtdMarcas[i]! += 1;
    }
  }

  const todas: LinhaExclusivosComparacao[] = [...porSlug.entries()].map(
    ([slug, e]) => ({ slug, nome: e.nome, valores: e.valores }),
  );
  todas.sort((a, b) => {
    const sa = a.valores.reduce((s, v) => s + v, 0);
    const sb = b.valores.reduce((s, v) => s + v, 0);
    return sb - sa || a.nome.localeCompare(b.nome, "pt-BR");
  });

  const lim = Math.max(0, limite);
  return {
    totais,
    qtdMarcas,
    totalMarcasEncontradas: todas.length,
    linhas: todas.slice(0, lim),
  };
}

/**
 * Corpo (`<tbody>`) da tabela lado a lado de marcas exclusivas.
 * Retorna `""` quando não há linhas (nenhuma marca exclusiva com frota > 0).
 */
export function renderizarTabelaExclusivosComparacao(
  comparacao: ComparacaoExclusivosCidades,
  nomesColunas: readonly string[],
): string {
  if (!comparacao.linhas.length) return "";

  const celula = (v: number, i: number, lid: ReadonlySet<number>) =>
    celulaLider("num", nomesColunas[i] ?? "", formatarInteiro(v), lid.has(i));

  const linhaNum = (rotulo: string, vals: readonly number[]) => {
    const lid = new Set(lideres(vals));
    return (
      `<tr><th scope="row">${esc(rotulo)}</th>` +
      vals.map((v, i) => celula(v, i, lid)).join("") +
      "</tr>"
    );
  };

  return (
    linhaNum("Total de exclusivos", comparacao.totais) +
    linhaNum("Marcas exclusivas distintas", comparacao.qtdMarcas) +
    comparacao.linhas
      .map((l) => {
        const lid = new Set(lideres(l.valores));
        return (
          `<tr><th scope="row"><a href="${esc(hashMarca(l.slug))}">${esc(l.nome)}</a></th>` +
          l.valores.map((v, i) => celula(v, i, lid)).join("") +
          "</tr>"
        );
      })
      .join("")
  );
}

/**
 * Seção de exclusivos dos comparadores (cidades, estados, regiões).
 * `envolverTabela` injeta o cabeçalho específico de cada página.
 * Retorna `""` quando não há marcas exclusivas com frota > 0.
 */
export function renderizarSecaoExclusivosComparacao(
  comparacao: ComparacaoExclusivosCidades,
  nomesColunas: readonly string[],
  opcoes: {
    /** Trecho da nota, ex.: `"em cada cidade"`. */
    escopo: string;
    envolverTabela: (primeiraColuna: string, corpo: string) => string;
    /** Padrão: `"Marcas exclusivas"`. Preferir `ROTULO_GRUPO_EXCLUSIVOS`. */
    titulo?: string;
    /** Hash do link "Ver todas"; padrão `#/exclusivos`. */
    hrefVerTodos?: string;
  },
): string {
  const corpo = renderizarTabelaExclusivosComparacao(comparacao, nomesColunas);
  if (!corpo) return "";
  const titulo = opcoes.titulo ?? "Marcas exclusivas";
  const href = opcoes.hrefVerTodos ?? HASH_EXCLUSIVOS;
  return (
    `<section class="secao"><h3>${esc(titulo)}</h3>` +
    opcoes.envolverTabela("Marca", corpo) +
    `<p class="nota">Veículos de marcas do catálogo de exclusivos ${esc(opcoes.escopo)}. Em destaque, o maior valor de cada linha. <a href="${esc(href)}">Ver todas em Exclusivos →</a></p></section>`
  );
}

/**
 * Duas seções lado a lado no fluxo: Carros exclusivos e Motos exclusivas.
 * Omite o grupo sem frota. Nunca soma os dois tipos no mesmo total/top N.
 */
export function renderizarSecoesExclusivosComparacao(
  indice: IndiceMM,
  mapasPorMarca: readonly (ReadonlyMap<number, number> | null)[],
  nomesColunas: readonly string[],
  opcoes: {
    escopo: string;
    envolverTabela: (primeiraColuna: string, corpo: string) => string;
    limite?: number;
  },
): string {
  const limite = opcoes.limite ?? 12;
  return (["carros", "motos"] as const)
    .map((grupo) =>
      renderizarSecaoExclusivosComparacao(
        compararExclusivosCidades(indice, mapasPorMarca, limite, grupo),
        nomesColunas,
        {
          escopo: opcoes.escopo,
          envolverTabela: opcoes.envolverTabela,
          titulo: ROTULO_GRUPO_EXCLUSIVOS[grupo],
          hrefVerTodos: hashExclusivosDoGrupo(grupo),
        },
      ),
    )
    .join("");
}

/**
 * HTML da seção compacta de marcas exclusivas num lugar (cidade, estado ou
 * região). Retorna `""` quando não há nenhuma marca do catálogo.
 */
export function renderizarSecaoExclusivosLugar(
  resultado: ExclusivosDoLugar,
  opcoes: {
    titulo: string;
    complemento: string;
    /** Hash do link "Ver todas"; padrão `#/exclusivos`. */
    hrefVerTodos?: string;
  },
): string {
  if (!resultado.marcas.length) return "";

  const nVeic = resultado.total;
  const nMarcas = resultado.marcas.length;
  const rotuloVeic = nVeic === 1 ? "veículo" : "veículos";
  const rotuloMarca = nMarcas === 1 ? "marca exclusiva" : "marcas exclusivas";
  const registrado = nVeic === 1 ? "registrado" : "registrados";
  const resumo =
    `${formatarInteiro(nVeic)} ${rotuloVeic} de ` +
    `${formatarInteiro(nMarcas)} ${rotuloMarca} ` +
    `${registrado} ${opcoes.complemento}.`;

  const chips = resultado.marcas
    .map(
      (m) =>
        `<a class="exc-vizinha" href="${hashMarca(m.slug)}">${esc(m.nome)} ` +
        `<span class="exc-vizinha-qtd">${formatarInteiro(m.total)}</span></a>`,
    )
    .join("");

  const comparar = resultado.compararTop
    ? `<a class="cmp-link-cidade" href="${esc(resultado.compararTop)}">` +
      (nMarcas === 2 ? "Comparar as 2" : "Comparar top 3") +
      `</a>`
    : "";
  const href = opcoes.hrefVerTodos ?? HASH_EXCLUSIVOS;
  const verTodos = `<a href="${esc(href)}">Ver todas em Exclusivos →</a>`;
  const acoes = [comparar, verTodos].filter(Boolean).join(" · ");

  return (
    `<section class="secao exc-lugar">` +
    `<h3>${esc(opcoes.titulo)}</h3>` +
    `<p class="exc-lugar-resumo">${resumo}</p>` +
    `<div class="exc-vizinhas-lista">${chips}</div>` +
    `<p class="exc-vizinhas-acoes">${acoes}</p>` +
    `</section>`
  );
}

/**
 * Seções separadas de Carros exclusivos e Motos exclusivas num lugar.
 * `lugar` entra no título (ex.: `"no Brasil"`, `"na cidade"`).
 * Omite o grupo sem frota — nunca mistura totais nem Comparar top 3.
 * Com `cidade` / `uf` / `regiao`, "Ver todas" leva ao filtro correspondente
 * em `#/exclusivos` (carros e motos em hashes separados).
 */
export function renderizarSecoesExclusivosLugar(
  resultado: ExclusivosDoLugar,
  opcoes: {
    lugar: string;
    complemento: string;
    cidade?: string;
    uf?: string;
    regiao?: string;
  },
): string {
  const cidade = normalizarCidadeExclusivos(opcoes.cidade ?? "");
  const uf = (opcoes.uf ?? "").trim().toUpperCase();
  const regiao = (opcoes.regiao ?? "").trim().toLowerCase();
  const temLugar = Boolean(
    cidade ||
    (uf && UFS_BRASIL.has(uf)) ||
    (regiao && SLUGS_REGIAO.has(regiao)),
  );
  return (["carros", "motos"] as const)
    .map((grupo) => {
      const hrefVerTodos = temLugar
        ? hashExclusivosEstado({
            ...ESTADO_EXCLUSIVOS_PADRAO,
            categoria: grupo === "motos" ? "motos-exclusivas" : "todas",
            cidade,
            uf: uf && UFS_BRASIL.has(uf) ? uf : "",
            regiao: regiao && SLUGS_REGIAO.has(regiao) ? regiao : "",
          })
        : hashExclusivosDoGrupo(grupo);
      return renderizarSecaoExclusivosLugar(
        filtrarExclusivosPorGrupo(resultado, grupo),
        {
          titulo: tituloExclusivosLugar(grupo, opcoes.lugar),
          complemento: opcoes.complemento,
          hrefVerTodos,
        },
      );
    })
    .join("");
}
