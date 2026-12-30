/**
 * Gera páginas HTML estáticas indexáveis + sitemap.xml em `dist/` no build.
 * Node ESM puro — sem dependências novas.
 *
 * URLs (base GitHub Pages /quantos-carros/):
 *   /brasil/  /estado/<uf>/  /cidade/<slug>/  /marca/<slug>/
 *   /regiao/<slug>/  (5 regiões IBGE)
 *   /modelo/<marca-slug>/<modelo-slug>/  (top modelos + icônicos)
 *   /modelo/<marca-slug>/<modelo-slug>/<uf>/  (curadoria Modelo × Estado)
 *   /modelo/<marca-slug>/<modelo-slug>/<cidade-slug>/  (curadoria Modelo × Cidade;
 *     slug ≠ uf de 2 letras — nunca colide com Modelo × Estado)
 *   /marca/<marca-slug>/<cidade-slug>/  (curadoria Marca × Cidade)
 *   /marca/<marca-slug>/<uf>/  (curadoria Marca × Estado; uf em minúsculas)
 *   /marca/<marca-slug>/regiao/<regiao>/  (curadoria Marca × Região IBGE)
 *   /exclusivos/carros/  /exclusivos/motos/  /rankings/  /comparar/
 *   /rankings/cidades-mais-carros/  /rankings/cidades-maior-frota/
 *   /rankings/cidades-menos-carros/
 *   /rankings/cidades-carros-exclusivos/
 *   /rankings/cidades-motos-exclusivas/
 *   /rankings/carros-por-habitante/
 *   /rankings/estados-mais-carros/  /rankings/estados-maior-frota/
 *   /rankings/estados-menos-carros/
 *   /rankings/estados-carros-exclusivos/
 *   /rankings/estados-carros-por-habitante/
 *   /rankings/estados-proporcao-carros/  /rankings/cidades-proporcao-carros/
 *   /rankings/estados-veiculos-por-habitante/
 *   /rankings/cidades-veiculos-por-habitante/
 *   /rankings/cidades-mais-motos/  /rankings/motos-por-habitante/
 *   /rankings/estados-mais-motos/  /rankings/estados-motos-por-habitante/
 *   /rankings/estados-motos-exclusivas/
 *   /rankings/estados-proporcao-motos/  /rankings/cidades-proporcao-motos/
 *   /rankings/cidades-mais-caminhoes/  /rankings/estados-mais-caminhoes/
 *   /rankings/estados-proporcao-caminhoes/  /rankings/cidades-proporcao-caminhoes/
 *   /rankings/cidades-mais-caminhonetes/  /rankings/estados-mais-caminhonetes/
 *   /rankings/estados-proporcao-caminhonetes/  /rankings/cidades-proporcao-caminhonetes/
 *   /rankings/cidades-mais-onibus/  /rankings/estados-mais-onibus/
 *   /rankings/estados-proporcao-onibus/  /rankings/cidades-proporcao-onibus/
 *   /rankings/cidades-veiculos-eletricos/  /rankings/estados-veiculos-eletricos/
 *   /rankings/estados-proporcao-eletricos/  /rankings/cidades-proporcao-eletricos/
 *   /rankings/estados-proporcao-diesel/  /rankings/cidades-proporcao-diesel/
 *   /rankings/estados-proporcao-flex/  /rankings/cidades-proporcao-flex/
 *   /rankings/estados-proporcao-gasolina/  /rankings/cidades-proporcao-gasolina/
 *   /rankings/cidades-crescimento-frota/  /rankings/estados-crescimento-frota/
 *   /rankings/estados-frota-mais-nova/  /rankings/estados-frota-mais-antiga/
 *   /rankings/cidades-frota-mais-nova/  /rankings/cidades-frota-mais-antiga/
 *   /rankings/marcas-mais-registradas/
 *   /rankings/marcas-carros-exclusivos/
 *   /rankings/marcas-motos-exclusivas/
 *   /rankings/modelos-mais-registrados/
 *   /rankings/modelos-carros-exclusivos/
 *   /rankings/modelos-motos-exclusivas/
 *   /marcas/  /modelos/  /pesquisa/  (hubs de topo de funil)
 *   /mapa-do-site/  (índice enxuto das páginas SEO estáticas)
 *   /brasil/combustivel/  /brasil/cores/  /brasil/ano-fabricacao/
 *   /brasil/tipos-de-veiculos/  /brasil/historico/
 *     (distribuições oficiais SENATRAN + série histórica)
 *   /estado/<uf>/combustivel/  (27 UFs; d_combustivel / dim/uf + dim/nacional.ufs)
 *   /estado/<uf>/cores/  (27 UFs; c_cor / dim/uf + dim/nacional.ufs)
 *   /estado/<uf>/ano-fabricacao/  (27 UFs; f_ano_fab_mod / dim/uf + dim/nacional.ufs)
 *   /estado/<uf>/tipos-de-veiculos/  (27 UFs; frota por município e tipo + meta.json)
 *   /estado/<uf>/historico/  (27 UFs; série TOTAL em historico/nacional.json —
 *     mesma agregação da SPA; arquivos historico/uf/<UF>.json têm deltas municipais)
 *   /estado/<uf>/marcas/  (27 UFs; ranking de marcas via mm/uf + indice.json)
 *   /estado/<uf>/modelos/  (27 UFs; ranking de modelos via mm/uf + indice.json)
 *   /regiao/<slug>/marcas/  (5 regiões; agregação mm/uf das UFs da região)
 *   /regiao/<slug>/modelos/  (5 regiões; agregação mm/uf das UFs da região)
 *   /regiao/<slug>/combustivel/  (5 regiões; d_combustivel / dim/uf + dim/meta)
 *   /regiao/<slug>/cores/  (5 regiões; c_cor / dim/uf + dim/meta)
 *   /regiao/<slug>/ano-fabricacao/  (5 regiões; f_ano_fab_mod / dim/uf + dim/meta)
 *   /regiao/<slug>/tipos-de-veiculos/  (5 regiões; frota por município e tipo + meta.json)
 *   /regiao/<slug>/historico/  (5 regiões; soma mês a mês de series.<UF>.TOTAL
 *     em historico/nacional.json — mesma agregação da SPA; historico/uf/<UF>.json
 *     tem deltas municipais)
 *   /exclusivos/carros/regiao/<regiao>/  /exclusivos/motos/regiao/<regiao>/  (5 cada)
 *   /exclusivos/carros/<uf>/  /exclusivos/motos/<uf>/  (27 UFs cada)
 *   /exclusivos/carros/<slug-cidade>/  /exclusivos/motos/<slug-cidade>/
 *     (top 50 cidades por frota exclusiva; slug ≠ uf de 2 letras)
 *
 * Uso: node scripts/gerar-seo-estatico.mjs
 */
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  existsSync,
  readdirSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const RAIZ = join(__dirname, "..");
export const URL_BASE = "https://codykoinabox.github.io/quantos-carros";
export const NOME_SITE = "Quantos Carros";
export const URL_OG_IMAGE = `${URL_BASE}/og-image.png`;
export const URL_LICENCA = "https://www.gnu.org/licenses/gpl-3.0.html";

/** Capitais oficiais (código IBGE 7 dígitos). */
export const CODIGOS_CAPITAIS = Object.freeze({
  AC: "1200401",
  AL: "2704302",
  AP: "1600303",
  AM: "1302603",
  BA: "2927408",
  CE: "2304400",
  DF: "5300108",
  ES: "3205309",
  GO: "5208707",
  MA: "2111300",
  MT: "5103403",
  MS: "5002704",
  MG: "3106200",
  PA: "1501402",
  PB: "2507507",
  PR: "4106902",
  PE: "2611606",
  PI: "2211001",
  RJ: "3304557",
  RN: "2408102",
  RS: "4314902",
  RO: "1100205",
  RR: "1400100",
  SC: "4205407",
  SP: "3550308",
  SE: "2800308",
  TO: "1721000",
});

/** Marcas icônicas/buscadas — só entram se existirem no índice. */
export const MARCAS_ICONICAS = Object.freeze([
  "ferrari",
  "porsche",
  "lamborghini",
  "aston-martin",
  "maserati",
  "mclaren",
  "rolls-royce",
  "bentley",
  "bmw",
  "mercedes-benz",
  "audi",
  "volvo",
  "tesla",
  "byd",
  "toyota",
  "honda",
  "volkswagen",
  "fiat",
  "chevrolet",
  "hyundai",
  "jeep",
  "ford",
  "renault",
  "nissan",
  "yamaha",
  "ducati",
  "harley-davidson",
]);

export const TOP_CIDADES = 1000;
export const TOP_MARCAS = 150;
export const TOP_DESTAQUES = 8;
/** Top cidades/estados na página `/rankings/`. */
export const TOP_RANKINGS = 15;
/** Top N nas páginas `/rankings/<slug>/` de alta busca natural. */
export const TOP_RANKINGS_ESPECIFICOS = 50;
/**
 * População mínima IBGE para rankings por 1.000 habitantes (automóveis ou
 * motocicletas; espelha `POP_MINIMA_POR_MIL` em `src/pagina-mm.ts`).
 */
export const POP_MINIMA_RANKING_POR_MIL = 5_000;
/**
 * Frota mínima (veículos com ano de fabricação informado) para os rankings
 * `/rankings/cidades-frota-mais-nova/` e `/rankings/cidades-frota-mais-antiga/`
 * — evita que municípios minúsculos distorçam a ordenação nacional por
 * idade média.
 */
export const MIN_VEICULOS_ANO_FAB_RANKING_CIDADES = 10_000;
/**
 * Frota mínima (total da planilha de combustível) para
 * `/rankings/cidades-proporcao-diesel/` — mesmo corte de 10.000 veículos
 * usado em `cidades-frota-mais-nova` / `cidades-frota-mais-antiga`, para
 * que municípios minúsculos não distorçam o ranking nacional por %.
 */
export const MIN_VEICULOS_PROPORCAO_DIESEL_CIDADES = 10_000;
/**
 * Frota mínima (total da planilha de combustível) para
 * `/rankings/cidades-proporcao-flex/` — mesmo corte de 10.000 veículos
 * de `cidades-proporcao-diesel` / `cidades-frota-mais-nova`, para que
 * municípios minúsculos não distorçam o ranking nacional por %.
 */
export const MIN_VEICULOS_PROPORCAO_FLEX_CIDADES = 10_000;
/**
 * Frota mínima (total da planilha de combustível) para
 * `/rankings/cidades-proporcao-gasolina/` — mesmo corte de 10.000 veículos
 * de `cidades-proporcao-diesel` / `cidades-proporcao-flex`, para que
 * municípios minúsculos não distorçam o ranking nacional por %.
 */
export const MIN_VEICULOS_PROPORCAO_GASOLINA_CIDADES = 10_000;
/** Top municípios com unidades da marca (páginas Marca × Cidade). */
export const TOP_CIDADES_POR_MARCA = 25;
/**
 * Top cidades com mais exclusivos (páginas `/exclusivos/{carros|motos}/<slug>/`).
 * Slug canônico = mesmo de `/cidade/<slug>/` (nunca colide com UF de 2 letras).
 */
export const TOP_CIDADES_EXCLUSIVOS = 50;
/** Top estados com unidades da marca (páginas Marca × Estado; luxo ignora o teto). */
export const TOP_ESTADOS_POR_MARCA = 15;
/**
 * Top modelos nacionais por frota (páginas `/modelo/<marca>/<modelo>/`),
 * unidos a destaques de marcas icônicas/luxo (~150–180 URLs).
 */
export const TOP_MODELOS = 100;
/** Modelos extras por marca icônica de volume (além do top nacional). */
export const TOP_MODELOS_POR_ICONICA = 2;
/** Modelos extras por marca de luxo/exclusiva (Ferrari, Porsche, …). */
export const TOP_MODELOS_POR_LUXO = 8;
/**
 * Modelos de volume (não-luxo) elegíveis a `/modelo/<marca>/<modelo>/<uf>/`
 * (além dos {@link MODELOS_ICONICOS_ESTADO}).
 */
export const TOP_MODELOS_ESTADO_VOLUME = 30;
/** Modelos extras por marca de luxo nas páginas Modelo × Estado. */
export const TOP_MODELOS_ESTADO_POR_LUXO = 2;
/** Top estados por modelo de volume nas páginas Modelo × Estado. */
export const TOP_ESTADOS_POR_MODELO = 2;
/** Top estados por modelo de luxo/exclusivo nas páginas Modelo × Estado. */
export const TOP_ESTADOS_POR_MODELO_LUXO = 5;
/**
 * Top estados para modelos icônicos de volume (ex.: Honda CG → Bahia no top 4).
 */
export const TOP_ESTADOS_POR_MODELO_ICONICO = 4;
/**
 * Modelos de volume (não-luxo) elegíveis a `/modelo/<marca>/<modelo>/<cidade>/`
 * (além dos {@link MODELOS_ICONICOS_CIDADE}).
 */
export const TOP_MODELOS_CIDADE_VOLUME = TOP_MODELOS_ESTADO_VOLUME;
/** Modelos extras por marca de luxo nas páginas Modelo × Cidade. */
export const TOP_MODELOS_CIDADE_POR_LUXO = TOP_MODELOS_ESTADO_POR_LUXO;
/** Top cidades por modelo de volume nas páginas Modelo × Cidade. */
export const TOP_CIDADES_POR_MODELO = 2;
/** Top cidades por modelo de luxo/exclusivo nas páginas Modelo × Cidade. */
export const TOP_CIDADES_POR_MODELO_LUXO = 5;
/**
 * Top cidades para modelos icônicos de volume
 * (ex.: Porsche 911 → São Paulo / Rio / Curitiba / BH).
 */
export const TOP_CIDADES_POR_MODELO_ICONICO = 4;
/**
 * Modelos de alta intenção SEO (`marca/modelo`) para Modelo × Estado.
 * Só entram se já existirem em {@link selecionarModelos} (sem genéricos).
 */
export const MODELOS_ICONICOS_ESTADO = Object.freeze([
  "porsche/911",
  "ferrari/488",
  "ferrari/458",
  "lamborghini/huracan",
  "lamborghini/urus",
  "mclaren/artura",
  "maserati/levante",
  "fiat/strada",
  "honda/cg",
  "volkswagen/gol",
  "chevrolet/onix",
  "toyota/corolla",
  "jeep/compass",
  "hyundai/hb20",
  "yamaha/fazer",
  "ducati/monster",
]);
/**
 * Modelos de alta intenção SEO para Modelo × Cidade
 * (`"quantos Porsche 911 em São Paulo"`, `"quantas Ferrari 488 em Curitiba"`, …).
 * Espelho de {@link MODELOS_ICONICOS_ESTADO}; só entram se já existirem em
 * {@link selecionarModelos} (sem genéricos).
 */
export const MODELOS_ICONICOS_CIDADE = MODELOS_ICONICOS_ESTADO;

/**
 * As 5 regiões IBGE (espelho de `REGIOES` em `src/regiao-estado-base.ts`).
 * Totais vêm da agregação da frota SENATRAN por UF — nunca inventados.
 */
export const REGIOES = Object.freeze([
  {
    slug: "norte",
    nome: "Norte",
    ufs: Object.freeze(["AC", "AP", "AM", "PA", "RO", "RR", "TO"]),
  },
  {
    slug: "nordeste",
    nome: "Nordeste",
    ufs: Object.freeze(["AL", "BA", "CE", "MA", "PB", "PE", "PI", "RN", "SE"]),
  },
  {
    slug: "sudeste",
    nome: "Sudeste",
    ufs: Object.freeze(["ES", "MG", "RJ", "SP"]),
  },
  {
    slug: "sul",
    nome: "Sul",
    ufs: Object.freeze(["PR", "RS", "SC"]),
  },
  {
    slug: "centro-oeste",
    nome: "Centro-Oeste",
    ufs: Object.freeze(["DF", "GO", "MT", "MS"]),
  },
]);
/**
 * Marcas curadas para páginas Marca × Cidade (luxo + volume BR + motos).
 * Só entram se existirem no índice com total > 0.
 */
export const MARCAS_MARCA_CIDADE = MARCAS_ICONICAS;
/**
 * Marcas curadas para páginas Marca × Estado (exclusivos + grandes volume).
 * Só entram se existirem no índice com total > 0.
 */
export const MARCAS_MARCA_ESTADO = Object.freeze([
  "ferrari",
  "porsche",
  "lamborghini",
  "maserati",
  "mclaren",
  "aston-martin",
  "bentley",
  "rolls-royce",
  "bmw",
  "mercedes-benz",
  "audi",
  "volvo",
  "byd",
  "toyota",
  "honda",
  "volkswagen",
  "fiat",
  "chevrolet",
  "hyundai",
  "jeep",
  "ford",
  "renault",
]);
/**
 * Marcas de luxo/exclusivas: geram Marca × Estado em **todos** os UFs com frota > 0
 * (sem teto `TOP_ESTADOS_POR_MARCA`). Título no formato “Quantas … existem em …?”.
 */
export const MARCAS_LUXO_TODOS_ESTADOS = Object.freeze([
  "ferrari",
  "porsche",
  "lamborghini",
  "maserati",
  "mclaren",
  "aston-martin",
  "bentley",
  "rolls-royce",
]);
const SET_MARCAS_LUXO_TODOS_ESTADOS = new Set(MARCAS_LUXO_TODOS_ESTADOS);

/**
 * Marcas curadas para páginas Marca × Região (~100–150 URLs = marcas × 5).
 * Une Marca × Estado (populares + luxo) a motos exclusivas e volume 2-rodas /
 * elétricos buscados — só entram se existirem no índice com total > 0.
 */
export const MARCAS_MARCA_REGIAO = Object.freeze([
  ...MARCAS_MARCA_ESTADO,
  "ducati",
  "harley-davidson",
  "triumph",
  "yamaha",
  "tesla",
  "nissan",
]);

/**
 * Catálogo curado de **carros** exclusivos (espelho de `CATALOGO_EXCLUSIVOS`
 * em `src/exclusivos.ts`, sem a categoria `motos-exclusivas`).
 * Nunca misturar com {@link MARCAS_MOTOS_EXCLUSIVAS}.
 */
export const MARCAS_CARROS_EXCLUSIVOS = Object.freeze([
  "ferrari",
  "lamborghini",
  "mclaren",
  "bugatti",
  "lotus",
  "detomaso",
  "tvr",
  "pagani",
  "spyker",
  "caterham",
  "alpine",
  "ruf",
  "maserati",
  "rolls-royce",
  "aston-martin",
  "bentley",
  "morgan",
  "maybach",
  "lincoln",
  "infiniti",
  "genesis",
  "porsche",
  "jaguar",
  "cadillac",
  "alfa-romeo",
  "delorean",
  "corvette",
  "shelby",
  "hummer",
  "wiesmann",
  "jensen",
  "lancia",
  "abarth",
  "acura",
  "miura",
  "mp-lafer",
  "puma",
  "santa-matilde",
  "lobini",
  "tesla",
  "zeekr",
  "denza",
  "rivian",
  "yangwang",
  "fisker",
]);

/**
 * Catálogo curado de **motos** exclusivas (só `motos-exclusivas`).
 * Nunca misturar com {@link MARCAS_CARROS_EXCLUSIVOS}.
 */
export const MARCAS_MOTOS_EXCLUSIVAS = Object.freeze([
  "ducati",
  "mv-agusta",
  "indian",
  "harley-davidson",
  "triumph",
]);

const SET_MARCAS_CARROS_EXCLUSIVOS = new Set(MARCAS_CARROS_EXCLUSIVOS);
const SET_MARCAS_MOTOS_EXCLUSIVAS = new Set(MARCAS_MOTOS_EXCLUSIVAS);

/** Entrada genérica RENAVAM — nunca listar em destaques de modelos. */
export const NOME_SEM_MODELO_INFORMADO = "Sem modelo informado";
export const SLUG_SEM_MODELO_INFORMADO = "sem-modelo-informado";

/** Hash do painel de carros exclusivos (`#/exclusivos`). */
export const HASH_EXCLUSIVOS_CARROS = "#/exclusivos";
/** Hash do painel de motos exclusivas. */
export const HASH_EXCLUSIVOS_MOTOS = "#/exclusivos?cat=motos-exclusivas";

/** Deep-link de carros exclusivos filtrados por UF (`#/exclusivos?uf=<uf>`). */
export function hashExclusivosCarrosUf(uf) {
  const u = String(uf ?? "")
    .trim()
    .toLowerCase();
  return u ? `${HASH_EXCLUSIVOS_CARROS}?uf=${u}` : HASH_EXCLUSIVOS_CARROS;
}

/** Deep-link de motos exclusivas filtradas por UF. */
export function hashExclusivosMotosUf(uf) {
  const u = String(uf ?? "")
    .trim()
    .toLowerCase();
  return u ? `${HASH_EXCLUSIVOS_MOTOS}&uf=${u}` : HASH_EXCLUSIVOS_MOTOS;
}

/**
 * Deep-link de carros exclusivos filtrados por município
 * (`#/exclusivos?cidade=<ibge>`).
 */
export function hashExclusivosCarrosCidade(codigoIbge) {
  const c = String(codigoIbge ?? "").trim();
  return /^\d{7}$/.test(c)
    ? `${HASH_EXCLUSIVOS_CARROS}?cidade=${c}`
    : HASH_EXCLUSIVOS_CARROS;
}

/**
 * Deep-link de motos exclusivas filtradas por município
 * (`#/exclusivos?cat=motos-exclusivas&cidade=<ibge>`).
 */
export function hashExclusivosMotosCidade(codigoIbge) {
  const c = String(codigoIbge ?? "").trim();
  return /^\d{7}$/.test(c)
    ? `${HASH_EXCLUSIVOS_MOTOS}&cidade=${c}`
    : HASH_EXCLUSIVOS_MOTOS;
}

/**
 * Deep-link de carros exclusivos filtrados por região IBGE
 * (`#/exclusivos?regiao=<slug>`).
 */
export function hashExclusivosCarrosRegiao(slugRegiao) {
  const r = String(slugRegiao ?? "")
    .trim()
    .toLowerCase();
  return r ? `${HASH_EXCLUSIVOS_CARROS}?regiao=${r}` : HASH_EXCLUSIVOS_CARROS;
}

/**
 * Deep-link de motos exclusivas filtradas por região IBGE
 * (`#/exclusivos?cat=motos-exclusivas&regiao=<slug>`).
 */
export function hashExclusivosMotosRegiao(slugRegiao) {
  const r = String(slugRegiao ?? "")
    .trim()
    .toLowerCase();
  return r ? `${HASH_EXCLUSIVOS_MOTOS}&regiao=${r}` : HASH_EXCLUSIVOS_MOTOS;
}

/** Região IBGE da UF, ou `null` se a sigla for desconhecida. */
export function regiaoDaUf(uf) {
  const u = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (!u) return null;
  return REGIOES.find((r) => r.ufs.includes(u)) ?? null;
}

/** 27 siglas de UF em minúsculas (segmento de URL `/exclusivos/.../<uf>/`). */
export const SLUGS_UF = Object.freeze(
  Object.keys(CODIGOS_CAPITAIS).map((uf) => uf.toLowerCase()),
);
const SET_SLUGS_UF = new Set(SLUGS_UF);

/** True se o segmento é uma UF de 2 letras (nunca usar como slug de cidade). */
export function ehSlugUf(slug) {
  const s = String(slug ?? "")
    .trim()
    .toLowerCase();
  return s.length === 2 && SET_SLUGS_UF.has(s);
}

const MESES = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
];

/** "São Paulo" → "sao-paulo" (mesmo contrato de `slugNome` em rotas.ts). */
export function slugNome(nome) {
  return String(nome ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Escape HTML seguro contra XSS em texto e atributos. */
export function escapeHtml(valor) {
  return String(valor ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Número inteiro em pt-BR (ex.: 133826988 → "133.826.988"). */
export function formatarNumero(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return "0";
  return Math.trunc(v).toLocaleString("pt-BR");
}

/**
 * Percentual em pt-BR sem o sufixo "%" (callers acrescentam `%`).
 * Ex.: 27.61 → "27,61"; 0 → "0,0".
 * Frações positivas menores que 0,01 viram "< 0,01" (evita "0,00%" falso nas páginas SEO).
 */
export function formatarParticipacao(pct) {
  const v = Number(pct);
  if (!Number.isFinite(v) || v < 0) return "0";
  if (v === 0) return "0,0";
  // Callers fazem `${formatarParticipacao(pct)}%` — não incluir "%" aqui.
  if (v > 0 && v < 0.01) return "< 0,01";
  const digitos = v > 0 && v < 10 ? 2 : 1;
  return v.toLocaleString("pt-BR", {
    minimumFractionDigits: digitos,
    maximumFractionDigits: 2,
  });
}

/**
 * Variação percentual com sinal e sufixo `%` (ex.: `+124,8%`, `−3,2%`, `0,0%`).
 * Usa {@link formatarParticipacao} no valor absoluto.
 */
export function formatarCrescimentoPct(pct) {
  const v = Number(pct);
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0,0%";
  const abs = formatarParticipacao(Math.abs(v));
  return `${v > 0 ? "+" : "−"}${abs}%`;
}

/**
 * Rótulo de quantidade de elétricos/híbridos com singularização.
 * Ex.: 1 → "elétrico ou híbrido"; 2 → "elétricos e híbridos".
 * @param {number} n
 */
export function rotuloEletricosHibridos(n) {
  return Number(n) === 1 ? "elétrico ou híbrido" : "elétricos e híbridos";
}

/**
 * Desfaz delta-encoding de índices (mesmo contrato de `desfazerDelta` em mm.ts).
 * Ex.: [3, 1, 4] → [3, 4, 8].
 */
export function desfazerDelta(d) {
  const out = new Array(d.length);
  let acc = 0;
  for (let i = 0; i < d.length; i++) {
    acc += Number(d[i]) || 0;
    out[i] = acc;
  }
  return out;
}

/** "2026-10" → "outubro de 2026". */
export function rotuloMes(competencia) {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(String(competencia ?? "").trim());
  if (!m) return String(competencia ?? "").trim();
  return `${MESES[Number(m[2]) - 1]} de ${m[1]}`;
}

/** Data ISO `YYYY-MM-DD` a partir de `modificado_em` ou competência. */
export function lastmodDeMeta(meta) {
  const bruto = meta?.senatran?.modificado_em;
  if (typeof bruto === "string" && /^\d{4}-\d{2}-\d{2}/.test(bruto)) {
    return bruto.slice(0, 10);
  }
  const mes = meta?.mes_referencia;
  if (typeof mes === "string" && /^\d{4}-\d{2}$/.test(mes)) {
    return `${mes}-01`;
  }
  return new Date().toISOString().slice(0, 10);
}

/**
 * Atribui slugs únicos: o maior total fica com o slug curto;
 * demais recebem sufixo `-<uf>`.
 */
export function atribuirSlugsCidades(cidades) {
  const porBase = new Map();
  for (const c of cidades) {
    const base = slugNome(c.nome);
    if (!base) continue;
    const lista = porBase.get(base) ?? [];
    lista.push(c);
    porBase.set(base, lista);
  }
  const out = [];
  for (const [base, lista] of porBase) {
    lista.sort((a, b) => b.total - a.total || a.codigo.localeCompare(b.codigo));
    for (let i = 0; i < lista.length; i++) {
      const c = lista[i];
      const slug = i === 0 ? base : `${base}-${String(c.uf).toLowerCase()}`;
      out.push({ ...c, slug });
    }
  }
  return out;
}

/**
 * Seleciona capitais ∪ top N por frota TOTAL (códigos com frota).
 * `codigosExtra`: municípios que devem ter `/cidade/<slug>/` (ex.: rankings).
 * @param {{
 *   municipios: Record<string, { nome: string, uf: string, populacao?: number }>,
 *   frotaPorCodigo: Map<string, number>,
 *   topN?: number,
 *   codigosExtra?: string[],
 * }} opts
 */
export function selecionarCidades({
  municipios,
  frotaPorCodigo,
  topN = TOP_CIDADES,
  codigosExtra = /** @type {string[]} */ ([]),
}) {
  const capitais = new Set(Object.values(CODIGOS_CAPITAIS));
  const lista = [];
  for (const [codigo, info] of Object.entries(municipios)) {
    const total = frotaPorCodigo.get(codigo);
    if (total == null || total <= 0) continue;
    lista.push({
      codigo,
      nome: info.nome,
      uf: info.uf,
      populacao: info.populacao ?? 0,
      total,
      capital: capitais.has(codigo),
    });
  }
  lista.sort((a, b) => b.total - a.total || a.codigo.localeCompare(b.codigo));
  const escolhidos = new Map();
  for (const cod of capitais) {
    const item = lista.find((c) => c.codigo === cod);
    if (item) escolhidos.set(cod, item);
  }
  for (const item of lista.slice(0, topN)) {
    escolhidos.set(item.codigo, item);
  }
  for (const cod of codigosExtra) {
    const item = lista.find((c) => c.codigo === cod);
    if (item) escolhidos.set(cod, item);
  }
  return atribuirSlugsCidades([...escolhidos.values()]);
}

/**
 * Top N marcas por total + icônicas presentes no índice.
 */
export function selecionarMarcas(
  indiceMarcas,
  { topN = TOP_MARCAS, iconicas = MARCAS_ICONICAS } = {},
) {
  const marcas = [];
  const n = indiceMarcas.slug?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const total = Number(indiceMarcas.total[i]) || 0;
    if (total <= 0) continue;
    marcas.push({
      id: i,
      nome: indiceMarcas.nome[i],
      slug: indiceMarcas.slug[i],
      grupo: indiceMarcas.grupo[i],
      total,
    });
  }
  marcas.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  const porSlug = new Map();
  for (const m of marcas.slice(0, topN)) porSlug.set(m.slug, m);
  const setIconicas = new Set(iconicas);
  for (const m of marcas) {
    if (setIconicas.has(m.slug)) porSlug.set(m.slug, m);
  }
  return [...porSlug.values()].sort(
    (a, b) => b.total - a.total || a.slug.localeCompare(b.slug),
  );
}

/**
 * Detecta `"Sem modelo informado"` (canônico ou composto) / slug vazio.
 * Espelho de `eModeloSemInformacao` em `src/dados-mm.ts`.
 */
export function eModeloSemInformacao(m) {
  const slug = String(m?.slug ?? "")
    .trim()
    .toLowerCase();
  if (!slug || slug === SLUG_SEM_MODELO_INFORMADO) return true;
  const low = String(m?.nome ?? "")
    .trim()
    .toLowerCase();
  if (!low) return false;
  return (
    low === "sem modelo informado" || low.endsWith(" sem modelo informado")
  );
}

/** Top modelos de uma marca a partir do índice (só dados reais). */
export function topModelosDaMarca(indice, marcaId, limite = TOP_DESTAQUES) {
  const out = [];
  const n = indice.modelos?.slug?.length ?? 0;
  for (let i = 0; i < n; i++) {
    if (indice.modelos.marca[i] !== marcaId) continue;
    const total = Number(indice.modelos.total[i]) || 0;
    if (total <= 0) continue;
    const nome = indice.modelos.nome[i];
    const slug = indice.modelos.slug[i];
    if (eModeloSemInformacao({ nome, slug })) continue;
    out.push({ nome, slug, total });
  }
  out.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  return out.slice(0, limite);
}

/**
 * Marcas do catálogo curado presentes no índice com total > 0.
 * `slugsCurados` deve ser só carros OU só motos — nunca misturar.
 */
export function selecionarMarcasExclusivas(indiceMarcas, slugsCurados) {
  const porSlug = new Map();
  const n = indiceMarcas.slug?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const total = Number(indiceMarcas.total[i]) || 0;
    if (total <= 0) continue;
    porSlug.set(indiceMarcas.slug[i], {
      id: i,
      nome: indiceMarcas.nome[i],
      slug: indiceMarcas.slug[i],
      total,
      arquivo: Number(indiceMarcas.arquivo?.[i] ?? -1),
    });
  }
  const out = [];
  for (const slug of slugsCurados) {
    const m = porSlug.get(slug);
    if (m) out.push(m);
  }
  out.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  return out;
}

/**
 * Top modelos do Brasil (todas as marcas), ignorando `"Sem modelo informado"`.
 */
export function topModelosNacionais(indice, limite = TOP_DESTAQUES) {
  const out = [];
  const n = indice.modelos?.slug?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const total = Number(indice.modelos.total[i]) || 0;
    if (total <= 0) continue;
    const nome = indice.modelos.nome[i];
    const slug = indice.modelos.slug[i];
    if (eModeloSemInformacao({ nome, slug })) continue;
    const marcaId = indice.modelos.marca[i];
    out.push({
      id: i,
      nome,
      slug,
      total,
      marcaId,
      marcaSlug: indice.marcas.slug[marcaId],
      marcaNome: indice.marcas.nome[marcaId],
      marcaTotal: Number(indice.marcas.total[marcaId]) || 0,
    });
  }
  out.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  return out.slice(0, limite);
}

/**
 * Top modelos de **carros** exclusivos (catálogo {@link MARCAS_CARROS_EXCLUSIVOS}),
 * ignorando `"Sem modelo informado"` e marcas de motos exclusivas.
 * Mesmo corte de `/rankings/marcas-carros-exclusivos/`.
 */
export function topModelosCarrosExclusivos(
  indice,
  limite = TOP_RANKINGS_ESPECIFICOS,
) {
  const out = [];
  const n = indice.modelos?.slug?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const marcaId = indice.modelos.marca[i];
    const marcaSlug = indice.marcas.slug[marcaId];
    if (!SET_MARCAS_CARROS_EXCLUSIVOS.has(marcaSlug)) continue;
    const total = Number(indice.modelos.total[i]) || 0;
    if (total <= 0) continue;
    const nome = indice.modelos.nome[i];
    const slug = indice.modelos.slug[i];
    if (eModeloSemInformacao({ nome, slug })) continue;
    out.push({
      id: i,
      nome,
      slug,
      total,
      marcaId,
      marcaSlug,
      marcaNome: indice.marcas.nome[marcaId],
      marcaTotal: Number(indice.marcas.total[marcaId]) || 0,
    });
  }
  out.sort(
    (a, b) =>
      b.total - a.total ||
      a.marcaSlug.localeCompare(b.marcaSlug) ||
      a.slug.localeCompare(b.slug),
  );
  const nLim = Math.max(0, Number(limite) || 0);
  return nLim > 0 ? out.slice(0, nLim) : out;
}

/**
 * Top modelos de **motos** exclusivas (catálogo {@link MARCAS_MOTOS_EXCLUSIVAS}),
 * ignorando `"Sem modelo informado"` e marcas de carros exclusivos.
 * Mesmo corte de `/rankings/marcas-motos-exclusivas/`.
 */
export function topModelosMotosExclusivas(
  indice,
  limite = TOP_RANKINGS_ESPECIFICOS,
) {
  const out = [];
  const n = indice.modelos?.slug?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const marcaId = indice.modelos.marca[i];
    const marcaSlug = indice.marcas.slug[marcaId];
    if (!SET_MARCAS_MOTOS_EXCLUSIVAS.has(marcaSlug)) continue;
    const total = Number(indice.modelos.total[i]) || 0;
    if (total <= 0) continue;
    const nome = indice.modelos.nome[i];
    const slug = indice.modelos.slug[i];
    if (eModeloSemInformacao({ nome, slug })) continue;
    out.push({
      id: i,
      nome,
      slug,
      total,
      marcaId,
      marcaSlug,
      marcaNome: indice.marcas.nome[marcaId],
      marcaTotal: Number(indice.marcas.total[marcaId]) || 0,
    });
  }
  out.sort(
    (a, b) =>
      b.total - a.total ||
      a.marcaSlug.localeCompare(b.marcaSlug) ||
      a.slug.localeCompare(b.slug),
  );
  const nLim = Math.max(0, Number(limite) || 0);
  return nLim > 0 ? out.slice(0, nLim) : out;
}

/**
 * Top ~N modelos nacionais + destaques de marcas icônicas/luxo
 * (sem genéricos RENAVAM). Luxo usa teto maior para buscas como Ferrari 488.
 */
export function selecionarModelos(
  indice,
  {
    topN = TOP_MODELOS,
    iconicas = MARCAS_ICONICAS,
    topPorIconica = TOP_MODELOS_POR_ICONICA,
    topPorLuxo = TOP_MODELOS_POR_LUXO,
    luxo = MARCAS_LUXO_TODOS_ESTADOS,
  } = {},
) {
  const todos = [];
  const n = indice.modelos?.slug?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const total = Number(indice.modelos.total[i]) || 0;
    if (total <= 0) continue;
    const nome = indice.modelos.nome[i];
    const slug = indice.modelos.slug[i];
    if (eModeloSemInformacao({ nome, slug })) continue;
    const marcaId = indice.modelos.marca[i];
    todos.push({
      id: i,
      nome,
      slug,
      total,
      marcaId,
      marcaSlug: indice.marcas.slug[marcaId],
      marcaNome: indice.marcas.nome[marcaId],
      marcaTotal: Number(indice.marcas.total[marcaId]) || 0,
    });
  }
  todos.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));

  const porId = new Map();
  for (const m of todos.slice(0, topN)) porId.set(m.id, m);

  const setIconicas = new Set(iconicas);
  const setLuxo = new Set(luxo);
  const porMarca = new Map();
  for (const m of todos) {
    if (!setIconicas.has(m.marcaSlug)) continue;
    const limite = setLuxo.has(m.marcaSlug) ? topPorLuxo : topPorIconica;
    const lista = porMarca.get(m.marcaSlug) ?? [];
    if (lista.length >= limite) continue;
    lista.push(m);
    porMarca.set(m.marcaSlug, lista);
  }
  for (const lista of porMarca.values()) {
    for (const m of lista) porId.set(m.id, m);
  }

  return [...porId.values()].sort(
    (a, b) => b.total - a.total || a.slug.localeCompare(b.slug),
  );
}

/** Veículos por 1.000 habitantes; `null` sem população válida. */
export function porMil(veiculos, populacao) {
  const v = Number(veiculos);
  const p = Number(populacao);
  if (!Number.isFinite(v) || !Number.isFinite(p) || p <= 0) return null;
  return (v / p) * 1000;
}

/** Formata taxa por 1.000 hab. em pt-BR (ou `null`). */
export function formatarPorMil(valor) {
  if (valor == null) return null;
  const v = Number(valor);
  if (!Number.isFinite(v)) return null;
  if (v > 0 && v < 1) {
    return v.toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 3,
    });
  }
  return v.toLocaleString("pt-BR", {
    minimumFractionDigits: v < 100 ? 1 : 0,
    maximumFractionDigits: v < 100 ? 1 : 0,
  });
}

/**
 * Lista municípios com frota TOTAL, automóveis, motocicletas, caminhões,
 * caminhonetes e ônibus (dados reais SENATRAN). Ignora códigos sem cadastro
 * IBGE ou sem frota positiva.
 */
export function listarMunicipiosComFrota({
  municipios,
  frotaMunicipios,
  colunas,
}) {
  const iTotal = colunas.indexOf("TOTAL");
  const iAutomovel = colunas.indexOf("AUTOMOVEL");
  const iMotocicleta = colunas.indexOf("MOTOCICLETA");
  const iCaminhao = colunas.indexOf("CAMINHAO");
  const iCaminhonete = colunas.indexOf("CAMINHONETE");
  const iOnibus = colunas.indexOf("ONIBUS");
  const out = [];
  for (const [codigo, vals] of Object.entries(frotaMunicipios || {})) {
    const info = municipios?.[codigo];
    if (!info) continue;
    const total = iTotal >= 0 ? Number(vals[iTotal]) || 0 : 0;
    if (total <= 0) continue;
    out.push({
      codigo,
      nome: info.nome,
      uf: info.uf,
      populacao: Number(info.populacao) || 0,
      total,
      automoveis: iAutomovel >= 0 ? Number(vals[iAutomovel]) || 0 : 0,
      motocicletas: iMotocicleta >= 0 ? Number(vals[iMotocicleta]) || 0 : 0,
      caminhoes: iCaminhao >= 0 ? Number(vals[iCaminhao]) || 0 : 0,
      caminhonetes: iCaminhonete >= 0 ? Number(vals[iCaminhonete]) || 0 : 0,
      onibus: iOnibus >= 0 ? Number(vals[iOnibus]) || 0 : 0,
    });
  }
  return out;
}

/** Top N municípios por automóveis (coluna AUTOMOVEL). */
export function topMunicipiosPorAutomoveis(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  return [...lista]
    .filter((c) => (Number(c.automoveis) || 0) > 0)
    .sort(
      (a, b) =>
        b.automoveis - a.automoveis ||
        a.codigo.localeCompare(b.codigo) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .slice(0, topN);
}

/**
 * Top N municípios com maior frota total registrada (coluna TOTAL).
 * Mesmo critério de `#/ranking/municipios` (padrão SPA) com
 * `indicador: "total"`, `tipo: "TOTAL"` em `src/ranking-municipios.ts`
 * (`ordenarLinhasRankingMunicipios` com `ordem: { coluna: "valor", crescente: false }`).
 * Exige frota TOTAL > 0; ordenação decrescente (desempate estável: nome A–Z,
 * depois código IBGE — igual à SPA). Diferente de
 * `topMunicipiosPorAutomoveis` (só coluna AUTOMOVEL).
 */
export function topMunicipiosPorMaiorFrotaTotal(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  return [...lista]
    .filter((c) => (Number(c.total) || 0) > 0)
    .sort(
      (a, b) =>
        (Number(b.total) || 0) - (Number(a.total) || 0) ||
        a.nome.localeCompare(b.nome, "pt-BR") ||
        a.codigo.localeCompare(b.codigo),
    )
    .slice(0, topN);
}

/**
 * Top N municípios com menor frota total registrada (coluna TOTAL).
 * Mesmo critério de `#/ranking/municipios?ord=valor-asc` com
 * `indicador: "total"`, `tipo: "TOTAL"` em `src/ranking-municipios.ts`
 * (`ordenarLinhasRankingMunicipios` com `ordem: { coluna: "valor", crescente: true }`).
 * Exige frota TOTAL > 0; ordenação crescente (desempate estável: nome A–Z,
 * depois código IBGE — igual à SPA).
 */
export function topMunicipiosPorMenorFrotaTotal(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  return [...lista]
    .filter((c) => (Number(c.total) || 0) > 0)
    .sort(
      (a, b) =>
        (Number(a.total) || 0) - (Number(b.total) || 0) ||
        a.nome.localeCompare(b.nome, "pt-BR") ||
        a.codigo.localeCompare(b.codigo),
    )
    .slice(0, topN);
}

/** Top N municípios por motocicletas (coluna MOTOCICLETA). */
export function topMunicipiosPorMotocicletas(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  return [...lista]
    .filter((c) => (Number(c.motocicletas) || 0) > 0)
    .sort(
      (a, b) =>
        b.motocicletas - a.motocicletas ||
        a.codigo.localeCompare(b.codigo) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .slice(0, topN);
}

/** Top N municípios por caminhões (coluna CAMINHAO). */
export function topMunicipiosPorCaminhoes(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  return [...lista]
    .filter((c) => (Number(c.caminhoes) || 0) > 0)
    .sort(
      (a, b) =>
        b.caminhoes - a.caminhoes ||
        a.codigo.localeCompare(b.codigo) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .slice(0, topN);
}

/** Top N municípios por caminhonetes (coluna CAMINHONETE). */
export function topMunicipiosPorCaminhonetes(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  return [...lista]
    .filter((c) => (Number(c.caminhonetes) || 0) > 0)
    .sort(
      (a, b) =>
        b.caminhonetes - a.caminhonetes ||
        a.codigo.localeCompare(b.codigo) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .slice(0, topN);
}

/** Top N municípios por ônibus (coluna ONIBUS). */
export function topMunicipiosPorOnibus(lista, topN = TOP_RANKINGS_ESPECIFICOS) {
  return [...lista]
    .filter((c) => (Number(c.onibus) || 0) > 0)
    .sort(
      (a, b) =>
        b.onibus - a.onibus ||
        a.codigo.localeCompare(b.codigo) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    )
    .slice(0, topN);
}

/**
 * Top N municípios por automóveis por 1.000 habitantes (IBGE + SENATRAN).
 * Exige população ≥ `popMinima` e automóveis > 0.
 */
export function topMunicipiosPorAutomoveisPorHabitante(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
  popMinima = POP_MINIMA_RANKING_POR_MIL,
) {
  const comTaxa = [];
  for (const c of lista) {
    const autos = Number(c.automoveis) || 0;
    const pop = Number(c.populacao) || 0;
    if (autos <= 0 || pop < popMinima) continue;
    const taxa = porMil(autos, pop);
    if (taxa == null) continue;
    comTaxa.push({ ...c, taxa });
  }
  comTaxa.sort(
    (a, b) =>
      b.taxa - a.taxa ||
      b.automoveis - a.automoveis ||
      a.codigo.localeCompare(b.codigo),
  );
  return comTaxa.slice(0, topN);
}

/**
 * Top N municípios por motocicletas por 1.000 habitantes (IBGE + SENATRAN).
 * Exige população ≥ `popMinima` e motocicletas > 0 — mesma regra de
 * `topMunicipiosPorAutomoveisPorHabitante`.
 */
export function topMunicipiosPorMotocicletasPorHabitante(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
  popMinima = POP_MINIMA_RANKING_POR_MIL,
) {
  const comTaxa = [];
  for (const c of lista) {
    const motos = Number(c.motocicletas) || 0;
    const pop = Number(c.populacao) || 0;
    if (motos <= 0 || pop < popMinima) continue;
    const taxa = porMil(motos, pop);
    if (taxa == null) continue;
    comTaxa.push({ ...c, taxa });
  }
  comTaxa.sort(
    (a, b) =>
      b.taxa - a.taxa ||
      b.motocicletas - a.motocicletas ||
      a.codigo.localeCompare(b.codigo),
  );
  return comTaxa.slice(0, topN);
}

/**
 * Top N municípios por veículos totais por 1.000 habitantes (SENATRAN
 * TOTAL + população IBGE). Mesmo critério de
 * `#/ranking/municipios?indicador=por-mil` com tipo TOTAL em
 * `src/ranking-municipios.ts` — taxa de motorização (toda a frota, não só
 * automóveis). Exige frota total > 0 e população > 0; sem piso de 5.000
 * habitantes (diferente de carros/motos por habitante). Ordenação por taxa
 * decrescente; desempate estável: nome A–Z, depois código IBGE — igual à SPA.
 *
 * @param {Array<{ codigo: string, nome: string, uf: string, total: number, populacao: number }>} lista
 * @param {number} [topN]
 */
export function topMunicipiosPorVeiculosPorHabitante(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  const comTaxa = [];
  for (const c of lista) {
    const total = Number(c.total) || 0;
    const populacao = Number(c.populacao) || 0;
    if (total <= 0 || populacao <= 0) continue;
    const taxa = porMil(total, populacao);
    if (taxa == null) continue;
    comTaxa.push({ ...c, total, populacao, taxa });
  }
  comTaxa.sort(
    (a, b) =>
      b.taxa - a.taxa ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo),
  );
  return comTaxa.slice(0, topN);
}

/**
 * Top N municípios pela participação de automóveis na frota
 * (`AUTOMOVEL / TOTAL × 100`). Mesmo critério de
 * `#/ranking/municipios?tipo=automovel&indicador=tipo-pct` em
 * `src/ranking-municipios.ts` (preset de % de automóveis) — só a coluna
 * AUTOMOVEL (não camioneta, utilitário nem frota total). Exige frota
 * TOTAL > 0; ordenação por % decrescente (desempate estável: nome A–Z,
 * depois código IBGE — igual à SPA e a
 * {@link topMunicipiosPorProporcaoMotos} /
 * {@link topMunicipiosPorProporcaoCaminhoes}).
 */
export function topMunicipiosPorProporcaoCarros(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  const comPct = [];
  for (const c of lista) {
    const total = Number(c.total) || 0;
    if (total <= 0) continue;
    const autos = Number(c.automoveis) || 0;
    comPct.push({
      ...c,
      automoveis: autos,
      total,
      participacaoPct: (autos / total) * 100,
    });
  }
  comPct.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo),
  );
  return comPct.slice(0, topN);
}

/**
 * Top N municípios pela participação de motocicletas na frota
 * (`MOTOCICLETA / TOTAL × 100`). Mesmo critério de
 * `#/ranking/municipios?indicador=motos-pct` em `src/ranking-municipios.ts`
 * — só a coluna MOTOCICLETA (não MOTONETA, ciclomotor, triciclo etc.).
 * Exige frota TOTAL > 0; ordenação por % decrescente (desempate estável:
 * nome A–Z, depois código IBGE — igual à SPA).
 */
export function topMunicipiosPorProporcaoMotos(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  const comPct = [];
  for (const c of lista) {
    const total = Number(c.total) || 0;
    if (total <= 0) continue;
    const motos = Number(c.motocicletas) || 0;
    comPct.push({
      ...c,
      motocicletas: motos,
      total,
      participacaoPct: (motos / total) * 100,
    });
  }
  comPct.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo),
  );
  return comPct.slice(0, topN);
}

/**
 * Top N municípios pela participação de caminhões na frota
 * (`CAMINHAO / TOTAL × 100`). Mesmo critério de
 * `#/ranking/municipios?tipo=caminhao&indicador=tipo-pct` em
 * `src/ranking-municipios.ts` (preset `caminhoes-pct`) — só a coluna
 * CAMINHAO (não CAMINHAO TRATOR). Exige frota total > 0; ordenação por %
 * decrescente (desempate estável: nome A–Z, depois código IBGE — igual à SPA).
 */
export function topMunicipiosPorProporcaoCaminhoes(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  const comPct = [];
  for (const c of lista) {
    const total = Number(c.total) || 0;
    if (total <= 0) continue;
    const caminhoes = Number(c.caminhoes) || 0;
    comPct.push({
      ...c,
      caminhoes,
      total,
      participacaoPct: (caminhoes / total) * 100,
    });
  }
  comPct.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo),
  );
  return comPct.slice(0, topN);
}

/**
 * Top N municípios pela participação de caminhonetes na frota
 * (`CAMINHONETE / TOTAL × 100`). Mesmo critério de
 * `#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct` em
 * `src/ranking-municipios.ts` (preset de % de caminhonetes) — só a coluna
 * CAMINHONETE (picapes; não camioneta nem utilitário). Exige frota
 * TOTAL > 0; ordenação por % decrescente (desempate estável: nome A–Z,
 * depois código IBGE — igual à SPA e a
 * {@link topMunicipiosPorProporcaoMotos} /
 * {@link topMunicipiosPorProporcaoCaminhoes} /
 * {@link topMunicipiosPorProporcaoCarros}).
 */
export function topMunicipiosPorProporcaoCaminhonetes(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  const comPct = [];
  for (const c of lista) {
    const total = Number(c.total) || 0;
    if (total <= 0) continue;
    const caminhonetes = Number(c.caminhonetes) || 0;
    comPct.push({
      ...c,
      caminhonetes,
      total,
      participacaoPct: (caminhonetes / total) * 100,
    });
  }
  comPct.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo),
  );
  return comPct.slice(0, topN);
}

/**
 * Top N municípios pela participação de ônibus na frota
 * (`ONIBUS / TOTAL × 100`). Mesmo critério de
 * `#/ranking/municipios?tipo=onibus&indicador=tipo-pct` em
 * `src/ranking-municipios.ts` (preset de % de ônibus) — só a coluna
 * ONIBUS (ônibus; não micro-ônibus). Exige frota TOTAL > 0;
 * ordenação por % decrescente (desempate estável: nome A–Z,
 * depois código IBGE — igual à SPA e a
 * {@link topMunicipiosPorProporcaoMotos} /
 * {@link topMunicipiosPorProporcaoCaminhoes} /
 * {@link topMunicipiosPorProporcaoCarros} /
 * {@link topMunicipiosPorProporcaoCaminhonetes}).
 */
export function topMunicipiosPorProporcaoOnibus(
  lista,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  const comPct = [];
  for (const c of lista) {
    const total = Number(c.total) || 0;
    if (total <= 0) continue;
    const onibus = Number(c.onibus) || 0;
    comPct.push({
      ...c,
      onibus,
      total,
      participacaoPct: (onibus / total) * 100,
    });
  }
  comPct.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo),
  );
  return comPct.slice(0, topN);
}

/**
 * Estados ordenados por automóveis (`agg.vetor[iAutomovel]` ou `agg.automoveis`).
 * Sem teto por padrão — os 27 estados da federação.
 */
export function topEstadosPorAutomoveis(porUf, iAutomovel = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const autos =
      iAutomovel >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iAutomovel]) || 0
        : Number(agg.automoveis) || 0;
    if (autos <= 0) continue;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      automoveis: autos,
      total: Number(agg.total) || 0,
      populacao: Number(agg.populacao) || 0,
    });
  }
  lista.sort(
    (a, b) =>
      b.automoveis - a.automoveis ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela maior frota total registrada (SENATRAN TOTAL
 * agregada por UF). Mesmo critério de `#/ranking/estados` (padrão SPA) com
 * `indicador: "total"` em `src/ranking-estados.ts`
 * (`compararLinhasRankingEstados` com `ordenarPor: "valor"`, `ordem: "desc"`).
 * Exige frota TOTAL > 0; ordenação decrescente (desempate estável: nome A–Z,
 * depois UF — igual à SPA). Sem teto — as 27 UFs. Diferente de
 * `topEstadosPorAutomoveis` (só coluna AUTOMOVEL).
 *
 * @param {Map<string, object>} porUf
 * @param {number} [iAutomovel=-1] índice AUTOMOVEL no vetor (opcional)
 */
export function topEstadosPorMaiorFrotaTotal(porUf, iAutomovel = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const total = Number(agg.total) || 0;
    if (total <= 0) continue;
    const autos =
      iAutomovel >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iAutomovel]) || 0
        : Number(agg.automoveis) || 0;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      total,
      automoveis: autos,
      populacao: Number(agg.populacao) || 0,
    });
  }
  lista.sort(
    (a, b) =>
      b.total - a.total ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.uf.localeCompare(b.uf),
  );
  return lista;
}

/**
 * Estados ordenados pela menor frota total registrada (SENATRAN TOTAL
 * agregada por UF). Mesmo critério de `#/ranking/estados?ord=valor-asc`
 * com `indicador: "total"` em `src/ranking-estados.ts`
 * (`compararLinhasRankingEstados` com `ordenarPor: "valor"`, `ordem: "asc"`).
 * Exige frota TOTAL > 0; ordenação crescente (desempate estável: nome A–Z,
 * depois UF — igual à SPA). Sem teto — as 27 UFs.
 *
 * @param {Map<string, object>} porUf
 * @param {number} [iAutomovel=-1] índice AUTOMOVEL no vetor (opcional)
 */
export function topEstadosPorMenorFrotaTotal(porUf, iAutomovel = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const total = Number(agg.total) || 0;
    if (total <= 0) continue;
    const autos =
      iAutomovel >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iAutomovel]) || 0
        : Number(agg.automoveis) || 0;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      total,
      automoveis: autos,
      populacao: Number(agg.populacao) || 0,
    });
  }
  lista.sort(
    (a, b) =>
      a.total - b.total ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.uf.localeCompare(b.uf),
  );
  return lista;
}

/**
 * Estados ordenados por automóveis por 1.000 habitantes (SENATRAN AUTOMOVEL
 * + população IBGE agregada por UF). Sem teto — os 27 estados + DF com
 * automóveis > 0 e população estimada > 0.
 */
export function topEstadosPorAutomoveisPorHabitante(porUf, iAutomovel = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const autos =
      iAutomovel >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iAutomovel]) || 0
        : Number(agg.automoveis) || 0;
    const populacao = Number(agg.populacao) || 0;
    if (autos <= 0 || populacao <= 0) continue;
    const taxa = porMil(autos, populacao);
    if (taxa == null) continue;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      automoveis: autos,
      total: Number(agg.total) || 0,
      populacao,
      taxa,
    });
  }
  lista.sort(
    (a, b) =>
      b.taxa - a.taxa ||
      b.automoveis - a.automoveis ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados por veículos totais por 1.000 habitantes (SENATRAN
 * TOTAL + população IBGE agregada por UF). Mesmo critério de
 * `#/ranking/estados?indicador=por-mil` com tipo TOTAL em
 * `src/ranking-estados.ts` — taxa de motorização (toda a frota, não só
 * automóveis). Sem teto — as 27 UFs com TOTAL > 0 e população > 0;
 * ordenação por taxa decrescente (desempate estável por frota / UF / nome).
 *
 * @param {Map<string, object>} porUf
 */
export function topEstadosPorVeiculosPorHabitante(porUf) {
  const lista = [];
  for (const agg of porUf.values()) {
    const total = Number(agg.total) || 0;
    const populacao = Number(agg.populacao) || 0;
    if (total <= 0 || populacao <= 0) continue;
    const taxa = porMil(total, populacao);
    if (taxa == null) continue;
    const reg = regiaoDaUf(agg.uf);
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      total,
      populacao,
      taxa,
      regiao: reg?.nome ?? "",
      regiaoSlug: reg?.slug ?? "",
    });
  }
  lista.sort(
    (a, b) =>
      b.taxa - a.taxa ||
      b.total - a.total ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados por motocicletas (`agg.vetor[iMotocicleta]` ou
 * `agg.motocicletas`). Sem teto — os 27 estados + DF com coluna MOTOCICLETA.
 */
export function topEstadosPorMotocicletas(porUf, iMotocicleta = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const motos =
      iMotocicleta >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iMotocicleta]) || 0
        : Number(agg.motocicletas) || 0;
    if (motos <= 0) continue;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      motocicletas: motos,
      total: Number(agg.total) || 0,
      populacao: Number(agg.populacao) || 0,
    });
  }
  lista.sort(
    (a, b) =>
      b.motocicletas - a.motocicletas ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados por motocicletas por 1.000 habitantes (SENATRAN
 * MOTOCICLETA + população IBGE agregada por UF). Sem teto — os 27 estados
 * + DF com motocicletas > 0 e população estimada > 0.
 */
export function topEstadosPorMotocicletasPorHabitante(
  porUf,
  iMotocicleta = -1,
) {
  const lista = [];
  for (const agg of porUf.values()) {
    const motos =
      iMotocicleta >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iMotocicleta]) || 0
        : Number(agg.motocicletas) || 0;
    const populacao = Number(agg.populacao) || 0;
    if (motos <= 0 || populacao <= 0) continue;
    const taxa = porMil(motos, populacao);
    if (taxa == null) continue;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      motocicletas: motos,
      total: Number(agg.total) || 0,
      populacao,
      taxa,
    });
  }
  lista.sort(
    (a, b) =>
      b.taxa - a.taxa ||
      b.motocicletas - a.motocicletas ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela participação de automóveis na frota
 * (`AUTOMOVEL / TOTAL × 100`). Mesmo critério de
 * `#/ranking/estados?tipo=automovel&indicador=tipo-pct` em
 * `src/ranking-estados.ts` (preset de % de automóveis) — só a coluna
 * AUTOMOVEL (não camioneta, utilitário nem frota total). Sem teto — as
 * 27 UFs com frota TOTAL > 0; ordenação por % decrescente (desempate
 * estável por UF / nome).
 *
 * @param {Map<string, object>} porUf
 * @param {number} [iAutomovel] índice de AUTOMOVEL em `agg.vetor`
 */
export function topEstadosPorProporcaoCarros(porUf, iAutomovel = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const total = Number(agg.total) || 0;
    if (total <= 0) continue;
    const autos =
      iAutomovel >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iAutomovel]) || 0
        : Number(agg.automoveis) || 0;
    const reg = regiaoDaUf(agg.uf);
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      automoveis: autos,
      total,
      populacao: Number(agg.populacao) || 0,
      regiao: reg?.nome ?? "",
      regiaoSlug: reg?.slug ?? "",
      participacaoPct: (autos / total) * 100,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela participação de motocicletas na frota
 * (`MOTOCICLETA / TOTAL × 100`). Mesmo critério de
 * `#/ranking/estados?indicador=motos-pct` em `src/ranking-estados.ts` —
 * só a coluna MOTOCICLETA (não MOTONETA, ciclomotor, triciclo etc.).
 * Sem teto — as 27 UFs com frota TOTAL > 0; ordenação por %
 * decrescente (desempate estável por UF / nome).
 *
 * @param {Map<string, object>} porUf
 * @param {number} [iMotocicleta] índice de MOTOCICLETA em `agg.vetor`
 */
export function topEstadosPorProporcaoMotos(porUf, iMotocicleta = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const total = Number(agg.total) || 0;
    if (total <= 0) continue;
    const motos =
      iMotocicleta >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iMotocicleta]) || 0
        : Number(agg.motocicletas) || 0;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      motocicletas: motos,
      total,
      populacao: Number(agg.populacao) || 0,
      participacaoPct: (motos / total) * 100,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela participação de caminhões na frota
 * (`CAMINHAO / TOTAL × 100`). Mesmo critério de
 * `#/ranking/estados?tipo=caminhao&indicador=tipo-pct` em
 * `src/ranking-estados.ts` (preset `caminhoes-pct`) — só a coluna CAMINHAO
 * (não CAMINHAO TRATOR). Sem teto — as 27 UFs com frota TOTAL > 0;
 * ordenação por % decrescente (desempate estável por UF / nome).
 *
 * @param {Map<string, object>} porUf
 * @param {number} [iCaminhao] índice de CAMINHAO em `agg.vetor`
 */
export function topEstadosPorProporcaoCaminhoes(porUf, iCaminhao = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const total = Number(agg.total) || 0;
    if (total <= 0) continue;
    const caminhoes =
      iCaminhao >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iCaminhao]) || 0
        : Number(agg.caminhoes) || 0;
    const reg = regiaoDaUf(agg.uf);
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      caminhoes,
      total,
      populacao: Number(agg.populacao) || 0,
      regiao: reg?.nome ?? "",
      regiaoSlug: reg?.slug ?? "",
      participacaoPct: (caminhoes / total) * 100,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela participação de caminhonetes na frota
 * (`CAMINHONETE / TOTAL × 100`). Mesmo critério de
 * `#/ranking/estados?tipo=caminhonete&indicador=tipo-pct` em
 * `src/ranking-estados.ts` — só a coluna CAMINHONETE (picapes; não
 * camioneta nem utilitário). Sem teto — as 27 UFs com frota TOTAL > 0;
 * ordenação por % decrescente (desempate estável por UF / nome).
 *
 * @param {Map<string, object>} porUf
 * @param {number} [iCaminhonete] índice de CAMINHONETE em `agg.vetor`
 */
export function topEstadosPorProporcaoCaminhonetes(porUf, iCaminhonete = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const total = Number(agg.total) || 0;
    if (total <= 0) continue;
    const caminhonetes =
      iCaminhonete >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iCaminhonete]) || 0
        : Number(agg.caminhonetes) || 0;
    const reg = regiaoDaUf(agg.uf);
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      caminhonetes,
      total,
      populacao: Number(agg.populacao) || 0,
      regiao: reg?.nome ?? "",
      regiaoSlug: reg?.slug ?? "",
      participacaoPct: (caminhonetes / total) * 100,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela participação de ônibus na frota
 * (`ONIBUS / TOTAL × 100`). Mesmo critério de
 * `#/ranking/estados?tipo=onibus&indicador=tipo-pct` em
 * `src/ranking-estados.ts` — só a coluna ONIBUS (ônibus; não
 * micro-ônibus). Sem teto — as 27 UFs com frota TOTAL > 0;
 * ordenação por % decrescente (desempate estável por UF / nome).
 *
 * @param {Map<string, object>} porUf
 * @param {number} [iOnibus] índice de ONIBUS em `agg.vetor`
 */
export function topEstadosPorProporcaoOnibus(porUf, iOnibus = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const total = Number(agg.total) || 0;
    if (total <= 0) continue;
    const onibus =
      iOnibus >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iOnibus]) || 0
        : Number(agg.onibus) || 0;
    const reg = regiaoDaUf(agg.uf);
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      onibus,
      total,
      populacao: Number(agg.populacao) || 0,
      regiao: reg?.nome ?? "",
      regiaoSlug: reg?.slug ?? "",
      participacaoPct: (onibus / total) * 100,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados por caminhões (`agg.vetor[iCaminhao]` ou `agg.caminhoes`).
 * Sem teto — os 27 estados + DF com coluna CAMINHAO (não CAMINHAO TRATOR).
 */
export function topEstadosPorCaminhoes(porUf, iCaminhao = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const caminhoes =
      iCaminhao >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iCaminhao]) || 0
        : Number(agg.caminhoes) || 0;
    if (caminhoes <= 0) continue;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      caminhoes,
      total: Number(agg.total) || 0,
      populacao: Number(agg.populacao) || 0,
    });
  }
  lista.sort(
    (a, b) =>
      b.caminhoes - a.caminhoes ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados por caminhonetes (`agg.vetor[iCaminhonete]` ou
 * `agg.caminhonetes`). Sem teto — os 27 estados + DF com coluna CAMINHONETE
 * (picapes; não camioneta nem utilitário).
 */
export function topEstadosPorCaminhonetes(porUf, iCaminhonete = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const caminhonetes =
      iCaminhonete >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iCaminhonete]) || 0
        : Number(agg.caminhonetes) || 0;
    if (caminhonetes <= 0) continue;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      caminhonetes,
      total: Number(agg.total) || 0,
      populacao: Number(agg.populacao) || 0,
    });
  }
  lista.sort(
    (a, b) =>
      b.caminhonetes - a.caminhonetes ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados por ônibus (`agg.vetor[iOnibus]` ou `agg.onibus`).
 * Sem teto — os 27 estados + DF com coluna ONIBUS (ônibus, não micro-ônibus).
 */
export function topEstadosPorOnibus(porUf, iOnibus = -1) {
  const lista = [];
  for (const agg of porUf.values()) {
    const onibus =
      iOnibus >= 0 && Array.isArray(agg.vetor)
        ? Number(agg.vetor[iOnibus]) || 0
        : Number(agg.onibus) || 0;
    if (onibus <= 0) continue;
    lista.push({
      uf: agg.uf,
      nome: agg.nome,
      onibus,
      total: Number(agg.total) || 0,
      populacao: Number(agg.populacao) || 0,
    });
  }
  lista.sort(
    (a, b) =>
      b.onibus - a.onibus ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Combustíveis elétricos e híbridos — mesmos slugs de
 * `SLUGS_ELETRICOS` em `src/ranking-municipios-estado.ts` (grupo
 * "Elétricos e híbridos" do ranking `#/ranking/estados?indicador=eletricos`).
 * Diesel/elétrico fica no grupo diesel e não entra aqui.
 */
export const SLUGS_ELETRICOS = Object.freeze([
  "gasolina-eletrico",
  "eletrico-fonte-externa",
  "gasolina-alcool-eletrico",
  "hibrido-plug-in",
  "hibrido",
  "eletrico",
  "eletrico-fonte-interna",
  "etanol-eletrico",
  "hibrido-gas-natural-veicular",
]);

/**
 * Categoria Diesel pura da SENATRAN (`slug === "diesel"`, bruto `DIESEL`).
 * Mesmo critério do cartão “Mais veículos a diesel (%)” em Destaques
 * (`SLUGS_DIESEL` em `src/destaques.ts`) e do grupo Diesel em
 * `gruposCombustivel` (`src/comparar.ts`). Misturas ficam de fora:
 * `diesel-eletrico`, `diesel-gas-natural-veicular`,
 * `diesel-gas-natural-combustivel`. O ranking de elétricos
 * (`SLUGS_ELETRICOS`) também exclui `diesel-eletrico` do grupo elétrico —
 * aqui ele permanece fora do numerador diesel puro.
 */
export const SLUGS_DIESEL = Object.freeze(["diesel"]);

/**
 * Categoria flex pura da SENATRAN (`slug === "alcool-gasolina"`, bruto
 * `ALCOOL/GASOLINA`, rótulo “Álcool / Gasolina (flex)”).
 * Mesmo critério do cartão “Mais veículos flex (%)” em Destaques
 * (`SLUG_FLEX` / `SLUGS_FLEX` em `src/destaques.ts`) e do grupo Flex em
 * `gruposCombustivel` (`src/comparar.ts`). Misturas ficam de fora:
 * `gasolina-alcool-gas-natural` (flex + GNV),
 * `gasolina-alcool-eletrico` (híbrido flex),
 * `alcool-gas-natural-veicular`, `alcool-gas-natural-combustivel`.
 */
export const SLUGS_FLEX = Object.freeze(["alcool-gasolina"]);

/**
 * Categoria gasolina pura da SENATRAN (`slug === "gasolina"`, bruto
 * `GASOLINA`, rótulo “Gasolina”).
 * Mesmo critério do cartão “Mais veículos a gasolina (%)” em Destaques
 * (`SLUG_GASOLINA` / `SLUGS_GASOLINA` em `src/destaques.ts`) e do grupo
 * Gasolina em `gruposCombustivel` (`src/comparar.ts`). Misturas ficam de
 * fora: `alcool-gasolina` (flex), `gasolina-alcool-gas-natural` (flex +
 * GNV), `gasolina-gas-natural-veicular` (gasolina + GNV),
 * `gasolina-eletrico` (híbrido), `gasolina-alcool-eletrico` (híbrido flex).
 */
export const SLUGS_GASOLINA = Object.freeze(["gasolina"]);

/**
 * Crescimento em % do primeiro ao último valor válido — mesma lógica de
 * `crescimentoSerie` em `src/regiao-estado.ts` (usada por
 * `#/ranking/estados?indicador=crescimento`).
 * @param {readonly (number|null|undefined)[] | undefined} serie
 * @returns {number | null}
 */
export function crescimentoSerie(serie) {
  if (!serie || serie.length < 2) return null;
  const ini = serie.findIndex((v) => v !== null && v !== undefined);
  const fim = serie[serie.length - 1];
  if (ini < 0 || fim === null || fim === undefined) return null;
  const inicio = serie[ini];
  return inicio > 0 ? ((fim - inicio) / inicio) * 100 : null;
}

/**
 * Estados ordenados por crescimento percentual da frota `TOTAL` na série
 * histórica SENATRAN (`historico/nacional.json` + meses de
 * `historico/meta.json` / `nacional.meses`).
 * Critério idêntico a `#/ranking/estados?indicador=crescimento`:
 * primeiro ponto válido → último ponto válido via {@link crescimentoSerie}.
 * Sem teto — as 27 UFs com crescimento calculável; ordenação por %
 * decrescente (desempate estável por UF / nome).
 *
 * @param {Record<string, { TOTAL?: readonly (number|null|undefined)[] }>} series
 * @param {readonly string[]} meses — ex.: `historico/meta.json` → `meses`
 * @param {Record<string, string>} [nomesUf]
 */
export function topEstadosPorCrescimentoFrota(series, meses, nomesUf = {}) {
  if (!Array.isArray(meses) || meses.length < 2) {
    throw new Error(
      "historico/meta.json (ou nacional.meses) sem meses suficientes para crescimento",
    );
  }
  // 27 UFs oficiais (meta.ufs / CODIGOS_CAPITAIS) — nunca BR nem regiões.
  const ufsAlvo = Object.keys(nomesUf || {}).length
    ? Object.keys(nomesUf).map((u) => String(u).toUpperCase())
    : Object.keys(CODIGOS_CAPITAIS);
  const lista = [];
  for (const ufRaw of ufsAlvo) {
    const uf = String(ufRaw || "").toUpperCase();
    if (!/^[A-Z]{2}$/.test(uf) || uf === "BR") continue;
    const serie = series?.[uf]?.TOTAL;
    if (!Array.isArray(serie) || serie.length !== meses.length) {
      throw new Error(
        `série TOTAL ausente ou incompleta para UF ${uf} (esperado ${meses.length} meses)`,
      );
    }
    const ini = serie.findIndex((v) => v !== null && v !== undefined);
    const fimIdx = serie.length - 1;
    const fim = serie[fimIdx];
    if (ini < 0 || fim === null || fim === undefined) continue;
    const frotaInicial = Number(serie[ini]);
    const frotaAtual = Number(fim);
    if (!Number.isFinite(frotaInicial) || !Number.isFinite(frotaAtual)) {
      continue;
    }
    const crescimentoPct = crescimentoSerie(serie);
    if (crescimentoPct === null) continue;
    const mesInicial = String(meses[ini] ?? "");
    const mesAtual = String(meses[fimIdx] ?? "");
    lista.push({
      uf,
      nome: nomesUf[uf] || uf,
      crescimentoPct,
      frotaInicial: Math.trunc(frotaInicial),
      frotaAtual: Math.trunc(frotaAtual),
      mesInicial,
      mesAtual,
      rotuloInicial: rotuloMes(mesInicial),
      rotuloAtual: rotuloMes(mesAtual),
    });
  }
  lista.sort(
    (a, b) =>
      b.crescimentoPct - a.crescimentoPct ||
      a.uf.localeCompare(b.uf) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  return lista;
}

/**
 * Desfaz delta-encoding preservando `null` — mesma lógica de
 * `decodificarDiferencas` em `src/historico.ts`.
 * Não usar {@link desfazerDelta} aqui: ele trata `null` como 0.
 * @param {readonly (number|null|undefined)[]} deltas
 * @returns {(number|null)[]}
 */
export function decodificarDiferencasHistorico(deltas) {
  const out = [];
  let anterior = 0;
  for (const d of deltas ?? []) {
    if (d === null || d === undefined) {
      out.push(null);
      continue;
    }
    anterior += Number(d);
    out.push(anterior);
  }
  return out;
}

/**
 * Crescimento (%) entre o primeiro e o último ponto da série decodificada —
 * mesma lógica de `crescimentoPorCodigo` em `src/ranking-municipios.ts`
 * (`serie[0]` → `serie[último]`; `null` se base ≤ 0 ou pontas ausentes).
 * Diferente de {@link crescimentoSerie} (estados), não procura o “primeiro
 * ponto válido” no meio da série.
 * @param {readonly (number|null|undefined)[] | undefined} serie
 * @returns {number | null}
 */
export function crescimentoSerieMunicipal(serie) {
  if (!serie || serie.length < 2) return null;
  const de = serie[0];
  const para = serie[serie.length - 1];
  if (
    de === null ||
    de === undefined ||
    para === null ||
    para === undefined ||
    de <= 0
  ) {
    return null;
  }
  return ((para - de) / de) * 100;
}

/**
 * Top N municípios por crescimento percentual da frota `TOTAL` na série
 * histórica SENATRAN (`historico/tipo/total.json` + meses de
 * `historico/meta.json`).
 * Critério idêntico a `#/ranking/municipios?indicador=crescimento` via
 * `crescimentoPorCodigo`: decodifica diferenças (preservando `null`) e
 * calcula ((último − primeiro) / primeiro) × 100 quando o primeiro ponto
 * existe e é &gt; 0. Sem piso de população — a fórmula em si não aplica.
 * Ordenação por % decrescente (desempate estável por código / nome).
 *
 * @param {{ municipios?: readonly (string|number)[], v?: readonly (readonly (number|null|undefined)[])[], meses?: readonly string[] }} historicoTipo
 * @param {readonly string[]} meses — ex.: `historico/meta.json` → `meses`
 * @param {Record<string, { nome?: string, uf?: string }>} [municipiosInfo]
 * @param {number} [topN]
 */
export function topMunicipiosPorCrescimentoFrota(
  historicoTipo,
  meses,
  municipiosInfo = {},
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  if (!Array.isArray(meses) || meses.length < 2) {
    throw new Error(
      "historico/meta.json sem meses suficientes para crescimento municipal",
    );
  }
  const codigos = historicoTipo?.municipios;
  const valores = historicoTipo?.v;
  if (!Array.isArray(codigos) || !Array.isArray(valores)) {
    throw new Error(
      "historico/tipo/total.json inválido (faltam municipios ou v)",
    );
  }
  if (codigos.length !== valores.length) {
    throw new Error(
      `historico/tipo/total: ${codigos.length} municípios vs ${valores.length} séries`,
    );
  }
  if (
    Array.isArray(historicoTipo?.meses) &&
    (historicoTipo.meses.length !== meses.length ||
      historicoTipo.meses.some((m, i) => m !== meses[i]))
  ) {
    throw new Error(
      "historico/meta.json e historico/tipo/total.json discordam em meses[]",
    );
  }
  const mesInicial = String(meses[0] ?? "");
  const mesAtual = String(meses[meses.length - 1] ?? "");
  const rotuloInicial = rotuloMes(mesInicial);
  const rotuloAtual = rotuloMes(mesAtual);
  const lista = [];
  for (let i = 0; i < codigos.length; i += 1) {
    const codigo = String(codigos[i] ?? "");
    if (!codigo) continue;
    const deltas = valores[i];
    if (!Array.isArray(deltas)) {
      throw new Error(
        `historico/tipo/total sem série para município ${codigo}`,
      );
    }
    if (deltas.length !== meses.length) {
      throw new Error(
        `série de ${codigo}: ${deltas.length} pontos para ${meses.length} meses`,
      );
    }
    const serie = decodificarDiferencasHistorico(deltas);
    const crescimentoPct = crescimentoSerieMunicipal(serie);
    if (crescimentoPct === null) continue;
    const frotaInicial = Number(serie[0]);
    const frotaAtual = Number(serie[serie.length - 1]);
    if (!Number.isFinite(frotaInicial) || !Number.isFinite(frotaAtual)) {
      continue;
    }
    const info = municipiosInfo[codigo] ?? {};
    lista.push({
      codigo,
      nome: info.nome || codigo,
      uf: String(info.uf || "").toUpperCase(),
      crescimentoPct,
      frotaInicial: Math.trunc(frotaInicial),
      frotaAtual: Math.trunc(frotaAtual),
      mesInicial,
      mesAtual,
      rotuloInicial,
      rotuloAtual,
    });
  }
  lista.sort(
    (a, b) =>
      b.crescimentoPct - a.crescimentoPct ||
      a.codigo.localeCompare(b.codigo) ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const n = Math.max(0, Number(topN) || 0);
  return n > 0 ? lista.slice(0, n) : lista;
}

/**
 * Estados ordenados pela participação (%) de veículos elétricos e híbridos
 * na frota (planilha de combustível / `dim/nacional.ufs.*.combustivel`).
 * - `eletrificados`: soma dos slugs em {@link SLUGS_ELETRICOS}
 * - `totalCombustivel`: soma de todas as categorias da mesma planilha da UF
 * - `participacaoPct`: eletrificados / totalCombustivel * 100
 * Mesmo critério de `eletricosPorUf` em `src/ranking-estados.ts` e do
 * ranking `#/ranking/estados?indicador=eletricos`.
 * Sem teto — as 27 UFs com quantidade > 0; ordenação por % decrescente
 * (desempate estável: nome A–Z, depois UF — igual à SPA).
 *
 * @param {Record<string, { combustivel?: number[] }>} ufsDim
 * @param {{ slug?: string }[] | string[]} categoriasCombustivel
 * @param {Record<string, string>} [nomesUf]
 */
export function topEstadosPorVeiculosEletricos(
  ufsDim,
  categoriasCombustivel,
  nomesUf = {},
) {
  const cats = Array.isArray(categoriasCombustivel)
    ? categoriasCombustivel.map((c) =>
        typeof c === "string" ? c : String(c?.slug ?? ""),
      )
    : [];
  const indices = SLUGS_ELETRICOS.map((s) => cats.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0) {
    throw new Error(
      "Nenhuma categoria de elétricos e híbridos em dim/meta (SLUGS_ELETRICOS)",
    );
  }
  const lista = [];
  for (const [ufRaw, dimUf] of Object.entries(ufsDim || {})) {
    const uf = String(ufRaw || "").toUpperCase();
    const combustivel = dimUf?.combustivel;
    if (!Array.isArray(combustivel)) {
      throw new Error(
        `dim/nacional.json sem combustível (d_combustivel) para UF ${uf}`,
      );
    }
    if (combustivel.length !== cats.length) {
      throw new Error(
        `combustível de ${uf}: ${combustivel.length} valores para ${cats.length} categorias`,
      );
    }
    const eletrificados = indices.reduce(
      (a, i) => a + (Number(combustivel[i]) || 0),
      0,
    );
    const totalCombustivel = combustivel.reduce(
      (a, v) => a + (Number(v) || 0),
      0,
    );
    if (eletrificados <= 0) continue;
    const participacaoPct =
      totalCombustivel > 0 ? (eletrificados / totalCombustivel) * 100 : 0;
    lista.push({
      uf,
      nome: nomesUf[uf] || uf,
      eletrificados,
      totalCombustivel,
      participacaoPct,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.uf.localeCompare(b.uf, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela proporção (%) de veículos a diesel na frota
 * (planilha de combustível / `dim/nacional.ufs.*.combustivel`).
 * - `diesel`: soma dos slugs em {@link SLUGS_DIESEL} (só `diesel` / DIESEL)
 * - `totalCombustivel`: soma de todas as categorias da mesma planilha da UF
 * - `participacaoPct`: diesel / totalCombustivel * 100
 * Misturas diesel/elétrico e diesel/GNV não entram no numerador — o mesmo
 * recorte do cartão de Destaques e do grupo Diesel do comparador.
 * Sem teto — as 27 UFs com frota de combustível > 0; ordenação por %
 * decrescente (desempate estável: nome A–Z, depois UF — igual a
 * {@link topEstadosPorVeiculosEletricos}).
 *
 * @param {Record<string, { combustivel?: number[] }>} ufsDim
 * @param {{ slug?: string }[] | string[]} categoriasCombustivel
 * @param {Record<string, string>} [nomesUf]
 */
export function topEstadosPorProporcaoDiesel(
  ufsDim,
  categoriasCombustivel,
  nomesUf = {},
) {
  const cats = Array.isArray(categoriasCombustivel)
    ? categoriasCombustivel.map((c) =>
        typeof c === "string" ? c : String(c?.slug ?? ""),
      )
    : [];
  const indices = SLUGS_DIESEL.map((s) => cats.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0) {
    throw new Error(
      "Nenhuma categoria diesel em dim/meta (SLUGS_DIESEL / slug diesel)",
    );
  }
  const lista = [];
  for (const [ufRaw, dimUf] of Object.entries(ufsDim || {})) {
    const uf = String(ufRaw || "").toUpperCase();
    const combustivel = dimUf?.combustivel;
    if (!Array.isArray(combustivel)) {
      throw new Error(
        `dim/nacional.json sem combustível (d_combustivel) para UF ${uf}`,
      );
    }
    if (combustivel.length !== cats.length) {
      throw new Error(
        `combustível de ${uf}: ${combustivel.length} valores para ${cats.length} categorias`,
      );
    }
    const diesel = indices.reduce(
      (a, i) => a + (Number(combustivel[i]) || 0),
      0,
    );
    const totalCombustivel = combustivel.reduce(
      (a, v) => a + (Number(v) || 0),
      0,
    );
    if (totalCombustivel <= 0) continue;
    const participacaoPct = (diesel / totalCombustivel) * 100;
    lista.push({
      uf,
      nome: nomesUf[uf] || uf,
      diesel,
      totalCombustivel,
      participacaoPct,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.uf.localeCompare(b.uf, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela proporção (%) de veículos flex na frota
 * (planilha de combustível / `dim/nacional.ufs.*.combustivel`).
 * - `flex`: soma dos slugs em {@link SLUGS_FLEX} (só `alcool-gasolina` /
 *   ALCOOL/GASOLINA)
 * - `totalCombustivel`: soma de todas as categorias da mesma planilha da UF
 * - `participacaoPct`: flex / totalCombustivel * 100
 * Misturas flex+GNV e híbrido flex não entram no numerador — o mesmo
 * recorte do cartão de Destaques e do grupo Flex do comparador.
 * Sem teto — as 27 UFs com frota de combustível > 0; ordenação por %
 * decrescente (desempate estável: nome A–Z, depois UF — igual a
 * {@link topEstadosPorProporcaoDiesel}).
 *
 * @param {Record<string, { combustivel?: number[] }>} ufsDim
 * @param {{ slug?: string }[] | string[]} categoriasCombustivel
 * @param {Record<string, string>} [nomesUf]
 */
export function topEstadosPorProporcaoFlex(
  ufsDim,
  categoriasCombustivel,
  nomesUf = {},
) {
  const cats = Array.isArray(categoriasCombustivel)
    ? categoriasCombustivel.map((c) =>
        typeof c === "string" ? c : String(c?.slug ?? ""),
      )
    : [];
  const indices = SLUGS_FLEX.map((s) => cats.indexOf(s)).filter((i) => i >= 0);
  if (indices.length === 0) {
    throw new Error(
      "Nenhuma categoria flex em dim/meta (SLUGS_FLEX / slug alcool-gasolina)",
    );
  }
  const lista = [];
  for (const [ufRaw, dimUf] of Object.entries(ufsDim || {})) {
    const uf = String(ufRaw || "").toUpperCase();
    const combustivel = dimUf?.combustivel;
    if (!Array.isArray(combustivel)) {
      throw new Error(
        `dim/nacional.json sem combustível (d_combustivel) para UF ${uf}`,
      );
    }
    if (combustivel.length !== cats.length) {
      throw new Error(
        `combustível de ${uf}: ${combustivel.length} valores para ${cats.length} categorias`,
      );
    }
    const flex = indices.reduce((a, i) => a + (Number(combustivel[i]) || 0), 0);
    const totalCombustivel = combustivel.reduce(
      (a, v) => a + (Number(v) || 0),
      0,
    );
    if (totalCombustivel <= 0) continue;
    const participacaoPct = (flex / totalCombustivel) * 100;
    lista.push({
      uf,
      nome: nomesUf[uf] || uf,
      flex,
      totalCombustivel,
      participacaoPct,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.uf.localeCompare(b.uf, "pt-BR"),
  );
  return lista;
}

/**
 * Estados ordenados pela proporção (%) de veículos a gasolina na frota
 * (planilha de combustível / `dim/nacional.ufs.*.combustivel`).
 * - `gasolina`: soma dos slugs em {@link SLUGS_GASOLINA} (só `gasolina` /
 *   GASOLINA)
 * - `totalCombustivel`: soma de todas as categorias da mesma planilha da UF
 * - `participacaoPct`: gasolina / totalCombustivel * 100
 * Flex (`alcool-gasolina`) e misturas gasolina+GNV / híbridos não entram
 * no numerador — o mesmo recorte do cartão de Destaques e do grupo
 * Gasolina do comparador.
 * Sem teto — as 27 UFs com frota de combustível > 0; ordenação por %
 * decrescente (desempate estável: nome A–Z, depois UF — igual a
 * {@link topEstadosPorProporcaoDiesel}).
 *
 * @param {Record<string, { combustivel?: number[] }>} ufsDim
 * @param {{ slug?: string }[] | string[]} categoriasCombustivel
 * @param {Record<string, string>} [nomesUf]
 */
export function topEstadosPorProporcaoGasolina(
  ufsDim,
  categoriasCombustivel,
  nomesUf = {},
) {
  const cats = Array.isArray(categoriasCombustivel)
    ? categoriasCombustivel.map((c) =>
        typeof c === "string" ? c : String(c?.slug ?? ""),
      )
    : [];
  const indices = SLUGS_GASOLINA.map((s) => cats.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0) {
    throw new Error(
      "Nenhuma categoria gasolina em dim/meta (SLUGS_GASOLINA / slug gasolina)",
    );
  }
  const lista = [];
  for (const [ufRaw, dimUf] of Object.entries(ufsDim || {})) {
    const uf = String(ufRaw || "").toUpperCase();
    const combustivel = dimUf?.combustivel;
    if (!Array.isArray(combustivel)) {
      throw new Error(
        `dim/nacional.json sem combustível (d_combustivel) para UF ${uf}`,
      );
    }
    if (combustivel.length !== cats.length) {
      throw new Error(
        `combustível de ${uf}: ${combustivel.length} valores para ${cats.length} categorias`,
      );
    }
    const gasolina = indices.reduce(
      (a, i) => a + (Number(combustivel[i]) || 0),
      0,
    );
    const totalCombustivel = combustivel.reduce(
      (a, v) => a + (Number(v) || 0),
      0,
    );
    if (totalCombustivel <= 0) continue;
    const participacaoPct = (gasolina / totalCombustivel) * 100;
    lista.push({
      uf,
      nome: nomesUf[uf] || uf,
      gasolina,
      totalCombustivel,
      participacaoPct,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.uf.localeCompare(b.uf, "pt-BR"),
  );
  return lista;
}

/**
 * Top N municípios pela proporção (%) de veículos a diesel na frota
 * (planilha de combustível / `dim/mapa/combustivel.json`).
 * - `diesel`: soma dos slugs em {@link SLUGS_DIESEL} (só `diesel` / DIESEL)
 * - `totalCombustivel`: soma de todas as categorias da mesma planilha do município
 * - `participacaoPct`: diesel / totalCombustivel * 100
 * Misturas diesel/elétrico e diesel/GNV não entram no numerador — o mesmo
 * recorte de {@link topEstadosPorProporcaoDiesel}, do cartão de Destaques e
 * do grupo Diesel do comparador.
 * Só entram municípios com `totalCombustivel >= {@link MIN_VEICULOS_PROPORCAO_DIESEL_CIDADES}`
 * (10.000), no mesmo espírito do corte de `cidades-frota-mais-nova`.
 * Ordenação por % decrescente (desempate estável: nome A–Z, depois código
 * IBGE — igual a {@link topMunicipiosPorVeiculosEletricos}).
 *
 * @param {{ municipios?: (string|number)[], v?: number[][] }} mapaCombustivel
 * @param {{ slug?: string }[] | string[]} categoriasCombustivel
 * @param {Record<string, { nome?: string, uf?: string }>} [municipiosInfo]
 * @param {number} [topN]
 * @param {number} [minTotal]
 */
export function topMunicipiosPorProporcaoDiesel(
  mapaCombustivel,
  categoriasCombustivel,
  municipiosInfo = {},
  topN = TOP_RANKINGS_ESPECIFICOS,
  minTotal = MIN_VEICULOS_PROPORCAO_DIESEL_CIDADES,
) {
  const cats = Array.isArray(categoriasCombustivel)
    ? categoriasCombustivel.map((c) =>
        typeof c === "string" ? c : String(c?.slug ?? ""),
      )
    : [];
  const indices = SLUGS_DIESEL.map((s) => cats.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0) {
    throw new Error(
      "Nenhuma categoria diesel em dim/meta (SLUGS_DIESEL / slug diesel)",
    );
  }
  const codigos = mapaCombustivel?.municipios;
  const valores = mapaCombustivel?.v;
  if (!Array.isArray(codigos) || !Array.isArray(valores)) {
    throw new Error(
      "dim/mapa/combustivel.json inválido (faltam municipios ou v)",
    );
  }
  if (codigos.length !== valores.length) {
    throw new Error(
      `dim/mapa/combustivel: ${codigos.length} municípios vs ${valores.length} linhas`,
    );
  }
  const minimo = Math.max(0, Number(minTotal) || 0);
  const lista = [];
  for (let i = 0; i < codigos.length; i += 1) {
    const codigo = String(codigos[i] ?? "");
    if (!codigo) continue;
    const linha = valores[i];
    if (!Array.isArray(linha)) {
      throw new Error(
        `dim/mapa/combustivel sem vetor de combustível para município ${codigo}`,
      );
    }
    if (linha.length !== cats.length) {
      throw new Error(
        `combustível de ${codigo}: ${linha.length} valores para ${cats.length} categorias`,
      );
    }
    const diesel = indices.reduce((a, j) => a + (Number(linha[j]) || 0), 0);
    const totalCombustivel = linha.reduce((a, v) => a + (Number(v) || 0), 0);
    if (totalCombustivel < minimo) continue;
    if (totalCombustivel <= 0) continue;
    const participacaoPct = (diesel / totalCombustivel) * 100;
    const info = municipiosInfo[codigo] ?? {};
    lista.push({
      codigo,
      nome: info.nome || codigo,
      uf: String(info.uf || "").toUpperCase(),
      diesel,
      totalCombustivel,
      participacaoPct,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo, "pt-BR"),
  );
  const n = Math.max(0, Number(topN) || 0);
  return n > 0 ? lista.slice(0, n) : lista;
}

/**
 * Top N municípios pela proporção (%) de veículos flex na frota
 * (planilha de combustível / `dim/mapa/combustivel.json`).
 * - `flex`: soma dos slugs em {@link SLUGS_FLEX} (só `alcool-gasolina` /
 *   ALCOOL/GASOLINA)
 * - `totalCombustivel`: soma de todas as categorias da mesma planilha do município
 * - `participacaoPct`: flex / totalCombustivel * 100
 * Misturas flex+GNV e híbrido flex não entram no numerador — o mesmo
 * recorte de {@link topEstadosPorProporcaoFlex}, do cartão de Destaques e
 * do grupo Flex do comparador.
 * Só entram municípios com `totalCombustivel >= {@link MIN_VEICULOS_PROPORCAO_FLEX_CIDADES}`
 * (10.000), no mesmo espírito do corte de `cidades-proporcao-diesel`.
 * Ordenação por % decrescente (desempate estável: nome A–Z, depois código
 * IBGE — igual a {@link topMunicipiosPorProporcaoDiesel}).
 *
 * @param {{ municipios?: (string|number)[], v?: number[][] }} mapaCombustivel
 * @param {{ slug?: string }[] | string[]} categoriasCombustivel
 * @param {Record<string, { nome?: string, uf?: string }>} [municipiosInfo]
 * @param {number} [topN]
 * @param {number} [minTotal]
 */
export function topMunicipiosPorProporcaoFlex(
  mapaCombustivel,
  categoriasCombustivel,
  municipiosInfo = {},
  topN = TOP_RANKINGS_ESPECIFICOS,
  minTotal = MIN_VEICULOS_PROPORCAO_FLEX_CIDADES,
) {
  const cats = Array.isArray(categoriasCombustivel)
    ? categoriasCombustivel.map((c) =>
        typeof c === "string" ? c : String(c?.slug ?? ""),
      )
    : [];
  const indices = SLUGS_FLEX.map((s) => cats.indexOf(s)).filter((i) => i >= 0);
  if (indices.length === 0) {
    throw new Error(
      "Nenhuma categoria flex em dim/meta (SLUGS_FLEX / slug alcool-gasolina)",
    );
  }
  const codigos = mapaCombustivel?.municipios;
  const valores = mapaCombustivel?.v;
  if (!Array.isArray(codigos) || !Array.isArray(valores)) {
    throw new Error(
      "dim/mapa/combustivel.json inválido (faltam municipios ou v)",
    );
  }
  if (codigos.length !== valores.length) {
    throw new Error(
      `dim/mapa/combustivel: ${codigos.length} municípios vs ${valores.length} linhas`,
    );
  }
  const minimo = Math.max(0, Number(minTotal) || 0);
  const lista = [];
  for (let i = 0; i < codigos.length; i += 1) {
    const codigo = String(codigos[i] ?? "");
    if (!codigo) continue;
    const linha = valores[i];
    if (!Array.isArray(linha)) {
      throw new Error(
        `dim/mapa/combustivel sem vetor de combustível para município ${codigo}`,
      );
    }
    if (linha.length !== cats.length) {
      throw new Error(
        `combustível de ${codigo}: ${linha.length} valores para ${cats.length} categorias`,
      );
    }
    const flex = indices.reduce((a, j) => a + (Number(linha[j]) || 0), 0);
    const totalCombustivel = linha.reduce((a, v) => a + (Number(v) || 0), 0);
    if (totalCombustivel < minimo) continue;
    if (totalCombustivel <= 0) continue;
    const participacaoPct = (flex / totalCombustivel) * 100;
    const info = municipiosInfo[codigo] ?? {};
    lista.push({
      codigo,
      nome: info.nome || codigo,
      uf: String(info.uf || "").toUpperCase(),
      flex,
      totalCombustivel,
      participacaoPct,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo, "pt-BR"),
  );
  const n = Math.max(0, Number(topN) || 0);
  return n > 0 ? lista.slice(0, n) : lista;
}

/**
 * Top N municípios pela proporção (%) de veículos a gasolina na frota
 * (planilha de combustível / `dim/mapa/combustivel.json`).
 * - `gasolina`: soma dos slugs em {@link SLUGS_GASOLINA} (só `gasolina` /
 *   GASOLINA)
 * - `totalCombustivel`: soma de todas as categorias da mesma planilha do município
 * - `participacaoPct`: gasolina / totalCombustivel * 100
 * Flex (`alcool-gasolina`) e misturas gasolina+GNV / híbridos não entram
 * no numerador — o mesmo recorte de {@link topEstadosPorProporcaoGasolina},
 * do cartão de Destaques e do grupo Gasolina do comparador.
 * Só entram municípios com `totalCombustivel >= {@link MIN_VEICULOS_PROPORCAO_GASOLINA_CIDADES}`
 * (10.000), no mesmo espírito do corte de `cidades-proporcao-diesel` /
 * `cidades-proporcao-flex`.
 * Ordenação por % decrescente (desempate estável: nome A–Z, depois código
 * IBGE — igual a {@link topMunicipiosPorProporcaoDiesel}).
 *
 * @param {{ municipios?: (string|number)[], v?: number[][] }} mapaCombustivel
 * @param {{ slug?: string }[] | string[]} categoriasCombustivel
 * @param {Record<string, { nome?: string, uf?: string }>} [municipiosInfo]
 * @param {number} [topN]
 * @param {number} [minTotal]
 */
export function topMunicipiosPorProporcaoGasolina(
  mapaCombustivel,
  categoriasCombustivel,
  municipiosInfo = {},
  topN = TOP_RANKINGS_ESPECIFICOS,
  minTotal = MIN_VEICULOS_PROPORCAO_GASOLINA_CIDADES,
) {
  const cats = Array.isArray(categoriasCombustivel)
    ? categoriasCombustivel.map((c) =>
        typeof c === "string" ? c : String(c?.slug ?? ""),
      )
    : [];
  const indices = SLUGS_GASOLINA.map((s) => cats.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0) {
    throw new Error(
      "Nenhuma categoria gasolina em dim/meta (SLUGS_GASOLINA / slug gasolina)",
    );
  }
  const codigos = mapaCombustivel?.municipios;
  const valores = mapaCombustivel?.v;
  if (!Array.isArray(codigos) || !Array.isArray(valores)) {
    throw new Error(
      "dim/mapa/combustivel.json inválido (faltam municipios ou v)",
    );
  }
  if (codigos.length !== valores.length) {
    throw new Error(
      `dim/mapa/combustivel: ${codigos.length} municípios vs ${valores.length} linhas`,
    );
  }
  const minimo = Math.max(0, Number(minTotal) || 0);
  const lista = [];
  for (let i = 0; i < codigos.length; i += 1) {
    const codigo = String(codigos[i] ?? "");
    if (!codigo) continue;
    const linha = valores[i];
    if (!Array.isArray(linha)) {
      throw new Error(
        `dim/mapa/combustivel sem vetor de combustível para município ${codigo}`,
      );
    }
    if (linha.length !== cats.length) {
      throw new Error(
        `combustível de ${codigo}: ${linha.length} valores para ${cats.length} categorias`,
      );
    }
    const gasolina = indices.reduce((a, j) => a + (Number(linha[j]) || 0), 0);
    const totalCombustivel = linha.reduce((a, v) => a + (Number(v) || 0), 0);
    if (totalCombustivel < minimo) continue;
    if (totalCombustivel <= 0) continue;
    const participacaoPct = (gasolina / totalCombustivel) * 100;
    const info = municipiosInfo[codigo] ?? {};
    lista.push({
      codigo,
      nome: info.nome || codigo,
      uf: String(info.uf || "").toUpperCase(),
      gasolina,
      totalCombustivel,
      participacaoPct,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo, "pt-BR"),
  );
  const n = Math.max(0, Number(topN) || 0);
  return n > 0 ? lista.slice(0, n) : lista;
}

/**
 * Top N municípios pela participação (%) de veículos elétricos e híbridos
 * na frota (planilha de combustível / `dim/mapa/combustivel.json`).
 * - `eletrificados`: soma dos slugs em {@link SLUGS_ELETRICOS}
 * - `totalCombustivel`: soma de todas as categorias da mesma planilha do município
 * - `participacaoPct`: eletrificados / totalCombustivel * 100
 * Ordenação por % decrescente (desempate estável: nome A–Z, depois código
 * IBGE — igual à SPA). Mesmo critério de `eletricosPorCodigo` em
 * `src/ranking-municipios.ts` e do ranking
 * `#/ranking/municipios?indicador=eletricos`.
 *
 * @param {{ municipios?: (string|number)[], v?: number[][] }} mapaCombustivel
 * @param {{ slug?: string }[] | string[]} categoriasCombustivel
 * @param {Record<string, { nome?: string, uf?: string }>} [municipiosInfo]
 * @param {number} [topN]
 */
export function topMunicipiosPorVeiculosEletricos(
  mapaCombustivel,
  categoriasCombustivel,
  municipiosInfo = {},
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  const cats = Array.isArray(categoriasCombustivel)
    ? categoriasCombustivel.map((c) =>
        typeof c === "string" ? c : String(c?.slug ?? ""),
      )
    : [];
  const indices = SLUGS_ELETRICOS.map((s) => cats.indexOf(s)).filter(
    (i) => i >= 0,
  );
  if (indices.length === 0) {
    throw new Error(
      "Nenhuma categoria de elétricos e híbridos em dim/meta (SLUGS_ELETRICOS)",
    );
  }
  const codigos = mapaCombustivel?.municipios;
  const valores = mapaCombustivel?.v;
  if (!Array.isArray(codigos) || !Array.isArray(valores)) {
    throw new Error(
      "dim/mapa/combustivel.json inválido (faltam municipios ou v)",
    );
  }
  if (codigos.length !== valores.length) {
    throw new Error(
      `dim/mapa/combustivel: ${codigos.length} municípios vs ${valores.length} linhas`,
    );
  }
  const lista = [];
  for (let i = 0; i < codigos.length; i += 1) {
    const codigo = String(codigos[i] ?? "");
    if (!codigo) continue;
    const linha = valores[i];
    if (!Array.isArray(linha)) {
      throw new Error(
        `dim/mapa/combustivel sem vetor de combustível para município ${codigo}`,
      );
    }
    if (linha.length !== cats.length) {
      throw new Error(
        `combustível de ${codigo}: ${linha.length} valores para ${cats.length} categorias`,
      );
    }
    const eletrificados = indices.reduce(
      (a, j) => a + (Number(linha[j]) || 0),
      0,
    );
    if (eletrificados <= 0) continue;
    const totalCombustivel = linha.reduce((a, v) => a + (Number(v) || 0), 0);
    const participacaoPct =
      totalCombustivel > 0 ? (eletrificados / totalCombustivel) * 100 : 0;
    const info = municipiosInfo[codigo] ?? {};
    lista.push({
      codigo,
      nome: info.nome || codigo,
      uf: String(info.uf || "").toUpperCase(),
      eletrificados,
      totalCombustivel,
      participacaoPct,
    });
  }
  lista.sort(
    (a, b) =>
      b.participacaoPct - a.participacaoPct ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo, "pt-BR"),
  );
  const n = Math.max(0, Number(topN) || 0);
  return n > 0 ? lista.slice(0, n) : lista;
}

/**
 * Top N marcas por registros, sem entradas `"Sem modelo informado"`.
 */
export function topMarcasPorRegistros(
  indiceMarcas,
  topN = TOP_RANKINGS_ESPECIFICOS,
) {
  return selecionarMarcas(indiceMarcas, { topN, iconicas: [] }).filter(
    (m) => !eModeloSemInformacao(m),
  );
}

/**
 * Links das páginas de rankings específicos de alta busca.
 * `profundidade`: níveis de `../` até a raiz (1 = hub `/rankings/`).
 * Em profundidade 1, os hrefs ficam relativos ao hub (`cidades-mais-carros/`).
 */
export function linksRankingsEspecificos(profundidade = 1) {
  const n = Math.max(1, Number(profundidade) || 1);
  const prefix = n === 1 ? "" : n === 2 ? "../" : "../".repeat(n - 1);
  return [
    {
      href: `${prefix}cidades-mais-carros/`,
      rotulo: "Cidades com mais carros",
    },
    {
      href: `${prefix}cidades-maior-frota/`,
      rotulo: "Cidades com maior frota de veículos",
    },
    {
      href: `${prefix}cidades-carros-exclusivos/`,
      rotulo: "Cidades com mais carros exclusivos",
    },
    {
      href: `${prefix}cidades-motos-exclusivas/`,
      rotulo: "Cidades com mais motos exclusivas",
    },
    {
      href: `${prefix}cidades-menos-carros/`,
      rotulo: "Cidades com menos carros",
    },
    {
      href: `${prefix}carros-por-habitante/`,
      rotulo: "Carros por habitante",
    },
    {
      href: `${prefix}estados-mais-carros/`,
      rotulo: "Estados com mais carros",
    },
    {
      href: `${prefix}estados-maior-frota/`,
      rotulo: "Estados com maior frota de veículos",
    },
    {
      href: `${prefix}estados-carros-exclusivos/`,
      rotulo: "Estados com mais carros exclusivos",
    },
    {
      href: `${prefix}estados-menos-carros/`,
      rotulo: "Estados com menos carros",
    },
    {
      href: `${prefix}estados-carros-por-habitante/`,
      rotulo: "Estados: carros por habitante",
    },
    {
      href: `${prefix}estados-proporcao-carros/`,
      rotulo: "Estados: proporção de carros na frota",
    },
    {
      href: `${prefix}cidades-proporcao-carros/`,
      rotulo: "Cidades: proporção de carros na frota",
    },
    {
      href: `${prefix}estados-veiculos-por-habitante/`,
      rotulo: "Estados: veículos por habitante",
    },
    {
      href: `${prefix}cidades-veiculos-por-habitante/`,
      rotulo: "Cidades: veículos por habitante",
    },
    {
      href: `${prefix}cidades-mais-motos/`,
      rotulo: "Cidades com mais motos",
    },
    {
      href: `${prefix}motos-por-habitante/`,
      rotulo: "Motos por habitante",
    },
    {
      href: `${prefix}estados-mais-motos/`,
      rotulo: "Estados com mais motos",
    },
    {
      href: `${prefix}estados-motos-exclusivas/`,
      rotulo: "Estados com mais motos exclusivas",
    },
    {
      href: `${prefix}estados-motos-por-habitante/`,
      rotulo: "Estados: motos por habitante",
    },
    {
      href: `${prefix}estados-proporcao-motos/`,
      rotulo: "Estados: proporção de motos na frota",
    },
    {
      href: `${prefix}cidades-proporcao-motos/`,
      rotulo: "Cidades: proporção de motos na frota",
    },
    {
      href: `${prefix}cidades-mais-caminhoes/`,
      rotulo: "Cidades com mais caminhões",
    },
    {
      href: `${prefix}estados-mais-caminhoes/`,
      rotulo: "Estados com mais caminhões",
    },
    {
      href: `${prefix}estados-proporcao-caminhoes/`,
      rotulo: "Estados: proporção de caminhões na frota",
    },
    {
      href: `${prefix}cidades-proporcao-caminhoes/`,
      rotulo: "Cidades: proporção de caminhões na frota",
    },
    {
      href: `${prefix}cidades-mais-caminhonetes/`,
      rotulo: "Cidades com mais caminhonetes",
    },
    {
      href: `${prefix}estados-mais-caminhonetes/`,
      rotulo: "Estados com mais caminhonetes",
    },
    {
      href: `${prefix}estados-proporcao-caminhonetes/`,
      rotulo: "Estados: proporção de caminhonetes na frota",
    },
    {
      href: `${prefix}cidades-proporcao-caminhonetes/`,
      rotulo: "Cidades: proporção de caminhonetes na frota",
    },
    {
      href: `${prefix}cidades-mais-onibus/`,
      rotulo: "Cidades com mais ônibus",
    },
    {
      href: `${prefix}estados-mais-onibus/`,
      rotulo: "Estados com mais ônibus",
    },
    {
      href: `${prefix}estados-proporcao-onibus/`,
      rotulo: "Estados: proporção de ônibus na frota",
    },
    {
      href: `${prefix}cidades-proporcao-onibus/`,
      rotulo: "Cidades: proporção de ônibus na frota",
    },
    {
      href: `${prefix}cidades-veiculos-eletricos/`,
      rotulo: "Cidades com maior participação de elétricos",
    },
    {
      href: `${prefix}estados-veiculos-eletricos/`,
      rotulo: "Estados com maior participação de elétricos",
    },
    {
      href: `${prefix}estados-proporcao-eletricos/`,
      rotulo: "Estados: proporção de elétricos e híbridos",
    },
    {
      href: `${prefix}cidades-proporcao-eletricos/`,
      rotulo: "Cidades: proporção de elétricos e híbridos",
    },
    {
      href: `${prefix}estados-proporcao-diesel/`,
      rotulo: "Estados: proporção de veículos a diesel",
    },
    {
      href: `${prefix}estados-proporcao-flex/`,
      rotulo: "Estados: proporção de veículos flex",
    },
    {
      href: `${prefix}estados-proporcao-gasolina/`,
      rotulo: "Estados: proporção de veículos a gasolina",
    },
    {
      href: `${prefix}cidades-proporcao-gasolina/`,
      rotulo: "Cidades: proporção de veículos a gasolina",
    },
    {
      href: `${prefix}cidades-proporcao-flex/`,
      rotulo: "Cidades: proporção de veículos flex",
    },
    {
      href: `${prefix}cidades-proporcao-diesel/`,
      rotulo: "Cidades: proporção de veículos a diesel",
    },
    {
      href: `${prefix}cidades-crescimento-frota/`,
      rotulo: "Cidades onde a frota mais cresceu",
    },
    {
      href: `${prefix}estados-crescimento-frota/`,
      rotulo: "Estados onde a frota mais cresceu",
    },
    {
      href: `${prefix}estados-frota-mais-nova/`,
      rotulo: "Estados com a frota mais nova",
    },
    {
      href: `${prefix}estados-frota-mais-antiga/`,
      rotulo: "Estados com a frota mais antiga",
    },
    {
      href: `${prefix}cidades-frota-mais-nova/`,
      rotulo: "Cidades com a frota mais nova",
    },
    {
      href: `${prefix}cidades-frota-mais-antiga/`,
      rotulo: "Cidades com a frota mais antiga",
    },
    {
      href: `${prefix}marcas-mais-registradas/`,
      rotulo: "Marcas mais registradas",
    },
    {
      href: `${prefix}marcas-carros-exclusivos/`,
      rotulo: "Marcas de carros exclusivos",
    },
    {
      href: `${prefix}marcas-motos-exclusivas/`,
      rotulo: "Marcas de motos exclusivas",
    },
    {
      href: `${prefix}modelos-mais-registrados/`,
      rotulo: "Modelos mais registrados",
    },
    {
      href: `${prefix}modelos-carros-exclusivos/`,
      rotulo: "Modelos de carros exclusivos",
    },
    {
      href: `${prefix}modelos-motos-exclusivas/`,
      rotulo: "Modelos de motos exclusivas",
    },
  ];
}

/**
 * Extrai o slug de um href relativo de ranking (`cidades-mais-carros/`,
 * `../modelos-motos-exclusivas/`, …).
 * @param {string} href
 * @returns {string}
 */
function slugHrefRanking(href) {
  return String(href ?? "")
    .replace(/^(?:\.\.\/)*/, "")
    .replace(/\/$/, "");
}

/**
 * Seções temáticas do hub `/rankings/` (substitui o bloco único
 * "Rankings específicos"). Cobre exatamente os links de
 * `linksRankingsEspecificos` — zero omissões, zero duplicatas.
 * **Carros exclusivos** e **Motos exclusivas** ficam em seções
 * estritamente separadas (nunca misturar).
 *
 * @param {number} [profundidade=1]
 * @returns {{ titulo: string, links: { href: string, rotulo: string }[] }[]}
 */
export function secoesRankingsEspecificos(profundidade = 1) {
  const todos = linksRankingsEspecificos(profundidade);
  /** @type {Map<string, { href: string, rotulo: string }>} */
  const porSlug = new Map();
  for (const l of todos) {
    porSlug.set(slugHrefRanking(l.href), l);
  }
  /**
   * @param {...string} slugs
   * @returns {{ href: string, rotulo: string }[]}
   */
  const pegar = (...slugs) =>
    slugs.map((s) => {
      const l = porSlug.get(s);
      if (!l) {
        throw new Error(
          `Ranking específico ausente em secoesRankingsEspecificos: ${s}`,
        );
      }
      return l;
    });

  const secoes = [
    {
      titulo: "Carros e frota por habitante",
      links: pegar(
        "cidades-mais-carros",
        "cidades-maior-frota",
        "cidades-menos-carros",
        "carros-por-habitante",
        "estados-mais-carros",
        "estados-maior-frota",
        "estados-menos-carros",
        "estados-carros-por-habitante",
        "estados-proporcao-carros",
        "cidades-proporcao-carros",
        "estados-veiculos-por-habitante",
        "cidades-veiculos-por-habitante",
      ),
    },
    {
      titulo: "Motos, caminhões e outros tipos",
      links: pegar(
        "cidades-mais-motos",
        "motos-por-habitante",
        "estados-mais-motos",
        "estados-motos-por-habitante",
        "estados-proporcao-motos",
        "cidades-proporcao-motos",
        "cidades-mais-caminhoes",
        "estados-mais-caminhoes",
        "estados-proporcao-caminhoes",
        "cidades-proporcao-caminhoes",
        "cidades-mais-caminhonetes",
        "estados-mais-caminhonetes",
        "estados-proporcao-caminhonetes",
        "cidades-proporcao-caminhonetes",
        "cidades-mais-onibus",
        "estados-mais-onibus",
        "estados-proporcao-onibus",
        "cidades-proporcao-onibus",
      ),
    },
    {
      titulo: "Elétricos, híbridos e crescimento",
      links: pegar(
        "cidades-veiculos-eletricos",
        "estados-veiculos-eletricos",
        "estados-proporcao-eletricos",
        "cidades-proporcao-eletricos",
        "estados-proporcao-diesel",
        "estados-proporcao-flex",
        "estados-proporcao-gasolina",
        "cidades-proporcao-gasolina",
        "cidades-proporcao-flex",
        "cidades-proporcao-diesel",
        "cidades-crescimento-frota",
        "estados-crescimento-frota",
      ),
    },
    {
      titulo: "Idade da frota",
      links: pegar(
        "estados-frota-mais-nova",
        "estados-frota-mais-antiga",
        "cidades-frota-mais-nova",
        "cidades-frota-mais-antiga",
      ),
    },
    {
      titulo: "Carros exclusivos",
      links: pegar(
        "cidades-carros-exclusivos",
        "estados-carros-exclusivos",
        "marcas-carros-exclusivos",
        "modelos-carros-exclusivos",
      ),
    },
    {
      titulo: "Motos exclusivas",
      links: pegar(
        "cidades-motos-exclusivas",
        "estados-motos-exclusivas",
        "marcas-motos-exclusivas",
        "modelos-motos-exclusivas",
      ),
    },
    {
      titulo: "Marcas e modelos",
      links: pegar("marcas-mais-registradas", "modelos-mais-registrados"),
    },
  ];

  /** @type {Set<string>} */
  const usados = new Set();
  for (const s of secoes) {
    for (const l of s.links) {
      const slug = slugHrefRanking(l.href);
      if (usados.has(slug)) {
        throw new Error(
          `Ranking duplicado em secoesRankingsEspecificos: ${slug}`,
        );
      }
      usados.add(slug);
    }
  }
  for (const slug of porSlug.keys()) {
    if (!usados.has(slug)) {
      throw new Error(
        `Ranking sem seção temática em secoesRankingsEspecificos: ${slug}`,
      );
    }
  }

  return secoes;
}

/**
 * Metadados das páginas temáticas sob `/brasil/` (só dados oficiais
 * de `dim/nacional.json` + `dim/meta.json` / frota + `meta.json`, e
 * `historico/nacional.json` para a série temporal).
 * Chaves densas reais: `combustivel`, `cor`; anos: `ano_fabricacao`
 * (planilhas SENATRAN também referidas como d_combustivel / c_cor /
 * f_ano_fab_mod nos comentários do app).
 */
export const PAGINAS_BRASIL_TEMATICAS = Object.freeze([
  {
    slug: "combustivel",
    rotulo: "Combustível (elétricos, flex, gasolina…)",
    breadcrumb: "Combustível",
  },
  {
    slug: "cores",
    rotulo: "Cores mais comuns",
    breadcrumb: "Cores",
  },
  {
    slug: "ano-fabricacao",
    rotulo: "Ano de fabricação / idade da frota",
    breadcrumb: "Ano de fabricação",
  },
  {
    slug: "tipos-de-veiculos",
    rotulo: "Tipos de veículo",
    breadcrumb: "Tipos de veículo",
  },
  {
    slug: "historico",
    rotulo: "Histórico / evolução da frota",
    breadcrumb: "Histórico",
  },
]);

/**
 * Links das páginas temáticas sob `/brasil/`.
 * `modo`:
 *   - `"hub"` — relativo a `/brasil/` (`combustivel/`)
 *   - `"irmao"` — relativo a `/brasil/<slug>/` (`../combustivel/`)
 *   - `"raiz"` — relativo a páginas irmãs da raiz (`/pesquisa/`, …)
 *     (`../brasil/combustivel/`) — nunca `brasil/…` sem `../`, que quebraria
 *     sob `/pesquisa/` resolvendo para `/pesquisa/brasil/…`.
 */
export function linksBrasilTematicos(modo = "hub") {
  const prefix = modo === "irmao" ? "../" : modo === "raiz" ? "../brasil/" : "";
  return PAGINAS_BRASIL_TEMATICAS.map((p) => ({
    href: `${prefix}${p.slug}/`,
    rotulo: p.rotulo,
  }));
}

/**
 * Índices de marcos anuais da série histórica: dezembro de cada ano e o
 * último recorte (se não for dezembro). Só índices reais de `meses` —
 * nunca interpola meses inexistentes.
 * @param {readonly string[]} meses
 * @returns {number[]}
 */
export function indicesMarcosAnuaisHistorico(meses) {
  if (!Array.isArray(meses) || meses.length === 0) return [];
  const ultimo = meses.length - 1;
  const out = [];
  for (let i = 0; i < meses.length; i++) {
    const m = String(meses[i] ?? "");
    if (m.endsWith("-12") || i === ultimo) out.push(i);
  }
  return out;
}

/**
 * Marcos anuais com totais reais da série (ignora null / não-finito).
 * @param {readonly string[]} meses
 * @param {readonly (number|null|undefined)[]} serie
 * @returns {{ mes: string, rotulo: string, total: number }[]}
 */
export function marcosHistorico(meses, serie) {
  const indices = indicesMarcosAnuaisHistorico(meses);
  const out = [];
  for (const i of indices) {
    const mes = meses[i];
    const bruto = serie?.[i];
    if (typeof mes !== "string" || !/^\d{4}-\d{2}$/.test(mes)) continue;
    if (bruto === null || bruto === undefined) continue;
    const n = Number(bruto);
    if (!Number.isFinite(n)) continue;
    out.push({ mes, rotulo: rotuloMes(mes), total: Math.trunc(n) });
  }
  return out;
}

/**
 * Variação absoluta e percentual entre dois totais reais da série.
 * @returns {{ absoluta: number, percentual: number } | null}
 */
export function variacaoHistorico(de, para) {
  if (de === null || de === undefined || para === null || para === undefined) {
    return null;
  }
  const a = Number(de);
  const b = Number(para);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a === 0) return null;
  return {
    absoluta: Math.trunc(b) - Math.trunc(a),
    percentual: ((b - a) / a) * 100,
  };
}

/**
 * Soma mês a mês as séries `TOTAL` reais das UFs (sem interpolar meses).
 * Usa os vetores oficiais de `historico/nacional.json` (`series.<UF>.TOTAL`);
 * cada posição corresponde ao mesmo índice em `meses`.
 *
 * @param {Record<string, { TOTAL?: readonly (number|null|undefined)[] }>} series
 * @param {readonly string[]} ufs
 * @param {number} comprimento — tipicamente `meses.length`
 * @returns {number[]}
 */
export function somarSeriesHistoricoUfs(series, ufs, comprimento) {
  const n = Math.trunc(Number(comprimento));
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error("comprimento da série histórica inválido");
  }
  if (!Array.isArray(ufs) || ufs.length === 0) {
    throw new Error("lista de UFs vazia para soma histórica regional");
  }
  const out = new Array(n).fill(0);
  for (const ufRaw of ufs) {
    const uf = String(ufRaw ?? "")
      .trim()
      .toUpperCase();
    if (!uf) {
      throw new Error("UF vazia na soma histórica regional");
    }
    const serie = series?.[uf]?.TOTAL;
    if (!Array.isArray(serie) || serie.length !== n) {
      throw new Error(
        `série TOTAL ausente ou incompleta para UF ${uf} (esperado ${n} meses)`,
      );
    }
    for (let i = 0; i < n; i++) {
      const bruto = serie[i];
      if (bruto === null || bruto === undefined) {
        throw new Error(
          `série TOTAL de ${uf} tem valor ausente no mês índice ${i}`,
        );
      }
      const v = Number(bruto);
      if (!Number.isFinite(v)) {
        throw new Error(
          `série TOTAL de ${uf} tem valor não-finito no mês índice ${i}`,
        );
      }
      out[i] += Math.trunc(v);
    }
  }
  return out;
}

/**
 * Decodifica sequência compacta de anos `[início, tamanho, qtd…]`
 * (mesmo contrato de `lerSequencias` em `src/dim.ts`).
 * @returns {Map<number, number>}
 */
export function lerSequenciasAnos(seq) {
  const out = new Map();
  if (!Array.isArray(seq)) return out;
  let i = 0;
  while (i < seq.length) {
    const ini = seq[i];
    const tam = seq[i + 1];
    if (tam === undefined || tam <= 0 || i + 2 + tam > seq.length) {
      throw new Error("sequência de anos malformada");
    }
    for (let k = 0; k < tam; k++) {
      out.set(ini + k, Number(seq[i + 2 + k]) || 0);
    }
    i += 2 + tam;
  }
  return out;
}

/**
 * Pares categoria/quantidade de uma dimensão densa (cor, combustível…),
 * só entradas com quantidade > 0, ordenadas por frota.
 * @returns {{ slug: string, rotulo: string, total: number }[]}
 */
export function itensDimDensa(valores, categorias) {
  if (!Array.isArray(valores) || !Array.isArray(categorias)) return [];
  if (valores.length !== categorias.length) {
    throw new Error(
      `${valores.length} valores para ${categorias.length} categorias`,
    );
  }
  return categorias
    .map((c, i) => ({
      slug: String(c?.slug ?? ""),
      rotulo: String(c?.rotulo ?? c?.slug ?? ""),
      total: Number(valores[i]) || 0,
    }))
    .filter((x) => x.rotulo && x.total > 0)
    .sort(
      (a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
    );
}

/**
 * Distribuição por ano de fabricação a partir da sequência oficial.
 * Ano `0` = sem ano informado (nota em `dim/meta.json`).
 * Ordenação: anos mais recentes primeiro; sem informação no fim.
 * @returns {{ ano: number, rotulo: string, total: number }[]}
 */
export function itensAnoFabricacao(seq) {
  const mapa = lerSequenciasAnos(seq);
  const itens = [];
  for (const [ano, qtd] of mapa) {
    const total = Number(qtd) || 0;
    if (total <= 0) continue;
    itens.push({
      ano,
      rotulo: ano === 0 ? "Sem ano informado" : String(ano),
      total,
    });
  }
  itens.sort((a, b) => {
    if (a.ano === 0) return 1;
    if (b.ano === 0) return -1;
    return b.ano - a.ano;
  });
  return itens;
}

/**
 * Idade média e ano médio a partir da sequência oficial de ano de fabricação.
 * Ignora ano 0 (sem informação). Mesmo critério de `idadeMediaAnos` em `src/dim.ts`
 * (anoRef − média ponderada dos anos informados).
 *
 * @param {unknown} seq
 * @param {number} anoRef ano de referência (ex.: 2026 a partir de `mes_referencia`)
 * @returns {{ idade: number, anoMedio: number, comAno: number } | null}
 */
export function resumoIdadeMediaAnoFabricacao(seq, anoRef) {
  const mapa = lerSequenciasAnos(seq);
  const ref = Number(anoRef);
  if (!Number.isFinite(ref)) return null;
  let somaAnos = 0;
  let n = 0;
  for (const [ano, qtd] of mapa) {
    if (ano <= 0) continue;
    const q = Number(qtd) || 0;
    if (q <= 0) continue;
    somaAnos += ano * q;
    n += q;
  }
  if (n <= 0) return null;
  const anoMedio = somaAnos / n;
  return { idade: ref - anoMedio, anoMedio, comAno: n };
}

/** Ex.: 12.23 → "12,2 anos". */
export function formatarIdadeMediaAnos(idade) {
  const v = Number(idade);
  if (!Number.isFinite(v)) return "—";
  return `${v.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })} anos`;
}

/** Ex.: 2013.77 → "2013,8" (sem separador de milhar — é um ano). */
export function formatarAnoMedioFabricacao(ano) {
  const v = Number(ano);
  if (!Number.isFinite(v)) return "—";
  return v.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    useGrouping: false,
  });
}

/** Quantidade de um slug em lista densa (0 se ausente). */
export function qtdSlugDim(itens, slug) {
  const hit = itens.find((x) => x.slug === slug);
  return hit ? hit.total : 0;
}

/** Soma de slugs oficiais da mesma dimensão (nunca cruza planilhas). */
export function somaSlugsDim(itens, slugs) {
  let s = 0;
  for (const slug of slugs) s += qtdSlugDim(itens, slug);
  return s;
}

/**
 * Agrega frota por marca a partir de um arquivo `mm/uf/<UF>.json` + `indice.json`.
 * `cru.m` é delta-encoding de IDs de modelo (mesmo contrato de {@link desfazerDelta});
 * omite entradas `"Sem modelo informado"` e quantidades ≤ 0. Nunca inventa totais.
 *
 * @param {{ m?: number[], q?: number[], uf?: string }} cru
 * @param {{
 *   modelos?: { marca?: number[], nome?: string[], slug?: string[] },
 *   marcas?: { nome?: string[], slug?: string[] },
 * }} indice
 * @param {{ limite?: number }} [opcoes]
 * @returns {{
 *   uf: string,
 *   total: number,
 *   marcas: {
 *     id: number,
 *     nome: string,
 *     slug: string,
 *     total: number,
 *   }[],
 * }}
 */
export function agregarMarcasDoArquivoUf(
  cru,
  indice,
  { limite = Infinity } = {},
) {
  const uf = String(cru?.uf ?? "")
    .trim()
    .toUpperCase();
  /** @type {Map<number, number>} */
  const porMarca = new Map();
  let total = 0;
  if (!Array.isArray(cru?.m) || !Array.isArray(cru?.q)) {
    return { uf, total: 0, marcas: [] };
  }
  const ids = desfazerDelta(cru.m);
  const n = Math.min(ids.length, cru.q.length);
  const nomesModelos = indice?.modelos?.nome ?? [];
  const slugsModelos = indice?.modelos?.slug ?? [];
  const marcaDe = indice?.modelos?.marca ?? [];
  for (let i = 0; i < n; i++) {
    const q = Number(cru.q[i]) || 0;
    if (q <= 0) continue;
    const mid = ids[i];
    const nomeModelo = nomesModelos[mid];
    const slugModelo = slugsModelos[mid];
    if (
      eModeloSemInformacao({
        nome: nomeModelo,
        slug: slugModelo ?? "",
      })
    ) {
      continue;
    }
    const marcaId = Number(marcaDe[mid]);
    if (!Number.isFinite(marcaId) || marcaId < 0) continue;
    porMarca.set(marcaId, (porMarca.get(marcaId) || 0) + q);
    total += q;
  }
  const nomesMarcas = indice?.marcas?.nome ?? [];
  const slugsMarcas = indice?.marcas?.slug ?? [];
  const marcas = [...porMarca.entries()]
    .map(([id, qtd]) => ({
      id,
      nome: String(nomesMarcas[id] ?? "").trim() || String(id),
      slug: String(slugsMarcas[id] ?? "").trim(),
      total: qtd,
    }))
    .filter((m) => m.slug && m.total > 0 && !eModeloSemInformacao(m))
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.slug.localeCompare(b.slug) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
  const lim = Number.isFinite(limite)
    ? Math.max(0, Number(limite) || 0)
    : Infinity;
  return {
    uf,
    total,
    marcas: Number.isFinite(lim) ? marcas.slice(0, lim) : marcas,
  };
}

/**
 * Resolve href estático de marca no estado: `/marca/<slug>/<uf>/` se existir,
 * senão `/marca/<slug>/` se a página nacional existir — nunca link quebrado.
 *
 * @param {string} slugMarca
 * @param {string} ufLower
 * @param {{
 *   paginasMarcaEstado?: Set<string>,
 *   slugsMarcaNacional?: Set<string>,
 *   profundidade?: number,
 * }} [opcoes]
 * @returns {string | undefined}
 */
export function hrefMarcaNoEstado(slugMarca, ufLower, opcoes = {}) {
  const slug = String(slugMarca ?? "").trim();
  const uf = String(ufLower ?? "")
    .trim()
    .toLowerCase();
  if (!slug || !uf) return undefined;
  const profundidade = Math.max(1, Number(opcoes.profundidade) || 3);
  const prefix = "../".repeat(profundidade);
  if (opcoes.paginasMarcaEstado?.has(`${slug}/${uf}`)) {
    return `${prefix}marca/${slug}/${uf}/`;
  }
  if (opcoes.slugsMarcaNacional?.has(slug)) {
    return `${prefix}marca/${slug}/`;
  }
  return undefined;
}

/**
 * Agrega frota por marca a partir de vários resultados de
 * {@link agregarMarcasDoArquivoUf} (UFs de uma região IBGE). Soma por id de
 * marca; entradas `"Sem modelo informado"` já foram omitidas em cada UF.
 * Nunca inventa totais nem cruza planilhas SENATRAN separadas.
 *
 * @param {Iterable<{
 *   total?: number,
 *   marcas?: {
 *     id: number,
 *     nome: string,
 *     slug: string,
 *     total: number,
 *   }[],
 * }>} aggsPorUf
 * @param {{ limite?: number }} [opcoes]
 * @returns {{
 *   total: number,
 *   marcas: {
 *     id: number,
 *     nome: string,
 *     slug: string,
 *     total: number,
 *   }[],
 * }}
 */
export function agregarMarcasDaRegiao(aggsPorUf, { limite = Infinity } = {}) {
  /** @type {Map<number, { id: number, nome: string, slug: string, total: number }>} */
  const porId = new Map();
  let total = 0;
  for (const agg of aggsPorUf ?? []) {
    total += Number(agg?.total) || 0;
    for (const m of agg?.marcas ?? []) {
      if (!m?.slug || !(Number(m.total) > 0) || eModeloSemInformacao(m)) {
        continue;
      }
      const id = Number(m.id);
      if (!Number.isFinite(id) || id < 0) continue;
      const qtd = Number(m.total) || 0;
      const prev = porId.get(id);
      if (prev) {
        prev.total += qtd;
      } else {
        porId.set(id, {
          id,
          nome: String(m.nome ?? "").trim() || String(id),
          slug: String(m.slug).trim(),
          total: qtd,
        });
      }
    }
  }
  const marcas = [...porId.values()]
    .filter((m) => m.slug && m.total > 0 && !eModeloSemInformacao(m))
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.slug.localeCompare(b.slug) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
  const lim = Number.isFinite(limite)
    ? Math.max(0, Number(limite) || 0)
    : Infinity;
  return {
    total,
    marcas: Number.isFinite(lim) ? marcas.slice(0, lim) : marcas,
  };
}

/**
 * Resolve href estático de marca na região: `/marca/<slug>/regiao/<regiao>/`
 * se existir, senão `/marca/<slug>/` se a página nacional existir — nunca
 * link quebrado.
 *
 * @param {string} slugMarca
 * @param {string} slugRegiao
 * @param {{
 *   paginasMarcaRegiao?: Set<string>,
 *   slugsMarcaNacional?: Set<string>,
 *   profundidade?: number,
 * }} [opcoes]
 * @returns {string | undefined}
 */
export function hrefMarcaNaRegiao(slugMarca, slugRegiao, opcoes = {}) {
  const slug = String(slugMarca ?? "").trim();
  const regiao = String(slugRegiao ?? "")
    .trim()
    .toLowerCase();
  if (!slug || !regiao) return undefined;
  const profundidade = Math.max(1, Number(opcoes.profundidade) || 3);
  const prefix = "../".repeat(profundidade);
  if (opcoes.paginasMarcaRegiao?.has(`${slug}/${regiao}`)) {
    return `${prefix}marca/${slug}/regiao/${regiao}/`;
  }
  if (opcoes.slugsMarcaNacional?.has(slug)) {
    return `${prefix}marca/${slug}/`;
  }
  return undefined;
}

/**
 * UFs com artigo feminino em pt-BR locativo (`na BA`, `na Bahia`).
 * Espelho da curadoria de `preposicaoUfExclusivosMunicipio` (da → na).
 */
const UFS_LOCATIVO_NA = new Set(["BA", "PB"]);

/**
 * UFs com artigo masculino em pt-BR locativo (`no RJ`, `no Paraná`).
 * Espelho da curadoria de `preposicaoUfExclusivosMunicipio` (do → no).
 */
const UFS_LOCATIVO_NO = new Set([
  "AC",
  "AP",
  "AM",
  "CE",
  "DF",
  "ES",
  "MA",
  "MT",
  "MS",
  "PA",
  "PR",
  "PI",
  "RJ",
  "RN",
  "RS",
  "TO",
]);

/**
 * Preposição locativa da UF: `"em"` | `"no"` | `"na"`.
 * Ex.: SP → `"em"`, RJ → `"no"`, BA → `"na"`. Desconhecida → `"em"`.
 *
 * @param {string} uf
 * @returns {"em" | "no" | "na"}
 */
export function preposicaoEmUf(uf) {
  const u = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (UFS_LOCATIVO_NA.has(u)) return "na";
  if (UFS_LOCATIVO_NO.has(u)) return "no";
  return "em";
}

/**
 * Frase locativa com sigla da UF: `"em SP"`, `"no RJ"`, `"na BA"`.
 * UF vazia → `"no Brasil"`.
 *
 * @param {string} uf
 * @returns {string}
 */
export function locativoUf(uf) {
  const u = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (!u) return "no Brasil";
  return `${preposicaoEmUf(u)} ${u}`;
}

/**
 * Frase locativa com nome do estado: `"em São Paulo"`, `"no Rio de Janeiro"`,
 * `"na Bahia"`. Sem nome → {@link locativoUf}.
 *
 * @param {string} nome
 * @param {string} uf
 * @returns {string}
 */
export function locativoEstado(nome, uf) {
  const n = String(nome ?? "").trim();
  if (!n) return locativoUf(uf);
  return `${preposicaoEmUf(uf)} ${n}`;
}

/**
 * Agrega frota por modelo a partir de um arquivo `mm/uf/<UF>.json` + `indice.json`.
 * `cru.m` é delta-encoding de IDs de modelo (mesmo contrato de {@link desfazerDelta});
 * omite entradas `"Sem modelo informado"` e quantidades ≤ 0. Nunca inventa totais.
 *
 * @param {{ m?: number[], q?: number[], uf?: string }} cru
 * @param {{
 *   modelos?: { marca?: number[], nome?: string[], slug?: string[] },
 *   marcas?: { nome?: string[], slug?: string[] },
 * }} indice
 * @param {{ limite?: number }} [opcoes]
 * @returns {{
 *   uf: string,
 *   total: number,
 *   modelos: {
 *     id: number,
 *     nome: string,
 *     slug: string,
 *     marcaId: number,
 *     marcaNome: string,
 *     marcaSlug: string,
 *     total: number,
 *   }[],
 * }}
 */
export function agregarModelosDoArquivoUf(
  cru,
  indice,
  { limite = Infinity } = {},
) {
  const uf = String(cru?.uf ?? "")
    .trim()
    .toUpperCase();
  /** @type {Map<number, number>} */
  const porModelo = new Map();
  let total = 0;
  if (!Array.isArray(cru?.m) || !Array.isArray(cru?.q)) {
    return { uf, total: 0, modelos: [] };
  }
  const ids = desfazerDelta(cru.m);
  const n = Math.min(ids.length, cru.q.length);
  const nomesModelos = indice?.modelos?.nome ?? [];
  const slugsModelos = indice?.modelos?.slug ?? [];
  const marcaDe = indice?.modelos?.marca ?? [];
  for (let i = 0; i < n; i++) {
    const q = Number(cru.q[i]) || 0;
    if (q <= 0) continue;
    const mid = ids[i];
    const nomeModelo = nomesModelos[mid];
    const slugModelo = slugsModelos[mid];
    if (
      eModeloSemInformacao({
        nome: nomeModelo,
        slug: slugModelo ?? "",
      })
    ) {
      continue;
    }
    porModelo.set(mid, (porModelo.get(mid) || 0) + q);
    total += q;
  }
  const nomesMarcas = indice?.marcas?.nome ?? [];
  const slugsMarcas = indice?.marcas?.slug ?? [];
  const modelos = [...porModelo.entries()]
    .map(([id, qtd]) => {
      const marcaId = Number(marcaDe[id]);
      const marcaOk = Number.isFinite(marcaId) && marcaId >= 0;
      const nome = String(nomesModelos[id] ?? "").trim() || String(id);
      const slug = String(slugsModelos[id] ?? "").trim();
      return {
        id,
        nome,
        slug,
        marcaId: marcaOk ? marcaId : -1,
        marcaNome: marcaOk
          ? String(nomesMarcas[marcaId] ?? "").trim() || String(marcaId)
          : "",
        marcaSlug: marcaOk ? String(slugsMarcas[marcaId] ?? "").trim() : "",
        total: qtd,
      };
    })
    .filter(
      (m) =>
        m.slug &&
        m.marcaSlug &&
        m.total > 0 &&
        !eModeloSemInformacao(m) &&
        !eModeloSemInformacao({ nome: m.marcaNome, slug: m.marcaSlug }),
    )
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.slug.localeCompare(b.slug) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
  const lim = Number.isFinite(limite)
    ? Math.max(0, Number(limite) || 0)
    : Infinity;
  return {
    uf,
    total,
    modelos: Number.isFinite(lim) ? modelos.slice(0, lim) : modelos,
  };
}

/**
 * Resolve href de modelo no estado: `/modelo/<marca>/<modelo>/<uf>/` se existir,
 * senão `/modelo/<marca>/<modelo>/` se a página nacional existir; fallback seguro
 * para `#/modelo/<marca>/<modelo>` (ou `#/marca/<marca>`) — nunca link estático quebrado.
 *
 * @param {string} slugMarca
 * @param {string} slugModelo
 * @param {string} ufLower
 * @param {{
 *   paginasModeloEstado?: Set<string>,
 *   chavesModeloNacional?: Set<string>,
 *   profundidade?: number,
 * }} [opcoes]
 * @returns {string | undefined}
 */
export function hrefModeloNoEstado(
  slugMarca,
  slugModelo,
  ufLower,
  opcoes = {},
) {
  const marca = String(slugMarca ?? "").trim();
  const modelo = String(slugModelo ?? "").trim();
  const uf = String(ufLower ?? "")
    .trim()
    .toLowerCase();
  if (!marca || !uf) return undefined;
  const profundidade = Math.max(1, Number(opcoes.profundidade) || 3);
  const prefix = "../".repeat(profundidade);
  if (modelo && opcoes.paginasModeloEstado?.has(`${marca}/${modelo}/${uf}`)) {
    return `${prefix}modelo/${marca}/${modelo}/${uf}/`;
  }
  if (modelo && opcoes.chavesModeloNacional?.has(`${marca}/${modelo}`)) {
    return `${prefix}modelo/${marca}/${modelo}/`;
  }
  if (modelo) {
    return `${prefix}#/modelo/${marca}/${modelo}`;
  }
  return `${prefix}#/marca/${marca}`;
}

/**
 * Agrega frota por modelo a partir de vários resultados de
 * {@link agregarModelosDoArquivoUf} (UFs de uma região IBGE). Soma por id de
 * modelo; entradas `"Sem modelo informado"` já foram omitidas em cada UF.
 * Nunca inventa totais nem cruza planilhas SENATRAN separadas.
 *
 * @param {Iterable<{
 *   total?: number,
 *   modelos?: {
 *     id: number,
 *     nome: string,
 *     slug: string,
 *     marcaId: number,
 *     marcaNome: string,
 *     marcaSlug: string,
 *     total: number,
 *   }[],
 * }>} aggsPorUf
 * @param {{ limite?: number }} [opcoes]
 * @returns {{
 *   total: number,
 *   modelos: {
 *     id: number,
 *     nome: string,
 *     slug: string,
 *     marcaId: number,
 *     marcaNome: string,
 *     marcaSlug: string,
 *     total: number,
 *   }[],
 * }}
 */
export function agregarModelosDaRegiao(aggsPorUf, { limite = Infinity } = {}) {
  /** @type {Map<number, {
   *   id: number,
   *   nome: string,
   *   slug: string,
   *   marcaId: number,
   *   marcaNome: string,
   *   marcaSlug: string,
   *   total: number,
   * }>} */
  const porId = new Map();
  let total = 0;
  for (const agg of aggsPorUf ?? []) {
    total += Number(agg?.total) || 0;
    for (const m of agg?.modelos ?? []) {
      if (
        !m?.slug ||
        !m?.marcaSlug ||
        !(Number(m.total) > 0) ||
        eModeloSemInformacao(m) ||
        eModeloSemInformacao({ nome: m.marcaNome, slug: m.marcaSlug })
      ) {
        continue;
      }
      const id = Number(m.id);
      if (!Number.isFinite(id) || id < 0) continue;
      const qtd = Number(m.total) || 0;
      const prev = porId.get(id);
      if (prev) {
        prev.total += qtd;
      } else {
        porId.set(id, {
          id,
          nome: String(m.nome ?? "").trim() || String(id),
          slug: String(m.slug).trim(),
          marcaId: Number(m.marcaId),
          marcaNome: String(m.marcaNome ?? "").trim(),
          marcaSlug: String(m.marcaSlug).trim(),
          total: qtd,
        });
      }
    }
  }
  const modelos = [...porId.values()]
    .filter(
      (m) =>
        m.slug &&
        m.marcaSlug &&
        m.total > 0 &&
        !eModeloSemInformacao(m) &&
        !eModeloSemInformacao({ nome: m.marcaNome, slug: m.marcaSlug }),
    )
    .sort(
      (a, b) =>
        b.total - a.total ||
        a.slug.localeCompare(b.slug) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
  const lim = Number.isFinite(limite)
    ? Math.max(0, Number(limite) || 0)
    : Infinity;
  return {
    total,
    modelos: Number.isFinite(lim) ? modelos.slice(0, lim) : modelos,
  };
}

/**
 * Resolve href de modelo (páginas de região / hub): `/modelo/<marca>/<modelo>/`
 * se a página nacional existir; fallback seguro para `#/modelo/<marca>/<modelo>`
 * (ou `#/marca/<marca>`) — nunca link estático quebrado.
 *
 * @param {string} slugMarca
 * @param {string} slugModelo
 * @param {{
 *   chavesModeloNacional?: Set<string>,
 *   profundidade?: number,
 * }} [opcoes]
 * @returns {string | undefined}
 */
export function hrefModelo(slugMarca, slugModelo, opcoes = {}) {
  const marca = String(slugMarca ?? "").trim();
  const modelo = String(slugModelo ?? "").trim();
  if (!marca) return undefined;
  const profundidade = Math.max(1, Number(opcoes.profundidade) || 3);
  const prefix = "../".repeat(profundidade);
  if (modelo && opcoes.chavesModeloNacional?.has(`${marca}/${modelo}`)) {
    return `${prefix}modelo/${marca}/${modelo}/`;
  }
  if (modelo) {
    return `${prefix}#/modelo/${marca}/${modelo}`;
  }
  return `${prefix}#/marca/${marca}`;
}

/**
 * Lê `mm/uf/<UF>.json` e devolve qtd por modelo×UF só para `modeloIds`.
 * @returns {Map<number, Map<string, number>>}
 */
export function carregarQtdPorModeloUf(dirMm, modeloIds) {
  const wanted = new Set(modeloIds);
  /** @type {Map<number, Map<string, number>>} */
  const out = new Map();
  for (const id of wanted) out.set(id, new Map());
  if (!wanted.size) return out;

  const dirUf = join(dirMm, "uf");
  if (!existsSync(dirUf)) return out;

  for (const nomeArq of readdirSync(dirUf)) {
    if (!nomeArq.endsWith(".json")) continue;
    const cru = JSON.parse(readFileSync(join(dirUf, nomeArq), "utf8"));
    const uf = String(cru?.uf ?? nomeArq.replace(/\.json$/i, "")).toUpperCase();
    if (!uf || !Array.isArray(cru?.m) || !Array.isArray(cru?.q)) continue;
    const ids = desfazerDelta(cru.m);
    for (let i = 0; i < ids.length; i++) {
      const mid = ids[i];
      if (!wanted.has(mid)) continue;
      const q = Number(cru.q[i]) || 0;
      if (q <= 0) continue;
      out.get(mid).set(uf, q);
    }
  }
  return out;
}

/**
 * Top UFs com unidades do modelo (só dados reais de `mm/uf/`).
 * @param {Map<string, number> | undefined} porUfModelo
 * @param {{ nomesUf?: Record<string, string>, limite?: number }} [opcoes]
 * @returns {{ uf: string, nome: string, total: number }[]}
 */
export function topEstadosDoModelo(porUfModelo, opcoes = {}) {
  const nomesUf = opcoes.nomesUf;
  const limite = opcoes.limite ?? TOP_DESTAQUES;
  if (!porUfModelo?.size) return [];
  return [...porUfModelo.entries()]
    .filter(([, q]) => Number(q) > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limite)
    .map(([uf, total]) => ({
      uf,
      nome: nomesUf?.[uf] || uf,
      total,
    }));
}

/**
 * Seleciona modelos (já em `modelosSel`) elegíveis a páginas Modelo × Estado.
 * Une icônicos de alta intenção, top por marca de luxo e top de volume —
 * nunca inclui `"Sem modelo informado"` (já filtrado em {@link selecionarModelos}).
 *
 * @param {ReturnType<typeof selecionarModelos>} modelosSel
 * @param {{
 *   topVolume?: number,
 *   topPorLuxo?: number,
 *   luxo?: readonly string[],
 *   iconicos?: readonly string[],
 * }} [opcoes]
 */
export function selecionarModelosParaEstado(
  modelosSel,
  {
    topVolume = TOP_MODELOS_ESTADO_VOLUME,
    topPorLuxo = TOP_MODELOS_ESTADO_POR_LUXO,
    luxo = MARCAS_LUXO_TODOS_ESTADOS,
    iconicos = MODELOS_ICONICOS_ESTADO,
  } = {},
) {
  const setLuxo = new Set(luxo);
  const porSlug = new Map(
    (modelosSel ?? []).map((m) => [`${m.marcaSlug}/${m.slug}`, m]),
  );
  const porId = new Map();

  for (const chave of iconicos) {
    const m = porSlug.get(chave);
    if (!m || eModeloSemInformacao(m)) continue;
    porId.set(m.id, m);
  }

  const porMarcaLuxo = new Map();
  for (const m of modelosSel ?? []) {
    if (!setLuxo.has(m.marcaSlug)) continue;
    if (eModeloSemInformacao(m)) continue;
    const lista = porMarcaLuxo.get(m.marcaSlug) ?? [];
    lista.push(m);
    porMarcaLuxo.set(m.marcaSlug, lista);
  }
  for (const lista of porMarcaLuxo.values()) {
    lista.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
    for (const m of lista.slice(0, topPorLuxo)) porId.set(m.id, m);
  }

  let nVol = 0;
  for (const m of [...(modelosSel ?? [])].sort(
    (a, b) => b.total - a.total || a.slug.localeCompare(b.slug),
  )) {
    if (setLuxo.has(m.marcaSlug)) continue;
    if (eModeloSemInformacao(m)) continue;
    if (porId.has(m.id)) continue;
    porId.set(m.id, m);
    nVol += 1;
    if (nVol >= topVolume) break;
  }

  return [...porId.values()].sort(
    (a, b) => b.total - a.total || a.slug.localeCompare(b.slug),
  );
}

/**
 * Pares (modelo, UF) com frota > 0 para páginas `/modelo/<marca>/<modelo>/<uf>/`.
 * Orçamento típico ~150–220 URLs (top estados por modelo).
 *
 * @param {ReturnType<typeof selecionarModelosParaEstado>} modelos
 * @param {Map<number, Map<string, number>>} qtdModeloPorUf
 * @param {{
 *   nomesUf?: Record<string, string>,
 *   topPorModelo?: number,
 *   topPorLuxo?: number,
 *   topPorIconico?: number,
 *   luxo?: readonly string[],
 *   iconicos?: readonly string[],
 * }} [opcoes]
 * @returns {{
 *   modelo: (typeof modelos)[number],
 *   uf: string,
 *   nome: string,
 *   total: number,
 * }[]}
 */
export function selecionarParesModeloEstado(
  modelos,
  qtdModeloPorUf,
  {
    nomesUf,
    topPorModelo = TOP_ESTADOS_POR_MODELO,
    topPorLuxo = TOP_ESTADOS_POR_MODELO_LUXO,
    topPorIconico = TOP_ESTADOS_POR_MODELO_ICONICO,
    luxo = MARCAS_LUXO_TODOS_ESTADOS,
    iconicos = MODELOS_ICONICOS_ESTADO,
  } = {},
) {
  const setLuxo = new Set(luxo);
  const setIcon = new Set(iconicos);
  /** @type {{ modelo: (typeof modelos)[number], uf: string, nome: string, total: number }[]} */
  const pares = [];
  for (const modelo of modelos ?? []) {
    if (eModeloSemInformacao(modelo)) continue;
    const chave = `${modelo.marcaSlug}/${modelo.slug}`;
    let limite = topPorModelo;
    if (setLuxo.has(modelo.marcaSlug)) limite = topPorLuxo;
    else if (setIcon.has(chave)) limite = topPorIconico;
    const estados = topEstadosDoModelo(qtdModeloPorUf?.get(modelo.id), {
      nomesUf,
      limite,
    });
    for (const est of estados) {
      if (!est.uf || !(Number(est.total) > 0)) continue;
      pares.push({
        modelo,
        uf: est.uf,
        nome: est.nome,
        total: est.total,
      });
    }
  }
  return pares;
}

/**
 * Top cidades de um UF com unidades do modelo (só dados reais de `mm/`).
 * @param {Map<number, { qtd: number, modelos: Map<number, number> }> | undefined} porPos
 * @param {number} modeloId
 * @param {string} uf
 * @param {{
 *   geoCodigos: string[],
 *   municipios: Record<string, { nome?: string, uf?: string }>,
 *   limite?: number,
 * }} opts
 * @returns {{ codigo: string, nome: string, uf: string, qtd: number }[]}
 */
export function topCidadesDoModeloNaUf(porPos, modeloId, uf, opts) {
  const { geoCodigos, municipios, limite = TOP_DESTAQUES } = opts;
  const ufUpper = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (!porPos?.size || !ufUpper || !geoCodigos?.length) return [];
  const mid = Number(modeloId);
  if (!Number.isFinite(mid)) return [];
  /** @type {{ codigo: string, nome: string, uf: string, qtd: number }[]} */
  const cidades = [];
  for (const [pos, entry] of porPos) {
    const q = Number(entry?.modelos?.get(mid)) || 0;
    if (q <= 0) continue;
    const codigo = geoCodigos[pos];
    if (!codigo) continue;
    const info = municipios?.[codigo];
    if (!info || String(info.uf).toUpperCase() !== ufUpper) continue;
    cidades.push({
      codigo,
      nome: info.nome || String(codigo),
      uf: ufUpper,
      qtd: q,
    });
  }
  return cidades
    .sort(
      (a, b) =>
        b.qtd - a.qtd || String(a.codigo).localeCompare(String(b.codigo)),
    )
    .slice(0, Math.max(0, limite));
}

/**
 * Top cidades do Brasil com unidades do modelo (só dados reais de `mm/`).
 * @param {Map<number, { qtd: number, modelos: Map<number, number> }> | undefined} porPos
 * @param {number} modeloId
 * @param {{
 *   geoCodigos: string[],
 *   municipios: Record<string, { nome?: string, uf?: string }>,
 *   limite?: number,
 * }} opts
 * @returns {{ codigo: string, nome: string, uf: string, qtd: number }[]}
 */
export function topCidadesDoModelo(porPos, modeloId, opts) {
  const { geoCodigos, municipios, limite = TOP_DESTAQUES } = opts;
  if (!porPos?.size || !geoCodigos?.length) return [];
  const mid = Number(modeloId);
  if (!Number.isFinite(mid)) return [];
  /** @type {{ codigo: string, nome: string, uf: string, qtd: number }[]} */
  const cidades = [];
  for (const [pos, entry] of porPos) {
    const q = Number(entry?.modelos?.get(mid)) || 0;
    if (q <= 0) continue;
    const codigo = geoCodigos[pos];
    if (!codigo) continue;
    const info = municipios?.[codigo];
    if (!info?.uf) continue;
    cidades.push({
      codigo,
      nome: info.nome || String(codigo),
      uf: String(info.uf).toUpperCase(),
      qtd: q,
    });
  }
  return cidades
    .sort(
      (a, b) =>
        b.qtd - a.qtd || String(a.codigo).localeCompare(String(b.codigo)),
    )
    .slice(0, Math.max(0, limite));
}

/**
 * Seleciona modelos (já em `modelosSel`) elegíveis a páginas Modelo × Cidade.
 * Mesma curadoria de {@link selecionarModelosParaEstado} (icônicos + luxo + volume).
 *
 * @param {ReturnType<typeof selecionarModelos>} modelosSel
 * @param {{
 *   topVolume?: number,
 *   topPorLuxo?: number,
 *   luxo?: readonly string[],
 *   iconicos?: readonly string[],
 * }} [opcoes]
 */
export function selecionarModelosParaCidade(
  modelosSel,
  {
    topVolume = TOP_MODELOS_CIDADE_VOLUME,
    topPorLuxo = TOP_MODELOS_CIDADE_POR_LUXO,
    luxo = MARCAS_LUXO_TODOS_ESTADOS,
    iconicos = MODELOS_ICONICOS_CIDADE,
  } = {},
) {
  return selecionarModelosParaEstado(modelosSel, {
    topVolume,
    topPorLuxo,
    luxo,
    iconicos,
  });
}

/**
 * Pares (modelo, cidade) com frota > 0 para `/modelo/<marca>/<modelo>/<cidade>/`.
 * Orçamento típico ~150–220 URLs. Slug de cidade nunca é UF de 2 letras
 * (evita colisão com Modelo × Estado).
 *
 * @param {ReturnType<typeof selecionarModelosParaCidade>} modelos
 * @param {Map<string, Map<number, { qtd: number, modelos: Map<number, number> }>>} porPosPorSlug
 * @param {{
 *   geoCodigos: string[],
 *   municipios: Record<string, { nome?: string, uf?: string }>,
 *   slugPorCodigo: Map<string, string>,
 *   topPorModelo?: number,
 *   topPorLuxo?: number,
 *   topPorIconico?: number,
 *   luxo?: readonly string[],
 *   iconicos?: readonly string[],
 * }} opcoes
 * @returns {{
 *   modelo: (typeof modelos)[number],
 *   codigo: string,
 *   nome: string,
 *   uf: string,
 *   slug: string,
 *   total: number,
 * }[]}
 */
export function selecionarParesModeloCidade(modelos, porPosPorSlug, opcoes) {
  const {
    geoCodigos,
    municipios,
    slugPorCodigo,
    topPorModelo = TOP_CIDADES_POR_MODELO,
    topPorLuxo = TOP_CIDADES_POR_MODELO_LUXO,
    topPorIconico = TOP_CIDADES_POR_MODELO_ICONICO,
    luxo = MARCAS_LUXO_TODOS_ESTADOS,
    iconicos = MODELOS_ICONICOS_CIDADE,
  } = opcoes ?? {};
  const setLuxo = new Set(luxo);
  const setIcon = new Set(iconicos);
  /** @type {{ modelo: (typeof modelos)[number], codigo: string, nome: string, uf: string, slug: string, total: number }[]} */
  const pares = [];
  for (const modelo of modelos ?? []) {
    if (eModeloSemInformacao(modelo)) continue;
    const chave = `${modelo.marcaSlug}/${modelo.slug}`;
    let limite = topPorModelo;
    if (setLuxo.has(modelo.marcaSlug)) limite = topPorLuxo;
    else if (setIcon.has(chave)) limite = topPorIconico;
    const porPos = porPosPorSlug?.get(modelo.marcaSlug);
    // Pega folga extra para pular cidades sem slug canônico / com slug de UF
    const candidatas = topCidadesDoModelo(porPos, modelo.id, {
      geoCodigos,
      municipios,
      limite: Math.max(limite * 4, limite + 8),
    });
    let n = 0;
    for (const cid of candidatas) {
      if (n >= limite) break;
      if (!cid.codigo || !(Number(cid.qtd) > 0)) continue;
      const slug = slugPorCodigo?.get(cid.codigo);
      if (!slug || ehSlugUf(slug)) continue;
      pares.push({
        modelo,
        codigo: cid.codigo,
        nome: cid.nome,
        uf: cid.uf,
        slug,
        total: cid.qtd,
      });
      n += 1;
    }
  }
  return pares;
}

/**
 * Links sutis para as páginas SEO de alta intenção.
 * `profundidade`: níveis de `../` até a raiz (1 = brasil, 4 = marca/…/regiao/…).
 */
export function linksPaginasSeoAltaIntencao(profundidade = 2) {
  const n = Math.max(1, Number(profundidade) || 2);
  const prefix = "../".repeat(n);
  return [
    { href: `${prefix}exclusivos/carros/`, rotulo: "Carros exclusivos" },
    { href: `${prefix}exclusivos/motos/`, rotulo: "Motos exclusivas" },
    { href: `${prefix}rankings/`, rotulo: "Rankings" },
    { href: `${prefix}comparar/`, rotulo: "Comparar frotas" },
  ];
}

/**
 * Links discretos para os hubs de topo de funil (`/marcas/`, `/modelos/`, `/pesquisa/`).
 * `profundidade`: níveis de `../` até a raiz (1 = brasil/rankings/comparar).
 */
export function linksDiretoriosSeoTopoFunil(profundidade = 1) {
  const n = Math.max(1, Number(profundidade) || 1);
  const prefix = "../".repeat(n);
  return [
    { href: `${prefix}marcas/`, rotulo: "Diretório de marcas" },
    { href: `${prefix}modelos/`, rotulo: "Diretório de modelos" },
    { href: `${prefix}pesquisa/`, rotulo: "Pesquisar frota" },
  ];
}

/**
 * Coleta hrefs de navegação (`secao.links`) em `secoesExtra`, na ordem.
 * Ignora tabelas (`destaques` / `subsecoes`) — só blocos `nav.links`.
 *
 * @param {readonly {
 *   titulo?: string,
 *   links?: readonly { href?: string, rotulo?: string }[]|null,
 *   destaques?: readonly unknown[]|null,
 *   subsecoes?: readonly unknown[]|null,
 * }[]|null|undefined} secoes
 * @returns {{ href: string, rotulo: string }[]}
 */
export function linksDeSecoesExtra(secoes) {
  /** @type {{ href: string, rotulo: string }[]} */
  const out = [];
  for (const s of secoes ?? []) {
    for (const l of s?.links ?? []) {
      const href = typeof l?.href === "string" ? l.href : "";
      if (!href) continue;
      out.push({ href, rotulo: String(l?.rotulo ?? "") });
    }
  }
  return out;
}

/**
 * Remove do rodapé hrefs já listados em blocos de navegação anteriores
 * (`secoesExtra` / "Outras distribuições" / equivalentes).
 * Mantém a ordem e um único caminho por href no rodapé.
 *
 * @param {readonly { href?: string, rotulo?: string }[]|null|undefined} linksRodape
 * @param {readonly { href?: string, rotulo?: string }[]|null|undefined} linksSecao
 * @returns {{ href: string, rotulo: string }[]}
 */
export function linksRodapeSemDuplicarSecao(linksRodape, linksSecao) {
  const vistos = new Set();
  for (const l of linksSecao ?? []) {
    const href = typeof l?.href === "string" ? l.href : "";
    if (href) vistos.add(href);
  }
  /** @type {{ href: string, rotulo: string }[]} */
  const out = [];
  for (const l of linksRodape ?? []) {
    const href = typeof l?.href === "string" ? l.href : "";
    if (!href || vistos.has(href)) continue;
    vistos.add(href);
    out.push({ href, rotulo: String(l?.rotulo ?? "") });
  }
  return out;
}

/**
 * Temas irmãos sob `/estado/<uf>/` ou `/regiao/<slug>/` (exceto o atual).
 * Usado no bloco "Outras distribuições" das páginas temáticas.
 *
 * @param {string} slugAtual
 * @param {string} locativo — ex.: `em São Paulo`, `no Acre`, `no Sudeste`
 * @returns {{ href: string, rotulo: string }[]}
 */
export function linksTemasIrmaosTerritorio(slugAtual, locativo) {
  const sufixo = String(locativo ?? "").trim() || "no Brasil";
  const temas = [
    { slug: "marcas", rotulo: `Marcas mais registradas ${sufixo}` },
    { slug: "modelos", rotulo: `Modelos mais registrados ${sufixo}` },
    { slug: "combustivel", rotulo: `Frota por combustível ${sufixo}` },
    { slug: "cores", rotulo: `Frota por cor ${sufixo}` },
    {
      slug: "ano-fabricacao",
      rotulo: `Frota por ano de fabricação ${sufixo}`,
    },
    {
      slug: "tipos-de-veiculos",
      rotulo: `Frota por tipo de veículo ${sufixo}`,
    },
    { slug: "historico", rotulo: `Evolução histórica da frota ${sufixo}` },
  ];
  const atual = String(slugAtual ?? "").trim();
  return temas
    .filter((t) => t.slug !== atual)
    .map((t) => ({ href: `../${t.slug}/`, rotulo: t.rotulo }));
}

/**
 * Links relativos para páginas `/marca/<marca>/<cidade>/` já geradas no build,
 * restritas às marcas do catálogo passado (carros OU motos — nunca misturar).
 * Só inclui (marca, cidade) com slug e quantidade > 0.
 *
 * @param {{
 *   marcas: { slug: string, nome: string }[],
 *   topPorSlug: Map<string, { codigo: string, nome: string, uf: string, qtd: number }[]>,
 *   slugPorCodigo: Map<string, string>,
 *   prefixo?: string,
 * }} args
 * @returns {{ href: string, rotulo: string }[]}
 */
export function linksMarcaCidadeDeExclusivos({
  marcas,
  topPorSlug,
  slugPorCodigo,
  prefixo = "../../",
}) {
  const links = [];
  for (const marca of marcas ?? []) {
    const top = topPorSlug?.get(marca.slug) ?? [];
    for (const cid of top) {
      const qtd = Number(cid?.qtd) || 0;
      if (qtd <= 0 || !cid?.codigo) continue;
      const slugCid = slugPorCodigo?.get(cid.codigo);
      if (!slugCid) continue;
      const uf = cid.uf ? ` (${cid.uf})` : "";
      links.push({
        href: `${prefixo}marca/${marca.slug}/${slugCid}/`,
        rotulo: `${marca.nome} em ${cid.nome}${uf}`,
      });
    }
  }
  return links;
}

/**
 * Links relativos para páginas `/marca/<marca>/<uf>/` já geradas no build,
 * restritas às marcas do catálogo passado (carros OU motos — nunca misturar).
 * `paginasExistentes` é um Set de chaves `"<marcaSlug>/<uf>"` (uf minúsculo).
 *
 * @param {{
 *   marcas: { slug: string, nome: string, total?: number }[],
 *   uf: string,
 *   nomeEstado: string,
 *   paginasExistentes: Set<string>,
 *   prefixo?: string,
 * }} args
 * @returns {{ href: string, rotulo: string }[]}
 */
export function linksMarcaEstadoDeExclusivos({
  marcas,
  uf,
  nomeEstado,
  paginasExistentes,
  prefixo = "../../../",
}) {
  const ufLower = String(uf ?? "")
    .trim()
    .toLowerCase();
  if (!ufLower) return [];
  const links = [];
  for (const marca of marcas ?? []) {
    if (!marca?.slug) continue;
    if (!paginasExistentes?.has(`${marca.slug}/${ufLower}`)) continue;
    links.push({
      href: `${prefixo}marca/${marca.slug}/${ufLower}/`,
      rotulo: `${marca.nome} em ${nomeEstado}`,
    });
  }
  return links;
}

/**
 * Links relativos para `/marca/<marca>/<slug-cidade>/` já geradas no build,
 * restritas às marcas do catálogo (carros OU motos) nesta cidade.
 * `paginasExistentes` é um Set de chaves `"<marcaSlug>/<cidadeSlug>"`.
 *
 * @param {{
 *   marcas: { slug: string, nome: string }[],
 *   slugCidade: string,
 *   nomeCidade: string,
 *   paginasExistentes: Set<string>,
 *   prefixo?: string,
 * }} args
 * @returns {{ href: string, rotulo: string }[]}
 */
export function linksMarcaCidadeDeExclusivosNoMunicipio({
  marcas,
  slugCidade,
  nomeCidade,
  paginasExistentes,
  prefixo = "../../../",
}) {
  const slug = String(slugCidade ?? "").trim();
  if (!slug || ehSlugUf(slug)) return [];
  const links = [];
  for (const marca of marcas ?? []) {
    if (!marca?.slug) continue;
    if (!paginasExistentes?.has(`${marca.slug}/${slug}`)) continue;
    links.push({
      href: `${prefixo}marca/${marca.slug}/${slug}/`,
      rotulo: `${marca.nome} em ${nomeCidade}`,
    });
  }
  return links;
}

/** Id do `<script type="application/ld+json">` de BreadcrumbList. */
export const ID_JSONLD_BREADCRUMB = "jsonld-breadcrumb";

/** Item raiz das migalhas estáticas (URL absoluta = home canônica). */
export function breadcrumbInicio() {
  return { nome: "Início", url: `${URL_BASE}/` };
}

/**
 * Monta objeto Schema.org BreadcrumbList (URLs absolutas, position 1-based).
 * @param {{ nome: string, url: string }[]} itens
 */
export function montarBreadcrumbList(itens) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: (itens ?? []).map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.nome,
      item: it.url,
    })),
  };
}

/**
 * Modelos de marcas exclusivas presentes numa cidade (só dados reais de `mm/`).
 * Ignora `"Sem modelo informado"`. Nunca misturar carros e motos — chamar
 * com um catálogo de cada vez (`MARCAS_CARROS_EXCLUSIVOS` ou motos).
 *
 * @param {{
 *   marcas: { slug: string, nome: string }[],
 *   porPosPorSlug: Map<string, Map<number, { qtd: number, modelos: Map<number, number> }>>,
 *   posicaoGeo: number,
 *   nomesModelos: string[] | Record<number, string>,
 *   limite?: number,
 * }} args
 * @returns {{ rotulo: string, total: number, marcaSlug: string, marcaNome: string, modeloNome: string }[]}
 */
export function listarExclusivosNaCidade({
  marcas,
  porPosPorSlug,
  posicaoGeo,
  nomesModelos,
  limite = TOP_DESTAQUES,
}) {
  const itens = [];
  for (const marca of marcas) {
    const porPos = porPosPorSlug.get(marca.slug);
    const entry = porPos?.get(posicaoGeo);
    if (!entry || !(entry.qtd > 0)) continue;
    for (const [mid, total] of entry.modelos) {
      const q = Number(total) || 0;
      if (q <= 0) continue;
      const modeloNome = nomesModelos?.[mid] ?? String(mid);
      if (
        eModeloSemInformacao({
          nome: modeloNome,
          slug: slugNome(modeloNome),
        })
      ) {
        continue;
      }
      itens.push({
        rotulo: `${marca.nome} ${modeloNome}`,
        total: q,
        marcaSlug: marca.slug,
        marcaNome: marca.nome,
        modeloNome,
      });
    }
  }
  itens.sort(
    (a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
  );
  return itens.slice(0, Math.max(0, limite));
}

/**
 * Marcas/modelos de exclusivos presentes num estado (só dados reais de `mm/`).
 * Ignora `"Sem modelo informado"`. Nunca misturar carros e motos — chamar
 * com um catálogo de cada vez (`MARCAS_CARROS_EXCLUSIVOS` ou motos).
 *
 * `porUfPorSlug`: Map<marcaSlug, Map<UF, { qtd, modelos }>> (saída de
 * {@link agregarEstadosDaMarca}).
 *
 * @returns {{
 *   total: number,
 *   marcas: { slug: string, nome: string, total: number }[],
 *   modelos: { rotulo: string, total: number, marcaSlug: string, marcaNome: string, modeloNome: string }[],
 * }}
 */
export function listarExclusivosNoEstado({
  marcas,
  porUfPorSlug,
  uf,
  nomesModelos,
  limiteModelos = TOP_DESTAQUES,
}) {
  const ufUpper = String(uf ?? "")
    .trim()
    .toUpperCase();
  const marcasOut = [];
  const modelosOut = [];
  let total = 0;
  if (!ufUpper) {
    return { total: 0, marcas: [], modelos: [] };
  }
  for (const marca of marcas ?? []) {
    const agg = porUfPorSlug?.get(marca.slug)?.get(ufUpper);
    const qtd = Number(agg?.qtd) || 0;
    if (qtd <= 0) continue;
    total += qtd;
    marcasOut.push({
      slug: marca.slug,
      nome: marca.nome,
      total: qtd,
    });
    for (const [mid, mq] of agg.modelos ?? []) {
      const qq = Number(mq) || 0;
      if (qq <= 0) continue;
      const modeloNome = nomesModelos?.[mid] ?? String(mid);
      if (
        eModeloSemInformacao({
          nome: modeloNome,
          slug: slugNome(modeloNome),
        })
      ) {
        continue;
      }
      modelosOut.push({
        rotulo: `${marca.nome} ${modeloNome}`,
        total: qq,
        marcaSlug: marca.slug,
        marcaNome: marca.nome,
        modeloNome,
      });
    }
  }
  marcasOut.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  modelosOut.sort(
    (a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
  );
  return {
    total,
    marcas: marcasOut,
    modelos: modelosOut.slice(0, Math.max(0, limiteModelos)),
  };
}

/**
 * Marcas/modelos de exclusivos presentes numa região IBGE (soma das UFs).
 * Ignora `"Sem modelo informado"`. Nunca misturar carros e motos — chamar
 * com um catálogo de cada vez (`MARCAS_CARROS_EXCLUSIVOS` ou motos).
 *
 * `ufs`: siglas da região (ex.: `REGIOES[].ufs`).
 *
 * @returns {{
 *   total: number,
 *   marcas: { slug: string, nome: string, total: number }[],
 *   modelos: { rotulo: string, total: number, marcaSlug: string, marcaNome: string, modeloNome: string }[],
 * }}
 */
export function listarExclusivosNaRegiao({
  marcas,
  porUfPorSlug,
  ufs,
  nomesModelos,
  limiteModelos = TOP_DESTAQUES,
}) {
  const ufsUpper = [
    ...new Set(
      (ufs ?? [])
        .map((u) =>
          String(u ?? "")
            .trim()
            .toUpperCase(),
        )
        .filter(Boolean),
    ),
  ];
  const marcasOut = [];
  const modelosOut = [];
  let total = 0;
  if (!ufsUpper.length) {
    return { total: 0, marcas: [], modelos: [] };
  }
  for (const marca of marcas ?? []) {
    let qtdMarca = 0;
    /** @type {Map<number, number>} */
    const modelosAgg = new Map();
    for (const uf of ufsUpper) {
      const agg = porUfPorSlug?.get(marca.slug)?.get(uf);
      const qtd = Number(agg?.qtd) || 0;
      if (qtd <= 0) continue;
      qtdMarca += qtd;
      for (const [mid, mq] of agg.modelos ?? []) {
        const qq = Number(mq) || 0;
        if (qq <= 0) continue;
        modelosAgg.set(mid, (modelosAgg.get(mid) || 0) + qq);
      }
    }
    if (qtdMarca <= 0) continue;
    total += qtdMarca;
    marcasOut.push({
      slug: marca.slug,
      nome: marca.nome,
      total: qtdMarca,
    });
    for (const [mid, qq] of modelosAgg) {
      const modeloNome = nomesModelos?.[mid] ?? String(mid);
      if (
        eModeloSemInformacao({
          nome: modeloNome,
          slug: slugNome(modeloNome),
        })
      ) {
        continue;
      }
      modelosOut.push({
        rotulo: `${marca.nome} ${modeloNome}`,
        total: qq,
        marcaSlug: marca.slug,
        marcaNome: marca.nome,
        modeloNome,
      });
    }
  }
  marcasOut.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  modelosOut.sort(
    (a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
  );
  return {
    total,
    marcas: marcasOut,
    modelos: modelosOut.slice(0, Math.max(0, limiteModelos)),
  };
}

/**
 * Marcas/modelos de exclusivos presentes num município (só dados reais de `mm/`).
 * Ignora `"Sem modelo informado"`. Nunca misturar carros e motos — chamar
 * com um catálogo de cada vez (`MARCAS_CARROS_EXCLUSIVOS` ou motos).
 *
 * @returns {{
 *   total: number,
 *   marcas: { slug: string, nome: string, total: number }[],
 *   modelos: { rotulo: string, total: number, marcaSlug: string, marcaNome: string, modeloNome: string }[],
 * }}
 */
export function listarExclusivosNoMunicipio({
  marcas,
  porPosPorSlug,
  posicaoGeo,
  nomesModelos,
  limiteModelos = TOP_DESTAQUES,
}) {
  const marcasOut = [];
  const modelosOut = [];
  let total = 0;
  if (posicaoGeo == null || !Number.isFinite(Number(posicaoGeo))) {
    return { total: 0, marcas: [], modelos: [] };
  }
  const pos = Number(posicaoGeo);
  for (const marca of marcas ?? []) {
    const entry = porPosPorSlug?.get(marca.slug)?.get(pos);
    const qtd = Number(entry?.qtd) || 0;
    if (qtd <= 0) continue;
    total += qtd;
    marcasOut.push({
      slug: marca.slug,
      nome: marca.nome,
      total: qtd,
    });
    for (const [mid, mq] of entry.modelos ?? []) {
      const qq = Number(mq) || 0;
      if (qq <= 0) continue;
      const modeloNome = nomesModelos?.[mid] ?? String(mid);
      if (
        eModeloSemInformacao({
          nome: modeloNome,
          slug: slugNome(modeloNome),
        })
      ) {
        continue;
      }
      modelosOut.push({
        rotulo: `${marca.nome} ${modeloNome}`,
        total: qq,
        marcaSlug: marca.slug,
        marcaNome: marca.nome,
        modeloNome,
      });
    }
  }
  marcasOut.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  modelosOut.sort(
    (a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
  );
  return {
    total,
    marcas: marcasOut,
    modelos: modelosOut.slice(0, Math.max(0, limiteModelos)),
  };
}

/**
 * Top N municípios com mais unidades do catálogo exclusivo (carros OU motos).
 * Só inclui cidades com página `/cidade/<slug>/` e slug que não seja UF de 2 letras.
 *
 * @returns {{
 *   codigo: string,
 *   nome: string,
 *   uf: string,
 *   slug: string,
 *   qtd: number,
 *   posicaoGeo: number,
 * }[]}
 */
export function topCidadesExclusivos({
  marcas,
  porPosPorSlug,
  geoCodigos,
  municipios,
  slugPorCodigo,
  codigosComPaginaCidade,
  topN = TOP_CIDADES_EXCLUSIVOS,
}) {
  /** @type {Map<string, { codigo: string, qtd: number, posicaoGeo: number }>} */
  const porCodigo = new Map();
  for (const marca of marcas ?? []) {
    const porPos = porPosPorSlug?.get(marca.slug);
    if (!porPos) continue;
    for (const [pos, entry] of porPos) {
      const q = Number(entry?.qtd) || 0;
      if (q <= 0) continue;
      const codigo = geoCodigos?.[pos];
      if (!codigo) continue;
      if (codigosComPaginaCidade && !codigosComPaginaCidade.has(codigo)) {
        continue;
      }
      let agg = porCodigo.get(codigo);
      if (!agg) {
        agg = { codigo, qtd: 0, posicaoGeo: Number(pos) };
        porCodigo.set(codigo, agg);
      }
      agg.qtd += q;
    }
  }
  const ranked = [...porCodigo.values()]
    .filter((c) => c.qtd > 0)
    .map((c) => {
      const info = municipios?.[c.codigo];
      const slug = slugPorCodigo?.get(c.codigo);
      return {
        codigo: c.codigo,
        nome: info?.nome ?? String(c.codigo ?? ""),
        uf: info?.uf ?? "",
        slug: slug ?? "",
        qtd: c.qtd,
        posicaoGeo: c.posicaoGeo,
      };
    })
    .filter((c) => c.slug && !ehSlugUf(c.slug))
    .sort(
      (a, b) =>
        b.qtd - a.qtd || String(a.codigo).localeCompare(String(b.codigo)),
    );
  return ranked.slice(0, Math.max(0, topN));
}

/**
 * Seção HTML “Veículos exclusivos em [Cidade]” com carros e motos separados.
 * Devolve `null` se não houver registros reais em nenhum dos grupos.
 */
export function secaoExclusivosCidade({ nomeCidade, carros, motos }) {
  const subsecoes = [];
  if (carros?.length) {
    subsecoes.push({
      titulo: "Carros exclusivos",
      destaques: carros.map((c) => ({ rotulo: c.rotulo, total: c.total })),
    });
  }
  if (motos?.length) {
    subsecoes.push({
      titulo: "Motos exclusivas",
      destaques: motos.map((m) => ({ rotulo: m.rotulo, total: m.total })),
    });
  }
  if (!subsecoes.length) return null;
  return {
    titulo: `Veículos exclusivos em ${nomeCidade}`,
    subsecoes,
  };
}

/**
 * Marcas curadas para Marca × Cidade (ordem de `curadas`, só as presentes no índice).
 */
export function selecionarMarcasParaMarcaCidade(
  indiceMarcas,
  { curadas = MARCAS_MARCA_CIDADE } = {},
) {
  const porSlug = new Map();
  const n = indiceMarcas.slug?.length ?? 0;
  for (let i = 0; i < n; i++) {
    const total = Number(indiceMarcas.total[i]) || 0;
    if (total <= 0) continue;
    porSlug.set(indiceMarcas.slug[i], {
      id: i,
      nome: indiceMarcas.nome[i],
      slug: indiceMarcas.slug[i],
      grupo: indiceMarcas.grupo[i],
      total,
      arquivo: Number(indiceMarcas.arquivo[i]),
    });
  }
  const out = [];
  for (const slug of curadas) {
    const m = porSlug.get(slug);
    if (m) out.push(m);
  }
  return out;
}

/**
 * Marcas curadas para Marca × Estado (ordem de `curadas`, só as presentes no índice).
 */
export function selecionarMarcasParaMarcaEstado(
  indiceMarcas,
  { curadas = MARCAS_MARCA_ESTADO } = {},
) {
  return selecionarMarcasParaMarcaCidade(indiceMarcas, { curadas });
}

/**
 * Marcas curadas para Marca × Região (ordem de `curadas`, só as presentes no índice).
 */
export function selecionarMarcasParaMarcaRegiao(
  indiceMarcas,
  { curadas = MARCAS_MARCA_REGIAO } = {},
) {
  return selecionarMarcasParaMarcaCidade(indiceMarcas, { curadas });
}

/** Luxo/exclusivo: gera página em todos os UFs com frota > 0. */
export function incluirTodosEstadosDaMarca(slug) {
  return SET_MARCAS_LUXO_TODOS_ESTADOS.has(String(slug ?? ""));
}

/** Marcas cuja busca natural em pt-BR costuma usar “motos …” (não misturar com carros). */
export function ehMarcaOrientadaMotos(slug) {
  const s = String(slug ?? "");
  return ehMarcaMotoExclusiva(s) || s === "yamaha";
}

/** Marca do catálogo de carros exclusivos (`/exclusivos/carros/`). */
export function ehMarcaCarroExclusivo(slug) {
  return SET_MARCAS_CARROS_EXCLUSIVOS.has(String(slug ?? ""));
}

/** Marca do catálogo de motos exclusivas (`/exclusivos/motos/`). */
export function ehMarcaMotoExclusiva(slug) {
  return SET_MARCAS_MOTOS_EXCLUSIVAS.has(String(slug ?? ""));
}

/**
 * Título natural pt-BR para Marca × Estado (sem truncar deixando palavras soltas).
 * Luxo → “Quantas … existem em …?”; demais → “Frota … em …”.
 */
export function montarTituloMarcaEstado(marcaNome, marcaSlug, nomeEstado, uf) {
  const nome = String(marcaNome ?? "").trim() || String(marcaSlug ?? "");
  const estado = String(nomeEstado ?? "").trim() || String(uf ?? "");
  const sigla = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (incluirTodosEstadosDaMarca(marcaSlug)) {
    return `Quantas ${nome} existem em ${estado} (${sigla})? — ${NOME_SITE}`;
  }
  return `Frota ${nome} em ${estado} (${sigla}) — ${NOME_SITE}`;
}

/** H1 correspondente ao {@link montarTituloMarcaEstado} (sem o sufixo do site). */
export function montarH1MarcaEstado(marcaNome, marcaSlug, nomeEstado, uf) {
  const nome = String(marcaNome ?? "").trim() || String(marcaSlug ?? "");
  const estado = String(nomeEstado ?? "").trim() || String(uf ?? "");
  const sigla = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (incluirTodosEstadosDaMarca(marcaSlug)) {
    return `Quantas ${nome} existem em ${estado} (${sigla})?`;
  }
  return `Frota ${nome} em ${estado} (${sigla})`;
}

/**
 * Título natural pt-BR para Marca × Região (buscas tipo “quantas Ferraris no Sul”).
 */
export function montarTituloMarcaRegiao(marcaNome, marcaSlug, nomeRegiao) {
  return `${montarH1MarcaRegiao(marcaNome, marcaSlug, nomeRegiao)} — ${NOME_SITE}`;
}

/** H1 correspondente ao {@link montarTituloMarcaRegiao}. */
export function montarH1MarcaRegiao(marcaNome, marcaSlug, nomeRegiao) {
  const nome = String(marcaNome ?? "").trim() || String(marcaSlug ?? "");
  const regiao = String(nomeRegiao ?? "").trim() || "Brasil";
  if (ehMarcaOrientadaMotos(marcaSlug)) {
    return `Quantas motos ${nome} tem no ${regiao}?`;
  }
  if (
    incluirTodosEstadosDaMarca(marcaSlug) ||
    ehMarcaCarroExclusivo(marcaSlug)
  ) {
    return `Quantas ${nome} existem no ${regiao}?`;
  }
  return `Quantos carros ${nome} tem no ${regiao}?`;
}

/**
 * Deep-link `#/pesquisa?local=regiao:<slug>&marca=<marca>` (ou só marca).
 */
export function hashPesquisaMarcaRegiao(marcaSlug, slugRegiao) {
  const marca = String(marcaSlug ?? "").trim();
  const regiao = String(slugRegiao ?? "")
    .trim()
    .toLowerCase();
  if (!marca) return "#/pesquisa";
  if (!regiao) return `#/marca/${marca}`;
  return `#/pesquisa?local=regiao:${regiao}&marca=${marca}`;
}

/**
 * Deep-link `#/pesquisa?local=uf:<uf>&marca=<marca>` (Modelo × Estado / Marca × Estado).
 */
export function hashPesquisaModeloEstado(marcaSlug, uf) {
  const marca = String(marcaSlug ?? "").trim();
  const ufLower = String(uf ?? "")
    .trim()
    .toLowerCase();
  if (!marca) return "#/pesquisa";
  if (!ufLower) return `#/marca/${marca}`;
  return `#/pesquisa?local=uf:${ufLower}&marca=${marca}`;
}

/**
 * Deep-link `#/pesquisa?local=municipio:<ibge>&marca=<marca>` (Modelo × Cidade).
 */
export function hashPesquisaModeloCidade(marcaSlug, codigoIbge) {
  const marca = String(marcaSlug ?? "").trim();
  const codigo = String(codigoIbge ?? "").trim();
  if (!marca) return "#/pesquisa";
  if (!codigo) return `#/marca/${marca}`;
  return `#/pesquisa?local=municipio:${codigo}&marca=${marca}`;
}

/**
 * Título natural pt-BR para Modelo × Estado
 * (buscas tipo “quantos Porsche 911 em São Paulo”).
 */
export function montarTituloModeloEstado(
  marcaNome,
  modeloNome,
  marcaSlug,
  nomeEstado,
  uf,
) {
  return `${montarH1ModeloEstado(marcaNome, modeloNome, marcaSlug, nomeEstado, uf)} — ${NOME_SITE}`;
}

/** H1 correspondente ao {@link montarTituloModeloEstado}. */
export function montarH1ModeloEstado(
  marcaNome,
  modeloNome,
  marcaSlug,
  nomeEstado,
  uf,
) {
  const marca = String(marcaNome ?? "").trim() || String(marcaSlug ?? "");
  const modelo = String(modeloNome ?? "").trim() || "modelo";
  const estado = String(nomeEstado ?? "").trim() || String(uf ?? "");
  const sigla = String(uf ?? "")
    .trim()
    .toUpperCase();
  if (ehMarcaOrientadaMotos(marcaSlug)) {
    return `Quantas ${marca} ${modelo} tem em ${estado} (${sigla})?`;
  }
  if (
    incluirTodosEstadosDaMarca(marcaSlug) ||
    ehMarcaCarroExclusivo(marcaSlug)
  ) {
    return `Quantas ${marca} ${modelo} existem em ${estado} (${sigla})?`;
  }
  return `Quantos ${marca} ${modelo} tem em ${estado} (${sigla})?`;
}

/**
 * Título natural pt-BR para Modelo × Cidade
 * (buscas tipo “quantos Porsche 911 em São Paulo”, “quantas Ferrari 488 em Curitiba”).
 */
export function montarTituloModeloCidade(
  marcaNome,
  modeloNome,
  marcaSlug,
  nomeCidade,
  uf,
) {
  return `${montarH1ModeloCidade(marcaNome, modeloNome, marcaSlug, nomeCidade, uf)} — ${NOME_SITE}`;
}

/** H1 correspondente ao {@link montarTituloModeloCidade}. */
export function montarH1ModeloCidade(
  marcaNome,
  modeloNome,
  marcaSlug,
  nomeCidade,
  uf,
) {
  const marca = String(marcaNome ?? "").trim() || String(marcaSlug ?? "");
  const modelo = String(modeloNome ?? "").trim() || "modelo";
  const cidade = String(nomeCidade ?? "").trim() || "município";
  const sigla = String(uf ?? "")
    .trim()
    .toUpperCase();
  const local = sigla ? `${cidade} (${sigla})` : cidade;
  if (ehMarcaOrientadaMotos(marcaSlug)) {
    return `Quantas ${marca} ${modelo} tem em ${local}?`;
  }
  if (
    incluirTodosEstadosDaMarca(marcaSlug) ||
    ehMarcaCarroExclusivo(marcaSlug)
  ) {
    return `Quantas ${marca} ${modelo} existem em ${local}?`;
  }
  return `Quantos ${marca} ${modelo} tem em ${local}?`;
}

/**
 * Agrega frota da marca numa região IBGE a partir do mapa por UF.
 * Ignora `"Sem modelo informado"` nos modelos. Só retorna dados se qtd > 0.
 *
 * @param {Map<string, { qtd: number, modelos?: Map<number, number>, cidades?: Map<string, number> }>} porUf
 * @param {{ slug?: string, nome?: string, ufs: readonly string[] }} regiao
 * @param {{
 *   nomesUf?: Record<string, string>,
 *   nomesModelos?: string[] | Record<number, string>,
 *   municipios?: Record<string, { nome?: string, uf?: string }>,
 *   limiteModelos?: number,
 *   limiteCidades?: number,
 * }} [opts]
 * @returns {{
 *   qtd: number,
 *   modelos: { id: number, nome: string, total: number }[],
 *   estados: { uf: string, nome: string, qtd: number }[],
 *   cidades: { codigo: string, nome: string, uf: string, qtd: number }[],
 * } | null}
 */
export function frotaMarcaNaRegiao(porUf, regiao, opts = {}) {
  const {
    nomesUf,
    nomesModelos,
    municipios,
    limiteModelos = TOP_DESTAQUES,
    limiteCidades = TOP_DESTAQUES,
  } = opts;
  if (!regiao?.ufs?.length) return null;
  let qtd = 0;
  /** @type {Map<number, number>} */
  const modelosAgg = new Map();
  /** @type {{ uf: string, nome: string, qtd: number }[]} */
  const estados = [];
  /** @type {Map<string, { codigo: string, nome: string, uf: string, qtd: number }>} */
  const cidadesAgg = new Map();

  for (const ufRaw of regiao.ufs) {
    const uf = String(ufRaw ?? "")
      .trim()
      .toUpperCase();
    if (!uf) continue;
    const agg = porUf?.get(uf);
    const qUf = Number(agg?.qtd) || 0;
    if (qUf <= 0) continue;
    qtd += qUf;
    estados.push({
      uf,
      nome: nomesUf?.[uf] || uf,
      qtd: qUf,
    });
    for (const [mid, mq] of agg.modelos ?? []) {
      const qq = Number(mq) || 0;
      if (qq <= 0) continue;
      modelosAgg.set(mid, (modelosAgg.get(mid) || 0) + qq);
    }
    for (const [codigo, cq] of agg.cidades ?? []) {
      const qq = Number(cq) || 0;
      if (qq <= 0 || !codigo) continue;
      const prev = cidadesAgg.get(codigo);
      if (prev) {
        prev.qtd += qq;
      } else {
        cidadesAgg.set(codigo, {
          codigo,
          nome: municipios?.[codigo]?.nome ?? String(codigo),
          uf: municipios?.[codigo]?.uf ?? uf,
          qtd: qq,
        });
      }
    }
  }

  if (qtd <= 0) return null;

  estados.sort((a, b) => b.qtd - a.qtd || a.uf.localeCompare(b.uf));
  const modelos = [...modelosAgg.entries()]
    .map(([mid, total]) => ({
      id: mid,
      nome: nomesModelos?.[mid] ?? String(mid),
      total,
    }))
    .filter(
      (m) =>
        m.total > 0 &&
        !eModeloSemInformacao({
          nome: m.nome,
          slug: slugNome(m.nome),
        }),
    )
    .sort(
      (a, b) =>
        b.total - a.total ||
        String(a.nome).localeCompare(String(b.nome), "pt-BR"),
    )
    .slice(0, limiteModelos);
  const cidades = [...cidadesAgg.values()]
    .filter((c) => c.qtd > 0)
    .sort(
      (a, b) =>
        b.qtd - a.qtd || String(a.codigo).localeCompare(String(b.codigo)),
    )
    .slice(0, limiteCidades);

  return { qtd, modelos, estados, cidades };
}

/**
 * Agrega quantidades por posição geográfica a partir do bloco cru da marca.
 * Posições = índices em `Object.keys(municipios).sort()` (mesmo contrato do app).
 * @returns {Map<number, { qtd: number, modelos: Map<number, number> }>}
 */
export function agregarCidadesDoBlocoMarca(bloco) {
  const porPos = new Map();
  const n = bloco?.modelos?.length ?? 0;
  for (let k = 0; k < n; k++) {
    const par = bloco.cidades?.[k];
    if (!par) continue;
    const [dIdx, qs] = par;
    const idxs = desfazerDelta(dIdx);
    const mid = bloco.modelos[k];
    for (let i = 0; i < idxs.length; i++) {
      const q = Number(qs[i]) || 0;
      if (q <= 0) continue;
      const p = idxs[i];
      let entry = porPos.get(p);
      if (!entry) {
        entry = { qtd: 0, modelos: new Map() };
        porPos.set(p, entry);
      }
      entry.qtd += q;
      entry.modelos.set(mid, (entry.modelos.get(mid) || 0) + q);
    }
  }
  return porPos;
}

/**
 * Top N cidades com unidades da marca (qtd > 0), com modelos reais na cidade.
 */
export function topCidadesDaMarca(
  porPos,
  {
    geoCodigos,
    municipios,
    nomesModelos,
    topN = TOP_CIDADES_POR_MARCA,
    limiteModelos = TOP_DESTAQUES,
  },
) {
  const ranked = [...porPos.entries()]
    .filter(([, e]) => e.qtd > 0)
    .sort((a, b) => b[1].qtd - a[1].qtd || a[0] - b[0]);
  const nCidadesComRegistro = ranked.length;
  return ranked.slice(0, topN).map(([pos, entry], i) => {
    const codigo = geoCodigos[pos];
    const info = municipios[codigo];
    const modelos = [...entry.modelos.entries()]
      .map(([mid, total]) => ({
        id: mid,
        nome: nomesModelos?.[mid] ?? String(mid),
        total,
      }))
      .filter(
        (m) =>
          m.total > 0 &&
          !eModeloSemInformacao({
            nome: m.nome,
            slug: slugNome(m.nome),
          }),
      )
      .sort(
        (a, b) =>
          b.total - a.total ||
          String(a.nome).localeCompare(String(b.nome), "pt-BR"),
      )
      .slice(0, limiteModelos);
    return {
      posicaoRanking: i + 1,
      posicaoGeo: pos,
      codigo,
      nome: info?.nome ?? String(codigo ?? ""),
      uf: info?.uf ?? "",
      qtd: entry.qtd,
      modelos,
      nCidadesComRegistro,
    };
  });
}

/**
 * Agrega quantidades por UF a partir do mapa por posição geográfica da marca.
 * @returns {Map<string, { qtd: number, modelos: Map<number, number>, cidades: Map<string, number> }>}
 */
export function agregarEstadosDaMarca(porPos, { geoCodigos, municipios }) {
  const porUf = new Map();
  for (const [pos, entry] of porPos) {
    const qtd = Number(entry?.qtd) || 0;
    if (qtd <= 0) continue;
    const codigo = geoCodigos[pos];
    const info = municipios[codigo];
    const uf = info?.uf;
    if (!uf) continue;
    let agg = porUf.get(uf);
    if (!agg) {
      agg = { qtd: 0, modelos: new Map(), cidades: new Map() };
      porUf.set(uf, agg);
    }
    agg.qtd += qtd;
    for (const [mid, q] of entry.modelos ?? []) {
      const qq = Number(q) || 0;
      if (qq <= 0) continue;
      agg.modelos.set(mid, (agg.modelos.get(mid) || 0) + qq);
    }
    agg.cidades.set(codigo, (agg.cidades.get(codigo) || 0) + qtd);
  }
  return porUf;
}

/**
 * Top N estados com unidades da marca (qtd > 0), com modelos e cidades reais.
 * `todosEstados`: inclui todos os UFs com frota (luxo/exclusivos).
 */
export function topEstadosDaMarca(
  porUf,
  {
    nomesUf,
    nomesModelos,
    municipios,
    topN = TOP_ESTADOS_POR_MARCA,
    limiteModelos = TOP_DESTAQUES,
    limiteCidades = TOP_DESTAQUES,
    todosEstados = false,
  },
) {
  const ranked = [...porUf.entries()]
    .filter(([, e]) => e.qtd > 0)
    .sort((a, b) => b[1].qtd - a[1].qtd || a[0].localeCompare(b[0]));
  const nEstadosComRegistro = ranked.length;
  const fatia = todosEstados ? ranked : ranked.slice(0, topN);
  return fatia.map(([uf, entry], i) => {
    const modelos = [...entry.modelos.entries()]
      .map(([mid, total]) => ({
        id: mid,
        nome: nomesModelos?.[mid] ?? String(mid),
        total,
      }))
      .filter(
        (m) =>
          m.total > 0 &&
          !eModeloSemInformacao({
            nome: m.nome,
            slug: slugNome(m.nome),
          }),
      )
      .sort(
        (a, b) =>
          b.total - a.total ||
          String(a.nome).localeCompare(String(b.nome), "pt-BR"),
      )
      .slice(0, limiteModelos);
    const cidades = [...entry.cidades.entries()]
      .map(([codigo, qtd]) => ({
        codigo,
        nome: municipios[codigo]?.nome ?? String(codigo ?? ""),
        uf,
        qtd,
      }))
      .filter((c) => c.qtd > 0)
      .sort(
        (a, b) =>
          b.qtd - a.qtd || String(a.codigo).localeCompare(String(b.codigo)),
      )
      .slice(0, limiteCidades);
    return {
      posicaoRanking: i + 1,
      uf,
      nome: nomesUf?.[uf] || uf,
      qtd: entry.qtd,
      modelos,
      cidades,
      nEstadosComRegistro,
    };
  });
}

/** Composição por tipo (exclui TOTAL), ordenada por quantidade. */
export function composicaoTipos(
  valores,
  colunas,
  rotulosPorColuna,
  limite = TOP_DESTAQUES,
) {
  const itens = [];
  for (let i = 0; i < colunas.length; i++) {
    const col = colunas[i];
    if (col === "TOTAL") continue;
    const q = Number(valores[i]) || 0;
    if (q <= 0) continue;
    itens.push({
      coluna: col,
      rotulo: rotulosPorColuna.get(col) ?? col,
      total: q,
    });
  }
  itens.sort(
    (a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
  );
  return itens.slice(0, limite);
}

function somarVetores(a, b) {
  const n = Math.max(a.length, b.length);
  const out = new Array(n).fill(0);
  for (let i = 0; i < n; i++) out[i] = (a[i] || 0) + (b[i] || 0);
  return out;
}

/** CSS enxuto: claro/escuro via prefers-color-scheme, max-width 52rem. */
export function cssPagina() {
  return `:root{color-scheme:light dark;--bg:#f4f7fb;--fg:#0f172a;--muted:#475569;--card:#fff;--line:#dbe3ee;--accent:#1d68b2;--accent-fg:#fff;--cta-bg:#1d4ed8;--num:#0b3d6e}
@media(prefers-color-scheme:dark){:root{--bg:#0b1220;--fg:#e2e8f0;--muted:#94a3b8;--card:#111827;--line:#1f2937;--accent:#3b82f6;--accent-fg:#fff;--cta-bg:#2563eb;--num:#93c5fd}}
*{box-sizing:border-box}body{margin:0;font-family:"Segoe UI",system-ui,-apple-system,sans-serif;background:radial-gradient(1200px 600px at 10% -10%,color-mix(in srgb,var(--accent) 18%,transparent),transparent),var(--bg);color:var(--fg);line-height:1.55}
main{max-width:52rem;margin:0 auto;padding:1.5rem 1.25rem 3rem}
.brand{font-size:.95rem;font-weight:700;letter-spacing:.02em;margin:0 0 1rem}
.brand a{color:var(--accent);text-decoration:none}
h1{font-size:clamp(1.45rem,3.2vw,2rem);line-height:1.2;margin:0 0 .75rem}
.lead{color:var(--muted);margin:0 0 1rem}
.numero{margin:0 0 .35rem}
.numero-rotulo{display:block;font-size:.8rem;text-transform:uppercase;letter-spacing:.04em;font-weight:600;color:var(--muted);margin:0 0 .15rem}
.numero-valor{display:block;font-size:clamp(2rem,6vw,3rem);font-weight:800;color:var(--num);letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.kpi-lider{margin:0 0 1rem;color:var(--muted);font-size:1rem}
.kpi-lider-rotulo{display:block;font-size:.8rem;text-transform:uppercase;letter-spacing:.04em;font-weight:600;margin:0 0 .15rem}
.kpi-lider-valor{font-size:clamp(1.15rem,2.8vw,1.45rem);font-weight:700;color:var(--fg);font-variant-numeric:tabular-nums}
.fonte{color:var(--muted);font-size:.92rem;margin:0 0 1.5rem}
.destaques{width:100%;border-collapse:collapse;margin:0 0 1.5rem;background:var(--card);border:1px solid var(--line);border-radius:.75rem;overflow:hidden}
.destaques th,.destaques td{padding:.65rem .85rem;text-align:left;border-bottom:1px solid var(--line)}
.destaques th{font-size:.8rem;text-transform:uppercase;letter-spacing:.04em;color:var(--muted);font-weight:600}
.destaques th:last-child{text-align:right}
.destaques tr:last-child td{border-bottom:0}
.destaques td:last-child{text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
.cta{display:inline-block;background:var(--cta-bg);color:var(--accent-fg);padding:.85rem 1.15rem;border-radius:.65rem;text-decoration:none;font-weight:700;margin:0 0 1.5rem}
.cta:hover{filter:brightness(1.05)}
nav.links{display:flex;flex-wrap:wrap;gap:.65rem .9rem;font-size:.95rem}
nav.links a{color:var(--accent)}
h2{font-size:1.05rem;margin:0 0 .65rem}
h3{font-size:1rem;margin:0 0 .55rem;font-weight:650}
footer{margin-top:2rem;padding-top:1rem;border-top:1px solid var(--line);color:var(--muted);font-size:.85rem}`;
}

function jsonLdScript(id, dados) {
  // `\u003c` evita que `<` em strings do JSON quebre o HTML / XSS no <script>.
  return `<script type="application/ld+json" id="${escapeHtml(id)}">${JSON.stringify(dados).replace(/</g, "\\u003c")}</script>`;
}

function metaTags({ titulo, descricao, canonical }) {
  const t = escapeHtml(titulo);
  const d = escapeHtml(descricao);
  const c = escapeHtml(canonical);
  return `<title>${t}</title>
<meta name="description" content="${d}">
<meta name="robots" content="index, follow">
<link rel="canonical" href="${c}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${escapeHtml(NOME_SITE)}">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:url" content="${c}">
<meta property="og:image" content="${escapeHtml(URL_OG_IMAGE)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${t}">
<meta name="twitter:description" content="${d}">
<meta name="twitter:image" content="${escapeHtml(URL_OG_IMAGE)}">`;
}

function tabelaDestaques(titulo, linhas, { nivel = 2 } = {}) {
  if (!linhas.length) return "";
  const tag = nivel === 3 ? "h3" : "h2";
  const rows = linhas
    .map((l) => {
      const rotulo =
        l.href && String(l.href).trim()
          ? `<a href="${escapeHtml(l.href)}">${escapeHtml(l.rotulo)}</a>`
          : escapeHtml(l.rotulo);
      const qtd =
        typeof l.quantidade === "string" && l.quantidade.length > 0
          ? l.quantidade
          : formatarNumero(l.total);
      return `<tr><td>${rotulo}</td><td>${escapeHtml(qtd)}</td></tr>`;
    })
    .join("");
  return `<${tag}>${escapeHtml(titulo)}</${tag}>
<table class="destaques"><thead><tr><th>Item</th><th>Quantidade</th></tr></thead><tbody>${rows}</tbody></table>`;
}

function renderSecaoExtra(secao) {
  if (!secao) return "";
  if (Array.isArray(secao.subsecoes) && secao.subsecoes.length) {
    const partes = secao.subsecoes
      .filter((s) => s?.destaques?.length)
      .map((s) => tabelaDestaques(s.titulo, s.destaques, { nivel: 3 }));
    if (!partes.length) return "";
    return `<h2>${escapeHtml(secao.titulo)}</h2>${partes.join("")}`;
  }
  if (secao.destaques?.length) {
    return tabelaDestaques(secao.titulo, secao.destaques);
  }
  if (secao.links?.length) {
    return `<h2>${escapeHtml(secao.titulo)}</h2>${linksNav(secao.links)}`;
  }
  return "";
}

function linksNav(itens) {
  if (!itens.length) return "";
  return `<nav class="links" aria-label="Links relacionados">${itens
    .map((i) => `<a href="${escapeHtml(i.href)}">${escapeHtml(i.rotulo)}</a>`)
    .join("")}</nav>`;
}

/**
 * Rótulo do KPI `.numero` quando o valor é o do 1º colocado no ranking
 * (não a frota total do Brasil / recorte territorial).
 * @param {string} nome
 * @param {string | null | undefined} uf
 * @param {string} metrica  ex.: "automóveis", "frota total", "autos / 1.000 hab."
 */
export function rotuloKpiPrimeiroColocado(nome, uf, metrica) {
  const quem =
    uf != null && String(uf).trim() !== ""
      ? `${nome} (${String(uf).trim()})`
      : String(nome);
  return `1º colocado: ${quem} — ${metrica}`;
}

/**
 * Monta HTML estático completo (sem redirect).
 * `profundidade`: níveis de `../` até a raiz do site (1 = brasil, 4 = exclusivos/…/regiao/…).
 *
 * `total` alimenta o KPI principal (legenda visível + aria-label). Em páginas
 * territoriais / marcas / modelos, deve ser a frota real do recorte. Em
 * `/rankings/<slug>/`, frequentemente é o valor do 1º colocado — nesse caso
 * passe `rotuloNumero` explícito (via `rotuloKpiPrimeiroColocado`).
 * Default de `rotuloNumero`: "Total de veículos".
 * `valorNumeroTexto` (opcional): texto já formatado para `.numero-valor`
 * (ex.: `49,11%`, `+32.457,14%`). Quando presente, substitui
 * `formatarNumero(total)` no destaque; `total` permanece disponível para
 * outros usos. Escape HTML é aplicado no template.
 * Para um segundo KPI de líder junto do total real, use `kpiLider: { rotulo, total }`.
 */
export function montarHtmlPagina(pagina) {
  const {
    titulo,
    descricao,
    canonical,
    h1,
    lead,
    total,
    rotuloNumero: rotuloNumeroOpt,
    valorNumeroTexto: valorNumeroTextoOpt,
    kpiLider,
    competenciaRotulo,
    fonteNome,
    fonteUrl,
    ctaHref,
    ctas,
    destaquesTitulo,
    destaques,
    links,
    secaoExtra,
    secoesExtra,
    breadcrumb,
    faq,
    datasetNome,
    datasetDescricao,
    temporalCoverage,
  } = pagina;
  const rotuloNumero =
    typeof rotuloNumeroOpt === "string" && rotuloNumeroOpt.trim() !== ""
      ? rotuloNumeroOpt.trim()
      : "Total de veículos";
  const valorNumero =
    typeof valorNumeroTextoOpt === "string" && valorNumeroTextoOpt.trim() !== ""
      ? valorNumeroTextoOpt.trim()
      : formatarNumero(total);

  const dataset = {
    "@type": "Dataset",
    name: datasetNome,
    description: datasetDescricao,
    url: canonical,
    license: URL_LICENCA,
    inLanguage: "pt-BR",
    isAccessibleForFree: true,
    creator: {
      "@type": "Organization",
      name: "SENATRAN",
      alternateName: "Secretaria Nacional de Trânsito",
    },
    publisher: {
      "@type": "Organization",
      name: NOME_SITE,
      url: `${URL_BASE}/`,
    },
  };
  if (temporalCoverage) dataset.temporalCoverage = temporalCoverage;

  const faqLd = {
    "@type": "FAQPage",
    inLanguage: "pt-BR",
    mainEntity: faq.map((f) => ({
      "@type": "Question",
      name: f.pergunta,
      acceptedAnswer: { "@type": "Answer", text: f.resposta },
    })),
  };

  /** @type {object[]} */
  const graphNodes = [dataset, faqLd];
  const listaDestaques = Array.isArray(destaques) ? destaques : [];
  if (listaDestaques.length > 0) {
    graphNodes.push({
      "@type": "ItemList",
      name: String(destaquesTitulo || h1 || "").trim() || "Ranking",
      numberOfItems: listaDestaques.length,
      itemListElement: listaDestaques.map((d, i) => {
        /** @type {{ "@type": string, position: number, name: string, url?: string }} */
        const item = {
          "@type": "ListItem",
          position: i + 1,
          name: String(d?.rotulo ?? ""),
        };
        const href = typeof d?.href === "string" ? d.href.trim() : "";
        if (href && canonical) {
          try {
            item.url = new URL(href, canonical).href;
          } catch {
            /* href relativo inválido — omitir url */
          }
        }
        return item;
      }),
    });
  }

  const graph = {
    "@context": "https://schema.org",
    "@graph": graphNodes,
  };

  const profundidade = pagina.profundidade ?? 2;
  const homeHref = "../".repeat(Math.max(1, Number(profundidade) || 2));

  const listaCtas =
    ctas ??
    (ctaHref
      ? [{ href: ctaHref, rotulo: "Abrir painel interativo completo →" }]
      : []);
  const ctasHtml = listaCtas
    .map(
      (c) =>
        `<p><a class="cta" href="${escapeHtml(c.href)}">${escapeHtml(c.rotulo)}</a></p>`,
    )
    .join("");

  const secoes = [
    ...(Array.isArray(secoesExtra) ? secoesExtra : []),
    ...(secaoExtra ? [secaoExtra] : []),
  ];
  const secaoExtraHtml = secoes.map(renderSecaoExtra).join("");

  const breadcrumbHtml =
    Array.isArray(breadcrumb) && breadcrumb.length > 0
      ? jsonLdScript(ID_JSONLD_BREADCRUMB, montarBreadcrumbList(breadcrumb))
      : "";

  const rotuloLider =
    kpiLider && typeof kpiLider === "object"
      ? String(kpiLider.rotulo ?? "").trim()
      : "";
  const totalLider =
    kpiLider && typeof kpiLider === "object" ? Number(kpiLider.total) : NaN;
  const kpiLiderHtml =
    rotuloLider && Number.isFinite(totalLider) && totalLider > 0
      ? `<p class="kpi-lider"><span class="kpi-lider-rotulo">${escapeHtml(rotuloLider)}</span><span class="kpi-lider-valor" aria-label="${escapeHtml(rotuloLider)}">${escapeHtml(formatarNumero(totalLider))}</span></p>`
      : "";

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#1d68b2">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#0f172a">
<link rel="icon" type="image/svg+xml" href="/quantos-carros/favicon.svg">
${metaTags({ titulo, descricao, canonical })}
${jsonLdScript("jsonld-seo-estatico", graph)}
${breadcrumbHtml}
<style>${cssPagina()}</style>
</head>
<body>
<main>
<p class="brand"><a href="${escapeHtml(homeHref)}">${escapeHtml(NOME_SITE)}</a></p>
<h1>${escapeHtml(h1)}</h1>
<p class="lead">${escapeHtml(lead)}</p>
<p class="numero" aria-label="${escapeHtml(rotuloNumero)}"><span class="numero-rotulo">${escapeHtml(rotuloNumero)}</span><span class="numero-valor">${escapeHtml(valorNumero)}</span></p>
${kpiLiderHtml}<p class="fonte">Referência: ${escapeHtml(competenciaRotulo)} · Fonte: <a href="${escapeHtml(fonteUrl)}">${escapeHtml(fonteNome)}</a></p>
${tabelaDestaques(destaquesTitulo, destaques)}
${ctasHtml}
${secaoExtraHtml}
${linksNav(links)}
<footer>
<p>Dados oficiais da SENATRAN processados pelo ${escapeHtml(NOME_SITE)}. Dados agregados oficiais da SENATRAN e do IBGE.</p>
</footer>
</main>
</body>
</html>
`;
}

/** Monta sitemap.xml com home + páginas geradas. */
export function montarSitemap(urls, lastmod) {
  const blocos = urls
    .map((u) => {
      const loc =
        u.loc.endsWith("/") || u.loc === `${URL_BASE}` ? u.loc : `${u.loc}/`;
      const prioridade = u.priority ?? "0.7";
      return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>${prioridade}</priority>
  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${blocos}
</urlset>
`;
}

function lerJson(caminho) {
  return JSON.parse(readFileSync(caminho, "utf8"));
}

function escreverArquivo(caminho, conteudo) {
  mkdirSync(dirname(caminho), { recursive: true });
  writeFileSync(caminho, conteudo, "utf8");
}

/**
 * Carrega o bloco cru de uma marca (`marcas/<slug>.json` ou `outras-<n>.json`).
 * `cacheOutras` evita reler o mesmo pacote para várias marcas.
 */
export function carregarBlocoMarcaCru(dirMm, marca, cacheOutras = new Map()) {
  if (marca.arquivo < 0) {
    return lerJson(join(dirMm, "marcas", `${marca.slug}.json`));
  }
  let pack = cacheOutras.get(marca.arquivo);
  if (!pack) {
    const caminho = join(dirMm, "marcas", `outras-${marca.arquivo}.json`);
    if (!existsSync(caminho)) {
      throw new Error(`Arquivo de marcas não encontrado: ${caminho}`);
    }
    pack = lerJson(caminho);
    cacheOutras.set(marca.arquivo, pack);
  }
  const bloco = pack?.marcas?.[String(marca.id)];
  if (!bloco) {
    throw new Error(
      `Bloco da marca ${marca.slug} (id ${marca.id}) ausente em outras-${marca.arquivo}.json`,
    );
  }
  return bloco;
}

/**
 * Gera todas as páginas e o sitemap em `dirDist`.
 * Retorna estatísticas { brasil, estados, regioes, cidades, marcas, modelos, …, urls }.
 */
export function gerarSeoEstatico({
  dirDados = join(RAIZ, "public/data"),
  dirDist = join(RAIZ, "dist"),
  topCidades = TOP_CIDADES,
  topMarcas = TOP_MARCAS,
  topCidadesPorMarca = TOP_CIDADES_POR_MARCA,
  topEstadosPorMarca = TOP_ESTADOS_POR_MARCA,
  topModelos = TOP_MODELOS,
  topModelosPorIconica = TOP_MODELOS_POR_ICONICA,
  topModelosPorLuxo = TOP_MODELOS_POR_LUXO,
  topModelosEstadoVolume = TOP_MODELOS_ESTADO_VOLUME,
  topModelosEstadoPorLuxo = TOP_MODELOS_ESTADO_POR_LUXO,
  topEstadosPorModelo = TOP_ESTADOS_POR_MODELO,
  topEstadosPorModeloLuxo = TOP_ESTADOS_POR_MODELO_LUXO,
  topEstadosPorModeloIconico = TOP_ESTADOS_POR_MODELO_ICONICO,
  topModelosCidadeVolume = TOP_MODELOS_CIDADE_VOLUME,
  topModelosCidadePorLuxo = TOP_MODELOS_CIDADE_POR_LUXO,
  topCidadesPorModelo = TOP_CIDADES_POR_MODELO,
  topCidadesPorModeloLuxo = TOP_CIDADES_POR_MODELO_LUXO,
  topCidadesPorModeloIconico = TOP_CIDADES_POR_MODELO_ICONICO,
} = {}) {
  const meta = lerJson(join(dirDados, "meta.json"));
  const municipios = lerJson(join(dirDados, "municipios.json"));
  const indice = lerJson(join(dirDados, "mm/indice.json"));
  const dimNacional = lerJson(join(dirDados, "dim/nacional.json"));
  const dimMeta = lerJson(join(dirDados, "dim/meta.json"));
  const dimMapaCombustivel = lerJson(
    join(dirDados, "dim/mapa/combustivel.json"),
  );
  const historicoNacionalPath = join(dirDados, "historico/nacional.json");
  if (!existsSync(historicoNacionalPath)) {
    throw new Error(
      `Série histórica nacional ausente: ${historicoNacionalPath}`,
    );
  }
  const historicoNacional = lerJson(historicoNacionalPath);
  const historicoMetaPath = join(dirDados, "historico/meta.json");
  const historicoMeta = existsSync(historicoMetaPath)
    ? lerJson(historicoMetaPath)
    : null;
  const historicoTipoTotalPath = join(dirDados, "historico/tipo/total.json");
  if (!existsSync(historicoTipoTotalPath)) {
    throw new Error(
      `Série histórica municipal ausente: ${historicoTipoTotalPath}`,
    );
  }
  const historicoTipoTotal = lerJson(historicoTipoTotalPath);
  const mes = meta.mes_referencia || indice.mes;
  const frotaPath = join(dirDados, "frota", `${mes}.json`);
  if (!existsSync(frotaPath)) {
    throw new Error(`Frota não encontrada: ${frotaPath}`);
  }
  const frota = lerJson(frotaPath);
  const colunas = frota.colunas;
  const iTotal = colunas.indexOf("TOTAL");
  if (iTotal < 0) throw new Error("Coluna TOTAL ausente na frota");

  const rotulosPorColuna = new Map(
    (meta.tipos || []).map((t) => [t.coluna, t.rotulo]),
  );
  const nomesUf = meta.ufs || {};
  const competenciaRotulo = rotuloMes(mes);
  const lastmod = lastmodDeMeta(meta);
  const fonteNome = "SENATRAN";
  const fonteUrl =
    meta.senatran?.pagina ||
    "https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran";
  const totalNacional =
    Number(meta.senatran?.total_nacional) ||
    Object.values(frota.municipios).reduce((s, v) => s + (v[iTotal] || 0), 0);

  const frotaPorCodigo = new Map();
  const somaNacional = new Array(colunas.length).fill(0);
  const porUf = new Map();
  const iAutomovel = colunas.indexOf("AUTOMOVEL");
  const iMotocicleta = colunas.indexOf("MOTOCICLETA");
  const iCaminhao = colunas.indexOf("CAMINHAO");
  const iCaminhonete = colunas.indexOf("CAMINHONETE");
  const iOnibus = colunas.indexOf("ONIBUS");

  for (const [codigo, vals] of Object.entries(frota.municipios)) {
    const total = vals[iTotal] || 0;
    frotaPorCodigo.set(codigo, total);
    for (let i = 0; i < colunas.length; i++) {
      somaNacional[i] += vals[i] || 0;
    }
    const info = municipios[codigo];
    if (!info) continue;
    const uf = info.uf;
    let agg = porUf.get(uf);
    if (!agg) {
      agg = {
        uf,
        nome: nomesUf[uf] || uf,
        vetor: new Array(colunas.length).fill(0),
        total: 0,
        populacao: 0,
        cidades: [],
      };
      porUf.set(uf, agg);
    }
    agg.vetor = somarVetores(agg.vetor, vals);
    agg.total += total;
    agg.populacao += Number(info.populacao) || 0;
    agg.cidades.push({
      codigo,
      nome: info.nome,
      total,
    });
  }

  const municipiosFrota = listarMunicipiosComFrota({
    municipios,
    frotaMunicipios: frota.municipios,
    colunas,
  });
  const rankingCidadesAutos = topMunicipiosPorAutomoveis(municipiosFrota);
  const rankingCidadesMaiorFrota =
    topMunicipiosPorMaiorFrotaTotal(municipiosFrota);
  const rankingCidadesMenosCarros =
    topMunicipiosPorMenorFrotaTotal(municipiosFrota);
  const rankingCidadesMotos = topMunicipiosPorMotocicletas(municipiosFrota);
  const rankingCidadesCaminhoes = topMunicipiosPorCaminhoes(municipiosFrota);
  const rankingCidadesCaminhonetes =
    topMunicipiosPorCaminhonetes(municipiosFrota);
  const rankingCidadesOnibus = topMunicipiosPorOnibus(municipiosFrota);
  const rankingCidadesPorHab =
    topMunicipiosPorAutomoveisPorHabitante(municipiosFrota);
  const rankingCidadesMotosPorHab =
    topMunicipiosPorMotocicletasPorHabitante(municipiosFrota);
  const rankingCidadesVeiculosPorHab =
    topMunicipiosPorVeiculosPorHabitante(municipiosFrota);
  const rankingCidadesProporcaoCarros =
    topMunicipiosPorProporcaoCarros(municipiosFrota);
  const rankingCidadesProporcaoMotos =
    topMunicipiosPorProporcaoMotos(municipiosFrota);
  const rankingCidadesProporcaoCaminhoes =
    topMunicipiosPorProporcaoCaminhoes(municipiosFrota);
  const rankingCidadesProporcaoCaminhonetes =
    topMunicipiosPorProporcaoCaminhonetes(municipiosFrota);
  const rankingCidadesProporcaoOnibus =
    topMunicipiosPorProporcaoOnibus(municipiosFrota);
  const rankingEstadosAutos = topEstadosPorAutomoveis(porUf, iAutomovel);
  const rankingEstadosMaiorFrota = topEstadosPorMaiorFrotaTotal(
    porUf,
    iAutomovel,
  );
  const rankingEstadosMenosCarros = topEstadosPorMenorFrotaTotal(
    porUf,
    iAutomovel,
  );
  const rankingEstadosPorHab = topEstadosPorAutomoveisPorHabitante(
    porUf,
    iAutomovel,
  );
  const rankingEstadosProporcaoCarros = topEstadosPorProporcaoCarros(
    porUf,
    iAutomovel,
  );
  const rankingEstadosVeiculosPorHab = topEstadosPorVeiculosPorHabitante(porUf);
  const rankingEstadosMotos = topEstadosPorMotocicletas(porUf, iMotocicleta);
  const rankingEstadosMotosPorHab = topEstadosPorMotocicletasPorHabitante(
    porUf,
    iMotocicleta,
  );
  const rankingEstadosProporcaoMotos = topEstadosPorProporcaoMotos(
    porUf,
    iMotocicleta,
  );
  const rankingEstadosCaminhoes = topEstadosPorCaminhoes(porUf, iCaminhao);
  const rankingEstadosProporcaoCaminhoes = topEstadosPorProporcaoCaminhoes(
    porUf,
    iCaminhao,
  );
  const rankingEstadosCaminhonetes = topEstadosPorCaminhonetes(
    porUf,
    iCaminhonete,
  );
  const rankingEstadosProporcaoCaminhonetes =
    topEstadosPorProporcaoCaminhonetes(porUf, iCaminhonete);
  const rankingEstadosProporcaoOnibus = topEstadosPorProporcaoOnibus(
    porUf,
    iOnibus,
  );
  const rankingEstadosOnibus = topEstadosPorOnibus(porUf, iOnibus);
  const catsCombustivel = dimMeta?.dimensoes?.combustivel?.categorias ?? [];
  const rankingCidadesEletricos = topMunicipiosPorVeiculosEletricos(
    dimMapaCombustivel,
    catsCombustivel,
    municipios,
  );
  const rankingEstadosEletricos = topEstadosPorVeiculosEletricos(
    dimNacional?.ufs ?? {},
    catsCombustivel,
    nomesUf,
  );
  const rankingEstadosProporcaoDiesel = topEstadosPorProporcaoDiesel(
    dimNacional?.ufs ?? {},
    catsCombustivel,
    nomesUf,
  );
  const rankingEstadosProporcaoFlex = topEstadosPorProporcaoFlex(
    dimNacional?.ufs ?? {},
    catsCombustivel,
    nomesUf,
  );
  const rankingEstadosProporcaoGasolina = topEstadosPorProporcaoGasolina(
    dimNacional?.ufs ?? {},
    catsCombustivel,
    nomesUf,
  );
  const rankingCidadesProporcaoDiesel = topMunicipiosPorProporcaoDiesel(
    dimMapaCombustivel,
    catsCombustivel,
    municipios,
  );
  const rankingCidadesProporcaoFlex = topMunicipiosPorProporcaoFlex(
    dimMapaCombustivel,
    catsCombustivel,
    municipios,
  );
  const rankingCidadesProporcaoGasolina = topMunicipiosPorProporcaoGasolina(
    dimMapaCombustivel,
    catsCombustivel,
    municipios,
  );
  // Período oficial da série: preferir historico/meta.json (mesmo vetor de
  // meses indexado em historico/nacional.json).
  const mesesHistoricoCrescimento = Array.isArray(historicoMeta?.meses)
    ? historicoMeta.meses
    : Array.isArray(historicoNacional?.meses)
      ? historicoNacional.meses
      : [];
  if (
    Array.isArray(historicoNacional?.meses) &&
    (historicoNacional.meses.length !== mesesHistoricoCrescimento.length ||
      historicoNacional.meses.some(
        (m, i) => m !== mesesHistoricoCrescimento[i],
      ))
  ) {
    throw new Error(
      "historico/meta.json e historico/nacional.json discordam em meses[]",
    );
  }
  const rankingEstadosCrescimento = topEstadosPorCrescimentoFrota(
    historicoNacional?.series ?? {},
    mesesHistoricoCrescimento,
    nomesUf,
  );
  const rankingCidadesCrescimento = topMunicipiosPorCrescimentoFrota(
    historicoTipoTotal,
    mesesHistoricoCrescimento,
    municipios,
  );
  // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 de crescimento
  // concentra municípios fora do top de frota; a tabela usa
  // `#/municipio/<cod>/historico` quando não há página estática (igual ao
  // fallback de elétricos).
  const codigosRankingCidades = [
    ...new Set(
      [
        ...rankingCidadesAutos,
        ...rankingCidadesMaiorFrota,
        ...rankingCidadesMotos,
        ...rankingCidadesCaminhoes,
        ...rankingCidadesCaminhonetes,
        ...rankingCidadesOnibus,
        ...rankingCidadesEletricos,
        ...rankingCidadesProporcaoDiesel,
        ...rankingCidadesProporcaoFlex,
        ...rankingCidadesProporcaoGasolina,
        ...rankingCidadesPorHab,
        ...rankingCidadesMotosPorHab,
      ].map((c) => c.codigo),
    ),
  ];

  const cidadesSel = selecionarCidades({
    municipios,
    frotaPorCodigo,
    topN: topCidades,
    codigosExtra: codigosRankingCidades,
  });
  const marcasSel = selecionarMarcas(indice.marcas, {
    topN: Math.max(topMarcas, TOP_RANKINGS_ESPECIFICOS),
  });
  const rankingMarcas = marcasSel
    .filter((m) => !eModeloSemInformacao(m))
    .slice(0, TOP_RANKINGS_ESPECIFICOS);
  const marcasMc = selecionarMarcasParaMarcaCidade(indice.marcas);
  const marcasMe = selecionarMarcasParaMarcaEstado(indice.marcas);
  const marcasMr = selecionarMarcasParaMarcaRegiao(indice.marcas);
  const modelosSel = selecionarModelos(indice, {
    topN: topModelos,
    topPorIconica: topModelosPorIconica,
    topPorLuxo: topModelosPorLuxo,
  });
  /** @type {Map<string, typeof modelosSel>} */
  const modelosPorSlugMarca = new Map();
  for (const m of modelosSel) {
    const lista = modelosPorSlugMarca.get(m.marcaSlug) ?? [];
    lista.push(m);
    modelosPorSlugMarca.set(m.marcaSlug, lista);
  }
  const slugsMarcaEstado = new Set(marcasMe.map((m) => m.slug));
  const slugsMarcaRegiao = new Set(marcasMr.map((m) => m.slug));
  /** @type {Map<string, (typeof marcasMe)[number]>} */
  const marcaEstadoPorSlug = new Map(marcasMe.map((m) => [m.slug, m]));
  const geoCodigos = Object.keys(municipios).sort();
  const dirMm = join(dirDados, "mm");
  const cacheOutras = new Map();
  /** @type {Map<string, ReturnType<typeof topCidadesDaMarca>>} */
  const topCidadesPorSlugMarca = new Map();
  /** @type {Map<string, ReturnType<typeof topEstadosDaMarca>>} */
  const topEstadosPorSlugMarca = new Map();
  /** @type {Map<string, Map<number, { qtd: number, modelos: Map<number, number> }>>} */
  const porPosPorSlugMarca = new Map();
  /**
   * Agregação completa por UF (sem teto) para Marca × Região.
   * @type {Map<string, Map<string, { qtd: number, modelos: Map<number, number>, cidades: Map<string, number> }>>}
   */
  const porUfCompletoPorSlugMarca = new Map();
  const qtdModeloPorUf = carregarQtdPorModeloUf(
    dirMm,
    modelosSel.map((m) => m.id),
  );
  const modelosParaEstado = selecionarModelosParaEstado(modelosSel, {
    topVolume: topModelosEstadoVolume,
    topPorLuxo: topModelosEstadoPorLuxo,
  });
  const modelosParaCidade = selecionarModelosParaCidade(modelosSel, {
    topVolume: topModelosCidadeVolume,
    topPorLuxo: topModelosCidadePorLuxo,
  });
  const paresModeloEstado = selecionarParesModeloEstado(
    modelosParaEstado,
    qtdModeloPorUf,
    {
      nomesUf,
      topPorModelo: topEstadosPorModelo,
      topPorLuxo: topEstadosPorModeloLuxo,
      topPorIconico: topEstadosPorModeloIconico,
    },
  );
  /** Páginas `/modelo/<marca>/<modelo>/<uf>/` (`marcaSlug/modeloSlug/uf`). */
  const paginasModeloEstado = new Set(
    paresModeloEstado.map(
      (p) => `${p.modelo.marcaSlug}/${p.modelo.slug}/${p.uf.toLowerCase()}`,
    ),
  );
  /** Modelos com página Modelo × Estado por marca+UF (`marcaSlug/uf` → modelos). */
  /** @type {Map<string, { slug: string, nome: string, total: number }[]>} */
  const modelosEstadoPorMarcaUf = new Map();
  for (const par of paresModeloEstado) {
    const chave = `${par.modelo.marcaSlug}/${par.uf.toLowerCase()}`;
    const lista = modelosEstadoPorMarcaUf.get(chave) ?? [];
    lista.push({
      slug: par.modelo.slug,
      nome: par.modelo.nome,
      total: par.total,
    });
    modelosEstadoPorMarcaUf.set(chave, lista);
  }
  for (const lista of modelosEstadoPorMarcaUf.values()) {
    lista.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  }

  for (const marca of marcasMc) {
    const bloco = carregarBlocoMarcaCru(dirMm, marca, cacheOutras);
    const porPos = agregarCidadesDoBlocoMarca(bloco);
    porPosPorSlugMarca.set(marca.slug, porPos);
    const top = topCidadesDaMarca(porPos, {
      geoCodigos,
      municipios,
      nomesModelos: indice.modelos.nome,
      topN: topCidadesPorMarca,
    });
    topCidadesPorSlugMarca.set(marca.slug, top);
    if (slugsMarcaEstado.has(marca.slug) || slugsMarcaRegiao.has(marca.slug)) {
      const porUfMarca = agregarEstadosDaMarca(porPos, {
        geoCodigos,
        municipios,
      });
      if (slugsMarcaRegiao.has(marca.slug)) {
        porUfCompletoPorSlugMarca.set(marca.slug, porUfMarca);
      }
      if (slugsMarcaEstado.has(marca.slug)) {
        topEstadosPorSlugMarca.set(
          marca.slug,
          topEstadosDaMarca(porUfMarca, {
            nomesUf,
            nomesModelos: indice.modelos.nome,
            municipios,
            topN: topEstadosPorMarca,
            todosEstados: incluirTodosEstadosDaMarca(marca.slug),
          }),
        );
      }
    }
  }

  // Exclusivos por cidade/UF: carrega marcas do catálogo que ainda não entraram no Marca×Cidade
  const exclusivosCarrosMarcas = selecionarMarcasExclusivas(
    indice.marcas,
    MARCAS_CARROS_EXCLUSIVOS,
  );
  const exclusivosMotosMarcas = selecionarMarcasExclusivas(
    indice.marcas,
    MARCAS_MOTOS_EXCLUSIVAS,
  );
  for (const marca of [
    ...exclusivosCarrosMarcas,
    ...exclusivosMotosMarcas,
    ...marcasMr,
  ]) {
    if (porPosPorSlugMarca.has(marca.slug)) continue;
    const bloco = carregarBlocoMarcaCru(dirMm, marca, cacheOutras);
    porPosPorSlugMarca.set(marca.slug, agregarCidadesDoBlocoMarca(bloco));
  }
  // Garante agregação por cidade das marcas dos pares Modelo × Estado
  const marcasPorSlugIndice = new Map();
  for (let i = 0; i < (indice.marcas?.slug?.length ?? 0); i++) {
    marcasPorSlugIndice.set(indice.marcas.slug[i], {
      id: i,
      slug: indice.marcas.slug[i],
      nome: indice.marcas.nome[i],
      total: Number(indice.marcas.total[i]) || 0,
      arquivo: indice.marcas.arquivo[i],
    });
  }
  for (const modelo of [...modelosParaEstado, ...modelosParaCidade]) {
    if (porPosPorSlugMarca.has(modelo.marcaSlug)) continue;
    const marca = marcasPorSlugIndice.get(modelo.marcaSlug);
    if (!marca) continue;
    const bloco = carregarBlocoMarcaCru(dirMm, marca, cacheOutras);
    porPosPorSlugMarca.set(marca.slug, agregarCidadesDoBlocoMarca(bloco));
  }
  /** Agregação por UF das marcas exclusivas (carros + motos). */
  /** @type {Map<string, Map<string, { qtd: number, modelos: Map<number, number>, cidades: Map<string, number> }>>} */
  const porUfPorSlugExclusivos = new Map();
  for (const marca of [...exclusivosCarrosMarcas, ...exclusivosMotosMarcas]) {
    const porPos = porPosPorSlugMarca.get(marca.slug);
    if (!porPos) continue;
    const porUfMarca = agregarEstadosDaMarca(porPos, {
      geoCodigos,
      municipios,
    });
    porUfPorSlugExclusivos.set(marca.slug, porUfMarca);
    if (
      slugsMarcaRegiao.has(marca.slug) &&
      !porUfCompletoPorSlugMarca.has(marca.slug)
    ) {
      porUfCompletoPorSlugMarca.set(marca.slug, porUfMarca);
    }
  }
  for (const marca of marcasMr) {
    if (porUfCompletoPorSlugMarca.has(marca.slug)) continue;
    const porPos = porPosPorSlugMarca.get(marca.slug);
    if (!porPos) continue;
    porUfCompletoPorSlugMarca.set(
      marca.slug,
      agregarEstadosDaMarca(porPos, { geoCodigos, municipios }),
    );
  }
  /** Páginas `/marca/<marca>/<uf>/` geradas neste build (`marcaSlug/uf`). */
  const paginasMarcaEstado = new Set();
  /** Páginas `/marca/<marca>/<cidade>/` geradas neste build (`marcaSlug/cidadeSlug`). */
  const paginasMarcaCidade = new Set();
  /** Páginas `/marca/<marca>/regiao/<regiao>/` (`marcaSlug/regiaoSlug`). */
  const paginasMarcaRegiao = new Set();
  /** Marcas com página Marca × Região por slug de região (ordenadas por frota). */
  /** @type {Map<string, { slug: string, nome: string, total: number }[]>} */
  const marcasMrPorRegiao = new Map();
  for (const marca of marcasMr) {
    const porUfMarca = porUfCompletoPorSlugMarca.get(marca.slug);
    if (!porUfMarca) continue;
    for (const regiao of REGIOES) {
      let qtd = 0;
      for (const uf of regiao.ufs) {
        qtd += Number(porUfMarca.get(uf)?.qtd) || 0;
      }
      if (qtd <= 0) continue;
      paginasMarcaRegiao.add(`${marca.slug}/${regiao.slug}`);
      const lista = marcasMrPorRegiao.get(regiao.slug) ?? [];
      lista.push({ slug: marca.slug, nome: marca.nome, total: qtd });
      marcasMrPorRegiao.set(regiao.slug, lista);
    }
  }
  for (const lista of marcasMrPorRegiao.values()) {
    lista.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  }

  /** Marcas com página `/marca/<marca>/<cidade>/` por código IBGE. */
  /** @type {Map<string, { slug: string, nome: string }[]>} */
  const marcasMcPorCodigoCidade = new Map();
  for (const marca of marcasMc) {
    const top = topCidadesPorSlugMarca.get(marca.slug) ?? [];
    for (const c of top) {
      if (!c.codigo) continue;
      const lista = marcasMcPorCodigoCidade.get(c.codigo) ?? [];
      lista.push({ slug: marca.slug, nome: marca.nome });
      marcasMcPorCodigoCidade.set(c.codigo, lista);
    }
  }

  // Preserva slugs de /cidade/; só cria novos para municípios extras do Marca×Cidade
  const slugPorCodigo = new Map(cidadesSel.map((c) => [c.codigo, c.slug]));
  const slugsUsados = new Set(slugPorCodigo.values());
  for (const top of topCidadesPorSlugMarca.values()) {
    for (const c of top) {
      if (!c.codigo || slugPorCodigo.has(c.codigo)) continue;
      const base = slugNome(c.nome);
      if (!base) continue;
      let slug = base;
      if (slugsUsados.has(slug)) {
        slug = `${base}-${String(c.uf).toLowerCase()}`;
      }
      let n = 2;
      while (slugsUsados.has(slug)) {
        slug = `${base}-${String(c.uf).toLowerCase()}-${n}`;
        n += 1;
      }
      slugsUsados.add(slug);
      slugPorCodigo.set(c.codigo, slug);
    }
  }

  const paresModeloCidade = selecionarParesModeloCidade(
    modelosParaCidade,
    porPosPorSlugMarca,
    {
      geoCodigos,
      municipios,
      slugPorCodigo,
      topPorModelo: topCidadesPorModelo,
      topPorLuxo: topCidadesPorModeloLuxo,
      topPorIconico: topCidadesPorModeloIconico,
    },
  );
  /**
   * Páginas `/modelo/<marca>/<modelo>/<cidade>/`
   * (`marcaSlug/modeloSlug/cidadeSlug`) — nunca UF de 2 letras.
   */
  const paginasModeloCidade = new Set();
  for (const par of paresModeloCidade) {
    if (ehSlugUf(par.slug)) continue;
    const chaveUf = `${par.modelo.marcaSlug}/${par.modelo.slug}/${par.slug}`;
    if (paginasModeloEstado.has(chaveUf)) continue;
    paginasModeloCidade.add(
      `${par.modelo.marcaSlug}/${par.modelo.slug}/${par.slug}`,
    );
  }
  /** Modelos com página Modelo × Cidade por marca+cidade (`marcaSlug/cidadeSlug`). */
  /** @type {Map<string, { slug: string, nome: string, total: number }[]>} */
  const modelosCidadePorMarcaCid = new Map();
  for (const par of paresModeloCidade) {
    const chavePag = `${par.modelo.marcaSlug}/${par.modelo.slug}/${par.slug}`;
    if (!paginasModeloCidade.has(chavePag)) continue;
    const chave = `${par.modelo.marcaSlug}/${par.slug}`;
    const lista = modelosCidadePorMarcaCid.get(chave) ?? [];
    lista.push({
      slug: par.modelo.slug,
      nome: par.modelo.nome,
      total: par.total,
    });
    modelosCidadePorMarcaCid.set(chave, lista);
  }
  for (const lista of modelosCidadePorMarcaCid.values()) {
    lista.sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
  }
  /** Cidades com página Modelo × Cidade por modelo (`marcaSlug/modeloSlug`). */
  /** @type {Map<string, { slug: string, nome: string, uf: string, total: number, codigo: string }[]>} */
  const cidadesPorModeloSlug = new Map();
  for (const par of paresModeloCidade) {
    const chavePag = `${par.modelo.marcaSlug}/${par.modelo.slug}/${par.slug}`;
    if (!paginasModeloCidade.has(chavePag)) continue;
    const chave = `${par.modelo.marcaSlug}/${par.modelo.slug}`;
    const lista = cidadesPorModeloSlug.get(chave) ?? [];
    lista.push({
      slug: par.slug,
      nome: par.nome,
      uf: par.uf,
      total: par.total,
      codigo: par.codigo,
    });
    cidadesPorModeloSlug.set(chave, lista);
  }
  for (const lista of cidadesPorModeloSlug.values()) {
    lista.sort(
      (a, b) =>
        b.total - a.total ||
        a.slug.localeCompare(b.slug) ||
        a.codigo.localeCompare(b.codigo),
    );
  }

  /** Códigos IBGE com página `/cidade/<slug>/` neste build. */
  const codigosComPaginaCidade = new Set(cidadesSel.map((c) => c.codigo));
  /** Top cidades com carros exclusivos (páginas `/exclusivos/carros/<slug>/`). */
  const topExcCarrosCid = topCidadesExclusivos({
    marcas: exclusivosCarrosMarcas,
    porPosPorSlug: porPosPorSlugMarca,
    geoCodigos,
    municipios,
    slugPorCodigo,
    codigosComPaginaCidade,
    topN: TOP_CIDADES_EXCLUSIVOS,
  });
  /** Top cidades com motos exclusivas (páginas `/exclusivos/motos/<slug>/`). */
  const topExcMotosCid = topCidadesExclusivos({
    marcas: exclusivosMotosMarcas,
    porPosPorSlug: porPosPorSlugMarca,
    geoCodigos,
    municipios,
    slugPorCodigo,
    codigosComPaginaCidade,
    topN: TOP_CIDADES_EXCLUSIVOS,
  });
  const setExcCarrosCid = new Set(topExcCarrosCid.map((c) => c.codigo));
  const setExcMotosCid = new Set(topExcMotosCid.map((c) => c.codigo));

  const urls = [{ loc: `${URL_BASE}/`, priority: "1.0" }];
  const locsVistos = new Set([`${URL_BASE}/`]);
  function pushUrl(loc, priority) {
    if (locsVistos.has(loc)) return;
    locsVistos.add(loc);
    urls.push({ loc, priority });
  }
  let nEstados = 0;
  let nRegioes = 0;
  let nCidades = 0;
  let nMarcas = 0;
  let nModelos = 0;
  let nModeloEstados = 0;
  let nModeloCidades = 0;
  let nMarcaCidades = 0;
  let nMarcaEstados = 0;
  let nMarcaRegioes = 0;
  let nExclusivosCarrosUf = 0;
  let nExclusivosMotosUf = 0;
  let nExclusivosCarrosCid = 0;
  let nExclusivosMotosCid = 0;
  let nExclusivosCarrosRegiao = 0;
  let nExclusivosMotosRegiao = 0;

  // ——— Brasil ———
  {
    const composicao = composicaoTipos(somaNacional, colunas, rotulosPorColuna);
    const topEstados = [...porUf.values()]
      .sort((a, b) => b.total - a.total)
      .slice(0, TOP_DESTAQUES)
      .map((e) => ({ rotulo: `${e.nome} (${e.uf})`, total: e.total }));
    const destaques = [
      ...composicao.map((c) => ({ rotulo: c.rotulo, total: c.total })),
      ...topEstados,
    ].slice(0, TOP_DESTAQUES);

    const totalFmt = formatarNumero(totalNacional);
    const h1 = "Quantos carros tem no Brasil?";
    const lead = `Frota oficial de veículos registrados no Brasil em ${competenciaRotulo}, segundo dados abertos da SENATRAN.`;
    const descricao = `Há ${totalFmt} veículos registrados no Brasil (${competenciaRotulo}, SENATRAN). Veja a composição da frota e abra o painel interativo do Quantos Carros.`;
    const canonical = `${URL_BASE}/brasil/`;
    const faq = [
      {
        pergunta: "Quantos carros tem no Brasil?",
        resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos registrados no Brasil.`,
      },
      {
        pergunta: "De onde vêm esses números?",
        resposta:
          "Os totais vêm dos dados abertos de frota por município e tipo publicados pela SENATRAN (Secretaria Nacional de Trânsito).",
      },
      {
        pergunta: "Posso explorar o mapa interativo?",
        resposta:
          "Sim. Use o botão Abrir painel interativo completo para ver municípios, estados, marcas e rankings no Quantos Carros.",
      },
    ];

    const linksEstados = [...porUf.values()]
      .sort(
        (a, b) =>
          a.nome.localeCompare(b.nome, "pt-BR") || a.uf.localeCompare(b.uf),
      )
      .map((e) => ({
        href: `../estado/${e.uf.toLowerCase()}/`,
        rotulo: `${e.nome} (${e.uf})`,
      }));
    const linksCidades = [...cidadesSel]
      .sort((a, b) => b.total - a.total || a.codigo.localeCompare(b.codigo))
      .slice(0, Math.max(TOP_RANKINGS * 2, TOP_DESTAQUES))
      .map((c) => ({
        href: `../cidade/${c.slug}/`,
        rotulo: `${c.nome} (${c.uf})`,
      }));

    const secoesExtraBrasil = [
      {
        titulo: "Regiões do Brasil",
        links: REGIOES.map((r) => ({
          href: `../regiao/${r.slug}/`,
          rotulo: `Região ${r.nome}`,
        })),
      },
      {
        titulo: "Estados do Brasil",
        links: linksEstados,
      },
      {
        titulo: "Principais municípios",
        links: linksCidades,
      },
      {
        titulo: "Exclusivos, rankings e comparativos",
        links: [
          {
            href: "../exclusivos/carros/",
            rotulo: "Carros exclusivos no Brasil",
          },
          {
            href: "../exclusivos/motos/",
            rotulo: "Motos exclusivas no Brasil",
          },
          {
            href: "../rankings/",
            rotulo: "Rankings de cidades e estados",
          },
          { href: "../comparar/", rotulo: "Comparar frotas" },
        ],
      },
      {
        titulo: "Distribuição da frota nacional",
        links: linksBrasilTematicos("hub"),
      },
      {
        titulo: "Marcas, modelos e pesquisa",
        links: linksDiretoriosSeoTopoFunil(1),
      },
    ];
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo: `${h1} – ${NOME_SITE}`,
      descricao,
      canonical,
      h1,
      lead,
      total: totalNacional,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../#/brasil",
      destaquesTitulo: "Destaques da frota nacional",
      destaques,
      breadcrumb: [breadcrumbInicio(), { nome: "Brasil", url: canonical }],
      secoesExtra: secoesExtraBrasil,
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../#/pesquisa", rotulo: "Pesquisa avançada" },
          { href: "../#/ranking/estados", rotulo: "Ranking de estados" },
          { href: "../#/ranking", rotulo: "Marcas e modelos" },
          { href: "../estado/sp/", rotulo: "São Paulo (estado)" },
          ...linksBrasilTematicos("hub"),
          {
            href: "../#/brasil/historico",
            rotulo: "Evolução histórica no mapa",
          },
          ...linksDiretoriosSeoTopoFunil(1),
          ...linksPaginasSeoAltaIntencao(1),
          { href: "../mapa-do-site/", rotulo: "Mapa do site" },
        ],
        linksDeSecoesExtra(secoesExtraBrasil),
      ),
      faq,
      datasetNome: `Frota de veículos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "brasil/index.html"), html);
    pushUrl(canonical, "0.9");
  }

  // ——— Páginas temáticas /brasil/{combustivel|cores|ano-fabricacao|tipos-de-veiculos|historico}/ ———
  let nBrasilTematicas = 0;
  {
    const brasilDim = dimNacional?.brasil ?? {};
    const dimsMeta = dimMeta?.dimensoes ?? {};
    const itensCombustivel = itensDimDensa(
      brasilDim.combustivel,
      dimsMeta.combustivel?.categorias ?? [],
    );
    const itensCores = itensDimDensa(
      brasilDim.cor,
      dimsMeta.cor?.categorias ?? [],
    );
    const itensAnos = itensAnoFabricacao(brasilDim.ano_fabricacao);
    const itensTipos = composicaoTipos(
      somaNacional,
      colunas,
      rotulosPorColuna,
      colunas.length,
    );
    const linksIrmaos = (slugAtual) =>
      linksBrasilTematicos("irmao").filter(
        (l) => !l.href.includes(`${slugAtual}/`),
      );

    // /brasil/combustivel/
    {
      const lider = itensCombustivel[0];
      const qFlex = qtdSlugDim(itensCombustivel, "alcool-gasolina");
      const qGasolina = qtdSlugDim(itensCombustivel, "gasolina");
      const qDiesel = qtdSlugDim(itensCombustivel, "diesel");
      const qEletricos = somaSlugsDim(itensCombustivel, [
        "eletrico",
        "eletrico-fonte-externa",
        "eletrico-fonte-interna",
      ]);
      const qHibridos = somaSlugsDim(itensCombustivel, [
        "gasolina-eletrico",
        "gasolina-alcool-eletrico",
        "hibrido",
        "hibrido-plug-in",
        "diesel-eletrico",
        "etanol-eletrico",
        "hibrido-gas-natural-veicular",
      ]);
      const h1 =
        "Quantos carros elétricos, híbridos, flex e a gasolina existem no Brasil";
      const lead = `Distribuição oficial da frota nacional por combustível em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN.`;
      const descricao = lider
        ? `Frota por combustível no Brasil (${competenciaRotulo}, SENATRAN): ${lider.rotulo} lidera com ${formatarNumero(lider.total)}. Elétricos, híbridos, flex, gasolina e diesel com números oficiais.`
        : `Distribuição oficial da frota por combustível no Brasil (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/brasil/combustivel/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta:
            "Quantos carros elétricos, híbridos, flex e a gasolina existem no Brasil?",
          resposta: `Segundo a SENATRAN (${competenciaRotulo}): flex (álcool/gasolina) ${formatarNumero(qFlex)}; gasolina ${formatarNumero(qGasolina)}; diesel ${formatarNumero(qDiesel)}; elétricos (categorias elétricas oficiais) ${formatarNumero(qEletricos)}; híbridos (categorias híbridas oficiais) ${formatarNumero(qHibridos)}. Totais com base nos registros oficiais de combustíveis da SENATRAN.`,
        },
        {
          pergunta: "Qual o combustível mais comum na frota brasileira?",
          resposta: lider
            ? `${lider.rotulo} lidera com ${formatarNumero(lider.total)} veículos registrados (${competenciaRotulo}, SENATRAN).`
            : "Consulte a tabela oficial de combustível no Quantos Carros.",
        },
        {
          pergunta: "De onde vêm esses números?",
          resposta:
            "Da dimensão de combustível dos dados abertos do SENATRAN (categorias oficiais da base).",
        },
      ];
      const secoesExtraCombustivel = [
        {
          titulo: "Outras distribuições nacionais",
          links: [
            { href: "../", rotulo: "Frota nacional" },
            ...linksIrmaos("combustivel"),
            { href: "../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
        },
        {
          titulo: "Rankings relacionados",
          links: [
            {
              href: "../../rankings/estados-proporcao-eletricos/",
              rotulo: "Estados: proporção de elétricos e híbridos",
            },
            {
              href: "../../rankings/cidades-proporcao-eletricos/",
              rotulo: "Cidades: proporção de elétricos e híbridos",
            },
            {
              href: "../../rankings/estados-proporcao-diesel/",
              rotulo: "Estados: proporção de veículos a diesel",
            },
            {
              href: "../../rankings/estados-proporcao-flex/",
              rotulo: "Estados: proporção de veículos flex",
            },
            {
              href: "../../rankings/estados-proporcao-gasolina/",
              rotulo: "Estados: proporção de veículos a gasolina",
            },
            {
              href: "../../rankings/cidades-proporcao-gasolina/",
              rotulo: "Cidades: proporção de veículos a gasolina",
            },
            {
              href: "../../rankings/cidades-proporcao-flex/",
              rotulo: "Cidades: proporção de veículos flex",
            },
            {
              href: "../../rankings/cidades-proporcao-diesel/",
              rotulo: "Cidades: proporção de veículos a diesel",
            },
            {
              href: "../../rankings/estados-veiculos-eletricos/",
              rotulo: "Estados com maior participação de elétricos",
            },
            {
              href: "../../rankings/cidades-veiculos-eletricos/",
              rotulo: "Cidades com maior participação de elétricos",
            },
          ],
        },
        {
          titulo: "Frota por combustível nas regiões",
          links: REGIOES.map((r) => ({
            href: `../../regiao/${r.slug}/combustivel/`,
            rotulo: `Região ${r.nome}`,
          })),
        },
        {
          titulo: "Frota por combustível nos estados",
          links: [...porUf.values()]
            .sort(
              (a, b) => b.total - a.total || a.uf.localeCompare(b.uf, "pt-BR"),
            )
            .map((e) => ({
              href: `../../estado/${e.uf.toLowerCase()}/combustivel/`,
              rotulo: `${e.nome} (${e.uf})`,
            })),
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 2,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: totalNacional,
        kpiLider: lider
          ? { rotulo: `${lider.rotulo} — líder no Brasil`, total: lider.total }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: "../../#/brasil/combustivel",
        destaquesTitulo: "Frota nacional por combustível",
        destaques: itensCombustivel.map((c) => ({
          rotulo: c.rotulo,
          total: c.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome: "Combustível", url: canonical },
        ],
        secoesExtra: secoesExtraCombustivel,
        links: linksRodapeSemDuplicarSecao(
          [
            {
              href: "../../#/brasil/combustivel",
              rotulo: "Abrir painel interativo",
            },
            ...REGIOES.map((r) => ({
              href: `../../regiao/${r.slug}/combustivel/`,
              rotulo: `Combustível no ${r.nome}`,
            })),
          ],
          linksDeSecoesExtra(secoesExtraCombustivel),
        ),
        faq,
        datasetNome: `Frota por combustível no Brasil (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(join(dirDist, "brasil/combustivel/index.html"), html);
      pushUrl(canonical, "0.85");
      nBrasilTematicas += 1;
    }

    // /brasil/cores/
    {
      const lider = itensCores[0];
      const h1 = "Qual a cor de carro mais comum no Brasil";
      const lead = `Distribuição oficial da frota nacional por cor em ${competenciaRotulo}, com base nos dados oficiais de cores da SENATRAN.`;
      const descricao = lider
        ? `Cor de carro mais comum no Brasil (${competenciaRotulo}, SENATRAN): ${lider.rotulo} com ${formatarNumero(lider.total)} veículos.`
        : `Distribuição oficial das cores da frota no Brasil (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/brasil/cores/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: "Qual a cor de carro mais comum no Brasil?",
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}), a cor mais registrada é ${lider.rotulo}, com ${formatarNumero(lider.total)} veículos.`
            : "Consulte a distribuição oficial de cores no Quantos Carros.",
        },
        {
          pergunta: "Quais são as cores seguintes no ranking?",
          resposta:
            itensCores.length >= 3
              ? `Após ${itensCores[0].rotulo}, vêm ${itensCores[1].rotulo} (${formatarNumero(itensCores[1].total)}) e ${itensCores[2].rotulo} (${formatarNumero(itensCores[2].total)}).`
              : "A tabela desta página lista todas as cores oficiais com frota positiva.",
        },
        {
          pergunta: "De onde vêm esses números?",
          resposta:
            "Da dimensão de cor dos dados abertos do SENATRAN (categorias oficiais da base).",
        },
      ];
      const secoesExtraCores = [
        {
          titulo: "Outras distribuições nacionais",
          links: [
            { href: "../", rotulo: "Frota nacional" },
            ...linksIrmaos("cores"),
            { href: "../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
        },
        {
          titulo: "Frota por cor nas regiões",
          links: REGIOES.map((r) => ({
            href: `../../regiao/${r.slug}/cores/`,
            rotulo: `Região ${r.nome}`,
          })),
        },
        {
          titulo: "Frota por cor nos estados",
          links: [...porUf.values()]
            .sort(
              (a, b) => b.total - a.total || a.uf.localeCompare(b.uf, "pt-BR"),
            )
            .map((e) => ({
              href: `../../estado/${e.uf.toLowerCase()}/cores/`,
              rotulo: `${e.nome} (${e.uf})`,
            })),
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 2,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: totalNacional,
        kpiLider: lider
          ? { rotulo: `${lider.rotulo} — líder no Brasil`, total: lider.total }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: "../../#/brasil/cores",
        destaquesTitulo: "Frota nacional por cor",
        destaques: itensCores.map((c) => ({
          rotulo: c.rotulo,
          total: c.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome: "Cores", url: canonical },
        ],
        secoesExtra: secoesExtraCores,
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../../#/brasil/cores", rotulo: "Abrir painel interativo" },
            ...REGIOES.map((r) => ({
              href: `../../regiao/${r.slug}/cores/`,
              rotulo: `Cores no ${r.nome}`,
            })),
          ],
          linksDeSecoesExtra(secoesExtraCores),
        ),
        faq,
        datasetNome: `Frota por cor no Brasil (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(join(dirDist, "brasil/cores/index.html"), html);
      pushUrl(canonical, "0.85");
      nBrasilTematicas += 1;
    }

    // /brasil/ano-fabricacao/
    {
      const comAno = itensAnos.filter((a) => a.ano > 0);
      const lider = [...comAno].sort(
        (a, b) => b.total - a.total || b.ano - a.ano,
      )[0];
      const maisRecente = comAno[0];
      const semAno = itensAnos.find((a) => a.ano === 0);
      const h1 =
        "Qual a idade da frota de veículos no Brasil (por ano de fabricação)";
      const lead = `Distribuição oficial da frota nacional por ano de fabricação em ${competenciaRotulo}, com base nos dados oficiais de ano de fabricação da SENATRAN.`;
      const descricao = lider
        ? `Idade da frota no Brasil por ano de fabricação (${competenciaRotulo}, SENATRAN): o ano ${lider.rotulo} concentra ${formatarNumero(lider.total)} veículos.`
        : `Distribuição oficial por ano de fabricação no Brasil (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/brasil/ano-fabricacao/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: "Qual a idade da frota de veículos no Brasil?",
          resposta: lider
            ? `Pelos anos de fabricação SENATRAN (${competenciaRotulo}), o ano com mais veículos é ${lider.rotulo} (${formatarNumero(lider.total)})${
                maisRecente
                  ? `; o ano mais recente com registros é ${maisRecente.rotulo} (${formatarNumero(maisRecente.total)})`
                  : ""
              }.`
            : "Consulte a tabela oficial de ano de fabricação no Quantos Carros.",
        },
        {
          pergunta: "O que significa “Sem ano informado”?",
          resposta: semAno
            ? `Há ${formatarNumero(semAno.total)} veículos sem ano de fabricação válido nos dados SENATRAN (ano 0 na sequência oficial).`
            : "Quando existe, o ano 0 na sequência oficial agrupa veículos sem ano informado ou inválido.",
        },
        {
          pergunta: "De onde vêm esses números?",
          resposta:
            "Dados oficiais de ano de fabricação publicados pela SENATRAN.",
        },
      ];
      const secoesExtraAnoFab = [
        {
          titulo: "Outras distribuições nacionais",
          links: [
            { href: "../", rotulo: "Frota nacional" },
            ...linksIrmaos("ano-fabricacao"),
            { href: "../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
        },
        {
          titulo: "Rankings relacionados",
          links: [
            {
              href: "../../rankings/estados-frota-mais-nova/",
              rotulo: "Estados com a frota mais nova",
            },
            {
              href: "../../rankings/estados-frota-mais-antiga/",
              rotulo: "Estados com a frota mais antiga",
            },
            {
              href: "../../rankings/cidades-frota-mais-nova/",
              rotulo: "Cidades com a frota mais nova",
            },
            {
              href: "../../rankings/cidades-frota-mais-antiga/",
              rotulo: "Cidades com a frota mais antiga",
            },
            {
              href: "../../rankings/",
              rotulo: "Hub de rankings",
            },
          ],
        },
        {
          titulo: "Frota por ano de fabricação nas regiões",
          links: REGIOES.map((r) => ({
            href: `../../regiao/${r.slug}/ano-fabricacao/`,
            rotulo: `Região ${r.nome}`,
          })),
        },
        {
          titulo: "Frota por ano de fabricação nos estados",
          links: [...porUf.values()]
            .sort(
              (a, b) => b.total - a.total || a.uf.localeCompare(b.uf, "pt-BR"),
            )
            .map((e) => ({
              href: `../../estado/${e.uf.toLowerCase()}/ano-fabricacao/`,
              rotulo: `${e.nome} (${e.uf})`,
            })),
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 2,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: totalNacional,
        kpiLider: lider
          ? {
              rotulo: `Ano ${lider.rotulo} — líder no Brasil`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: "../../#/brasil/ano-fabricacao",
        destaquesTitulo: "Frota nacional por ano de fabricação",
        destaques: itensAnos.map((a) => ({
          rotulo: a.rotulo,
          total: a.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome: "Ano de fabricação", url: canonical },
        ],
        secoesExtra: secoesExtraAnoFab,
        links: linksRodapeSemDuplicarSecao(
          [
            {
              href: "../../#/brasil/ano-fabricacao",
              rotulo: "Abrir painel interativo",
            },
            ...REGIOES.map((r) => ({
              href: `../../regiao/${r.slug}/ano-fabricacao/`,
              rotulo: `Ano de fabricação no ${r.nome}`,
            })),
          ],
          linksDeSecoesExtra(secoesExtraAnoFab),
        ),
        faq,
        datasetNome: `Frota por ano de fabricação no Brasil (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(join(dirDist, "brasil/ano-fabricacao/index.html"), html);
      pushUrl(canonical, "0.85");
      nBrasilTematicas += 1;
    }

    // /brasil/tipos-de-veiculos/
    {
      const lider = itensTipos[0];
      const qAuto =
        itensTipos.find((t) => t.coluna === "AUTOMOVEL")?.total ?? 0;
      const qMoto =
        itensTipos.find((t) => t.coluna === "MOTOCICLETA")?.total ?? 0;
      const qCam = itensTipos.find((t) => t.coluna === "CAMINHAO")?.total ?? 0;
      const h1 =
        "Frota do Brasil por tipo de veículo (automóveis, motos, caminhões e mais)";
      const lead = `Composição oficial da frota nacional por tipo de veículo em ${competenciaRotulo}, segundo a SENATRAN (frota por município e tipo, com rótulos oficiais).`;
      const descricao = lider
        ? `Frota do Brasil por tipo (${competenciaRotulo}, SENATRAN): ${lider.rotulo} lidera com ${formatarNumero(lider.total)}. Automóveis, motos, caminhões e demais tipos oficiais.`
        : `Frota do Brasil por tipo de veículo (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/brasil/tipos-de-veiculos/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: "Como se divide a frota do Brasil por tipo de veículo?",
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}): automóveis ${formatarNumero(qAuto)}; motocicletas ${formatarNumero(qMoto)}; caminhões ${formatarNumero(qCam)}. O tipo com maior frota é ${lider.rotulo} (${formatarNumero(lider.total)}).`
            : "Consulte a composição oficial por tipo no Quantos Carros.",
        },
        {
          pergunta: "A página usa a frota total ou só automóveis?",
          resposta:
            "Lista todos os tipos oficiais da SENATRAN com quantidade positiva (exceto a coluna TOTAL), com rótulos oficiais.",
        },
        {
          pergunta: "De onde vêm esses números?",
          resposta:
            "Da agregação nacional da frota por município e tipo nos dados abertos do SENATRAN, com rótulos oficiais.",
        },
      ];
      const secoesExtraTipos = [
        {
          titulo: "Outras distribuições nacionais",
          links: [
            { href: "../", rotulo: "Frota nacional" },
            ...linksIrmaos("tipos-de-veiculos"),
            { href: "../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
        },
        {
          titulo: "Frota por tipo de veículo nas regiões",
          links: REGIOES.map((r) => ({
            href: `../../regiao/${r.slug}/tipos-de-veiculos/`,
            rotulo: `Região ${r.nome}`,
          })),
        },
        {
          titulo: "Frota por tipo de veículo nos estados",
          links: [...porUf.values()]
            .sort(
              (a, b) => b.total - a.total || a.uf.localeCompare(b.uf, "pt-BR"),
            )
            .map((e) => ({
              href: `../../estado/${e.uf.toLowerCase()}/tipos-de-veiculos/`,
              rotulo: `${e.nome} (${e.uf})`,
            })),
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 2,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: totalNacional,
        kpiLider: lider
          ? { rotulo: `${lider.rotulo} — líder no Brasil`, total: lider.total }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: "../../#/brasil/tipos-de-veiculos",
        destaquesTitulo: "Frota nacional por tipo de veículo",
        destaques: itensTipos.map((t) => ({
          rotulo: t.rotulo,
          total: t.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome: "Tipos de veículo", url: canonical },
        ],
        secoesExtra: secoesExtraTipos,
        links: linksRodapeSemDuplicarSecao(
          [
            {
              href: "../../#/brasil/tipos-de-veiculos",
              rotulo: "Abrir painel interativo",
            },
            ...REGIOES.map((r) => ({
              href: `../../regiao/${r.slug}/tipos-de-veiculos/`,
              rotulo: `Tipos de veículo no ${r.nome}`,
            })),
          ],
          linksDeSecoesExtra(secoesExtraTipos),
        ),
        faq,
        datasetNome: `Frota por tipo de veículo no Brasil (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, "brasil/tipos-de-veiculos/index.html"),
        html,
      );
      pushUrl(canonical, "0.85");
      nBrasilTematicas += 1;
    }

    // /brasil/historico/
    {
      const mesesHist = Array.isArray(historicoNacional?.meses)
        ? historicoNacional.meses
        : [];
      const serieBr = historicoNacional?.series?.BR?.TOTAL;
      if (!Array.isArray(serieBr) || serieBr.length === 0) {
        throw new Error(
          "historico/nacional.json sem series.BR.TOTAL (série oficial SENATRAN)",
        );
      }
      if (mesesHist.length !== serieBr.length) {
        throw new Error(
          `historico/nacional.json: meses (${mesesHist.length}) ≠ BR.TOTAL (${serieBr.length})`,
        );
      }
      const marcos = marcosHistorico(mesesHist, serieBr);
      if (marcos.length < 2) {
        throw new Error(
          "historico/nacional.json sem marcos anuais suficientes para /brasil/historico/",
        );
      }
      const primeiro = marcos[0];
      const ultimo = marcos[marcos.length - 1];
      // Variação só entre extremos reais da série (sem interpolar).
      const varSerie = variacaoHistorico(primeiro.total, ultimo.total);
      if (!varSerie) {
        throw new Error(
          "Não foi possível calcular a variação real da série BR.TOTAL",
        );
      }
      const totalIniFmt = formatarNumero(primeiro.total);
      const totalFimFmt = formatarNumero(ultimo.total);
      const varAbsFmt = formatarNumero(Math.abs(varSerie.absoluta));
      const varPctFmt = formatarParticipacao(Math.abs(varSerie.percentual));
      const verbo =
        varSerie.absoluta > 0
          ? "cresceu"
          : varSerie.absoluta < 0
            ? "diminuiu"
            : "permaneceu estável em";
      const trechoVar =
        varSerie.absoluta === 0
          ? `${verbo} ${totalFimFmt}`
          : `${verbo} ${varAbsFmt} veículos (${varSerie.absoluta > 0 ? "+" : "−"}${varPctFmt}%)`;
      const h1 = "Evolução da frota de veículos no Brasil";
      const lead = `Histórico oficial da frota brasileira de ${primeiro.rotulo} a ${ultimo.rotulo}, segundo a série histórica mensal do SENATRAN. De ${totalIniFmt} a ${totalFimFmt} veículos — a frota ${trechoVar}.`;
      const descricao = `Histórico de carros no Brasil: evolução da frota de ${totalIniFmt} (${primeiro.rotulo}) a ${totalFimFmt} (${ultimo.rotulo}). Crescimento da frota brasileira de ${varPctFmt}% com dados oficiais SENATRAN — sem interpolar meses.`;
      const canonical = `${URL_BASE}/brasil/historico/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: "Como evoluiu a frota de veículos no Brasil?",
          resposta: `Segundo a série oficial SENATRAN, a frota nacional passou de ${totalIniFmt} veículos em ${primeiro.rotulo} para ${totalFimFmt} em ${ultimo.rotulo} (soma dos municípios na série histórica mensal).`,
        },
        {
          pergunta: "Qual o crescimento da frota brasileira no período?",
          resposta: `No intervalo coberto pela série (${primeiro.rotulo} a ${ultimo.rotulo}), a frota ${trechoVar}. Os totais são os valores publicados em cada recorte.`,
        },
        {
          pergunta: "De onde vêm esses números do histórico?",
          resposta:
            "Dos dados abertos mensais do SENATRAN. Cada marco é um mês realmente disponível na série; veículos sem município informado ficam de fora desses totais.",
        },
      ];
      const secoesExtraHistoricoBr = [
        {
          titulo: "Outras distribuições nacionais",
          links: [
            { href: "../", rotulo: "Frota nacional" },
            ...linksIrmaos("historico"),
            { href: "../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
        },
        {
          titulo: "Histórico da frota nas regiões",
          links: REGIOES.map((r) => ({
            href: `../../regiao/${r.slug}/historico/`,
            rotulo: `Histórico no ${r.nome}`,
          })),
        },
        {
          titulo: "Evolução no mapa interativo",
          links: [
            {
              href: "../../#/brasil/historico",
              rotulo: "Ver evolução interativa",
            },
          ],
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 2,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: ultimo.total,
        kpiLider: {
          rotulo: `Frota no início da série (${primeiro.rotulo})`,
          total: primeiro.total,
        },
        competenciaRotulo: ultimo.rotulo,
        fonteNome,
        fonteUrl,
        ctaHref: "../../#/brasil/historico",
        destaquesTitulo: "Evolução anual da frota (marcos oficiais SENATRAN)",
        destaques: marcos.map((m) => ({
          rotulo: m.rotulo,
          total: m.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome: "Histórico", url: canonical },
        ],
        secoesExtra: secoesExtraHistoricoBr,
        links: linksRodapeSemDuplicarSecao(
          [
            {
              href: "../../#/brasil/historico",
              rotulo: "Ver evolução interativa",
            },
            ...REGIOES.map((r) => ({
              href: `../../regiao/${r.slug}/historico/`,
              rotulo: `Histórico no ${r.nome}`,
            })),
          ],
          linksDeSecoesExtra(secoesExtraHistoricoBr),
        ),
        faq,
        datasetNome: `Evolução da frota de veículos no Brasil (${primeiro.mes} a ${ultimo.mes})`,
        datasetDescricao: descricao,
        temporalCoverage: `${primeiro.mes}/${ultimo.mes}`,
      });
      escreverArquivo(join(dirDist, "brasil/historico/index.html"), html);
      pushUrl(canonical, "0.85");
      nBrasilTematicas += 1;
    }
  }

  // ——— Estados ———
  for (const agg of porUf.values()) {
    const uf = agg.uf.toLowerCase();
    const nome = agg.nome;
    const composicao = composicaoTipos(agg.vetor, colunas, rotulosPorColuna);
    const topCid = [...agg.cidades]
      .sort((a, b) => b.total - a.total)
      .slice(0, TOP_DESTAQUES)
      .map((c) => ({ rotulo: c.nome, total: c.total }));
    const destaques = [
      ...topCid,
      ...composicao.map((c) => ({ rotulo: c.rotulo, total: c.total })),
    ].slice(0, TOP_DESTAQUES);
    const totalFmt = formatarNumero(agg.total);
    const h1 = `Quantos carros tem em ${nome}?`;
    const lead = `Frota oficial de veículos registrados em ${nome} (${agg.uf}) em ${competenciaRotulo}, segundo a SENATRAN.`;
    const descricao = `Há ${totalFmt} veículos registrados em ${nome} (${agg.uf}) em ${competenciaRotulo} (SENATRAN). Composição, municípios e painel interativo no Quantos Carros.`;
    const canonical = `${URL_BASE}/estado/${uf}/`;
    const faq = [
      {
        pergunta: `Quantos carros tem em ${nome}?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos registrados em ${nome} (${agg.uf}).`,
      },
      {
        pergunta: `Qual a participação de ${nome} na frota nacional?`,
        resposta: `Com ${totalFmt} veículos, ${nome} integra a frota nacional de ${formatarNumero(totalNacional)} veículos no mesmo período.`,
      },
      {
        pergunta: "Onde ver o detalhe por município?",
        resposta:
          "Abra o painel interativo completo para explorar o mapa, rankings e fichas municipais com os mesmos dados oficiais.",
      },
    ];
    const marcasNoEstado = [];
    for (const [slugMarca, estadosMarca] of topEstadosPorSlugMarca) {
      const hit = estadosMarca.find((e) => e.uf === agg.uf);
      if (!hit) continue;
      const metaMarca = marcaEstadoPorSlug.get(slugMarca);
      if (!metaMarca) continue;
      marcasNoEstado.push({
        slug: slugMarca,
        nome: metaMarca.nome,
        qtd: hit.qtd,
        luxo: incluirTodosEstadosDaMarca(slugMarca),
      });
    }
    marcasNoEstado.sort(
      (a, b) =>
        Number(b.luxo) - Number(a.luxo) ||
        b.qtd - a.qtd ||
        a.slug.localeCompare(b.slug),
    );
    const linksMarcasEstado = marcasNoEstado
      .slice(0, TOP_DESTAQUES)
      .map((m) => ({
        href: `../../marca/${m.slug}/${uf}/`,
        rotulo: m.luxo ? `${m.nome} em ${nome}` : `Frota ${m.nome} em ${nome}`,
      }));
    // Só municípios com página `/cidade/<slug>/` gerada neste build
    const linksCidadesEstado = cidadesSel
      .filter((c) => c.uf === agg.uf)
      .sort((a, b) => b.total - a.total || a.codigo.localeCompare(b.codigo))
      .slice(0, TOP_DESTAQUES)
      .map((c) => ({
        href: `../../cidade/${c.slug}/`,
        rotulo: c.nome,
      }));
    const regiaoDoEstado = REGIOES.find((r) => r.ufs.includes(agg.uf));
    const secoesEstado = [];
    if (linksMarcasEstado.length > 0) {
      secoesEstado.push({
        titulo: marcasNoEstado.some((m) => m.luxo)
          ? `Marcas em destaque e de luxo em ${nome}`
          : `Marcas em destaque em ${nome}`,
        links: linksMarcasEstado,
      });
    }
    if (linksCidadesEstado.length > 0) {
      secoesEstado.push({
        titulo: `Principais municípios em ${nome}`,
        links: linksCidadesEstado,
      });
    }

    const html = montarHtmlPagina({
      profundidade: 2,
      titulo: `${h1} – ${NOME_SITE}`,
      descricao,
      canonical,
      h1,
      lead,
      total: agg.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: `../../#/estado/${uf}`,
      destaquesTitulo: `Destaques em ${nome}`,
      destaques,
      secoesExtra: secoesEstado,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Brasil", url: `${URL_BASE}/brasil/` },
        { nome, url: canonical },
      ],
      links: [
        { href: "../../brasil/", rotulo: "Brasil" },
        ...(regiaoDoEstado
          ? [
              {
                href: `../../regiao/${regiaoDoEstado.slug}/`,
                rotulo: `Região ${regiaoDoEstado.nome}`,
              },
            ]
          : []),
        {
          href: "marcas/",
          rotulo: "Marcas mais registradas",
        },
        {
          href: "modelos/",
          rotulo: "Modelos mais registrados",
        },
        {
          href: "combustivel/",
          rotulo: "Frota por combustível",
        },
        {
          href: "cores/",
          rotulo: "Frota por cor",
        },
        {
          href: "ano-fabricacao/",
          rotulo: "Frota por ano de fabricação",
        },
        {
          href: "tipos-de-veiculos/",
          rotulo: "Frota por tipo de veículo",
        },
        {
          href: "historico/",
          rotulo: "Evolução histórica da frota",
        },
        {
          href: `../../exclusivos/carros/${uf}/`,
          rotulo: "Carros exclusivos",
        },
        {
          href: `../../exclusivos/motos/${uf}/`,
          rotulo: "Motos exclusivas",
        },
        { href: "../../#/ranking/estados", rotulo: "Ranking de estados" },
        { href: "../../#/pesquisa", rotulo: "Pesquisa" },
        { href: "../../rankings/", rotulo: "Rankings" },
        { href: "../../comparar/", rotulo: "Comparar frotas" },
      ],
      faq,
      datasetNome: `Frota de veículos em ${nome} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, `estado/${uf}/index.html`), html);
    pushUrl(canonical, "0.8");
    nEstados += 1;
  }

  // ——— Estados × combustível (27 UFs; d_combustivel / dim/nacional.ufs ≡ dim/uf) ———
  let nEstadoCombustivel = 0;
  {
    const dimsMeta = dimMeta?.dimensoes ?? {};
    const catsCombustivel = dimsMeta.combustivel?.categorias ?? [];
    const ufsDim = dimNacional?.ufs ?? {};
    for (const agg of porUf.values()) {
      const uf = agg.uf.toLowerCase();
      const nome = agg.nome;
      const dimUf = ufsDim[agg.uf];
      if (!dimUf?.combustivel) {
        throw new Error(
          `dim/nacional.json sem combustível (d_combustivel) para UF ${agg.uf}`,
        );
      }
      const itensCombustivel = itensDimDensa(
        dimUf.combustivel,
        catsCombustivel,
      );
      if (!itensCombustivel.length) {
        throw new Error(`combustível vazio para UF ${agg.uf}`);
      }
      const totalCombustivelUf = itensCombustivel.reduce(
        (s, c) => s + c.total,
        0,
      );
      const lider = itensCombustivel[0];
      const qFlex = qtdSlugDim(itensCombustivel, "alcool-gasolina");
      const qGasolina = qtdSlugDim(itensCombustivel, "gasolina");
      const qDiesel = qtdSlugDim(itensCombustivel, "diesel");
      const qEletricos = somaSlugsDim(itensCombustivel, [
        "eletrico",
        "eletrico-fonte-externa",
        "eletrico-fonte-interna",
      ]);
      const qHibridos = somaSlugsDim(itensCombustivel, [
        "gasolina-eletrico",
        "gasolina-alcool-eletrico",
        "hibrido",
        "hibrido-plug-in",
        "diesel-eletrico",
        "etanol-eletrico",
        "hibrido-gas-natural-veicular",
      ]);
      const h1 = `Quantos carros elétricos, híbridos, flex e a gasolina existem em ${nome} (${agg.uf})`;
      const lead = `Distribuição oficial da frota de ${nome} (${agg.uf}) por combustível em ${competenciaRotulo}, segundo dados abertos do SENATRAN.`;
      const descricao = lider
        ? `Frota por combustível em ${nome} (${agg.uf}, ${competenciaRotulo}, SENATRAN): ${lider.rotulo} lidera com ${formatarNumero(lider.total)}. Elétricos, híbridos, flex, gasolina e diesel com números oficiais.`
        : `Distribuição oficial da frota por combustível em ${nome} (${agg.uf}, ${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/estado/${uf}/combustivel/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Quantos carros elétricos, híbridos, flex e a gasolina existem em ${nome} (${agg.uf})?`,
          resposta: `Segundo a SENATRAN (${competenciaRotulo}): flex (álcool/gasolina) ${formatarNumero(qFlex)}; gasolina ${formatarNumero(qGasolina)}; diesel ${formatarNumero(qDiesel)}; elétricos (categorias elétricas oficiais) ${formatarNumero(qEletricos)}; híbridos (categorias híbridas oficiais) ${formatarNumero(qHibridos)}. Totais com base nos registros oficiais de combustíveis da SENATRAN para a UF.`,
        },
        {
          pergunta: `Qual o combustível mais comum na frota de ${nome}?`,
          resposta: lider
            ? `${lider.rotulo} lidera com ${formatarNumero(lider.total)} veículos registrados em ${nome} (${agg.uf}) — ${formatarParticipacao(totalCombustivelUf > 0 ? (lider.total / totalCombustivelUf) * 100 : 0)}% da frota da UF por combustível (${competenciaRotulo}, SENATRAN).`
            : `Consulte a tabela oficial de combustível de ${nome} no Quantos Carros.`,
        },
        {
          pergunta: `Como a frota por combustível de ${nome} se compara ao Brasil?`,
          resposta: `Os números de ${nome} vêm dos dados oficiais de combustíveis da SENATRAN para a UF. Compare com a distribuição nacional em /brasil/combustivel/.`,
        },
      ];
      const destaques = itensCombustivel.map((c) => {
        const pct =
          totalCombustivelUf > 0 ? (c.total / totalCombustivelUf) * 100 : 0;
        return {
          rotulo: c.rotulo,
          total: c.total,
          quantidade: `${formatarNumero(c.total)} (${formatarParticipacao(pct)}%)`,
        };
      });
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: agg.total,
        kpiLider: lider
          ? {
              rotulo: `${lider.rotulo} — líder no estado`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/estado/${uf}/combustivel`,
        destaquesTitulo: `Frota por combustível em ${nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome, url: `${URL_BASE}/estado/${uf}/` },
          { nome: "Combustível", url: canonical },
        ],
        secoesExtra: [
          {
            titulo: "Outras distribuições no estado",
            links: [
              { href: "../", rotulo: `Frota de ${nome}` },
              ...linksTemasIrmaosTerritorio(
                "combustivel",
                locativoEstado(nome, agg.uf),
              ),
              {
                href: "../../../brasil/combustivel/",
                rotulo: "Frota por combustível no Brasil",
              },
              { href: "../../../brasil/", rotulo: "Frota nacional" },
            ],
          },
        ],
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: nome },
            {
              href: "../../../brasil/combustivel/",
              rotulo: "Combustível no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/estado/${uf}`,
              rotulo: "Abrir painel interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          [
            { href: "../", rotulo: `Frota de ${nome}` },
            ...linksTemasIrmaosTerritorio(
              "combustivel",
              locativoEstado(nome, agg.uf),
            ),
            {
              href: "../../../brasil/combustivel/",
              rotulo: "Frota por combustível no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Frota nacional" },
          ],
        ),
        faq,
        datasetNome: `Frota por combustível em ${nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `estado/${uf}/combustivel/index.html`),
        html,
      );
      pushUrl(canonical, "0.75");
      nEstadoCombustivel += 1;
    }
  }

  // ——— Estados × cores (27 UFs; c_cor / dim/nacional.ufs ≡ dim/uf) ———
  let nEstadoCores = 0;
  {
    const dimsMeta = dimMeta?.dimensoes ?? {};
    const catsCor = dimsMeta.cor?.categorias ?? [];
    const ufsDim = dimNacional?.ufs ?? {};
    for (const agg of porUf.values()) {
      const uf = agg.uf.toLowerCase();
      const nome = agg.nome;
      const dimUf = ufsDim[agg.uf];
      if (!dimUf?.cor) {
        throw new Error(`dim/nacional.json sem cor (c_cor) para UF ${agg.uf}`);
      }
      const itensCoresUf = itensDimDensa(dimUf.cor, catsCor);
      if (!itensCoresUf.length) {
        throw new Error(`cores vazias para UF ${agg.uf}`);
      }
      const totalCoresUf = itensCoresUf.reduce((s, c) => s + c.total, 0);
      const lider = itensCoresUf[0];
      const h1 = `Qual a cor de carro mais comum em ${nome} (${agg.uf})`;
      const lead = `Distribuição oficial da frota de ${nome} (${agg.uf}) por cor em ${competenciaRotulo}, segundo dados abertos do SENATRAN.`;
      const descricao = lider
        ? `Cor de carro mais comum em ${nome} (${agg.uf}, ${competenciaRotulo}, SENATRAN): ${lider.rotulo} com ${formatarNumero(lider.total)} veículos (${formatarParticipacao(totalCoresUf > 0 ? (lider.total / totalCoresUf) * 100 : 0)}% da frota da UF por cor).`
        : `Distribuição oficial das cores da frota em ${nome} (${agg.uf}, ${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/estado/${uf}/cores/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Qual a cor de carro mais comum em ${nome} (${agg.uf})?`,
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}), a cor mais registrada em ${nome} (${agg.uf}) é ${lider.rotulo}, com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalCoresUf > 0 ? (lider.total / totalCoresUf) * 100 : 0)}% da frota da UF por cor.`
            : `Consulte a distribuição oficial de cores de ${nome} no Quantos Carros.`,
        },
        {
          pergunta: `Quais são as cores de veículos mais registradas em ${nome}?`,
          resposta:
            itensCoresUf.length >= 3
              ? `Após ${itensCoresUf[0].rotulo}, vêm ${itensCoresUf[1].rotulo} (${formatarNumero(itensCoresUf[1].total)}) e ${itensCoresUf[2].rotulo} (${formatarNumero(itensCoresUf[2].total)}). A tabela desta página lista todas as cores oficiais com frota positiva na UF.`
              : `A tabela desta página lista todas as cores oficiais com frota positiva em ${nome}.`,
        },
        {
          pergunta: `Como a frota por cor de ${nome} se compara ao Brasil?`,
          resposta: `Os números de ${nome} vêm dos dados oficiais de cores da SENATRAN para a UF. Compare com a distribuição nacional em /brasil/cores/.`,
        },
      ];
      const destaques = itensCoresUf.map((c) => {
        const pct = totalCoresUf > 0 ? (c.total / totalCoresUf) * 100 : 0;
        return {
          rotulo: c.rotulo,
          total: c.total,
          quantidade: `${formatarNumero(c.total)} (${formatarParticipacao(pct)}%)`,
        };
      });
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: agg.total,
        kpiLider: lider
          ? {
              rotulo: `${lider.rotulo} — líder no estado`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/estado/${uf}/cores`,
        destaquesTitulo: `Frota por cor em ${nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome, url: `${URL_BASE}/estado/${uf}/` },
          { nome: "Cores", url: canonical },
        ],
        secoesExtra: [
          {
            titulo: "Outras distribuições no estado",
            links: [
              { href: "../", rotulo: `Frota de ${nome}` },
              ...linksTemasIrmaosTerritorio(
                "cores",
                locativoEstado(nome, agg.uf),
              ),
              {
                href: "../../../brasil/cores/",
                rotulo: "Frota por cor no Brasil",
              },
              { href: "../../../brasil/", rotulo: "Frota nacional" },
            ],
          },
        ],
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: nome },
            {
              href: "../../../brasil/cores/",
              rotulo: "Cores no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/estado/${uf}`,
              rotulo: "Abrir painel interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          [
            { href: "../", rotulo: `Frota de ${nome}` },
            ...linksTemasIrmaosTerritorio(
              "cores",
              locativoEstado(nome, agg.uf),
            ),
            {
              href: "../../../brasil/cores/",
              rotulo: "Frota por cor no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Frota nacional" },
          ],
        ),
        faq,
        datasetNome: `Frota por cor em ${nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(join(dirDist, `estado/${uf}/cores/index.html`), html);
      pushUrl(canonical, "0.75");
      nEstadoCores += 1;
    }
  }

  // ——— Estados × ano de fabricação (27 UFs; f_ano_fab_mod / dim/nacional.ufs ≡ dim/uf) ———
  let nEstadoAnoFabricacao = 0;
  {
    const ufsDim = dimNacional?.ufs ?? {};
    for (const agg of porUf.values()) {
      const uf = agg.uf.toLowerCase();
      const nome = agg.nome;
      const dimUf = ufsDim[agg.uf];
      if (!dimUf?.ano_fabricacao) {
        throw new Error(
          `dim/nacional.json sem ano_fabricacao (f_ano_fab_mod) para UF ${agg.uf}`,
        );
      }
      const itensAnosUf = itensAnoFabricacao(dimUf.ano_fabricacao);
      if (!itensAnosUf.length) {
        throw new Error(`ano de fabricação vazio para UF ${agg.uf}`);
      }
      const totalAnosUf = itensAnosUf.reduce((s, a) => s + a.total, 0);
      const comAno = itensAnosUf.filter((a) => a.ano > 0);
      const lider = [...comAno].sort(
        (a, b) => b.total - a.total || b.ano - a.ano,
      )[0];
      const maisRecente = comAno[0];
      const semAno = itensAnosUf.find((a) => a.ano === 0);
      const h1 = `Qual a idade da frota de veículos em ${nome} (${agg.uf})`;
      const lead = `Distribuição oficial da frota de ${nome} (${agg.uf}) por ano de fabricação em ${competenciaRotulo}, segundo dados abertos do SENATRAN.`;
      const descricao = lider
        ? `Idade da frota em ${nome} (${agg.uf}) por ano de fabricação (${competenciaRotulo}, SENATRAN): o ano ${lider.rotulo} concentra ${formatarNumero(lider.total)} veículos (${formatarParticipacao(totalAnosUf > 0 ? (lider.total / totalAnosUf) * 100 : 0)}% da frota da UF).`
        : `Distribuição oficial por ano de fabricação em ${nome} (${agg.uf}, ${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/estado/${uf}/ano-fabricacao/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Qual a idade da frota de veículos em ${nome} (${agg.uf})?`,
          resposta: lider
            ? `Pelos anos de fabricação SENATRAN (${competenciaRotulo}), o ano com mais veículos em ${nome} (${agg.uf}) é ${lider.rotulo} (${formatarNumero(lider.total)} — ${formatarParticipacao(totalAnosUf > 0 ? (lider.total / totalAnosUf) * 100 : 0)}% da frota da UF)${
                maisRecente
                  ? `; o ano mais recente com registros é ${maisRecente.rotulo} (${formatarNumero(maisRecente.total)})`
                  : ""
              }.`
            : `Consulte a tabela oficial de ano de fabricação de ${nome} no Quantos Carros.`,
        },
        {
          pergunta: `O que significa “Sem ano informado” na frota de ${nome}?`,
          resposta: semAno
            ? `Há ${formatarNumero(semAno.total)} veículos sem ano de fabricação válido em ${nome} (${agg.uf}) nos dados SENATRAN (ano 0 na sequência oficial).`
            : "Quando existe, o ano 0 na sequência oficial agrupa veículos sem ano informado ou inválido.",
        },
        {
          pergunta: `Como a frota por ano de fabricação de ${nome} se compara ao Brasil?`,
          resposta: `Os números de ${nome} vêm dos dados oficiais de ano de fabricação da SENATRAN para a UF. Compare com a distribuição nacional em /brasil/ano-fabricacao/.`,
        },
      ];
      const destaques = itensAnosUf.map((a) => {
        const pct = totalAnosUf > 0 ? (a.total / totalAnosUf) * 100 : 0;
        return {
          rotulo: a.rotulo,
          total: a.total,
          quantidade: `${formatarNumero(a.total)} (${formatarParticipacao(pct)}%)`,
        };
      });
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: agg.total,
        kpiLider: lider
          ? {
              rotulo: `Ano ${lider.rotulo} — líder no estado`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/estado/${uf}/ano-fabricacao`,
        destaquesTitulo: `Frota por ano de fabricação em ${nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome, url: `${URL_BASE}/estado/${uf}/` },
          { nome: "Ano de fabricação", url: canonical },
        ],
        secoesExtra: [
          {
            titulo: "Outras distribuições no estado",
            links: [
              { href: "../", rotulo: `Frota de ${nome}` },
              ...linksTemasIrmaosTerritorio(
                "ano-fabricacao",
                locativoEstado(nome, agg.uf),
              ),
              {
                href: "../../../brasil/ano-fabricacao/",
                rotulo: "Frota por ano de fabricação no Brasil",
              },
              { href: "../../../brasil/", rotulo: "Frota nacional" },
            ],
          },
        ],
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: nome },
            {
              href: "../../../brasil/ano-fabricacao/",
              rotulo: "Ano de fabricação no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/estado/${uf}`,
              rotulo: "Abrir painel interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          [
            { href: "../", rotulo: `Frota de ${nome}` },
            ...linksTemasIrmaosTerritorio(
              "ano-fabricacao",
              locativoEstado(nome, agg.uf),
            ),
            {
              href: "../../../brasil/ano-fabricacao/",
              rotulo: "Frota por ano de fabricação no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Frota nacional" },
          ],
        ),
        faq,
        datasetNome: `Frota por ano de fabricação em ${nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `estado/${uf}/ano-fabricacao/index.html`),
        html,
      );
      pushUrl(canonical, "0.75");
      nEstadoAnoFabricacao += 1;
    }
  }

  // ——— Estados × tipos de veículo (27 UFs; frota por município e tipo + meta.json) ———
  let nEstadoTipos = 0;
  for (const agg of porUf.values()) {
    const uf = agg.uf.toLowerCase();
    const nome = agg.nome;
    const itensTiposUf = composicaoTipos(
      agg.vetor,
      colunas,
      rotulosPorColuna,
      colunas.length,
    );
    if (!itensTiposUf.length) {
      throw new Error(`tipos de veículo vazios para UF ${agg.uf}`);
    }
    const totalFrotaUf = agg.total;
    const lider = itensTiposUf[0];
    const qAuto =
      itensTiposUf.find((t) => t.coluna === "AUTOMOVEL")?.total ?? 0;
    const qMoto =
      itensTiposUf.find((t) => t.coluna === "MOTOCICLETA")?.total ?? 0;
    const qMotoneta =
      itensTiposUf.find((t) => t.coluna === "MOTONETA")?.total ?? 0;
    const qCaminhonete =
      itensTiposUf.find((t) => t.coluna === "CAMINHONETE")?.total ?? 0;
    const qCam = itensTiposUf.find((t) => t.coluna === "CAMINHAO")?.total ?? 0;
    const qOnibus = itensTiposUf.find((t) => t.coluna === "ONIBUS")?.total ?? 0;
    const h1 = `Quantos carros, motos e caminhões existem em ${nome} (${agg.uf})`;
    const lead = `Composição oficial da frota de ${nome} (${agg.uf}) por tipo de veículo em ${competenciaRotulo}, segundo a SENATRAN (frota por município e tipo, com rótulos oficiais).`;
    const descricao = lider
      ? `Frota de veículos de ${nome} (${agg.uf}) por tipo (${competenciaRotulo}, SENATRAN): ${lider.rotulo} lidera com ${formatarNumero(lider.total)}. Automóveis, motos, caminhões e demais tipos oficiais — números e % na frota da UF.`
      : `Frota de veículos de ${nome} (${agg.uf}) por tipo (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/estado/${uf}/tipos-de-veiculos/`;
    const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
    const faq = [
      {
        pergunta: `Quantos carros, motos e caminhões existem em ${nome} (${agg.uf})?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}): automóveis ${formatarNumero(qAuto)}; motocicletas ${formatarNumero(qMoto)}; motonetas ${formatarNumero(qMotoneta)}; caminhonetes ${formatarNumero(qCaminhonete)}; caminhões ${formatarNumero(qCam)}; ônibus ${formatarNumero(qOnibus)}. Totais oficiais da frota por tipo publicados pela SENATRAN.`,
      },
      {
        pergunta: `Qual o tipo de veículo mais comum na frota de ${nome}?`,
        resposta: lider
          ? `${lider.rotulo} lidera com ${formatarNumero(lider.total)} veículos registrados em ${nome} (${agg.uf}) — ${formatarParticipacao(totalFrotaUf > 0 ? (lider.total / totalFrotaUf) * 100 : 0)}% da frota da UF (${competenciaRotulo}, SENATRAN).`
          : `Consulte a tabela oficial de tipos de veículo de ${nome} no Quantos Carros.`,
      },
      {
        pergunta: `Como a frota por tipo de ${nome} se compara ao Brasil?`,
        resposta: `Os números de ${nome} vêm da agregação da frota por município e tipo nos dados abertos do SENATRAN. Compare com a distribuição nacional em /brasil/tipos-de-veiculos/.`,
      },
    ];
    const destaques = itensTiposUf.map((t) => {
      const pct = totalFrotaUf > 0 ? (t.total / totalFrotaUf) * 100 : 0;
      return {
        rotulo: t.rotulo,
        total: t.total,
        quantidade: `${formatarNumero(t.total)} (${formatarParticipacao(pct)}%)`,
      };
    });
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: totalFrotaUf,
      kpiLider: lider
        ? {
            rotulo: `${lider.rotulo} — líder no estado`,
            total: lider.total,
          }
        : undefined,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: `../../../#/estado/${uf}/tipos-de-veiculos`,
      destaquesTitulo: `Frota por tipo de veículo em ${nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Brasil", url: `${URL_BASE}/brasil/` },
        { nome, url: `${URL_BASE}/estado/${uf}/` },
        { nome: "Tipos de veículos", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outras distribuições no estado",
          links: [
            { href: "../", rotulo: `Frota de ${nome}` },
            ...linksTemasIrmaosTerritorio(
              "tipos-de-veiculos",
              locativoEstado(nome, agg.uf),
            ),
            {
              href: "../../../brasil/tipos-de-veiculos/",
              rotulo: "Frota por tipo de veículo no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Frota nacional" },
          ],
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: nome },
          {
            href: "../../../brasil/tipos-de-veiculos/",
            rotulo: "Tipos de veículo no Brasil",
          },
          { href: "../../../brasil/", rotulo: "Brasil" },
          {
            href: `../../../#/estado/${uf}`,
            rotulo: "Abrir painel interativo",
          },
          { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
        ],
        [
          { href: "../", rotulo: `Frota de ${nome}` },
          ...linksTemasIrmaosTerritorio(
            "tipos-de-veiculos",
            locativoEstado(nome, agg.uf),
          ),
          {
            href: "../../../brasil/tipos-de-veiculos/",
            rotulo: "Frota por tipo de veículo no Brasil",
          },
          { href: "../../../brasil/", rotulo: "Frota nacional" },
        ],
      ),
      faq,
      datasetNome: `Frota por tipo de veículo em ${nome} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, `estado/${uf}/tipos-de-veiculos/index.html`),
      html,
    );
    pushUrl(canonical, "0.75");
    nEstadoTipos += 1;
  }

  // ——— Estados × histórico (27 UFs; series.<UF>.TOTAL em historico/nacional.json;
  //     historico/uf/<UF>.json existe com deltas municipais — mesma agregação) ———
  let nEstadoHistorico = 0;
  {
    const mesesHist = Array.isArray(historicoNacional?.meses)
      ? historicoNacional.meses
      : [];
    const dirHistoricoUf = join(dirDados, "historico/uf");
    for (const agg of porUf.values()) {
      const uf = agg.uf.toLowerCase();
      const nome = agg.nome;
      const ufUpper = agg.uf;
      const arqUfPath = join(dirHistoricoUf, `${ufUpper}.json`);
      if (!existsSync(arqUfPath)) {
        throw new Error(
          `Série histórica da UF ausente (deltas municipais): ${arqUfPath}`,
        );
      }
      const serieUf = historicoNacional?.series?.[ufUpper]?.TOTAL;
      if (!Array.isArray(serieUf) || serieUf.length === 0) {
        throw new Error(
          `historico/nacional.json sem series.${ufUpper}.TOTAL (série oficial SENATRAN)`,
        );
      }
      if (mesesHist.length !== serieUf.length) {
        throw new Error(
          `historico/nacional.json: meses (${mesesHist.length}) ≠ ${ufUpper}.TOTAL (${serieUf.length})`,
        );
      }
      const marcos = marcosHistorico(mesesHist, serieUf);
      if (marcos.length < 2) {
        throw new Error(
          `historico/nacional.json sem marcos anuais suficientes para /estado/${uf}/historico/`,
        );
      }
      const primeiro = marcos[0];
      const ultimo = marcos[marcos.length - 1];
      const varSerie = variacaoHistorico(primeiro.total, ultimo.total);
      if (!varSerie) {
        throw new Error(
          `Não foi possível calcular a variação real da série ${ufUpper}.TOTAL`,
        );
      }
      const totalIniFmt = formatarNumero(primeiro.total);
      const totalFimFmt = formatarNumero(ultimo.total);
      const varAbsFmt = formatarNumero(Math.abs(varSerie.absoluta));
      const varPctFmt = formatarParticipacao(Math.abs(varSerie.percentual));
      const verbo =
        varSerie.absoluta > 0
          ? "cresceu"
          : varSerie.absoluta < 0
            ? "diminuiu"
            : "permaneceu estável em";
      const trechoVar =
        varSerie.absoluta === 0
          ? `${verbo} ${totalFimFmt}`
          : `${verbo} ${varAbsFmt} veículos (${varSerie.absoluta > 0 ? "+" : "−"}${varPctFmt}%)`;
      const locativo = locativoEstado(nome, ufUpper);
      const h1 = `Evolução da frota de veículos ${locativo}`;
      const lead = `Histórico oficial da frota ${locativo} (${ufUpper}) de ${primeiro.rotulo} a ${ultimo.rotulo}, segundo a série histórica mensal do SENATRAN. De ${totalIniFmt} a ${totalFimFmt} veículos — a frota ${trechoVar}.`;
      const descricao = `Histórico de carros ${locativo}: evolução da frota de ${totalIniFmt} (${primeiro.rotulo}) a ${totalFimFmt} (${ultimo.rotulo}). Crescimento da frota de veículos ${locativo} de ${varPctFmt}% com dados oficiais SENATRAN — sem interpolar meses.`;
      const canonical = `${URL_BASE}/estado/${uf}/historico/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Como evoluiu a frota de veículos ${locativo}?`,
          resposta: `Segundo a série oficial SENATRAN, a frota ${locativo} (${ufUpper}) passou de ${totalIniFmt} veículos em ${primeiro.rotulo} para ${totalFimFmt} em ${ultimo.rotulo} (soma dos municípios da UF na série histórica mensal).`,
        },
        {
          pergunta: `Qual o crescimento da frota ${locativo} no período?`,
          resposta: `No intervalo coberto pela série (${primeiro.rotulo} a ${ultimo.rotulo}), a frota ${locativo} ${trechoVar}. Os totais são os valores publicados em cada recorte.`,
        },
        {
          pergunta: `De onde vêm esses números do histórico ${locativo}?`,
          resposta: `Dos dados abertos mensais do SENATRAN. Cada marco é um mês realmente disponível na série da UF; veículos sem município informado ficam de fora desses totais.`,
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: ultimo.total,
        kpiLider: {
          rotulo: `Frota no início da série (${primeiro.rotulo})`,
          total: primeiro.total,
        },
        competenciaRotulo: ultimo.rotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/estado/${uf}/historico`,
        destaquesTitulo: "Evolução anual da frota (marcos oficiais SENATRAN)",
        destaques: marcos.map((m) => ({
          rotulo: m.rotulo,
          total: m.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome, url: `${URL_BASE}/estado/${uf}/` },
          { nome: "Histórico", url: canonical },
        ],
        secoesExtra: [
          {
            titulo: "Outras distribuições no estado",
            links: [
              { href: "../", rotulo: `Frota de ${nome}` },
              ...linksTemasIrmaosTerritorio(
                "historico",
                locativoEstado(nome, agg.uf),
              ),
              {
                href: "../../../brasil/historico/",
                rotulo: "Evolução da frota no Brasil",
              },
              { href: "../../../brasil/", rotulo: "Frota nacional" },
            ],
          },
          {
            titulo: "Evolução no mapa interativo",
            links: [
              {
                href: `../../../#/estado/${uf}/historico`,
                rotulo: "Ver evolução interativa",
              },
              {
                href: "../../../#/brasil/historico",
                rotulo: "Histórico nacional interativo",
              },
            ],
          },
        ],
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: nome },
            {
              href: "../../../brasil/historico/",
              rotulo: "Histórico no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/estado/${uf}/historico`,
              rotulo: "Ver evolução interativa",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          [
            { href: "../", rotulo: `Frota de ${nome}` },
            ...linksTemasIrmaosTerritorio(
              "historico",
              locativoEstado(nome, agg.uf),
            ),
            {
              href: "../../../brasil/historico/",
              rotulo: "Evolução da frota no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Frota nacional" },
            {
              href: `../../../#/estado/${uf}/historico`,
              rotulo: "Ver evolução interativa",
            },
            {
              href: "../../../#/brasil/historico",
              rotulo: "Histórico nacional interativo",
            },
          ],
        ),
        faq,
        datasetNome: `Evolução da frota de veículos em ${nome} (${primeiro.mes} a ${ultimo.mes})`,
        datasetDescricao: descricao,
        temporalCoverage: `${primeiro.mes}/${ultimo.mes}`,
      });
      escreverArquivo(join(dirDist, `estado/${uf}/historico/index.html`), html);
      pushUrl(canonical, "0.75");
      nEstadoHistorico += 1;
    }
  }

  // ——— Regiões ———
  for (const regiao of REGIOES) {
    const vetor = new Array(colunas.length).fill(0);
    let total = 0;
    let populacao = 0;
    const estadosReg = [];
    const cidadesReg = [];
    for (const uf of regiao.ufs) {
      const agg = porUf.get(uf);
      if (!agg) continue;
      for (let i = 0; i < colunas.length; i++) {
        vetor[i] += agg.vetor[i] || 0;
      }
      total += agg.total;
      populacao += agg.populacao;
      estadosReg.push(agg);
      for (const c of agg.cidades) cidadesReg.push(c);
    }
    estadosReg.sort((a, b) => b.total - a.total || a.uf.localeCompare(b.uf));
    cidadesReg.sort(
      (a, b) => b.total - a.total || a.codigo.localeCompare(b.codigo),
    );

    const carros = iAutomovel >= 0 ? vetor[iAutomovel] || 0 : 0;
    const motos = iMotocicleta >= 0 ? vetor[iMotocicleta] || 0 : 0;
    const taxa = porMil(total, populacao);
    const taxaFmt = formatarPorMil(taxa);
    const totalFmt = formatarNumero(total);
    const h1 = `Quantos carros tem no ${regiao.nome}?`;
    const leadTaxa =
      taxaFmt != null
        ? ` São ${taxaFmt} veículos por 1.000 habitantes (população IBGE).`
        : "";
    const lead = `Frota oficial de veículos registrados na região ${regiao.nome} em ${competenciaRotulo}, segundo a SENATRAN.${leadTaxa}`;
    const descricao =
      taxaFmt != null
        ? `Há ${totalFmt} veículos na região ${regiao.nome} (${competenciaRotulo}, SENATRAN) — ${taxaFmt} por 1.000 habitantes. Veja estados, cidades e o painel interativo.`
        : `Há ${totalFmt} veículos na região ${regiao.nome} (${competenciaRotulo}, SENATRAN). Veja estados, cidades e o painel interativo.`;
    const canonical = `${URL_BASE}/regiao/${regiao.slug}/`;
    const destaques = [
      { rotulo: "Automóveis", total: carros },
      { rotulo: "Motocicletas", total: motos },
      ...estadosReg
        .slice(0, TOP_DESTAQUES - 2)
        .map((e) => ({ rotulo: `${e.nome} (${e.uf})`, total: e.total })),
    ].filter((d) => d.total > 0);

    const faq = [
      {
        pergunta: `Quantos carros tem no ${regiao.nome}?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos registrados na região ${regiao.nome}.`,
      },
      {
        pergunta:
          taxaFmt != null
            ? `Quantos veículos por habitante tem no ${regiao.nome}?`
            : `Qual a participação do ${regiao.nome} na frota nacional?`,
        resposta:
          taxaFmt != null
            ? `Na região ${regiao.nome} há ${taxaFmt} veículos por 1.000 habitantes (SENATRAN + população IBGE, ${competenciaRotulo}).`
            : `Com ${totalFmt} veículos, a região ${regiao.nome} integra a frota nacional de ${formatarNumero(totalNacional)} no mesmo período.`,
      },
      {
        pergunta: `Quais estados formam a região ${regiao.nome}?`,
        resposta: `A região ${regiao.nome} reúne ${estadosReg
          .map((e) => `${e.nome} (${e.uf})`)
          .join(", ")}.`,
      },
    ];

    const linksEstados = estadosReg.map((e) => ({
      href: `../../estado/${e.uf.toLowerCase()}/`,
      rotulo: `${e.nome} (${e.uf})`,
    }));
    const linksCidades = cidadesReg.slice(0, TOP_DESTAQUES).flatMap((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      if (!slug) return [];
      const info = municipios[c.codigo];
      return [
        {
          href: `../../cidade/${slug}/`,
          rotulo: `${c.nome} (${info?.uf ?? ""})`,
        },
      ];
    });
    const marcasNaRegiao = (marcasMrPorRegiao.get(regiao.slug) ?? []).filter(
      (m) => paginasMarcaRegiao.has(`${m.slug}/${regiao.slug}`),
    );
    const linkMarcaRegiao = (m) => ({
      href: `../../marca/${m.slug}/regiao/${regiao.slug}/`,
      rotulo: `${m.nome} (${formatarNumero(m.total)})`,
    });
    const linksMarcasReg = marcasNaRegiao
      .slice(0, TOP_RANKINGS)
      .map(linkMarcaRegiao);
    // Catálogos de exclusivos: carros e motos sempre em seções separadas
    const linksExcCarrosMr = marcasNaRegiao
      .filter((m) => ehMarcaCarroExclusivo(m.slug))
      .slice(0, TOP_DESTAQUES)
      .map(linkMarcaRegiao);
    const linksExcMotosMr = marcasNaRegiao
      .filter((m) => ehMarcaMotoExclusiva(m.slug))
      .slice(0, TOP_DESTAQUES)
      .map(linkMarcaRegiao);

    const secoesExtraRegiao = [
      {
        titulo: `Estados da região ${regiao.nome}`,
        links: linksEstados,
      },
      ...(linksCidades.length
        ? [
            {
              titulo: `Cidades com mais veículos no ${regiao.nome}`,
              links: linksCidades,
            },
          ]
        : []),
      ...(linksMarcasReg.length
        ? [
            {
              titulo: `Marcas em destaque no ${regiao.nome}`,
              links: linksMarcasReg,
            },
          ]
        : []),
      ...(linksExcCarrosMr.length
        ? [
            {
              titulo: `Carros exclusivos por marca no ${regiao.nome}`,
              links: linksExcCarrosMr,
            },
          ]
        : []),
      ...(linksExcMotosMr.length
        ? [
            {
              titulo: `Motos exclusivas por marca no ${regiao.nome}`,
              links: linksExcMotosMr,
            },
          ]
        : []),
      {
        titulo: `Veículos exclusivos no ${regiao.nome}`,
        links: [
          {
            href: `../../exclusivos/carros/regiao/${regiao.slug}/`,
            rotulo: `Carros exclusivos no ${regiao.nome}`,
          },
          {
            href: `../../exclusivos/motos/regiao/${regiao.slug}/`,
            rotulo: `Motos exclusivas no ${regiao.nome}`,
          },
        ],
      },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo: `${h1} — ${NOME_SITE}`,
      descricao,
      canonical,
      h1,
      lead,
      total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: `../../#/regiao/${regiao.slug}`,
      destaquesTitulo: `Destaques na região ${regiao.nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Brasil", url: `${URL_BASE}/brasil/` },
        { nome: regiao.nome, url: canonical },
      ],
      secoesExtra: secoesExtraRegiao,
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "marcas/",
            rotulo: "Marcas mais registradas",
          },
          {
            href: "modelos/",
            rotulo: "Modelos mais registrados",
          },
          {
            href: "combustivel/",
            rotulo: "Frota por combustível",
          },
          {
            href: "cores/",
            rotulo: "Frota por cor",
          },
          {
            href: "ano-fabricacao/",
            rotulo: "Frota por ano de fabricação",
          },
          {
            href: "tipos-de-veiculos/",
            rotulo: "Frota por tipo de veículo",
          },
          {
            href: "historico/",
            rotulo: "Evolução histórica da frota",
          },
          { href: "../../#/ranking/estados", rotulo: "Ranking de estados" },
          {
            href: `../../exclusivos/carros/regiao/${regiao.slug}/`,
            rotulo: `Carros exclusivos no ${regiao.nome}`,
          },
          {
            href: `../../exclusivos/motos/regiao/${regiao.slug}/`,
            rotulo: `Motos exclusivas no ${regiao.nome}`,
          },
          ...REGIOES.filter((r) => r.slug !== regiao.slug).map((r) => ({
            href: `../../regiao/${r.slug}/`,
            rotulo: r.nome,
          })),
          ...linksPaginasSeoAltaIntencao(2),
        ],
        linksDeSecoesExtra(secoesExtraRegiao),
      ),
      faq,
      datasetNome: `Frota de veículos na região ${regiao.nome} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, `regiao/${regiao.slug}/index.html`), html);
    pushUrl(canonical, "0.85");
    nRegioes += 1;
  }

  // ——— Cidades ———
  const posicaoGeoPorCodigo = new Map(geoCodigos.map((cod, i) => [cod, i]));
  for (const cid of cidadesSel) {
    const vals = frota.municipios[cid.codigo];
    if (!vals) continue;
    const composicao = composicaoTipos(vals, colunas, rotulosPorColuna);
    const totalFmt = formatarNumero(cid.total);
    const h1 = `Quantos carros tem em ${cid.nome} (${cid.uf})?`;
    const lead = `Frota oficial de veículos registrados em ${cid.nome} (${cid.uf}) em ${competenciaRotulo}, segundo a SENATRAN.`;
    const descricao = `Há ${totalFmt} veículos registrados em ${cid.nome} (${cid.uf}) em ${competenciaRotulo} (SENATRAN). Veja tipos e abra o painel interativo.`;
    const canonical = `${URL_BASE}/cidade/${cid.slug}/`;
    const nomeEstado = nomesUf[cid.uf] || cid.uf;
    const faq = [
      {
        pergunta: `Quantos carros tem em ${cid.nome}?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos registrados em ${cid.nome} (${cid.uf}).`,
      },
      {
        pergunta: `Quantos carros tem em ${nomeEstado}?`,
        resposta: `O estado de ${nomeEstado} (${cid.uf}) tem ${formatarNumero(porUf.get(cid.uf)?.total ?? 0)} veículos no mesmo período.`,
      },
      {
        pergunta: "Como ver marcas e modelos nesta cidade?",
        resposta:
          "Use o painel interativo completo do Quantos Carros para abrir a ficha do município com marcas, modelos e comparativos.",
      },
    ];
    const ufLower = cid.uf.toLowerCase();
    const links = [
      {
        href: `../../estado/${ufLower}/`,
        rotulo: nomeEstado,
      },
      {
        href: `../../estado/${ufLower}/historico/`,
        rotulo: `Evolução da frota em ${nomeEstado}`,
      },
      {
        href: `../../estado/${ufLower}/combustivel/`,
        rotulo: "Frota por combustível",
      },
      {
        href: `../../estado/${ufLower}/cores/`,
        rotulo: "Frota por cor",
      },
      {
        href: `../../exclusivos/carros/${ufLower}/`,
        rotulo: `Carros exclusivos em ${nomeEstado} (${cid.uf})`,
      },
      {
        href: `../../exclusivos/motos/${ufLower}/`,
        rotulo: `Motos exclusivas em ${nomeEstado} (${cid.uf})`,
      },
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../#/pesquisa", rotulo: "Pesquisa" },
      ...linksPaginasSeoAltaIntencao(2),
    ];
    if (setExcCarrosCid.has(cid.codigo) && !ehSlugUf(cid.slug)) {
      links.push({
        href: `../../exclusivos/carros/${cid.slug}/`,
        rotulo: `Carros exclusivos em ${cid.nome}`,
      });
    }
    if (setExcMotosCid.has(cid.codigo) && !ehSlugUf(cid.slug)) {
      links.push({
        href: `../../exclusivos/motos/${cid.slug}/`,
        rotulo: `Motos exclusivas em ${cid.nome}`,
      });
    }
    // Link para capital do mesmo estado se for outra cidade
    const capCod = CODIGOS_CAPITAIS[cid.uf];
    if (capCod && capCod !== cid.codigo && slugPorCodigo.has(capCod)) {
      const cap = municipios[capCod];
      links.unshift({
        href: `../../cidade/${slugPorCodigo.get(capCod)}/`,
        rotulo: cap?.nome || "Capital",
      });
    }

    const posicaoGeo = posicaoGeoPorCodigo.get(cid.codigo);
    const secoesExtra = [];
    if (posicaoGeo != null) {
      const carrosExc = listarExclusivosNaCidade({
        marcas: exclusivosCarrosMarcas,
        porPosPorSlug: porPosPorSlugMarca,
        posicaoGeo,
        nomesModelos: indice.modelos.nome,
      });
      const motosExc = listarExclusivosNaCidade({
        marcas: exclusivosMotosMarcas,
        porPosPorSlug: porPosPorSlugMarca,
        posicaoGeo,
        nomesModelos: indice.modelos.nome,
      });
      const secaoExc = secaoExclusivosCidade({
        nomeCidade: cid.nome,
        carros: carrosExc,
        motos: motosExc,
      });
      if (secaoExc) secoesExtra.push(secaoExc);
    }

    const linksMarcaCidade = (marcasMcPorCodigoCidade.get(cid.codigo) ?? [])
      .slice()
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map((m) => ({
        href: `../../marca/${m.slug}/${cid.slug}/`,
        rotulo: `${m.nome} em ${cid.nome}`,
      }));
    if (linksMarcaCidade.length > 0) {
      secoesExtra.push({
        titulo: `Marcas em ${cid.nome}`,
        links: linksMarcaCidade,
      });
    }

    const html = montarHtmlPagina({
      profundidade: 2,
      titulo: `${h1} – ${NOME_SITE}`,
      descricao,
      canonical,
      h1,
      lead,
      total: cid.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: `../../#/municipio/${cid.codigo}`,
      destaquesTitulo: `Composição em ${cid.nome}`,
      destaques: composicao.map((c) => ({ rotulo: c.rotulo, total: c.total })),
      secoesExtra,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Brasil", url: `${URL_BASE}/brasil/` },
        {
          nome: nomeEstado,
          url: `${URL_BASE}/estado/${cid.uf.toLowerCase()}/`,
        },
        { nome: cid.nome, url: canonical },
      ],
      links,
      faq,
      datasetNome: `Frota de veículos em ${cid.nome}/${cid.uf} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, `cidade/${cid.slug}/index.html`), html);
    pushUrl(canonical, "0.7");
    nCidades += 1;
  }

  // ——— Marcas ———
  for (const marca of marcasSel) {
    const modelos = topModelosDaMarca(indice, marca.id);
    const totalFmt = formatarNumero(marca.total);
    const h1 = `Quantas ${marca.nome} existem no Brasil?`;
    const lead = `Frota oficial da marca ${marca.nome} registrada no Brasil em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM).`;
    const descricao = `Há ${totalFmt} veículos da marca ${marca.nome} no Brasil (${competenciaRotulo}, SENATRAN). Veja modelos e abra o painel interativo.`;
    const canonical = `${URL_BASE}/marca/${marca.slug}/`;

    const topMc = topCidadesPorSlugMarca.get(marca.slug) ?? [];
    const linksMc = topMc.flatMap((c) => {
      const slugCid = slugPorCodigo.get(c.codigo);
      if (!slugCid || !(Number(c.qtd) > 0)) return [];
      return [{ href: `./${slugCid}/`, rotulo: `${c.nome} (${c.uf})` }];
    });
    const topMe = topEstadosPorSlugMarca.get(marca.slug) ?? [];
    const linksMe = topMe
      .filter((e) => e.uf && Number(e.qtd) > 0)
      .map((e) => ({
        href: `./${e.uf.toLowerCase()}/`,
        rotulo: `${e.nome} (${e.uf})`,
      }));
    const linksMr = REGIOES.filter((r) =>
      paginasMarcaRegiao.has(`${marca.slug}/${r.slug}`),
    ).map((r) => ({
      href: `./regiao/${r.slug}/`,
      rotulo: r.nome,
    }));
    const modelosPagina = (modelosPorSlugMarca.get(marca.slug) ?? [])
      .slice()
      .sort((a, b) => b.total - a.total || a.slug.localeCompare(b.slug));
    // Todas as páginas `/modelo/<marca>/<modelo>/` geradas neste build (zero truncamento)
    const linksModelos = modelosPagina.map((m) => ({
      href: `../../modelo/${m.marcaSlug}/${m.slug}/`,
      rotulo: `${m.nome} (${formatarNumero(m.total)})`,
    }));

    const liderEstado = topMe.find((e) => e.uf && Number(e.qtd) > 0);
    const liderCidade = topMc.find(
      (c) => c.codigo && slugPorCodigo.get(c.codigo) && Number(c.qtd) > 0,
    );
    const faq = [
      {
        pergunta: `Quantos veículos da ${marca.nome} existem no Brasil?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos da marca ${marca.nome} registrados no Brasil.`,
      },
      {
        pergunta: `Quantas ${marca.nome} tem no Brasil?`,
        resposta: `Há ${totalFmt} veículos ${marca.nome} no Brasil no mesmo período (SENATRAN, marca/modelo RENAVAM).`,
      },
    ];
    if (liderEstado) {
      faq.push({
        pergunta: `Qual estado tem mais ${marca.nome}?`,
        resposta: `${liderEstado.nome} (${liderEstado.uf}) lidera com ${formatarNumero(liderEstado.qtd)} veículos da marca ${marca.nome} (${competenciaRotulo}, SENATRAN).`,
      });
    }
    if (liderCidade) {
      faq.push({
        pergunta: `Qual cidade tem mais ${marca.nome}?`,
        resposta: `${liderCidade.nome} (${liderCidade.uf}) é a cidade com mais ${marca.nome}: ${formatarNumero(liderCidade.qtd)} veículos (${competenciaRotulo}, SENATRAN).`,
      });
    }
    if (modelos.length > 0) {
      faq.push({
        pergunta: `Quais são os modelos mais comuns de ${marca.nome}?`,
        resposta: `Os modelos com maior frota incluem ${modelos
          .slice(0, 3)
          .map((m) => `${m.nome} (${formatarNumero(m.total)})`)
          .join(", ")}.`,
      });
    }

    const idxMarca = marcasSel.findIndex((m) => m.slug === marca.slug);
    const relacionados = [];
    for (
      let j = Math.max(0, idxMarca - 2);
      j < marcasSel.length && relacionados.length < 4;
      j++
    ) {
      const m = marcasSel[j];
      if (m.slug === marca.slug) continue;
      relacionados.push({
        href: `../../marca/${m.slug}/`,
        rotulo: m.nome,
      });
    }

    const secoesExtra = [];
    if (linksModelos.length > 0) {
      secoesExtra.push({
        titulo: `Modelos ${marca.nome} (páginas)`,
        links: linksModelos,
      });
    }
    if (linksMe.length > 0) {
      secoesExtra.push({
        titulo: `Estados com mais ${marca.nome}`,
        links: linksMe,
      });
    }
    if (linksMr.length > 0) {
      secoesExtra.push({
        titulo: `Regiões com ${marca.nome}`,
        links: linksMr,
      });
    }
    if (linksMc.length > 0) {
      secoesExtra.push({
        titulo: `Cidades com mais ${marca.nome}`,
        links: linksMc,
      });
    }

    const html = montarHtmlPagina({
      profundidade: 2,
      titulo: `${h1} – ${NOME_SITE}`,
      descricao,
      canonical,
      h1,
      lead,
      total: marca.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: `../../#/marca/${marca.slug}`,
      destaquesTitulo: `Principais modelos ${marca.nome}`,
      destaques: modelos.map((m) => ({ rotulo: m.nome, total: m.total })),
      secoesExtra,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: marca.nome, url: canonical },
      ],
      links: [
        { href: "../../brasil/", rotulo: "Brasil" },
        { href: "../../#/ranking", rotulo: "Catálogo de marcas" },
        { href: "../../#/pesquisa", rotulo: "Pesquisa" },
        ...relacionados,
        ...linksPaginasSeoAltaIntencao(2),
      ],
      faq,
      datasetNome: `Frota da marca ${marca.nome} no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, `marca/${marca.slug}/index.html`), html);
    pushUrl(canonical, "0.7");
    nMarcas += 1;
  }

  // ——— Marca × Cidade (curadoria) ———
  for (const marca of marcasMc) {
    const topMc = topCidadesPorSlugMarca.get(marca.slug) ?? [];
    for (const cid of topMc) {
      const slugCid = slugPorCodigo.get(cid.codigo);
      if (!slugCid || !cid.codigo) continue;
      const totalFmt = formatarNumero(cid.qtd);
      const partPct = marca.total > 0 ? (cid.qtd / marca.total) * 100 : 0;
      const partFmt = formatarParticipacao(partPct);
      const h1 = `Quantas ${marca.nome} existem em ${cid.nome} (${cid.uf})?`;
      const lead = `Frota oficial da marca ${marca.nome} em ${cid.nome} (${cid.uf}) em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM).`;
      const descricao = `Há ${totalFmt} veículos ${marca.nome} em ${cid.nome} (${cid.uf}) — ${partFmt}% da frota nacional da marca (${competenciaRotulo}, SENATRAN). Posição ${cid.posicaoRanking}º no ranking de municípios.`;
      const canonical = `${URL_BASE}/marca/${marca.slug}/${slugCid}/`;
      const faq = [
        {
          pergunta: `Quantas ${marca.nome} tem em ${cid.nome}?`,
          resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos da marca ${marca.nome} registrados em ${cid.nome} (${cid.uf}), equivalentes a ${partFmt}% da frota nacional da marca.`,
        },
        {
          pergunta: `Qual a posição de ${cid.nome} no ranking de ${marca.nome}?`,
          resposta: `${cid.nome} (${cid.uf}) é a ${cid.posicaoRanking}ª cidade com mais veículos ${marca.nome} no Brasil entre ${formatarNumero(cid.nCidadesComRegistro)} municípios com registro.`,
        },
        {
          pergunta: `Quantas ${marca.nome} tem no Brasil?`,
          resposta: `A frota nacional da marca ${marca.nome} é de ${formatarNumero(marca.total)} veículos no mesmo período (SENATRAN).`,
        },
      ];
      const temPaginaCidade = cidadesSel.some((c) => c.codigo === cid.codigo);
      const links = [
        { href: "../", rotulo: `${marca.nome} no Brasil` },
        {
          href: `../../../#/marca/${marca.slug}`,
          rotulo: `Painel da marca ${marca.nome}`,
        },
        { href: "../../../brasil/", rotulo: "Brasil" },
      ];
      if (temPaginaCidade) {
        links.unshift({
          href: `../../../cidade/${slugCid}/`,
          rotulo: `Frota total em ${cid.nome}`,
        });
      }
      links.push(...linksPaginasSeoAltaIntencao(3));

      const modelosMcPagina =
        modelosCidadePorMarcaCid.get(`${marca.slug}/${slugCid}`) ?? [];
      const linksModelosCidade = modelosMcPagina.map((m) => ({
        href: `../../../modelo/${marca.slug}/${m.slug}/${slugCid}/`,
        rotulo: `${m.nome} (${formatarNumero(m.total)})`,
      }));
      const secoesMc = [];
      if (linksModelosCidade.length > 0) {
        secoesMc.push({
          titulo: `Modelos ${marca.nome} em ${cid.nome} (páginas)`,
          links: linksModelosCidade,
        });
      }

      const html = montarHtmlPagina({
        profundidade: 3,
        titulo: `${h1} – ${NOME_SITE}`,
        descricao,
        canonical,
        h1,
        lead,
        total: cid.qtd,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctas: [
          {
            href: `../../../#/municipio/${cid.codigo}/marcas`,
            rotulo: `Abrir painel de ${cid.nome} →`,
          },
          {
            href: `../../../#/marca/${marca.slug}`,
            rotulo: `Abrir painel da marca ${marca.nome} →`,
          },
        ],
        destaquesTitulo: `Modelos ${marca.nome} em ${cid.nome}`,
        destaques: cid.modelos.map((m) => ({
          rotulo: m.nome,
          total: m.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Rankings", url: `${URL_BASE}/rankings/` },
          {
            nome: marca.nome,
            url: `${URL_BASE}/marca/${marca.slug}/`,
          },
          { nome: cid.nome, url: canonical },
        ],
        secoesExtra: secoesMc,
        links,
        faq,
        datasetNome: `Frota ${marca.nome} em ${cid.nome}/${cid.uf} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `marca/${marca.slug}/${slugCid}/index.html`),
        html,
      );
      paginasMarcaCidade.add(`${marca.slug}/${slugCid}`);
      pushUrl(canonical, "0.6");
      nMarcaCidades += 1;
    }
  }

  // ——— Marca × Estado (curadoria) ———
  for (const marca of marcasMe) {
    const topMe = topEstadosPorSlugMarca.get(marca.slug) ?? [];
    const topMc = topCidadesPorSlugMarca.get(marca.slug) ?? [];
    const codigosMc = new Set(topMc.map((c) => c.codigo));
    for (const est of topMe) {
      if (!est.uf || est.qtd <= 0) continue;
      const ufSlug = est.uf.toLowerCase();
      const totalFmt = formatarNumero(est.qtd);
      const partPct = marca.total > 0 ? (est.qtd / marca.total) * 100 : 0;
      const partFmt = formatarParticipacao(partPct);
      const h1 = montarH1MarcaEstado(marca.nome, marca.slug, est.nome, est.uf);
      const titulo = montarTituloMarcaEstado(
        marca.nome,
        marca.slug,
        est.nome,
        est.uf,
      );
      const lead = `Frota oficial da marca ${marca.nome} em ${est.nome} (${est.uf}) em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM).`;
      const descricao = `Há ${totalFmt} veículos ${marca.nome} em ${est.nome} (${est.uf}) — ${partFmt}% da frota nacional da marca (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/marca/${marca.slug}/${ufSlug}/`;
      const faq = [
        {
          pergunta: incluirTodosEstadosDaMarca(marca.slug)
            ? `Quantas ${marca.nome} tem em ${est.nome}?`
            : `Quantos carros da ${marca.nome} tem em ${est.nome}?`,
          resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos da marca ${marca.nome} registrados em ${est.nome} (${est.uf}), equivalentes a ${partFmt}% da frota nacional da marca.`,
        },
        {
          pergunta: `Qual a participação de ${est.nome} na frota nacional de ${marca.nome}?`,
          resposta: `${est.nome} (${est.uf}) concentra ${partFmt}% dos ${formatarNumero(marca.total)} veículos ${marca.nome} do Brasil no mesmo período.`,
        },
        {
          pergunta: `Quais modelos de ${marca.nome} são mais comuns em ${est.nome}?`,
          resposta:
            est.modelos.length > 0
              ? `Os modelos com maior frota em ${est.nome} incluem ${est.modelos
                  .slice(0, 3)
                  .map((m) => `${m.nome} (${formatarNumero(m.total)})`)
                  .join(", ")}.`
              : `Consulte o painel interativo para os modelos ${marca.nome} em ${est.nome}.`,
        },
      ];

      const linksCidades = est.cidades.flatMap((c) => {
        const slugCid = slugPorCodigo.get(c.codigo);
        if (codigosMc.has(c.codigo) && slugCid) {
          return [
            {
              href: `../${slugCid}/`,
              rotulo: `${c.nome} (${formatarNumero(c.qtd)})`,
            },
          ];
        }
        if (slugCid && cidadesSel.some((x) => x.codigo === c.codigo)) {
          return [
            {
              href: `../../../cidade/${slugCid}/`,
              rotulo: `${c.nome} (${formatarNumero(c.qtd)})`,
            },
          ];
        }
        return [
          {
            href: `../../../#/municipio/${c.codigo}`,
            rotulo: `${c.nome} (${formatarNumero(c.qtd)})`,
          },
        ];
      });

      const modelosMePagina =
        modelosEstadoPorMarcaUf.get(`${marca.slug}/${ufSlug}`) ?? [];
      const linksModelosEstado = modelosMePagina.map((m) => ({
        href: `../../../modelo/${marca.slug}/${m.slug}/${ufSlug}/`,
        rotulo: `${m.nome} (${formatarNumero(m.total)})`,
      }));

      const links = [
        { href: "../", rotulo: `${marca.nome} no Brasil` },
        {
          href: `../../../estado/${ufSlug}/`,
          rotulo: `Frota total em ${est.nome}`,
        },
        {
          href: `../../../#/marca/${marca.slug}`,
          rotulo: `Painel da marca ${marca.nome}`,
        },
        { href: "../../../brasil/", rotulo: "Brasil" },
        ...linksPaginasSeoAltaIntencao(3),
      ];

      const secoesMe = [];
      if (linksModelosEstado.length > 0) {
        secoesMe.push({
          titulo: `Modelos ${marca.nome} em ${est.nome} (páginas)`,
          links: linksModelosEstado,
        });
      }
      if (linksCidades.length > 0) {
        secoesMe.push({
          titulo: `Cidades com mais ${marca.nome} em ${est.nome}`,
          links: linksCidades,
        });
      }

      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: est.qtd,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctas: [
          {
            href: `../../../#/marca/${marca.slug}`,
            rotulo: `Abrir painel da marca ${marca.nome} →`,
          },
          {
            href: `../../../#/estado/${ufSlug}/marcas`,
            rotulo: `Abrir painel de ${est.nome} →`,
          },
        ],
        destaquesTitulo: `Modelos ${marca.nome} em ${est.nome}`,
        destaques: est.modelos.map((m) => ({
          rotulo: m.nome,
          total: m.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Rankings", url: `${URL_BASE}/rankings/` },
          {
            nome: marca.nome,
            url: `${URL_BASE}/marca/${marca.slug}/`,
          },
          { nome: est.nome, url: canonical },
        ],
        secoesExtra: secoesMe,
        links,
        faq,
        datasetNome: `Frota ${marca.nome} em ${est.nome}/${est.uf} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `marca/${marca.slug}/${ufSlug}/index.html`),
        html,
      );
      paginasMarcaEstado.add(`${marca.slug}/${ufSlug}`);
      pushUrl(canonical, "0.65");
      nMarcaEstados += 1;
    }
  }

  // ——— Estados × marcas (27 UFs; mm/uf/<UF>.json + indice.json) ———
  let nEstadoMarcas = 0;
  {
    const slugsMarcaNacional = new Set(marcasSel.map((m) => m.slug));
    const dirUfMm = join(dirMm, "uf");
    for (const agg of porUf.values()) {
      const uf = agg.uf.toLowerCase();
      const nome = agg.nome;
      const pathUf = join(dirUfMm, `${agg.uf}.json`);
      if (!existsSync(pathUf)) {
        throw new Error(
          `mm/uf/${agg.uf}.json ausente para página /estado/${uf}/marcas/`,
        );
      }
      const cruUf = JSON.parse(readFileSync(pathUf, "utf8"));
      const aggMarcas = agregarMarcasDoArquivoUf(cruUf, indice);
      if (!aggMarcas.marcas.length) {
        throw new Error(`marcas vazias em mm/uf/${agg.uf}.json`);
      }
      const totalMarcasUf = aggMarcas.total;
      const populares = aggMarcas.marcas.filter(
        (m) => !ehMarcaCarroExclusivo(m.slug) && !ehMarcaMotoExclusiva(m.slug),
      );
      const carrosExcUf = aggMarcas.marcas.filter((m) =>
        ehMarcaCarroExclusivo(m.slug),
      );
      const motosExcUf = aggMarcas.marcas.filter((m) =>
        ehMarcaMotoExclusiva(m.slug),
      );
      const listaPrincipal = populares.slice(0, TOP_RANKINGS_ESPECIFICOS);
      const lider = listaPrincipal[0] ?? populares[0] ?? aggMarcas.marcas[0];
      const h1 = `Marcas de carros e veículos mais registradas em ${nome} (${agg.uf})`;
      const lead = `Ranking oficial das marcas com mais veículos registrados em ${nome} (${agg.uf}) em ${competenciaRotulo}, segundo a base oficial mensal do SENATRAN (marca/modelo RENAVAM). Carros exclusivos e motos exclusivas ficam em seções distintas.`;
      const descricao = lider
        ? `Marcas de carros e veículos mais registradas em ${nome} (${agg.uf}, ${competenciaRotulo}, SENATRAN): ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades (${formatarParticipacao(totalMarcasUf > 0 ? (lider.total / totalMarcasUf) * 100 : 0)}% da frota da UF por marca).`
        : `Marcas de veículos mais registradas em ${nome} (${agg.uf}, ${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/estado/${uf}/marcas/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Quais marcas têm mais carros no ${nome} (${agg.uf})?`,
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} lidera em ${nome} (${agg.uf}) com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalMarcasUf > 0 ? (lider.total / totalMarcasUf) * 100 : 0)}% da frota da UF por marca (sem entradas genéricas do RENAVAM).`
            : `Consulte o ranking de marcas de ${nome} no Quantos Carros.`,
        },
        {
          pergunta: `Marcas de carros e veículos mais registradas em ${nome} (${agg.uf})?`,
          resposta:
            listaPrincipal.length >= 3
              ? `As três primeiras no recorte popular são ${listaPrincipal[0].nome} (${formatarNumero(listaPrincipal[0].total)}), ${listaPrincipal[1].nome} (${formatarNumero(listaPrincipal[1].total)}) e ${listaPrincipal[2].nome} (${formatarNumero(listaPrincipal[2].total)}). A tabela lista as principais marcas com quantidade e participação percentual.`
              : `A tabela desta página lista as principais marcas registradas em ${nome} com quantidade e participação percentual.`,
        },
        {
          pergunta: "Carros exclusivos e motos exclusivas aparecem juntos?",
          resposta:
            "Não. Carros exclusivos e Motos exclusivas ficam em seções distintas nesta página — nunca misturados nas listas.",
        },
      ];
      const mapDestaque = (m) => {
        const pct = totalMarcasUf > 0 ? (m.total / totalMarcasUf) * 100 : 0;
        const href = hrefMarcaNoEstado(m.slug, uf, {
          paginasMarcaEstado,
          slugsMarcaNacional,
          profundidade: 3,
        });
        return {
          rotulo: m.nome,
          total: m.total,
          quantidade: `${formatarNumero(m.total)} (${formatarParticipacao(pct)}%)`,
          ...(href ? { href } : {}),
        };
      };
      const destaques = listaPrincipal.map(mapDestaque);
      const linksOutrasDistEstadoMarcas = [
        { href: "../", rotulo: `Frota de ${nome}` },
        {
          href: "../modelos/",
          rotulo: `Modelos mais registrados ${locativoEstado(nome, agg.uf)}`,
        },
        ...linksTemasIrmaosTerritorio(
          "marcas",
          locativoEstado(nome, agg.uf),
        ).filter((l) => l.href !== "../modelos/"),
        {
          href: "../../../marcas/",
          rotulo: "Diretório de marcas no Brasil",
        },
        {
          href: "../../../rankings/marcas-mais-registradas/",
          rotulo: "Ranking nacional de marcas",
        },
        { href: "../../../brasil/", rotulo: "Frota nacional" },
      ];
      const secoesExtra = [
        {
          titulo: "Outras distribuições no estado",
          links: linksOutrasDistEstadoMarcas,
        },
      ];
      if (carrosExcUf.length) {
        secoesExtra.push({
          titulo: "Carros exclusivos",
          destaques: carrosExcUf.slice(0, TOP_DESTAQUES).map(mapDestaque),
        });
        secoesExtra.push({
          titulo: "Páginas de carros exclusivos",
          links: [
            {
              href: `../../../exclusivos/carros/${uf}/`,
              rotulo: "Carros exclusivos",
            },
            ...carrosExcUf.slice(0, TOP_DESTAQUES).flatMap((m) => {
              const href = hrefMarcaNoEstado(m.slug, uf, {
                paginasMarcaEstado,
                slugsMarcaNacional,
                profundidade: 3,
              });
              return href
                ? [
                    {
                      href,
                      rotulo: `${m.nome} (${formatarNumero(m.total)})`,
                    },
                  ]
                : [];
            }),
          ],
        });
      }
      if (motosExcUf.length) {
        secoesExtra.push({
          titulo: "Motos exclusivas",
          destaques: motosExcUf.slice(0, TOP_DESTAQUES).map(mapDestaque),
        });
        secoesExtra.push({
          titulo: "Páginas de motos exclusivas",
          links: [
            {
              href: `../../../exclusivos/motos/${uf}/`,
              rotulo: "Motos exclusivas",
            },
            ...motosExcUf.slice(0, TOP_DESTAQUES).flatMap((m) => {
              const href = hrefMarcaNoEstado(m.slug, uf, {
                paginasMarcaEstado,
                slugsMarcaNacional,
                profundidade: 3,
              });
              return href
                ? [
                    {
                      href,
                      rotulo: `${m.nome} (${formatarNumero(m.total)})`,
                    },
                  ]
                : [];
            }),
          ],
        });
      }
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: agg.total,
        kpiLider: lider
          ? {
              rotulo: `${lider.nome} — líder no estado`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/estado/${uf}/marcas`,
        destaquesTitulo: `Principais marcas em ${nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome, url: `${URL_BASE}/estado/${uf}/` },
          { nome: "Marcas", url: canonical },
        ],
        secoesExtra,
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: nome },
            { href: "../modelos/", rotulo: "Modelos mais registrados" },
            { href: "../../../marcas/", rotulo: "Diretório de marcas" },
            {
              href: "../../../rankings/marcas-mais-registradas/",
              rotulo: "Marcas no Brasil",
            },
            {
              href: `../../../exclusivos/carros/${uf}/`,
              rotulo: "Carros exclusivos",
            },
            {
              href: `../../../exclusivos/motos/${uf}/`,
              rotulo: "Motos exclusivas",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/estado/${uf}`,
              rotulo: "Abrir painel interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          linksDeSecoesExtra(secoesExtra),
        ),
        faq,
        datasetNome: `Marcas de veículos em ${nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(join(dirDist, `estado/${uf}/marcas/index.html`), html);
      pushUrl(canonical, "0.75");
      nEstadoMarcas += 1;
    }
  }

  // ——— Regiões × marcas (5; agregação mm/uf das UFs da região + indice.json) ———
  let nRegiaoMarcas = 0;
  {
    const slugsMarcaNacional = new Set(marcasSel.map((m) => m.slug));
    const dirUfMm = join(dirMm, "uf");
    for (const regiao of REGIOES) {
      /** @type {ReturnType<typeof agregarMarcasDoArquivoUf>[]} */
      const aggsUf = [];
      let totalFrotaRegiao = 0;
      const estadosReg = [];
      for (const ufUpper of regiao.ufs) {
        const agg = porUf.get(ufUpper);
        if (!agg) continue;
        totalFrotaRegiao += Number(agg.total) || 0;
        estadosReg.push(agg);
        const pathUf = join(dirUfMm, `${ufUpper}.json`);
        if (!existsSync(pathUf)) {
          throw new Error(
            `mm/uf/${ufUpper}.json ausente para página /regiao/${regiao.slug}/marcas/`,
          );
        }
        const cruUf = JSON.parse(readFileSync(pathUf, "utf8"));
        aggsUf.push(agregarMarcasDoArquivoUf(cruUf, indice));
      }
      estadosReg.sort(
        (a, b) =>
          b.total - a.total ||
          a.uf.localeCompare(b.uf) ||
          a.nome.localeCompare(b.nome, "pt-BR"),
      );
      const aggMarcas = agregarMarcasDaRegiao(aggsUf);
      if (!aggMarcas.marcas.length) {
        throw new Error(`marcas vazias na região ${regiao.slug}`);
      }
      const totalMarcasReg = aggMarcas.total;
      const populares = aggMarcas.marcas.filter(
        (m) => !ehMarcaCarroExclusivo(m.slug) && !ehMarcaMotoExclusiva(m.slug),
      );
      const carrosExcReg = aggMarcas.marcas.filter((m) =>
        ehMarcaCarroExclusivo(m.slug),
      );
      const motosExcReg = aggMarcas.marcas.filter((m) =>
        ehMarcaMotoExclusiva(m.slug),
      );
      const listaPrincipal = populares.slice(0, TOP_RANKINGS_ESPECIFICOS);
      const lider = listaPrincipal[0] ?? populares[0] ?? aggMarcas.marcas[0];
      const h1 = `Marcas de carros e veículos mais registradas no ${regiao.nome}`;
      const lead = `Ranking oficial das marcas com mais veículos registrados na região ${regiao.nome} em ${competenciaRotulo}, segundo a base oficial mensal do SENATRAN (marca/modelo RENAVAM agregado por UF). Carros exclusivos e motos exclusivas ficam em seções distintas.`;
      const descricao = lider
        ? `Marcas de carros e veículos mais registradas no ${regiao.nome} (${competenciaRotulo}, SENATRAN): ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades (${formatarParticipacao(totalMarcasReg > 0 ? (lider.total / totalMarcasReg) * 100 : 0)}% da frota da região por marca).`
        : `Marcas de veículos mais registradas no ${regiao.nome} (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/regiao/${regiao.slug}/marcas/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Quais marcas têm mais carros no ${regiao.nome}?`,
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} lidera na região ${regiao.nome} com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalMarcasReg > 0 ? (lider.total / totalMarcasReg) * 100 : 0)}% da frota da região por marca (sem entradas genéricas do RENAVAM).`
            : `Consulte o ranking de marcas do ${regiao.nome} no Quantos Carros.`,
        },
        {
          pergunta: `Marcas de carros e veículos mais registradas no ${regiao.nome}?`,
          resposta:
            listaPrincipal.length >= 3
              ? `As três primeiras no recorte popular são ${listaPrincipal[0].nome} (${formatarNumero(listaPrincipal[0].total)}), ${listaPrincipal[1].nome} (${formatarNumero(listaPrincipal[1].total)}) e ${listaPrincipal[2].nome} (${formatarNumero(listaPrincipal[2].total)}). A tabela lista as principais marcas com quantidade e participação percentual.`
              : `A tabela desta página lista as principais marcas registradas no ${regiao.nome} com quantidade e participação percentual.`,
        },
        {
          pergunta: `Quais estados formam a região ${regiao.nome}?`,
          resposta: `A região ${regiao.nome} reúne ${estadosReg
            .map((e) => `${e.nome} (${e.uf})`)
            .join(
              ", ",
            )}. Cada estado tem a própria página de marcas mais registradas.`,
        },
      ];
      const mapDestaque = (m) => {
        const pct = totalMarcasReg > 0 ? (m.total / totalMarcasReg) * 100 : 0;
        const href = hrefMarcaNaRegiao(m.slug, regiao.slug, {
          paginasMarcaRegiao,
          slugsMarcaNacional,
          profundidade: 3,
        });
        return {
          rotulo: m.nome,
          total: m.total,
          quantidade: `${formatarNumero(m.total)} (${formatarParticipacao(pct)}%)`,
          ...(href ? { href } : {}),
        };
      };
      const destaques = listaPrincipal.map(mapDestaque);
      const linksOutrasDistRegiaoMarcas = [
        { href: "../", rotulo: `Frota do ${regiao.nome}` },
        {
          href: "../modelos/",
          rotulo: `Modelos mais registrados no ${regiao.nome}`,
        },
        ...linksTemasIrmaosTerritorio("marcas", `no ${regiao.nome}`).filter(
          (l) => l.href !== "../modelos/",
        ),
        {
          href: "../../../marcas/",
          rotulo: "Diretório de marcas no Brasil",
        },
        {
          href: "../../../rankings/marcas-mais-registradas/",
          rotulo: "Ranking nacional de marcas",
        },
        { href: "../../../brasil/", rotulo: "Frota nacional" },
      ];
      const secoesExtra = [
        {
          titulo: "Outras distribuições na região",
          links: linksOutrasDistRegiaoMarcas,
        },
        {
          titulo: `Marcas por estado no ${regiao.nome}`,
          links: estadosReg.map((e) => ({
            href: `../../../estado/${e.uf.toLowerCase()}/marcas/`,
            rotulo: `${e.nome} (${e.uf})`,
          })),
        },
      ];
      if (carrosExcReg.length) {
        secoesExtra.push({
          titulo: "Carros exclusivos",
          destaques: carrosExcReg.slice(0, TOP_DESTAQUES).map(mapDestaque),
        });
        secoesExtra.push({
          titulo: "Páginas de carros exclusivos",
          links: [
            {
              href: `../../../exclusivos/carros/regiao/${regiao.slug}/`,
              rotulo: "Carros exclusivos",
            },
            ...carrosExcReg.slice(0, TOP_DESTAQUES).flatMap((m) => {
              const href = hrefMarcaNaRegiao(m.slug, regiao.slug, {
                paginasMarcaRegiao,
                slugsMarcaNacional,
                profundidade: 3,
              });
              return href
                ? [
                    {
                      href,
                      rotulo: `${m.nome} (${formatarNumero(m.total)})`,
                    },
                  ]
                : [];
            }),
          ],
        });
      }
      if (motosExcReg.length) {
        secoesExtra.push({
          titulo: "Motos exclusivas",
          destaques: motosExcReg.slice(0, TOP_DESTAQUES).map(mapDestaque),
        });
        secoesExtra.push({
          titulo: "Páginas de motos exclusivas",
          links: [
            {
              href: `../../../exclusivos/motos/regiao/${regiao.slug}/`,
              rotulo: "Motos exclusivas",
            },
            ...motosExcReg.slice(0, TOP_DESTAQUES).flatMap((m) => {
              const href = hrefMarcaNaRegiao(m.slug, regiao.slug, {
                paginasMarcaRegiao,
                slugsMarcaNacional,
                profundidade: 3,
              });
              return href
                ? [
                    {
                      href,
                      rotulo: `${m.nome} (${formatarNumero(m.total)})`,
                    },
                  ]
                : [];
            }),
          ],
        });
      }
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: totalFrotaRegiao,
        kpiLider: lider
          ? {
              rotulo: `${lider.nome} — líder na região`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/regiao/${regiao.slug}/marcas`,
        destaquesTitulo: `Principais marcas no ${regiao.nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          {
            nome: regiao.nome,
            url: `${URL_BASE}/regiao/${regiao.slug}/`,
          },
          { nome: "Marcas mais registradas", url: canonical },
        ],
        secoesExtra,
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: regiao.nome },
            { href: "../modelos/", rotulo: "Modelos mais registrados" },
            { href: "../../../marcas/", rotulo: "Diretório de marcas" },
            {
              href: "../../../rankings/marcas-mais-registradas/",
              rotulo: "Marcas no Brasil",
            },
            {
              href: `../../../exclusivos/carros/regiao/${regiao.slug}/`,
              rotulo: "Carros exclusivos",
            },
            {
              href: `../../../exclusivos/motos/regiao/${regiao.slug}/`,
              rotulo: "Motos exclusivas",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/regiao/${regiao.slug}`,
              rotulo: "Explorar no mapa interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          linksDeSecoesExtra(secoesExtra),
        ),
        faq,
        datasetNome: `Marcas de veículos no ${regiao.nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `regiao/${regiao.slug}/marcas/index.html`),
        html,
      );
      pushUrl(canonical, "0.8");
      nRegiaoMarcas += 1;
    }
  }

  // ——— Estados × modelos (27 UFs; mm/uf/<UF>.json + indice.json) ———
  let nEstadoModelos = 0;
  {
    const chavesModeloNacional = new Set(
      modelosSel.map((m) => `${m.marcaSlug}/${m.slug}`),
    );
    const dirUfMm = join(dirMm, "uf");
    for (const agg of porUf.values()) {
      const uf = agg.uf.toLowerCase();
      const nome = agg.nome;
      const pathUf = join(dirUfMm, `${agg.uf}.json`);
      if (!existsSync(pathUf)) {
        throw new Error(
          `mm/uf/${agg.uf}.json ausente para página /estado/${uf}/modelos/`,
        );
      }
      const cruUf = JSON.parse(readFileSync(pathUf, "utf8"));
      const aggModelos = agregarModelosDoArquivoUf(cruUf, indice);
      if (!aggModelos.modelos.length) {
        throw new Error(`modelos vazios em mm/uf/${agg.uf}.json`);
      }
      const totalModelosUf = aggModelos.total;
      const listaPrincipal = aggModelos.modelos.slice(
        0,
        TOP_RANKINGS_ESPECIFICOS,
      );
      const lider = listaPrincipal[0] ?? aggModelos.modelos[0];
      const emEstado = locativoEstado(nome, agg.uf);
      const emUf = locativoUf(agg.uf);
      const h1 = `Modelos de carros e veículos mais registrados em ${nome} (${agg.uf})`;
      const lead = `Ranking oficial dos modelos com mais veículos registrados ${emEstado} (${agg.uf}) em ${competenciaRotulo}, segundo a base oficial mensal do SENATRAN (marca/modelo RENAVAM). Entradas genéricas do RENAVAM ficam de fora.`;
      const descricao = lider
        ? `Carros e modelos mais comuns ${emEstado} (${agg.uf}, ${competenciaRotulo}, SENATRAN): ${lider.marcaNome} ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades (${formatarParticipacao(totalModelosUf > 0 ? (lider.total / totalModelosUf) * 100 : 0)}% da frota da UF por modelo).`
        : `Modelos de veículos mais registrados ${emEstado} (${agg.uf}, ${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/estado/${uf}/modelos/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Quais os carros mais comuns ${emEstado}?`,
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.marcaNome} ${lider.nome} lidera ${emEstado} (${agg.uf}) com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalModelosUf > 0 ? (lider.total / totalModelosUf) * 100 : 0)}% da frota da UF por modelo (sem entradas genéricas do RENAVAM).`
            : `Consulte o ranking de modelos de ${nome} no Quantos Carros.`,
        },
        {
          pergunta: `Quais os modelos mais registrados ${emUf}?`,
          resposta:
            listaPrincipal.length >= 3
              ? `Os três primeiros ${emUf} são ${listaPrincipal[0].marcaNome} ${listaPrincipal[0].nome} (${formatarNumero(listaPrincipal[0].total)}), ${listaPrincipal[1].marcaNome} ${listaPrincipal[1].nome} (${formatarNumero(listaPrincipal[1].total)}) e ${listaPrincipal[2].marcaNome} ${listaPrincipal[2].nome} (${formatarNumero(listaPrincipal[2].total)}). A tabela lista os principais modelos com quantidade e participação percentual.`
              : `A tabela desta página lista os principais modelos registrados ${emEstado} com quantidade e participação percentual.`,
        },
        {
          pergunta: `As listas de modelos ${emUf} incluem entradas genéricas do RENAVAM?`,
          resposta:
            "Não. Entradas genéricas do RENAVAM sem nome útil de modelo são omitidas deste ranking, dos destaques e do FAQ.",
        },
      ];
      const destaques = listaPrincipal.map((m) => {
        const pct = totalModelosUf > 0 ? (m.total / totalModelosUf) * 100 : 0;
        const href = hrefModeloNoEstado(m.marcaSlug, m.slug, uf, {
          paginasModeloEstado,
          chavesModeloNacional,
          profundidade: 3,
        });
        return {
          rotulo: `${m.marcaNome} ${m.nome}`,
          total: m.total,
          quantidade: `${formatarNumero(m.total)} (${formatarParticipacao(pct)}%)`,
          ...(href ? { href } : {}),
        };
      });
      const linksOutrasDistEstadoModelos = [
        { href: "../", rotulo: `Frota de ${nome}` },
        {
          href: "../marcas/",
          rotulo: `Marcas mais registradas ${emEstado}`,
        },
        ...linksTemasIrmaosTerritorio(
          "modelos",
          locativoEstado(nome, agg.uf),
        ).filter((l) => l.href !== "../marcas/"),
        {
          href: "../../../modelos/",
          rotulo: "Diretório de modelos no Brasil",
        },
        { href: "../../../brasil/", rotulo: "Frota nacional" },
      ];
      const secoesExtra = [
        {
          titulo: "Outras distribuições no estado",
          links: linksOutrasDistEstadoModelos,
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: agg.total,
        kpiLider: lider
          ? {
              rotulo: `${lider.marcaNome} ${lider.nome} — líder no estado`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/estado/${uf}/modelos`,
        destaquesTitulo: `Principais modelos ${emEstado}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          { nome, url: `${URL_BASE}/estado/${uf}/` },
          { nome: "Modelos mais registrados", url: canonical },
        ],
        secoesExtra,
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: nome },
            { href: "../marcas/", rotulo: "Marcas mais registradas" },
            { href: "../../../modelos/", rotulo: "Diretório de modelos" },
            {
              href: `../../../exclusivos/carros/${uf}/`,
              rotulo: "Carros exclusivos",
            },
            {
              href: `../../../exclusivos/motos/${uf}/`,
              rotulo: "Motos exclusivas",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/estado/${uf}`,
              rotulo: "Abrir painel interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          linksOutrasDistEstadoModelos,
        ),
        faq,
        datasetNome: `Modelos de veículos ${emEstado} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(join(dirDist, `estado/${uf}/modelos/index.html`), html);
      pushUrl(canonical, "0.75");
      nEstadoModelos += 1;
    }
  }

  // ——— Regiões × modelos (5; agregação mm/uf das UFs da região + indice.json) ———
  let nRegiaoModelos = 0;
  {
    const chavesModeloNacional = new Set(
      modelosSel.map((m) => `${m.marcaSlug}/${m.slug}`),
    );
    const dirUfMm = join(dirMm, "uf");
    for (const regiao of REGIOES) {
      /** @type {ReturnType<typeof agregarModelosDoArquivoUf>[]} */
      const aggsUf = [];
      let totalFrotaRegiao = 0;
      const estadosReg = [];
      for (const ufUpper of regiao.ufs) {
        const agg = porUf.get(ufUpper);
        if (!agg) continue;
        totalFrotaRegiao += Number(agg.total) || 0;
        estadosReg.push(agg);
        const pathUf = join(dirUfMm, `${ufUpper}.json`);
        if (!existsSync(pathUf)) {
          throw new Error(
            `mm/uf/${ufUpper}.json ausente para página /regiao/${regiao.slug}/modelos/`,
          );
        }
        const cruUf = JSON.parse(readFileSync(pathUf, "utf8"));
        aggsUf.push(agregarModelosDoArquivoUf(cruUf, indice));
      }
      estadosReg.sort(
        (a, b) =>
          b.total - a.total ||
          a.uf.localeCompare(b.uf) ||
          a.nome.localeCompare(b.nome, "pt-BR"),
      );
      const aggModelos = agregarModelosDaRegiao(aggsUf);
      if (!aggModelos.modelos.length) {
        throw new Error(`modelos vazios na região ${regiao.slug}`);
      }
      const totalModelosReg = aggModelos.total;
      const listaPrincipal = aggModelos.modelos.slice(
        0,
        TOP_RANKINGS_ESPECIFICOS,
      );
      const lider = listaPrincipal[0] ?? aggModelos.modelos[0];
      const h1 = `Modelos de carros e veículos mais registrados no ${regiao.nome}`;
      const lead = `Ranking oficial dos modelos com mais veículos registrados na região ${regiao.nome} em ${competenciaRotulo}, segundo a base oficial mensal do SENATRAN (marca/modelo RENAVAM agregado por UF). Entradas genéricas do RENAVAM ficam de fora.`;
      const descricao = lider
        ? `Carros e modelos mais comuns no ${regiao.nome} (${competenciaRotulo}, SENATRAN): ${lider.marcaNome} ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades (${formatarParticipacao(totalModelosReg > 0 ? (lider.total / totalModelosReg) * 100 : 0)}% da frota da região por modelo).`
        : `Modelos de veículos mais registrados no ${regiao.nome} (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/regiao/${regiao.slug}/modelos/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Quais os carros mais comuns no ${regiao.nome}?`,
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.marcaNome} ${lider.nome} lidera na região ${regiao.nome} com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalModelosReg > 0 ? (lider.total / totalModelosReg) * 100 : 0)}% da frota da região por modelo (sem entradas genéricas do RENAVAM).`
            : `Consulte o ranking de modelos do ${regiao.nome} no Quantos Carros.`,
        },
        {
          pergunta: `Quais os modelos mais registrados no ${regiao.nome}?`,
          resposta:
            listaPrincipal.length >= 3
              ? `Os três primeiros no ${regiao.nome} são ${listaPrincipal[0].marcaNome} ${listaPrincipal[0].nome} (${formatarNumero(listaPrincipal[0].total)}), ${listaPrincipal[1].marcaNome} ${listaPrincipal[1].nome} (${formatarNumero(listaPrincipal[1].total)}) e ${listaPrincipal[2].marcaNome} ${listaPrincipal[2].nome} (${formatarNumero(listaPrincipal[2].total)}). A tabela lista os principais modelos com quantidade e participação percentual.`
              : `A tabela desta página lista os principais modelos registrados no ${regiao.nome} com quantidade e participação percentual.`,
        },
        {
          pergunta: `Quais estados formam a região ${regiao.nome}?`,
          resposta: `A região ${regiao.nome} reúne ${estadosReg
            .map((e) => `${e.nome} (${e.uf})`)
            .join(
              ", ",
            )}. Cada estado tem a própria página de modelos mais registrados.`,
        },
      ];
      const destaques = listaPrincipal.map((m) => {
        const pct = totalModelosReg > 0 ? (m.total / totalModelosReg) * 100 : 0;
        const href = hrefModelo(m.marcaSlug, m.slug, {
          chavesModeloNacional,
          profundidade: 3,
        });
        return {
          rotulo: `${m.marcaNome} ${m.nome}`,
          total: m.total,
          quantidade: `${formatarNumero(m.total)} (${formatarParticipacao(pct)}%)`,
          ...(href ? { href } : {}),
        };
      });
      const linksOutrasDistRegiaoModelos = [
        { href: "../", rotulo: `Frota do ${regiao.nome}` },
        {
          href: "../marcas/",
          rotulo: `Marcas mais registradas no ${regiao.nome}`,
        },
        ...linksTemasIrmaosTerritorio("modelos", `no ${regiao.nome}`).filter(
          (l) => l.href !== "../marcas/",
        ),
        {
          href: "../../../modelos/",
          rotulo: "Diretório de modelos no Brasil",
        },
        { href: "../../../brasil/", rotulo: "Frota nacional" },
      ];
      const secoesExtra = [
        {
          titulo: "Outras distribuições na região",
          links: linksOutrasDistRegiaoModelos,
        },
        {
          titulo: `Modelos por estado no ${regiao.nome}`,
          links: estadosReg.map((e) => ({
            href: `../../../estado/${e.uf.toLowerCase()}/modelos/`,
            rotulo: `${e.nome} (${e.uf})`,
          })),
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: totalFrotaRegiao,
        kpiLider: lider
          ? {
              rotulo: `${lider.marcaNome} ${lider.nome} — líder na região`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/regiao/${regiao.slug}/modelos`,
        destaquesTitulo: `Principais modelos no ${regiao.nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          {
            nome: regiao.nome,
            url: `${URL_BASE}/regiao/${regiao.slug}/`,
          },
          { nome: "Modelos mais registrados", url: canonical },
        ],
        secoesExtra,
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: regiao.nome },
            { href: "../marcas/", rotulo: "Marcas mais registradas" },
            { href: "../../../modelos/", rotulo: "Diretório de modelos" },
            {
              href: `../../../exclusivos/carros/regiao/${regiao.slug}/`,
              rotulo: "Carros exclusivos",
            },
            {
              href: `../../../exclusivos/motos/regiao/${regiao.slug}/`,
              rotulo: "Motos exclusivas",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/regiao/${regiao.slug}`,
              rotulo: "Explorar no mapa interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          linksOutrasDistRegiaoModelos,
        ),
        faq,
        datasetNome: `Modelos de veículos no ${regiao.nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `regiao/${regiao.slug}/modelos/index.html`),
        html,
      );
      pushUrl(canonical, "0.8");
      nRegiaoModelos += 1;
    }
  }

  // ——— Regiões × combustível (5; d_combustivel / dim/nacional.ufs ≡ dim/uf) ———
  let nRegiaoCombustivel = 0;
  {
    const dimsMeta = dimMeta?.dimensoes ?? {};
    const catsCombustivel = dimsMeta.combustivel?.categorias ?? [];
    const ufsDim = dimNacional?.ufs ?? {};
    for (const regiao of REGIOES) {
      const estadosReg = [];
      const valores = new Array(catsCombustivel.length).fill(0);
      for (const ufUpper of regiao.ufs) {
        const agg = porUf.get(ufUpper);
        if (!agg) continue;
        estadosReg.push(agg);
        const dimUf = ufsDim[ufUpper];
        if (!dimUf?.combustivel) {
          throw new Error(
            `dim/nacional.json sem combustível (d_combustivel) para UF ${ufUpper} (região ${regiao.slug})`,
          );
        }
        if (dimUf.combustivel.length !== catsCombustivel.length) {
          throw new Error(
            `combustível de ${ufUpper}: ${dimUf.combustivel.length} valores para ${catsCombustivel.length} categorias`,
          );
        }
        for (let i = 0; i < catsCombustivel.length; i++) {
          valores[i] += Number(dimUf.combustivel[i]) || 0;
        }
      }
      estadosReg.sort(
        (a, b) =>
          b.total - a.total ||
          a.uf.localeCompare(b.uf) ||
          a.nome.localeCompare(b.nome, "pt-BR"),
      );
      const itensCombustivel = itensDimDensa(valores, catsCombustivel);
      if (!itensCombustivel.length) {
        throw new Error(`combustível vazio na região ${regiao.slug}`);
      }
      const totalCombustivelReg = itensCombustivel.reduce(
        (s, c) => s + c.total,
        0,
      );
      // KPI = frota total oficial da região (soma das UFs); % da tabela = soma da dimensão.
      const totalFrotaRegiao = estadosReg.reduce(
        (s, e) => s + (Number(e.total) || 0),
        0,
      );
      const lider = itensCombustivel[0];
      const qFlex = qtdSlugDim(itensCombustivel, "alcool-gasolina");
      const qGasolina = qtdSlugDim(itensCombustivel, "gasolina");
      const qDiesel = qtdSlugDim(itensCombustivel, "diesel");
      const qEletricos = somaSlugsDim(itensCombustivel, [
        "eletrico",
        "eletrico-fonte-externa",
        "eletrico-fonte-interna",
      ]);
      const qHibridos = somaSlugsDim(itensCombustivel, [
        "gasolina-eletrico",
        "gasolina-alcool-eletrico",
        "hibrido",
        "hibrido-plug-in",
        "diesel-eletrico",
        "etanol-eletrico",
        "hibrido-gas-natural-veicular",
      ]);
      const h1 = `Quantos carros elétricos, híbridos, flex e a gasolina existem no ${regiao.nome}`;
      const lead = `Distribuição oficial da frota da região ${regiao.nome} por combustível em ${competenciaRotulo}, segundo dados abertos do SENATRAN.`;
      const descricao = lider
        ? `Frota por combustível no ${regiao.nome} (${competenciaRotulo}, SENATRAN): ${lider.rotulo} lidera com ${formatarNumero(lider.total)}. Elétricos, híbridos, flex, gasolina e diesel com números oficiais.`
        : `Distribuição oficial da frota por combustível no ${regiao.nome} (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/regiao/${regiao.slug}/combustivel/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Qual o combustível mais comum nos veículos do ${regiao.nome}?`,
          resposta: lider
            ? `${lider.rotulo} lidera com ${formatarNumero(lider.total)} veículos registrados no ${regiao.nome} — ${formatarParticipacao(totalCombustivelReg > 0 ? (lider.total / totalCombustivelReg) * 100 : 0)}% da frota da região por combustível (${competenciaRotulo}, SENATRAN).`
            : `Consulte a tabela oficial de combustível do ${regiao.nome} no Quantos Carros.`,
        },
        ...(qEletricos > 0 || qHibridos > 0
          ? [
              {
                pergunta: `Quantos carros elétricos há no ${regiao.nome}?`,
                resposta: `Segundo a SENATRAN (${competenciaRotulo}), no ${regiao.nome} há ${formatarNumero(qEletricos)} veículos em categorias elétricas oficiais e ${formatarNumero(qHibridos)} em categorias híbridas oficiais, com base nos registros oficiais de combustíveis da SENATRAN.`,
              },
            ]
          : []),
        {
          pergunta: `Quantos carros elétricos, híbridos, flex e a gasolina existem no ${regiao.nome}?`,
          resposta: `Segundo a SENATRAN (${competenciaRotulo}): flex (álcool/gasolina) ${formatarNumero(qFlex)}; gasolina ${formatarNumero(qGasolina)}; diesel ${formatarNumero(qDiesel)}; elétricos (categorias elétricas oficiais) ${formatarNumero(qEletricos)}; híbridos (categorias híbridas oficiais) ${formatarNumero(qHibridos)}. Totais com base nos registros oficiais de combustíveis da SENATRAN para as UFs da região.`,
        },
        {
          pergunta: `Quais estados formam a região ${regiao.nome}?`,
          resposta: `A região ${regiao.nome} reúne ${estadosReg
            .map((e) => `${e.nome} (${e.uf})`)
            .join(
              ", ",
            )}. Cada estado tem a própria página de frota por combustível.`,
        },
      ];
      const destaques = itensCombustivel.map((c) => {
        const pct =
          totalCombustivelReg > 0 ? (c.total / totalCombustivelReg) * 100 : 0;
        return {
          rotulo: c.rotulo,
          total: c.total,
          quantidade: `${formatarNumero(c.total)} (${formatarParticipacao(pct)}%)`,
        };
      });
      const linksOutrasDistRegiao = [
        { href: "../", rotulo: `Frota do ${regiao.nome}` },
        ...linksTemasIrmaosTerritorio("combustivel", `no ${regiao.nome}`),
        {
          href: "../../../brasil/combustivel/",
          rotulo: "Frota por combustível no Brasil",
        },
        { href: "../../../brasil/", rotulo: "Frota nacional" },
      ];
      const secoesExtra = [
        {
          titulo: "Outras distribuições na região",
          links: linksOutrasDistRegiao,
        },
        {
          titulo: `Combustível por estado no ${regiao.nome}`,
          links: estadosReg.map((e) => ({
            href: `../../../estado/${e.uf.toLowerCase()}/combustivel/`,
            rotulo: `${e.nome} (${e.uf})`,
          })),
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        // KPI "Total de veículos" = frota oficial da região (hub /regiao/<slug>/);
        // percentuais da tabela usam totalCombustivelReg (soma da dimensão).
        total: totalFrotaRegiao,
        kpiLider: lider
          ? {
              rotulo: `${lider.rotulo} — líder na região`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/regiao/${regiao.slug}/combustivel`,
        destaquesTitulo: `Frota por combustível no ${regiao.nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          {
            nome: regiao.nome,
            url: `${URL_BASE}/regiao/${regiao.slug}/`,
          },
          { nome: "Combustível", url: canonical },
        ],
        secoesExtra,
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: regiao.nome },
            { href: "../marcas/", rotulo: "Marcas mais registradas" },
            { href: "../modelos/", rotulo: "Modelos mais registrados" },
            { href: "../cores/", rotulo: "Frota por cor" },
            {
              href: "../ano-fabricacao/",
              rotulo: "Frota por ano de fabricação",
            },
            {
              href: "../tipos-de-veiculos/",
              rotulo: "Frota por tipo de veículo",
            },
            {
              href: "../../../brasil/combustivel/",
              rotulo: "Combustível no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/regiao/${regiao.slug}`,
              rotulo: "Explorar no mapa interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          linksOutrasDistRegiao,
        ),
        faq,
        datasetNome: `Frota por combustível no ${regiao.nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `regiao/${regiao.slug}/combustivel/index.html`),
        html,
      );
      pushUrl(canonical, "0.8");
      nRegiaoCombustivel += 1;
    }
  }

  // ——— Regiões × cores (5; c_cor / dim/nacional.ufs ≡ dim/uf) ———
  let nRegiaoCores = 0;
  {
    const dimsMeta = dimMeta?.dimensoes ?? {};
    const catsCor = dimsMeta.cor?.categorias ?? [];
    const ufsDim = dimNacional?.ufs ?? {};
    for (const regiao of REGIOES) {
      const estadosReg = [];
      const valores = new Array(catsCor.length).fill(0);
      for (const ufUpper of regiao.ufs) {
        const agg = porUf.get(ufUpper);
        if (!agg) continue;
        estadosReg.push(agg);
        const dimUf = ufsDim[ufUpper];
        if (!dimUf?.cor) {
          throw new Error(
            `dim/nacional.json sem cor (c_cor) para UF ${ufUpper} (região ${regiao.slug})`,
          );
        }
        if (dimUf.cor.length !== catsCor.length) {
          throw new Error(
            `cor de ${ufUpper}: ${dimUf.cor.length} valores para ${catsCor.length} categorias`,
          );
        }
        for (let i = 0; i < catsCor.length; i++) {
          valores[i] += Number(dimUf.cor[i]) || 0;
        }
      }
      estadosReg.sort(
        (a, b) =>
          b.total - a.total ||
          a.uf.localeCompare(b.uf) ||
          a.nome.localeCompare(b.nome, "pt-BR"),
      );
      const itensCores = itensDimDensa(valores, catsCor);
      if (!itensCores.length) {
        throw new Error(`cores vazias na região ${regiao.slug}`);
      }
      const totalCoresReg = itensCores.reduce((s, c) => s + c.total, 0);
      // KPI = frota total oficial da região (soma das UFs); % da tabela = soma da dimensão.
      const totalFrotaRegiao = estadosReg.reduce(
        (s, e) => s + (Number(e.total) || 0),
        0,
      );
      const lider = itensCores[0];
      const qBranca = qtdSlugDim(itensCores, "branca");
      const qPreta = qtdSlugDim(itensCores, "preta");
      const qPrata = qtdSlugDim(itensCores, "prata");
      const h1 = `Qual a cor de carro mais comum no ${regiao.nome}`;
      const lead = `Distribuição oficial da frota da região ${regiao.nome} por cor em ${competenciaRotulo}, segundo dados abertos do SENATRAN.`;
      const descricao = lider
        ? `Cor de carro mais comum no ${regiao.nome} (${competenciaRotulo}, SENATRAN): ${lider.rotulo} com ${formatarNumero(lider.total)} veículos (${formatarParticipacao(totalCoresReg > 0 ? (lider.total / totalCoresReg) * 100 : 0)}% da frota da região por cor).`
        : `Distribuição oficial das cores da frota no ${regiao.nome} (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/regiao/${regiao.slug}/cores/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Qual a cor de carro mais comum no ${regiao.nome}?`,
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}), a cor mais registrada no ${regiao.nome} é ${lider.rotulo}, com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalCoresReg > 0 ? (lider.total / totalCoresReg) * 100 : 0)}% da frota da região por cor.`
            : `Consulte a distribuição oficial de cores do ${regiao.nome} no Quantos Carros.`,
        },
        ...(qBranca > 0
          ? [
              {
                pergunta: `Quantos veículos brancos há no ${regiao.nome}?`,
                resposta: `Segundo a SENATRAN (${competenciaRotulo}), no ${regiao.nome} há ${formatarNumero(qBranca)} veículos na cor branca, com base nos registros oficiais de cores da SENATRAN.`,
              },
            ]
          : []),
        {
          pergunta: `Quais são as cores de veículos mais registradas no ${regiao.nome}?`,
          resposta:
            itensCores.length >= 3
              ? `Após ${itensCores[0].rotulo}, vêm ${itensCores[1].rotulo} (${formatarNumero(itensCores[1].total)}) e ${itensCores[2].rotulo} (${formatarNumero(itensCores[2].total)}). A tabela desta página lista todas as cores oficiais com frota positiva na região. Branca: ${formatarNumero(qBranca)}; preta: ${formatarNumero(qPreta)}; prata: ${formatarNumero(qPrata)}.`
              : `A tabela desta página lista todas as cores oficiais com frota positiva no ${regiao.nome}.`,
        },
        {
          pergunta: `Quais estados formam a região ${regiao.nome}?`,
          resposta: `A região ${regiao.nome} reúne ${estadosReg
            .map((e) => `${e.nome} (${e.uf})`)
            .join(", ")}. Cada estado tem a própria página de frota por cor.`,
        },
      ];
      const destaques = itensCores.map((c) => {
        const pct = totalCoresReg > 0 ? (c.total / totalCoresReg) * 100 : 0;
        return {
          rotulo: c.rotulo,
          total: c.total,
          quantidade: `${formatarNumero(c.total)} (${formatarParticipacao(pct)}%)`,
        };
      });
      const linksOutrasDistRegiao = [
        { href: "../", rotulo: `Frota do ${regiao.nome}` },
        ...linksTemasIrmaosTerritorio("cores", `no ${regiao.nome}`),
        {
          href: "../../../brasil/cores/",
          rotulo: "Frota por cor no Brasil",
        },
        { href: "../../../brasil/", rotulo: "Frota nacional" },
      ];
      const secoesExtra = [
        {
          titulo: "Outras distribuições na região",
          links: linksOutrasDistRegiao,
        },
        {
          titulo: `Cores por estado no ${regiao.nome}`,
          links: estadosReg.map((e) => ({
            href: `../../../estado/${e.uf.toLowerCase()}/cores/`,
            rotulo: `${e.nome} (${e.uf})`,
          })),
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        // KPI "Total de veículos" = frota oficial da região (hub /regiao/<slug>/);
        // percentuais da tabela usam totalCoresReg (soma da dimensão).
        total: totalFrotaRegiao,
        kpiLider: lider
          ? {
              rotulo: `${lider.rotulo} — líder na região`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/regiao/${regiao.slug}/cores`,
        destaquesTitulo: `Frota por cor no ${regiao.nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          {
            nome: regiao.nome,
            url: `${URL_BASE}/regiao/${regiao.slug}/`,
          },
          { nome: "Cores", url: canonical },
        ],
        secoesExtra,
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: regiao.nome },
            { href: "../marcas/", rotulo: "Marcas mais registradas" },
            { href: "../modelos/", rotulo: "Modelos mais registrados" },
            { href: "../combustivel/", rotulo: "Frota por combustível" },
            {
              href: "../ano-fabricacao/",
              rotulo: "Frota por ano de fabricação",
            },
            {
              href: "../tipos-de-veiculos/",
              rotulo: "Frota por tipo de veículo",
            },
            {
              href: "../../../brasil/cores/",
              rotulo: "Cores no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/regiao/${regiao.slug}`,
              rotulo: "Explorar no mapa interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          linksOutrasDistRegiao,
        ),
        faq,
        datasetNome: `Frota por cor no ${regiao.nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `regiao/${regiao.slug}/cores/index.html`),
        html,
      );
      pushUrl(canonical, "0.8");
      nRegiaoCores += 1;
    }
  }

  // ——— Regiões × ano de fabricação (5; f_ano_fab_mod / dim/nacional.ufs ≡ dim/uf) ———
  let nRegiaoAnoFabricacao = 0;
  {
    const ufsDim = dimNacional?.ufs ?? {};
    for (const regiao of REGIOES) {
      const estadosReg = [];
      const mapaAnos = new Map();
      for (const ufUpper of regiao.ufs) {
        const agg = porUf.get(ufUpper);
        if (!agg) continue;
        estadosReg.push(agg);
        const dimUf = ufsDim[ufUpper];
        if (!dimUf?.ano_fabricacao) {
          throw new Error(
            `dim/nacional.json sem ano_fabricacao (f_ano_fab_mod) para UF ${ufUpper} (região ${regiao.slug})`,
          );
        }
        const mapaUf = lerSequenciasAnos(dimUf.ano_fabricacao);
        for (const [ano, qtd] of mapaUf) {
          const n = Number(qtd) || 0;
          if (n <= 0) continue;
          mapaAnos.set(ano, (mapaAnos.get(ano) || 0) + n);
        }
      }
      estadosReg.sort(
        (a, b) =>
          b.total - a.total ||
          a.uf.localeCompare(b.uf) ||
          a.nome.localeCompare(b.nome, "pt-BR"),
      );
      const itensAnosReg = [];
      for (const [ano, total] of mapaAnos) {
        if (total <= 0) continue;
        itensAnosReg.push({
          ano,
          rotulo: ano === 0 ? "Sem ano informado" : String(ano),
          total,
        });
      }
      itensAnosReg.sort((a, b) => {
        if (a.ano === 0) return 1;
        if (b.ano === 0) return -1;
        return b.ano - a.ano;
      });
      if (!itensAnosReg.length) {
        throw new Error(`ano de fabricação vazio na região ${regiao.slug}`);
      }
      const totalAnosReg = itensAnosReg.reduce((s, a) => s + a.total, 0);
      // KPI = frota total oficial da região (soma das UFs); % da tabela = soma da dimensão.
      const totalFrotaRegiao = estadosReg.reduce(
        (s, e) => s + (Number(e.total) || 0),
        0,
      );
      const comAno = itensAnosReg.filter((a) => a.ano > 0);
      const lider = [...comAno].sort(
        (a, b) => b.total - a.total || b.ano - a.ano,
      )[0];
      const maisRecente = comAno[0];
      const semAno = itensAnosReg.find((a) => a.ano === 0);
      const h1 = `Qual a idade da frota de veículos no ${regiao.nome} (por ano de fabricação)`;
      const lead = `Distribuição oficial da frota da região ${regiao.nome} por ano de fabricação em ${competenciaRotulo}, segundo dados abertos do SENATRAN.`;
      const descricao = lider
        ? `Idade da frota no ${regiao.nome} por ano de fabricação (${competenciaRotulo}, SENATRAN): o ano ${lider.rotulo} concentra ${formatarNumero(lider.total)} veículos (${formatarParticipacao(totalAnosReg > 0 ? (lider.total / totalAnosReg) * 100 : 0)}% da frota da região).`
        : `Distribuição oficial por ano de fabricação no ${regiao.nome} (${competenciaRotulo}, SENATRAN).`;
      const canonical = `${URL_BASE}/regiao/${regiao.slug}/ano-fabricacao/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Qual o ano de fabricação mais comum na frota do ${regiao.nome}?`,
          resposta: lider
            ? `Segundo a SENATRAN (${competenciaRotulo}), o ano de fabricação com mais veículos no ${regiao.nome} é ${lider.rotulo}, com ${formatarNumero(lider.total)} — ${formatarParticipacao(totalAnosReg > 0 ? (lider.total / totalAnosReg) * 100 : 0)}% da frota da região por ano de fabricação${
                maisRecente
                  ? `; o ano mais recente com registros é ${maisRecente.rotulo} (${formatarNumero(maisRecente.total)})`
                  : ""
              }.`
            : `Consulte a tabela oficial de ano de fabricação do ${regiao.nome} no Quantos Carros.`,
        },
        {
          pergunta: `Qual a idade da frota de veículos no ${regiao.nome}?`,
          resposta: lider
            ? `Pelos anos de fabricação SENATRAN (${competenciaRotulo}), o ano com mais veículos no ${regiao.nome} é ${lider.rotulo} (${formatarNumero(lider.total)}).`
            : `Consulte a distribuição oficial por ano de fabricação do ${regiao.nome} no Quantos Carros.`,
        },
        ...(semAno
          ? [
              {
                pergunta: `O que significa “Sem ano informado” na frota do ${regiao.nome}?`,
                resposta: `Há ${formatarNumero(semAno.total)} veículos sem ano de fabricação válido no ${regiao.nome} nos dados SENATRAN (ano 0 na sequência oficial).`,
              },
            ]
          : []),
        {
          pergunta: `Quais estados formam a região ${regiao.nome}?`,
          resposta: `A região ${regiao.nome} reúne ${estadosReg
            .map((e) => `${e.nome} (${e.uf})`)
            .join(
              ", ",
            )}. Cada estado tem a própria página de frota por ano de fabricação.`,
        },
      ];
      const destaques = itensAnosReg.map((a) => {
        const pct = totalAnosReg > 0 ? (a.total / totalAnosReg) * 100 : 0;
        return {
          rotulo: a.rotulo,
          total: a.total,
          quantidade: `${formatarNumero(a.total)} (${formatarParticipacao(pct)}%)`,
        };
      });
      const linksOutrasDistRegiao = [
        { href: "../", rotulo: `Frota do ${regiao.nome}` },
        ...linksTemasIrmaosTerritorio("ano-fabricacao", `no ${regiao.nome}`),
        {
          href: "../../../brasil/ano-fabricacao/",
          rotulo: "Frota por ano de fabricação no Brasil",
        },
        { href: "../../../brasil/", rotulo: "Frota nacional" },
      ];
      const secoesExtra = [
        {
          titulo: "Outras distribuições na região",
          links: linksOutrasDistRegiao,
        },
        {
          titulo: `Ano de fabricação por estado no ${regiao.nome}`,
          links: estadosReg.map((e) => ({
            href: `../../../estado/${e.uf.toLowerCase()}/ano-fabricacao/`,
            rotulo: `${e.nome} (${e.uf})`,
          })),
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        // KPI "Total de veículos" = frota oficial da região (hub /regiao/<slug>/);
        // percentuais da tabela usam totalAnosReg (soma da dimensão).
        total: totalFrotaRegiao,
        kpiLider: lider
          ? {
              rotulo: `Ano ${lider.rotulo} — líder na região`,
              total: lider.total,
            }
          : undefined,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/regiao/${regiao.slug}/ano-fabricacao`,
        destaquesTitulo: `Frota por ano de fabricação no ${regiao.nome}`,
        destaques,
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          {
            nome: regiao.nome,
            url: `${URL_BASE}/regiao/${regiao.slug}/`,
          },
          { nome: "Ano de fabricação", url: canonical },
        ],
        secoesExtra,
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: regiao.nome },
            { href: "../marcas/", rotulo: "Marcas mais registradas" },
            { href: "../modelos/", rotulo: "Modelos mais registrados" },
            { href: "../combustivel/", rotulo: "Frota por combustível" },
            { href: "../cores/", rotulo: "Frota por cor" },
            {
              href: "../tipos-de-veiculos/",
              rotulo: "Frota por tipo de veículo",
            },
            {
              href: "../../../brasil/ano-fabricacao/",
              rotulo: "Ano de fabricação no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/regiao/${regiao.slug}`,
              rotulo: "Explorar no mapa interativo",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          linksOutrasDistRegiao,
        ),
        faq,
        datasetNome: `Frota por ano de fabricação no ${regiao.nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `regiao/${regiao.slug}/ano-fabricacao/index.html`),
        html,
      );
      pushUrl(canonical, "0.8");
      nRegiaoAnoFabricacao += 1;
    }
  }

  // ——— Regiões × tipos de veículo (5; frota por município e tipo + meta.json) ———
  let nRegiaoTipos = 0;
  for (const regiao of REGIOES) {
    const estadosReg = [];
    const vetor = new Array(colunas.length).fill(0);
    for (const ufUpper of regiao.ufs) {
      const agg = porUf.get(ufUpper);
      if (!agg) continue;
      estadosReg.push(agg);
      for (let i = 0; i < colunas.length; i++) {
        vetor[i] += agg.vetor[i] || 0;
      }
    }
    estadosReg.sort(
      (a, b) =>
        b.total - a.total ||
        a.uf.localeCompare(b.uf) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
    const itensTiposReg = composicaoTipos(
      vetor,
      colunas,
      rotulosPorColuna,
      colunas.length,
    );
    if (!itensTiposReg.length) {
      throw new Error(`tipos de veículo vazios na região ${regiao.slug}`);
    }
    // KPI "Total de veículos" = soma real das categorias de tipo na região
    // (nunca a contagem do 1º colocado; líder vai em kpiLider).
    const totalTiposReg = itensTiposReg.reduce((s, t) => s + t.total, 0);
    const lider = itensTiposReg[0];
    const qAuto =
      itensTiposReg.find((t) => t.coluna === "AUTOMOVEL")?.total ?? 0;
    const qMoto =
      itensTiposReg.find((t) => t.coluna === "MOTOCICLETA")?.total ?? 0;
    const qMotoneta =
      itensTiposReg.find((t) => t.coluna === "MOTONETA")?.total ?? 0;
    const qCaminhonete =
      itensTiposReg.find((t) => t.coluna === "CAMINHONETE")?.total ?? 0;
    const qCam = itensTiposReg.find((t) => t.coluna === "CAMINHAO")?.total ?? 0;
    const qOnibus =
      itensTiposReg.find((t) => t.coluna === "ONIBUS")?.total ?? 0;
    const h1 = `Quantos carros, motos e caminhões existem no ${regiao.nome}`;
    const lead = `Composição oficial da frota da região ${regiao.nome} por tipo de veículo em ${competenciaRotulo}, segundo a SENATRAN (frota por município e tipo agregada das UFs, com rótulos oficiais).`;
    const descricao = lider
      ? `Frota de veículos no ${regiao.nome} por tipo (${competenciaRotulo}, SENATRAN): ${lider.rotulo} lidera com ${formatarNumero(lider.total)}. Automóveis, motos, caminhões e demais tipos oficiais — números e % na frota da região.`
      : `Frota de veículos no ${regiao.nome} por tipo (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/regiao/${regiao.slug}/tipos-de-veiculos/`;
    const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
    const faq = [
      {
        pergunta: `Quantos automóveis e motocicletas há no ${regiao.nome}?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}): automóveis ${formatarNumero(qAuto)}; motocicletas ${formatarNumero(qMoto)}; motonetas ${formatarNumero(qMotoneta)}. Totais oficiais da frota por tipo das UFs da região publicados pela SENATRAN.`,
      },
      {
        pergunta: `Quantos carros, motos e caminhões existem no ${regiao.nome}?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}): automóveis ${formatarNumero(qAuto)}; motocicletas ${formatarNumero(qMoto)}; motonetas ${formatarNumero(qMotoneta)}; caminhonetes ${formatarNumero(qCaminhonete)}; caminhões ${formatarNumero(qCam)}; ônibus ${formatarNumero(qOnibus)}. Totais oficiais da frota por tipo das UFs da região publicados pela SENATRAN.`,
      },
      {
        pergunta: `Qual o tipo de veículo mais comum na frota do ${regiao.nome}?`,
        resposta: lider
          ? `${lider.rotulo} lidera com ${formatarNumero(lider.total)} veículos registrados no ${regiao.nome} — ${formatarParticipacao(totalTiposReg > 0 ? (lider.total / totalTiposReg) * 100 : 0)}% da frota da região (${competenciaRotulo}, SENATRAN).`
          : `Consulte a tabela oficial de tipos de veículo do ${regiao.nome} no Quantos Carros.`,
      },
      {
        pergunta: `Quais estados formam a região ${regiao.nome}?`,
        resposta: `A região ${regiao.nome} reúne ${estadosReg
          .map((e) => `${e.nome} (${e.uf})`)
          .join(
            ", ",
          )}. Cada estado tem a própria página de frota por tipo de veículo.`,
      },
    ];
    const destaques = itensTiposReg.map((t) => {
      const pct = totalTiposReg > 0 ? (t.total / totalTiposReg) * 100 : 0;
      return {
        rotulo: t.rotulo,
        total: t.total,
        quantidade: `${formatarNumero(t.total)} (${formatarParticipacao(pct)}%)`,
      };
    });
    const linksOutrasDistRegiao = [
      { href: "../", rotulo: `Frota do ${regiao.nome}` },
      ...linksTemasIrmaosTerritorio("tipos-de-veiculos", `no ${regiao.nome}`),
      {
        href: "../../../brasil/tipos-de-veiculos/",
        rotulo: "Frota por tipo de veículo no Brasil",
      },
      { href: "../../../brasil/", rotulo: "Frota nacional" },
    ];
    const secoesExtra = [
      {
        titulo: "Outras distribuições na região",
        links: linksOutrasDistRegiao,
      },
      {
        titulo: `Tipos de veículo por estado no ${regiao.nome}`,
        links: estadosReg.map((e) => ({
          href: `../../../estado/${e.uf.toLowerCase()}/tipos-de-veiculos/`,
          rotulo: `${e.nome} (${e.uf})`,
        })),
      },
    ];
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: totalTiposReg,
      kpiLider: lider
        ? {
            rotulo: `${lider.rotulo} — líder na região`,
            total: lider.total,
          }
        : undefined,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: `../../../#/regiao/${regiao.slug}/tipos-de-veiculos`,
      destaquesTitulo: `Frota por tipo de veículo no ${regiao.nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Brasil", url: `${URL_BASE}/brasil/` },
        {
          nome: regiao.nome,
          url: `${URL_BASE}/regiao/${regiao.slug}/`,
        },
        { nome: "Tipos de veículos", url: canonical },
      ],
      secoesExtra,
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: regiao.nome },
          { href: "../marcas/", rotulo: "Marcas mais registradas" },
          { href: "../modelos/", rotulo: "Modelos mais registrados" },
          { href: "../combustivel/", rotulo: "Frota por combustível" },
          { href: "../cores/", rotulo: "Frota por cor" },
          {
            href: "../ano-fabricacao/",
            rotulo: "Frota por ano de fabricação",
          },
          {
            href: "../../../brasil/tipos-de-veiculos/",
            rotulo: "Tipos de veículo no Brasil",
          },
          { href: "../../../brasil/", rotulo: "Brasil" },
          {
            href: `../../../#/regiao/${regiao.slug}`,
            rotulo: "Explorar no mapa interativo",
          },
          { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
        ],
        linksOutrasDistRegiao,
      ),
      faq,
      datasetNome: `Frota por tipo de veículo no ${regiao.nome} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, `regiao/${regiao.slug}/tipos-de-veiculos/index.html`),
      html,
    );
    pushUrl(canonical, "0.8");
    nRegiaoTipos += 1;
  }

  // ——— Regiões × histórico (5; soma mês a mês de series.<UF>.TOTAL em
  //     historico/nacional.json; historico/uf/<UF>.json tem deltas municipais) ———
  let nRegiaoHistorico = 0;
  {
    const mesesHist = Array.isArray(historicoNacional?.meses)
      ? historicoNacional.meses
      : [];
    const dirHistoricoUf = join(dirDados, "historico/uf");
    const seriesNac = historicoNacional?.series ?? {};
    for (const regiao of REGIOES) {
      const estadosReg = [];
      for (const ufUpper of regiao.ufs) {
        const agg = porUf.get(ufUpper);
        if (!agg) continue;
        estadosReg.push(agg);
        const arqUfPath = join(dirHistoricoUf, `${ufUpper}.json`);
        if (!existsSync(arqUfPath)) {
          throw new Error(
            `Série histórica da UF ausente (deltas municipais): ${arqUfPath}`,
          );
        }
      }
      estadosReg.sort(
        (a, b) =>
          b.total - a.total ||
          a.uf.localeCompare(b.uf) ||
          a.nome.localeCompare(b.nome, "pt-BR"),
      );
      if (!estadosReg.length) {
        throw new Error(
          `nenhuma UF agregada para histórico da região ${regiao.slug}`,
        );
      }
      const serieReg = somarSeriesHistoricoUfs(
        seriesNac,
        estadosReg.map((e) => e.uf),
        mesesHist.length,
      );
      const marcos = marcosHistorico(mesesHist, serieReg);
      if (marcos.length < 2) {
        throw new Error(
          `série histórica sem marcos anuais suficientes para /regiao/${regiao.slug}/historico/`,
        );
      }
      const primeiro = marcos[0];
      const ultimo = marcos[marcos.length - 1];
      const varSerie = variacaoHistorico(primeiro.total, ultimo.total);
      if (!varSerie) {
        throw new Error(
          `Não foi possível calcular a variação real da série do ${regiao.nome}`,
        );
      }
      const totalIniFmt = formatarNumero(primeiro.total);
      const totalFimFmt = formatarNumero(ultimo.total);
      const varAbsFmt = formatarNumero(Math.abs(varSerie.absoluta));
      const varPctFmt = formatarParticipacao(Math.abs(varSerie.percentual));
      const verbo =
        varSerie.absoluta > 0
          ? "cresceu"
          : varSerie.absoluta < 0
            ? "diminuiu"
            : "permaneceu estável em";
      const trechoVar =
        varSerie.absoluta === 0
          ? `${verbo} ${totalFimFmt}`
          : `${verbo} ${varAbsFmt} veículos (${varSerie.absoluta > 0 ? "+" : "−"}${varPctFmt}%)`;
      const h1 = `Evolução da frota de veículos no ${regiao.nome}`;
      const lead = `Histórico oficial da frota na região ${regiao.nome} de ${primeiro.rotulo} a ${ultimo.rotulo}, segundo a série histórica mensal do SENATRAN (soma dos estados da região). De ${totalIniFmt} a ${totalFimFmt} veículos — a frota ${trechoVar}.`;
      const descricao = `Histórico de carros no ${regiao.nome}: evolução da frota de ${totalIniFmt} (${primeiro.rotulo}) a ${totalFimFmt} (${ultimo.rotulo}). Crescimento da frota no ${regiao.nome} de ${varPctFmt}% com dados oficiais SENATRAN — sem interpolar meses.`;
      const canonical = `${URL_BASE}/regiao/${regiao.slug}/historico/`;
      const titulo = `${h1} — SENATRAN | ${NOME_SITE}`;
      const faq = [
        {
          pergunta: `Como evoluiu a frota de veículos no ${regiao.nome}?`,
          resposta: `Segundo a série oficial SENATRAN, a frota da região ${regiao.nome} passou de ${totalIniFmt} veículos em ${primeiro.rotulo} para ${totalFimFmt} em ${ultimo.rotulo} (soma mês a mês das UFs da região na série histórica mensal).`,
        },
        {
          pergunta: `Qual o crescimento da frota no ${regiao.nome} no período?`,
          resposta: `No intervalo coberto pela série (${primeiro.rotulo} a ${ultimo.rotulo}), a frota no ${regiao.nome} ${trechoVar}. Os totais são a soma dos valores publicados em cada UF.`,
        },
        {
          pergunta: `Quais estados formam a região ${regiao.nome}?`,
          resposta: `A região ${regiao.nome} reúne ${estadosReg
            .map((e) => `${e.nome} (${e.uf})`)
            .join(
              ", ",
            )}. Cada estado tem a própria página de evolução histórica da frota.`,
        },
        {
          pergunta: `De onde vêm esses números do histórico no ${regiao.nome}?`,
          resposta:
            "Dos dados abertos mensais do SENATRAN. Cada marco é a soma dos totais reais das UFs da região no mesmo mês disponível na série — sem interpolar meses inexistentes.",
        },
      ];
      const html = montarHtmlPagina({
        profundidade: 3,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: ultimo.total,
        kpiLider: {
          rotulo: `Frota no início da série (${primeiro.rotulo})`,
          total: primeiro.total,
        },
        competenciaRotulo: ultimo.rotulo,
        fonteNome,
        fonteUrl,
        ctaHref: `../../../#/regiao/${regiao.slug}/historico`,
        destaquesTitulo: "Evolução anual da frota (marcos oficiais SENATRAN)",
        destaques: marcos.map((m) => ({
          rotulo: m.rotulo,
          total: m.total,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Brasil", url: `${URL_BASE}/brasil/` },
          {
            nome: regiao.nome,
            url: `${URL_BASE}/regiao/${regiao.slug}/`,
          },
          { nome: "Histórico", url: canonical },
        ],
        secoesExtra: [
          {
            titulo: "Outras distribuições na região",
            links: [
              { href: "../", rotulo: `Frota do ${regiao.nome}` },
              ...linksTemasIrmaosTerritorio("historico", `no ${regiao.nome}`),
              {
                href: "../../../brasil/historico/",
                rotulo: "Evolução da frota no Brasil",
              },
              { href: "../../../brasil/", rotulo: "Frota nacional" },
            ],
          },
          {
            titulo: `Histórico por estado no ${regiao.nome}`,
            links: estadosReg.map((e) => ({
              href: `../../../estado/${e.uf.toLowerCase()}/historico/`,
              rotulo: `${e.nome} (${e.uf})`,
            })),
          },
          {
            titulo: "Evolução no mapa interativo",
            links: [
              {
                href: `../../../#/regiao/${regiao.slug}/historico`,
                rotulo: "Ver evolução interativa",
              },
              {
                href: "../../../#/brasil/historico",
                rotulo: "Histórico nacional interativo",
              },
            ],
          },
        ],
        links: linksRodapeSemDuplicarSecao(
          [
            { href: "../", rotulo: regiao.nome },
            {
              href: "../../../brasil/historico/",
              rotulo: "Histórico no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Brasil" },
            {
              href: `../../../#/regiao/${regiao.slug}/historico`,
              rotulo: "Ver evolução interativa",
            },
            { href: "../../../pesquisa/", rotulo: "Pesquisar frota" },
          ],
          [
            { href: "../", rotulo: `Frota do ${regiao.nome}` },
            ...linksTemasIrmaosTerritorio("historico", `no ${regiao.nome}`),
            {
              href: "../../../brasil/historico/",
              rotulo: "Evolução da frota no Brasil",
            },
            { href: "../../../brasil/", rotulo: "Frota nacional" },
            {
              href: `../../../#/regiao/${regiao.slug}/historico`,
              rotulo: "Ver evolução interativa",
            },
            {
              href: "../../../#/brasil/historico",
              rotulo: "Histórico nacional interativo",
            },
          ],
        ),
        faq,
        datasetNome: `Evolução da frota de veículos no ${regiao.nome} (${primeiro.mes} a ${ultimo.mes})`,
        datasetDescricao: descricao,
        temporalCoverage: `${primeiro.mes}/${ultimo.mes}`,
      });
      escreverArquivo(
        join(dirDist, `regiao/${regiao.slug}/historico/index.html`),
        html,
      );
      pushUrl(canonical, "0.8");
      nRegiaoHistorico += 1;
    }
  }

  // ——— Marca × Região (curadoria; só regiões com frota > 0) ———
  for (const marca of marcasMr) {
    const porUfMarca = porUfCompletoPorSlugMarca.get(marca.slug);
    if (!porUfMarca) continue;
    const topMc = topCidadesPorSlugMarca.get(marca.slug) ?? [];
    const codigosMc = new Set(topMc.map((c) => c.codigo));
    for (const regiao of REGIOES) {
      if (!paginasMarcaRegiao.has(`${marca.slug}/${regiao.slug}`)) continue;
      const frotaReg = frotaMarcaNaRegiao(porUfMarca, regiao, {
        nomesUf,
        nomesModelos: indice.modelos.nome,
        municipios,
      });
      if (!frotaReg || !(frotaReg.qtd > 0)) continue;

      const totalFmt = formatarNumero(frotaReg.qtd);
      const partPct = marca.total > 0 ? (frotaReg.qtd / marca.total) * 100 : 0;
      const partFmt = formatarParticipacao(partPct);
      const h1 = montarH1MarcaRegiao(marca.nome, marca.slug, regiao.nome);
      const titulo = montarTituloMarcaRegiao(
        marca.nome,
        marca.slug,
        regiao.nome,
      );
      const lead = `Frota oficial da marca ${marca.nome} na região ${regiao.nome} em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM).`;
      const descricao = `Há ${totalFmt} veículos ${marca.nome} no ${regiao.nome} — ${partFmt}% da frota nacional da marca (${competenciaRotulo}, SENATRAN). Veja estados, cidades e o painel interativo.`;
      const canonical = `${URL_BASE}/marca/${marca.slug}/regiao/${regiao.slug}/`;
      const ctaPesquisa = hashPesquisaMarcaRegiao(marca.slug, regiao.slug);

      const liderEstado = frotaReg.estados[0];
      const liderCidade = frotaReg.cidades[0];
      const faq = [
        {
          pergunta: ehMarcaOrientadaMotos(marca.slug)
            ? `Quantas motos ${marca.nome} tem no ${regiao.nome}?`
            : incluirTodosEstadosDaMarca(marca.slug) ||
                ehMarcaCarroExclusivo(marca.slug)
              ? `Quantas ${marca.nome} tem no ${regiao.nome}?`
              : `Quantos carros ${marca.nome} tem no ${regiao.nome}?`,
          resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos da marca ${marca.nome} registrados na região ${regiao.nome}, equivalentes a ${partFmt}% da frota nacional da marca.`,
        },
        {
          pergunta: `Qual a participação do ${regiao.nome} na frota nacional de ${marca.nome}?`,
          resposta: `A região ${regiao.nome} concentra ${partFmt}% dos ${formatarNumero(marca.total)} veículos ${marca.nome} do Brasil no mesmo período.`,
        },
        {
          pergunta: liderEstado
            ? `Qual estado do ${regiao.nome} tem mais ${marca.nome}?`
            : `Quais estados formam a região ${regiao.nome}?`,
          resposta: liderEstado
            ? `${liderEstado.nome} (${liderEstado.uf}) lidera na região ${regiao.nome} com ${formatarNumero(liderEstado.qtd)} veículos ${marca.nome} (${competenciaRotulo}, SENATRAN).`
            : `A região ${regiao.nome} reúne ${regiao.ufs.join(", ")}.`,
        },
      ];
      if (frotaReg.modelos.length > 0) {
        faq.push({
          pergunta: `Quais modelos de ${marca.nome} são mais comuns no ${regiao.nome}?`,
          resposta: `Os modelos com maior frota no ${regiao.nome} incluem ${frotaReg.modelos
            .slice(0, 3)
            .map((m) => `${m.nome} (${formatarNumero(m.total)})`)
            .join(", ")}.`,
        });
      } else if (liderCidade) {
        faq.push({
          pergunta: `Qual cidade do ${regiao.nome} tem mais ${marca.nome}?`,
          resposta: `${liderCidade.nome} (${liderCidade.uf}) concentra ${formatarNumero(liderCidade.qtd)} veículos ${marca.nome} na região (${competenciaRotulo}, SENATRAN).`,
        });
      }

      const linksEstados = frotaReg.estados.map((e) => {
        const ufLower = e.uf.toLowerCase();
        if (paginasMarcaEstado.has(`${marca.slug}/${ufLower}`)) {
          return {
            href: `../../${ufLower}/`,
            rotulo: `${e.nome} (${e.uf}) — ${formatarNumero(e.qtd)}`,
          };
        }
        return {
          href: `../../../../estado/${ufLower}/`,
          rotulo: `${e.nome} (${e.uf}) — ${formatarNumero(e.qtd)}`,
        };
      });

      const linksCidades = frotaReg.cidades.flatMap((c) => {
        const slugCid = slugPorCodigo.get(c.codigo);
        if (codigosMc.has(c.codigo) && slugCid) {
          return [
            {
              href: `../../${slugCid}/`,
              rotulo: `${c.nome} (${c.uf}) — ${formatarNumero(c.qtd)}`,
            },
          ];
        }
        if (slugCid && cidadesSel.some((x) => x.codigo === c.codigo)) {
          return [
            {
              href: `../../../../cidade/${slugCid}/`,
              rotulo: `${c.nome} (${c.uf}) — ${formatarNumero(c.qtd)}`,
            },
          ];
        }
        return [];
      });

      const secoesExtra = [
        {
          titulo: `Estados do ${regiao.nome} com ${marca.nome}`,
          links: linksEstados,
        },
      ];
      if (linksCidades.length > 0) {
        secoesExtra.push({
          titulo: `Cidades com mais ${marca.nome} no ${regiao.nome}`,
          links: linksCidades,
        });
      }
      secoesExtra.push({
        titulo: `Outras regiões`,
        links: REGIOES.filter(
          (r) =>
            r.slug !== regiao.slug &&
            paginasMarcaRegiao.has(`${marca.slug}/${r.slug}`),
        ).map((r) => ({
          href: `../${r.slug}/`,
          rotulo: r.nome,
        })),
      });

      const html = montarHtmlPagina({
        profundidade: 4,
        titulo,
        descricao,
        canonical,
        h1,
        lead,
        total: frotaReg.qtd,
        competenciaRotulo,
        fonteNome,
        fonteUrl,
        ctas: [
          {
            href: `../../../../${ctaPesquisa}`,
            rotulo: `Pesquisar ${marca.nome} no ${regiao.nome} →`,
          },
          {
            href: `../../../../#/marca/${marca.slug}`,
            rotulo: `Abrir painel da marca ${marca.nome} →`,
          },
        ],
        destaquesTitulo: `Estados do ${regiao.nome} (${marca.nome})`,
        destaques: frotaReg.estados.map((e) => ({
          rotulo: `${e.nome} (${e.uf})`,
          total: e.qtd,
        })),
        breadcrumb: [
          breadcrumbInicio(),
          { nome: "Rankings", url: `${URL_BASE}/rankings/` },
          {
            nome: marca.nome,
            url: `${URL_BASE}/marca/${marca.slug}/`,
          },
          { nome: regiao.nome, url: canonical },
        ],
        secoesExtra: secoesExtra.filter((s) => s.links.length > 0),
        links: [
          { href: "../../", rotulo: `${marca.nome} no Brasil` },
          {
            href: `../../../../regiao/${regiao.slug}/`,
            rotulo: `Frota total no ${regiao.nome}`,
          },
          {
            href: `../../../../#/marca/${marca.slug}`,
            rotulo: `Painel da marca ${marca.nome}`,
          },
          { href: "../../../../brasil/", rotulo: "Brasil" },
          ...linksPaginasSeoAltaIntencao(4),
        ],
        faq,
        datasetNome: `Frota ${marca.nome} na região ${regiao.nome} (${competenciaRotulo})`,
        datasetDescricao: descricao,
        temporalCoverage: mes,
      });
      escreverArquivo(
        join(dirDist, `marca/${marca.slug}/regiao/${regiao.slug}/index.html`),
        html,
      );
      pushUrl(canonical, "0.6");
      nMarcaRegioes += 1;
    }
  }

  // ——— Modelos (top nacionais + icônicos; sem "Sem modelo informado") ———
  for (const modelo of modelosSel) {
    const totalFmt = formatarNumero(modelo.total);
    const partPct =
      modelo.marcaTotal > 0 ? (modelo.total / modelo.marcaTotal) * 100 : 0;
    const partFmt = formatarParticipacao(partPct);
    const h1 = `Quantos ${modelo.marcaNome} ${modelo.nome} existem no Brasil?`;
    const lead = `Frota oficial do modelo ${modelo.marcaNome} ${modelo.nome} registrada no Brasil em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM).`;
    const descricao = `Há ${totalFmt} unidades do ${modelo.marcaNome} ${modelo.nome} no Brasil (${competenciaRotulo}, SENATRAN) — ${partFmt}% da frota da marca ${modelo.marcaNome}.`;
    const canonical = `${URL_BASE}/modelo/${modelo.marcaSlug}/${modelo.slug}/`;
    const estadosMod = topEstadosDoModelo(qtdModeloPorUf.get(modelo.id), {
      nomesUf,
      limite: TOP_DESTAQUES,
    });
    const destaquesFinais =
      estadosMod.length > 0
        ? estadosMod.map((e) => ({
            rotulo: `${e.nome} (${e.uf})`,
            total: e.total,
          }))
        : [
            {
              rotulo: `Frota ${modelo.marcaNome}`,
              total: modelo.marcaTotal,
            },
          ];

    const liderUf = estadosMod[0];
    const faq = [
      {
        pergunta: `Quantos ${modelo.marcaNome} ${modelo.nome} tem no Brasil?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos do modelo ${modelo.marcaNome} ${modelo.nome} registrados no Brasil.`,
      },
      {
        pergunta: `Qual a participação do ${modelo.nome} na marca ${modelo.marcaNome}?`,
        resposta: `O ${modelo.marcaNome} ${modelo.nome} representa ${partFmt}% da frota nacional da marca ${modelo.marcaNome} (${formatarNumero(modelo.marcaTotal)} veículos).`,
      },
      {
        pergunta: liderUf
          ? `Onde há mais ${modelo.marcaNome} ${modelo.nome}?`
          : "De onde vêm esses números?",
        resposta: liderUf
          ? `${liderUf.nome} (${liderUf.uf}) lidera entre os estados com ${formatarNumero(liderUf.total)} unidades deste modelo (agregado SENATRAN por UF).`
          : "Os totais vêm da base oficial de marcas e modelos (RENAVAM) publicada pela SENATRAN.",
      },
    ];

    // Preferir `/modelo/<marca>/<modelo>/<uf>/` quando existir; senão `/estado/<uf>/`
    const linksEstadosModelo = estadosMod
      .filter((e) => e.uf && porUf.has(e.uf) && Number(e.total) > 0)
      .map((e) => {
        const ufLower = e.uf.toLowerCase();
        const chaveMe = `${modelo.marcaSlug}/${modelo.slug}/${ufLower}`;
        if (paginasModeloEstado.has(chaveMe)) {
          return {
            href: `./${ufLower}/`,
            rotulo: `${e.nome} (${e.uf}) — ${formatarNumero(e.total)}`,
          };
        }
        return {
          href: `../../../estado/${ufLower}/`,
          rotulo: `${e.nome} (${e.uf}) — ${formatarNumero(e.total)}`,
        };
      });

    // Todos os UFs com página Modelo × Estado deste modelo (pode ir além do destaque)
    const linksModeloEstado = [...paginasModeloEstado]
      .filter((k) => k.startsWith(`${modelo.marcaSlug}/${modelo.slug}/`))
      .map((k) => {
        const ufLower = k.split("/")[2];
        const q =
          Number(qtdModeloPorUf.get(modelo.id)?.get(ufLower.toUpperCase())) ||
          0;
        return {
          uf: ufLower,
          href: `./${ufLower}/`,
          rotulo: `${nomesUf[ufLower.toUpperCase()] || ufLower.toUpperCase()} (${ufLower.toUpperCase()})${q > 0 ? ` — ${formatarNumero(q)}` : ""}`,
          q,
        };
      })
      .filter((l) => l.uf)
      .sort((a, b) => b.q - a.q || a.uf.localeCompare(b.uf));

    const linksModeloCidade = (
      cidadesPorModeloSlug.get(`${modelo.marcaSlug}/${modelo.slug}`) ?? []
    ).map((c) => ({
      href: `./${c.slug}/`,
      rotulo: `${c.nome} (${c.uf}) — ${formatarNumero(c.total)}`,
    }));

    const secoesModelo = [
      {
        titulo: `Marca ${modelo.marcaNome}`,
        links: [
          {
            href: `../../../marca/${modelo.marcaSlug}/`,
            rotulo: `${modelo.marcaNome} no Brasil`,
          },
        ],
      },
    ];
    if (linksModeloEstado.length > 0) {
      secoesModelo.push({
        titulo: `Estados com ${modelo.marcaNome} ${modelo.nome}`,
        links: linksModeloEstado.map(({ href, rotulo }) => ({ href, rotulo })),
      });
    } else if (linksEstadosModelo.length > 0) {
      secoesModelo.push({
        titulo: `Estados com ${modelo.marcaNome} ${modelo.nome}`,
        links: linksEstadosModelo,
      });
    }
    if (linksModeloCidade.length > 0) {
      secoesModelo.push({
        titulo: `Cidades com ${modelo.marcaNome} ${modelo.nome}`,
        links: linksModeloCidade,
      });
    }
    // Catálogo de exclusivos: carros e motos estritamente separados
    if (ehMarcaCarroExclusivo(modelo.marcaSlug)) {
      secoesModelo.push({
        titulo: "Carros exclusivos",
        links: [
          {
            href: "../../../exclusivos/carros/",
            rotulo: "Carros exclusivos e raros no Brasil",
          },
        ],
      });
    } else if (ehMarcaMotoExclusiva(modelo.marcaSlug)) {
      secoesModelo.push({
        titulo: "Motos exclusivas",
        links: [
          {
            href: "../../../exclusivos/motos/",
            rotulo: "Motos exclusivas no Brasil",
          },
        ],
      });
    }

    const html = montarHtmlPagina({
      profundidade: 3,
      titulo: `${h1} — ${NOME_SITE}`,
      descricao,
      canonical,
      h1,
      lead,
      total: modelo.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../#/modelo/${modelo.marcaSlug}/${modelo.slug}`,
          rotulo: "Abrir painel interativo completo →",
        },
        {
          href: `../../../#/marca/${modelo.marcaSlug}`,
          rotulo: `Abrir painel da marca ${modelo.marcaNome} →`,
        },
      ],
      destaquesTitulo:
        estadosMod.length > 0
          ? `Estados com mais ${modelo.marcaNome} ${modelo.nome}`
          : `Contexto da marca ${modelo.marcaNome}`,
      destaques: destaquesFinais,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: modelo.marcaNome,
          url: `${URL_BASE}/marca/${modelo.marcaSlug}/`,
        },
        { nome: modelo.nome, url: canonical },
      ],
      secoesExtra: secoesModelo,
      links: [
        { href: "../../../brasil/", rotulo: "Brasil" },
        {
          href: `../../../marca/${modelo.marcaSlug}/`,
          rotulo: modelo.marcaNome,
        },
        { href: "../../../#/ranking", rotulo: "Catálogo de marcas" },
        ...linksPaginasSeoAltaIntencao(3),
      ],
      faq,
      datasetNome: `Frota do modelo ${modelo.marcaNome} ${modelo.nome} no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, `modelo/${modelo.marcaSlug}/${modelo.slug}/index.html`),
      html,
    );
    pushUrl(canonical, "0.7");
    nModelos += 1;
  }

  // ——— Modelo × Estado (curadoria; só UFs com frota > 0 do modelo) ———
  for (const par of paresModeloEstado) {
    const { modelo, uf, nome: nomeEstado, total } = par;
    if (eModeloSemInformacao(modelo)) continue;
    const ufSlug = String(uf).toLowerCase();
    const chave = `${modelo.marcaSlug}/${modelo.slug}/${ufSlug}`;
    if (!paginasModeloEstado.has(chave)) continue;
    if (!(Number(total) > 0)) continue;

    const totalFmt = formatarNumero(total);
    const partPct = modelo.total > 0 ? (total / modelo.total) * 100 : 0;
    const partFmt = formatarParticipacao(partPct);
    const h1 = montarH1ModeloEstado(
      modelo.marcaNome,
      modelo.nome,
      modelo.marcaSlug,
      nomeEstado,
      uf,
    );
    const titulo = montarTituloModeloEstado(
      modelo.marcaNome,
      modelo.nome,
      modelo.marcaSlug,
      nomeEstado,
      uf,
    );
    const lead = `Frota oficial do modelo ${modelo.marcaNome} ${modelo.nome} em ${nomeEstado} (${uf}) em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM).`;
    const descricao = `Há ${totalFmt} unidades do ${modelo.marcaNome} ${modelo.nome} em ${nomeEstado} (${uf}) — ${partFmt}% da frota nacional do modelo (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/modelo/${modelo.marcaSlug}/${modelo.slug}/${ufSlug}/`;
    const ctaPesquisa = hashPesquisaModeloEstado(modelo.marcaSlug, uf);

    const porPosMarca = porPosPorSlugMarca.get(modelo.marcaSlug);
    const cidadesMod = topCidadesDoModeloNaUf(porPosMarca, modelo.id, uf, {
      geoCodigos,
      municipios,
      limite: TOP_DESTAQUES,
    });
    const liderCidade = cidadesMod[0];

    const faq = [
      {
        pergunta: ehMarcaOrientadaMotos(modelo.marcaSlug)
          ? `Quantas ${modelo.marcaNome} ${modelo.nome} tem em ${nomeEstado}?`
          : incluirTodosEstadosDaMarca(modelo.marcaSlug) ||
              ehMarcaCarroExclusivo(modelo.marcaSlug)
            ? `Quantas ${modelo.marcaNome} ${modelo.nome} existem em ${nomeEstado}?`
            : `Quantos ${modelo.marcaNome} ${modelo.nome} tem em ${nomeEstado}?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos do modelo ${modelo.marcaNome} ${modelo.nome} registrados em ${nomeEstado} (${uf}), equivalentes a ${partFmt}% da frota nacional deste modelo.`,
      },
      {
        pergunta: `Qual a participação de ${nomeEstado} na frota nacional de ${modelo.marcaNome} ${modelo.nome}?`,
        resposta: `${nomeEstado} (${uf}) concentra ${partFmt}% dos ${formatarNumero(modelo.total)} ${modelo.marcaNome} ${modelo.nome} do Brasil no mesmo período.`,
      },
      {
        pergunta: liderCidade
          ? `Qual cidade de ${nomeEstado} tem mais ${modelo.marcaNome} ${modelo.nome}?`
          : "De onde vêm esses números?",
        resposta: liderCidade
          ? `${liderCidade.nome} lidera em ${nomeEstado} com ${formatarNumero(liderCidade.qtd)} unidades deste modelo (${competenciaRotulo}, SENATRAN).`
          : "Os totais vêm da base oficial de marcas e modelos (RENAVAM) publicada pela SENATRAN.",
      },
    ];

    const chaveModelo = `${modelo.marcaSlug}/${modelo.slug}`;
    const linksCidades = cidadesMod.flatMap((c) => {
      const slugCid = slugPorCodigo.get(c.codigo);
      if (!slugCid) return [];
      const chaveMc = `${chaveModelo}/${slugCid}`;
      if (paginasModeloCidade.has(chaveMc) && !ehSlugUf(slugCid)) {
        return [
          {
            href: `../${slugCid}/`,
            rotulo: `${c.nome} — ${formatarNumero(c.qtd)}`,
          },
        ];
      }
      if (cidadesSel.some((x) => x.codigo === c.codigo)) {
        return [
          {
            href: `../../../../cidade/${slugCid}/`,
            rotulo: `${c.nome} — ${formatarNumero(c.qtd)}`,
          },
        ];
      }
      return [];
    });
    // Cidades do UF com página Modelo × Cidade (pode ir além do destaque local)
    const linksModeloCidadeUf = (
      cidadesPorModeloSlug.get(chaveModelo) ?? []
    ).flatMap((c) => {
      if (c.uf !== uf) return [];
      if (ehSlugUf(c.slug)) return [];
      if (!paginasModeloCidade.has(`${chaveModelo}/${c.slug}`)) return [];
      // Evita duplicar o que já entrou via linksCidades
      if (linksCidades.some((l) => l.href === `../${c.slug}/`)) return [];
      return [
        {
          href: `../${c.slug}/`,
          rotulo: `${c.nome} — ${formatarNumero(c.total)}`,
        },
      ];
    });
    const linksCidadesFinais = [...linksCidades, ...linksModeloCidadeUf];

    const outrosEstados = [...paginasModeloEstado]
      .filter(
        (k) =>
          k.startsWith(`${modelo.marcaSlug}/${modelo.slug}/`) &&
          !k.endsWith(`/${ufSlug}`),
      )
      .map((k) => {
        const outroUf = k.split("/")[2];
        const q =
          Number(qtdModeloPorUf.get(modelo.id)?.get(outroUf.toUpperCase())) ||
          0;
        return {
          href: `../${outroUf}/`,
          rotulo: `${nomesUf[outroUf.toUpperCase()] || outroUf.toUpperCase()} (${outroUf.toUpperCase()})${q > 0 ? ` — ${formatarNumero(q)}` : ""}`,
          q,
        };
      })
      .sort((a, b) => b.q - a.q || a.rotulo.localeCompare(b.rotulo, "pt-BR"));

    const secoesExtra = [];
    if (linksCidadesFinais.length > 0) {
      secoesExtra.push({
        titulo: `Cidades com ${modelo.marcaNome} ${modelo.nome} em ${nomeEstado}`,
        links: linksCidadesFinais,
      });
    }
    if (outrosEstados.length > 0) {
      secoesExtra.push({
        titulo: `Outros estados com ${modelo.marcaNome} ${modelo.nome}`,
        links: outrosEstados.map(({ href, rotulo }) => ({ href, rotulo })),
      });
    }
    // Catálogo de exclusivos: carros e motos estritamente separados
    if (ehMarcaCarroExclusivo(modelo.marcaSlug)) {
      secoesExtra.push({
        titulo: "Carros exclusivos",
        links: [
          {
            href: "../../../../exclusivos/carros/",
            rotulo: "Carros exclusivos e raros no Brasil",
          },
        ],
      });
    } else if (ehMarcaMotoExclusiva(modelo.marcaSlug)) {
      secoesExtra.push({
        titulo: "Motos exclusivas",
        links: [
          {
            href: "../../../../exclusivos/motos/",
            rotulo: "Motos exclusivas no Brasil",
          },
        ],
      });
    }

    const html = montarHtmlPagina({
      profundidade: 4,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../../#/modelo/${modelo.marcaSlug}/${modelo.slug}`,
          rotulo: `Abrir painel do ${modelo.marcaNome} ${modelo.nome} →`,
        },
        {
          href: `../../../../${ctaPesquisa}`,
          rotulo: `Pesquisar ${modelo.marcaNome} em ${nomeEstado} →`,
        },
      ],
      destaquesTitulo:
        cidadesMod.length > 0
          ? `Cidades com mais ${modelo.marcaNome} ${modelo.nome} em ${nomeEstado}`
          : `Contexto do modelo no Brasil`,
      destaques:
        cidadesMod.length > 0
          ? cidadesMod.map((c) => ({
              rotulo: c.nome,
              total: c.qtd,
            }))
          : [
              {
                rotulo: `${modelo.marcaNome} ${modelo.nome} no Brasil`,
                total: modelo.total,
              },
            ],
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: modelo.marcaNome,
          url: `${URL_BASE}/marca/${modelo.marcaSlug}/`,
        },
        {
          nome: modelo.nome,
          url: `${URL_BASE}/modelo/${modelo.marcaSlug}/${modelo.slug}/`,
        },
        { nome: nomeEstado, url: canonical },
      ],
      secoesExtra,
      links: [
        {
          href: "../",
          rotulo: `${modelo.marcaNome} ${modelo.nome} no Brasil`,
        },
        {
          href: `../../../../marca/${modelo.marcaSlug}/`,
          rotulo: `${modelo.marcaNome} no Brasil`,
        },
        ...(paginasMarcaEstado.has(`${modelo.marcaSlug}/${ufSlug}`)
          ? [
              {
                href: `../../../../marca/${modelo.marcaSlug}/${ufSlug}/`,
                rotulo: `${modelo.marcaNome} em ${nomeEstado}`,
              },
            ]
          : []),
        {
          href: `../../../../estado/${ufSlug}/`,
          rotulo: `Frota total em ${nomeEstado}`,
        },
        { href: "../../../../brasil/", rotulo: "Brasil" },
        ...linksPaginasSeoAltaIntencao(4),
      ],
      faq,
      datasetNome: `Frota do modelo ${modelo.marcaNome} ${modelo.nome} em ${nomeEstado}/${uf} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(
        dirDist,
        `modelo/${modelo.marcaSlug}/${modelo.slug}/${ufSlug}/index.html`,
      ),
      html,
    );
    pushUrl(canonical, "0.65");
    nModeloEstados += 1;
  }

  // ——— Modelo × Cidade (curadoria; slug ≠ UF de 2 letras) ———
  for (const par of paresModeloCidade) {
    const { modelo, codigo, nome: nomeCidade, uf, slug: slugCid, total } = par;
    if (eModeloSemInformacao(modelo)) continue;
    if (!slugCid || ehSlugUf(slugCid)) continue;
    const chave = `${modelo.marcaSlug}/${modelo.slug}/${slugCid}`;
    if (!paginasModeloCidade.has(chave)) continue;
    if (paginasModeloEstado.has(chave)) continue;
    if (!(Number(total) > 0)) continue;

    const totalFmt = formatarNumero(total);
    const partBrasilPct = modelo.total > 0 ? (total / modelo.total) * 100 : 0;
    const partBrasilFmt = formatarParticipacao(partBrasilPct);
    const qtdUf =
      Number(qtdModeloPorUf.get(modelo.id)?.get(String(uf).toUpperCase())) || 0;
    const partUfPct = qtdUf > 0 ? (total / qtdUf) * 100 : 0;
    const partUfFmt = formatarParticipacao(partUfPct);
    const h1 = montarH1ModeloCidade(
      modelo.marcaNome,
      modelo.nome,
      modelo.marcaSlug,
      nomeCidade,
      uf,
    );
    const titulo = montarTituloModeloCidade(
      modelo.marcaNome,
      modelo.nome,
      modelo.marcaSlug,
      nomeCidade,
      uf,
    );
    const lead = `Frota oficial do modelo ${modelo.marcaNome} ${modelo.nome} em ${nomeCidade} (${uf}) em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM).`;
    const descricao = `Há ${totalFmt} unidades do ${modelo.marcaNome} ${modelo.nome} em ${nomeCidade} (${uf}) — ${partBrasilFmt}% da frota nacional do modelo${qtdUf > 0 ? ` e ${partUfFmt}% do estado` : ""} (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/modelo/${modelo.marcaSlug}/${modelo.slug}/${slugCid}/`;
    const ctaPesquisa = hashPesquisaModeloCidade(modelo.marcaSlug, codigo);

    const porPosMarca = porPosPorSlugMarca.get(modelo.marcaSlug);
    const geoIdx = geoCodigos.indexOf(codigo);
    const entryCid =
      geoIdx >= 0 && porPosMarca ? porPosMarca.get(geoIdx) : undefined;
    const qtdMarcaCid = Number(entryCid?.qtd) || 0;
    const modelosNaCidade = [...(entryCid?.modelos ?? [])]
      .map(([mid, q]) => ({
        id: mid,
        nome: indice.modelos.nome[mid] ?? String(mid),
        total: Number(q) || 0,
      }))
      .filter(
        (m) =>
          m.total > 0 &&
          m.id !== modelo.id &&
          !eModeloSemInformacao({
            nome: m.nome,
            slug: slugNome(m.nome),
          }),
      )
      .sort(
        (a, b) =>
          b.total - a.total ||
          String(a.nome).localeCompare(String(b.nome), "pt-BR"),
      )
      .slice(0, TOP_DESTAQUES);

    const faq = [
      {
        pergunta: ehMarcaOrientadaMotos(modelo.marcaSlug)
          ? `Quantas ${modelo.marcaNome} ${modelo.nome} tem em ${nomeCidade}?`
          : incluirTodosEstadosDaMarca(modelo.marcaSlug) ||
              ehMarcaCarroExclusivo(modelo.marcaSlug)
            ? `Quantas ${modelo.marcaNome} ${modelo.nome} existem em ${nomeCidade}?`
            : `Quantos ${modelo.marcaNome} ${modelo.nome} tem em ${nomeCidade}?`,
        resposta: `Segundo a SENATRAN (${competenciaRotulo}), há ${totalFmt} veículos do modelo ${modelo.marcaNome} ${modelo.nome} registrados em ${nomeCidade} (${uf}), equivalentes a ${partBrasilFmt}% da frota nacional deste modelo.`,
      },
      {
        pergunta: `Qual a participação de ${nomeCidade} na frota de ${modelo.marcaNome} ${modelo.nome}?`,
        resposta:
          qtdUf > 0
            ? `${nomeCidade} (${uf}) concentra ${partBrasilFmt}% dos ${formatarNumero(modelo.total)} ${modelo.marcaNome} ${modelo.nome} do Brasil e ${partUfFmt}% dos ${formatarNumero(qtdUf)} deste modelo em ${nomesUf[uf] || uf}.`
            : `${nomeCidade} (${uf}) concentra ${partBrasilFmt}% dos ${formatarNumero(modelo.total)} ${modelo.marcaNome} ${modelo.nome} do Brasil no mesmo período.`,
      },
      {
        pergunta:
          qtdMarcaCid > 0
            ? `Quantos veículos ${modelo.marcaNome} tem em ${nomeCidade}?`
            : "De onde vêm esses números?",
        resposta:
          qtdMarcaCid > 0
            ? `A marca ${modelo.marcaNome} tem ${formatarNumero(qtdMarcaCid)} veículos em ${nomeCidade} (${uf}) no mesmo período; o ${modelo.nome} é um dos modelos com registro local.`
            : "Os totais vêm da base oficial de marcas e modelos (RENAVAM) publicada pela SENATRAN.",
      },
    ];

    const ufSlug = String(uf).toLowerCase();
    const secoesExtra = [];
    if (modelosNaCidade.length > 0) {
      secoesExtra.push({
        titulo: `Outros modelos ${modelo.marcaNome} em ${nomeCidade}`,
        links: modelosNaCidade.map((m) => {
          const slugMod = indice.modelos.slug[m.id];
          const chaveModCid = `${modelo.marcaSlug}/${slugMod}/${slugCid}`;
          if (
            slugMod &&
            paginasModeloCidade.has(chaveModCid) &&
            !ehSlugUf(slugCid)
          ) {
            return {
              href: `../../${slugMod}/${slugCid}/`,
              rotulo: `${m.nome} — ${formatarNumero(m.total)}`,
            };
          }
          if (
            slugMod &&
            modelosSel.some(
              (x) => x.marcaSlug === modelo.marcaSlug && x.slug === slugMod,
            )
          ) {
            return {
              href: `../../${slugMod}/`,
              rotulo: `${m.nome} — ${formatarNumero(m.total)}`,
            };
          }
          return {
            href: `../../../../marca/${modelo.marcaSlug}/`,
            rotulo: `${m.nome} — ${formatarNumero(m.total)}`,
          };
        }),
      });
    }
    const outrasCidades = (
      cidadesPorModeloSlug.get(`${modelo.marcaSlug}/${modelo.slug}`) ?? []
    )
      .filter((c) => c.slug !== slugCid)
      .map((c) => ({
        href: `../${c.slug}/`,
        rotulo: `${c.nome} (${c.uf}) — ${formatarNumero(c.total)}`,
        q: c.total,
      }))
      .sort((a, b) => b.q - a.q || a.rotulo.localeCompare(b.rotulo, "pt-BR"));
    if (outrasCidades.length > 0) {
      secoesExtra.push({
        titulo: `Outras cidades com ${modelo.marcaNome} ${modelo.nome}`,
        links: outrasCidades.map(({ href, rotulo }) => ({ href, rotulo })),
      });
    }
    if (
      paginasModeloEstado.has(`${modelo.marcaSlug}/${modelo.slug}/${ufSlug}`)
    ) {
      secoesExtra.push({
        titulo: `${modelo.marcaNome} ${modelo.nome} em ${nomesUf[uf] || uf}`,
        links: [
          {
            href: `../${ufSlug}/`,
            rotulo: `${nomesUf[uf] || uf} (${uf}) — ${formatarNumero(qtdUf)}`,
          },
        ],
      });
    }
    // Catálogo de exclusivos: carros e motos estritamente separados
    if (ehMarcaCarroExclusivo(modelo.marcaSlug)) {
      secoesExtra.push({
        titulo: "Carros exclusivos",
        links: [
          {
            href: "../../../../exclusivos/carros/",
            rotulo: "Carros exclusivos e raros no Brasil",
          },
        ],
      });
    } else if (ehMarcaMotoExclusiva(modelo.marcaSlug)) {
      secoesExtra.push({
        titulo: "Motos exclusivas",
        links: [
          {
            href: "../../../../exclusivos/motos/",
            rotulo: "Motos exclusivas no Brasil",
          },
        ],
      });
    }

    const temPaginaCidade = cidadesSel.some((c) => c.codigo === codigo);
    const destaques =
      qtdMarcaCid > 0
        ? [
            {
              rotulo: `${modelo.marcaNome} em ${nomeCidade}`,
              total: qtdMarcaCid,
            },
            ...(qtdUf > 0
              ? [
                  {
                    rotulo: `${modelo.marcaNome} ${modelo.nome} em ${nomesUf[uf] || uf}`,
                    total: qtdUf,
                  },
                ]
              : []),
            {
              rotulo: `${modelo.marcaNome} ${modelo.nome} no Brasil`,
              total: modelo.total,
            },
          ]
        : [
            {
              rotulo: `${modelo.marcaNome} ${modelo.nome} no Brasil`,
              total: modelo.total,
            },
          ];

    const html = montarHtmlPagina({
      profundidade: 4,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../../#/municipio/${codigo}/modelos`,
          rotulo: `Abrir painel de ${nomeCidade} →`,
        },
        {
          href: `../../../../#/modelo/${modelo.marcaSlug}/${modelo.slug}`,
          rotulo: `Abrir painel do ${modelo.marcaNome} ${modelo.nome} →`,
        },
        {
          href: `../../../../${ctaPesquisa}`,
          rotulo: `Pesquisar ${modelo.marcaNome} em ${nomeCidade} →`,
        },
      ],
      destaquesTitulo: `Contexto do ${modelo.marcaNome} ${modelo.nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: modelo.marcaNome,
          url: `${URL_BASE}/marca/${modelo.marcaSlug}/`,
        },
        {
          nome: modelo.nome,
          url: `${URL_BASE}/modelo/${modelo.marcaSlug}/${modelo.slug}/`,
        },
        { nome: nomeCidade, url: canonical },
      ],
      secoesExtra,
      links: [
        {
          href: "../",
          rotulo: `${modelo.marcaNome} ${modelo.nome} no Brasil`,
        },
        {
          href: `../../../../marca/${modelo.marcaSlug}/`,
          rotulo: `${modelo.marcaNome} no Brasil`,
        },
        ...(paginasMarcaCidade.has(`${modelo.marcaSlug}/${slugCid}`)
          ? [
              {
                href: `../../../../marca/${modelo.marcaSlug}/${slugCid}/`,
                rotulo: `${modelo.marcaNome} em ${nomeCidade}`,
              },
            ]
          : []),
        ...(temPaginaCidade
          ? [
              {
                href: `../../../../cidade/${slugCid}/`,
                rotulo: `Frota total em ${nomeCidade}`,
              },
            ]
          : []),
        { href: "../../../../brasil/", rotulo: "Brasil" },
        ...linksPaginasSeoAltaIntencao(4),
      ],
      faq,
      datasetNome: `Frota do modelo ${modelo.marcaNome} ${modelo.nome} em ${nomeCidade}/${uf} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(
        dirDist,
        `modelo/${modelo.marcaSlug}/${modelo.slug}/${slugCid}/index.html`,
      ),
      html,
    );
    pushUrl(canonical, "0.6");
    nModeloCidades += 1;
  }

  // ——— Exclusivos: carros (nunca misturar motos) ———
  const exclusivosCarros = selecionarMarcasExclusivas(
    indice.marcas,
    MARCAS_CARROS_EXCLUSIVOS,
  );
  {
    const totalEx = exclusivosCarros.reduce((s, m) => s + m.total, 0);
    const totalFmt = formatarNumero(totalEx);
    const destaques = exclusivosCarros.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const modelosEx = [];
    for (const m of exclusivosCarros) {
      for (const mod of topModelosDaMarca(indice, m.id, 3)) {
        modelosEx.push({
          rotulo: `${m.nome} ${mod.nome}`,
          total: mod.total,
          slug: mod.slug,
        });
      }
    }
    modelosEx.sort(
      (a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
    );
    const h1 = "Carros exclusivos e raros no Brasil";
    const lead = `Marcas de carros exclusivos e raros registrados no Brasil em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM). Recorte só de carros — sem motos.`;
    const descricao = `Há ${totalFmt} veículos de marcas exclusivas de carros no Brasil (${competenciaRotulo}, SENATRAN). Veja Ferrari, Lamborghini, Porsche e outras — sem misturar motos.`;
    const canonical = `${URL_BASE}/exclusivos/carros/`;
    const titulo =
      "Carros exclusivos e raros no Brasil — Frota SENATRAN | Quantos Carros";
    const lider = exclusivosCarros[0];
    const faq = [
      {
        pergunta: "Quais carros exclusivos existem no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o recorte de carros exclusivos soma ${totalFmt} veículos em ${formatarNumero(exclusivosCarros.length)} marcas. A líder é ${lider.nome} (${formatarNumero(lider.total)}).`
          : `Consulte o painel de exclusivos do Quantos Carros para o recorte atualizado.`,
      },
      {
        pergunta: "Os números misturam carros e motos exclusivas?",
        resposta:
          "Não. Esta página e o painel interativo de exclusivos tratam só carros exclusivos. Motos exclusivas ficam em página e aba separadas.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM são omitidos das listas de destaque. Os totais de marca seguem o índice oficial SENATRAN.",
      },
    ];
    const linksMcCarros = linksMarcaCidadeDeExclusivos({
      marcas: exclusivosCarros,
      topPorSlug: topCidadesPorSlugMarca,
      slugPorCodigo,
      prefixo: "../../",
    });
    const linksEstadosCarros = [...porUf.values()]
      .sort(
        (a, b) =>
          a.nome.localeCompare(b.nome, "pt-BR") || a.uf.localeCompare(b.uf),
      )
      .map((e) => ({
        href: `./${e.uf.toLowerCase()}/`,
        rotulo: `${e.nome} (${e.uf})`,
      }));
    const linksCidadesExcCarros = topExcCarrosCid
      .filter((c) => c.slug && !ehSlugUf(c.slug))
      .map((c) => ({
        href: `./${c.slug}/`,
        rotulo: `${c.nome} (${c.uf})`,
      }));
    const linksRegioesCarros = REGIOES.map((r) => ({
      href: `./regiao/${r.slug}/`,
      rotulo: r.nome,
    }));
    const secoesExtraCarros = [];
    if (linksRegioesCarros.length > 0) {
      secoesExtraCarros.push({
        titulo: "Carros exclusivos por região",
        links: linksRegioesCarros,
      });
    }
    if (linksEstadosCarros.length > 0) {
      secoesExtraCarros.push({
        titulo: "Carros exclusivos por estado",
        links: linksEstadosCarros,
      });
    }
    if (linksCidadesExcCarros.length > 0) {
      secoesExtraCarros.push({
        titulo: "Principais cidades com carros exclusivos",
        links: linksCidadesExcCarros,
      });
    }
    secoesExtraCarros.push({
      titulo: "Rankings de carros exclusivos",
      links: [
        {
          href: "../../rankings/marcas-carros-exclusivos/",
          rotulo: "Marcas de carros exclusivos",
        },
        {
          href: "../../rankings/modelos-carros-exclusivos/",
          rotulo: "Modelos de carros exclusivos",
        },
        {
          href: "../../rankings/cidades-carros-exclusivos/",
          rotulo: "Cidades com mais carros exclusivos",
        },
        {
          href: "../../rankings/estados-carros-exclusivos/",
          rotulo: "Estados com mais carros exclusivos",
        },
      ],
    });
    if (linksMcCarros.length > 0) {
      secoesExtraCarros.push({
        titulo: "Carros exclusivos por marca e cidade",
        links: linksMcCarros,
      });
    }
    if (modelosEx.length > 0) {
      secoesExtraCarros.push({
        titulo: "Modelos em destaque (sem genéricos)",
        links: modelosEx.slice(0, TOP_DESTAQUES).map((m) => ({
          href: `../../#/exclusivos`,
          rotulo: `${m.rotulo} (${formatarNumero(m.total)})`,
        })),
      });
    }
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: totalEx,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: `../../${HASH_EXCLUSIVOS_CARROS}`,
      destaquesTitulo: "Marcas de carros exclusivos",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Carros exclusivos", url: canonical },
      ],
      secoesExtra: secoesExtraCarros,
      links: [
        { href: "../../brasil/", rotulo: "Brasil" },
        {
          href: "../../brasil/historico/",
          rotulo: "Evolução histórica no Brasil",
        },
        { href: "../motos/", rotulo: "Motos exclusivas" },
        {
          href: "../../rankings/marcas-carros-exclusivos/",
          rotulo: "Marcas de carros exclusivos",
        },
        {
          href: "../../rankings/modelos-carros-exclusivos/",
          rotulo: "Modelos de carros exclusivos",
        },
        {
          href: "../../rankings/cidades-carros-exclusivos/",
          rotulo: "Cidades com mais carros exclusivos",
        },
        {
          href: "../../rankings/estados-carros-exclusivos/",
          rotulo: "Estados com mais carros exclusivos",
        },
        { href: "../../rankings/", rotulo: "Rankings" },
        { href: "../../comparar/", rotulo: "Comparar frotas" },
        {
          href: `../../${HASH_EXCLUSIVOS_CARROS}`,
          rotulo: "Painel exclusivos",
        },
      ],
      faq,
      datasetNome: `Carros exclusivos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "exclusivos/carros/index.html"), html);
    pushUrl(canonical, "0.85");
  }

  // ——— Exclusivos: carros por região IBGE (5) ———
  for (const regiao of REGIOES) {
    const lista = listarExclusivosNaRegiao({
      marcas: exclusivosCarros,
      porUfPorSlug: porUfPorSlugExclusivos,
      ufs: regiao.ufs,
      nomesModelos: indice.modelos.nome,
    });
    const totalFmt = formatarNumero(lista.total);
    const destaques = lista.marcas.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const h1 = `Carros exclusivos no ${regiao.nome}`;
    const lead = `Marcas de carros exclusivos e raros registrados na região ${regiao.nome} em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM). Recorte só de carros — sem motos.`;
    const descricao = `Há ${totalFmt} veículos de marcas exclusivas de carros no ${regiao.nome} (${competenciaRotulo}, SENATRAN). Veja marcas, estados e cidades — sem misturar motos.`;
    const canonical = `${URL_BASE}/exclusivos/carros/regiao/${regiao.slug}/`;
    const titulo = `Carros exclusivos no ${regiao.nome}: frota por marca – ${NOME_SITE}`;
    const ctaHash = hashExclusivosCarrosRegiao(regiao.slug);
    const lider = lista.marcas[0];
    const setUfsReg = new Set(regiao.ufs);
    const topEstadosReg = regiao.ufs
      .map((ufSigla) => {
        const sub = listarExclusivosNoEstado({
          marcas: exclusivosCarros,
          porUfPorSlug: porUfPorSlugExclusivos,
          uf: ufSigla,
          nomesModelos: indice.modelos.nome,
        });
        const agg = porUf.get(ufSigla);
        return {
          uf: ufSigla,
          nome: agg?.nome || nomesUf[ufSigla] || ufSigla,
          total: sub.total,
        };
      })
      .filter((e) => e.total > 0)
      .sort((a, b) => b.total - a.total || a.uf.localeCompare(b.uf));
    const linksEstadosReg = topEstadosReg.map((e) => ({
      href: `../../${e.uf.toLowerCase()}/`,
      rotulo: `${e.nome} (${e.uf}) — ${formatarNumero(e.total)}`,
    }));
    const linksCidadesReg = topExcCarrosCid
      .filter((c) => setUfsReg.has(c.uf) && c.slug && !ehSlugUf(c.slug))
      .slice(0, TOP_DESTAQUES)
      .map((c) => ({
        href: `../../${c.slug}/`,
        rotulo: `${c.nome} (${c.uf})`,
      }));
    const faq = [
      {
        pergunta: `Quais carros exclusivos existem no ${regiao.nome}?`,
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o recorte de carros exclusivos no ${regiao.nome} soma ${totalFmt} veículos em ${formatarNumero(lista.marcas.length)} marcas. A líder é ${lider.nome} (${formatarNumero(lider.total)}).`
          : `Consulte o painel de exclusivos do Quantos Carros filtrado pela região ${regiao.nome}.`,
      },
      {
        pergunta: `Quantas Ferraris (e outras marcas exclusivas) há no ${regiao.nome}?`,
        resposta: lider
          ? `No ${regiao.nome}, a marca líder do recorte de carros exclusivos é ${lider.nome}, com ${formatarNumero(lider.total)} veículos (${competenciaRotulo}, SENATRAN). O total do recorte é ${totalFmt}.`
          : `Os totais por marca no ${regiao.nome} estão no painel interativo filtrado por região.`,
      },
      {
        pergunta: `Os números misturam carros e motos exclusivas no ${regiao.nome}?`,
        resposta:
          "Não. Esta página e o painel interativo de exclusivos filtrado por região tratam só carros exclusivos na região. Motos exclusivas ficam em página e aba separadas.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM são omitidos das listas de destaque. Os totais de marca seguem o índice oficial SENATRAN.",
      },
    ];
    const secoesExtra = [];
    if (linksEstadosReg.length > 0) {
      secoesExtra.push({
        titulo: `Estados com carros exclusivos no ${regiao.nome}`,
        links: linksEstadosReg,
      });
    }
    if (linksCidadesReg.length > 0) {
      secoesExtra.push({
        titulo: `Cidades com carros exclusivos no ${regiao.nome}`,
        links: linksCidadesReg,
      });
    }
    if (lista.modelos.length > 0) {
      secoesExtra.push({
        titulo: "Modelos em destaque (sem genéricos)",
        links: lista.modelos.map((m) => ({
          href: `../../../../${ctaHash}`,
          rotulo: `${m.rotulo} (${formatarNumero(m.total)})`,
        })),
      });
    }
    const html = montarHtmlPagina({
      profundidade: 4,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lista.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../../${ctaHash}`,
          rotulo: "Abrir painel interativo completo →",
        },
        {
          href: `../../../../#/regiao/${regiao.slug}/exclusivos`,
          rotulo: `Abrir painel do ${regiao.nome} →`,
        },
      ],
      destaquesTitulo: `Marcas de carros exclusivos no ${regiao.nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        {
          nome: "Carros exclusivos",
          url: `${URL_BASE}/exclusivos/carros/`,
        },
        { nome: regiao.nome, url: canonical },
      ],
      secoesExtra,
      links: [
        { href: "../../", rotulo: "Carros exclusivos no Brasil" },
        {
          href: `../../../../regiao/${regiao.slug}/`,
          rotulo: `Frota total no ${regiao.nome}`,
        },
        {
          href: `../../../../exclusivos/motos/regiao/${regiao.slug}/`,
          rotulo: `Motos exclusivas no ${regiao.nome}`,
        },
        { href: "../../../../brasil/", rotulo: "Brasil" },
        {
          href: `../../../../${ctaHash}`,
          rotulo: "Painel exclusivos",
        },
      ],
      faq,
      datasetNome: `Carros exclusivos na região ${regiao.nome} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, `exclusivos/carros/regiao/${regiao.slug}/index.html`),
      html,
    );
    pushUrl(canonical, "0.8");
    nExclusivosCarrosRegiao += 1;
  }

  // ——— Exclusivos: carros por UF (27 estados) ———
  for (const agg of porUf.values()) {
    const uf = agg.uf.toLowerCase();
    const nome = agg.nome;
    const regiaoUf = regiaoDaUf(agg.uf);
    const lista = listarExclusivosNoEstado({
      marcas: exclusivosCarros,
      porUfPorSlug: porUfPorSlugExclusivos,
      uf: agg.uf,
      nomesModelos: indice.modelos.nome,
    });
    const totalFmt = formatarNumero(lista.total);
    const destaques = lista.marcas.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const h1 = `Carros exclusivos em ${nome} (${agg.uf})`;
    const lead = `Marcas de carros exclusivos e raros registrados em ${nome} (${agg.uf}) em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM). Recorte só de carros — sem motos.`;
    const descricao = `Há ${totalFmt} veículos de marcas exclusivas de carros em ${nome} (${agg.uf}) (${competenciaRotulo}, SENATRAN). Frota por marca — sem misturar motos.`;
    const canonical = `${URL_BASE}/exclusivos/carros/${uf}/`;
    const titulo = `Carros exclusivos em ${nome} (${agg.uf}): frota por marca – ${NOME_SITE}`;
    const ctaHash = hashExclusivosCarrosUf(uf);
    const lider = lista.marcas[0];
    const faq = [
      {
        pergunta: `Quais carros exclusivos existem em ${nome}?`,
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o recorte de carros exclusivos em ${nome} (${agg.uf}) soma ${totalFmt} veículos em ${formatarNumero(lista.marcas.length)} marcas. A líder é ${lider.nome} (${formatarNumero(lider.total)}).`
          : `Consulte o painel de exclusivos do Quantos Carros filtrado por ${nome}.`,
      },
      {
        pergunta: `Os números misturam carros e motos exclusivas em ${nome}?`,
        resposta:
          "Não. Esta página e o painel interativo de exclusivos filtrado por estado tratam só carros exclusivos no estado. Motos exclusivas ficam em página e aba separadas.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM são omitidos das listas de destaque. Os totais de marca seguem o índice oficial SENATRAN.",
      },
    ];
    const linksMe = linksMarcaEstadoDeExclusivos({
      marcas: lista.marcas,
      uf,
      nomeEstado: nome,
      paginasExistentes: paginasMarcaEstado,
      prefixo: "../../../",
    });
    const linksCidadesUf = topExcCarrosCid
      .filter((c) => c.uf === agg.uf && c.slug && !ehSlugUf(c.slug))
      .map((c) => ({
        href: `../${c.slug}/`,
        rotulo: c.nome,
      }));
    const secoesExtra = [];
    if (linksMe.length > 0) {
      secoesExtra.push({
        titulo: `Marcas exclusivas com página em ${nome}`,
        links: linksMe,
      });
    }
    if (linksCidadesUf.length > 0) {
      secoesExtra.push({
        titulo: `Cidades com carros exclusivos em ${nome}`,
        links: linksCidadesUf,
      });
    }
    if (lista.modelos.length > 0) {
      secoesExtra.push({
        titulo: "Modelos em destaque (sem genéricos)",
        links: lista.modelos.map((m) => ({
          href: `../../../${ctaHash}`,
          rotulo: `${m.rotulo} (${formatarNumero(m.total)})`,
        })),
      });
    }
    const linksUf = [
      { href: "../", rotulo: "Carros exclusivos no Brasil" },
      {
        href: `../../../estado/${uf}/`,
        rotulo: `Frota total em ${nome}`,
      },
    ];
    if (regiaoUf) {
      linksUf.push({
        href: `../regiao/${regiaoUf.slug}/`,
        rotulo: `Carros exclusivos no ${regiaoUf.nome}`,
      });
    }
    linksUf.push(
      {
        href: `../../../exclusivos/motos/${uf}/`,
        rotulo: "Motos exclusivas",
      },
      { href: "../../../brasil/", rotulo: "Brasil" },
      {
        href: `../../../${ctaHash}`,
        rotulo: "Painel exclusivos",
      },
    );
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lista.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../${ctaHash}`,
          rotulo: "Abrir painel interativo completo →",
        },
        {
          href: `../../../#/estado/${uf}/exclusivos`,
          rotulo: `Abrir painel de ${nome} →`,
        },
      ],
      destaquesTitulo: `Marcas de carros exclusivos em ${nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        {
          nome: "Carros exclusivos",
          url: `${URL_BASE}/exclusivos/carros/`,
        },
        ...(regiaoUf
          ? [
              {
                nome: regiaoUf.nome,
                url: `${URL_BASE}/exclusivos/carros/regiao/${regiaoUf.slug}/`,
              },
            ]
          : []),
        { nome, url: canonical },
      ],
      secoesExtra,
      links: linksUf,
      faq,
      datasetNome: `Carros exclusivos em ${nome}/${agg.uf} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, `exclusivos/carros/${uf}/index.html`), html);
    pushUrl(canonical, "0.8");
    nExclusivosCarrosUf += 1;
  }

  // ——— Exclusivos: carros por cidade (top 50) ———
  for (const cid of topExcCarrosCid) {
    if (!cid.slug || ehSlugUf(cid.slug)) continue;
    const lista = listarExclusivosNoMunicipio({
      marcas: exclusivosCarros,
      porPosPorSlug: porPosPorSlugMarca,
      posicaoGeo: cid.posicaoGeo,
      nomesModelos: indice.modelos.nome,
    });
    const totalFmt = formatarNumero(lista.total);
    const destaques = lista.marcas.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const nomeEstado = nomesUf[cid.uf] || cid.uf;
    const ufLower = String(cid.uf).toLowerCase();
    const h1 = `Carros exclusivos em ${cid.nome} (${cid.uf})`;
    const lead = `Marcas de carros exclusivos e raros registrados em ${cid.nome} (${cid.uf}) em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM). Recorte só de carros — sem motos.`;
    const descricao = `Há ${totalFmt} veículos de marcas exclusivas de carros em ${cid.nome} (${cid.uf}) (${competenciaRotulo}, SENATRAN). Frota por marca — sem misturar motos.`;
    const canonical = `${URL_BASE}/exclusivos/carros/${cid.slug}/`;
    const titulo = `Carros exclusivos em ${cid.nome}: frota por marca – ${NOME_SITE}`;
    const ctaHash = hashExclusivosCarrosCidade(cid.codigo);
    const lider = lista.marcas[0];
    const faq = [
      {
        pergunta: `Quais carros exclusivos existem em ${cid.nome}?`,
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o recorte de carros exclusivos em ${cid.nome} (${cid.uf}) soma ${totalFmt} veículos em ${formatarNumero(lista.marcas.length)} marcas. A líder é ${lider.nome} (${formatarNumero(lider.total)}).`
          : `Consulte o painel de exclusivos do Quantos Carros filtrado por ${cid.nome}.`,
      },
      {
        pergunta: `Os números misturam carros e motos exclusivas em ${cid.nome}?`,
        resposta:
          "Não. Esta página e o painel interativo de exclusivos filtrado por município tratam só carros exclusivos no município. Motos exclusivas ficam em página e aba separadas.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM são omitidos das listas de destaque. Os totais de marca seguem o índice oficial SENATRAN.",
      },
    ];
    const linksMc = linksMarcaCidadeDeExclusivosNoMunicipio({
      marcas: lista.marcas,
      slugCidade: cid.slug,
      nomeCidade: cid.nome,
      paginasExistentes: paginasMarcaCidade,
      prefixo: "../../../",
    });
    const secoesExtra = [];
    if (linksMc.length > 0) {
      secoesExtra.push({
        titulo: `Marcas exclusivas com página em ${cid.nome}`,
        links: linksMc,
      });
    }
    if (lista.modelos.length > 0) {
      secoesExtra.push({
        titulo: "Modelos em destaque (sem genéricos)",
        links: lista.modelos.map((m) => ({
          href: `../../../${ctaHash}`,
          rotulo: `${m.rotulo} (${formatarNumero(m.total)})`,
        })),
      });
    }
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lista.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../${ctaHash}`,
          rotulo: "Abrir painel interativo completo →",
        },
        {
          href: `../../../#/municipio/${cid.codigo}/exclusivos`,
          rotulo: `Abrir painel de ${cid.nome} →`,
        },
      ],
      destaquesTitulo: `Marcas de carros exclusivos em ${cid.nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        {
          nome: "Carros exclusivos",
          url: `${URL_BASE}/exclusivos/carros/`,
        },
        {
          nome: nomeEstado,
          url: `${URL_BASE}/exclusivos/carros/${ufLower}/`,
        },
        { nome: cid.nome, url: canonical },
      ],
      secoesExtra,
      links: [
        { href: "../", rotulo: "Carros exclusivos no Brasil" },
        {
          href: `../${ufLower}/`,
          rotulo: `Carros exclusivos em ${nomeEstado}`,
        },
        {
          href: `../../../cidade/${cid.slug}/`,
          rotulo: `Frota total em ${cid.nome}`,
        },
        setExcMotosCid.has(cid.codigo)
          ? {
              href: `../../../exclusivos/motos/${cid.slug}/`,
              rotulo: `Motos exclusivas em ${cid.nome}`,
            }
          : {
              href: "../../../exclusivos/motos/",
              rotulo: "Motos exclusivas",
            },
        { href: "../../../brasil/", rotulo: "Brasil" },
        {
          href: `../../../${ctaHash}`,
          rotulo: "Painel exclusivos",
        },
      ],
      faq,
      datasetNome: `Carros exclusivos em ${cid.nome}/${cid.uf} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, `exclusivos/carros/${cid.slug}/index.html`),
      html,
    );
    pushUrl(canonical, "0.75");
    nExclusivosCarrosCid += 1;
  }

  // ——— Exclusivos: motos (nunca misturar carros) ———
  const exclusivosMotos = selecionarMarcasExclusivas(
    indice.marcas,
    MARCAS_MOTOS_EXCLUSIVAS,
  );
  {
    const totalEx = exclusivosMotos.reduce((s, m) => s + m.total, 0);
    const totalFmt = formatarNumero(totalEx);
    const destaques = exclusivosMotos.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const modelosEx = [];
    for (const m of exclusivosMotos) {
      for (const mod of topModelosDaMarca(indice, m.id, 3)) {
        modelosEx.push({
          rotulo: `${m.nome} ${mod.nome}`,
          total: mod.total,
        });
      }
    }
    modelosEx.sort(
      (a, b) => b.total - a.total || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
    );
    const h1 = "Motos exclusivas e raras no Brasil";
    const lead = `Marcas de motos exclusivas e raras registradas no Brasil em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM). Recorte só de motos — sem carros.`;
    const descricao = `Há ${totalFmt} veículos de marcas exclusivas de motos no Brasil (${competenciaRotulo}, SENATRAN). Veja Ducati, Harley-Davidson, Triumph e outras — sem misturar carros.`;
    const canonical = `${URL_BASE}/exclusivos/motos/`;
    const titulo =
      "Motos exclusivas e raras no Brasil — Frota SENATRAN | Quantos Carros";
    const lider = exclusivosMotos[0];
    const faq = [
      {
        pergunta: "Quais motos exclusivas existem no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o recorte de motos exclusivas soma ${totalFmt} veículos em ${formatarNumero(exclusivosMotos.length)} marcas. A líder é ${lider.nome} (${formatarNumero(lider.total)}).`
          : `Consulte o painel de motos exclusivas do Quantos Carros.`,
      },
      {
        pergunta: "Os números misturam motos e carros exclusivos?",
        resposta:
          "Não. Esta página e o painel interativo de motos exclusivas tratam só motos. Carros exclusivos ficam em página e aba separadas.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM são omitidos das listas de destaque. Os totais de marca seguem o índice oficial SENATRAN.",
      },
    ];
    const linksMcMotos = linksMarcaCidadeDeExclusivos({
      marcas: exclusivosMotos,
      topPorSlug: topCidadesPorSlugMarca,
      slugPorCodigo,
      prefixo: "../../",
    });
    const linksEstadosMotos = [...porUf.values()]
      .sort(
        (a, b) =>
          a.nome.localeCompare(b.nome, "pt-BR") || a.uf.localeCompare(b.uf),
      )
      .map((e) => ({
        href: `./${e.uf.toLowerCase()}/`,
        rotulo: `${e.nome} (${e.uf})`,
      }));
    const linksCidadesExcMotos = topExcMotosCid
      .filter((c) => c.slug && !ehSlugUf(c.slug))
      .map((c) => ({
        href: `./${c.slug}/`,
        rotulo: `${c.nome} (${c.uf})`,
      }));
    const linksRegioesMotos = REGIOES.map((r) => ({
      href: `./regiao/${r.slug}/`,
      rotulo: r.nome,
    }));
    const secoesExtraMotos = [];
    if (linksRegioesMotos.length > 0) {
      secoesExtraMotos.push({
        titulo: "Motos exclusivas por região",
        links: linksRegioesMotos,
      });
    }
    if (linksEstadosMotos.length > 0) {
      secoesExtraMotos.push({
        titulo: "Motos exclusivas por estado",
        links: linksEstadosMotos,
      });
    }
    if (linksCidadesExcMotos.length > 0) {
      secoesExtraMotos.push({
        titulo: "Principais cidades com motos exclusivas",
        links: linksCidadesExcMotos,
      });
    }
    secoesExtraMotos.push({
      titulo: "Rankings de motos exclusivas",
      links: [
        {
          href: "../../rankings/marcas-motos-exclusivas/",
          rotulo: "Marcas de motos exclusivas",
        },
        {
          href: "../../rankings/modelos-motos-exclusivas/",
          rotulo: "Modelos de motos exclusivas",
        },
        {
          href: "../../rankings/cidades-motos-exclusivas/",
          rotulo: "Cidades com mais motos exclusivas",
        },
        {
          href: "../../rankings/estados-motos-exclusivas/",
          rotulo: "Estados com mais motos exclusivas",
        },
      ],
    });
    if (linksMcMotos.length > 0) {
      secoesExtraMotos.push({
        titulo: "Motos exclusivas por marca e cidade",
        links: linksMcMotos,
      });
    }
    if (modelosEx.length > 0) {
      secoesExtraMotos.push({
        titulo: "Modelos em destaque (sem genéricos)",
        links: modelosEx.slice(0, TOP_DESTAQUES).map((m) => ({
          href: `../../${HASH_EXCLUSIVOS_MOTOS}`,
          rotulo: `${m.rotulo} (${formatarNumero(m.total)})`,
        })),
      });
    }
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: totalEx,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: `../../${HASH_EXCLUSIVOS_MOTOS}`,
      destaquesTitulo: "Marcas de motos exclusivas",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Motos exclusivas", url: canonical },
      ],
      secoesExtra: secoesExtraMotos,
      links: [
        { href: "../../brasil/", rotulo: "Brasil" },
        {
          href: "../../brasil/historico/",
          rotulo: "Evolução histórica no Brasil",
        },
        { href: "../carros/", rotulo: "Carros exclusivos" },
        {
          href: "../../rankings/marcas-motos-exclusivas/",
          rotulo: "Marcas de motos exclusivas",
        },
        {
          href: "../../rankings/modelos-motos-exclusivas/",
          rotulo: "Modelos de motos exclusivas",
        },
        {
          href: "../../rankings/cidades-motos-exclusivas/",
          rotulo: "Cidades com mais motos exclusivas",
        },
        {
          href: "../../rankings/estados-motos-exclusivas/",
          rotulo: "Estados com mais motos exclusivas",
        },
        { href: "../../rankings/", rotulo: "Rankings" },
        { href: "../../comparar/", rotulo: "Comparar frotas" },
        {
          href: `../../${HASH_EXCLUSIVOS_MOTOS}`,
          rotulo: "Painel motos exclusivas",
        },
      ],
      faq,
      datasetNome: `Motos exclusivas no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "exclusivos/motos/index.html"), html);
    pushUrl(canonical, "0.85");
  }

  // ——— Exclusivos: motos por região IBGE (5) ———
  for (const regiao of REGIOES) {
    const lista = listarExclusivosNaRegiao({
      marcas: exclusivosMotos,
      porUfPorSlug: porUfPorSlugExclusivos,
      ufs: regiao.ufs,
      nomesModelos: indice.modelos.nome,
    });
    const totalFmt = formatarNumero(lista.total);
    const destaques = lista.marcas.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const h1 = `Motos exclusivas no ${regiao.nome}`;
    const lead = `Marcas de motos exclusivas e raras registradas na região ${regiao.nome} em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM). Recorte só de motos — sem carros.`;
    const descricao = `Há ${totalFmt} veículos de marcas exclusivas de motos no ${regiao.nome} (${competenciaRotulo}, SENATRAN). Veja marcas, estados e cidades — sem misturar carros.`;
    const canonical = `${URL_BASE}/exclusivos/motos/regiao/${regiao.slug}/`;
    const titulo = `Motos exclusivas no ${regiao.nome}: frota por marca – ${NOME_SITE}`;
    const ctaHash = hashExclusivosMotosRegiao(regiao.slug);
    const lider = lista.marcas[0];
    const setUfsReg = new Set(regiao.ufs);
    const topEstadosReg = regiao.ufs
      .map((ufSigla) => {
        const sub = listarExclusivosNoEstado({
          marcas: exclusivosMotos,
          porUfPorSlug: porUfPorSlugExclusivos,
          uf: ufSigla,
          nomesModelos: indice.modelos.nome,
        });
        const agg = porUf.get(ufSigla);
        return {
          uf: ufSigla,
          nome: agg?.nome || nomesUf[ufSigla] || ufSigla,
          total: sub.total,
        };
      })
      .filter((e) => e.total > 0)
      .sort((a, b) => b.total - a.total || a.uf.localeCompare(b.uf));
    const linksEstadosReg = topEstadosReg.map((e) => ({
      href: `../../${e.uf.toLowerCase()}/`,
      rotulo: `${e.nome} (${e.uf}) — ${formatarNumero(e.total)}`,
    }));
    const linksCidadesReg = topExcMotosCid
      .filter((c) => setUfsReg.has(c.uf) && c.slug && !ehSlugUf(c.slug))
      .slice(0, TOP_DESTAQUES)
      .map((c) => ({
        href: `../../${c.slug}/`,
        rotulo: `${c.nome} (${c.uf})`,
      }));
    const faq = [
      {
        pergunta: `Quais motos exclusivas existem no ${regiao.nome}?`,
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o recorte de motos exclusivas no ${regiao.nome} soma ${totalFmt} veículos em ${formatarNumero(lista.marcas.length)} marcas. A líder é ${lider.nome} (${formatarNumero(lider.total)}).`
          : `Consulte o painel de motos exclusivas do Quantos Carros filtrado pela região ${regiao.nome}.`,
      },
      {
        pergunta: `Quantas Ducatis (e outras motos exclusivas) há no ${regiao.nome}?`,
        resposta: lider
          ? `No ${regiao.nome}, a marca líder do recorte de motos exclusivas é ${lider.nome}, com ${formatarNumero(lider.total)} veículos (${competenciaRotulo}, SENATRAN). O total do recorte é ${totalFmt}.`
          : `Os totais por marca no ${regiao.nome} estão no painel interativo filtrado por região.`,
      },
      {
        pergunta: `Os números misturam motos e carros exclusivos no ${regiao.nome}?`,
        resposta:
          "Não. Esta página e o painel interativo de motos exclusivas filtrado por região tratam só motos na região. Carros exclusivos ficam em página e aba separadas.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM são omitidos das listas de destaque. Os totais de marca seguem o índice oficial SENATRAN.",
      },
    ];
    const secoesExtra = [];
    if (linksEstadosReg.length > 0) {
      secoesExtra.push({
        titulo: `Estados com motos exclusivas no ${regiao.nome}`,
        links: linksEstadosReg,
      });
    }
    if (linksCidadesReg.length > 0) {
      secoesExtra.push({
        titulo: `Cidades com motos exclusivas no ${regiao.nome}`,
        links: linksCidadesReg,
      });
    }
    if (lista.modelos.length > 0) {
      secoesExtra.push({
        titulo: "Modelos em destaque (sem genéricos)",
        links: lista.modelos.map((m) => ({
          href: `../../../../${ctaHash}`,
          rotulo: `${m.rotulo} (${formatarNumero(m.total)})`,
        })),
      });
    }
    const html = montarHtmlPagina({
      profundidade: 4,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lista.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../../${ctaHash}`,
          rotulo: "Abrir painel interativo completo →",
        },
        {
          href: `../../../../#/regiao/${regiao.slug}/exclusivos`,
          rotulo: `Abrir painel do ${regiao.nome} →`,
        },
      ],
      destaquesTitulo: `Marcas de motos exclusivas no ${regiao.nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        {
          nome: "Motos exclusivas",
          url: `${URL_BASE}/exclusivos/motos/`,
        },
        { nome: regiao.nome, url: canonical },
      ],
      secoesExtra,
      links: [
        { href: "../../", rotulo: "Motos exclusivas no Brasil" },
        {
          href: `../../../../regiao/${regiao.slug}/`,
          rotulo: `Frota total no ${regiao.nome}`,
        },
        {
          href: `../../../../exclusivos/carros/regiao/${regiao.slug}/`,
          rotulo: `Carros exclusivos no ${regiao.nome}`,
        },
        { href: "../../../../brasil/", rotulo: "Brasil" },
        {
          href: `../../../../${ctaHash}`,
          rotulo: "Painel motos exclusivas",
        },
      ],
      faq,
      datasetNome: `Motos exclusivas na região ${regiao.nome} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, `exclusivos/motos/regiao/${regiao.slug}/index.html`),
      html,
    );
    pushUrl(canonical, "0.8");
    nExclusivosMotosRegiao += 1;
  }

  // ——— Exclusivos: motos por UF (27 estados) ———
  for (const agg of porUf.values()) {
    const uf = agg.uf.toLowerCase();
    const nome = agg.nome;
    const regiaoUf = regiaoDaUf(agg.uf);
    const lista = listarExclusivosNoEstado({
      marcas: exclusivosMotos,
      porUfPorSlug: porUfPorSlugExclusivos,
      uf: agg.uf,
      nomesModelos: indice.modelos.nome,
    });
    const totalFmt = formatarNumero(lista.total);
    const destaques = lista.marcas.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const h1 = `Motos exclusivas em ${nome} (${agg.uf})`;
    const lead = `Marcas de motos exclusivas e raras registradas em ${nome} (${agg.uf}) em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM). Recorte só de motos — sem carros.`;
    const descricao = `Há ${totalFmt} veículos de marcas exclusivas de motos em ${nome} (${agg.uf}) (${competenciaRotulo}, SENATRAN). Frota por marca — sem misturar carros.`;
    const canonical = `${URL_BASE}/exclusivos/motos/${uf}/`;
    const titulo = `Motos exclusivas em ${nome} (${agg.uf}): frota por marca – ${NOME_SITE}`;
    const ctaHash = hashExclusivosMotosUf(uf);
    const lider = lista.marcas[0];
    const faq = [
      {
        pergunta: `Quais motos exclusivas existem em ${nome}?`,
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o recorte de motos exclusivas em ${nome} (${agg.uf}) soma ${totalFmt} veículos em ${formatarNumero(lista.marcas.length)} marcas. A líder é ${lider.nome} (${formatarNumero(lider.total)}).`
          : `Consulte o painel de motos exclusivas do Quantos Carros filtrado por ${nome}.`,
      },
      {
        pergunta: `Os números misturam motos e carros exclusivos em ${nome}?`,
        resposta:
          "Não. Esta página e o painel interativo de motos exclusivas filtrado por estado tratam só motos no estado. Carros exclusivos ficam em página e aba separadas.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM são omitidos das listas de destaque. Os totais de marca seguem o índice oficial SENATRAN.",
      },
    ];
    const linksMe = linksMarcaEstadoDeExclusivos({
      marcas: lista.marcas,
      uf,
      nomeEstado: nome,
      paginasExistentes: paginasMarcaEstado,
      prefixo: "../../../",
    });
    const linksCidadesUf = topExcMotosCid
      .filter((c) => c.uf === agg.uf && c.slug && !ehSlugUf(c.slug))
      .map((c) => ({
        href: `../${c.slug}/`,
        rotulo: c.nome,
      }));
    const secoesExtra = [];
    if (linksMe.length > 0) {
      secoesExtra.push({
        titulo: `Marcas exclusivas com página em ${nome}`,
        links: linksMe,
      });
    }
    if (linksCidadesUf.length > 0) {
      secoesExtra.push({
        titulo: `Cidades com motos exclusivas em ${nome}`,
        links: linksCidadesUf,
      });
    }
    if (lista.modelos.length > 0) {
      secoesExtra.push({
        titulo: "Modelos em destaque (sem genéricos)",
        links: lista.modelos.map((m) => ({
          href: `../../../${ctaHash}`,
          rotulo: `${m.rotulo} (${formatarNumero(m.total)})`,
        })),
      });
    }
    const linksUf = [
      { href: "../", rotulo: "Motos exclusivas no Brasil" },
      {
        href: `../../../estado/${uf}/`,
        rotulo: `Frota total em ${nome}`,
      },
    ];
    if (regiaoUf) {
      linksUf.push({
        href: `../regiao/${regiaoUf.slug}/`,
        rotulo: `Motos exclusivas no ${regiaoUf.nome}`,
      });
    }
    linksUf.push(
      {
        href: `../../../exclusivos/carros/${uf}/`,
        rotulo: "Carros exclusivos",
      },
      { href: "../../../brasil/", rotulo: "Brasil" },
      {
        href: `../../../${ctaHash}`,
        rotulo: "Painel motos exclusivas",
      },
    );
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lista.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../${ctaHash}`,
          rotulo: "Abrir painel interativo completo →",
        },
        {
          href: `../../../#/estado/${uf}/exclusivos`,
          rotulo: `Abrir painel de ${nome} →`,
        },
      ],
      destaquesTitulo: `Marcas de motos exclusivas em ${nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        {
          nome: "Motos exclusivas",
          url: `${URL_BASE}/exclusivos/motos/`,
        },
        ...(regiaoUf
          ? [
              {
                nome: regiaoUf.nome,
                url: `${URL_BASE}/exclusivos/motos/regiao/${regiaoUf.slug}/`,
              },
            ]
          : []),
        { nome, url: canonical },
      ],
      secoesExtra,
      links: linksUf,
      faq,
      datasetNome: `Motos exclusivas em ${nome}/${agg.uf} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, `exclusivos/motos/${uf}/index.html`), html);
    pushUrl(canonical, "0.8");
    nExclusivosMotosUf += 1;
  }

  // ——— Exclusivos: motos por cidade (top 50) ———
  for (const cid of topExcMotosCid) {
    if (!cid.slug || ehSlugUf(cid.slug)) continue;
    const lista = listarExclusivosNoMunicipio({
      marcas: exclusivosMotos,
      porPosPorSlug: porPosPorSlugMarca,
      posicaoGeo: cid.posicaoGeo,
      nomesModelos: indice.modelos.nome,
    });
    const totalFmt = formatarNumero(lista.total);
    const destaques = lista.marcas.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const nomeEstado = nomesUf[cid.uf] || cid.uf;
    const ufLower = String(cid.uf).toLowerCase();
    const h1 = `Motos exclusivas em ${cid.nome} (${cid.uf})`;
    const lead = `Marcas de motos exclusivas e raras registradas em ${cid.nome} (${cid.uf}) em ${competenciaRotulo}, segundo a SENATRAN (marca/modelo RENAVAM). Recorte só de motos — sem carros.`;
    const descricao = `Há ${totalFmt} veículos de marcas exclusivas de motos em ${cid.nome} (${cid.uf}) (${competenciaRotulo}, SENATRAN). Frota por marca — sem misturar carros.`;
    const canonical = `${URL_BASE}/exclusivos/motos/${cid.slug}/`;
    const titulo = `Motos exclusivas em ${cid.nome}: frota por marca – ${NOME_SITE}`;
    const ctaHash = hashExclusivosMotosCidade(cid.codigo);
    const lider = lista.marcas[0];
    const faq = [
      {
        pergunta: `Quais motos exclusivas existem em ${cid.nome}?`,
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o recorte de motos exclusivas em ${cid.nome} (${cid.uf}) soma ${totalFmt} veículos em ${formatarNumero(lista.marcas.length)} marcas. A líder é ${lider.nome} (${formatarNumero(lider.total)}).`
          : `Consulte o painel de motos exclusivas do Quantos Carros filtrado por ${cid.nome}.`,
      },
      {
        pergunta: `Os números misturam motos e carros exclusivos em ${cid.nome}?`,
        resposta:
          "Não. Esta página e o painel interativo de motos exclusivas filtrado por município tratam só motos no município. Carros exclusivos ficam em página e aba separadas.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM são omitidos das listas de destaque. Os totais de marca seguem o índice oficial SENATRAN.",
      },
    ];
    const linksMc = linksMarcaCidadeDeExclusivosNoMunicipio({
      marcas: lista.marcas,
      slugCidade: cid.slug,
      nomeCidade: cid.nome,
      paginasExistentes: paginasMarcaCidade,
      prefixo: "../../../",
    });
    const secoesExtra = [];
    if (linksMc.length > 0) {
      secoesExtra.push({
        titulo: `Marcas exclusivas com página em ${cid.nome}`,
        links: linksMc,
      });
    }
    if (lista.modelos.length > 0) {
      secoesExtra.push({
        titulo: "Modelos em destaque (sem genéricos)",
        links: lista.modelos.map((m) => ({
          href: `../../../${ctaHash}`,
          rotulo: `${m.rotulo} (${formatarNumero(m.total)})`,
        })),
      });
    }
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lista.total,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../../${ctaHash}`,
          rotulo: "Abrir painel interativo completo →",
        },
        {
          href: `../../../#/municipio/${cid.codigo}/exclusivos`,
          rotulo: `Abrir painel de ${cid.nome} →`,
        },
      ],
      destaquesTitulo: `Marcas de motos exclusivas em ${cid.nome}`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        {
          nome: "Motos exclusivas",
          url: `${URL_BASE}/exclusivos/motos/`,
        },
        {
          nome: nomeEstado,
          url: `${URL_BASE}/exclusivos/motos/${ufLower}/`,
        },
        { nome: cid.nome, url: canonical },
      ],
      secoesExtra,
      links: [
        { href: "../", rotulo: "Motos exclusivas no Brasil" },
        {
          href: `../${ufLower}/`,
          rotulo: `Motos exclusivas em ${nomeEstado}`,
        },
        {
          href: `../../../cidade/${cid.slug}/`,
          rotulo: `Frota total em ${cid.nome}`,
        },
        setExcCarrosCid.has(cid.codigo)
          ? {
              href: `../../../exclusivos/carros/${cid.slug}/`,
              rotulo: `Carros exclusivos em ${cid.nome}`,
            }
          : {
              href: "../../../exclusivos/carros/",
              rotulo: "Carros exclusivos",
            },
        { href: "../../../brasil/", rotulo: "Brasil" },
        {
          href: `../../../${ctaHash}`,
          rotulo: "Painel motos exclusivas",
        },
      ],
      faq,
      datasetNome: `Motos exclusivas em ${cid.nome}/${cid.uf} (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, `exclusivos/motos/${cid.slug}/index.html`),
      html,
    );
    pushUrl(canonical, "0.75");
    nExclusivosMotosCid += 1;
  }

  // ——— Rankings (hub + páginas específicas de alta busca) ———
  let nRankings = 0;
  {
    const topCid = [...cidadesSel]
      .sort((a, b) => b.total - a.total || a.codigo.localeCompare(b.codigo))
      .slice(0, TOP_RANKINGS);
    const topEst = [...porUf.values()]
      .sort((a, b) => b.total - a.total || a.uf.localeCompare(b.uf))
      .slice(0, TOP_RANKINGS);
    const liderCid = topCid[0];
    const liderEst = topEst[0];
    const totalFmt = formatarNumero(totalNacional);
    const h1 = "Ranking de cidades e estados com mais carros no Brasil";
    const lead = `Maiores frotas municipais e estaduais em ${competenciaRotulo}, segundo dados abertos da SENATRAN.`;
    const descricao = liderCid
      ? `Ranking SENATRAN (${competenciaRotulo}): ${liderCid.nome} (${liderCid.uf}) lidera entre municípios com ${formatarNumero(liderCid.total)} veículos. Frota nacional: ${totalFmt}.`
      : `Ranking de cidades e estados com mais veículos no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/`;
    const titulo =
      "Ranking de cidades e estados com mais carros no Brasil — SENATRAN | Quantos Carros";
    const destaques = topCid.slice(0, TOP_DESTAQUES).map((c) => {
      const slug = slugPorCodigo.get(c.codigo) ?? c.slug;
      return {
        rotulo: `${c.nome} (${c.uf})`,
        total: c.total,
        ...(slug ? { href: `../cidade/${slug}/` } : {}),
      };
    });
    const faq = [
      {
        pergunta: "Qual cidade tem mais carros no Brasil?",
        resposta: liderCid
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${liderCid.nome} (${liderCid.uf}) tem ${formatarNumero(liderCid.total)} veículos registrados.`
          : "Consulte o painel de rankings do Quantos Carros.",
      },
      {
        pergunta: "Qual estado tem mais carros no Brasil?",
        resposta: liderEst
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${liderEst.nome} (${liderEst.uf}) tem ${formatarNumero(liderEst.total)} veículos registrados.`
          : "Consulte o ranking de estados no Quantos Carros.",
      },
      {
        pergunta: "Posso abrir o ranking interativo?",
        resposta:
          "Sim. Use o botão Abrir painel interativo completo para marcas, modelos e filtros por UF no Quantos Carros.",
      },
    ];
    const linksEst = topEst.map((e) => ({
      href: `../estado/${e.uf.toLowerCase()}/`,
      rotulo: `${e.nome} (${e.uf})`,
    }));
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: liderCid?.total ?? totalNacional,
      rotuloNumero: liderCid
        ? rotuloKpiPrimeiroColocado(liderCid.nome, liderCid.uf, "frota total")
        : "Total de veículos no Brasil",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../#/ranking",
      destaquesTitulo: "Top cidades por frota",
      destaques,
      breadcrumb: [breadcrumbInicio(), { nome: "Rankings", url: canonical }],
      secoesExtra: [
        ...secoesRankingsEspecificos(1),
        {
          // Top cidades ficam só em "Top cidades por frota" (destaques) —
          // evita hrefs /cidade/<slug>/ duplicados no hub (auditoria Playwright).
          titulo: "Top estados por frota",
          links: linksEst.slice(0, TOP_DESTAQUES),
        },
      ],
      links: [
        { href: "../brasil/", rotulo: "Brasil" },
        {
          href: "../brasil/historico/",
          rotulo: "Evolução histórica no Brasil",
        },
        { href: "../#/ranking/municipios", rotulo: "Ranking de municípios" },
        { href: "../#/ranking/estados", rotulo: "Ranking de estados (painel)" },
        {
          href: "../#/ranking?tipo=marcas",
          rotulo: "Ranking de marcas (painel)",
        },
        { href: "../exclusivos/carros/", rotulo: "Carros exclusivos" },
        { href: "../exclusivos/motos/", rotulo: "Motos exclusivas" },
        { href: "../comparar/", rotulo: "Comparar frotas" },
        ...linksDiretoriosSeoTopoFunil(1),
      ],
      faq,
      datasetNome: `Ranking de frota no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "rankings/index.html"), html);
    pushUrl(canonical, "0.85");
    nRankings += 1;
  }

  // ——— /rankings/cidades-mais-carros/ ———
  {
    const lista = rankingCidadesAutos
      .map((c) => {
        const slug = slugPorCodigo.get(c.codigo);
        if (!slug) return null;
        return { ...c, slug };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Cidades com mais carros no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios por automóveis registrados em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Cidades com mais carros no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.automoveis)} automóveis.`
      : `Cidades com mais carros no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-mais-carros/`;
    const titulo =
      "Cidades com mais carros no Brasil — SENATRAN | Quantos Carros";
    const destaques = lista.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: c.automoveis,
      href: `../../cidade/${c.slug}/`,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais carros no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.automoveis)} automóveis registrados.`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta: "O ranking usa a frota total ou só automóveis?",
        resposta:
          "Esta página ordena municípios pelos automóveis de passeio registrados na SENATRAN — não pela frota total. Para todos os tipos de veículo somados, veja o ranking de cidades com maior frota.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de municípios?",
        resposta:
          "Sim. Use o botão Abrir painel interativo completo — com os mesmos dados oficiais.",
      },
    ];
    const linksOutrosRankCidadesCarros = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-maior-frota/",
        rotulo: "Cidades com maior frota de veículos",
      },
      {
        href: "../cidades-veiculos-por-habitante/",
        rotulo: "Cidades: veículos por habitante",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-mais-carros") &&
          !l.href.includes("cidades-maior-frota") &&
          !l.href.includes("cidades-veiculos-por-habitante"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.automoveis ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "automóveis")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/municipios",
      destaquesTitulo: "Top municípios por automóveis",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com mais carros", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesCarros,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios",
            rotulo: "Painel de municípios",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesCarros,
      ),
      faq,
      datasetNome: `Cidades com mais carros no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-mais-carros/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-maior-frota/ ———
  {
    // Top 50 por frota TOTAL entra em codigosRankingCidades → páginas
    // `/cidade/<slug>/` garantidas; fallback SPA se faltar slug.
    const lista = rankingCidadesMaiorFrota.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      const taxa = porMil(c.total, c.populacao);
      const taxaFmt = taxa == null ? null : formatarPorMil(taxa);
      return {
        ...c,
        slug: slug ?? null,
        taxaFmt,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const h1 = "Cidades com maior frota de veículos no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios pela frota total registrada em ${competenciaRotulo} (SENATRAN) — automóveis, motos, caminhões, ônibus e demais tipos somados. Mesmo critério do ranking interativo padrão de municípios (frota total, ordem decrescente). Diferente de cidades com mais carros (só automóveis) e de veículos por habitante (taxa de motorização).`;
    const descricao = lider
      ? `Cidades com maior frota de veículos no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.total)} veículos.`
      : `Cidades com maior frota de veículos no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-maior-frota/`;
    const titulo =
      "Cidades com maior frota de veículos no Brasil — SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => ({
      rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
      total: c.total,
      quantidade: c.taxaFmt
        ? `${formatarNumero(c.total)} frota · ${formatarNumero(c.automoveis)} autos · ${c.taxaFmt}/1.000 · ${formatarNumero(c.populacao)} hab.`
        : `${formatarNumero(c.total)} frota · ${formatarNumero(c.automoveis)} autos · ${formatarNumero(c.motocicletas)} motos · ${formatarNumero(c.populacao)} hab.`,
      href: c.href,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem a maior frota de veículos no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem a maior frota total registrada, com ${formatarNumero(lider.total)} veículos (${formatarNumero(lider.automoveis)} automóveis e ${formatarNumero(lider.motocicletas)} motocicletas; população IBGE ${formatarNumero(lider.populacao)}${lider.taxaFmt ? `; ${lider.taxaFmt} veículos por 1.000 hab.` : ""}).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Qual a diferença entre maior frota, mais carros e veículos por habitante?",
        resposta: `Maior frota ordena pela frota total SENATRAN (todos os tipos). Cidades com mais carros usam só automóveis de passeio. Veículos por habitante divide a frota total pela população IBGE × 1.000 (taxa de motorização). O mês de referência desta página é ${competenciaRotulo}.`,
      },
      {
        pergunta: "O ranking usa a frota total ou só automóveis?",
        resposta:
          "A ordenação usa a frota total registrada — automóveis, motos, caminhões, ônibus e demais tipos. Automóveis, taxa por habitante e população IBGE aparecem na tabela só como contexto.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de maior frota por município?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de maior frota total por município — o mesmo recorte padrão do painel de municípios (frota total).",
      },
    ];
    const linksOutrosRankCidadesMaiorFrota = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-maior-frota/",
        rotulo: "Estados com maior frota de veículos",
      },
      {
        href: "../cidades-mais-carros/",
        rotulo: "Cidades com mais carros",
      },
      {
        href: "../cidades-veiculos-por-habitante/",
        rotulo: "Cidades: veículos por habitante",
      },
      {
        href: "../cidades-menos-carros/",
        rotulo: "Cidades com menos carros",
      },
      {
        href: "../carros-por-habitante/",
        rotulo: "Carros por habitante",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-maior-frota") &&
          !l.href.includes("estados-maior-frota") &&
          !l.href.includes("cidades-mais-carros") &&
          !l.href.includes("cidades-veiculos-por-habitante") &&
          !l.href.includes("cidades-menos-carros") &&
          l.href !== "../carros-por-habitante/",
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "frota total")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios",
          rotulo:
            "Abrir ranking interativo de maior frota total por município →",
        },
      ],
      destaquesTitulo: "Top municípios por frota total registrada",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com maior frota", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesMaiorFrota,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios",
            rotulo: "Painel de municípios (frota total)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesMaiorFrota,
      ),
      faq,
      datasetNome: `Cidades com maior frota de veículos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-maior-frota/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-carros-exclusivos/ ———
  {
    // Mesma lista de `topCidadesExclusivos` usada em `/exclusivos/carros/` e
    // `/exclusivos/carros/<slug>/` — só o catálogo de carros exclusivos
    // (nunca motos). Totais = soma real das marcas do catálogo por município.
    const lista = topExcCarrosCid.map((c) => {
      const temExc =
        setExcCarrosCid.has(c.codigo) && c.slug && !ehSlugUf(c.slug);
      const temCidade = Boolean(c.slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        href: temExc
          ? `../../exclusivos/carros/${c.slug}/`
          : temCidade
            ? `../../cidade/${c.slug}/`
            : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const h1 = "Cidades com mais carros exclusivos no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com mais carros exclusivos e de luxo registrados em ${competenciaRotulo} (SENATRAN) — Ferrari, Lamborghini, Porsche e outras marcas do catálogo de carros exclusivos. Recorte só de carros: motos exclusivas ficam em página separada.`;
    const descricao = lider
      ? `Cidades com mais carros exclusivos no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.qtd)} unidades.`
      : `Cidades com mais carros exclusivos e de luxo no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-carros-exclusivos/`;
    const titulo =
      "Cidades com mais carros exclusivos no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => ({
      rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
      total: c.qtd,
      href: c.href,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais carros exclusivos no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.qtd)} carros exclusivos registrados — o mesmo recorte do hub de carros exclusivos do Quantos Carros.`
          : "Consulte o ranking de carros exclusivos do Quantos Carros.",
      },
      {
        pergunta: "Onde tem mais carros de luxo e superesportivos no Brasil?",
        resposta: lider
          ? `No recorte de carros exclusivos da SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) concentra a maior frota, com ${formatarNumero(lider.qtd)} unidades. O ranking cobre marcas como Ferrari, Lamborghini, Porsche e outras do catálogo de carros exclusivos.`
          : "Consulte o ranking de carros exclusivos por cidade no Quantos Carros.",
      },
      {
        pergunta: "Este ranking mistura carros e motos exclusivas?",
        resposta:
          "Não. Esta página ordena municípios só pelos carros exclusivos. Motos exclusivas têm ranking e painel próprios.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM ficam de fora das listas de destaque nas páginas de carros exclusivos. Os totais por cidade somam as marcas do catálogo oficial SENATRAN.",
      },
      {
        pergunta: "Posso abrir o painel interativo de carros exclusivos?",
        resposta:
          "Sim. Use o botão Abrir painel de carros exclusivos — com os mesmos dados oficiais.",
      },
    ];
    const linksOutrosRankCidadesCarrosExc = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../exclusivos/carros/",
        rotulo: "Carros exclusivos",
      },
      {
        href: "../marcas-carros-exclusivos/",
        rotulo: "Marcas de carros exclusivos",
      },
      {
        href: "../modelos-carros-exclusivos/",
        rotulo: "Modelos de carros exclusivos",
      },
      {
        href: "../estados-carros-exclusivos/",
        rotulo: "Estados com mais carros exclusivos",
      },
      {
        href: "../cidades-mais-carros/",
        rotulo: "Cidades com mais carros",
      },
      {
        href: "../cidades-motos-exclusivas/",
        rotulo: "Cidades com mais motos exclusivas",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-carros-exclusivos") &&
          !l.href.includes("estados-carros-exclusivos") &&
          !l.href.includes("marcas-carros-exclusivos") &&
          !l.href.includes("modelos-carros-exclusivos") &&
          !l.href.includes("cidades-motos-exclusivas") &&
          !l.href.includes("cidades-mais-carros"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.qtd ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "carros exclusivos")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../${HASH_EXCLUSIVOS_CARROS}`,
          rotulo: "Abrir painel de carros exclusivos →",
        },
      ],
      destaquesTitulo: "Top municípios por carros exclusivos",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com mais carros exclusivos", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesCarrosExc,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: `../../${HASH_EXCLUSIVOS_CARROS}`,
            rotulo: "Painel de carros exclusivos",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesCarrosExc,
      ),
      faq,
      datasetNome: `Cidades com mais carros exclusivos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-carros-exclusivos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-motos-exclusivas/ ———
  {
    // Mesma lista de `topCidadesExclusivos` usada em `/exclusivos/motos/` e
    // `/exclusivos/motos/<slug>/` — só o catálogo de motos exclusivas
    // (nunca carros). Totais = soma real das marcas do catálogo por município.
    const lista = topExcMotosCid.map((c) => {
      const temExc =
        setExcMotosCid.has(c.codigo) && c.slug && !ehSlugUf(c.slug);
      const temCidade = Boolean(c.slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        href: temExc
          ? `../../exclusivos/motos/${c.slug}/`
          : temCidade
            ? `../../cidade/${c.slug}/`
            : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const h1 = "Cidades com mais motos exclusivas no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com mais motos exclusivas e de luxo registradas em ${competenciaRotulo} (SENATRAN) — Ducati, Harley-Davidson, Triumph e outras marcas do catálogo de motos exclusivas. Recorte só de motos: carros exclusivos ficam em página separada.`;
    const descricao = lider
      ? `Cidades com mais motos exclusivas no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.qtd)} unidades.`
      : `Cidades com mais motos exclusivas e de luxo no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-motos-exclusivas/`;
    const titulo =
      "Cidades com mais motos exclusivas no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => ({
      rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
      total: c.qtd,
      href: c.href,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais motos exclusivas no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.qtd)} motos exclusivas registradas — o mesmo recorte do hub de motos exclusivas do Quantos Carros.`
          : "Consulte o ranking de motos exclusivas do Quantos Carros.",
      },
      {
        pergunta: "Onde tem mais Ducati e Harley-Davidson no Brasil?",
        resposta: lider
          ? `No recorte de motos exclusivas da SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) concentra a maior frota, com ${formatarNumero(lider.qtd)} unidades. O ranking cobre marcas como Ducati, Harley-Davidson, Triumph e outras do catálogo de motos exclusivas.`
          : "Consulte o ranking de motos exclusivas por cidade no Quantos Carros.",
      },
      {
        pergunta: "Este ranking mistura carros e motos exclusivas?",
        resposta:
          "Não. Esta página ordena municípios só pelas motos exclusivas. Carros exclusivos têm ranking e painel próprios.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM ficam de fora das listas de destaque nas páginas de motos exclusivas. Os totais por cidade somam as marcas do catálogo oficial SENATRAN.",
      },
      {
        pergunta: "Posso abrir o painel interativo de motos exclusivas?",
        resposta:
          "Sim. Use o botão Abrir painel de motos exclusivas — com os mesmos dados oficiais.",
      },
    ];
    const linksOutrosRankCidadesMotosExc = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../exclusivos/motos/",
        rotulo: "Motos exclusivas",
      },
      {
        href: "../marcas-motos-exclusivas/",
        rotulo: "Marcas de motos exclusivas",
      },
      {
        href: "../modelos-motos-exclusivas/",
        rotulo: "Modelos de motos exclusivas",
      },
      {
        href: "../estados-motos-exclusivas/",
        rotulo: "Estados com mais motos exclusivas",
      },
      {
        href: "../cidades-mais-motos/",
        rotulo: "Cidades com mais motos",
      },
      {
        href: "../cidades-carros-exclusivos/",
        rotulo: "Cidades com mais carros exclusivos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-motos-exclusivas") &&
          !l.href.includes("estados-motos-exclusivas") &&
          !l.href.includes("marcas-motos-exclusivas") &&
          !l.href.includes("modelos-motos-exclusivas") &&
          !l.href.includes("cidades-carros-exclusivos") &&
          !l.href.includes("cidades-mais-motos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.qtd ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "motos exclusivas")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../${HASH_EXCLUSIVOS_MOTOS}`,
          rotulo: "Abrir painel de motos exclusivas →",
        },
      ],
      destaquesTitulo: "Top municípios por motos exclusivas",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com mais motos exclusivas", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesMotosExc,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: `../../${HASH_EXCLUSIVOS_MOTOS}`,
            rotulo: "Painel de motos exclusivas",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankCidadesMotosExc,
      ),
      faq,
      datasetNome: `Cidades com mais motos exclusivas no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-motos-exclusivas/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-menos-carros/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 de menor frota
    // concentra municípios fora do top de frota; a tabela usa
    // `#/municipio/<cod>` quando não há página estática (igual ao
    // fallback de crescimento / elétricos / proporção).
    const lista = rankingCidadesMenosCarros.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const h1 = "Cidades com menos carros do Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com menor frota total registrada em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo (frota total, ordem crescente por valor) — desempate por nome A–Z e código IBGE. Os números vêm dos registros oficiais da SENATRAN; a população IBGE entra só como informação complementar na tabela.`;
    const descricao = lider
      ? `Cidades com menos carros (${competenciaRotulo}): ${lider.nome} (${lider.uf}) tem a menor frota, com ${formatarNumero(lider.total)} veículos.`
      : `Cidades com menos carros do Brasil — menores frotas (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-menos-carros/`;
    const titulo =
      "Cidades com menos carros do Brasil — menores frotas registradas | Quantos Carros";
    const destaques = lista.map((c, i) => ({
      rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
      total: c.total,
      quantidade: `${formatarNumero(c.total)} frota · ${formatarNumero(c.automoveis)} autos · ${formatarNumero(c.motocicletas)} motos · ${formatarNumero(c.populacao)} hab.`,
      href: c.href,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem a menor frota de veículos no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem a menor frota total registrada, com ${formatarNumero(lider.total)} veículos (${formatarNumero(lider.automoveis)} automóveis e ${formatarNumero(lider.motocicletas)} motocicletas; população IBGE ${formatarNumero(lider.populacao)}).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros monta o ranking de cidades com menos carros?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: frota total da SENATRAN em ordem crescente, com desempate por nome do município (A–Z) e código IBGE. O mês de referência é ${competenciaRotulo}. Automóveis, motocicletas e população IBGE aparecem na tabela só como contexto — não entram no critério de ordenação. Os números vêm apenas dos registros oficiais da SENATRAN.`,
      },
      {
        pergunta: "O ranking usa a frota total ou só automóveis?",
        resposta:
          "A ordenação usa a frota total registrada, não só automóveis. É o inverso do painel padrão de municípios ordenado por valor decrescente — aqui a ordem é crescente.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de menor frota?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de menor frota total por município.",
      },
    ];
    const linksOutrosRankCidadesMenosCarros = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-maior-frota/",
        rotulo: "Cidades com maior frota de veículos",
      },
      {
        href: "../cidades-mais-carros/",
        rotulo: "Cidades com mais carros",
      },
      {
        href: "../carros-por-habitante/",
        rotulo: "Carros por habitante",
      },
      {
        href: "../estados-menos-carros/",
        rotulo: "Estados com menos carros",
      },
      {
        href: "../estados-mais-carros/",
        rotulo: "Estados com mais carros",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-menos-carros") &&
          !l.href.includes("cidades-maior-frota") &&
          !l.href.includes("cidades-mais-carros") &&
          l.href !== "../carros-por-habitante/" &&
          !l.href.includes("estados-menos-carros") &&
          l.href !== "../estados-mais-carros/",
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "frota total")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?ord=valor-asc",
          rotulo:
            "Abrir ranking interativo de menor frota total por município →",
        },
      ],
      destaquesTitulo: "Top municípios com menor frota total registrada",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com menos carros", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesMenosCarros,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?ord=valor-asc",
            rotulo: "Painel de municípios (menor frota)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesMenosCarros,
      ),
      faq,
      datasetNome: `Cidades com menos carros do Brasil — menores frotas registradas (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-menos-carros/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/carros-por-habitante/ ———
  {
    const lista = rankingCidadesPorHab
      .map((c) => {
        const slug = slugPorCodigo.get(c.codigo);
        if (!slug) return null;
        const taxaFmt = formatarPorMil(c.taxa);
        if (taxaFmt == null) return null;
        return { ...c, slug, taxaFmt };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Cidades com mais carros por habitante no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios por automóveis por 1.000 habitantes (SENATRAN + população IBGE, ${competenciaRotulo}; mínimo de ${formatarNumero(POP_MINIMA_RANKING_POR_MIL)} habitantes).`;
    const descricao = lider
      ? `Cidades com mais carros por habitante no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${lider.taxaFmt} automóveis por 1.000 habitantes.`
      : `Cidades com mais carros por habitante no Brasil (${competenciaRotulo}, SENATRAN + IBGE).`;
    const canonical = `${URL_BASE}/rankings/carros-por-habitante/`;
    const titulo =
      "Cidades com mais carros por habitante no Brasil — SENATRAN | Quantos Carros";
    const destaques = lista.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: Math.round(c.taxa),
      quantidade: c.taxaFmt,
      href: `../../cidade/${c.slug}/`,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais carros por habitante no Brasil?",
        resposta: lider
          ? `Com dados SENATRAN e população IBGE (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${lider.taxaFmt} automóveis por 1.000 habitantes.`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta: "Por que há um mínimo de habitantes?",
        resposta: `Para reduzir distorções de municípios muito pequenos, só entram cidades com pelo menos ${formatarNumero(POP_MINIMA_RANKING_POR_MIL)} habitantes (IBGE).`,
      },
      {
        pergunta: "Posso abrir o ranking interativo?",
        resposta:
          "Sim. Use o botão Abrir painel interativo completo — com os mesmos indicadores.",
      },
    ];
    const linksOutrosRankPorHab = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-veiculos-por-habitante/",
        rotulo: "Cidades: veículos por habitante",
      },
      {
        href: "../motos-por-habitante/",
        rotulo: "Motos por habitante",
      },
      {
        href: "../estados-veiculos-por-habitante/",
        rotulo: "Estados: veículos por habitante",
      },
      ...linksRankingsEspecificos(2).filter(
        // Não usar includes/endsWith("carros-por-habitante"): colidiria com
        // /rankings/estados-carros-por-habitante/.
        (l) =>
          !/(?:^|\/)carros-por-habitante\/$/.test(l.href) &&
          !/(?:^|\/)motos-por-habitante\/$/.test(l.href) &&
          !l.href.includes("cidades-veiculos-por-habitante") &&
          !l.href.includes("estados-veiculos-por-habitante"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider ? Math.round(lider.taxa) : 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "autos / 1.000 hab.")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/municipios",
      destaquesTitulo: "Top municípios por automóveis / 1.000 hab.",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Carros por habitante", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankPorHab,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios",
            rotulo: "Painel de municípios",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankPorHab,
      ),
      faq,
      datasetNome: `Carros por habitante no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/carros-por-habitante/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-mais-carros/ ———
  {
    const lista = rankingEstadosAutos;
    const lider = lista[0];
    const h1 = "Estados com mais carros no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados por automóveis em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Estados com mais carros no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.automoveis)} automóveis.`
      : `Estados com mais carros no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-mais-carros/`;
    const titulo =
      "Estados com mais carros no Brasil — SENATRAN | Quantos Carros";
    const destaques = lista.map((e) => ({
      rotulo: `${e.nome} (${e.uf})`,
      total: e.automoveis,
      href: `../../estado/${e.uf.toLowerCase()}/`,
    }));
    const faq = [
      {
        pergunta: "Qual estado tem mais carros no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.automoveis)} automóveis registrados.`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta: "O ranking usa a frota total ou só automóveis?",
        resposta:
          "Esta página ordena estados pelos automóveis de passeio registrados na SENATRAN — não pela frota total. Para todos os tipos de veículo somados, veja o ranking de estados com maior frota.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por automóveis SENATRAN.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de estados?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankEstados = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-maior-frota/",
        rotulo: "Estados com maior frota de veículos",
      },
      {
        href: "../estados-proporcao-carros/",
        rotulo: "Estados: proporção de carros na frota",
      },
      {
        href: "../estados-menos-carros/",
        rotulo: "Estados com menos carros",
      },
      {
        href: "../cidades-menos-carros/",
        rotulo: "Cidades com menos carros",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-mais-carros") &&
          !l.href.includes("estados-maior-frota") &&
          !l.href.includes("estados-proporcao-carros") &&
          !l.href.includes("estados-menos-carros") &&
          !l.href.includes("cidades-menos-carros"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.automoveis ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "automóveis")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/estados",
      destaquesTitulo: "Estados por automóveis",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com mais carros", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstados,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          { href: "../../#/ranking/estados", rotulo: "Painel de estados" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstados,
      ),
      faq,
      datasetNome: `Estados com mais carros no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-mais-carros/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-maior-frota/ ———
  {
    const lista = rankingEstadosMaiorFrota.map((e) => {
      const taxa = porMil(e.total, e.populacao);
      const taxaFmt = taxa == null ? null : formatarPorMil(taxa);
      return {
        ...e,
        taxaFmt,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const lider = lista[0];
    const h1 = "Estados com maior frota de veículos do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela frota total registrada em ${competenciaRotulo} (SENATRAN) — automóveis, motos, caminhões, ônibus e demais tipos somados. Quantos veículos tem em cada estado? Mesmo critério do ranking interativo padrão de estados (frota total, ordem decrescente). Diferente de estados com mais carros (só automóveis) e de veículos por habitante (taxa de motorização).`;
    const descricao = lider
      ? `Estados com maior frota de veículos do Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.total)} veículos.`
      : `Estados com maior frota de veículos do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-maior-frota/`;
    const titulo =
      "Estados com maior frota de veículos do Brasil — SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => ({
      rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
      total: e.total,
      quantidade: e.taxaFmt
        ? `${formatarNumero(e.total)} frota · ${formatarNumero(e.automoveis)} autos · ${e.taxaFmt}/1.000 · ${formatarNumero(e.populacao)} hab.`
        : `${formatarNumero(e.total)} frota · ${formatarNumero(e.automoveis)} autos · ${formatarNumero(e.populacao)} hab.`,
      href: e.href,
    }));
    const faq = [
      {
        pergunta: "Qual estado tem a maior frota de veículos do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem a maior frota total registrada, com ${formatarNumero(lider.total)} veículos (${formatarNumero(lider.automoveis)} automóveis; população IBGE ${formatarNumero(lider.populacao)}${lider.taxaFmt ? `; ${lider.taxaFmt} veículos por 1.000 hab.` : ""}).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta: "Quantos veículos tem em cada estado do Brasil?",
        resposta: lider
          ? `Esta página lista as 27 UFs pela frota total SENATRAN (${competenciaRotulo}). ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.total)} veículos; a tabela traz frota, automóveis, taxa por 1.000 habitantes e população IBGE de cada estado.`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Qual a diferença entre maior frota, mais carros e veículos por habitante?",
        resposta: `Maior frota ordena pela frota total SENATRAN (todos os tipos). Estados com mais carros usam só automóveis de passeio. Veículos por habitante divide a frota total pela população IBGE × 1.000 (taxa de motorização). O mês de referência desta página é ${competenciaRotulo}.`,
      },
      {
        pergunta: "O ranking usa a frota total ou só automóveis?",
        resposta:
          "A ordenação usa a frota total registrada — automóveis, motos, caminhões, ônibus e demais tipos. Automóveis, taxa por habitante e população IBGE aparecem na tabela só como contexto.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela frota total SENATRAN.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de maior frota por estado?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de maior frota total por estado — o mesmo recorte padrão do painel de estados (frota total).",
      },
    ];
    const linksOutrosRankEstadosMaiorFrota = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-maior-frota/",
        rotulo: "Cidades com maior frota de veículos",
      },
      {
        href: "../estados-mais-carros/",
        rotulo: "Estados com mais carros",
      },
      {
        href: "../estados-veiculos-por-habitante/",
        rotulo: "Estados: veículos por habitante",
      },
      {
        href: "../estados-menos-carros/",
        rotulo: "Estados com menos carros",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-maior-frota") &&
          !l.href.includes("cidades-maior-frota") &&
          !l.href.includes("estados-mais-carros") &&
          !l.href.includes("estados-veiculos-por-habitante") &&
          !l.href.includes("estados-menos-carros"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "frota total")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados",
          rotulo: "Abrir ranking interativo de maior frota total por estado →",
        },
      ],
      destaquesTitulo: "Estados por frota total registrada",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com maior frota", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosMaiorFrota,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados",
            rotulo: "Painel de estados (frota total)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosMaiorFrota,
      ),
      faq,
      datasetNome: `Estados com maior frota de veículos do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-maior-frota/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-carros-exclusivos/ ———
  {
    // Mesma agregação de `listarExclusivosNoEstado` usada em
    // `/exclusivos/carros/<uf>/` — só o catálogo de carros exclusivos
    // (nunca motos). Totais = soma real das marcas do catálogo por UF.
    const lista = [...porUf.values()]
      .map((agg) => {
        const exc = listarExclusivosNoEstado({
          marcas: exclusivosCarros,
          porUfPorSlug: porUfPorSlugExclusivos,
          uf: agg.uf,
          nomesModelos: indice.modelos.nome,
        });
        const ufLower = agg.uf.toLowerCase();
        return {
          uf: agg.uf,
          nome: agg.nome,
          qtd: exc.total,
          href: `../../exclusivos/carros/${ufLower}/`,
        };
      })
      .sort(
        (a, b) =>
          b.qtd - a.qtd ||
          a.nome.localeCompare(b.nome, "pt-BR") ||
          a.uf.localeCompare(b.uf),
      );
    const lider = lista[0];
    const h1 = "Estados com mais carros exclusivos no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pelos carros exclusivos e de luxo registrados em ${competenciaRotulo} (SENATRAN) — Ferrari, Lamborghini, Porsche e outras marcas do catálogo de carros exclusivos. Recorte só de carros: motos exclusivas ficam em página separada.`;
    const descricao = lider
      ? `Estados com mais carros exclusivos no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.qtd)} unidades.`
      : `Estados com mais carros exclusivos e de luxo no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-carros-exclusivos/`;
    const titulo =
      "Estados com mais carros exclusivos no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => ({
      rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
      total: e.qtd,
      href: e.href,
    }));
    const faq = [
      {
        pergunta: "Qual estado tem mais carros exclusivos no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.qtd)} carros exclusivos registrados — o mesmo recorte das páginas de carros exclusivos por estado do Quantos Carros.`
          : "Consulte o ranking de carros exclusivos por estado do Quantos Carros.",
      },
      {
        pergunta:
          "Quais estados têm mais carros de luxo e superesportivos no Brasil?",
        resposta: lider
          ? `No recorte de carros exclusivos da SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) concentra a maior frota, com ${formatarNumero(lider.qtd)} unidades. O ranking cobre os 26 estados e o Distrito Federal com marcas como Ferrari, Lamborghini, Porsche e outras do catálogo de carros exclusivos.`
          : "Consulte o ranking de carros exclusivos por estado no Quantos Carros.",
      },
      {
        pergunta: "Este ranking mistura carros e motos exclusivas?",
        resposta:
          "Não. Esta página ordena os estados só pelos carros exclusivos. Motos exclusivas têm ranking e painel próprios.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM ficam de fora das listas de destaque nas páginas de carros exclusivos. Os totais por estado somam as marcas do catálogo oficial SENATRAN.",
      },
      {
        pergunta: "Posso abrir o painel interativo de carros exclusivos?",
        resposta:
          "Sim. Use o botão Abrir painel de carros exclusivos — com os mesmos dados oficiais.",
      },
    ];
    const linksOutrosRankEstadosCarrosExc = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../exclusivos/carros/",
        rotulo: "Carros exclusivos",
      },
      {
        href: "../marcas-carros-exclusivos/",
        rotulo: "Marcas de carros exclusivos",
      },
      {
        href: "../modelos-carros-exclusivos/",
        rotulo: "Modelos de carros exclusivos",
      },
      {
        href: "../cidades-carros-exclusivos/",
        rotulo: "Cidades com mais carros exclusivos",
      },
      {
        href: "../estados-mais-carros/",
        rotulo: "Estados com mais carros",
      },
      {
        href: "../estados-motos-exclusivas/",
        rotulo: "Estados com mais motos exclusivas",
      },
      {
        href: "../cidades-motos-exclusivas/",
        rotulo: "Cidades com mais motos exclusivas",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-carros-exclusivos") &&
          !l.href.includes("cidades-carros-exclusivos") &&
          !l.href.includes("marcas-carros-exclusivos") &&
          !l.href.includes("modelos-carros-exclusivos") &&
          !l.href.includes("estados-mais-carros") &&
          !l.href.includes("estados-motos-exclusivas") &&
          !l.href.includes("cidades-motos-exclusivas"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.qtd ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "carros exclusivos")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../${HASH_EXCLUSIVOS_CARROS}`,
          rotulo: "Abrir painel de carros exclusivos →",
        },
      ],
      destaquesTitulo: "Estados por carros exclusivos",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com mais carros exclusivos", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosCarrosExc,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: `../../${HASH_EXCLUSIVOS_CARROS}`,
            rotulo: "Painel de carros exclusivos",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosCarrosExc,
      ),
      faq,
      datasetNome: `Estados com mais carros exclusivos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-carros-exclusivos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-menos-carros/ ———
  {
    const lista = rankingEstadosMenosCarros;
    const lider = lista[0];
    const h1 = "Estados com menos carros do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela menor frota total registrada em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: frota total em ordem crescente, com desempate por nome do estado (A–Z). População IBGE entra só como informação complementar.`;
    const descricao = lider
      ? `Estados com menos carros (${competenciaRotulo}): ${lider.nome} (${lider.uf}) tem a menor frota, com ${formatarNumero(lider.total)} veículos.`
      : `Estados com menos carros do Brasil — menor frota por UF (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-menos-carros/`;
    const titulo =
      "Estados com menos carros do Brasil — menor frota por UF | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const pct = totalNacional > 0 ? (e.total / totalNacional) * 100 : 0;
      const pctFmt = formatarParticipacao(pct);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: e.total,
        quantidade: `${formatarNumero(e.total)} frota · ${formatarNumero(e.automoveis)} autos · ${pctFmt}% do Brasil`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem a menor frota de veículos no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem a menor frota total registrada, com ${formatarNumero(lider.total)} veículos (${formatarNumero(lider.automoveis)} automóveis; população IBGE estimada de ${formatarNumero(lider.populacao)}).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros monta o ranking de estados com menos carros?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: frota total da SENATRAN agregada por UF em ordem crescente, com desempate por nome do estado (A–Z) e sigla da UF. O mês de referência é ${competenciaRotulo}. Automóveis e população IBGE aparecem na tabela só como contexto — não entram no critério de ordenação.`,
      },
      {
        pergunta: "O ranking usa a frota total ou só automóveis?",
        resposta:
          "A ordenação usa a frota total registrada, não só automóveis. É o inverso do painel padrão de estados ordenado por valor decrescente — aqui a ordem é crescente.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela menor frota total SENATRAN.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de menor frota por estado?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de menor frota total por estado.",
      },
    ];
    const linksOutrosRankEstadosMenosCarros = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-mais-carros/",
        rotulo: "Estados com mais carros",
      },
      {
        href: "../cidades-menos-carros/",
        rotulo: "Cidades com menos carros",
      },
      {
        href: "../cidades-mais-carros/",
        rotulo: "Cidades com mais carros",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-menos-carros") &&
          !l.href.includes("estados-mais-carros") &&
          !l.href.includes("cidades-menos-carros") &&
          !l.href.includes("cidades-mais-carros"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "menor frota")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?ord=valor-asc",
          rotulo: "Abrir ranking interativo de menor frota total por estado →",
        },
      ],
      destaquesTitulo: "Estados com menor frota total registrada",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com menos carros", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosMenosCarros,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?ord=valor-asc",
            rotulo: "Painel de estados (menor frota)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosMenosCarros,
      ),
      faq,
      datasetNome: `Estados com menos carros do Brasil — menor frota por UF (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-menos-carros/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-carros-por-habitante/ ———
  {
    const lista = rankingEstadosPorHab
      .map((e) => {
        const taxaFmt = formatarPorMil(e.taxa);
        if (taxaFmt == null) return null;
        return { ...e, taxaFmt };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Estados com mais carros por habitante no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados por automóveis por 1.000 habitantes (SENATRAN + população IBGE, ${competenciaRotulo}).`;
    const descricao = lider
      ? `Estados com mais carros por habitante no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${lider.taxaFmt} automóveis por 1.000 habitantes.`
      : `Estados com mais carros por habitante no Brasil (${competenciaRotulo}, SENATRAN + IBGE).`;
    const canonical = `${URL_BASE}/rankings/estados-carros-por-habitante/`;
    const titulo =
      "Estados com mais carros por habitante no Brasil — Ranking SENATRAN + IBGE | Quantos Carros";
    const destaques = lista.map((e, i) => ({
      rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
      total: Math.round(e.taxa),
      quantidade: `${e.taxaFmt} / 1.000 · ${formatarNumero(e.automoveis)} autos · ${formatarNumero(e.populacao)} hab.`,
      href: `../../estado/${e.uf.toLowerCase()}/`,
    }));
    const faq = [
      {
        pergunta: "Qual estado tem mais carros por habitante no Brasil?",
        resposta: lider
          ? `Com dados SENATRAN e população IBGE (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${lider.taxaFmt} automóveis por 1.000 habitantes (${formatarNumero(lider.automoveis)} automóveis e população estimada de ${formatarNumero(lider.populacao)}).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por automóveis por 1.000 habitantes (SENATRAN + IBGE).",
      },
      {
        pergunta: "Como a taxa por habitante é calculada?",
        resposta:
          "Dividimos os automóveis registrados na SENATRAN pela população estimada do IBGE agregada por UF e multiplicamos por 1.000.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de estados por habitante?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankEstadosPorHab = [
      { href: "../", rotulo: "Hub de rankings" },
      ...linksRankingsEspecificos(2).filter(
        (l) => !l.href.includes("estados-carros-por-habitante"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider ? Math.round(lider.taxa) : 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "autos / 1.000 hab.")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/estados?indicador=automoveis-por-mil",
      destaquesTitulo: "Estados por automóveis / 1.000 hab.",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados: carros por habitante", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosPorHab,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=automoveis-por-mil",
            rotulo: "Painel de estados (por habitante)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosPorHab,
      ),
      faq,
      datasetNome: `Estados com mais carros por habitante no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-carros-por-habitante/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-carros/ ———
  {
    const lista = rankingEstadosProporcaoCarros;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Estados com maior proporção de carros na frota do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela participação de automóveis na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de automóveis na frota total — sem camionetas, utilitários nem outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Estados com maior proporção de carros na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de carros na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-carros/`;
    const titulo =
      "Estados com maior proporção de carros na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const pctFmt = formatarParticipacao(e.participacaoPct);
      const regiao = e.regiao ? ` — ${e.regiao}` : "";
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})${regiao}`,
        total: e.automoveis,
        quantidade: `${pctFmt}% · ${formatarNumero(e.automoveis)} carros · ${formatarNumero(e.total)} frota`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior proporção de carros na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de automóveis na frota (${formatarNumero(lider.automoveis)} automóveis em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de carros na frota por estado?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão dos automóveis pela frota total SENATRAN agregada por UF (${competenciaRotulo}), multiplicada por 100. Camionetas, utilitários e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking inclui camionetas e utilitários?",
        resposta:
          "Não. Só os automóveis entram no numerador — o mesmo recorte do ranking interativo de proporção de carros. Camioneta, utilitário e outras categorias ficam de fora.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela participação de automóveis na frota total SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de estados por proporção de carros?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de carros por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoCarros = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-mais-carros/",
        rotulo: "Estados com mais carros",
      },
      {
        href: "../estados-carros-por-habitante/",
        rotulo: "Estados: carros por habitante",
      },
      {
        href: "../cidades-mais-carros/",
        rotulo: "Cidades com mais carros",
      },
      {
        href: "../cidades-proporcao-carros/",
        rotulo: "Cidades: proporção de carros na frota",
      },
      {
        href: "../estados-proporcao-motos/",
        rotulo: "Estados: proporção de motos na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-carros") &&
          !l.href.includes("cidades-proporcao-carros") &&
          !l.href.includes("estados-mais-carros") &&
          !l.href.includes("estados-carros-por-habitante") &&
          !l.href.includes("cidades-mais-carros") &&
          !l.href.includes("estados-proporcao-motos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de carros")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?tipo=automovel&indicador=tipo-pct",
          rotulo:
            "Abrir ranking interativo de proporção de carros por estado →",
        },
      ],
      destaquesTitulo: "Estados por participação de automóveis na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados: proporção de carros", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoCarros,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?tipo=automovel&indicador=tipo-pct",
            rotulo: "Painel de estados (proporção de carros)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosProporcaoCarros,
      ),
      faq,
      datasetNome: `Estados com maior proporção de carros na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-carros/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-carros/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 de proporção
    // concentra municípios fora do top de frota; a tabela usa
    // `#/municipio/<cod>` quando não há página estática (igual ao
    // fallback de crescimento / elétricos / proporção de motos).
    const lista = rankingCidadesProporcaoCarros.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Cidades com maior proporção de carros na frota do Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios ordenados pela participação de automóveis na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de automóveis na frota total — sem camionetas, utilitários nem outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Cidades com maior proporção de carros na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de carros na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-carros/`;
    const titulo =
      "Cidades com maior proporção de carros na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const pctFmt = formatarParticipacao(c.participacaoPct);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: c.automoveis,
        quantidade: `${pctFmt}% · ${formatarNumero(c.automoveis)} carros · ${formatarNumero(c.total)} frota`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior proporção de carros na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de automóveis na frota (${formatarNumero(lider.automoveis)} automóveis em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de carros na frota por município?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão dos automóveis pela frota total SENATRAN do município (${competenciaRotulo}), multiplicada por 100. Camionetas, utilitários e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking inclui camionetas e utilitários?",
        resposta:
          "Não. Só os automóveis entram no numerador — o mesmo recorte do ranking interativo de proporção de carros. Camioneta, utilitário e outras categorias ficam de fora.",
      },
      {
        pergunta:
          "Por que municípios pequenos podem liderar o ranking de proporção de carros?",
        resposta:
          "A participação é percentual sobre a frota total do próprio município. Bases menores podem concentrar automóveis e gerar percentuais altos. No painel interativo é possível filtrar por população e UF.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de municípios por proporção de carros?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de carros por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoCarros = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-proporcao-carros/",
        rotulo: "Estados: proporção de carros na frota",
      },
      {
        href: "../cidades-mais-carros/",
        rotulo: "Cidades com mais carros",
      },
      {
        href: "../carros-por-habitante/",
        rotulo: "Carros por habitante",
      },
      {
        href: "../cidades-proporcao-motos/",
        rotulo: "Cidades: proporção de motos na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-carros") &&
          !l.href.includes("estados-proporcao-carros") &&
          !l.href.includes("cidades-mais-carros") &&
          !l.href.includes("carros-por-habitante") &&
          !l.href.includes("cidades-proporcao-motos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de carros")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
          rotulo:
            "Abrir ranking interativo de proporção de carros por município →",
        },
      ],
      destaquesTitulo: "Top municípios por participação de automóveis na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades: proporção de carros", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoCarros,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
            rotulo: "Painel de municípios (proporção de carros)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesProporcaoCarros,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de carros na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-carros/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-veiculos-por-habitante/ ———
  {
    const lista = rankingEstadosVeiculosPorHab
      .map((e) => {
        const taxaFmt = formatarPorMil(e.taxa);
        if (taxaFmt == null) return null;
        return { ...e, taxaFmt };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Estados com mais veículos por habitante no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela taxa de motorização — veículos totais por 1.000 habitantes (SENATRAN + população IBGE, ${competenciaRotulo}). Mesmo critério do ranking interativo: frota total ÷ população × 1.000 — toda a frota, não só automóveis. Diferente do ranking de estados por carros por habitante (apenas automóveis).`;
    const descricao = lider
      ? `Estados com mais veículos por habitante (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${lider.taxaFmt}/1.000 hab.`
      : `Estados com mais veículos por habitante no Brasil (${competenciaRotulo}, SENATRAN + IBGE).`;
    const canonical = `${URL_BASE}/rankings/estados-veiculos-por-habitante/`;
    const titulo =
      "Estados com mais veículos por habitante no Brasil — taxa de motorização | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const regiao = e.regiao ? ` — ${e.regiao}` : "";
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})${regiao}`,
        total: Math.round(e.taxa),
        quantidade: `${e.taxaFmt} / 1.000 · ${formatarNumero(e.total)} frota · ${formatarNumero(e.populacao)} hab.`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem mais veículos por habitante no Brasil?",
        resposta: lider
          ? `Com dados SENATRAN e população IBGE (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${lider.taxaFmt} veículos por 1.000 habitantes (${formatarNumero(lider.total)} veículos na frota total e população estimada de ${formatarNumero(lider.populacao)}).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Qual a diferença entre veículos por habitante e carros por habitante?",
        resposta: `Veículos por habitante (taxa de motorização) usa a frota total da SENATRAN — automóveis, motos, caminhões, ônibus e demais tipos — dividida pela população IBGE × 1.000. Carros por habitante (ranking de estados por carros por habitante) usa só automóveis. O mês de referência desta página é ${competenciaRotulo}.`,
      },
      {
        pergunta: "Como a taxa de motorização é calculada?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo com a frota total: divisão da frota SENATRAN agregada por UF pela população estimada do IBGE, multiplicada por 1.000 (${competenciaRotulo}). Não inventamos números: usamos apenas os registros oficiais da SENATRAN e a população IBGE.`,
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por veículos totais por 1.000 habitantes (SENATRAN + IBGE).",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de estados por veículos por habitante?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de veículos por habitante por estado.",
      },
    ];
    const linksOutrosRankEstadosVeiculosPorHab = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-maior-frota/",
        rotulo: "Estados com maior frota de veículos",
      },
      {
        href: "../cidades-veiculos-por-habitante/",
        rotulo: "Cidades: veículos por habitante",
      },
      {
        href: "../estados-carros-por-habitante/",
        rotulo: "Estados: carros por habitante",
      },
      {
        href: "../estados-motos-por-habitante/",
        rotulo: "Estados: motos por habitante",
      },
      {
        href: "../carros-por-habitante/",
        rotulo: "Carros por habitante",
      },
      {
        href: "../motos-por-habitante/",
        rotulo: "Motos por habitante",
      },
      {
        href: "../estados-mais-carros/",
        rotulo: "Estados com mais carros",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-veiculos-por-habitante") &&
          !l.href.includes("estados-maior-frota") &&
          !l.href.includes("cidades-veiculos-por-habitante") &&
          !l.href.includes("estados-carros-por-habitante") &&
          !l.href.includes("estados-motos-por-habitante") &&
          !/(?:^|\/)carros-por-habitante\/$/.test(l.href) &&
          !/(?:^|\/)motos-por-habitante\/$/.test(l.href) &&
          !l.href.includes("estados-mais-carros"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider ? Math.round(lider.taxa) : 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "veículos / 1.000 hab.",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=por-mil",
          rotulo:
            "Abrir ranking interativo de veículos por habitante por estado →",
        },
      ],
      destaquesTitulo:
        "Estados por veículos / 1.000 hab. (taxa de motorização)",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados: veículos por habitante", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosVeiculosPorHab,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=por-mil",
            rotulo: "Painel de estados (por habitante)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosVeiculosPorHab,
      ),
      faq,
      datasetNome: `Estados com mais veículos por habitante no Brasil — taxa de motorização (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-veiculos-por-habitante/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-veiculos-por-habitante/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 por taxa de
    // motorização (sem piso de 5.000 hab.) concentra municípios fora do top
    // de frota; a tabela usa `#/municipio/<cod>` quando não há página
    // estática (igual a proporção de motos / crescimento / elétricos).
    const lista = rankingCidadesVeiculosPorHab
      .map((c) => {
        const taxaFmt = formatarPorMil(c.taxa);
        if (taxaFmt == null) return null;
        const slug = slugPorCodigo.get(c.codigo);
        const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
        return {
          ...c,
          taxaFmt,
          slug: slug ?? null,
          href: temPagina
            ? `../../cidade/${slug}/`
            : `../../#/municipio/${c.codigo}`,
        };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Cidades com mais veículos por habitante no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com a maior taxa de motorização — veículos por 1.000 habitantes (SENATRAN + população estimada IBGE, ${competenciaRotulo}). Toda a frota entra na conta: automóveis, motos, caminhões, ônibus e demais tipos. Diferente de carros por habitante (só automóveis) e de motos por habitante (só motocicletas).`;
    const descricao = lider
      ? `Cidades com mais veículos por habitante (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${lider.taxaFmt}/1.000 hab.`
      : `Cidades com mais veículos por habitante no Brasil (${competenciaRotulo}, SENATRAN + IBGE).`;
    const canonical = `${URL_BASE}/rankings/cidades-veiculos-por-habitante/`;
    const titulo =
      "Cidades com mais veículos por habitante no Brasil — taxa de motorização | Quantos Carros";
    const destaques = lista.map((c, i) => ({
      rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
      total: Math.round(c.taxa),
      quantidade: `${c.taxaFmt} / 1.000 · ${formatarNumero(c.total)} frota · ${formatarNumero(c.populacao)} hab.`,
      href: c.href,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais veículos por habitante no Brasil?",
        resposta: lider
          ? `Com dados SENATRAN e população estimada IBGE (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${lider.taxaFmt} veículos por 1.000 habitantes (${formatarNumero(lider.total)} veículos na frota total e população estimada de ${formatarNumero(lider.populacao)}).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Qual a diferença entre veículos por habitante, carros por habitante e motos por habitante?",
        resposta: `Veículos por habitante (taxa de motorização) usa a frota total registrada — automóveis, motos, caminhões, ônibus e demais tipos — dividida pela população estimada do IBGE × 1.000. Carros por habitante usa só automóveis; motos por habitante, só motocicletas. O mês de referência desta página é ${competenciaRotulo}.`,
      },
      {
        pergunta: "Como a taxa de motorização municipal é calculada?",
        resposta: `Dividimos a frota total de cada município pela população estimada do IBGE e multiplicamos por 1.000 (${competenciaRotulo}). Só entram cidades com frota e população positivas. Em empate de taxa, o desempate é o nome do município (A–Z) e, se necessário, o código IBGE — o mesmo critério do ranking interativo.`,
      },
      {
        pergunta:
          "Por que municípios pequenos podem liderar o ranking de veículos por habitante?",
        resposta:
          "A taxa compara frota e população do próprio município. Bases menores podem concentrar muitos veículos por residente e gerar taxas altas. Nesta página estática não há filtro de porte; o painel interativo permite filtrar por população e UF.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de cidades por veículos por habitante?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de veículos por habitante por município.",
      },
    ];
    const linksOutrosRankCidadesVeiculosPorHab = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-maior-frota/",
        rotulo: "Cidades com maior frota de veículos",
      },
      {
        href: "../estados-veiculos-por-habitante/",
        rotulo: "Estados: veículos por habitante",
      },
      {
        href: "../carros-por-habitante/",
        rotulo: "Carros por habitante",
      },
      {
        href: "../motos-por-habitante/",
        rotulo: "Motos por habitante",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-veiculos-por-habitante") &&
          !l.href.includes("cidades-maior-frota") &&
          !l.href.includes("estados-veiculos-por-habitante") &&
          !/(?:^|\/)carros-por-habitante\/$/.test(l.href) &&
          !/(?:^|\/)motos-por-habitante\/$/.test(l.href),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider ? Math.round(lider.taxa) : 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "veículos / 1.000 hab.",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?indicador=por-mil",
          rotulo:
            "Abrir ranking interativo de veículos por habitante por município →",
        },
      ],
      destaquesTitulo:
        "Top municípios por veículos / 1.000 hab. (taxa de motorização)",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades: veículos por habitante", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesVeiculosPorHab,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=por-mil",
            rotulo: "Painel de municípios (por habitante)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesVeiculosPorHab,
      ),
      faq,
      datasetNome: `Cidades com mais veículos por habitante no Brasil — taxa de motorização (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-veiculos-por-habitante/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-mais-motos/ ———
  {
    const lista = rankingCidadesMotos
      .map((c) => {
        const slug = slugPorCodigo.get(c.codigo);
        if (!slug) return null;
        return { ...c, slug };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Cidades com mais motos no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios por motocicletas registradas em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Cidades com mais motos no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.motocicletas)} motocicletas.`
      : `Cidades com mais motos no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-mais-motos/`;
    const titulo =
      "Cidades com mais motos no Brasil — SENATRAN | Quantos Carros";
    const destaques = lista.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: c.motocicletas,
      href: `../../cidade/${c.slug}/`,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais motos no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.motocicletas)} motocicletas registradas.`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta: "Motos exclusivas entram nesta lista?",
        resposta:
          "Esta página ranqueia a frota total de motocicletas. Carros exclusivos e Motos exclusivas ficam em seções e hubs separados.",
      },
      {
        pergunta: "Posso abrir o ranking interativo?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankCidadesMotos = [
      { href: "../", rotulo: "Hub de rankings" },
      ...linksRankingsEspecificos(2).filter(
        (l) => !l.href.includes("cidades-mais-motos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.motocicletas ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "motocicletas")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/municipios",
      destaquesTitulo: "Top municípios por motocicletas",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com mais motos", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesMotos,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios",
            rotulo: "Painel de municípios",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankCidadesMotos,
      ),
      faq,
      datasetNome: `Cidades com mais motos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-mais-motos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/motos-por-habitante/ ———
  {
    const lista = rankingCidadesMotosPorHab
      .map((c) => {
        const slug = slugPorCodigo.get(c.codigo);
        if (!slug) return null;
        const taxaFmt = formatarPorMil(c.taxa);
        if (taxaFmt == null) return null;
        return { ...c, slug, taxaFmt };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Cidades com mais motos por habitante no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios por motocicletas por 1.000 habitantes (SENATRAN + população IBGE, ${competenciaRotulo}; mínimo de ${formatarNumero(POP_MINIMA_RANKING_POR_MIL)} habitantes).`;
    const descricao = lider
      ? `Cidades com mais motos por habitante no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${lider.taxaFmt} motocicletas por 1.000 habitantes.`
      : `Cidades com mais motos por habitante no Brasil (${competenciaRotulo}, SENATRAN + IBGE).`;
    const canonical = `${URL_BASE}/rankings/motos-por-habitante/`;
    const titulo =
      "Cidades com mais motos por habitante no Brasil — SENATRAN | Quantos Carros";
    const destaques = lista.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: Math.round(c.taxa),
      quantidade: c.taxaFmt,
      href: `../../cidade/${c.slug}/`,
    }));
    // UFs distintas do top → links `/estado/<uf>/` (além de `/cidade/<slug>/`).
    const linksEstadosNoTop = [
      ...new Map(
        lista.map((c) => {
          const agg = porUf.get(c.uf);
          const nomeUf = agg?.nome ?? c.uf;
          return [
            c.uf,
            {
              href: `../../estado/${c.uf.toLowerCase()}/`,
              rotulo: `${nomeUf} (${c.uf})`,
            },
          ];
        }),
      ).values(),
    ];
    const faq = [
      {
        pergunta: "Qual cidade tem mais motos por habitante no Brasil?",
        resposta: lider
          ? `Com dados SENATRAN e população IBGE (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${lider.taxaFmt} motocicletas por 1.000 habitantes.`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta: "Por que há um mínimo de habitantes?",
        resposta: `Para reduzir distorções de municípios muito pequenos, só entram cidades com pelo menos ${formatarNumero(POP_MINIMA_RANKING_POR_MIL)} habitantes (IBGE) — o mesmo critério de carros por habitante.`,
      },
      {
        pergunta: "O ranking usa motocicleta ou a frota total?",
        resposta:
          "Esta página ordena municípios pelas motocicletas registradas na SENATRAN divididas pela população estimada do IBGE (por 1.000 habitantes) — não a frota total.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de motos por habitante?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankMotosPorHab = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-veiculos-por-habitante/",
        rotulo: "Cidades: veículos por habitante",
      },
      {
        href: "../carros-por-habitante/",
        rotulo: "Carros por habitante",
      },
      {
        href: "../estados-veiculos-por-habitante/",
        rotulo: "Estados: veículos por habitante",
      },
      ...linksRankingsEspecificos(2).filter(
        // Não usar includes/endsWith("motos-por-habitante"): colidiria com
        // /rankings/estados-motos-por-habitante/.
        (l) =>
          !/(?:^|\/)motos-por-habitante\/$/.test(l.href) &&
          !/(?:^|\/)carros-por-habitante\/$/.test(l.href) &&
          !l.href.includes("cidades-veiculos-por-habitante") &&
          !l.href.includes("estados-veiculos-por-habitante"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider ? Math.round(lider.taxa) : 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "motos / 1.000 hab.")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/municipios?indicador=motocicletas-por-mil",
      destaquesTitulo: "Top municípios por motocicletas / 1.000 hab.",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Motos por habitante", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankMotosPorHab,
        },
        {
          titulo: "Estados no ranking",
          links: linksEstadosNoTop,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=motocicletas-por-mil",
            rotulo: "Painel de municípios (motos / 1.000 hab.)",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        [...linksOutrosRankMotosPorHab, ...linksEstadosNoTop],
      ),
      faq,
      datasetNome: `Motos por habitante no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/motos-por-habitante/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-mais-caminhoes/ ———
  {
    const lista = rankingCidadesCaminhoes
      .map((c) => {
        const slug = slugPorCodigo.get(c.codigo);
        if (!slug) return null;
        return { ...c, slug };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Cidades com mais caminhões no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios por caminhões registrados em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Cidades com mais caminhões no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.caminhoes)} caminhões.`
      : `Cidades com mais caminhões no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-mais-caminhoes/`;
    const titulo =
      "Cidades com mais caminhões no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: c.caminhoes,
      href: `../../cidade/${c.slug}/`,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais caminhões no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.caminhoes)} caminhões registrados.`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta: "O ranking usa caminhão ou caminhão-trator?",
        resposta:
          "Esta página ordena municípios pelos caminhões registrados na SENATRAN — não inclui caminhões-tratores nem a frota total.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de municípios por caminhão?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankCidadesCaminhoes = [
      { href: "../", rotulo: "Hub de rankings" },
      ...linksRankingsEspecificos(2).filter(
        (l) => !l.href.includes("cidades-mais-caminhoes"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.caminhoes ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "caminhões")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/municipios?tipo=caminhao",
      destaquesTitulo: "Top municípios por caminhões",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com mais caminhões", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesCaminhoes,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?tipo=caminhao",
            rotulo: "Painel de municípios (caminhões)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesCaminhoes,
      ),
      faq,
      datasetNome: `Cidades com mais caminhões no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-mais-caminhoes/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-mais-caminhonetes/ ———
  {
    const lista = rankingCidadesCaminhonetes
      .map((c) => {
        const slug = slugPorCodigo.get(c.codigo);
        if (!slug) return null;
        return { ...c, slug };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Cidades com mais caminhonetes no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios por caminhonetes registradas em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Cidades com mais caminhonetes no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.caminhonetes)} caminhonetes.`
      : `Cidades com mais caminhonetes no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-mais-caminhonetes/`;
    const titulo =
      "Cidades com mais caminhonetes no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: c.caminhonetes,
      href: `../../cidade/${c.slug}/`,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais caminhonetes no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.caminhonetes)} caminhonetes registradas.`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta: "O ranking usa caminhonete, camioneta ou utilitário?",
        resposta:
          "Esta página ordena municípios pelas caminhonetes (picapes) registradas na SENATRAN — não inclui camionetas, utilitários nem a frota total.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de municípios por caminhonete?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankCidadesCaminhonetes = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-proporcao-caminhonetes/",
        rotulo: "Cidades: proporção de caminhonetes na frota",
      },
      {
        href: "../estados-proporcao-caminhonetes/",
        rotulo: "Estados: proporção de caminhonetes na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-mais-caminhonetes") &&
          !l.href.includes("cidades-proporcao-caminhonetes") &&
          !l.href.includes("estados-proporcao-caminhonetes"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.caminhonetes ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "caminhonetes")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/municipios?tipo=caminhonete",
      destaquesTitulo: "Top municípios por caminhonetes",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com mais caminhonetes", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesCaminhonetes,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?tipo=caminhonete",
            rotulo: "Painel de municípios (caminhonetes)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesCaminhonetes,
      ),
      faq,
      datasetNome: `Cidades com mais caminhonetes no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-mais-caminhonetes/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-mais-onibus/ ———
  {
    const lista = rankingCidadesOnibus
      .map((c) => {
        const slug = slugPorCodigo.get(c.codigo);
        if (!slug) return null;
        return { ...c, slug };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Cidades com mais ônibus no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios por ônibus registrados em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Cidades com mais ônibus no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.onibus)} ônibus.`
      : `Cidades com mais ônibus no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-mais-onibus/`;
    const titulo =
      "Cidades com mais ônibus no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: c.onibus,
      href: `../../cidade/${c.slug}/`,
    }));
    const faq = [
      {
        pergunta: "Qual cidade tem mais ônibus no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.onibus)} ônibus registrados.`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta: "O ranking inclui micro-ônibus?",
        resposta:
          "Não. Esta página ordena municípios pelos ônibus registrados na SENATRAN — não inclui micro-ônibus nem a frota total.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de municípios por ônibus?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankCidadesOnibus = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-proporcao-onibus/",
        rotulo: "Cidades: proporção de ônibus na frota",
      },
      {
        href: "../estados-proporcao-onibus/",
        rotulo: "Estados: proporção de ônibus na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-mais-onibus") &&
          !l.href.includes("cidades-proporcao-onibus") &&
          !l.href.includes("estados-proporcao-onibus"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.onibus ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "ônibus")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/municipios?tipo=onibus",
      destaquesTitulo: "Top municípios por ônibus",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades com mais ônibus", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesOnibus,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?tipo=onibus",
            rotulo: "Painel de municípios (ônibus)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesOnibus,
      ),
      faq,
      datasetNome: `Cidades com mais ônibus no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-mais-onibus/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-veiculos-eletricos/ ———
  {
    const lista = rankingCidadesEletricos.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}/combustivel`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 =
      "Cidades com maior participação de veículos elétricos e híbridos na frota";
    const lead = `Top ${formatarNumero(lista.length)} municípios ordenados pela participação (%) de veículos elétricos e híbridos na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN (soma das categorias elétricas e híbridas oficiais dividida pelo total de combustível do município × 100; diesel/elétrico fica fora deste grupo). Mesmo critério do ranking interativo.`;
    const descricao = lider
      ? `Cidades com maior % de elétricos e híbridos na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% (${formatarNumero(lider.eletrificados)} veículos).`
      : `Cidades com maior participação de veículos elétricos e híbridos na frota (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-veiculos-eletricos/`;
    const titulo =
      "Cidades com maior participação de elétricos e híbridos na frota — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const eletrificados = Number(c.eletrificados) || 0;
      const pctFmt = formatarParticipacao(Number(c.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: eletrificados,
        quantidade: `${pctFmt}% · ${formatarNumero(eletrificados)} ${rotuloEletricosHibridos(eletrificados)}`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior participação de elétricos e híbridos na frota?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota em elétricos e híbridos (${formatarNumero(lider.eletrificados)} veículos registrados).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a participação de elétricos e híbridos por município?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Somamos as categorias elétricas e híbridas oficiais — as mesmas do ranking interativo (gasolina/elétrico, elétrico fonte externa/interna, híbrido, híbrido plug-in, etanol/elétrico, etc.). Diesel/elétrico fica no grupo diesel e não entra. A participação (%) é elétricos e híbridos divididos pelo total de combustível do próprio município × 100 — com base apenas nesses registros oficiais. A ordenação usa essa %, não a quantidade absoluta.`,
      },
      {
        pergunta: "A tabela mostra quantidade ou participação na frota?",
        resposta:
          "As duas: a coluna começa pela participação (%) — critério de ordenação — e em seguida a quantidade absoluta de elétricos e híbridos na frota do município segundo os mesmos dados oficiais de combustíveis.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de elétricos por município?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de elétricos por município.",
      },
    ];
    const linksOutrosRankCidadesEletricos = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../cidades-proporcao-eletricos/",
        rotulo: "Cidades: proporção de elétricos e híbridos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-veiculos-eletricos") &&
          !l.href.includes("cidades-proporcao-eletricos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.eletrificados ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "% elétricos e híbridos",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?indicador=eletricos",
          rotulo: "Abrir ranking interativo de elétricos por município →",
        },
      ],
      destaquesTitulo:
        "Top municípios por participação de elétricos e híbridos",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Cidades com maior participação de elétricos",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesEletricos,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          {
            href: "../estados-veiculos-eletricos/",
            rotulo: "Estados (elétricos)",
          },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=eletricos",
            rotulo: "Painel de municípios (elétricos)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesEletricos,
      ),
      faq,
      datasetNome: `Cidades com maior participação de veículos elétricos e híbridos na frota (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-veiculos-eletricos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-mais-motos/ ———
  {
    const lista = rankingEstadosMotos;
    const lider = lista[0];
    const totalMotosNacional = lista.reduce(
      (s, e) => s + (Number(e.motocicletas) || 0),
      0,
    );
    const h1 = "Estados com mais motos no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados por motocicletas em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Estados com mais motos no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.motocicletas)} motocicletas.`
      : `Estados com mais motos no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-mais-motos/`;
    const titulo =
      "Estados com mais motos no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e) => {
      const motos = Number(e.motocicletas) || 0;
      const pct =
        totalMotosNacional > 0 ? (motos / totalMotosNacional) * 100 : 0;
      return {
        rotulo: `${e.nome} (${e.uf})`,
        total: motos,
        quantidade: `${formatarNumero(motos)} (${formatarParticipacao(pct)}%)`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem mais motos no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.motocicletas)} motocicletas registradas${
              totalMotosNacional > 0
                ? ` — ${formatarParticipacao((lider.motocicletas / totalMotosNacional) * 100)}% do total nacional de motocicletas`
                : ""
            }.`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por motocicletas SENATRAN.",
      },
      {
        pergunta: "Motos exclusivas entram nesta lista?",
        resposta:
          "Esta página ranqueia a frota total de motocicletas por UF. Carros exclusivos e Motos exclusivas ficam em seções e hubs separados.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de estados por motos?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankEstadosMotos = [
      { href: "../", rotulo: "Hub de rankings" },
      ...linksRankingsEspecificos(2).filter(
        (l) => !l.href.includes("estados-mais-motos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.motocicletas ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "motocicletas")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/estados?tipo=motocicleta",
      destaquesTitulo: "Estados por motocicletas",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com mais motos", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosMotos,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?tipo=motocicleta",
            rotulo: "Painel de estados (motos)",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankEstadosMotos,
      ),
      faq,
      datasetNome: `Estados com mais motos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-mais-motos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-motos-exclusivas/ ———
  {
    // Mesma agregação de `listarExclusivosNoEstado` usada em
    // `/exclusivos/motos/<uf>/` — só o catálogo de motos exclusivas
    // (nunca carros). Totais = soma real das marcas do catálogo por UF.
    const lista = [...porUf.values()]
      .map((agg) => {
        const exc = listarExclusivosNoEstado({
          marcas: exclusivosMotos,
          porUfPorSlug: porUfPorSlugExclusivos,
          uf: agg.uf,
          nomesModelos: indice.modelos.nome,
        });
        const ufLower = agg.uf.toLowerCase();
        return {
          uf: agg.uf,
          nome: agg.nome,
          qtd: exc.total,
          href: `../../exclusivos/motos/${ufLower}/`,
        };
      })
      .sort(
        (a, b) =>
          b.qtd - a.qtd ||
          a.nome.localeCompare(b.nome, "pt-BR") ||
          a.uf.localeCompare(b.uf),
      );
    const lider = lista[0];
    const h1 = "Estados com mais motos exclusivas no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pelas motos exclusivas e de luxo registradas em ${competenciaRotulo} (SENATRAN) — Ducati, Harley-Davidson, Triumph e outras marcas do catálogo de motos exclusivas. Recorte só de motos: carros exclusivos ficam em página separada.`;
    const descricao = lider
      ? `Estados com mais motos exclusivas no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.qtd)} unidades.`
      : `Estados com mais motos exclusivas e de luxo no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-motos-exclusivas/`;
    const titulo =
      "Estados com mais motos exclusivas no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => ({
      rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
      total: e.qtd,
      href: e.href,
    }));
    const faq = [
      {
        pergunta: "Qual estado tem mais motos exclusivas no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.qtd)} motos exclusivas registradas — o mesmo recorte das páginas de motos exclusivas por estado do Quantos Carros.`
          : "Consulte o ranking de motos exclusivas por estado do Quantos Carros.",
      },
      {
        pergunta: "Quais estados têm mais Ducati e Harley-Davidson no Brasil?",
        resposta: lider
          ? `No recorte de motos exclusivas da SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) concentra a maior frota, com ${formatarNumero(lider.qtd)} unidades. O ranking cobre os 26 estados e o Distrito Federal com marcas como Ducati, Harley-Davidson, Triumph e outras do catálogo de motos exclusivas.`
          : "Consulte o ranking de motos exclusivas por estado no Quantos Carros.",
      },
      {
        pergunta: "Este ranking mistura carros e motos exclusivas?",
        resposta:
          "Não. Esta página ordena os estados só pelas motos exclusivas. Carros exclusivos têm ranking e painel próprios.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM ficam de fora das listas de destaque nas páginas de motos exclusivas. Os totais por estado somam as marcas do catálogo oficial SENATRAN.",
      },
      {
        pergunta: "Posso abrir o painel interativo de motos exclusivas?",
        resposta:
          "Sim. Use o botão Abrir painel de motos exclusivas — com os mesmos dados oficiais.",
      },
    ];
    const linksOutrosRankEstadosMotosExc = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../exclusivos/motos/",
        rotulo: "Motos exclusivas",
      },
      {
        href: "../marcas-motos-exclusivas/",
        rotulo: "Marcas de motos exclusivas",
      },
      {
        href: "../modelos-motos-exclusivas/",
        rotulo: "Modelos de motos exclusivas",
      },
      {
        href: "../cidades-motos-exclusivas/",
        rotulo: "Cidades com mais motos exclusivas",
      },
      {
        href: "../estados-mais-motos/",
        rotulo: "Estados com mais motos",
      },
      {
        href: "../estados-carros-exclusivos/",
        rotulo: "Estados com mais carros exclusivos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-motos-exclusivas") &&
          !l.href.includes("cidades-motos-exclusivas") &&
          !l.href.includes("marcas-motos-exclusivas") &&
          !l.href.includes("modelos-motos-exclusivas") &&
          !l.href.includes("estados-mais-motos") &&
          !l.href.includes("estados-carros-exclusivos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.qtd ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "motos exclusivas")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../../${HASH_EXCLUSIVOS_MOTOS}`,
          rotulo: "Abrir painel de motos exclusivas →",
        },
      ],
      destaquesTitulo: "Estados por motos exclusivas",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com mais motos exclusivas", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosMotosExc,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: `../../${HASH_EXCLUSIVOS_MOTOS}`,
            rotulo: "Painel de motos exclusivas",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankEstadosMotosExc,
      ),
      faq,
      datasetNome: `Estados com mais motos exclusivas no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-motos-exclusivas/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-motos-por-habitante/ ———
  {
    const lista = rankingEstadosMotosPorHab
      .map((e) => {
        const taxaFmt = formatarPorMil(e.taxa);
        if (taxaFmt == null) return null;
        return { ...e, taxaFmt };
      })
      .filter(Boolean);
    const lider = lista[0];
    const h1 = "Estados com mais motos por habitante no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados por motocicletas por 1.000 habitantes (SENATRAN + população IBGE, ${competenciaRotulo}).`;
    const descricao = lider
      ? `Estados com mais motos por habitante no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${lider.taxaFmt} motocicletas por 1.000 habitantes.`
      : `Estados com mais motos por habitante no Brasil (${competenciaRotulo}, SENATRAN + IBGE).`;
    const canonical = `${URL_BASE}/rankings/estados-motos-por-habitante/`;
    const titulo =
      "Estados com mais motos por habitante no Brasil — Ranking SENATRAN + IBGE | Quantos Carros";
    const destaques = lista.map((e, i) => ({
      rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
      total: Math.round(e.taxa),
      quantidade: `${e.taxaFmt} / 1.000 · ${formatarNumero(e.motocicletas)} motos · ${formatarNumero(e.populacao)} hab.`,
      href: `../../estado/${e.uf.toLowerCase()}/`,
    }));
    const faq = [
      {
        pergunta: "Qual estado tem mais motos por habitante no Brasil?",
        resposta: lider
          ? `Com dados SENATRAN e população IBGE (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${lider.taxaFmt} motocicletas por 1.000 habitantes (${formatarNumero(lider.motocicletas)} motocicletas e população estimada de ${formatarNumero(lider.populacao)}).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por motocicletas por 1.000 habitantes (SENATRAN + IBGE).",
      },
      {
        pergunta: "Como a taxa por habitante é calculada?",
        resposta:
          "Dividimos as motocicletas registradas na SENATRAN pela população estimada do IBGE agregada por UF e multiplicamos por 1.000.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de estados por motos por habitante?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankEstadosMotosPorHab = [
      { href: "../", rotulo: "Hub de rankings" },
      ...linksRankingsEspecificos(2).filter(
        (l) => !l.href.includes("estados-motos-por-habitante"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider ? Math.round(lider.taxa) : 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "motos / 1.000 hab.")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/estados?indicador=motocicletas-por-mil",
      destaquesTitulo: "Estados por motocicletas / 1.000 hab.",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados: motos por habitante", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosMotosPorHab,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=motocicletas-por-mil",
            rotulo: "Painel de estados (motos por habitante)",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankEstadosMotosPorHab,
      ),
      faq,
      datasetNome: `Estados com mais motos por habitante no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-motos-por-habitante/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-motos/ ———
  {
    const lista = rankingEstadosProporcaoMotos;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Estados com maior proporção de motos na frota do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela participação de motocicletas na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de motocicletas na frota total — sem motonetas, ciclomotores ou outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Estados com maior proporção de motos na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de motos na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-motos/`;
    const titulo =
      "Estados com maior proporção de motos na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const pctFmt = formatarParticipacao(e.participacaoPct);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: e.motocicletas,
        quantidade: `${pctFmt}% · ${formatarNumero(e.motocicletas)} motos · ${formatarNumero(e.total)} frota`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior proporção de motos na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de motocicletas na frota (${formatarNumero(lider.motocicletas)} motocicletas em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de motos na frota por estado?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão das motocicletas pela frota total SENATRAN agregada por UF (${competenciaRotulo}), multiplicada por 100. Motonetas, ciclomotores, triciclos e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking inclui motonetas e ciclomotores?",
        resposta:
          "Não. Só as motocicletas entram no numerador — o mesmo recorte do ranking interativo de proporção de motos. Motoneta, ciclomotor e outras categorias de duas rodas ficam de fora.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela participação de motocicletas na frota total SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de estados por proporção de motos?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de motos por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoMotos = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../estados-mais-motos/", rotulo: "Estados com mais motos" },
      {
        href: "../estados-motos-por-habitante/",
        rotulo: "Estados: motos por habitante",
      },
      { href: "../cidades-mais-motos/", rotulo: "Cidades com mais motos" },
      {
        href: "../estados-proporcao-carros/",
        rotulo: "Estados: proporção de carros na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-motos") &&
          !l.href.includes("estados-mais-motos") &&
          !l.href.includes("estados-motos-por-habitante") &&
          !l.href.includes("cidades-mais-motos") &&
          !l.href.includes("estados-proporcao-carros"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de motos")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=motos-pct",
          rotulo: "Abrir ranking interativo de proporção de motos por estado →",
        },
      ],
      destaquesTitulo: "Estados por participação de motocicletas na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados: proporção de motos", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoMotos,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=motos-pct",
            rotulo: "Painel de estados (proporção de motos)",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankEstadosProporcaoMotos,
      ),
      faq,
      datasetNome: `Estados com maior proporção de motos na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-motos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-motos/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 de proporção
    // concentra municípios fora do top de frota; a tabela usa
    // `#/municipio/<cod>` quando não há página estática (igual ao
    // fallback de crescimento / elétricos).
    const lista = rankingCidadesProporcaoMotos.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Cidades com maior proporção de motos na frota do Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios ordenados pela participação de motocicletas na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de motocicletas na frota total — sem motonetas, ciclomotores ou outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Cidades com maior proporção de motos na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de motos na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-motos/`;
    const titulo =
      "Cidades com maior proporção de motos na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const pctFmt = formatarParticipacao(c.participacaoPct);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: c.motocicletas,
        quantidade: `${pctFmt}% · ${formatarNumero(c.motocicletas)} motos · ${formatarNumero(c.total)} frota`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior proporção de motos na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de motocicletas na frota (${formatarNumero(lider.motocicletas)} motocicletas em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de motos na frota por município?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão das motocicletas pela frota total SENATRAN do município (${competenciaRotulo}), multiplicada por 100. Motonetas, ciclomotores, triciclos e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking inclui motonetas e ciclomotores?",
        resposta:
          "Não. Só as motocicletas entram no numerador — o mesmo recorte do ranking interativo de proporção de motos. Motoneta, ciclomotor e outras categorias de duas rodas ficam de fora.",
      },
      {
        pergunta:
          "Por que municípios pequenos podem liderar o ranking de proporção de motos?",
        resposta:
          "A participação é percentual sobre a frota total do próprio município. Bases menores podem concentrar motocicletas e gerar percentuais altos. No painel interativo é possível filtrar por população e UF.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de municípios por proporção de motos?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de motos por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoMotos = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-proporcao-motos/",
        rotulo: "Estados: proporção de motos na frota",
      },
      { href: "../cidades-mais-motos/", rotulo: "Cidades com mais motos" },
      {
        href: "../motos-por-habitante/",
        rotulo: "Motos por habitante",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-motos") &&
          !l.href.includes("estados-proporcao-motos") &&
          !l.href.includes("cidades-mais-motos") &&
          !l.href.includes("motos-por-habitante"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de motos")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?indicador=motos-pct",
          rotulo:
            "Abrir ranking interativo de proporção de motos por município →",
        },
      ],
      destaquesTitulo:
        "Top municípios por participação de motocicletas na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades: proporção de motos", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoMotos,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=motos-pct",
            rotulo: "Painel de municípios (proporção de motos)",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankCidadesProporcaoMotos,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de motos na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-motos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-mais-caminhoes/ ———
  {
    const lista = rankingEstadosCaminhoes;
    const lider = lista[0];
    const totalCaminhoesNacional = lista.reduce(
      (s, e) => s + (Number(e.caminhoes) || 0),
      0,
    );
    const h1 = "Estados com mais caminhões no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados por caminhões em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Estados com mais caminhões no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.caminhoes)} caminhões.`
      : `Estados com mais caminhões no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-mais-caminhoes/`;
    const titulo =
      "Estados com mais caminhões no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e) => {
      const caminhoes = Number(e.caminhoes) || 0;
      const pct =
        totalCaminhoesNacional > 0
          ? (caminhoes / totalCaminhoesNacional) * 100
          : 0;
      return {
        rotulo: `${e.nome} (${e.uf})`,
        total: caminhoes,
        quantidade: `${formatarNumero(caminhoes)} (${formatarParticipacao(pct)}%)`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem mais caminhões no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.caminhoes)} caminhões registrados${
              totalCaminhoesNacional > 0
                ? ` — ${formatarParticipacao((lider.caminhoes / totalCaminhoesNacional) * 100)}% do total nacional de caminhões`
                : ""
            }.`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por caminhões SENATRAN.",
      },
      {
        pergunta: "O ranking usa caminhão ou caminhão-trator?",
        resposta:
          "Esta página ordena UFs pelos caminhões registrados na SENATRAN — não inclui caminhões-tratores nem a frota total.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de estados por caminhão?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankEstadosCaminhoes = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-proporcao-caminhoes/",
        rotulo: "Estados: proporção de caminhões na frota",
      },
      {
        href: "../estados-proporcao-diesel/",
        rotulo: "Estados: proporção de veículos a diesel",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-mais-caminhoes") &&
          !l.href.includes("estados-proporcao-caminhoes") &&
          !l.href.includes("estados-proporcao-diesel"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.caminhoes ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "caminhões")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/estados?tipo=caminhao",
      destaquesTitulo: "Estados por caminhões",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com mais caminhões", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosCaminhoes,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?tipo=caminhao",
            rotulo: "Painel de estados (caminhões)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosCaminhoes,
      ),
      faq,
      datasetNome: `Estados com mais caminhões no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-mais-caminhoes/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-caminhoes/ ———
  {
    const lista = rankingEstadosProporcaoCaminhoes;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Estados com maior proporção de caminhões na frota do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela participação de caminhões na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de caminhões na frota total — sem caminhões-tratores nem outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Estados com maior proporção de caminhões na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de caminhões na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-caminhoes/`;
    const titulo =
      "Estados com maior proporção de caminhões na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const pctFmt = formatarParticipacao(e.participacaoPct);
      const regiao = e.regiao ? ` — ${e.regiao}` : "";
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})${regiao}`,
        total: e.caminhoes,
        quantidade: `${pctFmt}% · ${formatarNumero(e.caminhoes)} caminhões · ${formatarNumero(e.total)} frota`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior proporção de caminhões na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de caminhões na frota (${formatarNumero(lider.caminhoes)} caminhões em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de caminhões na frota por estado?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão dos caminhões pela frota total SENATRAN agregada por UF (${competenciaRotulo}), multiplicada por 100. Caminhões-tratores e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking inclui caminhão-trator?",
        resposta:
          "Não. Só os caminhões entram no numerador — o mesmo recorte do ranking interativo de proporção de caminhões. Caminhão-trator fica de fora.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela participação de caminhões na frota total SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de estados por proporção de caminhões?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de caminhões por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoCaminhoes = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-mais-caminhoes/",
        rotulo: "Estados com mais caminhões",
      },
      {
        href: "../cidades-mais-caminhoes/",
        rotulo: "Cidades com mais caminhões",
      },
      {
        href: "../estados-proporcao-carros/",
        rotulo: "Estados: proporção de carros na frota",
      },
      {
        href: "../estados-proporcao-motos/",
        rotulo: "Estados: proporção de motos na frota",
      },
      {
        href: "../estados-proporcao-caminhonetes/",
        rotulo: "Estados: proporção de caminhonetes na frota",
      },
      {
        href: "../estados-proporcao-onibus/",
        rotulo: "Estados: proporção de ônibus na frota",
      },
      {
        href: "../estados-proporcao-diesel/",
        rotulo: "Estados: proporção de veículos a diesel",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-caminhoes") &&
          !l.href.includes("estados-mais-caminhoes") &&
          !l.href.includes("cidades-mais-caminhoes") &&
          !l.href.includes("estados-proporcao-carros") &&
          !l.href.includes("estados-proporcao-motos") &&
          !l.href.includes("estados-proporcao-caminhonetes") &&
          !l.href.includes("estados-proporcao-onibus") &&
          !l.href.includes("estados-proporcao-diesel"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de caminhões")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?tipo=caminhao&indicador=tipo-pct",
          rotulo:
            "Abrir ranking interativo de proporção de caminhões por estado →",
        },
      ],
      destaquesTitulo: "Estados por participação de caminhões na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados: proporção de caminhões", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoCaminhoes,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?tipo=caminhao&indicador=tipo-pct",
            rotulo: "Painel de estados (proporção de caminhões)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosProporcaoCaminhoes,
      ),
      faq,
      datasetNome: `Estados com maior proporção de caminhões na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-caminhoes/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-caminhoes/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 de proporção
    // concentra municípios fora do top de frota; a tabela usa
    // `#/municipio/<cod>` quando não há página estática (igual ao
    // fallback de crescimento / elétricos / proporção de motos).
    const lista = rankingCidadesProporcaoCaminhoes.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Cidades com maior proporção de caminhões na frota do Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios ordenados pela participação de caminhões na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de caminhões na frota total — sem caminhões-tratores nem outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Cidades com maior proporção de caminhões na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de caminhões na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-caminhoes/`;
    const titulo =
      "Cidades com maior proporção de caminhões na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const pctFmt = formatarParticipacao(c.participacaoPct);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: c.caminhoes,
        quantidade: `${pctFmt}% · ${formatarNumero(c.caminhoes)} caminhões · ${formatarNumero(c.total)} frota`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior proporção de caminhões na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de caminhões na frota (${formatarNumero(lider.caminhoes)} caminhões em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de caminhões na frota por município?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão dos caminhões pela frota total SENATRAN do município (${competenciaRotulo}), multiplicada por 100. Caminhões-tratores e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking inclui caminhão-trator?",
        resposta:
          "Não. Só os caminhões entram no numerador — o mesmo recorte do ranking interativo de proporção de caminhões. Caminhão-trator fica de fora.",
      },
      {
        pergunta:
          "Por que municípios pequenos podem liderar o ranking de proporção de caminhões?",
        resposta:
          "A participação é percentual sobre a frota total do próprio município. Bases menores podem concentrar caminhões e gerar percentuais altos. No painel interativo é possível filtrar por população e UF.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de municípios por proporção de caminhões?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de caminhões por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoCaminhoes = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-proporcao-caminhoes/",
        rotulo: "Estados: proporção de caminhões na frota",
      },
      {
        href: "../cidades-mais-caminhoes/",
        rotulo: "Cidades com mais caminhões",
      },
      {
        href: "../cidades-proporcao-motos/",
        rotulo: "Cidades: proporção de motos na frota",
      },
      {
        href: "../cidades-proporcao-diesel/",
        rotulo: "Cidades: proporção de veículos a diesel",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-caminhoes") &&
          !l.href.includes("estados-proporcao-caminhoes") &&
          !l.href.includes("cidades-mais-caminhoes") &&
          !l.href.includes("cidades-proporcao-motos") &&
          !l.href.includes("cidades-proporcao-diesel"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de caminhões")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?tipo=caminhao&indicador=tipo-pct",
          rotulo:
            "Abrir ranking interativo de proporção de caminhões por município →",
        },
      ],
      destaquesTitulo: "Top municípios por participação de caminhões na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades: proporção de caminhões", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoCaminhoes,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?tipo=caminhao&indicador=tipo-pct",
            rotulo: "Painel de municípios (proporção de caminhões)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesProporcaoCaminhoes,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de caminhões na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-caminhoes/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-mais-caminhonetes/ ———
  {
    const lista = rankingEstadosCaminhonetes;
    const lider = lista[0];
    const totalCaminhonetesNacional = lista.reduce(
      (s, e) => s + (Number(e.caminhonetes) || 0),
      0,
    );
    const h1 = "Estados com mais caminhonetes no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados por caminhonetes em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Estados com mais caminhonetes no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.caminhonetes)} caminhonetes.`
      : `Estados com mais caminhonetes no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-mais-caminhonetes/`;
    const titulo =
      "Estados com mais caminhonetes no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e) => {
      const caminhonetes = Number(e.caminhonetes) || 0;
      const pct =
        totalCaminhonetesNacional > 0
          ? (caminhonetes / totalCaminhonetesNacional) * 100
          : 0;
      return {
        rotulo: `${e.nome} (${e.uf})`,
        total: caminhonetes,
        quantidade: `${formatarNumero(caminhonetes)} (${formatarParticipacao(pct)}%)`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem mais caminhonetes no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.caminhonetes)} caminhonetes registradas${
              totalCaminhonetesNacional > 0
                ? ` — ${formatarParticipacao((lider.caminhonetes / totalCaminhonetesNacional) * 100)}% do total nacional de caminhonetes`
                : ""
            }.`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por caminhonetes SENATRAN.",
      },
      {
        pergunta: "O ranking usa caminhonete, camioneta ou utilitário?",
        resposta:
          "Esta página ordena UFs pelas caminhonetes (picapes) registradas na SENATRAN — não inclui camionetas, utilitários nem a frota total.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de estados por caminhonete?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankEstadosCaminhonetes = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-proporcao-caminhonetes/",
        rotulo: "Estados: proporção de caminhonetes na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-mais-caminhonetes") &&
          !l.href.includes("estados-proporcao-caminhonetes"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.caminhonetes ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "caminhonetes")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/estados?tipo=caminhonete",
      destaquesTitulo: "Estados por caminhonetes",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com mais caminhonetes", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosCaminhonetes,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?tipo=caminhonete",
            rotulo: "Painel de estados (caminhonetes)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosCaminhonetes,
      ),
      faq,
      datasetNome: `Estados com mais caminhonetes no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-mais-caminhonetes/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-caminhonetes/ ———
  {
    const lista = rankingEstadosProporcaoCaminhonetes;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Estados com maior proporção de caminhonetes na frota do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela participação de caminhonetes na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de caminhonetes na frota total — sem camionetas, utilitários nem outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Estados com maior proporção de caminhonetes na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de caminhonetes na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-caminhonetes/`;
    const titulo =
      "Estados com maior proporção de caminhonetes na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const pctFmt = formatarParticipacao(e.participacaoPct);
      const regiao = e.regiao ? ` — ${e.regiao}` : "";
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})${regiao}`,
        total: e.caminhonetes,
        quantidade: `${pctFmt}% · ${formatarNumero(e.caminhonetes)} caminhonetes · ${formatarNumero(e.total)} frota`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior proporção de caminhonetes na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de caminhonetes na frota (${formatarNumero(lider.caminhonetes)} caminhonetes em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de caminhonetes na frota por estado?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão das caminhonetes pela frota total SENATRAN agregada por UF (${competenciaRotulo}), multiplicada por 100. Camionetas, utilitários e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking usa caminhonete, camioneta ou utilitário?",
        resposta:
          "Só as caminhonetes (picapes) entram no numerador — o mesmo recorte do ranking interativo de proporção de caminhonetes. Camioneta, utilitário e outras categorias ficam de fora.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela participação de caminhonetes na frota total SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de estados por proporção de caminhonetes?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de caminhonetes por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoCaminhonetes = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-proporcao-caminhonetes/",
        rotulo: "Cidades: proporção de caminhonetes na frota",
      },
      {
        href: "../estados-mais-caminhonetes/",
        rotulo: "Estados com mais caminhonetes",
      },
      {
        href: "../cidades-mais-caminhonetes/",
        rotulo: "Cidades com mais caminhonetes",
      },
      {
        href: "../estados-proporcao-caminhoes/",
        rotulo: "Estados: proporção de caminhões na frota",
      },
      {
        href: "../estados-proporcao-carros/",
        rotulo: "Estados: proporção de carros na frota",
      },
      {
        href: "../estados-proporcao-motos/",
        rotulo: "Estados: proporção de motos na frota",
      },
      {
        href: "../estados-proporcao-onibus/",
        rotulo: "Estados: proporção de ônibus na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-caminhonetes") &&
          !l.href.includes("cidades-proporcao-caminhonetes") &&
          !l.href.includes("estados-mais-caminhonetes") &&
          !l.href.includes("cidades-mais-caminhonetes") &&
          !l.href.includes("estados-proporcao-caminhoes") &&
          !l.href.includes("estados-proporcao-carros") &&
          !l.href.includes("estados-proporcao-motos") &&
          !l.href.includes("estados-proporcao-onibus"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de caminhonetes")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?tipo=caminhonete&indicador=tipo-pct",
          rotulo:
            "Abrir ranking interativo de proporção de caminhonetes por estado →",
        },
      ],
      destaquesTitulo: "Estados por participação de caminhonetes na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados: proporção de caminhonetes", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoCaminhonetes,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?tipo=caminhonete&indicador=tipo-pct",
            rotulo: "Painel de estados (proporção de caminhonetes)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosProporcaoCaminhonetes,
      ),
      faq,
      datasetNome: `Estados com maior proporção de caminhonetes na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-caminhonetes/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-caminhonetes/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 de proporção
    // concentra municípios fora do top de frota; a tabela usa
    // `#/municipio/<cod>` quando não há página estática (igual ao
    // fallback de crescimento / elétricos / proporção de motos).
    const lista = rankingCidadesProporcaoCaminhonetes.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Cidades com maior proporção de caminhonetes na frota do Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios ordenados pela participação de caminhonetes na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de caminhonetes na frota total — sem camionetas, utilitários nem outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Cidades com maior proporção de caminhonetes na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de caminhonetes na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-caminhonetes/`;
    const titulo =
      "Cidades com maior proporção de caminhonetes na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const pctFmt = formatarParticipacao(c.participacaoPct);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: c.caminhonetes,
        quantidade: `${pctFmt}% · ${formatarNumero(c.caminhonetes)} caminhonetes · ${formatarNumero(c.total)} frota`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior proporção de caminhonetes na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de caminhonetes na frota (${formatarNumero(lider.caminhonetes)} caminhonetes em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de caminhonetes na frota por município?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão das caminhonetes pela frota total SENATRAN do município (${competenciaRotulo}), multiplicada por 100. Camionetas, utilitários e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking usa caminhonete, camioneta ou utilitário?",
        resposta:
          "Só as caminhonetes (picapes) entram no numerador — o mesmo recorte do ranking interativo de proporção de caminhonetes. Camioneta, utilitário e outras categorias ficam de fora.",
      },
      {
        pergunta:
          "Por que municípios pequenos podem liderar o ranking de proporção de caminhonetes?",
        resposta:
          "A participação é percentual sobre a frota total do próprio município. Bases menores podem concentrar caminhonetes e gerar percentuais altos. No painel interativo é possível filtrar por população e UF.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de municípios por proporção de caminhonetes?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de caminhonetes por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoCaminhonetes = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-proporcao-caminhonetes/",
        rotulo: "Estados: proporção de caminhonetes na frota",
      },
      {
        href: "../cidades-mais-caminhonetes/",
        rotulo: "Cidades com mais caminhonetes",
      },
      {
        href: "../estados-mais-caminhonetes/",
        rotulo: "Estados com mais caminhonetes",
      },
      {
        href: "../cidades-proporcao-caminhoes/",
        rotulo: "Cidades: proporção de caminhões na frota",
      },
      {
        href: "../cidades-proporcao-motos/",
        rotulo: "Cidades: proporção de motos na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-caminhonetes") &&
          !l.href.includes("estados-proporcao-caminhonetes") &&
          !l.href.includes("cidades-mais-caminhonetes") &&
          !l.href.includes("estados-mais-caminhonetes") &&
          !l.href.includes("cidades-proporcao-caminhoes") &&
          !l.href.includes("cidades-proporcao-motos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de caminhonetes")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
          rotulo:
            "Abrir ranking interativo de proporção de caminhonetes por município →",
        },
      ],
      destaquesTitulo:
        "Top municípios por participação de caminhonetes na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades: proporção de caminhonetes", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoCaminhonetes,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
            rotulo: "Painel de municípios (proporção de caminhonetes)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesProporcaoCaminhonetes,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de caminhonetes na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-caminhonetes/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-onibus/ ———
  {
    const lista = rankingEstadosProporcaoOnibus;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Estados com maior proporção de ônibus na frota do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela participação de ônibus na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de ônibus na frota total — sem micro-ônibus nem outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Estados com maior proporção de ônibus na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de ônibus na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-onibus/`;
    const titulo =
      "Estados com maior proporção de ônibus na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const pctFmt = formatarParticipacao(e.participacaoPct);
      const regiao = e.regiao ? ` — ${e.regiao}` : "";
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})${regiao}`,
        total: e.onibus,
        quantidade: `${pctFmt}% · ${formatarNumero(e.onibus)} ônibus · ${formatarNumero(e.total)} frota`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior proporção de ônibus na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de ônibus na frota (${formatarNumero(lider.onibus)} ônibus em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de ônibus na frota por estado?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão dos ônibus pela frota total SENATRAN agregada por UF (${competenciaRotulo}), multiplicada por 100. Micro-ônibus e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking inclui micro-ônibus?",
        resposta:
          "Não. Só os ônibus entram no numerador — o mesmo recorte do ranking interativo de proporção de ônibus. Micro-ônibus e outras categorias ficam de fora.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela participação de ônibus na frota total SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de estados por proporção de ônibus?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de ônibus por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoOnibus = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../cidades-proporcao-onibus/",
        rotulo: "Cidades: proporção de ônibus na frota",
      },
      {
        href: "../estados-mais-onibus/",
        rotulo: "Estados com mais ônibus",
      },
      {
        href: "../cidades-mais-onibus/",
        rotulo: "Cidades com mais ônibus",
      },
      {
        href: "../estados-proporcao-caminhoes/",
        rotulo: "Estados: proporção de caminhões na frota",
      },
      {
        href: "../estados-proporcao-caminhonetes/",
        rotulo: "Estados: proporção de caminhonetes na frota",
      },
      {
        href: "../estados-proporcao-carros/",
        rotulo: "Estados: proporção de carros na frota",
      },
      {
        href: "../estados-proporcao-motos/",
        rotulo: "Estados: proporção de motos na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-onibus") &&
          !l.href.includes("cidades-proporcao-onibus") &&
          !l.href.includes("estados-mais-onibus") &&
          !l.href.includes("cidades-mais-onibus") &&
          !l.href.includes("estados-proporcao-caminhoes") &&
          !l.href.includes("estados-proporcao-caminhonetes") &&
          !l.href.includes("estados-proporcao-carros") &&
          !l.href.includes("estados-proporcao-motos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de ônibus")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?tipo=onibus&indicador=tipo-pct",
          rotulo:
            "Abrir ranking interativo de proporção de ônibus por estado →",
        },
      ],
      destaquesTitulo: "Estados por participação de ônibus na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados: proporção de ônibus", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoOnibus,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?tipo=onibus&indicador=tipo-pct",
            rotulo: "Painel de estados (proporção de ônibus)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosProporcaoOnibus,
      ),
      faq,
      datasetNome: `Estados com maior proporção de ônibus na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-onibus/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-onibus/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 de proporção
    // concentra municípios fora do top de frota; a tabela usa
    // `#/municipio/<cod>` quando não há página estática (igual ao
    // fallback de crescimento / elétricos / proporção de motos).
    const lista = rankingCidadesProporcaoOnibus.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Cidades com maior proporção de ônibus na frota do Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios ordenados pela participação de ônibus na frota total em ${competenciaRotulo} (SENATRAN). Mesmo critério do ranking interativo: proporção de ônibus na frota total — sem micro-ônibus nem outras categorias, com base apenas nos registros oficiais da SENATRAN.`;
    const descricao = lider
      ? `Cidades com maior proporção de ônibus na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de ônibus na frota do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-onibus/`;
    const titulo =
      "Cidades com maior proporção de ônibus na frota do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const pctFmt = formatarParticipacao(c.participacaoPct);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: c.onibus,
        quantidade: `${pctFmt}% · ${formatarNumero(c.onibus)} ônibus · ${formatarNumero(c.total)} frota`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior proporção de ônibus na frota do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% de ônibus na frota (${formatarNumero(lider.onibus)} ônibus em ${formatarNumero(lider.total)} veículos).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de ônibus na frota por município?",
        resposta: `Usamos exatamente o mesmo critério do ranking interativo: divisão dos ônibus pela frota total SENATRAN do município (${competenciaRotulo}), multiplicada por 100. Micro-ônibus e demais categorias não entram no numerador. Não cruzamos com população IBGE nem com outras fontes.`,
      },
      {
        pergunta: "O ranking inclui micro-ônibus?",
        resposta:
          "Não. Só os ônibus entram no numerador — o mesmo recorte do ranking interativo de proporção de ônibus. Micro-ônibus e outras categorias ficam de fora.",
      },
      {
        pergunta:
          "Por que municípios pequenos podem liderar o ranking de proporção de ônibus?",
        resposta:
          "A participação é percentual sobre a frota total do próprio município. Bases menores podem concentrar ônibus e gerar percentuais altos. No painel interativo é possível filtrar por população e UF.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de municípios por proporção de ônibus?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de ônibus por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoOnibus = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-proporcao-onibus/",
        rotulo: "Estados: proporção de ônibus na frota",
      },
      {
        href: "../cidades-mais-onibus/",
        rotulo: "Cidades com mais ônibus",
      },
      {
        href: "../estados-mais-onibus/",
        rotulo: "Estados com mais ônibus",
      },
      {
        href: "../cidades-proporcao-caminhoes/",
        rotulo: "Cidades: proporção de caminhões na frota",
      },
      {
        href: "../cidades-proporcao-motos/",
        rotulo: "Cidades: proporção de motos na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-onibus") &&
          !l.href.includes("estados-proporcao-onibus") &&
          !l.href.includes("cidades-mais-onibus") &&
          !l.href.includes("estados-mais-onibus") &&
          !l.href.includes("cidades-proporcao-caminhoes") &&
          !l.href.includes("cidades-proporcao-motos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% de ônibus")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
          rotulo:
            "Abrir ranking interativo de proporção de ônibus por município →",
        },
      ],
      destaquesTitulo: "Top municípios por participação de ônibus na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Cidades: proporção de ônibus", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoOnibus,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
            rotulo: "Painel de municípios (proporção de ônibus)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesProporcaoOnibus,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de ônibus na frota do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-onibus/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-mais-onibus/ ———
  {
    const lista = rankingEstadosOnibus;
    const lider = lista[0];
    const totalOnibusNacional = lista.reduce(
      (s, e) => s + (Number(e.onibus) || 0),
      0,
    );
    const h1 = "Estados com mais ônibus no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados por ônibus em ${competenciaRotulo} (SENATRAN).`;
    const descricao = lider
      ? `Estados com mais ônibus no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${formatarNumero(lider.onibus)} ônibus.`
      : `Estados com mais ônibus no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-mais-onibus/`;
    const titulo =
      "Estados com mais ônibus no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e) => {
      const onibus = Number(e.onibus) || 0;
      const pct =
        totalOnibusNacional > 0 ? (onibus / totalOnibusNacional) * 100 : 0;
      return {
        rotulo: `${e.nome} (${e.uf})`,
        total: onibus,
        quantidade: `${formatarNumero(onibus)} (${formatarParticipacao(pct)}%)`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem mais ônibus no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} (${lider.uf}) tem ${formatarNumero(lider.onibus)} ônibus registrados${
              totalOnibusNacional > 0
                ? ` — ${formatarParticipacao((lider.onibus / totalOnibusNacional) * 100)}% do total nacional de ônibus`
                : ""
            }.`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta: "Quantos ônibus há por estado no Brasil?",
        resposta:
          "A tabela desta página lista as 27 UFs ordenadas pelos ônibus registrados na SENATRAN, com quantidade e participação no total nacional.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por ônibus SENATRAN.",
      },
      {
        pergunta: "O ranking inclui micro-ônibus?",
        resposta:
          "Não. Esta página ordena UFs pelos ônibus registrados na SENATRAN — não inclui micro-ônibus nem a frota total.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de estados por ônibus?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const linksOutrosRankEstadosOnibus = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../estados-proporcao-onibus/",
        rotulo: "Estados: proporção de ônibus na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-mais-onibus") &&
          !l.href.includes("estados-proporcao-onibus"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.onibus ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "ônibus")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking/estados?tipo=onibus",
      destaquesTitulo: "Estados por ônibus",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Estados com mais ônibus", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosOnibus,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?tipo=onibus",
            rotulo: "Painel de estados (ônibus)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosOnibus,
      ),
      faq,
      datasetNome: `Estados com mais ônibus no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-mais-onibus/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-veiculos-eletricos/ ———
  {
    const lista = rankingEstadosEletricos;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 =
      "Estados com maior participação de veículos elétricos e híbridos na frota";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela participação (%) de veículos elétricos e híbridos na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN (soma das categorias elétricas e híbridas oficiais dividida pelo total de combustível da UF × 100; diesel/elétrico fica fora deste grupo). Mesmo critério do ranking interativo.`;
    const descricao = lider
      ? `Estados com maior % de elétricos e híbridos na frota (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% (${formatarNumero(lider.eletrificados)} veículos).`
      : `Estados com maior participação de veículos elétricos e híbridos na frota (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-veiculos-eletricos/`;
    const titulo =
      "Estados com maior participação de elétricos e híbridos na frota — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const eletrificados = Number(e.eletrificados) || 0;
      const pctFmt = formatarParticipacao(Number(e.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: eletrificados,
        quantidade: `${pctFmt}% · ${formatarNumero(eletrificados)} ${rotuloEletricosHibridos(eletrificados)}`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior participação de elétricos e híbridos na frota?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota em elétricos e híbridos (${formatarNumero(lider.eletrificados)} veículos registrados).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a participação de elétricos e híbridos por estado?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Somamos as categorias elétricas e híbridas oficiais — as mesmas do ranking interativo (gasolina/elétrico, elétrico fonte externa/interna, híbrido, híbrido plug-in, etanol/elétrico, etc.). Diesel/elétrico fica no grupo diesel e não entra. A participação (%) é elétricos e híbridos divididos pelo total de combustível da própria UF × 100 — com base apenas nesses registros oficiais. A ordenação usa essa %, não a quantidade absoluta.`,
      },
      {
        pergunta: "A tabela mostra quantidade ou participação na frota?",
        resposta:
          "As duas: a coluna começa pela participação (%) — critério de ordenação — e em seguida a quantidade absoluta de elétricos e híbridos na frota da UF segundo os mesmos dados oficiais de combustíveis.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela participação de elétricos e híbridos na frota segundo os dados oficiais de combustíveis da SENATRAN.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de elétricos por estado?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de elétricos por estado.",
      },
    ];
    const linksOutrosRankEstadosEletricos = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../estados-proporcao-eletricos/",
        rotulo: "Estados: proporção de elétricos e híbridos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-veiculos-eletricos") &&
          !l.href.includes("estados-proporcao-eletricos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.eletrificados ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "% elétricos e híbridos",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=eletricos",
          rotulo: "Abrir ranking interativo de elétricos por estado →",
        },
      ],
      destaquesTitulo:
        "Estados por participação de elétricos e híbridos na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Estados com maior participação de elétricos",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosEletricos,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=eletricos",
            rotulo: "Painel de estados (elétricos)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosEletricos,
      ),
      faq,
      datasetNome: `Estados com maior participação de veículos elétricos e híbridos na frota (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-veiculos-eletricos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-eletricos/ ———
  {
    const lista = rankingEstadosEletricos;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 =
      "Estados com maior proporção de veículos elétricos e híbridos no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela proporção (%) de veículos elétricos e híbridos na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN. Somamos as categorias elétricas e híbridas oficiais e dividimos pelo total de combustível da própria UF — o mesmo critério do ranking interativo (diesel/elétrico fica fora deste grupo).`;
    const descricao = lider
      ? `Estados com maior proporção de elétricos e híbridos (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de veículos elétricos e híbridos no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-eletricos/`;
    const titulo =
      "Estados com maior proporção de veículos elétricos e híbridos no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const eletrificados = Number(e.eletrificados) || 0;
      const pctFmt = formatarParticipacao(Number(e.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: eletrificados,
        quantidade: `${pctFmt}% · ${formatarNumero(eletrificados)} ${rotuloEletricosHibridos(eletrificados)}`,
        href: `../../estado/${e.uf.toLowerCase()}/combustivel/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior proporção de elétricos e híbridos na frota?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota em elétricos e híbridos (${formatarNumero(lider.eletrificados)} veículos registrados).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de elétricos e híbridos por estado?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Somamos as categorias elétricas e híbridas oficiais — as mesmas do ranking interativo (gasolina/elétrico, elétrico fonte externa/interna, híbrido, híbrido plug-in, etanol/elétrico, etc.). Diesel/elétrico fica no grupo diesel e não entra. A proporção (%) é elétricos e híbridos divididos pelo total de combustível da própria UF × 100. A ordenação usa essa %, não a quantidade absoluta.`,
      },
      {
        pergunta: "A tabela mostra quantidade ou proporção na frota?",
        resposta:
          "As duas: a coluna começa pela proporção (%) — critério de ordenação — e em seguida a quantidade absoluta de elétricos e híbridos na frota da UF segundo os mesmos dados oficiais de combustíveis.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela proporção de elétricos e híbridos na frota segundo os dados oficiais de combustíveis da SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de proporção de elétricos por estado?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de elétricos por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoEletricos = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../estados-veiculos-eletricos/",
        rotulo: "Estados com maior participação de elétricos",
      },
      {
        href: "../cidades-proporcao-eletricos/",
        rotulo: "Cidades: proporção de elétricos e híbridos",
      },
      {
        href: "../cidades-veiculos-eletricos/",
        rotulo: "Cidades com maior participação de elétricos",
      },
      {
        href: "../estados-proporcao-diesel/",
        rotulo: "Estados: proporção de veículos a diesel",
      },
      {
        href: "../estados-proporcao-flex/",
        rotulo: "Estados: proporção de veículos flex",
      },
      {
        href: "../estados-proporcao-gasolina/",
        rotulo: "Estados: proporção de veículos a gasolina",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-eletricos") &&
          !l.href.includes("estados-veiculos-eletricos") &&
          !l.href.includes("cidades-proporcao-eletricos") &&
          !l.href.includes("cidades-veiculos-eletricos") &&
          !l.href.includes("estados-proporcao-diesel") &&
          !l.href.includes("estados-proporcao-flex") &&
          !l.href.includes("estados-proporcao-gasolina"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.eletrificados ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "% elétricos e híbridos",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=eletricos",
          rotulo:
            "Abrir ranking interativo de proporção de elétricos por estado →",
        },
      ],
      destaquesTitulo: "Estados por proporção de elétricos e híbridos na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Estados: proporção de elétricos",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoEletricos,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=eletricos",
            rotulo: "Painel de estados (proporção de elétricos)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosProporcaoEletricos,
      ),
      faq,
      datasetNome: `Estados com maior proporção de veículos elétricos e híbridos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-eletricos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-diesel/ ———
  {
    const lista = rankingEstadosProporcaoDiesel;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Estados com maior proporção de veículos a diesel no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela proporção (%) de veículos a diesel na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN. Contamos só a categoria oficial Diesel (slug diesel / DIESEL) e dividimos pelo total de combustível da própria UF — misturas como diesel/elétrico e diesel/GNV ficam de fora, no mesmo critério do cartão de Destaques e do grupo Diesel do comparador.`;
    const descricao = lider
      ? `Estados com maior proporção de veículos a diesel (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de veículos a diesel no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-diesel/`;
    const titulo =
      "Estados com maior proporção de veículos a diesel no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const diesel = Number(e.diesel) || 0;
      const total = Number(e.totalCombustivel) || 0;
      const pctFmt = formatarParticipacao(Number(e.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: diesel,
        quantidade: `${pctFmt}% · ${formatarNumero(diesel)} a diesel · ${formatarNumero(total)} frota`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior proporção de veículos a diesel no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota a diesel (${formatarNumero(lider.diesel)} veículos na categoria Diesel em ${formatarNumero(lider.totalCombustivel)} registros de combustível).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de veículos a diesel por estado?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Contamos só a categoria oficial Diesel (slug diesel, bruto DIESEL) — a mesma do cartão “Mais veículos a diesel (%)” em Destaques. Misturas diesel/elétrico, diesel/GNV e diesel/gás natural não entram no numerador. A proporção (%) é diesel dividido pelo total de combustível da própria UF × 100. A ordenação usa essa %, não a quantidade absoluta.`,
      },
      {
        pergunta:
          "O ranking inclui híbridos diesel/elétrico ou diesel com GNV?",
        resposta:
          "Não. Só a categoria Diesel pura. Diesel/elétrico, diesel/GNV e diesel/gás natural ficam de fora — e o ranking de elétricos também não soma diesel/elétrico no grupo elétrico.",
      },
      {
        pergunta: "A tabela mostra quantidade ou proporção na frota?",
        resposta:
          "As três: a coluna começa pela proporção (%) — critério de ordenação — depois a quantidade absoluta a diesel e a frota total de combustível da UF segundo os mesmos dados oficiais.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela proporção de veículos a diesel na frota segundo os dados oficiais de combustíveis da SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de proporção de diesel por estado?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de diesel por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoDiesel = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../cidades-proporcao-diesel/",
        rotulo: "Cidades: proporção de veículos a diesel",
      },
      {
        href: "../estados-proporcao-eletricos/",
        rotulo: "Estados: proporção de elétricos e híbridos",
      },
      {
        href: "../estados-proporcao-flex/",
        rotulo: "Estados: proporção de veículos flex",
      },
      {
        href: "../estados-proporcao-gasolina/",
        rotulo: "Estados: proporção de veículos a gasolina",
      },
      {
        href: "../cidades-proporcao-flex/",
        rotulo: "Cidades: proporção de veículos flex",
      },
      {
        href: "../cidades-proporcao-gasolina/",
        rotulo: "Cidades: proporção de veículos a gasolina",
      },
      {
        href: "../estados-proporcao-caminhoes/",
        rotulo: "Estados: proporção de caminhões na frota",
      },
      {
        href: "../estados-mais-caminhoes/",
        rotulo: "Estados com mais caminhões",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-diesel") &&
          !l.href.includes("cidades-proporcao-diesel") &&
          !l.href.includes("estados-proporcao-eletricos") &&
          !l.href.includes("estados-proporcao-flex") &&
          !l.href.includes("estados-proporcao-gasolina") &&
          !l.href.includes("cidades-proporcao-flex") &&
          !l.href.includes("cidades-proporcao-gasolina") &&
          !l.href.includes("estados-proporcao-caminhoes") &&
          !l.href.includes("estados-mais-caminhoes"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.diesel ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% a diesel")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=diesel-pct",
          rotulo:
            "Abrir ranking interativo de proporção de diesel por estado →",
        },
      ],
      destaquesTitulo: "Estados por proporção de veículos a diesel na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Estados: proporção de diesel",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoDiesel,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=diesel-pct",
            rotulo: "Painel de estados (proporção de diesel)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosProporcaoDiesel,
      ),
      faq,
      datasetNome: `Estados com maior proporção de veículos a diesel no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-diesel/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-flex/ ———
  {
    const lista = rankingEstadosProporcaoFlex;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Estados com maior proporção de carros flex no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela proporção (%) de veículos flex na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN. Contamos só a categoria oficial Álcool / Gasolina (flex) (slug alcool-gasolina / ALCOOL/GASOLINA) e dividimos pelo total de combustível da própria UF — misturas como flex + GNV e híbrido flex ficam de fora, no mesmo critério do cartão de Destaques e do grupo Flex do comparador. Ranking dos estados com mais veículos flex em participação relativa.`;
    const descricao = lider
      ? `Estados com maior proporção de carros flex no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de carros flex no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-flex/`;
    const titulo =
      "Estados com maior proporção de carros flex no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const flex = Number(e.flex) || 0;
      const total = Number(e.totalCombustivel) || 0;
      const pctFmt = formatarParticipacao(Number(e.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: flex,
        quantidade: `${pctFmt}% · ${formatarNumero(flex)} flex · ${formatarNumero(total)} frota`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem a maior proporção de carros flex no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota flex (${formatarNumero(lider.flex)} veículos na categoria Álcool / Gasolina (flex) em ${formatarNumero(lider.totalCombustivel)} registros de combustível).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de veículos flex por estado?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Contamos só a categoria oficial Álcool / Gasolina (flex) (slug alcool-gasolina, bruto ALCOOL/GASOLINA) — a mesma do cartão “Mais veículos flex (%)” em Destaques. Misturas flex + GNV (gasolina-alcool-gas-natural) e híbrido flex (gasolina-alcool-eletrico) não entram no numerador. A proporção (%) é flex dividido pelo total de combustível da própria UF × 100. A ordenação usa essa %, não a quantidade absoluta — assim o ranking mostra os estados com mais veículos flex em participação relativa.`,
      },
      {
        pergunta: "O ranking inclui flex + GNV ou híbridos flex?",
        resposta:
          "Não. Só a categoria Álcool / Gasolina (flex) pura (slug alcool-gasolina). Flex + GNV e híbrido flex ficam de fora — no mesmo critério do cartão de Destaques e do grupo Flex do comparador.",
      },
      {
        pergunta: "A tabela mostra quantidade ou proporção na frota?",
        resposta:
          "As três: a coluna começa pela proporção (%) — critério de ordenação — depois a quantidade absoluta de veículos flex e a frota total de combustível da UF segundo os mesmos dados oficiais.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela proporção de veículos flex na frota segundo os dados oficiais de combustíveis da SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de proporção de flex por estado?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de flex por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoFlex = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../cidades-proporcao-flex/",
        rotulo: "Cidades: proporção de veículos flex",
      },
      {
        href: "../estados-proporcao-diesel/",
        rotulo: "Estados: proporção de veículos a diesel",
      },
      {
        href: "../estados-proporcao-gasolina/",
        rotulo: "Estados: proporção de veículos a gasolina",
      },
      {
        href: "../estados-proporcao-eletricos/",
        rotulo: "Estados: proporção de elétricos e híbridos",
      },
      {
        href: "../cidades-proporcao-diesel/",
        rotulo: "Cidades: proporção de veículos a diesel",
      },
      {
        href: "../cidades-proporcao-gasolina/",
        rotulo: "Cidades: proporção de veículos a gasolina",
      },
      {
        href: "../cidades-proporcao-eletricos/",
        rotulo: "Cidades: proporção de elétricos e híbridos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-flex") &&
          !l.href.includes("cidades-proporcao-flex") &&
          !l.href.includes("estados-proporcao-diesel") &&
          !l.href.includes("estados-proporcao-gasolina") &&
          !l.href.includes("cidades-proporcao-diesel") &&
          !l.href.includes("cidades-proporcao-gasolina") &&
          !l.href.includes("estados-proporcao-eletricos") &&
          !l.href.includes("cidades-proporcao-eletricos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.flex ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% flex")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=flex-pct",
          rotulo: "Abrir ranking interativo de proporção de flex por estado →",
        },
      ],
      destaquesTitulo: "Estados por proporção de veículos flex na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Estados: proporção de flex",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoFlex,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=flex-pct",
            rotulo: "Painel de estados (proporção de flex)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosProporcaoFlex,
      ),
      faq,
      datasetNome: `Estados com maior proporção de carros flex no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-flex/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-proporcao-gasolina/ ———
  {
    const lista = rankingEstadosProporcaoGasolina;
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Estados com maior proporção de veículos a gasolina no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pela proporção (%) de veículos a gasolina na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN. Contamos só a categoria oficial Gasolina (slug gasolina / GASOLINA) e dividimos pelo total de combustível da própria UF — flex (álcool/gasolina) e misturas como gasolina + GNV e híbridos ficam de fora, no mesmo critério do cartão de Destaques e do grupo Gasolina do comparador. Ranking dos estados com mais veículos a gasolina em participação relativa.`;
    const descricao = lider
      ? `Estados com maior proporção de veículos a gasolina no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Estados com maior proporção de veículos a gasolina no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-proporcao-gasolina/`;
    const titulo =
      "Estados com maior proporção de veículos a gasolina no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const gasolina = Number(e.gasolina) || 0;
      const total = Number(e.totalCombustivel) || 0;
      const pctFmt = formatarParticipacao(Number(e.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: gasolina,
        quantidade: `${pctFmt}% · ${formatarNumero(gasolina)} a gasolina · ${formatarNumero(total)} frota`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual estado tem a maior proporção de veículos a gasolina no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota a gasolina (${formatarNumero(lider.gasolina)} veículos na categoria Gasolina em ${formatarNumero(lider.totalCombustivel)} registros de combustível).`
          : "Consulte o ranking de estados do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de veículos a gasolina por estado?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Contamos só a categoria oficial Gasolina (slug gasolina, bruto GASOLINA) — a mesma do cartão “Mais veículos a gasolina (%)” em Destaques. Flex (alcool-gasolina), gasolina + GNV (gasolina-gas-natural-veicular / gasolina-alcool-gas-natural) e híbridos (gasolina-eletrico / gasolina-alcool-eletrico) não entram no numerador. A proporção (%) é gasolina dividido pelo total de combustível da própria UF × 100. A ordenação usa essa %, não a quantidade absoluta — assim o ranking mostra os estados com mais veículos a gasolina em participação relativa.`,
      },
      {
        pergunta:
          "O ranking inclui flex (álcool/gasolina) ou misturas com GNV e híbridos?",
        resposta:
          "Não. Só a categoria Gasolina pura (slug gasolina). Flex (alcool-gasolina), gasolina + GNV e híbridos gasolina/elétrico ficam de fora — no mesmo critério do cartão de Destaques e do grupo Gasolina do comparador.",
      },
      {
        pergunta: "A tabela mostra quantidade ou proporção na frota?",
        resposta:
          "As três: a coluna começa pela proporção (%) — critério de ordenação — depois a quantidade absoluta de veículos a gasolina e a frota total de combustível da UF segundo os mesmos dados oficiais.",
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela proporção de veículos a gasolina na frota segundo os dados oficiais de combustíveis da SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de proporção de gasolina por estado?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de gasolina por estado.",
      },
    ];
    const linksOutrosRankEstadosProporcaoGasolina = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../cidades-proporcao-gasolina/",
        rotulo: "Cidades: proporção de veículos a gasolina",
      },
      {
        href: "../estados-proporcao-flex/",
        rotulo: "Estados: proporção de veículos flex",
      },
      {
        href: "../estados-proporcao-diesel/",
        rotulo: "Estados: proporção de veículos a diesel",
      },
      {
        href: "../estados-proporcao-eletricos/",
        rotulo: "Estados: proporção de elétricos e híbridos",
      },
      {
        href: "../cidades-proporcao-flex/",
        rotulo: "Cidades: proporção de veículos flex",
      },
      {
        href: "../cidades-proporcao-diesel/",
        rotulo: "Cidades: proporção de veículos a diesel",
      },
      {
        href: "../cidades-proporcao-eletricos/",
        rotulo: "Cidades: proporção de elétricos e híbridos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-proporcao-gasolina") &&
          !l.href.includes("cidades-proporcao-gasolina") &&
          !l.href.includes("estados-proporcao-flex") &&
          !l.href.includes("estados-proporcao-diesel") &&
          !l.href.includes("cidades-proporcao-flex") &&
          !l.href.includes("cidades-proporcao-diesel") &&
          !l.href.includes("estados-proporcao-eletricos") &&
          !l.href.includes("cidades-proporcao-eletricos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.gasolina ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% a gasolina")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=gasolina-pct",
          rotulo:
            "Abrir ranking interativo de proporção de gasolina por estado →",
        },
      ],
      destaquesTitulo: "Estados por proporção de veículos a gasolina na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Estados: proporção de gasolina",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosProporcaoGasolina,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=gasolina-pct",
            rotulo: "Painel de estados (proporção de gasolina)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosProporcaoGasolina,
      ),
      faq,
      datasetNome: `Estados com maior proporção de veículos a gasolina no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-proporcao-gasolina/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-gasolina/ ———
  {
    // Top 50 entra em codigosRankingCidades → páginas `/cidade/<slug>/`.
    // Fallback `#/municipio/<cod>/combustivel` só se o slug/página faltar.
    const minFrotaFmt = formatarNumero(MIN_VEICULOS_PROPORCAO_GASOLINA_CIDADES);
    const lista = rankingCidadesProporcaoGasolina.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}/combustivel`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Cidades com maior proporção de veículos a gasolina no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com pelo menos ${minFrotaFmt} veículos ordenados pela proporção (%) de veículos a gasolina na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN — o ranking das cidades com mais veículos a gasolina em participação relativa. Contamos só a categoria oficial Gasolina (slug gasolina / GASOLINA) e dividimos pelo total de combustível do próprio município — flex (álcool/gasolina) e misturas como gasolina + GNV e híbridos ficam de fora, no mesmo critério do ranking de estados e do cartão de Destaques. O corte de ${minFrotaFmt} veículos evita que bases minúsculas distorçam o percentual nacional.`;
    const descricao = lider
      ? `Cidades com maior proporção de veículos a gasolina no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de veículos a gasolina no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-gasolina/`;
    const titulo =
      "Cidades com maior proporção de veículos a gasolina no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const gasolina = Number(c.gasolina) || 0;
      const total = Number(c.totalCombustivel) || 0;
      const pctFmt = formatarParticipacao(Number(c.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: gasolina,
        quantidade: `${pctFmt}% · ${formatarNumero(gasolina)} a gasolina · ${formatarNumero(total)} frota`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior proporção de veículos a gasolina no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), entre os municípios com pelo menos ${minFrotaFmt} veículos, ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota a gasolina (${formatarNumero(lider.gasolina)} veículos na categoria Gasolina em ${formatarNumero(lider.totalCombustivel)} registros de combustível).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de veículos a gasolina por município?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Contamos só a categoria oficial Gasolina (slug gasolina, bruto GASOLINA) — a mesma do ranking de estados e do cartão “Mais veículos a gasolina (%)” em Destaques. Flex (alcool-gasolina), gasolina + GNV (gasolina-gas-natural-veicular / gasolina-alcool-gas-natural) e híbridos (gasolina-eletrico / gasolina-alcool-eletrico) não entram no numerador. A proporção (%) é gasolina dividido pelo total de combustível do próprio município × 100. A ordenação usa essa %, não a quantidade absoluta — assim o ranking mostra as cidades com mais veículos a gasolina em participação relativa.`,
      },
      {
        pergunta: `Por que só entram cidades com pelo menos ${minFrotaFmt} veículos?`,
        resposta: `É o mesmo corte de frota mínima dos rankings de proporção de diesel, flex e de idade da frota: municípios com poucas unidades podem ter percentuais atípicos e distorcer a lista nacional. Com pelo menos ${minFrotaFmt} veículos na planilha de combustível, a ordenação reflete melhor as cidades com frota relevante — as cidades com mais veículos a gasolina em participação relativa entre bases comparáveis.`,
      },
      {
        pergunta:
          "O ranking inclui flex (álcool/gasolina) ou misturas com GNV e híbridos?",
        resposta:
          "Não. Só a categoria Gasolina pura (slug gasolina). Flex (alcool-gasolina), gasolina + GNV e híbridos gasolina/elétrico ficam de fora — no mesmo critério do ranking de estados, do cartão de Destaques e do grupo Gasolina do comparador.",
      },
      {
        pergunta: "A tabela mostra quantidade ou proporção na frota?",
        resposta:
          "As três: a coluna começa pela proporção (%) — critério de ordenação — depois a quantidade absoluta de veículos a gasolina e a frota total de combustível do município segundo os mesmos dados oficiais.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de proporção de gasolina por município?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de gasolina por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoGasolina = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../estados-proporcao-gasolina/",
        rotulo: "Estados: proporção de veículos a gasolina",
      },
      {
        href: "../cidades-proporcao-flex/",
        rotulo: "Cidades: proporção de veículos flex",
      },
      {
        href: "../cidades-proporcao-diesel/",
        rotulo: "Cidades: proporção de veículos a diesel",
      },
      {
        href: "../cidades-proporcao-eletricos/",
        rotulo: "Cidades: proporção de elétricos e híbridos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-gasolina") &&
          !l.href.includes("estados-proporcao-gasolina") &&
          !l.href.includes("cidades-proporcao-flex") &&
          !l.href.includes("cidades-proporcao-diesel") &&
          !l.href.includes("cidades-proporcao-eletricos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.gasolina ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% a gasolina")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?indicador=gasolina-pct",
          rotulo:
            "Abrir ranking interativo de proporção de gasolina por município →",
        },
      ],
      destaquesTitulo:
        "Top municípios por proporção de veículos a gasolina na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Cidades: proporção de gasolina",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoGasolina,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=gasolina-pct",
            rotulo: "Painel de municípios (proporção de gasolina)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesProporcaoGasolina,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de veículos a gasolina no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-gasolina/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-flex/ ———
  {
    // Top 50 entra em codigosRankingCidades → páginas `/cidade/<slug>/`.
    // Fallback `#/municipio/<cod>/combustivel` só se o slug/página faltar.
    const minFrotaFmt = formatarNumero(MIN_VEICULOS_PROPORCAO_FLEX_CIDADES);
    const lista = rankingCidadesProporcaoFlex.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}/combustivel`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Cidades com maior proporção de carros flex no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com pelo menos ${minFrotaFmt} veículos ordenados pela proporção (%) de veículos flex na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN — o ranking das cidades com mais veículos flex em participação relativa. Contamos só a categoria oficial Álcool / Gasolina (flex) (slug alcool-gasolina / ALCOOL/GASOLINA) e dividimos pelo total de combustível do próprio município — misturas como flex + GNV e híbrido flex ficam de fora, no mesmo critério do ranking de estados e do cartão de Destaques. O corte de ${minFrotaFmt} veículos evita que bases minúsculas distorçam o percentual nacional.`;
    const descricao = lider
      ? `Cidades com maior proporção de carros flex no Brasil (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de carros flex no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-flex/`;
    const titulo =
      "Cidades com maior proporção de carros flex no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const flex = Number(c.flex) || 0;
      const total = Number(c.totalCombustivel) || 0;
      const pctFmt = formatarParticipacao(Number(c.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: flex,
        quantidade: `${pctFmt}% · ${formatarNumero(flex)} flex · ${formatarNumero(total)} frota`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta: "Qual cidade tem a maior proporção de carros flex no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), entre os municípios com pelo menos ${minFrotaFmt} veículos, ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota flex (${formatarNumero(lider.flex)} veículos na categoria Álcool / Gasolina (flex) em ${formatarNumero(lider.totalCombustivel)} registros de combustível).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de veículos flex por município?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Contamos só a categoria oficial Álcool / Gasolina (flex) (slug alcool-gasolina, bruto ALCOOL/GASOLINA) — a mesma do ranking de estados e do cartão “Mais veículos flex (%)” em Destaques. Misturas flex + GNV (gasolina-alcool-gas-natural) e híbrido flex (gasolina-alcool-eletrico) não entram no numerador. A proporção (%) é flex dividido pelo total de combustível do próprio município × 100. A ordenação usa essa %, não a quantidade absoluta — assim o ranking mostra as cidades com mais veículos flex em participação relativa.`,
      },
      {
        pergunta: `Por que só entram cidades com pelo menos ${minFrotaFmt} veículos?`,
        resposta: `É o mesmo corte de frota mínima dos rankings de proporção de diesel e de idade da frota: municípios com poucas unidades podem ter percentuais atípicos e distorcer a lista nacional. Com pelo menos ${minFrotaFmt} veículos na planilha de combustível, a ordenação reflete melhor as cidades com frota relevante — as cidades com mais veículos flex em participação relativa entre bases comparáveis.`,
      },
      {
        pergunta: "O ranking inclui flex + GNV ou híbridos flex?",
        resposta:
          "Não. Só a categoria Álcool / Gasolina (flex) pura (slug alcool-gasolina). Flex + GNV e híbrido flex ficam de fora — no mesmo critério do ranking de estados, do cartão de Destaques e do grupo Flex do comparador.",
      },
      {
        pergunta: "A tabela mostra quantidade ou proporção na frota?",
        resposta:
          "As três: a coluna começa pela proporção (%) — critério de ordenação — depois a quantidade absoluta de veículos flex e a frota total de combustível do município segundo os mesmos dados oficiais.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de proporção de flex por município?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de flex por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoFlex = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../estados-proporcao-flex/",
        rotulo: "Estados: proporção de veículos flex",
      },
      {
        href: "../estados-proporcao-gasolina/",
        rotulo: "Estados: proporção de veículos a gasolina",
      },
      {
        href: "../cidades-proporcao-gasolina/",
        rotulo: "Cidades: proporção de veículos a gasolina",
      },
      {
        href: "../cidades-proporcao-diesel/",
        rotulo: "Cidades: proporção de veículos a diesel",
      },
      {
        href: "../cidades-proporcao-eletricos/",
        rotulo: "Cidades: proporção de elétricos e híbridos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-flex") &&
          !l.href.includes("estados-proporcao-flex") &&
          !l.href.includes("estados-proporcao-gasolina") &&
          !l.href.includes("cidades-proporcao-gasolina") &&
          !l.href.includes("cidades-proporcao-diesel") &&
          !l.href.includes("cidades-proporcao-eletricos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.flex ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% flex")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?indicador=flex-pct",
          rotulo:
            "Abrir ranking interativo de proporção de flex por município →",
        },
      ],
      destaquesTitulo: "Top municípios por proporção de veículos flex na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Cidades: proporção de flex",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoFlex,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=flex-pct",
            rotulo: "Painel de municípios (proporção de flex)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesProporcaoFlex,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de carros flex no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-flex/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-diesel/ ———
  {
    // Top 50 entra em codigosRankingCidades → páginas `/cidade/<slug>/`.
    // Fallback `#/municipio/<cod>/combustivel` só se o slug/página faltar.
    const minFrotaFmt = formatarNumero(MIN_VEICULOS_PROPORCAO_DIESEL_CIDADES);
    const lista = rankingCidadesProporcaoDiesel.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}/combustivel`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 = "Cidades com maior proporção de veículos a diesel no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com pelo menos ${minFrotaFmt} veículos ordenados pela proporção (%) de veículos a diesel na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN — o ranking das cidades com mais carros a diesel em participação relativa. Contamos só a categoria oficial Diesel (slug diesel / DIESEL) e dividimos pelo total de combustível do próprio município — misturas como diesel/elétrico e diesel/GNV ficam de fora, no mesmo critério do ranking de estados e do cartão de Destaques. O corte de ${minFrotaFmt} veículos evita que bases minúsculas distorçam o percentual nacional.`;
    const descricao = lider
      ? `Cidades com maior proporção de veículos a diesel (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de veículos a diesel no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-diesel/`;
    const titulo =
      "Cidades com maior proporção de veículos a diesel no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const diesel = Number(c.diesel) || 0;
      const total = Number(c.totalCombustivel) || 0;
      const pctFmt = formatarParticipacao(Number(c.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: diesel,
        quantidade: `${pctFmt}% · ${formatarNumero(diesel)} a diesel · ${formatarNumero(total)} frota`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior proporção de veículos a diesel no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), entre os municípios com pelo menos ${minFrotaFmt} veículos, ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota a diesel (${formatarNumero(lider.diesel)} veículos na categoria Diesel em ${formatarNumero(lider.totalCombustivel)} registros de combustível).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de veículos a diesel por município?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Contamos só a categoria oficial Diesel (slug diesel, bruto DIESEL) — a mesma do ranking de estados e do cartão “Mais veículos a diesel (%)” em Destaques. Misturas diesel/elétrico, diesel/GNV e diesel/gás natural não entram no numerador. A proporção (%) é diesel dividido pelo total de combustível do próprio município × 100. A ordenação usa essa %, não a quantidade absoluta.`,
      },
      {
        pergunta: `Por que só entram cidades com pelo menos ${minFrotaFmt} veículos?`,
        resposta: `É o mesmo corte de frota mínima dos rankings de idade da frota: municípios com poucas unidades podem ter percentuais atípicos e distorcer a lista nacional. Com pelo menos ${minFrotaFmt} veículos na planilha de combustível, a ordenação reflete melhor as cidades com frota relevante — as cidades com mais carros a diesel em participação relativa entre bases comparáveis.`,
      },
      {
        pergunta:
          "O ranking inclui híbridos diesel/elétrico ou diesel com GNV?",
        resposta:
          "Não. Só a categoria Diesel pura. Diesel/elétrico, diesel/GNV e diesel/gás natural ficam de fora — e o ranking de elétricos também não soma diesel/elétrico no grupo elétrico.",
      },
      {
        pergunta: "A tabela mostra quantidade ou proporção na frota?",
        resposta:
          "As três: a coluna começa pela proporção (%) — critério de ordenação — depois a quantidade absoluta a diesel e a frota total de combustível do município segundo os mesmos dados oficiais.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de proporção de diesel por município?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de diesel por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoDiesel = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../estados-proporcao-diesel/",
        rotulo: "Estados: proporção de veículos a diesel",
      },
      {
        href: "../cidades-proporcao-flex/",
        rotulo: "Cidades: proporção de veículos flex",
      },
      {
        href: "../cidades-proporcao-gasolina/",
        rotulo: "Cidades: proporção de veículos a gasolina",
      },
      {
        href: "../cidades-proporcao-eletricos/",
        rotulo: "Cidades: proporção de elétricos e híbridos",
      },
      {
        href: "../cidades-proporcao-caminhoes/",
        rotulo: "Cidades: proporção de caminhões na frota",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-diesel") &&
          !l.href.includes("estados-proporcao-diesel") &&
          !l.href.includes("cidades-proporcao-flex") &&
          !l.href.includes("cidades-proporcao-gasolina") &&
          !l.href.includes("cidades-proporcao-eletricos") &&
          !l.href.includes("cidades-proporcao-caminhoes"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.diesel ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, lider.uf, "% a diesel")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?indicador=diesel-pct",
          rotulo:
            "Abrir ranking interativo de proporção de diesel por município →",
        },
      ],
      destaquesTitulo:
        "Top municípios por proporção de veículos a diesel na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Cidades: proporção de diesel",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoDiesel,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=diesel-pct",
            rotulo: "Painel de municípios (proporção de diesel)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesProporcaoDiesel,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de veículos a diesel no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-diesel/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-proporcao-eletricos/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 de proporção
    // concentra municípios fora do top de frota; a tabela usa
    // `#/municipio/<cod>/combustivel` quando não há página estática (igual ao
    // fallback de cidades-veiculos-eletricos / proporção de motos).
    // Mesmo critério de frota mínima de cidades-proporcao-motos e
    // cidades-proporcao-caminhoes: só entram municípios com total de
    // combustível > 0 (já aplicado em topMunicipiosPorVeiculosEletricos
    // via eletrificados > 0 e denominador totalCombustivel).
    const lista = rankingCidadesEletricos.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}/combustivel`,
      };
    });
    const lider = lista[0];
    const liderPctFmt = lider
      ? formatarParticipacao(lider.participacaoPct)
      : "";
    const h1 =
      "Cidades com maior proporção de veículos elétricos e híbridos no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios ordenados pela proporção (%) de veículos elétricos e híbridos na frota em ${competenciaRotulo}, com base nos dados oficiais de combustíveis da SENATRAN. Somamos as categorias elétricas e híbridas oficiais e dividimos pelo total de combustível do próprio município — o mesmo critério do ranking interativo (diesel/elétrico fica fora deste grupo). Só entram municípios com frota de combustível registrada maior que zero — o mesmo mínimo dos rankings de proporção de motos e de caminhões —, para que bases vazias não distorçam o percentual. Municípios muito pequenos ainda podem aparecer com percentuais altos sobre poucas unidades.`;
    const descricao = lider
      ? `Cidades com maior proporção de elétricos e híbridos (${competenciaRotulo}): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}%.`
      : `Cidades com maior proporção de veículos elétricos e híbridos no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-proporcao-eletricos/`;
    const titulo =
      "Cidades com maior proporção de veículos elétricos e híbridos no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const eletrificados = Number(c.eletrificados) || 0;
      const pctFmt = formatarParticipacao(Number(c.participacaoPct) || 0);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: eletrificados,
        quantidade: `${pctFmt}% · ${formatarNumero(eletrificados)} ${rotuloEletricosHibridos(eletrificados)}`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta:
          "Qual cidade tem a maior proporção de elétricos e híbridos na frota?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de combustíveis), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}% da frota em elétricos e híbridos (${formatarNumero(lider.eletrificados)} veículos registrados).`
          : "Consulte o ranking de municípios do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula a proporção de elétricos e híbridos por município?",
        resposta: `Os números vêm dos dados oficiais de combustíveis da SENATRAN, competência ${competenciaRotulo}. Somamos as categorias elétricas e híbridas oficiais — as mesmas do ranking interativo (gasolina/elétrico, elétrico fonte externa/interna, híbrido, híbrido plug-in, etanol/elétrico, etc.). Diesel/elétrico fica no grupo diesel e não entra. A proporção (%) é elétricos e híbridos divididos pelo total de combustível do próprio município × 100. A ordenação usa essa %, não a quantidade absoluta.`,
      },
      {
        pergunta:
          "Por que só entram municípios com frota de combustível registrada?",
        resposta:
          "É o mesmo critério dos rankings de proporção de motos e de caminhões: sem frota no denominador não dá para calcular um percentual. Municípios sem registro de combustível na SENATRAN ficam de fora. Ainda assim, cidades com poucas unidades podem ter percentuais altos — o painel interativo permite filtrar por população e UF.",
      },
      {
        pergunta:
          "Por que municípios pequenos podem liderar o ranking de proporção de elétricos?",
        resposta:
          "A proporção é percentual sobre a frota de combustível do próprio município. Bases menores podem concentrar elétricos e híbridos e gerar percentuais altos. No painel interativo é possível filtrar por população e UF.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de proporção de elétricos por município?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de proporção de elétricos por município.",
      },
    ];
    const linksOutrosRankCidadesProporcaoEletricos = [
      { href: "../", rotulo: "Hub de rankings" },
      { href: "../../brasil/combustivel/", rotulo: "Frota por combustível" },
      {
        href: "../estados-proporcao-eletricos/",
        rotulo: "Estados: proporção de elétricos e híbridos",
      },
      {
        href: "../cidades-veiculos-eletricos/",
        rotulo: "Cidades com maior participação de elétricos",
      },
      {
        href: "../cidades-proporcao-flex/",
        rotulo: "Cidades: proporção de veículos flex",
      },
      {
        href: "../cidades-proporcao-diesel/",
        rotulo: "Cidades: proporção de veículos a diesel",
      },
      {
        href: "../cidades-proporcao-gasolina/",
        rotulo: "Cidades: proporção de veículos a gasolina",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-proporcao-eletricos") &&
          !l.href.includes("estados-proporcao-eletricos") &&
          !l.href.includes("cidades-veiculos-eletricos") &&
          !l.href.includes("cidades-proporcao-flex") &&
          !l.href.includes("cidades-proporcao-diesel") &&
          !l.href.includes("cidades-proporcao-gasolina"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.eletrificados ?? 0,
      valorNumeroTexto: liderPctFmt ? `${liderPctFmt}%` : undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "% elétricos e híbridos",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?indicador=eletricos",
          rotulo:
            "Abrir ranking interativo de proporção de elétricos por município →",
        },
      ],
      destaquesTitulo:
        "Top municípios por proporção de elétricos e híbridos na frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Cidades: proporção de elétricos",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesProporcaoEletricos,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/combustivel/", rotulo: "Combustível" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=eletricos",
            rotulo: "Painel de municípios (proporção de elétricos)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesProporcaoEletricos,
      ),
      faq,
      datasetNome: `Cidades com maior proporção de veículos elétricos e híbridos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-proporcao-eletricos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-crescimento-frota/ ———
  {
    const lista = rankingCidadesCrescimento.map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}/historico`,
      };
    });
    const lider = lista[0];
    const mesIniGlobal = String(mesesHistoricoCrescimento[0] ?? "");
    const mesFimGlobal = String(
      mesesHistoricoCrescimento[mesesHistoricoCrescimento.length - 1] ?? "",
    );
    const rotuloIniGlobal = rotuloMes(mesIniGlobal);
    const rotuloFimGlobal = rotuloMes(mesFimGlobal);
    const periodoRotulo = `${rotuloIniGlobal} a ${rotuloFimGlobal}`;
    const h1 = "Cidades onde a frota de veículos mais cresceu no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios ordenados pelo crescimento percentual da frota total na série histórica SENATRAN (${periodoRotulo}). Variação = (frota no último mês da série − frota no primeiro mês da série) ÷ frota inicial × 100 — a mesma lógica do ranking interativo. Municípios muito pequenos podem apresentar variações percentuais altas sobre bases iniciais menores. Os números vêm apenas dos registros oficiais da SENATRAN.`;
    const liderPctFmt = lider
      ? formatarCrescimentoPct(lider.crescimentoPct)
      : "";
    const descricao = lider
      ? `Cidades onde a frota mais cresceu no Brasil (${periodoRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}.`
      : `Cidades onde a frota de veículos mais cresceu no Brasil (${periodoRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-crescimento-frota/`;
    const titulo =
      "Cidades onde a frota de veículos mais cresceu no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const pctFmt = formatarCrescimentoPct(c.crescimentoPct);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: c.frotaAtual,
        quantidade: `${pctFmt} · ${formatarNumero(c.frotaInicial)} (${c.rotuloInicial}) → ${formatarNumero(c.frotaAtual)} (${c.rotuloAtual})`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta: "Qual cidade teve o maior crescimento da frota no Brasil?",
        resposta: lider
          ? `Segundo a série histórica SENATRAN (${periodoRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}: de ${formatarNumero(lider.frotaInicial)} veículos em ${lider.rotuloInicial} para ${formatarNumero(lider.frotaAtual)} em ${lider.rotuloAtual}.`
          : "Consulte o ranking de crescimento por município do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula o crescimento da frota por município?",
        resposta: `Usamos a série histórica oficial da frota total por município publicada pela SENATRAN (${periodoRotulo}). O percentual é o mesmo do ranking interativo: (último valor da série − primeiro valor da série) ÷ primeiro valor × 100, após desfazer a codificação em diferenças (valores nulos = município que ainda não existia). Não interpolamos meses: usamos apenas a série oficial da SENATRAN.`,
      },
      {
        pergunta: "Qual o período da série histórica usado neste ranking?",
        resposta: `O período cobre os recortes publicados pela SENATRAN na série histórica do Quantos Carros: de ${rotuloIniGlobal} a ${rotuloFimGlobal}. Só entram municípios com frota inicial válida e positiva no primeiro mês da série.`,
      },
      {
        pergunta:
          "Por que municípios pequenos podem liderar o ranking de crescimento?",
        resposta:
          "A variação é percentual sobre a frota do primeiro mês da série. Bases iniciais menores podem gerar percentuais altos mesmo com ganhos absolutos modestos. No painel interativo é possível filtrar por população.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de crescimento por município?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de crescimento por município.",
      },
    ];
    const linksOutrosRankCidadesCrescimento = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../brasil/historico/",
        rotulo: "Histórico / evolução da frota",
      },
      {
        href: "../estados-crescimento-frota/",
        rotulo: "Estados onde a frota mais cresceu",
      },
      { href: "../cidades-mais-carros/", rotulo: "Cidades com mais carros" },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-crescimento-frota") &&
          !l.href.includes("estados-crescimento-frota") &&
          !l.href.includes("cidades-mais-carros"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.frotaAtual ?? 0,
      valorNumeroTexto: liderPctFmt || undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "crescimento da frota",
          )
        : "Total de veículos",
      competenciaRotulo: periodoRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/municipios?indicador=crescimento",
          rotulo: "Abrir ranking interativo de crescimento por município →",
        },
      ],
      destaquesTitulo: `Top municípios por crescimento da frota (${periodoRotulo})`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Cidades onde a frota mais cresceu",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesCrescimento,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/historico/", rotulo: "Histórico" },
          {
            href: "../estados-crescimento-frota/",
            rotulo: "Estados (crescimento)",
          },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/municipios?indicador=crescimento",
            rotulo: "Painel de municípios (crescimento)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesCrescimento,
      ),
      faq,
      datasetNome: `Cidades onde a frota de veículos mais cresceu no Brasil (${periodoRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: `${mesIniGlobal}/${mesFimGlobal}`,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-crescimento-frota/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-crescimento-frota/ ———
  {
    const lista = rankingEstadosCrescimento;
    const lider = lista[0];
    const mesIniGlobal = String(mesesHistoricoCrescimento[0] ?? "");
    const mesFimGlobal = String(
      mesesHistoricoCrescimento[mesesHistoricoCrescimento.length - 1] ?? "",
    );
    const rotuloIniGlobal = rotuloMes(mesIniGlobal);
    const rotuloFimGlobal = rotuloMes(mesFimGlobal);
    const periodoRotulo = `${rotuloIniGlobal} a ${rotuloFimGlobal}`;
    const h1 = "Estados onde a frota de veículos mais cresceu no Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados pelo crescimento percentual da frota total na série histórica SENATRAN (${periodoRotulo}). Variação = (frota no último mês da série − frota no primeiro mês válido) ÷ frota inicial × 100 — a mesma lógica do ranking interativo. Os números vêm apenas dos registros oficiais da SENATRAN.`;
    const liderPctFmt = lider
      ? formatarCrescimentoPct(lider.crescimentoPct)
      : "";
    const descricao = lider
      ? `Estados onde a frota mais cresceu no Brasil (${periodoRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}.`
      : `Estados onde a frota de veículos mais cresceu no Brasil (${periodoRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-crescimento-frota/`;
    const titulo =
      "Estados onde a frota de veículos mais cresceu no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const pctFmt = formatarCrescimentoPct(e.crescimentoPct);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: e.frotaAtual,
        quantidade: `${pctFmt} · ${formatarNumero(e.frotaInicial)} (${e.rotuloInicial}) → ${formatarNumero(e.frotaAtual)} (${e.rotuloAtual})`,
        href: `../../estado/${e.uf.toLowerCase()}/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado teve o maior crescimento da frota no Brasil?",
        resposta: lider
          ? `Segundo a série histórica SENATRAN (${periodoRotulo}), ${lider.nome} (${lider.uf}) lidera com ${liderPctFmt}: de ${formatarNumero(lider.frotaInicial)} veículos em ${lider.rotuloInicial} para ${formatarNumero(lider.frotaAtual)} em ${lider.rotuloAtual}.`
          : "Consulte o ranking de crescimento por estado do Quantos Carros.",
      },
      {
        pergunta:
          "Como o Quantos Carros calcula o crescimento da frota por estado?",
        resposta: `Usamos a série histórica oficial da frota total por UF publicada pela SENATRAN (${periodoRotulo}). O percentual é o mesmo do ranking interativo: (último valor válido − primeiro valor válido) ÷ primeiro valor válido × 100. Não interpolamos meses: usamos apenas a série oficial da SENATRAN.`,
      },
      {
        pergunta: "Qual o período da série histórica usado neste ranking?",
        resposta: `O período cobre os recortes publicados pela SENATRAN na série histórica do Quantos Carros: de ${rotuloIniGlobal} a ${rotuloFimGlobal}. Cada estado usa o primeiro ponto válido da própria série até o último mês disponível.`,
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação por crescimento percentual da frota total SENATRAN.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de crescimento por estado?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de crescimento por estado.",
      },
    ];
    const linksOutrosRankEstadosCrescimento = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../brasil/historico/",
        rotulo: "Histórico / evolução da frota",
      },
      { href: "../estados-mais-carros/", rotulo: "Estados com mais carros" },
      {
        href: "../estados-veiculos-eletricos/",
        rotulo: "Estados com maior participação de elétricos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-crescimento-frota") &&
          !l.href.includes("estados-mais-carros") &&
          !l.href.includes("estados-veiculos-eletricos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.frotaAtual ?? 0,
      valorNumeroTexto: liderPctFmt || undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "crescimento da frota",
          )
        : "Total de veículos",
      competenciaRotulo: periodoRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=crescimento",
          rotulo: "Abrir ranking interativo de crescimento por estado →",
        },
      ],
      destaquesTitulo: `Estados por crescimento da frota (${periodoRotulo})`,
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Estados onde a frota mais cresceu",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosCrescimento,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/historico/", rotulo: "Histórico" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=crescimento",
            rotulo: "Painel de estados (crescimento)",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosCrescimento,
      ),
      faq,
      datasetNome: `Estados onde a frota de veículos mais cresceu no Brasil (${periodoRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: `${mesIniGlobal}/${mesFimGlobal}`,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-crescimento-frota/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-frota-mais-nova/ ———
  {
    const anoRef = Number(String(mes).slice(0, 4));
    const ufsDim = dimNacional?.ufs ?? {};
    const brasilIdade = resumoIdadeMediaAnoFabricacao(
      dimNacional?.brasil?.ano_fabricacao,
      anoRef,
    );
    if (!brasilIdade) {
      throw new Error(
        "dim/nacional.json sem ano_fabricacao nacional válido para idade média",
      );
    }
    const lista = [];
    for (const agg of [...porUf.values()]) {
      const dimUf = ufsDim[agg.uf];
      if (!dimUf?.ano_fabricacao) {
        throw new Error(
          `dim/nacional.json sem ano_fabricacao para UF ${agg.uf} (ranking frota mais nova)`,
        );
      }
      const resumo = resumoIdadeMediaAnoFabricacao(
        dimUf.ano_fabricacao,
        anoRef,
      );
      if (!resumo) {
        throw new Error(
          `idade média indisponível para UF ${agg.uf} (sem anos informados)`,
        );
      }
      lista.push({
        uf: agg.uf,
        nome: agg.nome,
        idade: resumo.idade,
        anoMedio: resumo.anoMedio,
        comAno: resumo.comAno,
      });
    }
    lista.sort(
      (a, b) => a.idade - b.idade || a.uf.localeCompare(b.uf, "pt-BR"),
    );
    if (lista.length !== 27) {
      throw new Error(
        `ranking frota mais nova esperava 27 UFs, obteve ${lista.length}`,
      );
    }
    const lider = lista[0];
    const maisAntiga = lista[lista.length - 1];
    const segundoMaisNova = lista[1];
    const segundoMaisAntiga = lista[lista.length - 2];
    const idadeLiderFmt = lider ? formatarIdadeMediaAnos(lider.idade) : "";
    const idadeBrasilFmt = formatarIdadeMediaAnos(brasilIdade.idade);
    const anoMedioBrasilFmt = formatarAnoMedioFabricacao(brasilIdade.anoMedio);
    const idadeAntigaFmt = maisAntiga
      ? formatarIdadeMediaAnos(maisAntiga.idade)
      : "";
    const h1 = "Estados com a frota de veículos mais nova do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados da frota mais nova (menor idade média) à mais antiga em ${competenciaRotulo}, com base nos dados oficiais de ano de fabricação da SENATRAN. A idade média usa o ano de referência ${anoRef} e só conta veículos com ano informado — o mesmo critério das páginas de ano de fabricação do Brasil e de cada estado. A média nacional no mesmo recorte é ${idadeBrasilFmt} (ano médio ${anoMedioBrasilFmt}).`;
    const descricao = lider
      ? `Estados com a frota mais nova no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${idadeLiderFmt}.`
      : `Estados com a frota de veículos mais nova do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-frota-mais-nova/`;
    const titulo =
      "Estados com a frota de veículos mais nova do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const idadeFmt = formatarIdadeMediaAnos(e.idade);
      const anoMedioFmt = formatarAnoMedioFabricacao(e.anoMedio);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: e.comAno,
        quantidade: `${idadeFmt} · ano médio ${anoMedioFmt} · ${formatarNumero(e.comAno)} veículos`,
        href: `../../estado/${e.uf.toLowerCase()}/ano-fabricacao/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem a frota de carros mais nova do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de ano de fabricação), ${lider.nome} (${lider.uf}) tem a frota mais nova, com idade média de ${idadeLiderFmt} (ano médio ${formatarAnoMedioFabricacao(lider.anoMedio)}, ${formatarNumero(lider.comAno)} veículos com ano informado)${
              segundoMaisNova
                ? `. Em seguida aparece ${segundoMaisNova.nome} (${segundoMaisNova.uf}), com ${formatarIdadeMediaAnos(segundoMaisNova.idade)}`
                : ""
            }. A média do Brasil no mesmo recorte é ${idadeBrasilFmt}.`
          : "Consulte o ranking de idade média da frota por estado no Quantos Carros.",
      },
      {
        pergunta: "Qual estado tem os carros mais antigos do Brasil?",
        resposta: maisAntiga
          ? `No mesmo ranking SENATRAN (${competenciaRotulo}), ${maisAntiga.nome} (${maisAntiga.uf}) aparece com a frota mais antiga, idade média de ${idadeAntigaFmt} (ano médio ${formatarAnoMedioFabricacao(maisAntiga.anoMedio)}, ${formatarNumero(maisAntiga.comAno)} veículos com ano informado)${
              segundoMaisAntiga
                ? `. Logo acima fica ${segundoMaisAntiga.nome} (${segundoMaisAntiga.uf}), com ${formatarIdadeMediaAnos(segundoMaisAntiga.idade)}`
                : ""
            }. A média nacional é ${idadeBrasilFmt}.`
          : "Consulte o ranking de idade média da frota por estado no Quantos Carros.",
      },
      {
        pergunta: "Qual a idade média da frota por estado no Brasil?",
        resposta: `A idade média de cada UF é o ano de referência ${anoRef} menos a média ponderada dos anos de fabricação informados nos dados oficiais da SENATRAN (${competenciaRotulo}). Veículos sem ano informado ficam de fora do cálculo. A tabela desta página lista as 27 UFs da mais nova à mais antiga; a média do Brasil no mesmo critério é ${idadeBrasilFmt}.`,
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela idade média da frota segundo os dados oficiais de ano de fabricação da SENATRAN.",
      },
      {
        pergunta: "Posso ver o detalhe por ano de fabricação de cada estado?",
        resposta:
          "Sim. Cada linha do ranking abre a página de ano de fabricação da UF. Também há a distribuição nacional em Ano de fabricação no Brasil e o painel interativo correspondente.",
      },
    ];
    const linksOutrosRankEstadosFrotaNova = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../brasil/ano-fabricacao/",
        rotulo: "Ano de fabricação no Brasil",
      },
      {
        href: "../estados-frota-mais-antiga/",
        rotulo: "Estados com a frota mais antiga",
      },
      {
        href: "../cidades-frota-mais-nova/",
        rotulo: "Cidades com a frota mais nova",
      },
      {
        href: "../cidades-frota-mais-antiga/",
        rotulo: "Cidades com a frota mais antiga",
      },
      {
        href: "../estados-crescimento-frota/",
        rotulo: "Estados onde a frota mais cresceu",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-frota-mais-nova") &&
          !l.href.includes("estados-frota-mais-antiga") &&
          !l.href.includes("cidades-frota-mais-nova") &&
          !l.href.includes("cidades-frota-mais-antiga") &&
          !l.href.includes("estados-crescimento-frota"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.comAno ?? 0,
      valorNumeroTexto: idadeLiderFmt || undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "idade média da frota",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/brasil/ano-fabricacao",
          rotulo: "Abrir painel interativo de ano de fabricação no Brasil →",
        },
      ],
      destaquesTitulo:
        "Estados por idade média da frota (mais nova → mais antiga)",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Estados com a frota mais nova",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosFrotaNova,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          {
            href: "../../brasil/ano-fabricacao/",
            rotulo: "Ano de fabricação",
          },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/brasil/ano-fabricacao",
            rotulo: "Painel de ano de fabricação",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosFrotaNova,
      ),
      faq,
      datasetNome: `Estados com a frota de veículos mais nova do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-frota-mais-nova/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/estados-frota-mais-antiga/ ———
  {
    // Mesma agregação UF de ano_fabricacao que `/rankings/estados-frota-mais-nova/`,
    // ordenando da frota mais antiga (maior idade média) à mais nova.
    const anoRef = Number(String(mes).slice(0, 4));
    const ufsDim = dimNacional?.ufs ?? {};
    const brasilIdade = resumoIdadeMediaAnoFabricacao(
      dimNacional?.brasil?.ano_fabricacao,
      anoRef,
    );
    if (!brasilIdade) {
      throw new Error(
        "dim/nacional.json sem ano_fabricacao nacional válido para idade média (estados antiga)",
      );
    }
    const lista = [];
    for (const agg of [...porUf.values()]) {
      const dimUf = ufsDim[agg.uf];
      if (!dimUf?.ano_fabricacao) {
        throw new Error(
          `dim/nacional.json sem ano_fabricacao para UF ${agg.uf} (ranking frota mais antiga)`,
        );
      }
      const resumo = resumoIdadeMediaAnoFabricacao(
        dimUf.ano_fabricacao,
        anoRef,
      );
      if (!resumo) {
        throw new Error(
          `idade média indisponível para UF ${agg.uf} (sem anos informados)`,
        );
      }
      lista.push({
        uf: agg.uf,
        nome: agg.nome,
        idade: resumo.idade,
        anoMedio: resumo.anoMedio,
        comAno: resumo.comAno,
      });
    }
    lista.sort(
      (a, b) => b.idade - a.idade || a.uf.localeCompare(b.uf, "pt-BR"),
    );
    if (lista.length !== 27) {
      throw new Error(
        `ranking frota mais antiga esperava 27 UFs, obteve ${lista.length}`,
      );
    }
    const lider = lista[0];
    const maisNova = lista[lista.length - 1];
    const segundoMaisAntiga = lista[1];
    const segundoMaisNova = lista[lista.length - 2];
    const idadeLiderFmt = lider ? formatarIdadeMediaAnos(lider.idade) : "";
    const idadeBrasilFmt = formatarIdadeMediaAnos(brasilIdade.idade);
    const anoMedioBrasilFmt = formatarAnoMedioFabricacao(brasilIdade.anoMedio);
    const idadeNovaFmt = maisNova ? formatarIdadeMediaAnos(maisNova.idade) : "";
    const h1 = "Estados com a frota de veículos mais antiga do Brasil";
    const lead = `Os ${formatarNumero(lista.length)} estados da federação ordenados da frota mais antiga (maior idade média) à mais nova em ${competenciaRotulo}, com base nos dados oficiais de ano de fabricação da SENATRAN. A idade média usa o ano de referência ${anoRef} e só conta veículos com ano informado — o mesmo critério das páginas de ano de fabricação do Brasil e de cada estado. A média nacional no mesmo recorte é ${idadeBrasilFmt} (ano médio ${anoMedioBrasilFmt}).`;
    const descricao = lider
      ? `Estados com a frota mais antiga no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${idadeLiderFmt}.`
      : `Estados com a frota de veículos mais antiga do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/estados-frota-mais-antiga/`;
    const titulo =
      "Estados com a frota de veículos mais antiga do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((e, i) => {
      const idadeFmt = formatarIdadeMediaAnos(e.idade);
      const anoMedioFmt = formatarAnoMedioFabricacao(e.anoMedio);
      return {
        rotulo: `${i + 1}. ${e.nome} (${e.uf})`,
        total: e.comAno,
        quantidade: `${idadeFmt} · ano médio ${anoMedioFmt} · ${formatarNumero(e.comAno)} veículos`,
        href: `../../estado/${e.uf.toLowerCase()}/ano-fabricacao/`,
      };
    });
    const faq = [
      {
        pergunta: "Qual estado tem a frota de carros mais antiga do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de ano de fabricação), ${lider.nome} (${lider.uf}) tem a frota mais antiga, com idade média de ${idadeLiderFmt} (ano médio ${formatarAnoMedioFabricacao(lider.anoMedio)}, ${formatarNumero(lider.comAno)} veículos com ano informado)${
              segundoMaisAntiga
                ? `. Em seguida aparece ${segundoMaisAntiga.nome} (${segundoMaisAntiga.uf}), com ${formatarIdadeMediaAnos(segundoMaisAntiga.idade)}`
                : ""
            }. A média do Brasil no mesmo recorte é ${idadeBrasilFmt}.`
          : "Consulte o ranking de idade média da frota por estado no Quantos Carros.",
      },
      {
        pergunta: "Quais estados têm os carros mais velhos no Brasil?",
        resposta: lider
          ? `Este ranking lista as 27 UFs pela maior idade média da frota. Em ${competenciaRotulo}, ${lider.nome} (${lider.uf}) aparece em 1º com ${idadeLiderFmt}. A tabela mostra idade média, ano médio de fabricação e quantos veículos têm ano informado em cada estado.`
          : "Consulte o ranking de estados com a frota mais antiga no Quantos Carros.",
      },
      {
        pergunta: "Onde a frota de veículos é mais antiga no Brasil?",
        resposta: lider
          ? `Entre os estados e o Distrito Federal, ${lider.nome} (${lider.uf}) concentra a frota mais antiga do ranking, com ${idadeLiderFmt}. A lista completa desta página aponta onde a idade média é mais alta no país.`
          : "Consulte o ranking de estados com a frota mais antiga no Quantos Carros.",
      },
      {
        pergunta: "Qual estado tem a frota de carros mais nova do Brasil?",
        resposta: maisNova
          ? `No mesmo ranking SENATRAN (${competenciaRotulo}), ${maisNova.nome} (${maisNova.uf}) aparece com a frota mais nova, idade média de ${idadeNovaFmt} (ano médio ${formatarAnoMedioFabricacao(maisNova.anoMedio)}, ${formatarNumero(maisNova.comAno)} veículos com ano informado)${
              segundoMaisNova
                ? `. Logo acima fica ${segundoMaisNova.nome} (${segundoMaisNova.uf}), com ${formatarIdadeMediaAnos(segundoMaisNova.idade)}`
                : ""
            }. A média nacional é ${idadeBrasilFmt}.`
          : "Consulte o ranking de idade média da frota por estado no Quantos Carros.",
      },
      {
        pergunta: "Qual a idade média da frota por estado no Brasil?",
        resposta: `A idade média de cada UF é o ano de referência ${anoRef} menos a média ponderada dos anos de fabricação informados nos dados oficiais da SENATRAN (${competenciaRotulo}). Veículos sem ano informado ficam de fora do cálculo. A tabela desta página lista as 27 UFs da mais antiga à mais nova; a média do Brasil no mesmo critério é ${idadeBrasilFmt}.`,
      },
      {
        pergunta: "O ranking inclui o Distrito Federal?",
        resposta:
          "Sim. Os 26 estados e o Distrito Federal entram na ordenação pela idade média da frota segundo os dados oficiais de ano de fabricação da SENATRAN.",
      },
      {
        pergunta: "Posso ver o detalhe por ano de fabricação de cada estado?",
        resposta:
          "Sim. Cada linha do ranking abre a página de ano de fabricação da UF. Também há a distribuição nacional em Ano de fabricação no Brasil e o ranking dos estados com a frota mais nova.",
      },
    ];
    const linksOutrosRankEstadosFrotaAntiga = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../brasil/ano-fabricacao/",
        rotulo: "Ano de fabricação no Brasil",
      },
      {
        href: "../estados-frota-mais-nova/",
        rotulo: "Estados com a frota mais nova",
      },
      {
        href: "../cidades-frota-mais-antiga/",
        rotulo: "Cidades com a frota mais antiga",
      },
      {
        href: "../cidades-frota-mais-nova/",
        rotulo: "Cidades com a frota mais nova",
      },
      {
        href: "../estados-crescimento-frota/",
        rotulo: "Estados onde a frota mais cresceu",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("estados-frota-mais-antiga") &&
          !l.href.includes("estados-frota-mais-nova") &&
          !l.href.includes("cidades-frota-mais-antiga") &&
          !l.href.includes("cidades-frota-mais-nova") &&
          !l.href.includes("estados-crescimento-frota"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.comAno ?? 0,
      valorNumeroTexto: idadeLiderFmt || undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "idade média da frota",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking/estados?indicador=idade-media&ord=valor-desc",
          rotulo:
            "Abrir ranking interativo de estados com a frota mais antiga →",
        },
      ],
      destaquesTitulo:
        "Estados por idade média da frota (mais antiga → mais nova)",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Estados com a frota mais antiga",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankEstadosFrotaAntiga,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          {
            href: "../../brasil/ano-fabricacao/",
            rotulo: "Ano de fabricação",
          },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking/estados?indicador=idade-media&ord=valor-desc",
            rotulo: "Painel de idade média por estado",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankEstadosFrotaAntiga,
      ),
      faq,
      datasetNome: `Estados com a frota de veículos mais antiga do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/estados-frota-mais-antiga/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-frota-mais-nova/ ———
  {
    // Não força `/cidade/<slug>/` via codigosExtra: o Top 50 por idade média
    // concentra municípios fora do top de frota; a tabela usa
    // `#/municipio/<cod>/ano-fabricacao` quando não há página estática.
    const anoRef = Number(String(mes).slice(0, 4));
    const brasilIdade = resumoIdadeMediaAnoFabricacao(
      dimNacional?.brasil?.ano_fabricacao,
      anoRef,
    );
    if (!brasilIdade) {
      throw new Error(
        "dim/nacional.json sem ano_fabricacao nacional válido para idade média (cidades)",
      );
    }
    const dirDimUf = join(dirDados, "dim/uf");
    if (!existsSync(dirDimUf)) {
      throw new Error(`dim/uf ausente para ranking cidades frota mais nova`);
    }
    /** @type {{ codigo: string, nome: string, uf: string, idade: number, anoMedio: number, comAno: number }[]} */
    const candidatas = [];
    for (const nomeArq of readdirSync(dirDimUf)) {
      if (!nomeArq.endsWith(".json")) continue;
      const pathUf = join(dirDimUf, nomeArq);
      const cruUf = JSON.parse(readFileSync(pathUf, "utf8"));
      const ufArq = String(
        cruUf?.uf ?? nomeArq.replace(/\.json$/i, ""),
      ).toUpperCase();
      const mapaMun = cruUf?.municipios;
      if (!mapaMun || typeof mapaMun !== "object") {
        throw new Error(
          `dim/uf/${nomeArq} sem municipios para ranking cidades frota mais nova`,
        );
      }
      for (const [codigo, dims] of Object.entries(mapaMun)) {
        const resumo = resumoIdadeMediaAnoFabricacao(
          dims?.ano_fabricacao,
          anoRef,
        );
        if (!resumo) continue;
        if (resumo.comAno < MIN_VEICULOS_ANO_FAB_RANKING_CIDADES) continue;
        const info = municipios[codigo] ?? {};
        candidatas.push({
          codigo: String(codigo),
          nome: String(info.nome ?? codigo),
          uf: String(info.uf ?? ufArq).toUpperCase(),
          idade: resumo.idade,
          anoMedio: resumo.anoMedio,
          comAno: resumo.comAno,
        });
      }
    }
    candidatas.sort(
      (a, b) =>
        a.idade - b.idade ||
        a.nome.localeCompare(b.nome, "pt-BR") ||
        a.codigo.localeCompare(b.codigo),
    );
    const lista = candidatas.slice(0, TOP_RANKINGS_ESPECIFICOS).map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}/ano-fabricacao`,
      };
    });
    if (lista.length !== TOP_RANKINGS_ESPECIFICOS) {
      throw new Error(
        `ranking cidades frota mais nova esperava ${TOP_RANKINGS_ESPECIFICOS} municípios, obteve ${lista.length}`,
      );
    }
    const lider = lista[0];
    const segundoMaisNova = lista[1];
    const idadeLiderFmt = lider ? formatarIdadeMediaAnos(lider.idade) : "";
    const idadeBrasilFmt = formatarIdadeMediaAnos(brasilIdade.idade);
    const anoMedioBrasilFmt = formatarAnoMedioFabricacao(brasilIdade.anoMedio);
    const minFrotaFmt = formatarNumero(MIN_VEICULOS_ANO_FAB_RANKING_CIDADES);
    const h1 = "Cidades com a frota de veículos mais nova do Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com a frota mais nova (menor idade média) em ${competenciaRotulo}, com base nos dados oficiais de ano de fabricação da SENATRAN. A idade média usa o ano de referência ${anoRef} e só conta veículos com ano informado — o mesmo critério das páginas de ano de fabricação do Brasil, dos estados e de cada município. Só entram cidades com pelo menos ${minFrotaFmt} veículos com ano de fabricação informado, para que municípios muito pequenos não distorçam o ranking nacional. A média do Brasil no mesmo recorte é ${idadeBrasilFmt} (ano médio ${anoMedioBrasilFmt}).`;
    const descricao = lider
      ? `Cidades com a frota mais nova no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${idadeLiderFmt}.`
      : `Cidades com a frota de veículos mais nova do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-frota-mais-nova/`;
    const titulo =
      "Cidades com a frota de veículos mais nova do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const idadeFmt = formatarIdadeMediaAnos(c.idade);
      const anoMedioFmt = formatarAnoMedioFabricacao(c.anoMedio);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: c.comAno,
        quantidade: `${idadeFmt} · ano médio ${anoMedioFmt} · ${formatarNumero(c.comAno)} veículos`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta: "Qual cidade tem a frota de carros mais nova do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de ano de fabricação), entre os municípios com pelo menos ${minFrotaFmt} veículos com ano informado, ${lider.nome} (${lider.uf}) tem a frota mais nova, com idade média de ${idadeLiderFmt} (ano médio ${formatarAnoMedioFabricacao(lider.anoMedio)}, ${formatarNumero(lider.comAno)} veículos com ano informado)${
              segundoMaisNova
                ? `. Em seguida aparece ${segundoMaisNova.nome} (${segundoMaisNova.uf}), com ${formatarIdadeMediaAnos(segundoMaisNova.idade)}`
                : ""
            }. A média do Brasil no mesmo recorte é ${idadeBrasilFmt}.`
          : "Consulte o ranking de idade média da frota por cidade no Quantos Carros.",
      },
      {
        pergunta: "Quais municípios têm os carros mais novos no Brasil?",
        resposta: lider
          ? `Este ranking lista o top ${formatarNumero(lista.length)} pela menor idade média da frota. Em ${competenciaRotulo}, ${lider.nome} (${lider.uf}) aparece em 1º com ${idadeLiderFmt}. A tabela mostra idade média, ano médio de fabricação e quantos veículos têm ano informado em cada cidade.`
          : "Consulte o ranking de municípios com a frota mais nova no Quantos Carros.",
      },
      {
        pergunta: "Qual a idade média dos carros por cidade no Brasil?",
        resposta: `A idade média de cada município é o ano de referência ${anoRef} menos a média ponderada dos anos de fabricação informados nos dados oficiais da SENATRAN (${competenciaRotulo}). Veículos sem ano informado ficam de fora do cálculo — o mesmo critério do ranking por estado e das páginas de ano de fabricação. A média do Brasil no mesmo critério é ${idadeBrasilFmt}.`,
      },
      {
        pergunta: `Por que só entram cidades com pelo menos ${minFrotaFmt} veículos com ano informado?`,
        resposta: `É um mínimo transparente para o ranking nacional: municípios com poucas dezenas ou centenas de veículos com ano informado podem ter idade média atípica e distorcer a lista. Com o corte de ${minFrotaFmt} veículos com ano de fabricação informado, a ordenação reflete melhor cidades com frota relevante. Municípios menores continuam com a página própria de ano de fabricação no painel interativo.`,
      },
      {
        pergunta: "Posso ver o detalhe por ano de fabricação de cada cidade?",
        resposta:
          "Sim. Cada linha do ranking abre a página do município (ou o painel interativo de ano de fabricação). Também há a distribuição nacional em Ano de fabricação no Brasil e o ranking por estado com a frota mais nova.",
      },
    ];
    const linksOutrosRankCidadesFrotaNova = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../brasil/ano-fabricacao/",
        rotulo: "Ano de fabricação no Brasil",
      },
      {
        href: "../estados-frota-mais-nova/",
        rotulo: "Estados com a frota mais nova",
      },
      {
        href: "../estados-frota-mais-antiga/",
        rotulo: "Estados com a frota mais antiga",
      },
      {
        href: "../cidades-frota-mais-antiga/",
        rotulo: "Cidades com a frota mais antiga",
      },
      {
        href: "../cidades-crescimento-frota/",
        rotulo: "Cidades onde a frota mais cresceu",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-frota-mais-nova") &&
          !l.href.includes("cidades-frota-mais-antiga") &&
          !l.href.includes("estados-frota-mais-nova") &&
          !l.href.includes("estados-frota-mais-antiga") &&
          !l.href.includes("cidades-crescimento-frota"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.comAno ?? 0,
      valorNumeroTexto: idadeLiderFmt || undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "idade média da frota",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/brasil/ano-fabricacao",
          rotulo: "Abrir painel interativo de ano de fabricação no Brasil →",
        },
      ],
      destaquesTitulo:
        "Top municípios por idade média da frota (mais nova → mais antiga)",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Cidades com a frota mais nova",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesFrotaNova,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          {
            href: "../../brasil/ano-fabricacao/",
            rotulo: "Ano de fabricação",
          },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/brasil/ano-fabricacao",
            rotulo: "Painel de ano de fabricação",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesFrotaNova,
      ),
      faq,
      datasetNome: `Cidades com a frota de veículos mais nova do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-frota-mais-nova/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/cidades-frota-mais-antiga/ ———
  {
    // Mesma agregação municipal de ano_fabricacao e o mesmo corte mínimo
    // de frota que `/rankings/cidades-frota-mais-nova/`, ordenando do mais
    // antigo (maior idade média) ao mais novo dentro do top 50.
    const anoRef = Number(String(mes).slice(0, 4));
    const brasilIdade = resumoIdadeMediaAnoFabricacao(
      dimNacional?.brasil?.ano_fabricacao,
      anoRef,
    );
    if (!brasilIdade) {
      throw new Error(
        "dim/nacional.json sem ano_fabricacao nacional válido para idade média (cidades antiga)",
      );
    }
    const dirDimUf = join(dirDados, "dim/uf");
    if (!existsSync(dirDimUf)) {
      throw new Error(`dim/uf ausente para ranking cidades frota mais antiga`);
    }
    /** @type {{ codigo: string, nome: string, uf: string, idade: number, anoMedio: number, comAno: number }[]} */
    const candidatas = [];
    for (const nomeArq of readdirSync(dirDimUf)) {
      if (!nomeArq.endsWith(".json")) continue;
      const pathUf = join(dirDimUf, nomeArq);
      const cruUf = JSON.parse(readFileSync(pathUf, "utf8"));
      const ufArq = String(
        cruUf?.uf ?? nomeArq.replace(/\.json$/i, ""),
      ).toUpperCase();
      const mapaMun = cruUf?.municipios;
      if (!mapaMun || typeof mapaMun !== "object") {
        throw new Error(
          `dim/uf/${nomeArq} sem municipios para ranking cidades frota mais antiga`,
        );
      }
      for (const [codigo, dims] of Object.entries(mapaMun)) {
        const resumo = resumoIdadeMediaAnoFabricacao(
          dims?.ano_fabricacao,
          anoRef,
        );
        if (!resumo) continue;
        if (resumo.comAno < MIN_VEICULOS_ANO_FAB_RANKING_CIDADES) continue;
        const info = municipios[codigo] ?? {};
        candidatas.push({
          codigo: String(codigo),
          nome: String(info.nome ?? codigo),
          uf: String(info.uf ?? ufArq).toUpperCase(),
          idade: resumo.idade,
          anoMedio: resumo.anoMedio,
          comAno: resumo.comAno,
        });
      }
    }
    candidatas.sort(
      (a, b) =>
        b.idade - a.idade ||
        a.nome.localeCompare(b.nome, "pt-BR") ||
        a.codigo.localeCompare(b.codigo),
    );
    const lista = candidatas.slice(0, TOP_RANKINGS_ESPECIFICOS).map((c) => {
      const slug = slugPorCodigo.get(c.codigo);
      const temPagina = Boolean(slug && codigosComPaginaCidade.has(c.codigo));
      return {
        ...c,
        slug: slug ?? null,
        href: temPagina
          ? `../../cidade/${slug}/`
          : `../../#/municipio/${c.codigo}/ano-fabricacao`,
      };
    });
    if (lista.length !== TOP_RANKINGS_ESPECIFICOS) {
      throw new Error(
        `ranking cidades frota mais antiga esperava ${TOP_RANKINGS_ESPECIFICOS} municípios, obteve ${lista.length}`,
      );
    }
    const lider = lista[0];
    const segundoMaisAntiga = lista[1];
    const idadeLiderFmt = lider ? formatarIdadeMediaAnos(lider.idade) : "";
    const idadeBrasilFmt = formatarIdadeMediaAnos(brasilIdade.idade);
    const anoMedioBrasilFmt = formatarAnoMedioFabricacao(brasilIdade.anoMedio);
    const minFrotaFmt = formatarNumero(MIN_VEICULOS_ANO_FAB_RANKING_CIDADES);
    const h1 = "Cidades com a frota de veículos mais antiga do Brasil";
    const lead = `Top ${formatarNumero(lista.length)} municípios com a frota mais antiga (maior idade média) em ${competenciaRotulo}, com base nos dados oficiais de ano de fabricação da SENATRAN. A idade média usa o ano de referência ${anoRef} e só conta veículos com ano informado — o mesmo critério das páginas de ano de fabricação do Brasil, dos estados e de cada município. Só entram cidades com pelo menos ${minFrotaFmt} veículos com ano de fabricação informado, para que municípios muito pequenos não distorçam o ranking nacional. A média do Brasil no mesmo recorte é ${idadeBrasilFmt} (ano médio ${anoMedioBrasilFmt}).`;
    const descricao = lider
      ? `Cidades com a frota mais antiga no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} (${lider.uf}) lidera com ${idadeLiderFmt}.`
      : `Cidades com a frota de veículos mais antiga do Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/cidades-frota-mais-antiga/`;
    const titulo =
      "Cidades com a frota de veículos mais antiga do Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((c, i) => {
      const idadeFmt = formatarIdadeMediaAnos(c.idade);
      const anoMedioFmt = formatarAnoMedioFabricacao(c.anoMedio);
      return {
        rotulo: `${i + 1}. ${c.nome} (${c.uf})`,
        total: c.comAno,
        quantidade: `${idadeFmt} · ano médio ${anoMedioFmt} · ${formatarNumero(c.comAno)} veículos`,
        href: c.href,
      };
    });
    const faq = [
      {
        pergunta: "Qual cidade tem a frota de carros mais antiga do Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}, dados oficiais de ano de fabricação), entre os municípios com pelo menos ${minFrotaFmt} veículos com ano informado, ${lider.nome} (${lider.uf}) tem a frota mais antiga, com idade média de ${idadeLiderFmt} (ano médio ${formatarAnoMedioFabricacao(lider.anoMedio)}, ${formatarNumero(lider.comAno)} veículos com ano informado)${
              segundoMaisAntiga
                ? `. Em seguida aparece ${segundoMaisAntiga.nome} (${segundoMaisAntiga.uf}), com ${formatarIdadeMediaAnos(segundoMaisAntiga.idade)}`
                : ""
            }. A média do Brasil no mesmo recorte é ${idadeBrasilFmt}.`
          : "Consulte o ranking de idade média da frota por cidade no Quantos Carros.",
      },
      {
        pergunta: "Quais municípios têm os carros mais velhos no Brasil?",
        resposta: lider
          ? `Este ranking lista o top ${formatarNumero(lista.length)} pela maior idade média da frota. Em ${competenciaRotulo}, ${lider.nome} (${lider.uf}) aparece em 1º com ${idadeLiderFmt}. A tabela mostra idade média, ano médio de fabricação e quantos veículos têm ano informado em cada cidade.`
          : "Consulte o ranking de municípios com a frota mais antiga no Quantos Carros.",
      },
      {
        pergunta: "Onde ficam os carros mais antigos do Brasil?",
        resposta: lider
          ? `Entre as cidades com frota relevante (pelo menos ${minFrotaFmt} veículos com ano informado), ${lider.nome} (${lider.uf}) concentra a frota mais antiga do ranking, com ${idadeLiderFmt}. O top ${formatarNumero(lista.length)} desta página aponta onde a idade média é mais alta no país.`
          : "Consulte o ranking de cidades com a frota mais antiga no Quantos Carros.",
      },
      {
        pergunta: "Qual a idade média dos carros por cidade no Brasil?",
        resposta: `A idade média de cada município é o ano de referência ${anoRef} menos a média ponderada dos anos de fabricação informados nos dados oficiais da SENATRAN (${competenciaRotulo}). Veículos sem ano informado ficam de fora do cálculo — o mesmo critério do ranking das cidades com a frota mais nova, do ranking por estado e das páginas de ano de fabricação. A média do Brasil no mesmo critério é ${idadeBrasilFmt}.`,
      },
      {
        pergunta: `Por que só entram cidades com pelo menos ${minFrotaFmt} veículos com ano informado?`,
        resposta: `É um mínimo transparente para o ranking nacional: municípios com poucas dezenas ou centenas de veículos com ano informado podem ter idade média atípica e distorcer a lista. Com o corte de ${minFrotaFmt} veículos com ano de fabricação informado, a ordenação reflete melhor cidades com frota relevante. Municípios menores continuam com a página própria de ano de fabricação no painel interativo.`,
      },
      {
        pergunta: "Posso ver o detalhe por ano de fabricação de cada cidade?",
        resposta:
          "Sim. Cada linha do ranking abre a página do município (ou o painel interativo de ano de fabricação). Também há a distribuição nacional em Ano de fabricação no Brasil e o ranking das cidades com a frota mais nova.",
      },
    ];
    const linksOutrosRankCidadesFrotaAntiga = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../brasil/ano-fabricacao/",
        rotulo: "Ano de fabricação no Brasil",
      },
      {
        href: "../cidades-frota-mais-nova/",
        rotulo: "Cidades com a frota mais nova",
      },
      {
        href: "../estados-frota-mais-antiga/",
        rotulo: "Estados com a frota mais antiga",
      },
      {
        href: "../estados-frota-mais-nova/",
        rotulo: "Estados com a frota mais nova",
      },
      {
        href: "../cidades-crescimento-frota/",
        rotulo: "Cidades onde a frota mais cresceu",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("cidades-frota-mais-antiga") &&
          !l.href.includes("cidades-frota-mais-nova") &&
          !l.href.includes("estados-frota-mais-antiga") &&
          !l.href.includes("estados-frota-mais-nova") &&
          !l.href.includes("cidades-crescimento-frota"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.comAno ?? 0,
      valorNumeroTexto: idadeLiderFmt || undefined,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            lider.nome,
            lider.uf,
            "idade média da frota",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/brasil/ano-fabricacao",
          rotulo: "Abrir painel interativo de ano de fabricação no Brasil →",
        },
      ],
      destaquesTitulo:
        "Top municípios por idade média da frota (mais antiga → mais nova)",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        {
          nome: "Cidades com a frota mais antiga",
          url: canonical,
        },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankCidadesFrotaAntiga,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          {
            href: "../../brasil/ano-fabricacao/",
            rotulo: "Ano de fabricação",
          },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/brasil/ano-fabricacao",
            rotulo: "Painel de ano de fabricação",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankCidadesFrotaAntiga,
      ),
      faq,
      datasetNome: `Cidades com a frota de veículos mais antiga do Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/cidades-frota-mais-antiga/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/marcas-mais-registradas/ ———
  {
    const lista = rankingMarcas;
    const lider = lista[0];
    const carrosExcRank = exclusivosCarrosMarcas.filter((m) =>
      lista.some((x) => x.slug === m.slug),
    );
    const motosExcRank = exclusivosMotosMarcas.filter((m) =>
      lista.some((x) => x.slug === m.slug),
    );
    const h1 = "Marcas de veículos com mais registros no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} marcas por frota registrada em ${competenciaRotulo} (SENATRAN), sem entradas genéricas do RENAVAM.`;
    const descricao = lider
      ? `Marcas de veículos com mais registros no Brasil (${competenciaRotulo}, SENATRAN): ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades.`
      : `Marcas de veículos com mais registros no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/marcas-mais-registradas/`;
    const titulo =
      "Marcas de veículos com mais registros no Brasil — SENATRAN | Quantos Carros";
    const destaques = lista.map((m) => ({
      rotulo: m.nome,
      total: m.total,
      href: `../../marca/${m.slug}/`,
    }));
    const faq = [
      {
        pergunta: "Qual marca tem mais veículos registrados no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} lidera com ${formatarNumero(lider.total)} veículos registrados.`
          : "Consulte o ranking de marcas do Quantos Carros.",
      },
      {
        pergunta: "Carros exclusivos e motos exclusivas aparecem juntos?",
        resposta:
          "Não. Quando há referência a exclusivos, Carros exclusivos e Motos exclusivas ficam em seções distintas — nunca misturados.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de marcas?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const secoesExtra = [
      {
        titulo: "Outros rankings",
        links: [
          { href: "../", rotulo: "Hub de rankings" },
          // Marcas exclusivas (carros/motos) ficam nas seções dedicadas +
          // rodapé — não repetir via linksRankingsEspecificos.
          ...linksRankingsEspecificos(2).filter(
            (l) =>
              !l.href.includes("marcas-mais-registradas") &&
              !l.href.includes("marcas-carros-exclusivos") &&
              !l.href.includes("marcas-motos-exclusivas"),
          ),
          { href: "../../brasil/", rotulo: "Brasil" },
          { href: "../../marcas/", rotulo: "Diretório de marcas" },
        ],
      },
    ];
    if (carrosExcRank.length) {
      secoesExtra.push({
        titulo: "Carros exclusivos",
        destaques: carrosExcRank.map((m) => ({
          rotulo: m.nome,
          total: m.total,
          href: `../../marca/${m.slug}/`,
        })),
      });
      secoesExtra.push({
        titulo: "Páginas de carros exclusivos",
        links: [
          {
            href: "../../exclusivos/carros/",
            rotulo: "Hub de carros exclusivos",
          },
          {
            href: "../marcas-carros-exclusivos/",
            rotulo: "Ranking de marcas de carros exclusivos",
          },
          ...carrosExcRank.map((m) => ({
            href: `../../marca/${m.slug}/`,
            rotulo: `${m.nome} (${formatarNumero(m.total)})`,
          })),
        ],
      });
    }
    if (motosExcRank.length) {
      secoesExtra.push({
        titulo: "Motos exclusivas",
        destaques: motosExcRank.map((m) => ({
          rotulo: m.nome,
          total: m.total,
          href: `../../marca/${m.slug}/`,
        })),
      });
      secoesExtra.push({
        titulo: "Páginas de motos exclusivas",
        links: [
          {
            href: "../../exclusivos/motos/",
            rotulo: "Hub de motos exclusivas",
          },
          {
            href: "../marcas-motos-exclusivas/",
            rotulo: "Ranking de marcas de motos exclusivas",
          },
          ...motosExcRank.map((m) => ({
            href: `../../marca/${m.slug}/`,
            rotulo: `${m.nome} (${formatarNumero(m.total)})`,
          })),
        ],
      });
    }
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, null, "frota")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking?tipo=marcas",
      destaquesTitulo: "Top marcas por registros",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Marcas mais registradas", url: canonical },
      ],
      secoesExtra,
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking?tipo=marcas",
            rotulo: "Painel de marcas",
          },
          { href: "../../marcas/", rotulo: "Diretório de marcas" },
          {
            href: "../marcas-carros-exclusivos/",
            rotulo: "Marcas de carros exclusivos",
          },
          {
            href: "../marcas-motos-exclusivas/",
            rotulo: "Marcas de motos exclusivas",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksDeSecoesExtra(secoesExtra),
      ),
      faq,
      datasetNome: `Marcas com mais registros no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/marcas-mais-registradas/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/marcas-carros-exclusivos/ ———
  {
    // Mesmo catálogo de `selecionarMarcasExclusivas(…, MARCAS_CARROS_EXCLUSIVOS)`
    // usado em `/exclusivos/carros/`, `/rankings/cidades-carros-exclusivos/` e
    // `/rankings/estados-carros-exclusivos/` — só carros (nunca motos).
    const lista = exclusivosCarrosMarcas;
    const totalEx = lista.reduce((s, m) => s + m.total, 0);
    const lider = lista[0];
    const slugsMarcaComPagina = new Set(marcasSel.map((m) => m.slug));
    const h1 = "Marcas de carros exclusivos mais registradas no Brasil";
    const lead = `Ranking das ${formatarNumero(lista.length)} marcas de carros exclusivos e de luxo registradas no Brasil em ${competenciaRotulo} (SENATRAN) — Ferrari, Porsche, Lamborghini e outras do catálogo de carros exclusivos. Recorte só de carros: motos exclusivas ficam em página separada.`;
    const descricao = lider
      ? `Marcas de carros exclusivos no Brasil (${competenciaRotulo}): ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades.`
      : `Marcas de carros exclusivos e de luxo mais registradas no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/marcas-carros-exclusivos/`;
    const titulo =
      "Marcas de carros exclusivos no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((m, i) => {
      const pct = totalEx > 0 ? (m.total / totalEx) * 100 : 0;
      const pctFmt = formatarParticipacao(pct);
      const topo = topModelosDaMarca(indice, m.id, 1)[0];
      const notaModelo = topo ? ` · modelo mais registrado: ${topo.nome}` : "";
      // Página estática `/marca/<slug>/` quando gerada; senão painel SPA.
      const href = slugsMarcaComPagina.has(m.slug)
        ? `../../marca/${m.slug}/`
        : `../../#/marca/${m.slug}`;
      return {
        rotulo: `${i + 1}. ${m.nome}`,
        total: m.total,
        quantidade: `${formatarNumero(m.total)} · ${pctFmt}% dos carros exclusivos${notaModelo}`,
        href,
      };
    });
    const faq = [
      {
        pergunta:
          "Quais marcas de carros de luxo têm mais registros no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} lidera o ranking de carros exclusivos com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalEx > 0 ? (lider.total / totalEx) * 100 : 0)}% do recorte de carros exclusivos.`
          : "Consulte o ranking de marcas de carros exclusivos do Quantos Carros.",
      },
      {
        pergunta:
          "Quantas Ferraris, Porsches e Lamborghinis existem no Brasil?",
        resposta: (() => {
          const nomesAlvo = new Set(["ferrari", "porsche", "lamborghini"]);
          const trecho = lista
            .filter((m) => nomesAlvo.has(m.slug))
            .map((m) => `${m.nome} (${formatarNumero(m.total)})`)
            .join(", ");
          return trecho
            ? `No recorte de carros exclusivos da SENATRAN (${competenciaRotulo}): ${trecho}. O ranking lista todas as marcas do catálogo de carros exclusivos — sem misturar motos.`
            : `Consulte o ranking de marcas de carros exclusivos do Quantos Carros para os totais oficiais SENATRAN (${competenciaRotulo}).`;
        })(),
      },
      {
        pergunta: "Este ranking mistura carros e motos exclusivas?",
        resposta:
          "Não. Esta página ordena só as marcas de carros exclusivos. Motos exclusivas têm ranking e painel próprios.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM ficam de fora da nota de modelo mais registrado. Os totais por marca seguem o índice oficial SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de marcas de carros exclusivos?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de marcas de carros exclusivos — com os mesmos dados oficiais.",
      },
    ];
    const linksOutrosRankMarcasCarrosExc = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../exclusivos/carros/",
        rotulo: "Carros exclusivos",
      },
      {
        href: "../modelos-carros-exclusivos/",
        rotulo: "Modelos de carros exclusivos",
      },
      {
        href: "../cidades-carros-exclusivos/",
        rotulo: "Cidades com mais carros exclusivos",
      },
      {
        href: "../estados-carros-exclusivos/",
        rotulo: "Estados com mais carros exclusivos",
      },
      {
        href: "../marcas-mais-registradas/",
        rotulo: "Marcas mais registradas",
      },
      {
        href: "../marcas-motos-exclusivas/",
        rotulo: "Marcas de motos exclusivas",
      },
      {
        href: "../modelos-motos-exclusivas/",
        rotulo: "Modelos de motos exclusivas",
      },
      {
        href: "../cidades-motos-exclusivas/",
        rotulo: "Cidades com mais motos exclusivas",
      },
      {
        href: "../estados-motos-exclusivas/",
        rotulo: "Estados com mais motos exclusivas",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("marcas-carros-exclusivos") &&
          !l.href.includes("modelos-carros-exclusivos") &&
          !l.href.includes("cidades-carros-exclusivos") &&
          !l.href.includes("estados-carros-exclusivos") &&
          !l.href.includes("marcas-mais-registradas") &&
          !l.href.includes("marcas-motos-exclusivas") &&
          !l.href.includes("modelos-motos-exclusivas") &&
          !l.href.includes("cidades-motos-exclusivas") &&
          !l.href.includes("estados-motos-exclusivas"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../marcas/", rotulo: "Diretório de marcas" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, null, "carros exclusivos")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking?tipo=marcas&exclusivas=carros",
          rotulo: "Abrir ranking interativo de marcas de carros exclusivos →",
        },
      ],
      destaquesTitulo: "Marcas de carros exclusivos por frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Marcas de carros exclusivos", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankMarcasCarrosExc,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking?tipo=marcas&exclusivas=carros",
            rotulo: "Painel de marcas exclusivas",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankMarcasCarrosExc,
      ),
      faq,
      datasetNome: `Marcas de carros exclusivos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/marcas-carros-exclusivos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/marcas-motos-exclusivas/ ———
  {
    // Mesmo catálogo de `selecionarMarcasExclusivas(…, MARCAS_MOTOS_EXCLUSIVAS)`
    // usado em `/exclusivos/motos/`, `/rankings/cidades-motos-exclusivas/` e
    // `/rankings/estados-motos-exclusivas/` — só motos (nunca carros).
    const lista = exclusivosMotosMarcas;
    const totalEx = lista.reduce((s, m) => s + m.total, 0);
    const lider = lista[0];
    const slugsMarcaComPagina = new Set(marcasSel.map((m) => m.slug));
    const h1 = "Marcas de motos exclusivas mais registradas no Brasil";
    const lead = `Ranking das ${formatarNumero(lista.length)} marcas de motos exclusivas e de luxo registradas no Brasil em ${competenciaRotulo} (SENATRAN) — Harley-Davidson, Ducati, Triumph e outras do catálogo de motos exclusivas. Recorte só de motos: carros exclusivos ficam em página separada.`;
    const descricao = lider
      ? `Marcas de motos exclusivas no Brasil (${competenciaRotulo}): ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades.`
      : `Marcas de motos exclusivas e de luxo mais registradas no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/marcas-motos-exclusivas/`;
    const titulo =
      "Marcas de motos exclusivas no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((m, i) => {
      const pct = totalEx > 0 ? (m.total / totalEx) * 100 : 0;
      const pctFmt = formatarParticipacao(pct);
      const topo = topModelosDaMarca(indice, m.id, 1)[0];
      const notaModelo = topo ? ` · modelo mais registrado: ${topo.nome}` : "";
      // Página estática `/marca/<slug>/` quando gerada; senão painel SPA.
      const href = slugsMarcaComPagina.has(m.slug)
        ? `../../marca/${m.slug}/`
        : `../../#/marca/${m.slug}`;
      return {
        rotulo: `${i + 1}. ${m.nome}`,
        total: m.total,
        quantidade: `${formatarNumero(m.total)} · ${pctFmt}% das motos exclusivas${notaModelo}`,
        href,
      };
    });
    const faq = [
      {
        pergunta: "Quais marcas de motos de luxo têm mais registros no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.nome} lidera o ranking de motos exclusivas com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalEx > 0 ? (lider.total / totalEx) * 100 : 0)}% do recorte de motos exclusivas.`
          : "Consulte o ranking de marcas de motos exclusivas do Quantos Carros.",
      },
      {
        pergunta:
          "Quantas Harley-Davidson, Ducati e Triumph existem no Brasil?",
        resposta: (() => {
          const nomesAlvo = new Set(["harley-davidson", "ducati", "triumph"]);
          const trecho = lista
            .filter((m) => nomesAlvo.has(m.slug))
            .map((m) => `${m.nome} (${formatarNumero(m.total)})`)
            .join(", ");
          return trecho
            ? `No recorte de motos exclusivas da SENATRAN (${competenciaRotulo}): ${trecho}. O ranking lista todas as marcas do catálogo de motos exclusivas — sem misturar carros.`
            : `Consulte o ranking de marcas de motos exclusivas do Quantos Carros para os totais oficiais SENATRAN (${competenciaRotulo}).`;
        })(),
      },
      {
        pergunta: "Este ranking mistura carros e motos exclusivas?",
        resposta:
          "Não. Esta página ordena só as marcas de motos exclusivas. Carros exclusivos têm ranking e painel próprios.",
      },
      {
        pergunta: "As listas de modelos incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM ficam de fora da nota de modelo mais registrado. Os totais por marca seguem o índice oficial SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de marcas de motos exclusivas?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de marcas de motos exclusivas — com os mesmos dados oficiais.",
      },
    ];
    const linksOutrosRankMarcasMotosExc = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../exclusivos/motos/",
        rotulo: "Motos exclusivas",
      },
      {
        href: "../modelos-motos-exclusivas/",
        rotulo: "Modelos de motos exclusivas",
      },
      {
        href: "../cidades-motos-exclusivas/",
        rotulo: "Cidades com mais motos exclusivas",
      },
      {
        href: "../estados-motos-exclusivas/",
        rotulo: "Estados com mais motos exclusivas",
      },
      {
        href: "../marcas-mais-registradas/",
        rotulo: "Marcas mais registradas",
      },
      {
        href: "../marcas-carros-exclusivos/",
        rotulo: "Marcas de carros exclusivos",
      },
      {
        href: "../modelos-carros-exclusivos/",
        rotulo: "Modelos de carros exclusivos",
      },
      {
        href: "../cidades-carros-exclusivos/",
        rotulo: "Cidades com mais carros exclusivos",
      },
      {
        href: "../estados-carros-exclusivos/",
        rotulo: "Estados com mais carros exclusivos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("marcas-motos-exclusivas") &&
          !l.href.includes("modelos-motos-exclusivas") &&
          !l.href.includes("cidades-motos-exclusivas") &&
          !l.href.includes("estados-motos-exclusivas") &&
          !l.href.includes("marcas-mais-registradas") &&
          !l.href.includes("marcas-carros-exclusivos") &&
          !l.href.includes("modelos-carros-exclusivos") &&
          !l.href.includes("cidades-carros-exclusivos") &&
          !l.href.includes("estados-carros-exclusivos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../marcas/", rotulo: "Diretório de marcas" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(lider.nome, null, "motos exclusivas")
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking?tipo=marcas&exclusivas=motos",
          rotulo: "Abrir ranking interativo de marcas de motos exclusivas →",
        },
      ],
      destaquesTitulo: "Marcas de motos exclusivas por frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Marcas de motos exclusivas", url: canonical },
      ],
      secoesExtra: [
        {
          titulo: "Outros rankings",
          links: linksOutrosRankMarcasMotosExc,
        },
      ],
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking?tipo=marcas&exclusivas=motos",
            rotulo: "Painel de marcas exclusivas",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankMarcasMotosExc,
      ),
      faq,
      datasetNome: `Marcas de motos exclusivas no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/marcas-motos-exclusivas/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/modelos-mais-registrados/ ———
  {
    const lista = topModelosNacionais(indice, TOP_RANKINGS_ESPECIFICOS);
    const chavesModeloNacional = new Set(
      modelosSel.map((m) => `${m.marcaSlug}/${m.slug}`),
    );
    const lider = lista[0];
    const carrosExcRank = lista.filter((m) =>
      ehMarcaCarroExclusivo(m.marcaSlug),
    );
    const motosExcRank = lista.filter((m) => ehMarcaMotoExclusiva(m.marcaSlug));
    const h1 = "Modelos de veículos mais registrados no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} modelos por frota registrada em ${competenciaRotulo} (SENATRAN), sem entradas genéricas do RENAVAM.`;
    const descricao = lider
      ? `Modelos de veículos mais registrados no Brasil (${competenciaRotulo}, SENATRAN): ${lider.marcaNome} ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades.`
      : `Modelos de veículos mais registrados no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/modelos-mais-registrados/`;
    const titulo =
      "Modelos de veículos mais registrados no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((m) => {
      const href = hrefModelo(m.marcaSlug, m.slug, {
        chavesModeloNacional,
        profundidade: 2,
      });
      return {
        rotulo: `${m.marcaNome} ${m.nome}`,
        total: m.total,
        ...(href ? { href } : {}),
      };
    });
    const faq = [
      {
        pergunta: "Qual modelo de veículo tem mais registros no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.marcaNome} ${lider.nome} lidera com ${formatarNumero(lider.total)} veículos registrados.`
          : "Consulte o ranking de modelos do Quantos Carros.",
      },
      {
        pergunta: "O ranking inclui entradas genéricas do RENAVAM?",
        resposta:
          "Não. Entradas genéricas do RENAVAM sem nome útil de modelo ficam de fora deste ranking.",
      },
      {
        pergunta: "Carros exclusivos e motos exclusivas aparecem juntos?",
        resposta:
          "Não. Quando há referência a exclusivos, Carros exclusivos e Motos exclusivas ficam em seções distintas — nunca misturados.",
      },
      {
        pergunta: "Posso abrir o ranking interativo de modelos?",
        resposta: "Sim. Use o botão Abrir painel interativo completo.",
      },
    ];
    const secoesExtra = [
      {
        titulo: "Outros rankings",
        links: [
          { href: "../", rotulo: "Hub de rankings" },
          ...linksRankingsEspecificos(2).filter(
            (l) => !l.href.includes("modelos-mais-registrados"),
          ),
          { href: "../../brasil/", rotulo: "Brasil" },
          { href: "../../modelos/", rotulo: "Diretório de modelos" },
        ],
      },
    ];
    if (carrosExcRank.length) {
      secoesExtra.push({
        titulo: "Carros exclusivos neste ranking",
        destaques: carrosExcRank.map((m) => {
          const href = hrefModelo(m.marcaSlug, m.slug, {
            chavesModeloNacional,
            profundidade: 2,
          });
          return {
            rotulo: `${m.marcaNome} ${m.nome}`,
            total: m.total,
            ...(href ? { href } : {}),
          };
        }),
      });
      secoesExtra.push({
        titulo: "Páginas de carros exclusivos",
        links: [
          {
            href: "../../exclusivos/carros/",
            rotulo: "Hub de carros exclusivos",
          },
          {
            href: "../modelos-carros-exclusivos/",
            rotulo: "Ranking de modelos de carros exclusivos",
          },
          {
            href: "../marcas-carros-exclusivos/",
            rotulo: "Ranking de marcas de carros exclusivos",
          },
          ...[
            ...new Map(carrosExcRank.map((m) => [m.marcaSlug, m])).values(),
          ].map((m) => ({
            href: `../../marca/${m.marcaSlug}/`,
            rotulo: m.marcaNome,
          })),
        ],
      });
    }
    if (motosExcRank.length) {
      secoesExtra.push({
        titulo: "Motos exclusivas neste ranking",
        destaques: motosExcRank.map((m) => {
          const href = hrefModelo(m.marcaSlug, m.slug, {
            chavesModeloNacional,
            profundidade: 2,
          });
          return {
            rotulo: `${m.marcaNome} ${m.nome}`,
            total: m.total,
            ...(href ? { href } : {}),
          };
        }),
      });
      secoesExtra.push({
        titulo: "Páginas de motos exclusivas",
        links: [
          {
            href: "../../exclusivos/motos/",
            rotulo: "Hub de motos exclusivas",
          },
          {
            href: "../modelos-motos-exclusivas/",
            rotulo: "Ranking de modelos de motos exclusivas",
          },
          {
            href: "../marcas-motos-exclusivas/",
            rotulo: "Ranking de marcas de motos exclusivas",
          },
          ...[
            ...new Map(motosExcRank.map((m) => [m.marcaSlug, m])).values(),
          ].map((m) => ({
            href: `../../marca/${m.marcaSlug}/`,
            rotulo: m.marcaNome,
          })),
        ],
      });
    }
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            `${lider.marcaNome} ${lider.nome}`,
            null,
            "frota",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../../#/ranking?tipo=modelos&com_modelo=1",
      destaquesTitulo: "Top modelos por registros",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Modelos mais registrados", url: canonical },
      ],
      secoesExtra,
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking?tipo=modelos&com_modelo=1",
            rotulo: "Painel de modelos",
          },
          { href: "../../modelos/", rotulo: "Diretório de modelos" },
          { href: "../../marcas/", rotulo: "Diretório de marcas" },
          {
            href: "../modelos-carros-exclusivos/",
            rotulo: "Modelos de carros exclusivos",
          },
          {
            href: "../modelos-motos-exclusivas/",
            rotulo: "Modelos de motos exclusivas",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksDeSecoesExtra(secoesExtra),
      ),
      faq,
      datasetNome: `Modelos com mais registros no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/modelos-mais-registrados/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/modelos-carros-exclusivos/ ———
  {
    // Mesmo catálogo `MARCAS_CARROS_EXCLUSIVOS` de
    // `/rankings/marcas-carros-exclusivos/` — só carros (nunca motos).
    // Sempre sem `"Sem modelo informado"`.
    const lista = topModelosCarrosExclusivos(indice, TOP_RANKINGS_ESPECIFICOS);
    const totalEx = exclusivosCarrosMarcas.reduce((s, m) => s + m.total, 0);
    const lider = lista[0];
    const chavesModeloNacional = new Set(
      modelosSel.map((m) => `${m.marcaSlug}/${m.slug}`),
    );
    const slugsMarcaComPagina = new Set(marcasSel.map((m) => m.slug));
    const h1 = "Modelos de carros exclusivos mais registrados no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} modelos de carros exclusivos e de luxo registrados no Brasil em ${competenciaRotulo} (SENATRAN) — Porsche Cayenne, Macan, 911, Ferrari e outros do catálogo de carros exclusivos. Recorte só de carros: motos exclusivas ficam em página separada. Sem entradas genéricas do RENAVAM.`;
    const descricao = lider
      ? `Modelos de carros exclusivos no Brasil (${competenciaRotulo}): ${lider.marcaNome} ${lider.nome} lidera com ${formatarNumero(lider.total)}.`
      : `Modelos de carros exclusivos e de luxo mais registrados no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/modelos-carros-exclusivos/`;
    const titulo =
      "Modelos de carros exclusivos no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((m, i) => {
      const pctEx = totalEx > 0 ? (m.total / totalEx) * 100 : 0;
      const pctMarca = m.marcaTotal > 0 ? (m.total / m.marcaTotal) * 100 : 0;
      const href = hrefModelo(m.marcaSlug, m.slug, {
        chavesModeloNacional,
        profundidade: 2,
      });
      return {
        rotulo: `${i + 1}. ${m.marcaNome} ${m.nome}`,
        total: m.total,
        quantidade: `${formatarNumero(m.total)} · ${m.marcaNome} · ${formatarParticipacao(pctMarca)}% da marca · ${formatarParticipacao(pctEx)}% dos carros exclusivos`,
        ...(href ? { href } : {}),
      };
    });
    const marcasNoRanking = [
      ...new Map(lista.map((m) => [m.marcaSlug, m])).values(),
    ].sort(
      (a, b) =>
        b.marcaTotal - a.marcaTotal || a.marcaSlug.localeCompare(b.marcaSlug),
    );
    const faq = [
      {
        pergunta:
          "Quais modelos de carros de luxo têm mais registros no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.marcaNome} ${lider.nome} lidera o ranking de modelos de carros exclusivos com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalEx > 0 ? (lider.total / totalEx) * 100 : 0)}% do recorte de carros exclusivos.`
          : "Consulte o ranking de modelos de carros exclusivos do Quantos Carros.",
      },
      {
        pergunta:
          "Quantos Porsche 911, Cayenne, Macan e Ferrari existem no Brasil?",
        resposta: (() => {
          const alvos = [
            { marca: "porsche", modelo: /cayenne/i },
            { marca: "porsche", modelo: /macan/i },
            { marca: "porsche", modelo: /^911$/i },
            { marca: "ferrari", modelo: null },
          ];
          const trechos = [];
          for (const alvo of alvos) {
            if (alvo.modelo) {
              const m = lista.find(
                (x) => x.marcaSlug === alvo.marca && alvo.modelo.test(x.nome),
              );
              if (m) {
                trechos.push(
                  `${m.marcaNome} ${m.nome} (${formatarNumero(m.total)})`,
                );
              }
            } else {
              const daMarca = lista.filter((x) => x.marcaSlug === alvo.marca);
              const soma = daMarca.reduce((s, x) => s + x.total, 0);
              const marca = exclusivosCarrosMarcas.find(
                (x) => x.slug === alvo.marca,
              );
              if (marca) {
                trechos.push(
                  `${marca.nome} (${formatarNumero(marca.total)} no total da marca)`,
                );
              } else if (soma > 0) {
                trechos.push(
                  `Ferrari (${formatarNumero(soma)} nos modelos deste ranking)`,
                );
              }
            }
          }
          return trechos.length
            ? `No recorte de carros exclusivos da SENATRAN (${competenciaRotulo}): ${trechos.join("; ")}. O ranking lista os 50 modelos com mais registros — sem misturar motos e sem entradas genéricas do RENAVAM.`
            : `Consulte o ranking de modelos de carros exclusivos do Quantos Carros para os totais oficiais SENATRAN (${competenciaRotulo}).`;
        })(),
      },
      {
        pergunta: "Este ranking mistura carros e motos exclusivas?",
        resposta:
          "Não. Esta página ordena só modelos de carros exclusivos. Motos exclusivas têm ranking e painel próprios.",
      },
      {
        pergunta: "O ranking inclui entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM ficam de fora da tabela, dos destaques e das perguntas frequentes. Os totais seguem o índice oficial SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de modelos de carros exclusivos?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de modelos de carros exclusivos — com os mesmos dados oficiais e sem entradas genéricas.",
      },
    ];
    const linksOutrosRankModelosCarrosExc = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../exclusivos/carros/",
        rotulo: "Carros exclusivos",
      },
      {
        href: "../marcas-carros-exclusivos/",
        rotulo: "Marcas de carros exclusivos",
      },
      {
        href: "../cidades-carros-exclusivos/",
        rotulo: "Cidades com mais carros exclusivos",
      },
      {
        href: "../estados-carros-exclusivos/",
        rotulo: "Estados com mais carros exclusivos",
      },
      {
        href: "../modelos-mais-registrados/",
        rotulo: "Modelos mais registrados",
      },
      {
        href: "../modelos-motos-exclusivas/",
        rotulo: "Modelos de motos exclusivas",
      },
      {
        href: "../marcas-motos-exclusivas/",
        rotulo: "Marcas de motos exclusivas",
      },
      {
        href: "../cidades-motos-exclusivas/",
        rotulo: "Cidades com mais motos exclusivas",
      },
      {
        href: "../estados-motos-exclusivas/",
        rotulo: "Estados com mais motos exclusivas",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("modelos-carros-exclusivos") &&
          !l.href.includes("marcas-carros-exclusivos") &&
          !l.href.includes("cidades-carros-exclusivos") &&
          !l.href.includes("estados-carros-exclusivos") &&
          !l.href.includes("modelos-mais-registrados") &&
          !l.href.includes("modelos-motos-exclusivas") &&
          !l.href.includes("marcas-motos-exclusivas") &&
          !l.href.includes("cidades-motos-exclusivas") &&
          !l.href.includes("estados-motos-exclusivas"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../modelos/", rotulo: "Diretório de modelos" },
      { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
    ];
    const secoesExtra = [
      {
        titulo: "Outros rankings",
        links: linksOutrosRankModelosCarrosExc,
      },
    ];
    if (marcasNoRanking.length) {
      secoesExtra.push({
        titulo: "Marcas neste ranking",
        links: marcasNoRanking.map((m) => ({
          href: slugsMarcaComPagina.has(m.marcaSlug)
            ? `../../marca/${m.marcaSlug}/`
            : `../../#/marca/${m.marcaSlug}`,
          rotulo: m.marcaNome,
        })),
      });
    }
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            `${lider.marcaNome} ${lider.nome}`,
            null,
            "carros exclusivos",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking?tipo=modelos&exclusivas=carros&com_modelo=1",
          rotulo: "Abrir ranking interativo de modelos de carros exclusivos →",
        },
      ],
      destaquesTitulo: "Modelos de carros exclusivos por frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Modelos de carros exclusivos", url: canonical },
      ],
      secoesExtra,
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking?tipo=modelos&exclusivas=carros&com_modelo=1",
            rotulo: "Painel de modelos exclusivos",
          },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ],
        linksOutrosRankModelosCarrosExc,
      ),
      faq,
      datasetNome: `Modelos de carros exclusivos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/modelos-carros-exclusivos/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— /rankings/modelos-motos-exclusivas/ ———
  {
    // Mesmo catálogo `MARCAS_MOTOS_EXCLUSIVAS` de
    // `/rankings/marcas-motos-exclusivas/` — só motos (nunca carros).
    // Sempre sem `"Sem modelo informado"`.
    const lista = topModelosMotosExclusivas(indice, TOP_RANKINGS_ESPECIFICOS);
    const totalEx = exclusivosMotosMarcas.reduce((s, m) => s + m.total, 0);
    const lider = lista[0];
    const chavesModeloNacional = new Set(
      modelosSel.map((m) => `${m.marcaSlug}/${m.slug}`),
    );
    const slugsMarcaComPagina = new Set(marcasSel.map((m) => m.slug));
    const h1 = "Modelos de motos exclusivas mais registrados no Brasil";
    const lead = `Top ${formatarNumero(lista.length)} modelos de motos exclusivas e de luxo registrados no Brasil em ${competenciaRotulo} (SENATRAN) — Harley-Davidson, Ducati, Triumph e outros do catálogo de motos exclusivas. Recorte só de motos: carros exclusivos ficam em página separada. Sem entradas genéricas do RENAVAM.`;
    const descricao = lider
      ? `Modelos de motos exclusivas no Brasil (${competenciaRotulo}): ${lider.marcaNome} ${lider.nome} lidera com ${formatarNumero(lider.total)}.`
      : `Modelos de motos exclusivas e de luxo mais registrados no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/rankings/modelos-motos-exclusivas/`;
    const titulo =
      "Modelos de motos exclusivas no Brasil — Ranking SENATRAN | Quantos Carros";
    const destaques = lista.map((m, i) => {
      const pctEx = totalEx > 0 ? (m.total / totalEx) * 100 : 0;
      const pctMarca = m.marcaTotal > 0 ? (m.total / m.marcaTotal) * 100 : 0;
      const href = hrefModelo(m.marcaSlug, m.slug, {
        chavesModeloNacional,
        profundidade: 2,
      });
      return {
        rotulo: `${i + 1}. ${m.marcaNome} ${m.nome}`,
        total: m.total,
        quantidade: `${formatarNumero(m.total)} · ${m.marcaNome} · ${formatarParticipacao(pctMarca)}% da marca · ${formatarParticipacao(pctEx)}% das motos exclusivas`,
        ...(href ? { href } : {}),
      };
    });
    const marcasNoRanking = [
      ...new Map(lista.map((m) => [m.marcaSlug, m])).values(),
    ].sort(
      (a, b) =>
        b.marcaTotal - a.marcaTotal || a.marcaSlug.localeCompare(b.marcaSlug),
    );
    const faq = [
      {
        pergunta:
          "Quais modelos de motos de luxo têm mais registros no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${lider.marcaNome} ${lider.nome} lidera o ranking de modelos de motos exclusivas com ${formatarNumero(lider.total)} veículos — ${formatarParticipacao(totalEx > 0 ? (lider.total / totalEx) * 100 : 0)}% do recorte de motos exclusivas.`
          : "Consulte o ranking de modelos de motos exclusivas do Quantos Carros.",
      },
      {
        pergunta:
          "Quais motos Harley-Davidson, Ducati e Triumph são mais comuns no Brasil?",
        resposta: (() => {
          const alvos = [
            { marca: "triumph", modelo: /tiger/i },
            { marca: "harley-davidson", modelo: /xl883n/i },
            { marca: "ducati", modelo: /mts/i },
            { marca: "triumph", modelo: /scrambler/i },
          ];
          const trechos = [];
          for (const alvo of alvos) {
            const m = lista.find(
              (x) => x.marcaSlug === alvo.marca && alvo.modelo.test(x.nome),
            );
            if (m) {
              trechos.push(
                `${m.marcaNome} ${m.nome} (${formatarNumero(m.total)})`,
              );
            }
          }
          return trechos.length
            ? `No recorte de motos exclusivas da SENATRAN (${competenciaRotulo}): ${trechos.join("; ")}. O ranking lista os 50 modelos com mais registros — sem misturar carros e sem entradas genéricas do RENAVAM.`
            : `Consulte o ranking de modelos de motos exclusivas do Quantos Carros para os totais oficiais SENATRAN (${competenciaRotulo}).`;
        })(),
      },
      {
        pergunta: "Este ranking mistura carros e motos exclusivas?",
        resposta:
          "Não. Esta página ordena só modelos de motos exclusivas. Carros exclusivos têm ranking e painel próprios.",
      },
      {
        pergunta: "O ranking inclui entradas genéricas do RENAVAM?",
        resposta:
          "Não. Modelos sem nome útil no RENAVAM ficam de fora da tabela, dos destaques e das perguntas frequentes. Os totais seguem o índice oficial SENATRAN.",
      },
      {
        pergunta:
          "Posso abrir o ranking interativo de modelos de motos exclusivas?",
        resposta:
          "Sim. Use o botão Abrir ranking interativo de modelos de motos exclusivas — com os mesmos dados oficiais e sem entradas genéricas.",
      },
    ];
    const linksOutrosRankModelosMotosExc = [
      { href: "../", rotulo: "Hub de rankings" },
      {
        href: "../../exclusivos/motos/",
        rotulo: "Motos exclusivas",
      },
      {
        href: "../marcas-motos-exclusivas/",
        rotulo: "Marcas de motos exclusivas",
      },
      {
        href: "../cidades-motos-exclusivas/",
        rotulo: "Cidades com mais motos exclusivas",
      },
      {
        href: "../estados-motos-exclusivas/",
        rotulo: "Estados com mais motos exclusivas",
      },
      {
        href: "../modelos-mais-registrados/",
        rotulo: "Modelos mais registrados",
      },
      {
        href: "../modelos-carros-exclusivos/",
        rotulo: "Modelos de carros exclusivos",
      },
      {
        href: "../marcas-carros-exclusivos/",
        rotulo: "Marcas de carros exclusivos",
      },
      {
        href: "../cidades-carros-exclusivos/",
        rotulo: "Cidades com mais carros exclusivos",
      },
      {
        href: "../estados-carros-exclusivos/",
        rotulo: "Estados com mais carros exclusivos",
      },
      ...linksRankingsEspecificos(2).filter(
        (l) =>
          !l.href.includes("modelos-motos-exclusivas") &&
          !l.href.includes("marcas-motos-exclusivas") &&
          !l.href.includes("cidades-motos-exclusivas") &&
          !l.href.includes("estados-motos-exclusivas") &&
          !l.href.includes("modelos-mais-registrados") &&
          !l.href.includes("modelos-carros-exclusivos") &&
          !l.href.includes("marcas-carros-exclusivos") &&
          !l.href.includes("cidades-carros-exclusivos") &&
          !l.href.includes("estados-carros-exclusivos"),
      ),
      { href: "../../brasil/", rotulo: "Brasil" },
      { href: "../../modelos/", rotulo: "Diretório de modelos" },
      { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
    ];
    const secoesExtra = [
      {
        titulo: "Outros rankings",
        links: linksOutrosRankModelosMotosExc,
      },
    ];
    if (marcasNoRanking.length) {
      secoesExtra.push({
        titulo: "Marcas neste ranking",
        links: marcasNoRanking.map((m) => ({
          href: slugsMarcaComPagina.has(m.marcaSlug)
            ? `../../marca/${m.marcaSlug}/`
            : `../../#/marca/${m.marcaSlug}`,
          rotulo: m.marcaNome,
        })),
      });
    }
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? 0,
      rotuloNumero: lider
        ? rotuloKpiPrimeiroColocado(
            `${lider.marcaNome} ${lider.nome}`,
            null,
            "motos exclusivas",
          )
        : "Total de veículos",
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../../#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1",
          rotulo: "Abrir ranking interativo de modelos de motos exclusivas →",
        },
      ],
      destaquesTitulo: "Modelos de motos exclusivas por frota",
      destaques,
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Rankings", url: `${URL_BASE}/rankings/` },
        { nome: "Modelos de motos exclusivas", url: canonical },
      ],
      secoesExtra,
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../", rotulo: "Rankings" },
          { href: "../../brasil/", rotulo: "Brasil" },
          {
            href: "../../#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1",
            rotulo: "Painel de modelos exclusivos",
          },
          { href: "../../exclusivos/motos/", rotulo: "Motos exclusivas" },
          { href: "../../exclusivos/carros/", rotulo: "Carros exclusivos" },
        ],
        linksOutrosRankModelosMotosExc,
      ),
      faq,
      datasetNome: `Modelos de motos exclusivas no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(
      join(dirDist, "rankings/modelos-motos-exclusivas/index.html"),
      html,
    );
    pushUrl(canonical, "0.8");
    nRankings += 1;
  }

  // ——— Comparar (exemplos reais) ———
  {
    const topCidCmp = [...cidadesSel]
      .sort((a, b) => b.total - a.total || a.codigo.localeCompare(b.codigo))
      .slice(0, 3);
    const modelosCmp = topModelosNacionais(indice, 6).filter(
      (m) => !MARCAS_MOTOS_EXCLUSIVAS.includes(m.marcaSlug),
    );
    // Preferir modelos de volume (Gol, Uno…) — exclui marcas só de motos exclusivas
    const paresModelos = modelosCmp.slice(0, 3);
    const marcasCmp = selecionarMarcas(indice.marcas, {
      topN: 3,
      iconicas: [],
    }).slice(0, 3);

    const codigosCmp = topCidCmp.map((c) => c.codigo);
    const hashCidades =
      codigosCmp.length >= 2
        ? `#/comparar?cidades=${codigosCmp.join(",")}`
        : "#/comparar";
    const hashMarcas =
      marcasCmp.length >= 2
        ? `#/comparar/marcas?itens=${marcasCmp.map((m) => m.slug).join(",")}`
        : "#/comparar/marcas";
    const hashModelos =
      paresModelos.length >= 2
        ? `#/comparar/modelos?itens=${paresModelos
            .slice(0, 2)
            .map((m) => `${m.marcaSlug}/${m.slug}`)
            .join(",")}`
        : "#/comparar/modelos";

    const totalExemplo = topCidCmp[0]?.total ?? totalNacional;
    const h1 = "Comparar frota de veículos entre cidades e modelos no Brasil";
    const lead = `Exemplos reais com dados SENATRAN (${competenciaRotulo}) para comparar municípios, marcas e modelos no Quantos Carros.`;
    const nomesCid = topCidCmp
      .map((c) => `${c.nome} (${formatarNumero(c.total)})`)
      .join(", ");
    const descricao = `Compare frotas entre cidades e modelos no Brasil com dados SENATRAN (${competenciaRotulo}). Exemplos: ${nomesCid || "municípios líderes"}.`;
    const canonical = `${URL_BASE}/comparar/`;
    const titulo =
      "Comparar frota de veículos entre cidades e modelos no Brasil — Quantos Carros";
    const destaques = topCidCmp.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: c.total,
    }));
    const faq = [
      {
        pergunta: "Como comparar a frota de duas cidades?",
        resposta:
          codigosCmp.length >= 2
            ? `Abra o comparador de cidades com ${topCidCmp
                .map((c) => c.nome)
                .join(
                  " e ",
                )} (SENATRAN, ${competenciaRotulo}) ou escolha outros municípios no painel.`
            : "Abra o painel Comparar do Quantos Carros e selecione até 3 municípios.",
      },
      {
        pergunta: "Posso comparar marcas e modelos?",
        resposta:
          paresModelos.length >= 2
            ? `Sim. Exemplo com modelos reais: ${paresModelos
                .slice(0, 2)
                .map(
                  (m) =>
                    `${m.marcaNome} ${m.nome} (${formatarNumero(m.total)})`,
                )
                .join(
                  " × ",
                )}. Entradas genéricas do RENAVAM ficam de fora das listas.`
            : "Sim. Use as abas de marcas e modelos no painel Comparar.",
      },
      {
        pergunta: "De onde vêm os números?",
        resposta:
          "Dos dados abertos de frota por município (SENATRAN) e do índice marca/modelo RENAVAM processado pelo Quantos Carros.",
      },
    ];
    const linksExemplos = [];
    for (const c of topCidCmp) {
      const slug = slugPorCodigo.get(c.codigo) ?? c.slug;
      if (slug) {
        linksExemplos.push({
          href: `../cidade/${slug}/`,
          rotulo: `Página de ${c.nome}`,
        });
      }
    }
    if (marcasCmp[0]) {
      linksExemplos.push({
        href: `../marca/${marcasCmp[0].slug}/`,
        rotulo: `Marca ${marcasCmp[0].nome}`,
      });
    }
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: totalExemplo,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: `../${hashCidades}`,
          rotulo: "Comparar cidades no painel →",
        },
        {
          href: `../${hashMarcas}`,
          rotulo: "Comparar marcas no painel →",
        },
        {
          href: `../${hashModelos}`,
          rotulo: "Comparar modelos no painel →",
        },
        {
          href: "../#/comparar",
          rotulo: "Abrir painel interativo completo →",
        },
      ],
      destaquesTitulo: "Exemplos de cidades (frota real)",
      destaques,
      breadcrumb: [breadcrumbInicio(), { nome: "Comparar", url: canonical }],
      secaoExtra:
        paresModelos.length > 0
          ? {
              titulo: "Exemplos de modelos (sem genéricos)",
              links: paresModelos.map((m) => ({
                href: `../${hashModelos}`,
                rotulo: `${m.marcaNome} ${m.nome} (${formatarNumero(m.total)})`,
              })),
            }
          : undefined,
      links: [
        { href: "../brasil/", rotulo: "Brasil" },
        {
          href: "../brasil/historico/",
          rotulo: "Evolução histórica no Brasil",
        },
        { href: "../rankings/", rotulo: "Rankings" },
        { href: "../exclusivos/carros/", rotulo: "Carros exclusivos" },
        { href: "../exclusivos/motos/", rotulo: "Motos exclusivas" },
        ...linksDiretoriosSeoTopoFunil(1),
        ...linksExemplos,
      ],
      faq,
      datasetNome: `Comparativos de frota no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "comparar/index.html"), html);
    pushUrl(canonical, "0.85");
  }

  // ——— Hub /marcas/ (populares + exclusivos carros ≠ motos) ———
  {
    const slugsComPagina = new Set(marcasSel.map((m) => m.slug));
    const populares = marcasSel.filter(
      (m) => !ehMarcaCarroExclusivo(m.slug) && !ehMarcaMotoExclusiva(m.slug),
    );
    const carrosExcHub = exclusivosCarrosMarcas.filter((m) =>
      slugsComPagina.has(m.slug),
    );
    const motosExcHub = exclusivosMotosMarcas.filter((m) =>
      slugsComPagina.has(m.slug),
    );
    const lider = populares[0] ?? marcasSel[0];
    const totalHub = marcasSel.reduce((s, m) => s + (Number(m.total) || 0), 0);
    const h1 = "Marcas de veículos registrados no Brasil";
    const lead = `Diretório das principais marcas da frota SENATRAN (${competenciaRotulo}): populares, carros exclusivos e motos exclusivas em seções separadas.`;
    const descricao = lider
      ? `Principais marcas de veículos no Brasil (${competenciaRotulo}, SENATRAN). ${lider.nome} lidera o recorte popular com ${formatarNumero(lider.total)} unidades. Carros e motos exclusivas ficam em listas distintas.`
      : `Principais marcas de veículos registrados no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/marcas/`;
    const titulo =
      "Marcas de veículos registrados no Brasil — SENATRAN | Quantos Carros";
    const destaques = populares.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: m.nome,
      total: m.total,
    }));
    const faq = [
      {
        pergunta: "Quais marcas de carros existem no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o diretório lista ${formatarNumero(marcasSel.length)} marcas com página estática. No recorte popular, ${lider.nome} aparece com ${formatarNumero(lider.total)} veículos.`
          : "Consulte o painel de marcas do Quantos Carros.",
      },
      {
        pergunta: "Carros exclusivos e motos exclusivas aparecem juntos?",
        resposta:
          "Não. Carros exclusivos e motos exclusivas ficam em seções e páginas distintas — nunca misturados nas listas.",
      },
      {
        pergunta: "Como ver o ranking interativo de marcas?",
        resposta:
          "Use o botão Abrir painel interativo completo com os mesmos totais SENATRAN.",
      },
    ];
    const estadosOrdenados = [...porUf.values()].sort(
      (a, b) =>
        b.total - a.total ||
        a.uf.localeCompare(b.uf) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
    const secoesExtra = [
      {
        titulo: "Marcas populares",
        links: populares.map((m) => ({
          href: `../marca/${m.slug}/`,
          rotulo: `${m.nome} (${formatarNumero(m.total)})`,
        })),
      },
      {
        titulo: "Marcas por estado",
        links: estadosOrdenados.map((e) => ({
          href: `../estado/${e.uf.toLowerCase()}/marcas/`,
          rotulo: `${e.nome} (${e.uf})`,
        })),
      },
      {
        titulo: "Carros exclusivos",
        destaques: carrosExcHub.map((m) => ({
          rotulo: m.nome,
          total: m.total,
        })),
      },
      {
        titulo: "Páginas de carros exclusivos",
        links: [
          {
            href: "../exclusivos/carros/",
            rotulo: "Hub de carros exclusivos",
          },
          ...carrosExcHub.map((m) => ({
            href: `../marca/${m.slug}/`,
            rotulo: `${m.nome} (${formatarNumero(m.total)})`,
          })),
        ],
      },
      {
        titulo: "Motos exclusivas",
        destaques: motosExcHub.map((m) => ({
          rotulo: m.nome,
          total: m.total,
        })),
      },
      {
        titulo: "Páginas de motos exclusivas",
        links: [
          {
            href: "../exclusivos/motos/",
            rotulo: "Hub de motos exclusivas",
          },
          ...motosExcHub.map((m) => ({
            href: `../marca/${m.slug}/`,
            rotulo: `${m.nome} (${formatarNumero(m.total)})`,
          })),
        ],
      },
    ].filter(
      (s) =>
        (Array.isArray(s.links) && s.links.length > 0) ||
        (Array.isArray(s.destaques) && s.destaques.length > 0),
    );
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? totalHub,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../#/ranking?tipo=marcas",
      destaquesTitulo: "Principais marcas (volume)",
      destaques,
      breadcrumb: [breadcrumbInicio(), { nome: "Marcas", url: canonical }],
      secoesExtra,
      links: [
        { href: "../brasil/", rotulo: "Brasil" },
        { href: "../modelos/", rotulo: "Modelos" },
        { href: "../pesquisa/", rotulo: "Pesquisar frota" },
        { href: "../rankings/", rotulo: "Rankings" },
        { href: "../comparar/", rotulo: "Comparar frotas" },
        { href: "../exclusivos/carros/", rotulo: "Carros exclusivos" },
        { href: "../exclusivos/motos/", rotulo: "Motos exclusivas" },
      ],
      faq,
      datasetNome: `Marcas de veículos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "marcas/index.html"), html);
    pushUrl(canonical, "0.85");
  }

  // ——— Hub /modelos/ (sem "Sem modelo informado") ———
  {
    const modelosHub = modelosSel.filter((m) => !eModeloSemInformacao(m));
    const lider = modelosHub[0];
    const totalHub = modelosHub.reduce((s, m) => s + (Number(m.total) || 0), 0);
    const h1 = "Modelos de veículos registrados no Brasil";
    const lead = `Diretório dos principais modelos da frota SENATRAN (${competenciaRotulo}), sem entradas genéricas do RENAVAM.`;
    const descricao = lider
      ? `Principais modelos de veículos no Brasil (${competenciaRotulo}, SENATRAN). ${lider.marcaNome} ${lider.nome} lidera com ${formatarNumero(lider.total)} unidades — sem entradas genéricas do RENAVAM.`
      : `Principais modelos de veículos registrados no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/modelos/`;
    const titulo =
      "Modelos de veículos registrados no Brasil — SENATRAN | Quantos Carros";
    const destaques = modelosHub.slice(0, TOP_DESTAQUES).map((m) => ({
      rotulo: `${m.marcaNome} ${m.nome}`,
      total: m.total,
    }));
    const faq = [
      {
        pergunta: "Quais modelos de carros existem no Brasil?",
        resposta: lider
          ? `Segundo a SENATRAN (${competenciaRotulo}), o diretório lista ${formatarNumero(modelosHub.length)} modelos com página estática. O líder do recorte é ${lider.marcaNome} ${lider.nome} (${formatarNumero(lider.total)}).`
          : "Consulte a pesquisa do Quantos Carros.",
      },
      {
        pergunta: "As listas incluem entradas genéricas do RENAVAM?",
        resposta:
          "Não. Entradas genéricas do RENAVAM sem nome útil de modelo são omitidas deste diretório e das páginas de modelo.",
      },
      {
        pergunta: "Como pesquisar um modelo específico?",
        resposta:
          "Use o botão Abrir painel interativo completo para a pesquisa avançada com os mesmos dados SENATRAN.",
      },
    ];
    const estadosOrdenadosModelos = [...porUf.values()].sort(
      (a, b) =>
        b.total - a.total ||
        a.uf.localeCompare(b.uf) ||
        a.nome.localeCompare(b.nome, "pt-BR"),
    );
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: lider?.total ?? totalHub,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctaHref: "../#/pesquisa",
      destaquesTitulo: "Principais modelos (frota)",
      destaques,
      breadcrumb: [breadcrumbInicio(), { nome: "Modelos", url: canonical }],
      secoesExtra: [
        {
          titulo: "Todas as páginas de modelos",
          links: modelosHub.map((m) => ({
            href: `../modelo/${m.marcaSlug}/${m.slug}/`,
            rotulo: `${m.marcaNome} ${m.nome} (${formatarNumero(m.total)})`,
          })),
        },
        {
          titulo: "Modelos por estado",
          links: estadosOrdenadosModelos.map((e) => ({
            href: `../estado/${e.uf.toLowerCase()}/modelos/`,
            rotulo: `${e.nome} (${e.uf})`,
          })),
        },
      ],
      links: [
        { href: "../brasil/", rotulo: "Brasil" },
        { href: "../marcas/", rotulo: "Marcas" },
        { href: "../pesquisa/", rotulo: "Pesquisar frota" },
        { href: "../rankings/", rotulo: "Rankings" },
        { href: "../comparar/", rotulo: "Comparar frotas" },
      ],
      faq,
      datasetNome: `Modelos de veículos no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "modelos/index.html"), html);
    pushUrl(canonical, "0.85");
  }

  // ——— Hub /pesquisa/ (perguntas naturais → páginas reais) ———
  {
    const topCidPesq = [...cidadesSel]
      .sort((a, b) => b.total - a.total || a.codigo.localeCompare(b.codigo))
      .slice(0, 3);
    const marcaPesq =
      marcasSel.find(
        (m) => !ehMarcaCarroExclusivo(m.slug) && !ehMarcaMotoExclusiva(m.slug),
      ) ?? marcasSel[0];
    const marcaExcPesq = exclusivosCarrosMarcas.find((m) =>
      marcasSel.some((x) => x.slug === m.slug),
    );
    const motoExcPesq = exclusivosMotosMarcas.find((m) =>
      marcasSel.some((x) => x.slug === m.slug),
    );
    const cidadeLider = topCidPesq[0];
    const slugCidLider = cidadeLider
      ? (slugPorCodigo.get(cidadeLider.codigo) ?? cidadeLider.slug)
      : null;
    const h1 = "Pesquisar quantos carros existem por marca e cidade no Brasil";
    const lead = `Exemplos reais de buscas com dados SENATRAN (${competenciaRotulo}) — páginas estáticas e pesquisa interativa do Quantos Carros.`;
    const descricao = cidadeLider
      ? `Pesquise quantos carros existem por marca e cidade no Brasil (${competenciaRotulo}, SENATRAN). Exemplos: ${cidadeLider.nome}, marcas populares, carros exclusivos e motos exclusivas.`
      : `Pesquise quantos carros existem por marca e cidade no Brasil (${competenciaRotulo}, SENATRAN).`;
    const canonical = `${URL_BASE}/pesquisa/`;
    const titulo =
      "Pesquisar quantos carros existem por marca e cidade no Brasil — Quantos Carros";
    const destaques = topCidPesq.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      total: c.total,
    }));
    const qCidade = cidadeLider
      ? `quantos carros tem em ${cidadeLider.nome}`
      : "quantos carros tem no Brasil";
    const qMarca = marcaPesq
      ? `quantas ${marcaPesq.nome} existem no Brasil`
      : "quantas marcas existem no Brasil";
    const qMarcaCidade =
      marcaPesq && cidadeLider
        ? `${marcaPesq.nome} em ${cidadeLider.nome}`
        : "marca e cidade no Brasil";
    const faq = [
      {
        pergunta:
          "Como pesquisar quantos carros existem por marca e cidade no Brasil?",
        resposta:
          "Use a pesquisa avançada do Quantos Carros ou abra as páginas estáticas de cidade, marca e exclusivos com os totais SENATRAN.",
      },
      {
        pergunta: cidadeLider
          ? `Quantos carros tem em ${cidadeLider.nome}?`
          : "Quantos carros tem no Brasil?",
        resposta: cidadeLider
          ? `Segundo a SENATRAN (${competenciaRotulo}), ${cidadeLider.nome} (${cidadeLider.uf}) tem ${formatarNumero(cidadeLider.total)} veículos registrados.`
          : `Segundo a SENATRAN (${competenciaRotulo}), a frota nacional soma ${formatarNumero(totalNacional)} veículos.`,
      },
      {
        pergunta: "Posso buscar carros exclusivos e motos exclusivas?",
        resposta:
          "Sim. Carros exclusivos e motos exclusivas têm hubs e painéis separados — nunca misturados na mesma lista.",
      },
    ];
    const exemplosLinks = [];
    if (slugCidLider && cidadeLider) {
      exemplosLinks.push({
        href: `../cidade/${slugCidLider}/`,
        rotulo: `Quantos carros tem em ${cidadeLider.nome}?`,
      });
    }
    if (marcaPesq) {
      exemplosLinks.push({
        href: `../marca/${marcaPesq.slug}/`,
        rotulo: `Quantas ${marcaPesq.nome} existem no Brasil?`,
      });
    }
    if (marcaExcPesq) {
      exemplosLinks.push({
        href: `../marca/${marcaExcPesq.slug}/`,
        rotulo: `Quantas ${marcaExcPesq.nome} (carro exclusivo) existem?`,
      });
    }
    exemplosLinks.push({
      href: "../exclusivos/carros/",
      rotulo: "Carros exclusivos e raros no Brasil",
    });
    exemplosLinks.push({
      href: "../exclusivos/motos/",
      rotulo: "Motos exclusivas e raras no Brasil",
    });
    if (motoExcPesq) {
      exemplosLinks.push({
        href: `../marca/${motoExcPesq.slug}/`,
        rotulo: `Quantas ${motoExcPesq.nome} (moto exclusiva) existem?`,
      });
    }
    exemplosLinks.push({
      href: "../brasil/historico/",
      rotulo: "Evolução da frota no Brasil",
    });
    exemplosLinks.push({
      href: "../estado/sp/historico/",
      rotulo: "Evolução da frota em São Paulo",
    });
    exemplosLinks.push({
      href: `../#/pesquisa?q=${encodeURIComponent(qCidade)}`,
      rotulo: `Pesquisar: ${qCidade}`,
    });
    exemplosLinks.push({
      href: `../#/pesquisa?q=${encodeURIComponent(qMarca)}`,
      rotulo: `Pesquisar: ${qMarca}`,
    });
    exemplosLinks.push({
      href: `../#/pesquisa?q=${encodeURIComponent(qMarcaCidade)}`,
      rotulo: `Pesquisar: ${qMarcaCidade}`,
    });
    const secoesExtraPesquisa = [
      {
        titulo: "Perguntas naturais com páginas reais",
        links: exemplosLinks,
      },
      {
        titulo: "Distribuição da frota nacional",
        // Histórico nacional já está nos exemplos naturais acima.
        links: linksBrasilTematicos("raiz").filter(
          (l) => !String(l.href).endsWith("historico/"),
        ),
      },
      {
        titulo: "Diretórios e navegação",
        links: [
          { href: "../marcas/", rotulo: "Diretório de marcas" },
          { href: "../modelos/", rotulo: "Diretório de modelos" },
          { href: "../brasil/", rotulo: "Frota nacional" },
          { href: "../mapa-do-site/", rotulo: "Mapa do site" },
        ],
      },
    ];
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: cidadeLider?.total ?? totalNacional,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [
        {
          href: "../#/pesquisa",
          rotulo: "Abrir pesquisa avançada →",
        },
        {
          href: `../#/pesquisa?q=${encodeURIComponent("pesquisar quantos carros existem por marca e cidade no Brasil")}`,
          rotulo: "Buscar por marca e cidade →",
        },
      ],
      destaquesTitulo: "Exemplos de frota municipal",
      destaques,
      breadcrumb: [breadcrumbInicio(), { nome: "Pesquisa", url: canonical }],
      secoesExtra: secoesExtraPesquisa,
      links: linksRodapeSemDuplicarSecao(
        [
          { href: "../brasil/", rotulo: "Brasil" },
          ...linksBrasilTematicos("raiz"),
          { href: "../marcas/", rotulo: "Marcas" },
          { href: "../modelos/", rotulo: "Modelos" },
          { href: "../rankings/", rotulo: "Rankings" },
          { href: "../comparar/", rotulo: "Comparar frotas" },
        ],
        linksDeSecoesExtra(secoesExtraPesquisa),
      ),
      faq,
      datasetNome: `Pesquisa de frota no Brasil (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "pesquisa/index.html"), html);
    pushUrl(canonical, "0.85");
  }

  // ——— Hub /mapa-do-site/ (índice enxuto — sem milhares de cidades) ———
  {
    const estadosOrdenados = [...porUf.values()].sort(
      (a, b) =>
        a.nome.localeCompare(b.nome, "pt-BR") || a.uf.localeCompare(b.uf),
    );
    const linksBrasilNacional = [
      { href: "../brasil/", rotulo: "Frota nacional (Brasil)" },
      { href: "../brasil/historico/", rotulo: "Histórico / evolução da frota" },
      { href: "../brasil/cores/", rotulo: "Cores mais comuns" },
      {
        href: "../brasil/combustivel/",
        rotulo: "Combustível (elétricos, flex, gasolina…)",
      },
      {
        href: "../brasil/ano-fabricacao/",
        rotulo: "Ano de fabricação / idade da frota",
      },
      {
        href: "../brasil/tipos-de-veiculos/",
        rotulo: "Tipos de veículo",
      },
      { href: "../rankings/", rotulo: "Rankings de cidades e estados" },
      {
        href: "../rankings/cidades-carros-exclusivos/",
        rotulo: "Cidades com mais carros exclusivos",
      },
      {
        href: "../rankings/estados-carros-exclusivos/",
        rotulo: "Estados com mais carros exclusivos",
      },
      {
        href: "../rankings/marcas-carros-exclusivos/",
        rotulo: "Marcas de carros exclusivos",
      },
      {
        href: "../rankings/modelos-carros-exclusivos/",
        rotulo: "Modelos de carros exclusivos",
      },
      {
        href: "../rankings/modelos-motos-exclusivas/",
        rotulo: "Modelos de motos exclusivas",
      },
      {
        href: "../rankings/marcas-motos-exclusivas/",
        rotulo: "Marcas de motos exclusivas",
      },
      {
        href: "../rankings/cidades-motos-exclusivas/",
        rotulo: "Cidades com mais motos exclusivas",
      },
      {
        href: "../rankings/estados-motos-exclusivas/",
        rotulo: "Estados com mais motos exclusivas",
      },
      {
        href: "../rankings/cidades-menos-carros/",
        rotulo: "Cidades com menos carros",
      },
      {
        href: "../rankings/estados-menos-carros/",
        rotulo: "Estados com menos carros",
      },
      {
        href: "../rankings/estados-carros-por-habitante/",
        rotulo: "Estados: carros por habitante",
      },
      {
        href: "../rankings/estados-proporcao-carros/",
        rotulo: "Estados: proporção de carros na frota",
      },
      {
        href: "../rankings/cidades-proporcao-carros/",
        rotulo: "Cidades: proporção de carros na frota",
      },
      {
        href: "../rankings/estados-veiculos-por-habitante/",
        rotulo: "Estados: veículos por habitante",
      },
      {
        href: "../rankings/cidades-veiculos-por-habitante/",
        rotulo: "Cidades: veículos por habitante",
      },
      {
        href: "../rankings/estados-mais-motos/",
        rotulo: "Estados com mais motos",
      },
      {
        href: "../rankings/estados-motos-por-habitante/",
        rotulo: "Estados: motos por habitante",
      },
      {
        href: "../rankings/estados-proporcao-motos/",
        rotulo: "Estados: proporção de motos na frota",
      },
      {
        href: "../rankings/cidades-proporcao-motos/",
        rotulo: "Cidades: proporção de motos na frota",
      },
      {
        href: "../rankings/motos-por-habitante/",
        rotulo: "Motos por habitante",
      },
      {
        href: "../rankings/cidades-mais-caminhoes/",
        rotulo: "Cidades com mais caminhões",
      },
      {
        href: "../rankings/estados-mais-caminhoes/",
        rotulo: "Estados com mais caminhões",
      },
      {
        href: "../rankings/estados-proporcao-caminhoes/",
        rotulo: "Estados: proporção de caminhões na frota",
      },
      {
        href: "../rankings/cidades-proporcao-caminhoes/",
        rotulo: "Cidades: proporção de caminhões na frota",
      },
      {
        href: "../rankings/cidades-mais-caminhonetes/",
        rotulo: "Cidades com mais caminhonetes",
      },
      {
        href: "../rankings/estados-mais-caminhonetes/",
        rotulo: "Estados com mais caminhonetes",
      },
      {
        href: "../rankings/estados-proporcao-caminhonetes/",
        rotulo: "Estados: proporção de caminhonetes na frota",
      },
      {
        href: "../rankings/cidades-proporcao-caminhonetes/",
        rotulo: "Cidades: proporção de caminhonetes na frota",
      },
      {
        href: "../rankings/cidades-mais-onibus/",
        rotulo: "Cidades com mais ônibus",
      },
      {
        href: "../rankings/estados-mais-onibus/",
        rotulo: "Estados com mais ônibus",
      },
      {
        href: "../rankings/estados-proporcao-onibus/",
        rotulo: "Estados: proporção de ônibus na frota",
      },
      {
        href: "../rankings/cidades-proporcao-onibus/",
        rotulo: "Cidades: proporção de ônibus na frota",
      },
      {
        href: "../rankings/cidades-veiculos-eletricos/",
        rotulo: "Cidades com maior participação de elétricos",
      },
      {
        href: "../rankings/estados-veiculos-eletricos/",
        rotulo: "Estados com maior participação de elétricos",
      },
      {
        href: "../rankings/estados-proporcao-eletricos/",
        rotulo: "Estados: proporção de elétricos e híbridos",
      },
      {
        href: "../rankings/cidades-proporcao-eletricos/",
        rotulo: "Cidades: proporção de elétricos e híbridos",
      },
      {
        href: "../rankings/estados-proporcao-diesel/",
        rotulo: "Estados: proporção de veículos a diesel",
      },
      {
        href: "../rankings/estados-proporcao-flex/",
        rotulo: "Estados: proporção de veículos flex",
      },
      {
        href: "../rankings/estados-proporcao-gasolina/",
        rotulo: "Estados: proporção de veículos a gasolina",
      },
      {
        href: "../rankings/cidades-proporcao-gasolina/",
        rotulo: "Cidades: proporção de veículos a gasolina",
      },
      {
        href: "../rankings/cidades-proporcao-flex/",
        rotulo: "Cidades: proporção de veículos flex",
      },
      {
        href: "../rankings/cidades-proporcao-diesel/",
        rotulo: "Cidades: proporção de veículos a diesel",
      },
      {
        href: "../rankings/cidades-crescimento-frota/",
        rotulo: "Cidades onde a frota mais cresceu",
      },
      {
        href: "../rankings/estados-crescimento-frota/",
        rotulo: "Estados onde a frota mais cresceu",
      },
      {
        href: "../rankings/estados-frota-mais-nova/",
        rotulo: "Estados com a frota mais nova",
      },
      {
        href: "../rankings/estados-frota-mais-antiga/",
        rotulo: "Estados com a frota mais antiga",
      },
      {
        href: "../rankings/cidades-frota-mais-nova/",
        rotulo: "Cidades com a frota mais nova",
      },
      {
        href: "../rankings/cidades-frota-mais-antiga/",
        rotulo: "Cidades com a frota mais antiga",
      },
      {
        href: "../rankings/modelos-mais-registrados/",
        rotulo: "Modelos mais registrados",
      },
      { href: "../comparar/", rotulo: "Comparar frotas" },
    ];
    const linksExclusivos = [
      {
        href: "../exclusivos/carros/",
        rotulo: "Carros exclusivos",
      },
      {
        href: "../exclusivos/motos/",
        rotulo: "Motos exclusivas",
      },
    ];
    const linksRegioes = REGIOES.flatMap((r) => [
      {
        href: `../regiao/${r.slug}/`,
        rotulo: `Região ${r.nome}`,
      },
      {
        href: `../regiao/${r.slug}/historico/`,
        rotulo: `Histórico — ${r.nome}`,
      },
    ]);
    const linksEstados = estadosOrdenados.flatMap((e) => {
      const uf = e.uf.toLowerCase();
      return [
        {
          href: `../estado/${uf}/`,
          rotulo: `${e.nome} (${e.uf})`,
        },
        {
          href: `../estado/${uf}/historico/`,
          rotulo: `Histórico — ${e.nome}`,
        },
      ];
    });
    const linksMapaInterativo = [
      { href: "../", rotulo: "Abrir mapa interativo" },
    ];
    const linksDiretoriosMapa = linksDiretoriosSeoTopoFunil(1);
    const secoesExtraMapa = [
      {
        titulo: "Brasil e temas nacionais",
        links: linksBrasilNacional,
      },
      {
        titulo: "Marcas, modelos e pesquisa",
        links: linksDiretoriosMapa,
      },
      {
        titulo: "Exclusivos",
        links: linksExclusivos,
      },
      {
        titulo: "Regiões",
        links: linksRegioes,
      },
      {
        titulo: "Estados",
        links: linksEstados,
      },
      {
        titulo: "Acesso ao mapa interativo",
        links: linksMapaInterativo,
      },
    ];
    const h1 = "Mapa do site";
    const lead = `Índice das páginas estáticas do Quantos Carros com dados SENATRAN (${competenciaRotulo}) — Brasil, diretórios de marcas e modelos, pesquisa, regiões, estados, exclusivos e o mapa interativo.`;
    const descricao = `Mapa do site do Quantos Carros: navegue pelas páginas estáticas de Brasil, marcas, modelos, pesquisa, regiões, estados, carros exclusivos, motos exclusivas, rankings e o mapa interativo (SENATRAN, ${competenciaRotulo}).`;
    const canonical = `${URL_BASE}/mapa-do-site/`;
    const titulo = `Mapa do site — ${NOME_SITE}`;
    const faq = [
      {
        pergunta: "O que há neste mapa do site?",
        resposta:
          "Links para as páginas estáticas principais: frota nacional e temas, diretório de marcas, diretório de modelos, pesquisar frota, exclusivos (carros e motos em páginas separadas), as 5 regiões IBGE, os 27 estados e o mapa interativo.",
      },
      {
        pergunta: "Carros exclusivos e motos exclusivas ficam misturados?",
        resposta:
          "Não. Carros exclusivos e motos exclusivas têm hubs separados — nunca na mesma lista de marcas.",
      },
      {
        pergunta: "Como abrir o mapa interativo?",
        resposta:
          "Use o link Abrir mapa interativo neste índice ou o botão Abrir painel interativo completo para a home do Quantos Carros.",
      },
    ];
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo,
      descricao,
      canonical,
      h1,
      lead,
      total: totalNacional,
      competenciaRotulo,
      fonteNome,
      fonteUrl,
      ctas: [],
      destaquesTitulo: "Destaques",
      destaques: [],
      breadcrumb: [
        breadcrumbInicio(),
        { nome: "Mapa do site", url: canonical },
      ],
      secoesExtra: secoesExtraMapa,
      links: linksRodapeSemDuplicarSecao(
        [
          ...linksDiretoriosSeoTopoFunil(1),
          { href: "../#/pesquisa", rotulo: "Pesquisa avançada" },
        ],
        linksDeSecoesExtra(secoesExtraMapa),
      ),
      faq,
      datasetNome: `Mapa do site — páginas SEO do Quantos Carros (${competenciaRotulo})`,
      datasetDescricao: descricao,
      temporalCoverage: mes,
    });
    escreverArquivo(join(dirDist, "mapa-do-site/index.html"), html);
    pushUrl(canonical, "0.7");
  }

  const sitemap = montarSitemap(urls, lastmod);
  escreverArquivo(join(dirDist, "sitemap.xml"), sitemap);

  return {
    brasil: 1,
    brasilTematicas: nBrasilTematicas,
    estados: nEstados,
    estadoCombustivel: nEstadoCombustivel,
    estadoCores: nEstadoCores,
    estadoAnoFabricacao: nEstadoAnoFabricacao,
    estadoTipos: nEstadoTipos,
    estadoHistorico: nEstadoHistorico,
    estadoMarcas: nEstadoMarcas,
    estadoModelos: nEstadoModelos,
    regioes: nRegioes,
    regiaoMarcas: nRegiaoMarcas,
    regiaoModelos: nRegiaoModelos,
    regiaoCombustivel: nRegiaoCombustivel,
    regiaoCores: nRegiaoCores,
    regiaoAnoFabricacao: nRegiaoAnoFabricacao,
    regiaoTipos: nRegiaoTipos,
    regiaoHistorico: nRegiaoHistorico,
    cidades: nCidades,
    marcas: nMarcas,
    modelos: nModelos,
    modeloEstados: nModeloEstados,
    modeloCidades: nModeloCidades,
    marcaCidades: nMarcaCidades,
    marcaEstados: nMarcaEstados,
    marcaRegioes: nMarcaRegioes,
    exclusivosCarros:
      1 + nExclusivosCarrosRegiao + nExclusivosCarrosUf + nExclusivosCarrosCid,
    exclusivosMotos:
      1 + nExclusivosMotosRegiao + nExclusivosMotosUf + nExclusivosMotosCid,
    exclusivosCarrosUf: nExclusivosCarrosUf,
    exclusivosMotosUf: nExclusivosMotosUf,
    exclusivosCarrosCid: nExclusivosCarrosCid,
    exclusivosMotosCid: nExclusivosMotosCid,
    exclusivosCarrosRegiao: nExclusivosCarrosRegiao,
    exclusivosMotosRegiao: nExclusivosMotosRegiao,
    rankings: nRankings,
    comparar: 1,
    hubMarcas: 1,
    hubModelos: 1,
    hubPesquisa: 1,
    mapaDoSite: 1,
    urls: urls.length,
    lastmod,
    mes,
  };
}

function main() {
  const inicio = Date.now();
  const stats = gerarSeoEstatico();
  const ms = Date.now() - inicio;
  console.log(
    `SEO estático: brasil=${stats.brasil} brasilTematicas=${stats.brasilTematicas} estados=${stats.estados} estadoCombustivel=${stats.estadoCombustivel} estadoCores=${stats.estadoCores} estadoAnoFabricacao=${stats.estadoAnoFabricacao} estadoTipos=${stats.estadoTipos} estadoHistorico=${stats.estadoHistorico} estadoMarcas=${stats.estadoMarcas} estadoModelos=${stats.estadoModelos} regioes=${stats.regioes} regiaoMarcas=${stats.regiaoMarcas} regiaoModelos=${stats.regiaoModelos} regiaoCombustivel=${stats.regiaoCombustivel} regiaoCores=${stats.regiaoCores} regiaoAnoFabricacao=${stats.regiaoAnoFabricacao} regiaoTipos=${stats.regiaoTipos} regiaoHistorico=${stats.regiaoHistorico} cidades=${stats.cidades} marcas=${stats.marcas} modelos=${stats.modelos} modelo×estado=${stats.modeloEstados} modelo×cidade=${stats.modeloCidades} marca×cidade=${stats.marcaCidades} marca×estado=${stats.marcaEstados} marca×regiao=${stats.marcaRegioes} exclusivos=${stats.exclusivosCarros + stats.exclusivosMotos} exclusivosRegiao=${stats.exclusivosCarrosRegiao + stats.exclusivosMotosRegiao} exclusivosUf=${stats.exclusivosCarrosUf + stats.exclusivosMotosUf} exclusivosCid=${stats.exclusivosCarrosCid + stats.exclusivosMotosCid} rankings=${stats.rankings} comparar=${stats.comparar} hubMarcas=${stats.hubMarcas} hubModelos=${stats.hubModelos} hubPesquisa=${stats.hubPesquisa} mapaDoSite=${stats.mapaDoSite} urls=${stats.urls} (${ms} ms)`,
  );
}

const executadoDireto =
  Boolean(process.argv[1]) &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (executadoDireto) {
  main();
}
