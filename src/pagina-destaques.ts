/** Página "Destaques e recordes do Brasil" (#/destaques), carregada sob demanda. */

import type { Dados } from "./dados";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { esc } from "./html";
import { linkMapa } from "./municipio";
import { linkMapaFoco } from "./foco-mapa";
import { botaoCopiarLink } from "./copiar-link";
import { botaoImprimir } from "./imprimir";
import { botaoCidadeAleatoria } from "./atalhos";
import { tituloPagina } from "./titulos";
import { hashComparar } from "./comparar";
import {
  HASH_BRASIL,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRanking,
} from "./rotas";
import {
  POP_MINIMA_DESTAQUES,
  linkMapaCrescimento,
  linkMapaMotosPct,
  montarDestaques,
  type CategoriaPredominante,
  type DestaquesCalculados,
  type ExtrasDestaques,
  type ItemMarcaDestaque,
  type ItemModeloDestaque,
  type RecordeMunicipio,
} from "./destaques";
import {
  hashRankingMunicipios,
  type ExtrasRanking,
} from "./ranking-municipios";
import { carregarTipoHistorico, mesCurto } from "./historico";
import { carregarMetaDim, carregarNacionalDim } from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import { carregarIndice } from "./mm";

let renderAtual = 0;

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctVar = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

function navegacao(): string {
  return (
    `<nav class="lug-migalhas" aria-label="Você está em">` +
    `<a href="${esc(linkMapa())}" data-voltar>Mapa</a>` +
    `<span aria-hidden="true"> › </span>` +
    `<a href="${HASH_BRASIL}">Brasil</a>` +
    `<span aria-hidden="true"> › </span>` +
    `<span aria-current="page">Destaques</span></nav>`
  );
}

function linkCidade(m: Pick<RecordeMunicipio, "codigo" | "nome">): string {
  return `<a href="${esc(hashMunicipio(m.codigo, m.nome))}">${esc(m.nome)}</a>`;
}

function fmtValor(
  v: number,
  formato: "inteiro" | "por-mil" | "pct" | "pct-variacao",
): string {
  switch (formato) {
    case "inteiro":
      return formatarInteiro(v);
    case "por-mil":
      return formatarPorMil(v);
    case "pct":
      return pct1.format(v) + "%";
    case "pct-variacao":
      return pctVar.format(v) + "%";
  }
}

function popTxt(p: number): string {
  return formatarInteiro(p) + " hab.";
}

function acoesCartao(links: string[]): string {
  const limpos = links.filter((l) => l.length > 0);
  if (!limpos.length) return "";
  return `<p class="dst-acoes">${limpos.join(" · ")}</p>`;
}

function cartaoSimples(opcoes: {
  titulo: string;
  corpo: string;
  acoes?: string[];
  nota?: string;
}): string {
  return (
    `<article class="dst-cartao">` +
    `<h4 class="dst-cartao-titulo">${esc(opcoes.titulo)}</h4>` +
    `<div class="dst-cartao-corpo">${opcoes.corpo}</div>` +
    (opcoes.nota ? `<p class="nota dst-nota">${opcoes.nota}</p>` : "") +
    acoesCartao(opcoes.acoes ?? []) +
    `</article>`
  );
}

function metaRecorde(l: RecordeMunicipio): string {
  if (typeof l.absoluto === "number")
    return (
      esc(formatarInteiro(l.absoluto)) +
      " motos · " +
      esc(formatarInteiro(l.total)) +
      " veículos · " +
      esc(popTxt(l.populacao))
    );
  return (
    esc(popTxt(l.populacao)) +
    " · " +
    esc(formatarInteiro(l.total)) +
    " veículos"
  );
}

function podium(
  linhas: RecordeMunicipio[],
  formato: "inteiro" | "por-mil" | "pct" | "pct-variacao",
): string {
  if (!linhas.length) return `<p class="nota">Sem dados para este recorde.</p>`;
  return (
    `<ol class="dst-podium">` +
    linhas
      .map(
        (l, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `${linkCidade(l)} <span class="dst-uf">(${esc(l.uf)})</span>` +
          `<span class="dst-valor">${esc(fmtValor(l.valor, formato))}</span>` +
          `<span class="dst-meta">${metaRecorde(l)}</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function compararTop3(linhas: RecordeMunicipio[]): string {
  if (linhas.length < 2) return "";
  return `<a href="${esc(hashComparar(linhas.map((l) => l.codigo)))}">Comparar top 3</a>`;
}

function verRanking(
  indicador:
    | "automoveis-por-mil"
    | "motocicletas-por-mil"
    | "motos-pct"
    | "crescimento"
    | "eletricos"
    | "total",
): string {
  return `<a href="${esc(
    hashRankingMunicipios({
      indicador,
      tipo: "TOTAL",
      regiao: null,
      uf: null,
      pop: POP_MINIMA_DESTAQUES,
      porte: "",
      ordem: "desc",
    }),
  )}">Ver ranking</a>`;
}

function cartaoExtremo(
  titulo: string,
  r: RecordeMunicipio | null,
  ordem: "maior" | "menor",
): string {
  if (!r)
    return cartaoSimples({
      titulo,
      corpo: `<p class="nota">Sem dados.</p>`,
    });
  return cartaoSimples({
    titulo,
    corpo:
      `<p class="dst-destaque">${linkCidade(r)} <span class="dst-uf">(${esc(r.uf)})</span></p>` +
      `<p class="dst-numero">${esc(formatarInteiro(r.valor))} veículos</p>` +
      `<p class="dst-meta">${esc(popTxt(r.populacao))}</p>`,
    acoes: [
      `<a href="${esc(linkMapaFoco({ tipo: "municipio", codigo: r.codigo }))}">Ver no mapa</a>`,
      `<a href="${esc(
        hashRankingMunicipios({
          indicador: "total",
          tipo: "TOTAL",
          regiao: null,
          uf: null,
          pop: 0,
          porte: "",
          ordem: ordem === "maior" ? "desc" : "asc",
        }),
      )}">Ver ranking</a>`,
    ],
  });
}

function cartaoPodio(opcoes: {
  titulo: string;
  linhas: RecordeMunicipio[];
  formato: "por-mil" | "pct" | "pct-variacao";
  indicadorRanking:
    | "automoveis-por-mil"
    | "motocicletas-por-mil"
    | "motos-pct"
    | "crescimento"
    | "eletricos";
  nota?: string;
  acoesExtra?: string[];
}): string {
  return cartaoSimples({
    titulo: opcoes.titulo,
    corpo: podium(opcoes.linhas, opcoes.formato),
    nota: opcoes.nota,
    acoes: [
      compararTop3(opcoes.linhas),
      ...(opcoes.acoesExtra ?? []),
      verRanking(opcoes.indicadorRanking),
    ],
  });
}

function listaMarcas(itens: ItemMarcaDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de marcas.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(formatarInteiro(m.total))}</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function listaModelos(itens: ItemModeloDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de modelos.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashModelo(m.marcaSlug, m.slug))}">${esc(m.marcaNome)} ${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(formatarInteiro(m.total))}</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoCategoria(
  titulo: string,
  cat: CategoriaPredominante | null,
  dim: "cor" | "combustivel",
): string {
  if (!cat)
    return cartaoSimples({
      titulo,
      corpo: `<p class="nota">Sem dados.</p>`,
    });
  const mapa =
    window.location.pathname +
    `?dim=${encodeURIComponent(dim)}&valor=${encodeURIComponent(cat.slug)}`;
  return cartaoSimples({
    titulo,
    corpo:
      `<p class="dst-destaque">${esc(cat.rotulo)}</p>` +
      `<p class="dst-numero">${esc(pct1.format(cat.pct))}%</p>` +
      `<p class="dst-meta">${esc(formatarInteiro(cat.qtd))} veículos</p>`,
    acoes: [`<a href="${esc(mapa)}">Ver no mapa</a>`],
  });
}

function secao(titulo: string, grade: string, intro = ""): string {
  return (
    `<section class="secao dst-secao">` +
    `<h3>${esc(titulo)}</h3>` +
    (intro ? `<p class="dst-intro">${intro}</p>` : "") +
    `<div class="dst-grade">${grade}</div>` +
    `</section>`
  );
}

function notaPiso(): string {
  return `Entre municípios com pelo menos ${formatarInteiro(POP_MINIMA_DESTAQUES)} habitantes.`;
}

function htmlMunicipios(d: DestaquesCalculados): string {
  const notaGeral = d.autosPorMilGeral
    ? `No país todo (sem piso de população), a liderança fica com ${esc(d.autosPorMilGeral.nome)} (${esc(d.autosPorMilGeral.uf)}), com ${esc(formatarPorMil(d.autosPorMilGeral.valor))} automóveis por 1.000 hab. e ${esc(popTxt(d.autosPorMilGeral.populacao))}.`
    : undefined;
  return (
    cartaoExtremo("Maior frota do país", d.maiorFrota, "maior") +
    cartaoExtremo("Menor frota do país", d.menorFrota, "menor") +
    cartaoPodio({
      titulo: "Mais automóveis por 1.000 hab.",
      linhas: d.autosPorMil,
      formato: "por-mil",
      indicadorRanking: "automoveis-por-mil",
      nota: notaGeral,
    }) +
    cartaoPodio({
      titulo: "Mais motocicletas por 1.000 hab.",
      linhas: d.motosPorMil,
      formato: "por-mil",
      indicadorRanking: "motocicletas-por-mil",
    }) +
    cartaoPodio({
      titulo: "Maior fatia de motocicletas",
      linhas: d.motosPct,
      formato: "pct",
      indicadorRanking: "motos-pct",
      nota: `${notaPiso()} Participação de motocicletas no total da frota.`,
      acoesExtra: [
        `<a href="${esc(linkMapaMotosPct(window.location.pathname))}">Ver no mapa</a>`,
      ],
    })
  );
}

function htmlEvolucao(d: DestaquesCalculados, periodo: string | null): string {
  const carregando =
    periodo === null
      ? `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Maior crescimento 2013 → 2026</h4><p class="carregando-mm">Carregando a série histórica…</p></article>`
      : cartaoPodio({
          titulo: "Maior crescimento 2013 → 2026",
          linhas: d.crescimento,
          formato: "pct-variacao",
          indicadorRanking: "crescimento",
          nota: periodo
            ? `Variação do total de veículos (${esc(periodo)}). ${notaPiso()}`
            : notaPiso(),
          acoesExtra: [
            `<a href="${esc(linkMapaCrescimento(window.location.pathname))}">Ver no mapa</a>`,
          ],
        });
  const elet =
    d.eletricos.length > 0
      ? cartaoPodio({
          titulo: "Mais elétricos e híbridos (%)",
          linhas: d.eletricos,
          formato: "pct",
          indicadorRanking: "eletricos",
          nota: `${notaPiso()} Participação na frota com combustível informado.`,
        })
      : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais elétricos e híbridos (%)</h4><p class="carregando-mm">Carregando o perfil de combustível…</p></article>`;
  const cor = d.corPredominante
    ? cartaoCategoria("Cor predominante no Brasil", d.corPredominante, "cor")
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Cor predominante no Brasil</h4><p class="carregando-mm">Carregando…</p></article>`;
  const comb = d.combustivelPredominante
    ? cartaoCategoria(
        "Combustível predominante no Brasil",
        d.combustivelPredominante,
        "combustivel",
      )
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Combustível predominante no Brasil</h4><p class="carregando-mm">Carregando…</p></article>`;
  return carregando + elet + cor + comb;
}

function htmlMarcas(d: DestaquesCalculados, pronto: boolean): string {
  if (!pronto)
    return (
      `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Marcas líderes</h4><p class="carregando-mm">Carregando marcas e modelos…</p></article>` +
      `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Modelos líderes</h4><p class="carregando-mm">Carregando…</p></article>`
    );
  return (
    cartaoSimples({
      titulo: "Marcas líderes",
      corpo: listaMarcas(d.marcas),
      acoes: [`<a href="${esc(hashRanking(null))}">Ver ranking</a>`],
    }) +
    cartaoSimples({
      titulo: "Modelos líderes",
      corpo: listaModelos(d.modelos),
      acoes: [`<a href="${esc(hashRanking(null))}">Ver ranking</a>`],
    })
  );
}

function redesenhar(
  container: HTMLElement,
  d: DestaquesCalculados,
  periodo: string | null,
  mmPronto: boolean,
): void {
  const mun = container.querySelector<HTMLElement>("[data-dst-municipios]");
  const evo = container.querySelector<HTMLElement>("[data-dst-evolucao]");
  const mm = container.querySelector<HTMLElement>("[data-dst-marcas]");
  if (mun) mun.innerHTML = htmlMunicipios(d);
  if (evo) evo.innerHTML = htmlEvolucao(d, periodo);
  if (mm) mm.innerHTML = htmlMarcas(d, mmPronto);
}

async function carregarExtras(): Promise<
  ExtrasDestaques & { periodo: string | null }
> {
  const [historico, metaDim, mapaComb, nacional, indice] = await Promise.all([
    carregarTipoHistorico("total").catch(() => null),
    carregarMetaDim().catch(() => null),
    carregarMapaDim("combustivel").catch(() => null),
    carregarNacionalDim().catch(() => null),
    carregarIndice().catch(() => null),
  ]);

  const combustivel: ExtrasRanking["combustivel"] =
    metaDim && mapaComb
      ? {
          mapa: mapaComb,
          categorias: (metaDim.dimensoes.combustivel?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const meses = historico?.meses ?? [];
  const periodo =
    meses.length >= 2
      ? mesCurto(meses[0]!) + " → " + mesCurto(meses[meses.length - 1]!)
      : null;

  return {
    historico,
    combustivel,
    indice,
    nacionalDim: nacional,
    categoriasCor: metaDim?.dimensoes.cor?.categorias ?? [],
    categoriasCombustivel: metaDim?.dimensoes.combustivel?.categorias ?? [],
    periodo,
  };
}

export function renderizarDestaques(
  container: HTMLElement,
  dados: Dados,
): void {
  const id = ++renderAtual;
  const inicial = montarDestaques(dados);

  container.innerHTML =
    navegacao() +
    `<header class="municipio-cabecalho">` +
    `<h2 class="municipio-titulo">Destaques e recordes do Brasil</h2>` +
    `<p class="municipio-sub">Recordes calculados a partir da frota registrada · ` +
    `<a href="${esc(linkMapa())}" data-voltar>Ver no mapa</a> · ${botaoCopiarLink()} · ${botaoImprimir()} · ${botaoCidadeAleatoria()} · ` +
    `Dados de ${esc(formatarMes(dados.frota.mes))}</p></header>` +
    `<p class="dst-intro-pagina">Uma porta de entrada editorial para a frota brasileira: cada cartão mostra números reais e leva direto à cidade, ao ranking, ao comparador ou ao mapa.</p>` +
    secao(
      "Municípios",
      `<div data-dst-municipios>${htmlMunicipios(inicial)}</div>`,
      notaPiso() + " Nos extremos de frota, entram todos os municípios.",
    ) +
    secao(
      "Evolução e eletrificação",
      `<div data-dst-evolucao>${htmlEvolucao(inicial, null)}</div>`,
    ) +
    secao(
      "Marcas e modelos",
      `<div data-dst-marcas>${htmlMarcas(inicial, false)}</div>`,
      "Totais nacionais do RENAVAM (grupo veículo, sem reboques e máquinas).",
    ) +
    `<p class="nota dst-rodape-nota">Fonte: SENATRAN (frota por município e tipo, combustível, cor, marcas/modelos) e IBGE (população). ` +
    `<a href="${HASH_BRASIL}">Visão geral do Brasil</a> · <a href="${esc(hashRanking(null))}">Rankings</a>.</p>`;

  document.title = tituloPagina("Destaques e recordes");

  void carregarExtras().then((extras) => {
    if (id !== renderAtual) return;
    const { periodo, ...resto } = extras;
    const completo = montarDestaques(dados, resto);
    redesenhar(container, completo, periodo, !!resto.indice);
  });
}
