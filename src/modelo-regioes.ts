/**
 * Distribuição visual do modelo pelas 5 Grandes Regiões do IBGE
 * em `#/modelo/<marca>/<slug>`: agregação pura + HTML compacto.
 * Usa só totais reais por UF — nunca inventa frota.
 * Estilos: `mm-detalhe-moderno.css` (não editar style.css / main.ts).
 */

import "./mm-detalhe-moderno.css";

import { eModeloSemInformacao } from "./dados-mm";
import { formatarInteiro } from "./format";
import { formatarPctConcentracao } from "./exclusivos-raridade";
import { esc } from "./html";
import { hashPesquisaMm } from "./mm-enriquecido";
import { hashCompararMM } from "./comparar-mm-rotas";
import { REGIOES, regiaoDaUf } from "./regiao-estado-base";
import { hashRegiao } from "./rotas";

/**
 * Quantas regiões ficam visíveis antes do `<details>` "Ver demais".
 * Evita empilhar a lista completa quando há 4–5 regiões com frota.
 */
export const LIMITE_REGIOES_MODELO_VISIVEL = 3;

/** Totais por UF já carregados para o modelo (chave = sigla). */
export interface TotaisUfModelo {
  uf: string;
  qtd: number;
}

/** Uma Grande Região na distribuição do modelo. */
export interface RegiaoDistribuicaoModelo {
  slug: string;
  nome: string;
  /** Unidades do modelo na região (soma das UFs conhecidas). */
  unidades: number;
  /** Fração 0–1 do total agregado reconhecido. */
  pct: number;
  lider: boolean;
}

export interface DistribuicaoRegioesModelo {
  /** Soma das UFs com região IBGE conhecida. */
  total: number;
  /** Regiões com unidades > 0, maior → menor (desempate por nome). */
  regioes: RegiaoDistribuicaoModelo[];
  /** Região com mais unidades, ou `null` se frota vazia. */
  lider: RegiaoDistribuicaoModelo | null;
}

/**
 * Agrega totais por UF nas 5 Grandes Regiões.
 * UFs desconhecidas / qtd ≤ 0 são ignoradas (não entram no total nem nas %).
 */
export function agregarDistribuicaoRegioesModelo(
  porUf: readonly TotaisUfModelo[],
): DistribuicaoRegioesModelo {
  const porSlug = new Map<string, number>();
  for (const r of REGIOES) porSlug.set(r.slug, 0);

  for (const item of porUf) {
    const qtd = item.qtd;
    if (!(qtd > 0) || !Number.isFinite(qtd)) continue;
    const reg = regiaoDaUf(item.uf);
    if (!reg) continue;
    porSlug.set(reg.slug, (porSlug.get(reg.slug) ?? 0) + qtd);
  }

  const total = [...porSlug.values()].reduce((a, b) => a + b, 0);
  if (!(total > 0)) {
    return { total: 0, regioes: [], lider: null };
  }

  const regioes = REGIOES.map((r) => {
    const unidades = porSlug.get(r.slug) ?? 0;
    return {
      slug: r.slug,
      nome: r.nome,
      unidades,
      pct: unidades / total,
      lider: false,
    };
  })
    .filter((r) => r.unidades > 0)
    .sort(
      (a, b) =>
        b.unidades - a.unidades || a.nome.localeCompare(b.nome, "pt-BR"),
    );

  const lider = regioes[0] ?? null;
  if (lider) lider.lider = true;

  return { total, regioes, lider };
}

/** Ex.: `"Sudeste concentra 58,4% da frota deste modelo"`. */
export function textoLiderRegiaoModelo(
  lider: RegiaoDistribuicaoModelo | null,
): string {
  if (!lider || !(lider.pct > 0)) return "";
  return `${lider.nome} concentra ${formatarPctConcentracao(lider.pct)} da frota deste modelo`;
}

/** Largura da barra (0–100) relativa ao líder (maior total). */
export function larguraBarraRegiaoModelo(
  unidades: number,
  maxUnidades: number,
): number {
  if (!(unidades > 0) || !(maxUnidades > 0)) return 0;
  return Math.min(100, (unidades / maxUnidades) * 100);
}

/**
 * Atalhos compactos: duelo (exceto "Sem modelo informado") e pesquisa.
 * Devolve HTML vazio se nenhum atalho se aplicar.
 */
export function htmlAtalhosModeloRegioes(opts: {
  marcaSlug: string;
  modeloSlug: string;
  modeloNome?: string;
}): string {
  const marca = opts.marcaSlug.trim().toLowerCase();
  const modelo = opts.modeloSlug.trim().toLowerCase();
  if (!marca || !modelo) return "";

  const semInfo = eModeloSemInformacao({
    nome: opts.modeloNome ?? "",
    slug: modelo,
  });

  const partes: string[] = [];
  if (!semInfo) {
    const hrefDuelo = hashCompararMM("modelos", [`${marca}/${modelo}`]);
    if (hrefDuelo.includes("itens=") && !hrefDuelo.includes("sem-modelo")) {
      partes.push(
        `<a class="mun-acao mm-modelo-regioes-atalho" href="${esc(hrefDuelo)}" data-mm-modelo-duelo>` +
          `Abrir no Duelo</a>`,
      );
    }
  }

  const hrefPesq = hashPesquisaMm({
    marcaSlug: marca,
    modeloSlug: modelo,
  });
  partes.push(
    `<a class="mun-acao mun-acao-destaque mm-modelo-regioes-atalho" href="${esc(hrefPesq)}" data-mm-modelo-pesquisa>` +
      `Abrir na Pesquisa</a>`,
  );

  if (!partes.length) return "";
  return (
    `<div class="mun-acoes-rapidas mm-modelo-regioes-atalhos" role="group" aria-label="Atalhos do modelo">` +
    partes.join("") +
    `</div>`
  );
}

/** Uma barra horizontal (link para `#/regiao/:slug`). */
function htmlItemBarraRegiaoModelo(
  r: RegiaoDistribuicaoModelo,
  maxUnidades: number,
): string {
  const w = larguraBarraRegiaoModelo(r.unidades, maxUnidades).toFixed(1);
  const pctTxt = formatarPctConcentracao(r.pct);
  const href = hashRegiao(r.slug);
  const liderCls = r.lider ? " mm-modelo-regiao-item--lider" : "";
  return (
    `<li class="mm-modelo-regiao-item${liderCls}">` +
    `<a class="mm-modelo-regiao-link" href="${esc(href)}">` +
    `<span class="mm-modelo-regiao-rotulo">${esc(r.nome)}</span>` +
    `<span class="mm-modelo-regiao-nums">${esc(formatarInteiro(r.unidades))} · ${esc(pctTxt)}</span>` +
    `<span class="mm-modelo-regiao-barra" aria-hidden="true">` +
    `<span class="mm-modelo-regiao-preenchida" style="width:${w}%"></span>` +
    `</span>` +
    `</a>` +
    `</li>`
  );
}

/**
 * Parte regiões em visíveis + cauda (divulgação progressiva).
 * Com poucas regiões, devolve tudo em `visiveis`.
 */
export function partirRegioesModeloVisivel(
  regioes: readonly RegiaoDistribuicaoModelo[],
  limite = LIMITE_REGIOES_MODELO_VISIVEL,
): {
  visiveis: RegiaoDistribuicaoModelo[];
  resto: RegiaoDistribuicaoModelo[];
} {
  if (regioes.length <= limite) {
    return { visiveis: [...regioes], resto: [] };
  }
  return {
    visiveis: regioes.slice(0, limite),
    resto: regioes.slice(limite),
  };
}

/** Lista de barras horizontais proporcionais (links para `#/regiao/:slug`). */
export function htmlBarrasRegioesModelo(
  regioes: readonly RegiaoDistribuicaoModelo[],
): string {
  if (!regioes.length) return "";
  const max = Math.max(...regioes.map((r) => r.unidades));
  const { visiveis, resto } = partirRegioesModeloVisivel(regioes);
  const lis = visiveis.map((r) => htmlItemBarraRegiaoModelo(r, max)).join("");
  const principal = `<ul class="mm-modelo-regioes-barras" aria-label="Distribuição pelas Grandes Regiões">${lis}</ul>`;
  if (!resto.length) return principal;
  const lisResto = resto.map((r) => htmlItemBarraRegiaoModelo(r, max)).join("");
  const n = resto.length;
  const rotulo =
    n === 1 ? "Ver mais 1 região" : `Ver mais ${formatarInteiro(n)} regiões`;
  return (
    principal +
    `<details class="mm-modelo-regioes-mais">` +
    `<summary>${esc(rotulo)}</summary>` +
    `<div class="mm-modelo-regioes-mais-corpo">` +
    `<ul class="mm-modelo-regioes-barras" aria-label="Demais regiões">${lisResto}</ul>` +
    `</div></details>`
  );
}

/**
 * Seção compacta: destaque da líder, barras e atalhos Duelo/Pesquisa.
 * Vazia se não houver frota agregável por região.
 */
export function htmlSecaoRegioesModelo(opts: {
  porUf: readonly TotaisUfModelo[];
  marcaSlug: string;
  modeloSlug: string;
  modeloNome?: string;
}): string {
  const dist = agregarDistribuicaoRegioesModelo(opts.porUf);
  if (!dist.regioes.length || !dist.lider) return "";

  const liderTxt = textoLiderRegiaoModelo(dist.lider);
  const barras = htmlBarrasRegioesModelo(dist.regioes);
  const atalhos = htmlAtalhosModeloRegioes({
    marcaSlug: opts.marcaSlug,
    modeloSlug: opts.modeloSlug,
    modeloNome: opts.modeloNome,
  });

  return (
    `<section class="secao mm-modelo-regioes mm-detalhe-cartao" data-mm-modelo-regioes>` +
    `<h3>Distribuição pelas Grandes Regiões</h3>` +
    (liderTxt
      ? `<p class="mm-modelo-regioes-lider">${esc(liderTxt)}</p>`
      : "") +
    barras +
    atalhos +
    `</section>`
  );
}
