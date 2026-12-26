import { ehRotaComparar, lerCidadesComparar } from "./comparar";
import {
  abaComparar,
  lerEstadosComparar,
  lerItensComparar,
  lerRegioesComparar,
} from "./comparar-mm-rotas";
import type { AbaComparar } from "./comparar-mm-rotas";
import { comModeloMarcaNoHash } from "./dados-mm";

/** Rotas por hash: funcionam no GitHub Pages sem servidor e podem ser compartilhadas. */

export type Rota =
  | { pagina: "mapa" }
  | { pagina: "municipio"; codigo: string }
  | { pagina: "marca"; marca: string }
  | { pagina: "modelo"; marca: string; modelo: string }
  | { pagina: "ranking"; uf: string | null }
  | { pagina: "ranking-municipios" }
  | { pagina: "ranking-estados" }
  | {
      pagina: "comparar";
      cidades: string[];
      /** Aba ativa: cidades (padrão), estados, regiões, marcas ou modelos. */
      aba: AbaComparar;
      /** Marcas, modelos, UFs ou regiões escolhidos (vazio na aba cidades). */
      itens: string[];
    }
  | { pagina: "estado"; uf: string }
  | { pagina: "regiao"; slug: string }
  | { pagina: "brasil" }
  | { pagina: "destaques" }
  | { pagina: "exclusivos" }
  | { pagina: "pesquisa" }
  | { pagina: "favoritos" }
  | { pagina: "sobre" };

/** "São Paulo" → "sao-paulo". */
export function slugNome(nome: string): string {
  return nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/**
 * Lê o hash. Aceita "#/municipio/3550308" e "#/municipio/3550308-sao-paulo".
 * Qualquer outra coisa volta ao mapa.
 */
export function lerRota(
  hash: string,
  existe?: (codigo: string) => boolean,
): Rota {
  if (ehRotaComparar(hash))
    return {
      pagina: "comparar",
      cidades: lerCidadesComparar(hash, existe),
      aba: "cidades",
      itens: [],
    };
  const aba = abaComparar(hash);
  if (aba === "marcas" || aba === "modelos")
    return {
      pagina: "comparar",
      cidades: [],
      aba,
      itens: lerItensComparar(hash, aba),
    };
  if (aba === "estados")
    return {
      pagina: "comparar",
      cidades: [],
      aba: "estados",
      itens: lerEstadosComparar(hash),
    };
  if (aba === "regioes")
    return {
      pagina: "comparar",
      cidades: [],
      aba: "regioes",
      itens: lerRegioesComparar(hash),
    };
  if (aba === "cidades")
    return { pagina: "comparar", cidades: [], aba: "cidades", itens: [] };
  // Aceita query (`?q_marcas=`, `?q_modelos=`, `?ord_marcas=`, `?ord_modelos=`,
  // `?com_modelo=1`); a lógica fica em municipio-mm.ts. Slugs temáticos
  // (`/exclusivos`, `/marcas`, `/modelos`, `/combustivel`, `/cores`,
  // `/ano-fabricacao`, `/tipos-de-veiculos`, `/historico`) abrem a mesma
  // página do município na SPA (scroll para a seção).
  const m =
    /^#\/municipio\/(\d{7})(?:-[a-z0-9-]*)?(?:\/(exclusivos|marcas|modelos|combustivel|cores|ano-fabricacao|tipos-de-veiculos|historico))?\/?$/i.exec(
      hash.split("?")[0]!,
    );
  if (m) return { pagina: "municipio", codigo: m[1]! };
  // Aceita query (`?q=`, `?com_modelo=1`); a lógica fica em mm-geo.ts /
  // pagina-mm.ts (lista completa de cidades).
  const ma = /^#\/marca\/([a-z0-9-]+)\/?$/.exec(hash.split("?")[0]!);
  if (ma) return { pagina: "marca", marca: ma[1]! };
  const mo = /^#\/modelo\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/.exec(
    hash.split("?")[0]!,
  );
  if (mo) return { pagina: "modelo", marca: mo[1]!, modelo: mo[2]! };
  // Aceita query (`?q=`, `?com_modelo=1`); a lógica fica em municipios-estado.ts /
  // pagina-regiao-estado.ts. Slugs temáticos (`/combustivel`, `/cores`,
  // `/ano-fabricacao`, `/tipos-de-veiculos`, `/marcas`, `/modelos`,
  // `/exclusivos`, `/historico`) espelham o SEO e abrem a mesma página do
  // estado na SPA (scroll para a seção).
  const es =
    /^#\/estado\/([a-z]{2})(?:\/(combustivel|cores|ano-fabricacao|tipos-de-veiculos|marcas|modelos|exclusivos|historico))?\/?$/i.exec(
      hash.split("?")[0]!,
    );
  if (es) return { pagina: "estado", uf: es[1]!.toUpperCase() };
  // Aceita query (`?q=`, `?com_modelo=1`); a lógica fica em brasil.ts /
  // pagina-brasil.ts. Slugs temáticos (`/combustivel`, `/cores`,
  // `/ano-fabricacao`, `/tipos-de-veiculos`, `/historico`) espelham o SEO
  // e abrem a mesma página Brasil na SPA (scroll para a seção).
  if (
    /^#\/brasil(?:\/(combustivel|cores|ano-fabricacao|tipos-de-veiculos|historico))?\/?$/i.test(
      hash.split("?")[0]!,
    )
  ) {
    return { pagina: "brasil" };
  }
  // Aceita query (`?uf=`, `?regiao=`, `?tema=`, `?q=`); a lógica do filtro fica em destaques.ts.
  if (/^#\/destaques\/?$/i.test(hash.split("?")[0]!))
    return { pagina: "destaques" };
  // Aceita query (`?cat=`, `?q=`, `?pais=`, `?com_modelo=1`); a lógica fica
  // em exclusivos.ts / pagina-exclusivos.ts (?q= só na aba ativa).
  if (/^#\/exclusivos\/?$/i.test(hash.split("?")[0]!))
    return { pagina: "exclusivos" };
  // Aceita query (`?local=`, `?tipo=`, `?cor=`, …); a lógica fica em pesquisa.ts.
  if (/^#\/pesquisa\/?$/i.test(hash.split("?")[0]!))
    return { pagina: "pesquisa" };
  // Favoritos tipados no localStorage (sem query; estado de filtro é só na UI).
  if (/^#\/favoritos\/?$/i.test(hash.split("?")[0]!))
    return { pagina: "favoritos" };
  if (/^#\/sobre\/?$/i.test(hash)) return { pagina: "sobre" };
  // Aceita query (`?q=`, `?com_modelo=1`); a lógica fica em municipios-estado.ts /
  // pagina-regiao-estado.ts. Slugs temáticos (`/combustivel`, `/cores`,
  // `/ano-fabricacao`, `/tipos-de-veiculos`, `/marcas`, `/modelos`,
  // `/exclusivos`, `/historico`) espelham o SEO e abrem a mesma página da
  // região na SPA (scroll para a seção).
  const rg =
    /^#\/regiao\/([a-z-]+)(?:\/(combustivel|cores|ano-fabricacao|tipos-de-veiculos|marcas|modelos|exclusivos|historico))?\/?$/i.exec(
      hash.split("?")[0]!,
    );
  if (rg) return { pagina: "regiao", slug: rg[1]!.toLowerCase() };
  // O estado (?indicador=, ?uf=, …) é lido pela própria página, carregada sob demanda.
  if (/^#\/rankings?\/estados\/?$/i.test(hash.split("?")[0]!))
    return { pagina: "ranking-estados" };
  // O estado (?indicador=, ?uf=, …) é lido pela própria página, carregada sob demanda.
  if (/^#\/rankings?\/municipios\/?$/i.test(hash.split("?")[0]!))
    return { pagina: "ranking-municipios" };
  // Aceita query (`?tipo=`, `?q=`, `?com_modelo=1`); a lógica fica em ranking-mm.ts.
  const rk = /^#\/rankings?(?:\/([a-z]{2}))?\/?$/i.exec(hash.split("?")[0]!);
  if (rk) return { pagina: "ranking", uf: rk[1] ?? null };
  // Alias legado `#/marcas` → catálogo de marcas (não cair no mapa).
  // O hash canônico é aplicado em `main` via `hashAliasCanonico`.
  if (/^#\/marcas\/?$/i.test(hash.split("?")[0]!))
    return { pagina: "ranking", uf: null };
  return { pagina: "mapa" };
}

/** Catálogo de marcas (aba do ranking MM). */
export const HASH_RANKING_MARCAS = "#/ranking?tipo=marcas";

/**
 * Alias de hash legado → forma canônica.
 * `#/marcas` e `#/marcas/` (com query opcional) viram `#/ranking?tipo=marcas`
 * (preserva parâmetros compatíveis; força `tipo=marcas`).
 * Retorna `null` se não houver alias.
 */
export function hashAliasCanonico(hash: string): string | null {
  const bruto = (hash || "").trim();
  const path = bruto.split("?")[0]!;
  if (!/^#\/marcas\/?$/i.test(path)) return null;
  const qs = bruto.includes("?") ? bruto.slice(bruto.indexOf("?") + 1) : "";
  if (!qs) return HASH_RANKING_MARCAS;
  const params = new URLSearchParams(qs);
  params.set("tipo", "marcas");
  const serializado = params.toString();
  return serializado ? `#/ranking?${serializado}` : HASH_RANKING_MARCAS;
}

/** Ranking do Brasil (uf null) ou de uma UF ("SP" vira "#/ranking/sp"). */
export function hashRanking(uf: string | null): string {
  return uf ? "#/ranking/" + uf.toLowerCase() : "#/ranking";
}

/**
 * Hash da página de marca. Sem `comModelo`, omite o parâmetro (filtro ligado
 * por padrão). Com `true` → `?com_modelo=1`; com `false` → `?com_modelo=0`.
 */
export function hashMarca(
  slug: string,
  opcoes: { comModelo?: boolean } = {},
): string {
  const base = "#/marca/" + slug;
  if (opcoes.comModelo === undefined) return base;
  return comModeloMarcaNoHash(base, opcoes.comModelo);
}

export function hashModelo(marcaSlug: string, modeloSlug: string): string {
  return "#/modelo/" + marcaSlug + "/" + modeloSlug;
}

/**
 * Slugs temáticos de `#/municipio/<cod>/<tema>` (espelham o scroll da SPA
 * e os metadados SEO; ver `temaRotaMunicipio` em municipio.ts).
 */
export type TemaHashMunicipio =
  | "exclusivos"
  | "marcas"
  | "modelos"
  | "combustivel"
  | "cores"
  | "ano-fabricacao"
  | "tipos-de-veiculos"
  | "historico";

/**
 * Hash da página do município, com slug legível quando o nome é conhecido.
 * Com `tema`, anexa `/<tema>` (ex.: `#/municipio/3550308-sao-paulo/exclusivos`).
 */
export function hashMunicipio(
  codigo: string,
  nome?: string,
  tema?: TemaHashMunicipio | null,
): string {
  const slug = nome ? slugNome(nome) : "";
  const base = `#/municipio/${codigo}${slug ? `-${slug}` : ""}`;
  return tema ? `${base}/${tema}` : base;
}

/**
 * Slugs temáticos de `#/estado/<uf>/<tema>` e `#/regiao/<slug>/<tema>`
 * (espelham as páginas estáticas de SEO e o scroll da SPA).
 * Inclui os 6 temas com HTML estático + `exclusivos` e `historico`
 * (seções da SPA; canonical aponta para URL real existente).
 */
export type TemaEstadoRegiao =
  | "combustivel"
  | "cores"
  | "ano-fabricacao"
  | "tipos-de-veiculos"
  | "marcas"
  | "modelos"
  | "exclusivos"
  | "historico";

/** Página do estado: "sp" vira "#/estado/SP"; com tema, "#/estado/SP/cores". */
export function hashEstado(uf: string, tema?: TemaEstadoRegiao | null): string {
  const base = "#/estado/" + uf.toUpperCase();
  return tema ? `${base}/${tema}` : base;
}

/** Página da região: "nordeste", "centro-oeste"…; com tema, anexa `/<tema>`. */
export function hashRegiao(
  slug: string,
  tema?: TemaEstadoRegiao | null,
): string {
  const base = "#/regiao/" + slug.toLowerCase();
  return tema ? `${base}/${tema}` : base;
}

/** Página de visão geral do Brasil. */
export const HASH_BRASIL = "#/brasil";

/** Página de destaques e recordes do Brasil. */
export const HASH_DESTAQUES = "#/destaques";

/** Página de marcas exclusivas e superesportivos. */
export const HASH_EXCLUSIVOS = "#/exclusivos";

/** Página "Sobre os dados e metodologia". */
export const HASH_SOBRE = "#/sobre";

/** Página de pesquisa avançada da frota. */
export const HASH_PESQUISA = "#/pesquisa";

/** Página de gerenciamento dos favoritos locais. */
export const HASH_FAVORITOS = "#/favoritos";

/**
 * Identidade da página de uma rota, sem filtros nem query (`?…`).
 * Muda quando o tipo ou o caminho da página muda (inclusive outro município,
 * estado, marca ou aba do comparador), mas não quando só filtros mudam
 * (inclusive o lugar de `#/ranking/sp`, escolhido num `<select>`).
 */
export function chavePaginaRota(rota: Rota): string {
  switch (rota.pagina) {
    case "municipio":
      return "municipio/" + rota.codigo;
    case "marca":
      return "marca/" + rota.marca;
    case "modelo":
      return "modelo/" + rota.marca + "/" + rota.modelo;
    case "ranking":
      // O lugar (`#/ranking/sp`) é um filtro da mesma página de marcas e modelos.
      return "ranking";
    case "comparar":
      return "comparar/" + rota.aba;
    case "estado":
      return "estado/" + rota.uf;
    case "regiao":
      return "regiao/" + rota.slug;
    default:
      return rota.pagina;
  }
}
