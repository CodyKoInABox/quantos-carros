/**
 * Helpers puros para enriquecer `#/marca/:slug` e `#/modelo/:slug`:
 * badges de raridade/geo, filtros de cidades, link `#/pesquisa` e sede do
 * perfil oficial SENATRAN da localidade (nunca cruzado por modelo).
 */

import { normalizar } from "./busca";
import {
  badgeRaridadeExclusivos,
  badgeUfLiderConcentracao,
  badgesPegadaGeografica,
  formatarPctConcentracao,
} from "./exclusivos-raridade";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { REGIOES, regiaoDaUf } from "./regiao-estado-base";
import { HASH_PESQUISA } from "./rotas";

/** Cidade mínima para filtros e % no alvo (marca/modelo). */
export interface CidadeMmFiltro {
  codigo: string;
  nome: string;
  uf: string;
  qtd: number;
}

/** Localidade sede do perfil dim (código IBGE ou `uf:XX`). */
export type SedePerfilMm = string;

export interface LiderGeoMm {
  nome: string;
  uf: string;
  /** Fração 0–1 do total da marca/modelo. */
  pct: number;
  codigo?: string;
}

export interface BadgeHeroMm {
  rotulo: string;
  /** Classe CSS (`exc-badge-raridade--unico`, `exc-badge-geo`, …). */
  classe: string;
  href?: string;
}

/**
 * Participação da cidade no total da marca/modelo (0–1).
 * Sem inventar: `null` se total ≤ 0.
 */
export function pctCidadeNoAlvo(qtd: number, totalAlvo: number): number | null {
  if (!(totalAlvo > 0) || !Number.isFinite(qtd) || qtd < 0) return null;
  return qtd / totalAlvo;
}

export function rotuloPctCidadeNoAlvo(qtd: number, totalAlvo: number): string {
  const p = pctCidadeNoAlvo(qtd, totalAlvo);
  if (p === null) return "–";
  return formatarPctConcentracao(p);
}

/**
 * Filtra cidades por busca textual (nome/UF), UF exata e/ou região IBGE.
 * Todos os critérios são AND; vazios são ignorados.
 */
export function filtrarCidadesMmEnriquecido<T extends CidadeMmFiltro>(
  cidades: readonly T[],
  opts: { busca?: string; uf?: string; regiao?: string } = {},
): T[] {
  const q = normalizar(opts.busca ?? "");
  const uf = (opts.uf ?? "").trim().toUpperCase();
  const regiao = (opts.regiao ?? "").trim().toLowerCase();
  const ufsRegiao = regiao
    ? new Set(REGIOES.find((r) => r.slug === regiao)?.ufs ?? [])
    : null;

  return cidades.filter((c) => {
    if (uf && c.uf.toUpperCase() !== uf) return false;
    if (ufsRegiao && !ufsRegiao.has(c.uf.toUpperCase())) return false;
    if (!q) return true;
    return normalizar(c.nome).includes(q) || normalizar(c.uf).includes(q);
  });
}

/** Opções do seletor Região (slug IBGE). */
export function opcoesRegiaoMm(selecionado = ""): string {
  const sel = selecionado.trim().toLowerCase();
  return (
    `<option value="">Todas as regiões</option>` +
    REGIOES.map(
      (r) =>
        `<option value="${esc(r.slug)}"${r.slug === sel ? " selected" : ""}>${esc(r.nome)}</option>`,
    ).join("")
  );
}

/** UFs presentes nas cidades, opcionalmente restritas à região. */
export function ufsDasCidadesMm(
  cidades: readonly { uf: string }[],
  regiao = "",
): string[] {
  const slug = regiao.trim().toLowerCase();
  const permitidas = slug
    ? new Set(REGIOES.find((r) => r.slug === slug)?.ufs ?? [])
    : null;
  const set = new Set<string>();
  for (const c of cidades) {
    const u = c.uf.toUpperCase();
    if (permitidas && !permitidas.has(u)) continue;
    set.add(u);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/**
 * Link `#/pesquisa` pré-filtrado com marca (e modelo/local quando houver).
 * Montado sem importar `pesquisa.ts` (chunk de marca/modelo permanece leve).
 */
export function hashPesquisaMm(opts: {
  marcaSlug: string;
  modeloSlug?: string | null;
  comModelo?: boolean;
  local?:
    | { tipo: "brasil" }
    | { tipo: "municipio"; codigo: string }
    | { tipo: "uf"; uf: string }
    | null;
}): string {
  const p = new URLSearchParams();
  const local = opts.local;
  if (local?.tipo === "municipio" && local.codigo)
    p.set("local", "municipio:" + local.codigo);
  else if (local?.tipo === "uf" && local.uf)
    p.set("local", "uf:" + local.uf.toLowerCase());
  const marca = opts.marcaSlug.trim().toLowerCase();
  if (marca) p.set("marca", marca);
  const modelo = (opts.modeloSlug ?? "").trim().toLowerCase();
  if (marca && modelo) p.set("modelo", modelo);
  if (opts.comModelo) p.set("com_modelo", "1");
  const qs = p.toString().replace(/\+/g, "%20");
  return HASH_PESQUISA + (qs ? "?" + qs : "");
}

/** Badges do hero: raridade, pegada, concentração e categoria exclusivos. */
export function badgesHeroMm(opts: {
  total: number;
  qtdCidades: number;
  qtdUfs: number;
  cidadeLider?: LiderGeoMm | null;
  ufLider?: LiderGeoMm | null;
  /** Link de volta à aba correta em `#/exclusivos`. */
  exclusivos?: { rotulo: string; href: string } | null;
}): BadgeHeroMm[] {
  const out: BadgeHeroMm[] = [];
  const raro = badgeRaridadeExclusivos(opts.total);
  if (raro) {
    out.push({
      rotulo: raro.rotulo,
      classe: `exc-badge-raridade exc-badge-raridade--${raro.nivel}`,
    });
  }
  for (const t of badgesPegadaGeografica({
    qtdCidades: opts.qtdCidades,
    qtdUfs: opts.qtdUfs,
    liderNome: opts.cidadeLider?.nome,
    liderUf: opts.cidadeLider?.uf,
    liderPct: opts.cidadeLider?.pct,
  })) {
    out.push({ rotulo: t, classe: "exc-badge-geo" });
  }
  const ufBadge = badgeUfLiderConcentracao({
    nome: opts.ufLider?.nome,
    uf: opts.ufLider?.uf,
    pct: opts.ufLider?.pct,
  });
  if (ufBadge) out.push({ rotulo: ufBadge, classe: "exc-badge-geo" });
  if (opts.exclusivos?.rotulo && opts.exclusivos.href) {
    out.push({
      rotulo: opts.exclusivos.rotulo,
      classe: "exc-badge-geo mm-badge-exclusivos",
      href: opts.exclusivos.href,
    });
  }
  return out;
}

/** HTML dos badges do hero (pt-BR). */
export function htmlBadgesHeroMm(badges: readonly BadgeHeroMm[]): string {
  if (!badges.length) return "";
  const itens = badges
    .map((b) => {
      if (b.href) {
        return `<a class="${esc(b.classe)}" href="${esc(b.href)}">${esc(b.rotulo)}</a>`;
      }
      return `<span class="${esc(b.classe)}">${esc(b.rotulo)}</span>`;
    })
    .join(" ");
  return `<p class="mm-hero-badges" aria-label="Raridade e localização">${itens}</p>`;
}

/**
 * Opções do seletor de sede do perfil: cidade líder, UF líder e Top 10 cidades.
 * Valores: código IBGE ou `uf:XX`.
 */
export function opcoesSedePerfilMm(opts: {
  cidadeLider?: { codigo: string; nome: string; uf: string } | null;
  ufLider?: { uf: string; nome: string } | null;
  /** Cidades ordenadas por qtd desc (usa as 10 primeiras). */
  topCidades: readonly {
    codigo: string;
    nome: string;
    uf: string;
    qtd: number;
  }[];
}): { valor: string; rotulo: string }[] {
  const out: { valor: string; rotulo: string }[] = [];
  const lider = opts.cidadeLider;
  if (lider) {
    out.push({
      valor: lider.codigo,
      rotulo: `${lider.nome} (${lider.uf}) — cidade líder`,
    });
  }
  if (opts.ufLider) {
    out.push({
      valor: `uf:${opts.ufLider.uf}`,
      rotulo: `${opts.ufLider.nome} (${opts.ufLider.uf}) — UF líder`,
    });
  }
  for (const c of opts.topCidades.slice(0, 10)) {
    if (lider && c.codigo === lider.codigo) continue;
    out.push({
      valor: c.codigo,
      rotulo: `${c.nome} (${c.uf}) — ${formatarInteiro(c.qtd)}`,
    });
  }
  return out;
}

export function sedePadraoPerfilMm(opts: {
  cidadeLider?: { codigo: string } | null;
  ufLider?: { uf: string } | null;
}): string {
  return (
    opts.cidadeLider?.codigo ?? (opts.ufLider ? `uf:${opts.ufLider.uf}` : "")
  );
}

/** Resolve rótulo legível da sede (para placeholder de carregamento). */
export function rotuloSedePerfilMm(
  sede: string,
  opts: {
    cidades: readonly { codigo: string; nome: string; uf: string }[];
    ufs: readonly { uf: string; nome: string }[];
  },
): string {
  if (sede.startsWith("uf:")) {
    const uf = sede.slice(3).toUpperCase();
    const e = opts.ufs.find((x) => x.uf.toUpperCase() === uf);
    return e ? `${e.nome} (${e.uf})` : uf;
  }
  const c = opts.cidades.find((x) => x.codigo === sede);
  return c ? `${c.nome}, ${c.uf}` : sede;
}

/**
 * Cascas HTML da seção de perfil local (slot preenchido via `import()`).
 * A legenda deixa claro que o SENATRAN não cruza cor/ano por modelo.
 */
export function htmlSecaoPerfilLocalMm(opts: {
  sede: string;
  opcoes: readonly { valor: string; rotulo: string }[];
  rotuloSede: string;
}): string {
  if (!opts.opcoes.length) return "";
  const optsHtml = opts.opcoes
    .map(
      (o) =>
        `<option value="${esc(o.valor)}"${o.valor === opts.sede ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    )
    .join("");
  return (
    `<section class="secao mm-perfil-local-secao" data-mm-perfil-secao>` +
    `<h3>Perfil oficial da frota na localidade sede</h3>` +
    `<p class="nota mm-perfil-intro">Cor, ano, potência, combustível e espécie — o SENATRAN <strong>não</strong> cruza esses atributos por marca ou modelo individual. ` +
    `Os números abaixo são da frota <strong>inteira</strong> da cidade ou UF escolhida (planilhas oficiais).</p>` +
    `<div class="mm-perfil-sede lista-controles">` +
    `<label for="mm-perfil-sede">Localidade do perfil ` +
    `<select id="mm-perfil-sede" data-mm-perfil-sede aria-label="Localidade do perfil oficial da frota">${optsHtml}</select>` +
    `</label></div>` +
    `<div data-mm-perfil-slot>` +
    `<section class="exc-perfil-local" aria-busy="true">` +
    `<h4 class="exc-perfil-titulo">Perfil oficial da frota em ${esc(opts.rotuloSede)}</h4>` +
    `<p class="carregando-mm">Carregando cor, ano, potência e combustível…</p>` +
    `</section></div></section>`
  );
}

/** Botão/atalho para `#/pesquisa` pré-filtrada. */
export function htmlAtalhoPesquisaMm(href: string): string {
  return (
    `<p class="municipio-comparar mm-atalho-pesquisa">` +
    `<a class="cmp-link-cidade" href="${esc(href)}" data-mm-pesquisa>` +
    `Explorar na Pesquisa avançada</a></p>`
  );
}

/** Região IBGE da UF (slug) ou `""`. */
export function slugRegiaoDaUfMm(uf: string): string {
  return regiaoDaUf(uf)?.slug ?? "";
}

/**
 * Resumo geográfico a partir da lista de cidades já filtrada
 * (respeita `?com_modelo=1` quando a lista veio sem "Sem modelo informado").
 */
export function resumoGeoDeCidadesMm(
  cidades: readonly CidadeMmFiltro[],
  totalAlvo: number,
  nomeUf: (uf: string) => string = (uf) => uf,
): {
  qtdCidades: number;
  qtdUfs: number;
  cidadeLider: (LiderGeoMm & { codigo: string; qtd: number }) | null;
  ufLider: (LiderGeoMm & { qtd: number }) | null;
  topCidades: CidadeMmFiltro[];
} {
  const topCidades = [...cidades].sort(
    (a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const porUf = new Map<string, number>();
  for (const c of cidades) {
    const u = c.uf.toUpperCase();
    porUf.set(u, (porUf.get(u) ?? 0) + c.qtd);
  }
  const ufsOrd = [...porUf.entries()].sort(
    (a, b) => b[1]! - a[1]! || a[0]!.localeCompare(b[0]!),
  );
  const topCid = topCidades[0] ?? null;
  const topUf = ufsOrd[0] ?? null;
  return {
    qtdCidades: cidades.length,
    qtdUfs: porUf.size,
    cidadeLider: topCid
      ? {
          codigo: topCid.codigo,
          nome: topCid.nome,
          uf: topCid.uf.toUpperCase(),
          qtd: topCid.qtd,
          pct: totalAlvo > 0 ? topCid.qtd / totalAlvo : 0,
        }
      : null,
    ufLider: topUf
      ? {
          nome: nomeUf(topUf[0]!),
          uf: topUf[0]!,
          qtd: topUf[1]!,
          pct: totalAlvo > 0 ? topUf[1]! / totalAlvo : 0,
        }
      : null,
    topCidades,
  };
}
