/**
 * Perfil oficial da frota local (cor, ano, potência, combustível, espécie)
 * a partir de `public/data/dim/` — nunca cruzado por modelo individual.
 */

import {
  carregarMetaDim,
  carregarNacionalDim,
  carregarUfDim,
  decodificarDimensoes,
  participacao,
  resumirAnosDim,
  soma,
  type DimensoesMunicipio,
  type MetaDim,
  type NacionalDim,
} from "./dim";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import { corCssAmostra, htmlAmostraCor, SLUG_COR_FANTASIA } from "./dim-visual";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type LocalPesquisa,
} from "./pesquisa";
import { hashEstado, hashMunicipio } from "./rotas";
import "./exclusivos-detalhe-moderno.css";

const IGNORAR_COR = new Set(["sem-informacao", "nao-identificado"]);

const SLUGS_ELETRICOS_HIBRIDOS = [
  "gasolina-eletrico",
  "eletrico-fonte-externa",
  "gasolina-alcool-eletrico",
  "hibrido-plug-in",
  "hibrido",
  "eletrico",
  "eletrico-fonte-interna",
  "etanol-eletrico",
  "hibrido-gas-natural-veicular",
  "diesel-eletrico",
];

export type EscopoPerfilLocal =
  | { tipo: "municipio"; codigo: string; uf: string; nome: string }
  | { tipo: "uf"; uf: string; nome: string };

export interface ItemPerfilLocal {
  slug: string;
  rotulo: string;
  qtd: number;
  pct: number | null;
  /** Cor CSS da bolinha sólida, se houver. */
  amostra?: string;
  /** Usa gradiente CSS `.amostra-fantasia` em vez de cor sólida. */
  fantasia?: boolean;
}

export interface ResumoPerfilLocal {
  escopo: EscopoPerfilLocal;
  totalFrota: number;
  topCores: ItemPerfilLocal[];
  /** Veículos com ano de fabricação ≥ 2020. */
  fab2020Mais: { qtd: number; pct: number | null };
  anoFabMaisComum: number | null;
  potenciaAlta: {
    cv301a500: ItemPerfilLocal;
    acima500: ItemPerfilLocal;
  };
  combustivel: {
    gasolina: ItemPerfilLocal;
    eletricosHibridos: ItemPerfilLocal;
  };
  especie: {
    colecao: ItemPerfilLocal;
    corrida: ItemPerfilLocal;
  };
}

function itemDe(
  dims: DimensoesMunicipio,
  meta: MetaDim,
  dim: string,
  slug: string,
  total: number,
): ItemPerfilLocal {
  const cats = meta.dimensoes[dim]?.categorias ?? [];
  const rotulo = cats.find((c) => c.slug === slug)?.rotulo ?? slug;
  const qtd = dims.categorias[dim]?.get(slug) ?? 0;
  return {
    slug,
    rotulo,
    qtd,
    pct: participacao(qtd, total),
    amostra: dim === "cor" ? corCssAmostra(slug) : undefined,
    fantasia: dim === "cor" && slug === SLUG_COR_FANTASIA,
  };
}

function somarSlugs(
  dims: DimensoesMunicipio,
  dim: string,
  slugs: readonly string[],
): number {
  const mapa = dims.categorias[dim];
  if (!mapa) return 0;
  let s = 0;
  for (const slug of slugs) s += mapa.get(slug) ?? 0;
  return s;
}

/** Resume dimensões decodificadas num bloco compacto para o painel. */
export function resumirPerfilLocal(
  meta: MetaDim,
  dims: DimensoesMunicipio,
  escopo: EscopoPerfilLocal,
): ResumoPerfilLocal {
  const totalFrota = soma(dims.categorias.cor?.values() ?? []);
  const cores = [...(dims.categorias.cor?.entries() ?? [])]
    .filter(([slug, q]) => q > 0 && !IGNORAR_COR.has(slug))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([slug, qtd]) => {
      const rotulo =
        meta.dimensoes.cor?.categorias?.find((c) => c.slug === slug)?.rotulo ??
        slug;
      return {
        slug,
        rotulo,
        qtd,
        pct: participacao(qtd, totalFrota),
        amostra: corCssAmostra(slug),
        fantasia: slug === SLUG_COR_FANTASIA,
      };
    });

  const fab = dims.anos.ano_fabricacao;
  const resumoFab = resumirAnosDim(fab);
  let fab2020 = 0;
  if (fab) {
    for (const [ano, q] of fab) {
      if (ano >= 2020) fab2020 += q;
    }
  }

  const eleQtd = somarSlugs(dims, "combustivel", SLUGS_ELETRICOS_HIBRIDOS);
  const gasQtd = dims.categorias.combustivel?.get("gasolina") ?? 0;

  return {
    escopo,
    totalFrota,
    topCores: cores,
    fab2020Mais: {
      qtd: fab2020,
      pct: participacao(fab2020, resumoFab.total || totalFrota),
    },
    anoFabMaisComum: resumoFab.anoMaisComum,
    potenciaAlta: {
      cv301a500: itemDe(dims, meta, "potencia", "301-500", totalFrota),
      acima500: itemDe(dims, meta, "potencia", "acima-500", totalFrota),
    },
    combustivel: {
      gasolina: {
        slug: "gasolina",
        rotulo: "Gasolina",
        qtd: gasQtd,
        pct: participacao(gasQtd, totalFrota),
      },
      eletricosHibridos: {
        slug: "eletricos-hibridos",
        rotulo: "Elétricos e híbridos",
        qtd: eleQtd,
        pct: participacao(eleQtd, totalFrota),
      },
    },
    especie: {
      colecao: itemDe(dims, meta, "especie", "colecao", totalFrota),
      corrida: itemDe(dims, meta, "especie", "corrida", totalFrota),
    },
  };
}

function pctTxt(p: number | null): string {
  if (p === null) return "–";
  return (
    (p * 100).toLocaleString("pt-BR", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    }) + "%"
  );
}

function localPesquisaDe(escopo: EscopoPerfilLocal): LocalPesquisa {
  if (escopo.tipo === "municipio")
    return { tipo: "municipio", codigo: escopo.codigo };
  return { tipo: "uf", uf: escopo.uf };
}

function rotuloEscopo(escopo: EscopoPerfilLocal): string {
  if (escopo.tipo === "municipio") return `${escopo.nome}, ${escopo.uf}`;
  return `${escopo.nome} (${escopo.uf})`;
}

/**
 * HTML do bloco “Perfil oficial da frota em [Cidade, UF]”, com legenda
 * transparente de que o SENATRAN não cruza cor/ano por modelo.
 */
export function htmlPerfilLocalExclusivo(
  resumo: ResumoPerfilLocal,
  opts?: { marcaSlug?: string | null; comModelo?: boolean },
): string {
  const lugar = rotuloEscopo(resumo.escopo);
  const hrefPesquisa = hashPesquisa({
    ...ESTADO_PESQUISA_PADRAO,
    local: localPesquisaDe(resumo.escopo),
    marca: opts?.marcaSlug ?? null,
    comModelo: opts?.comModelo === true,
  });
  const hrefLugar =
    resumo.escopo.tipo === "municipio"
      ? hashMunicipio(resumo.escopo.codigo)
      : hashEstado(resumo.escopo.uf);

  const cores = resumo.topCores
    .map((c) => {
      const bola = c.fantasia
        ? htmlAmostraCor(SLUG_COR_FANTASIA)
        : c.amostra
          ? htmlAmostraCor(c.slug)
          : htmlAmostraCor("");
      return (
        `<li>${bola}<span>${esc(c.rotulo)}</span>` +
        `<span class="exc-perfil-qtd">${esc(formatarInteiro(c.qtd))} · ${esc(pctTxt(c.pct))}</span></li>`
      );
    })
    .join("");

  const pot =
    resumo.potenciaAlta.cv301a500.qtd + resumo.potenciaAlta.acima500.qtd;
  const potPct = participacao(pot, resumo.totalFrota);

  const extras =
    `<ul class="exc-perfil-extras">` +
    (resumo.anoFabMaisComum != null
      ? `<li>Ano de fabricação mais comum: <strong>${esc(String(resumo.anoFabMaisComum))}</strong></li>`
      : "") +
    `<li>301–500 cv: ${esc(formatarInteiro(resumo.potenciaAlta.cv301a500.qtd))} · ` +
    `acima de 500 cv: ${esc(formatarInteiro(resumo.potenciaAlta.acima500.qtd))}</li>` +
    `<li>Gasolina: ${esc(formatarInteiro(resumo.combustivel.gasolina.qtd))} (${esc(pctTxt(resumo.combustivel.gasolina.pct))})</li>` +
    `<li>Espécie coleção: ${esc(formatarInteiro(resumo.especie.colecao.qtd))} · ` +
    `corrida: ${esc(formatarInteiro(resumo.especie.corrida.qtd))}</li>` +
    `</ul>`;

  return (
    `<section class="exc-perfil-local" aria-label="Perfil oficial da frota local">` +
    `<h4 class="exc-perfil-titulo">Perfil oficial da frota em ${esc(lugar)}</h4>` +
    `<p class="exc-perfil-legenda">Cor, ano, potência e combustível — o SENATRAN não divulga cor/ano por modelo individual. ` +
    `Os números abaixo são da frota <strong>inteira</strong> de ${esc(lugar)} (dados oficiais da SENATRAN por município/UF).</p>` +
    `<dl class="exc-perfil-kpis">` +
    `<div><dt>Frota local</dt><dd>${esc(formatarInteiro(resumo.totalFrota))}</dd></div>` +
    `<div><dt>Fabricação 2020+</dt><dd>${esc(formatarInteiro(resumo.fab2020Mais.qtd))}` +
    `<span class="sub">${esc(pctTxt(resumo.fab2020Mais.pct))}</span></dd></div>` +
    `<div><dt>Alta potência (≥ 301 cv)</dt><dd>${esc(formatarInteiro(pot))}` +
    `<span class="sub">${esc(pctTxt(potPct))}</span></dd></div>` +
    `<div><dt>Elétricos e híbridos</dt><dd>${esc(formatarInteiro(resumo.combustivel.eletricosHibridos.qtd))}` +
    `<span class="sub">${esc(pctTxt(resumo.combustivel.eletricosHibridos.pct))}</span></dd></div>` +
    `</dl>` +
    (resumo.topCores.length
      ? `<h5 class="exc-perfil-sub">Cores predominantes</h5><ul class="exc-perfil-cores">${cores}</ul>`
      : "") +
    `<details class="exc-perfil-mais">` +
    `<summary>Mais detalhes da frota local</summary>` +
    extras +
    `</details>` +
    `<p class="exc-perfil-acoes">` +
    `<a href="${esc(hrefLugar)}">Ver ${esc(resumo.escopo.tipo === "municipio" ? "cidade" : "estado")}</a>` +
    ` · <a href="${esc(hrefPesquisa)}">Explorar em Pesquisa</a>` +
    `</p></section>`
  );
}

/** Carrega e resume o perfil de um município (UF do código). */
export async function carregarResumoPerfilMunicipio(
  codigo: string,
  uf: string,
  nome: string,
): Promise<ResumoPerfilLocal | null> {
  const [meta, ufDim] = await Promise.all([
    carregarMetaDim(),
    carregarUfDim(uf.toUpperCase()),
  ]);
  const dims = decodificarDimensoes(meta, ufDim.municipios[codigo]);
  if (!dims) return null;
  return resumirPerfilLocal(meta, dims, {
    tipo: "municipio",
    codigo,
    uf: uf.toUpperCase(),
    nome,
  });
}

/**
 * Perfil agregado da UF: soma as dimensões densas de todos os municípios
 * do arquivo `dim/uf/<UF>.json` (anos via nacional.ufs quando disponível).
 */
export async function carregarResumoPerfilUf(
  uf: string,
  nome: string,
): Promise<ResumoPerfilLocal | null> {
  const ufUp = uf.toUpperCase();
  const [meta, ufDim, nacional] = await Promise.all([
    carregarMetaDim(),
    carregarUfDim(ufUp),
    carregarNacionalDim(),
  ]);
  const dims = agregarUfComoMunicipio(meta, ufDim, nacional, ufUp);
  if (!dims) return null;
  return resumirPerfilLocal(meta, dims, {
    tipo: "uf",
    uf: ufUp,
    nome,
  });
}

/** Soma categorias densas dos municípios; anos vêm de `nacional.ufs`. */
export function agregarUfComoMunicipio(
  meta: MetaDim,
  ufDim: { municipios: Record<string, Record<string, number[]>> },
  nacional: NacionalDim,
  uf: string,
): DimensoesMunicipio | null {
  const bruto: Record<string, number[]> = {};
  for (const [dim, info] of Object.entries(meta.dimensoes)) {
    if (info.codificacao === "sequencias") {
      const seq = nacional.ufs[uf]?.[dim];
      if (seq) bruto[dim] = seq;
      continue;
    }
    const n = info.categorias?.length ?? 0;
    if (!n) continue;
    const acc = new Array<number>(n).fill(0);
    for (const mun of Object.values(ufDim.municipios)) {
      const v = mun[dim];
      if (!v || v.length !== n) continue;
      for (let i = 0; i < n; i++) acc[i]! += v[i]!;
    }
    bruto[dim] = acc;
  }
  return decodificarDimensoes(meta, bruto);
}

/** Placeholder enquanto o perfil carrega. */
export function htmlPerfilLocalCarregando(lugar: string): string {
  return (
    `<section class="exc-perfil-local" aria-busy="true">` +
    `<h4 class="exc-perfil-titulo">Perfil oficial da frota em ${esc(lugar)}</h4>` +
    `<p class="carregando-mm">Carregando cor, ano, potência e combustível…</p>` +
    `</section>`
  );
}

export function htmlPerfilLocalErro(lugar: string): string {
  return (
    `<section class="exc-perfil-local">` +
    `<h4 class="exc-perfil-titulo">Perfil oficial da frota em ${esc(lugar)}</h4>` +
    `<p class="nota">Não foi possível carregar o perfil oficial desta localidade.</p>` +
    `</section>`
  );
}
