/**
 * Helpers puros para enriquecer `#/marca/:slug` e `#/modelo/:slug`:
 * badges de raridade/geo, resumo de concentração, filtros de cidades
 * (com posição oficial), link `#/pesquisa` e sede do perfil oficial
 * SENATRAN da localidade (nunca cruzado por modelo).
 */

import { normalizar } from "./busca";
import { aplicarComModeloEmParams } from "./dados-mm";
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
import "./municipio-mm-moderno.css";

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
 * Normaliza consulta textual cidade/UF (vírgulas, acentos, caixa).
 * Ex.: `"Curitiba, SP"` → `"curitiba sp"`.
 */
function normalizarBuscaCidadeMm(texto: string): string {
  return normalizar(
    texto
      .replace(/[?!¿¡]+/g, " ")
      .replace(/[.,;:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/**
 * Filtra cidades por busca textual (nome/UF), UF exata e/ou região IBGE.
 * Todos os critérios são AND; vazios são ignorados.
 * A busca casa nome, sigla ou combinação (`"Curitiba PR"` / `"Curitiba, SP"`).
 */
export function filtrarCidadesMmEnriquecido<T extends CidadeMmFiltro>(
  cidades: readonly T[],
  opts: { busca?: string; uf?: string; regiao?: string } = {},
): T[] {
  const q = normalizarBuscaCidadeMm(opts.busca ?? "");
  const uf = (opts.uf ?? "").trim().toUpperCase();
  const regiao = (opts.regiao ?? "").trim().toLowerCase();
  const ufsRegiao = regiao
    ? new Set(REGIOES.find((r) => r.slug === regiao)?.ufs ?? [])
    : null;

  return cidades.filter((c) => {
    if (uf && c.uf.toUpperCase() !== uf) return false;
    if (ufsRegiao && !ufsRegiao.has(c.uf.toUpperCase())) return false;
    if (!q) return true;
    const nome = normalizar(c.nome);
    const sigla = normalizar(c.uf);
    if (nome.includes(q) || sigla.includes(q)) return true;
    return normalizar(`${c.nome} ${c.uf}`).includes(q);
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
  aplicarComModeloEmParams(p, !!opts.comModelo);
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
    `Os números abaixo são da frota <strong>inteira</strong> da cidade ou UF escolhida (dados oficiais da SENATRAN).</p>` +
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

/** UF agregada para o resumo de concentração (marca/modelo). */
export interface UfConcentracaoMm {
  uf: string;
  nome: string;
  qtd: number;
  /** Fração 0–1 do total da marca/modelo. */
  pct: number;
}

/**
 * Resumo objetivo de concentração geográfica (só números reais).
 * Espelha o cartão de exclusivos: % cidade líder, % Top 3 UFs, contagens.
 */
export interface ResumoConcentracaoMm {
  total: number;
  qtdCidades: number;
  qtdUfs: number;
  /** Fração 0–1 na cidade líder. */
  pctCidadeLider: number;
  /** Fração 0–1 somada nas Top 3 UFs. */
  pctTop3Ufs: number;
  cidadeLider: (LiderGeoMm & { codigo: string; qtd: number }) | null;
  /** Até 3 UFs, já ordenadas por qtd desc. */
  top3Ufs: UfConcentracaoMm[];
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
  /** UFs ordenadas por qtd desc (para Top 3 / concentração). */
  ufsOrd: UfConcentracaoMm[];
} {
  const topCidades = [...cidades].sort(
    (a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"),
  );
  const porUf = new Map<string, number>();
  for (const c of cidades) {
    const u = c.uf.toUpperCase();
    porUf.set(u, (porUf.get(u) ?? 0) + c.qtd);
  }
  const ufsOrd: UfConcentracaoMm[] = [...porUf.entries()]
    .sort((a, b) => b[1]! - a[1]! || a[0]!.localeCompare(b[0]!))
    .map(([uf, qtd]) => ({
      uf,
      nome: nomeUf(uf),
      qtd,
      pct: totalAlvo > 0 ? qtd / totalAlvo : 0,
    }));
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
          nome: topUf.nome,
          uf: topUf.uf,
          qtd: topUf.qtd,
          pct: topUf.pct,
        }
      : null,
    topCidades,
    ufsOrd,
  };
}

/**
 * Extrai o cartão de concentração a partir das cidades reais da marca/modelo.
 * `totalAlvo` deve respeitar `?com_modelo=1` quando aplicável.
 */
export function resumoConcentracaoMm(
  cidades: readonly CidadeMmFiltro[],
  totalAlvo: number,
  nomeUf: (uf: string) => string = (uf) => uf,
): ResumoConcentracaoMm {
  const geo = resumoGeoDeCidadesMm(cidades, totalAlvo, nomeUf);
  const top3Ufs = geo.ufsOrd.slice(0, 3);
  const pctTop3Ufs =
    totalAlvo > 0 ? top3Ufs.reduce((s, e) => s + e.qtd, 0) / totalAlvo : 0;
  return {
    total: totalAlvo,
    qtdCidades: geo.qtdCidades,
    qtdUfs: geo.qtdUfs,
    pctCidadeLider: geo.cidadeLider?.pct ?? 0,
    pctTop3Ufs,
    cidadeLider: geo.cidadeLider,
    top3Ufs,
  };
}

/**
 * HTML compacto do cartão "Concentração geográfica" (marca/modelo).
 * Reutiliza o visual `.exc-det-resumo` do detalhe de exclusivos.
 */
export function htmlResumoConcentracaoMm(
  conc: ResumoConcentracaoMm,
  opts: { rotuloAlvo?: string } = {},
): string {
  if (conc.qtdCidades <= 0 && conc.qtdUfs <= 0) return "";
  const alvo = (opts.rotuloAlvo ?? "marca").trim() || "marca";
  const liderTxt = conc.cidadeLider
    ? `${conc.cidadeLider.nome} (${conc.cidadeLider.uf})`
    : "—";
  const top3Rotulo =
    conc.top3Ufs.length <= 1
      ? `% na UF líder`
      : `% nas Top ${Math.min(3, conc.top3Ufs.length)} UFs`;
  const pctCid =
    formatarPctConcentracao(conc.pctCidadeLider) ||
    formatarPctConcentracao(0) ||
    "0,0%";
  const pctTop3 =
    formatarPctConcentracao(conc.pctTop3Ufs) ||
    formatarPctConcentracao(0) ||
    "0,0%";
  const siglas =
    conc.top3Ufs.length > 0
      ? ` <span class="mm-conc-ufs">(${esc(conc.top3Ufs.map((u) => u.uf).join(", "))})</span>`
      : "";
  return (
    `<div class="mm-concentracao" data-mm-concentracao>` +
    `<h4 class="mm-concentracao-titulo">Concentração geográfica</h4>` +
    `<dl class="exc-det-resumo mm-concentracao-resumo" aria-label="Concentração geográfica da ${esc(alvo)}">` +
    `<div><dt>Municípios</dt><dd>${esc(formatarInteiro(conc.qtdCidades))}</dd></div>` +
    `<div><dt>UFs</dt><dd>${esc(formatarInteiro(conc.qtdUfs))}</dd></div>` +
    `<div><dt>Cidade líder</dt><dd>${esc(liderTxt)}</dd></div>` +
    `<div><dt>% na cidade líder</dt><dd>${esc(pctCid)}</dd></div>` +
    `<div><dt>${esc(top3Rotulo)}</dt><dd>${esc(pctTop3)}${siglas}</dd></div>` +
    `</dl></div>`
  );
}

/**
 * Ranqueia cidades por quantidade (desc) e atribui `posicaoOficial` 1-based.
 * Empate: nome A–Z, depois código. Não muta a lista original.
 * O filtro posterior deve preservar esse número (não renumerar).
 */
export function ranquearCidadesMmComPosicaoOficial<T extends CidadeMmFiltro>(
  cidades: readonly T[],
): (T & { posicaoOficial: number })[] {
  const ord = [...cidades].sort(
    (a, b) =>
      b.qtd - a.qtd ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo),
  );
  return ord.map((c, i) => ({ ...c, posicaoOficial: i + 1 }));
}

/**
 * Filtra cidades já ranqueadas sem renumerar `posicaoOficial`.
 * Combina busca textual + UF do cartograma (e região opcional) em AND.
 */
export function filtrarCidadesMmComPosicaoOficial<
  T extends CidadeMmFiltro & { posicaoOficial: number },
>(
  cidades: readonly T[],
  opts: { busca?: string; uf?: string; regiao?: string } = {},
): T[] {
  return filtrarCidadesMmEnriquecido(cidades, opts);
}
