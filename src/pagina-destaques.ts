/** Página "Destaques e recordes do Brasil" (#/destaques), carregada sob demanda. */

import type { Dados } from "./dados";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { esc } from "./html";
import { linkMapa } from "./municipio";
import { linkMapaFoco } from "./foco-mapa";
import { botaoCopiarLink } from "./copiar-link";
import {
  botaoCopiarResumo,
  conectarCopiarResumo,
  resumoTextoDestaques,
} from "./copiar-resumo";
import { botaoImprimir } from "./imprimir";
import { botaoBaixarCsv } from "./csv";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import {
  atualizarCacheCartaoDestaques,
  lerCacheCartaoDestaques,
} from "./cartao-destaques-png";
import { eModeloSemInformacao, lerComModeloDoHash } from "./dados-mm";
import { tituloPagina } from "./titulos";
import { hashComparar } from "./comparar";
import { hashExclusivos } from "./exclusivos";
import { sortearMunicipioAleatorio } from "./municipio-aleatorio";
import {
  HASH_BRASIL,
  HASH_EXCLUSIVOS,
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRanking,
  hashRegiao,
} from "./rotas";
import {
  FILTRO_DESTAQUES_PADRAO,
  MINIMO_AUTOMATICO,
  POP_MINIMA_DESTAQUES,
  atalhosRegiaoDestaques,
  hashDestaques,
  hashRankingMarcasEspalhadosDestaques,
  hashRankingMarcasIdadeDestaques,
  hashRankingMarcasImportadosDestaques,
  hashRankingModelosDestaques,
  hashRankingModelosEspalhadosDestaques,
  hashRankingModelosIdadeDestaques,
  hashRankingModelosImportadosDestaques,
  lerFiltroDestaques,
  linkCompararTopMM,
  linkMapaAutomoveisPct,
  linkMapaCaminhoesPct,
  linkMapaCaminhonetesPct,
  linkMapaCombustivel,
  linkMapaCrescimento,
  linkMapaDimensao,
  linkMapaMotosPct,
  linkMapaOnibusPct,
  montarDestaques,
  SLUG_ALTA_POTENCIA_MAPA,
  SLUG_ALIENACAO_FIDUCIARIA,
  SLUG_BRANCA,
  SLUG_COLECAO,
  SLUG_DIESEL,
  SLUG_EIXOS_PESADOS_MAPA,
  SLUG_ETANOL,
  SLUG_FLEX,
  SLUG_RESTRICAO_JUDICIAL,
  resumirRecorteDestaques,
  rotuloRecorteDestaques,
  temRecorteDestaques,
  tituloDestaques,
  type CategoriaPredominante,
  type DestaquesCalculados,
  type ExtrasDestaques,
  type FiltroDestaques,
  type ItemMarcaDestaque,
  type ItemMarcaEspalhadosDestaque,
  type ItemMarcaIdadeDestaque,
  type ItemMarcaImportadosDestaque,
  type ItemModeloDestaque,
  type ItemModeloEspalhadosDestaque,
  type ItemModeloIdadeDestaque,
  type ItemModeloImportadosDestaque,
  type RecordeMunicipio,
} from "./destaques";
import { carregarDetalhesMM } from "./ranking-mm";
import { anos } from "./municipio-mm";
import {
  FILTROS_REGIAO_MUNICIPIOS,
  hashRankingMunicipios,
  reconciliarRegiaoUf,
  type ExtrasRanking,
} from "./ranking-municipios";
import { regiaoDaUf, regiaoPorSlug } from "./regiao-estado";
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
      " " +
      esc(l.absolutoRotulo ?? "unidades") +
      " · " +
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
  vazio = "Sem dados para este recorde.",
): string {
  if (!linhas.length) return `<p class="nota">${esc(vazio)}</p>`;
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

function compararTop3MM(href: string | null): string {
  if (!href) return "";
  return `<a href="${esc(href)}">Comparar top 3</a>`;
}

function verRanking(
  indicador:
    | "automoveis-por-mil"
    | "motocicletas-por-mil"
    | "motos-pct"
    | "crescimento"
    | "eletricos"
    | "total"
    | "por-mil"
    | "tipo-pct",
  filtro: FiltroDestaques,
  pop = POP_MINIMA_DESTAQUES,
  ordem: "desc" | "asc" = "desc",
  tipo = "TOTAL",
): string {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  return `<a href="${esc(
    hashRankingMunicipios({
      indicador,
      tipo,
      regiao,
      uf,
      pop,
      porte: "",
      ordem: { coluna: "valor", crescente: ordem === "asc" },
    }),
  )}">Ver ranking</a>`;
}

function linkMapaRecorte(filtro: FiltroDestaques): string {
  if (filtro.uf)
    return `<a href="${esc(linkMapaFoco({ tipo: "uf", uf: filtro.uf }))}">Ver no mapa</a>`;
  if (filtro.regiao)
    return `<a href="${esc(linkMapaFoco({ tipo: "regiao", slug: filtro.regiao }))}">Ver no mapa</a>`;
  return `<a href="${esc(linkMapa())}" data-voltar>Ver no mapa</a>`;
}

/** Chips rápidos Brasil / regiões acima da barra de filtros. */
function faixaPresets(filtro: FiltroDestaques): string {
  return (
    '<div class="rm-presets" role="group" aria-label="Atalhos de região">' +
    atalhosRegiaoDestaques(filtro)
      .map((p) => {
        return (
          '<a class="preset-chip' +
          (p.ativo ? " ativo" : "") +
          '" href="' +
          esc(p.href) +
          '"' +
          (p.ativo ? ' aria-current="true"' : ' aria-current="false"') +
          ">" +
          esc(p.rotulo) +
          "</a>"
        );
      })
      .join("") +
    "</div>"
  );
}

/** Faixa com totais do recorte geográfico e link para a página do lugar. */
function faixaResumoRecorte(dados: Dados, filtro: FiltroDestaques): string {
  const r = resumirRecorteDestaques(dados, filtro);
  const partes: string[] = [
    formatarInteiro(r.municipios) +
      (r.municipios === 1 ? " município" : " municípios"),
    formatarInteiro(r.frota) + " veículos",
  ];
  if (r.porMil !== null)
    partes.push(formatarPorMil(r.porMil) + " por 1.000 hab.");
  if (r.pctBrasil !== null)
    partes.push(pct1.format(r.pctBrasil) + "% da frota do Brasil");

  let link = "";
  if (filtro.uf) {
    link =
      ' · <a href="' +
      esc(hashEstado(filtro.uf)) +
      '">Abrir página do estado</a>';
  } else if (filtro.regiao) {
    link =
      ' · <a href="' +
      esc(hashRegiao(filtro.regiao)) +
      '">Abrir página da região</a>';
  }

  return (
    '<p class="rm-resumo-recorte" aria-live="polite">' +
    esc(partes.join(" • ")) +
    link +
    "</p>"
  );
}

function controles(dados: Dados, filtro: FiltroDestaques): string {
  const regiaoUi =
    filtro.regiao ?? (filtro.uf ? (regiaoDaUf(filtro.uf)?.slug ?? null) : null);
  const ufsPermitidas = regiaoUi
    ? new Set(regiaoPorSlug(regiaoUi)?.ufs ?? [])
    : null;
  const ufs = Object.entries(dados.meta.ufs)
    .filter(([s]) => !ufsPermitidas || ufsPermitidas.has(s))
    .sort((a, b) => a[1].localeCompare(b[1], "pt-BR"));
  const rotuloTodos = regiaoUi ? "Todos da região" : "Todo o Brasil";
  const sel = (v: boolean) => (v ? " selected" : "");
  return (
    faixaPresets(filtro) +
    '<div class="lista-controles dst-controles" role="search" aria-label="Recorte geográfico">' +
    '<label>Região <select id="dst-regiao">' +
    FILTROS_REGIAO_MUNICIPIOS.map((f) => {
      const marcada = f.slug === null ? !regiaoUi : f.slug === regiaoUi;
      return (
        '<option value="' +
        (f.slug ?? "") +
        '"' +
        sel(marcada) +
        ">" +
        esc(f.rotulo) +
        "</option>"
      );
    }).join("") +
    "</select></label>" +
    '<label>Estado <select id="dst-uf"><option value="">' +
    esc(rotuloTodos) +
    "</option>" +
    ufs
      .map(
        ([s, n]) =>
          '<option value="' +
          s +
          '"' +
          sel(s === filtro.uf) +
          ">" +
          esc(n) +
          " (" +
          s +
          ")</option>",
      )
      .join("") +
    "</select></label></div>"
  );
}

function cartaoExtremo(
  titulo: string,
  r: RecordeMunicipio | null,
  ordem: "maior" | "menor",
  filtro: FiltroDestaques,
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
      verRanking("total", filtro, 0, ordem === "maior" ? "desc" : "asc"),
    ],
  });
}

/** Nota discreta quando o recorte tem poucos municípios ≥ 50 mil (não vazios). */
function notaPisoRecorte(
  linhas: RecordeMunicipio[],
  filtro: FiltroDestaques,
): string | undefined {
  if (!temRecorteDestaques(filtro)) return undefined;
  if (linhas.length === 0) return undefined;
  if (linhas.length < 3)
    return `Só ${formatarInteiro(linhas.length)} município${linhas.length === 1 ? "" : "s"} com pelo menos ${formatarInteiro(POP_MINIMA_DESTAQUES)} habitantes neste recorte.`;
  return undefined;
}

function juntarNotas(...partes: (string | undefined)[]): string | undefined {
  const limpas = partes.filter((p): p is string => !!p && p.length > 0);
  return limpas.length ? limpas.join(" ") : undefined;
}

function cartaoPodio(opcoes: {
  titulo: string;
  linhas: RecordeMunicipio[];
  formato: "por-mil" | "pct" | "pct-variacao";
  /**
   * Indicador do “Ver ranking”. Omitir quando o cartão só tem mapa
   * (ex.: diesel / GNV / flex / etanol — sem indicador dedicado no ranking
   * de municípios).
   */
  indicadorRanking?:
    | "automoveis-por-mil"
    | "motocicletas-por-mil"
    | "motos-pct"
    | "crescimento"
    | "eletricos"
    | "por-mil"
    | "tipo-pct";
  filtro: FiltroDestaques;
  nota?: string;
  acoesExtra?: string[];
  /** Coluna SENATRAN no ranking (padrão TOTAL; ex.: CAMINHAO). */
  tipoRanking?: string;
  /** Direção do “Ver ranking” (padrão desc; use asc em “Menos …”). */
  ordemRanking?: "desc" | "asc";
}): string {
  const vazio = temRecorteDestaques(opcoes.filtro)
    ? `Nenhum município com pelo menos ${formatarInteiro(POP_MINIMA_DESTAQUES)} habitantes neste recorte.`
    : "Sem dados para este recorde.";
  return cartaoSimples({
    titulo: opcoes.titulo,
    corpo: podium(opcoes.linhas, opcoes.formato, vazio),
    nota: opcoes.nota,
    acoes: [
      compararTop3(opcoes.linhas),
      ...(opcoes.acoesExtra ?? []),
      ...(opcoes.indicadorRanking
        ? [
            verRanking(
              opcoes.indicadorRanking,
              opcoes.filtro,
              POP_MINIMA_DESTAQUES,
              opcoes.ordemRanking ?? "desc",
              opcoes.tipoRanking ?? "TOTAL",
            ),
          ]
        : []),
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

const fmtAnoMedio = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

function listaMarcasIdade(itens: ItemMarcaIdadeDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de marcas.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(fmtAnoMedio.format(m.anoMedio))} · ${esc(anos(m.idade))}</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoMarcasIdade(
  titulo: string,
  itens: ItemMarcaIdadeDestaque[],
  ordem: "mais-novos" | "mais-antigos",
): string {
  return cartaoSimples({
    titulo,
    corpo: listaMarcasIdade(itens),
    nota: `Entre marcas com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos (mesmo critério do ranking).`,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "marcas",
          itens.map((m) => m.slug),
        ),
      ),
      `<a href="${esc(hashRankingMarcasIdadeDestaques(ordem))}">Ver ranking</a>`,
    ],
  });
}

function listaMarcasImportadas(itens: ItemMarcaImportadosDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de marcas.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(pct1.format(m.pctImportados * 100))}% importados</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoMarcasImportadas(itens: ItemMarcaImportadosDestaque[]): string {
  return cartaoSimples({
    titulo: "Marcas mais importadas",
    corpo: listaMarcasImportadas(itens),
    nota: `Entre marcas com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos (mesmo critério do ranking).`,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "marcas",
          itens.map((m) => m.slug),
        ),
      ),
      `<a href="${esc(hashRankingMarcasImportadosDestaques())}">Ver ranking</a>`,
    ],
  });
}

function listaMarcasEspalhadas(itens: ItemMarcaEspalhadosDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de marcas.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(formatarInteiro(m.municipios))} município${m.municipios === 1 ? "" : "s"}</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoMarcasEspalhadas(itens: ItemMarcaEspalhadosDestaque[]): string {
  return cartaoSimples({
    titulo: "Marcas mais espalhadas no Brasil",
    corpo: listaMarcasEspalhadas(itens),
    nota: `Entre marcas com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos (mesmo critério do ranking com esse piso).`,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "marcas",
          itens.map((m) => m.slug),
        ),
      ),
      `<a href="${esc(hashRankingMarcasEspalhadosDestaques())}">Ver ranking</a>`,
    ],
  });
}

function listaModelosIdade(itens: ItemModeloIdadeDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de modelos.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashModelo(m.marcaSlug, m.slug))}">${esc(m.marcaNome)} ${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(fmtAnoMedio.format(m.anoMedio))} · ${esc(anos(m.idade))}</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoModelosIdade(
  titulo: string,
  itens: ItemModeloIdadeDestaque[],
  ordem: "mais-novos" | "mais-antigos",
): string {
  return cartaoSimples({
    titulo,
    corpo: listaModelosIdade(itens),
    nota: `Entre modelos com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos, sem “Sem modelo informado” (mesmo critério do ranking).`,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "modelos",
          itens.map((m) => `${m.marcaSlug}/${m.slug}`),
        ),
      ),
      `<a href="${esc(hashRankingModelosIdadeDestaques(ordem))}">Ver ranking</a>`,
    ],
  });
}

function listaModelosImportados(itens: ItemModeloImportadosDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de modelos.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashModelo(m.marcaSlug, m.slug))}">${esc(m.marcaNome)} ${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(pct1.format(m.pctImportados * 100))}% importados</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoModelosImportados(
  itens: ItemModeloImportadosDestaque[],
): string {
  return cartaoSimples({
    titulo: "Modelos mais importados",
    corpo: listaModelosImportados(itens),
    nota: `Entre modelos com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos, sem “Sem modelo informado” (mesmo critério do ranking).`,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "modelos",
          itens.map((m) => `${m.marcaSlug}/${m.slug}`),
        ),
      ),
      `<a href="${esc(hashRankingModelosImportadosDestaques())}">Ver ranking</a>`,
    ],
  });
}

function listaModelosEspalhados(itens: ItemModeloEspalhadosDestaque[]): string {
  if (!itens.length) return `<p class="nota">Sem dados de modelos.</p>`;
  return (
    `<ol class="dst-podium">` +
    itens
      .map(
        (m, i) =>
          `<li><span class="dst-pos" aria-hidden="true">${i + 1}</span>` +
          `<span class="dst-podium-texto">` +
          `<a href="${esc(hashModelo(m.marcaSlug, m.slug))}">${esc(m.marcaNome)} ${esc(m.nome)}</a>` +
          `<span class="dst-valor">${esc(formatarInteiro(m.municipios))} município${m.municipios === 1 ? "" : "s"}</span>` +
          `<span class="dst-meta">${esc(formatarInteiro(m.total))} veículos</span>` +
          `</span></li>`,
      )
      .join("") +
    `</ol>`
  );
}

function cartaoModelosEspalhados(
  itens: ItemModeloEspalhadosDestaque[],
): string {
  return cartaoSimples({
    titulo: "Modelos mais espalhados no Brasil",
    corpo: listaModelosEspalhados(itens),
    nota: `Entre modelos com pelo menos ${formatarInteiro(MINIMO_AUTOMATICO)} veículos, sem “Sem modelo informado” (mesmo critério do ranking com esse piso).`,
    acoes: [
      compararTop3MM(
        linkCompararTopMM(
          "modelos",
          itens.map((m) => `${m.marcaSlug}/${m.slug}`),
        ),
      ),
      `<a href="${esc(hashRankingModelosEspalhadosDestaques())}">Ver ranking</a>`,
    ],
  });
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

function escopoFrase(filtro: FiltroDestaques): {
  doLugar: string;
  noLugarTodo: string;
} {
  if (filtro.uf) return { doLugar: "do estado", noLugarTodo: "No estado todo" };
  if (filtro.regiao)
    return { doLugar: "da região", noLugarTodo: "Na região toda" };
  return { doLugar: "do país", noLugarTodo: "No país todo" };
}

function htmlMunicipios(
  d: DestaquesCalculados,
  filtro: FiltroDestaques,
): string {
  const escopo = escopoFrase(filtro);
  const notaGeral = d.autosPorMilGeral
    ? `${escopo.noLugarTodo} (sem piso de população), a liderança fica com ${esc(d.autosPorMilGeral.nome)} (${esc(d.autosPorMilGeral.uf)}), com ${esc(formatarPorMil(d.autosPorMilGeral.valor))} automóveis por 1.000 hab. e ${esc(popTxt(d.autosPorMilGeral.populacao))}.`
    : undefined;
  return (
    cartaoExtremo(
      `Maior frota ${escopo.doLugar}`,
      d.maiorFrota,
      "maior",
      filtro,
    ) +
    cartaoExtremo(
      `Menor frota ${escopo.doLugar}`,
      d.menorFrota,
      "menor",
      filtro,
    ) +
    cartaoPodio({
      titulo: "Menos veículos por 1.000 hab.",
      linhas: d.menosVeiculosPorMil,
      formato: "por-mil",
      indicadorRanking: "por-mil",
      filtro,
      ordemRanking: "asc",
      nota: juntarNotas(
        `${notaPiso()} Menor motorização (frota total / população).`,
        notaPisoRecorte(d.menosVeiculosPorMil, filtro),
      ),
    }) +
    cartaoPodio({
      titulo: "Mais automóveis por 1.000 hab.",
      linhas: d.autosPorMil,
      formato: "por-mil",
      indicadorRanking: "automoveis-por-mil",
      filtro,
      nota: juntarNotas(notaGeral, notaPisoRecorte(d.autosPorMil, filtro)),
    }) +
    cartaoPodio({
      titulo: "Maior fatia de automóveis",
      linhas: d.autosPct,
      formato: "pct",
      indicadorRanking: "tipo-pct",
      filtro,
      tipoRanking: "AUTOMOVEL",
      nota: juntarNotas(
        `${notaPiso()} Participação de automóveis no total da frota.`,
        notaPisoRecorte(d.autosPct, filtro),
      ),
      acoesExtra: [
        `<a href="${esc(linkMapaAutomoveisPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
      ],
    }) +
    cartaoPodio({
      titulo: "Mais motocicletas por 1.000 hab.",
      linhas: d.motosPorMil,
      formato: "por-mil",
      indicadorRanking: "motocicletas-por-mil",
      filtro,
      nota: notaPisoRecorte(d.motosPorMil, filtro),
    }) +
    cartaoPodio({
      titulo: "Maior fatia de motocicletas",
      linhas: d.motosPct,
      formato: "pct",
      indicadorRanking: "motos-pct",
      filtro,
      nota: juntarNotas(
        `${notaPiso()} Participação de motocicletas no total da frota.`,
        notaPisoRecorte(d.motosPct, filtro),
      ),
      acoesExtra: [
        `<a href="${esc(linkMapaMotosPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
      ],
    }) +
    cartaoPodio({
      titulo: "Mais caminhões por 1.000 hab.",
      linhas: d.caminhoesPorMil,
      formato: "por-mil",
      indicadorRanking: "por-mil",
      filtro,
      tipoRanking: "CAMINHAO",
      nota: notaPisoRecorte(d.caminhoesPorMil, filtro),
    }) +
    cartaoPodio({
      titulo: "Maior fatia de caminhões",
      linhas: d.caminhoesPct,
      formato: "pct",
      indicadorRanking: "tipo-pct",
      filtro,
      tipoRanking: "CAMINHAO",
      nota: juntarNotas(
        `${notaPiso()} Participação de caminhões no total da frota.`,
        notaPisoRecorte(d.caminhoesPct, filtro),
      ),
      acoesExtra: [
        `<a href="${esc(linkMapaCaminhoesPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
      ],
    }) +
    cartaoPodio({
      titulo: "Mais ônibus por 1.000 hab.",
      linhas: d.onibusPorMil,
      formato: "por-mil",
      indicadorRanking: "por-mil",
      filtro,
      tipoRanking: "ONIBUS",
      nota: notaPisoRecorte(d.onibusPorMil, filtro),
    }) +
    cartaoPodio({
      titulo: "Maior fatia de ônibus",
      linhas: d.onibusPct,
      formato: "pct",
      indicadorRanking: "tipo-pct",
      filtro,
      tipoRanking: "ONIBUS",
      nota: juntarNotas(
        `${notaPiso()} Participação de ônibus no total da frota.`,
        notaPisoRecorte(d.onibusPct, filtro),
      ),
      acoesExtra: [
        `<a href="${esc(linkMapaOnibusPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
      ],
    }) +
    cartaoPodio({
      titulo: "Mais caminhonetes por 1.000 hab.",
      linhas: d.caminhonetesPorMil,
      formato: "por-mil",
      indicadorRanking: "por-mil",
      filtro,
      tipoRanking: "CAMINHONETE",
      nota: notaPisoRecorte(d.caminhonetesPorMil, filtro),
    }) +
    cartaoPodio({
      titulo: "Maior fatia de caminhonetes",
      linhas: d.caminhonetesPct,
      formato: "pct",
      indicadorRanking: "tipo-pct",
      filtro,
      tipoRanking: "CAMINHONETE",
      nota: juntarNotas(
        `${notaPiso()} Participação de caminhonetes no total da frota.`,
        notaPisoRecorte(d.caminhonetesPct, filtro),
      ),
      acoesExtra: [
        `<a href="${esc(linkMapaCaminhonetesPct(window.location.pathname, filtro))}">Ver no mapa</a>`,
      ],
    })
  );
}

function sufixoNacional(filtro: FiltroDestaques): string {
  return temRecorteDestaques(filtro) ? " (no Brasil inteiro)" : " no Brasil";
}

function htmlEvolucao(
  d: DestaquesCalculados,
  periodo: string | null,
  filtro: FiltroDestaques,
  combustivelPronto = false,
  potenciaPronto = false,
  especiePronto = false,
  restricaoPronto = false,
  corMapaPronto = false,
  eixosPronto = false,
): string {
  const carregando =
    periodo === null
      ? `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Maior crescimento 2013 → 2026</h4><p class="carregando-mm">Carregando a série histórica…</p></article>`
      : cartaoPodio({
          titulo: "Maior crescimento 2013 → 2026",
          linhas: d.crescimento,
          formato: "pct-variacao",
          indicadorRanking: "crescimento",
          filtro,
          nota: juntarNotas(
            periodo
              ? `Variação do total de veículos (${esc(periodo)}). ${notaPiso()}`
              : notaPiso(),
            notaPisoRecorte(d.crescimento, filtro),
          ),
          acoesExtra: [
            `<a href="${esc(linkMapaCrescimento(window.location.pathname, filtro))}">Ver no mapa</a>`,
          ],
        });
  const elet = combustivelPronto
    ? cartaoPodio({
        titulo: "Mais elétricos e híbridos (%)",
        linhas: d.eletricos,
        formato: "pct",
        indicadorRanking: "eletricos",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação na frota com combustível informado.`,
          notaPisoRecorte(d.eletricos, filtro),
        ),
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais elétricos e híbridos (%)</h4><p class="carregando-mm">Carregando o perfil de combustível…</p></article>`;
  const diesel = combustivelPronto
    ? cartaoPodio({
        titulo: "Mais veículos a diesel (%)",
        linhas: d.diesel,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Diesel (slug ${SLUG_DIESEL}) — sem diesel/elétrico nem misturas com GNV.`,
          notaPisoRecorte(d.diesel, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, SLUG_DIESEL, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos a diesel (%)</h4><p class="carregando-mm">Carregando o perfil de combustível…</p></article>`;
  const gnv = combustivelPronto
    ? cartaoPodio({
        titulo: "Mais veículos a GNV (%)",
        linhas: d.gnv,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Soma de todas as categorias com gás natural veicular (GNV), inclusive misturas.`,
          notaPisoRecorte(d.gnv, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, "gas-natural-veicular", filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos a GNV (%)</h4><p class="carregando-mm">Carregando o perfil de combustível…</p></article>`;
  const flex = combustivelPronto
    ? cartaoPodio({
        titulo: "Mais veículos flex (%)",
        linhas: d.flex,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Álcool / Gasolina (flex) (slug ${SLUG_FLEX}) — sem flex+GNV nem híbrido flex.`,
          notaPisoRecorte(d.flex, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, SLUG_FLEX, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos flex (%)</h4><p class="carregando-mm">Carregando o perfil de combustível…</p></article>`;
  const etanol = combustivelPronto
    ? cartaoPodio({
        titulo: "Mais veículos a etanol (%)",
        linhas: d.etanol,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Só a categoria Álcool (slug ${SLUG_ETANOL}) — sem álcool+GNV nem etanol/elétrico.`,
          notaPisoRecorte(d.etanol, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaCombustivel(window.location.pathname, SLUG_ETANOL, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos a etanol (%)</h4><p class="carregando-mm">Carregando o perfil de combustível…</p></article>`;
  const altaPot = potenciaPronto
    ? cartaoPodio({
        titulo: "Mais veículos de alta potência (200+ cv, %)",
        linhas: d.altaPotencia,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Soma das faixas 201–300, 301–500 e acima de 500 cv, dividida pela frota total da dimensão potência (todas as faixas, inclusive não informada — mesmo critério de combustível).`,
          notaPisoRecorte(d.altaPotencia, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "potencia", SLUG_ALTA_POTENCIA_MAPA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos de alta potência (200+ cv, %)</h4><p class="carregando-mm">Carregando o perfil de potência…</p></article>`;
  const colecao = especiePronto
    ? cartaoPodio({
        titulo: "Mais veículos de coleção (por 100 mil hab.)",
        linhas: d.colecao,
        formato: "por-mil",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Categoria Coleção (placa preta / antigomobilismo) por 100 mil habitantes; municípios sem veículos de coleção ficam de fora.`,
          notaPisoRecorte(d.colecao, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "especie", SLUG_COLECAO, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos de coleção (por 100 mil hab.)</h4><p class="carregando-mm">Carregando o perfil de espécie…</p></article>`;
  const alienacao = restricaoPronto
    ? cartaoPodio({
        titulo: "Mais veículos financiados (alienação fiduciária, %)",
        linhas: d.alienacaoFiduciaria,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com alienação fiduciária na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.alienacaoFiduciaria, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_ALIENACAO_FIDUCIARIA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos financiados (alienação fiduciária, %)</h4><p class="carregando-mm">Carregando o perfil de restrição…</p></article>`;
  const judicial = restricaoPronto
    ? cartaoPodio({
        titulo: "Mais veículos com restrição judicial (%)",
        linhas: d.restricaoJudicial,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação de veículos com restrição judicial na frota do município (denominador = frota real; um veículo pode ter mais de uma restrição).`,
          notaPisoRecorte(d.restricaoJudicial, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "restricao", SLUG_RESTRICAO_JUDICIAL, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos com restrição judicial (%)</h4><p class="carregando-mm">Carregando o perfil de restrição…</p></article>`;
  const brancos = corMapaPronto
    ? cartaoPodio({
        titulo: "Mais veículos brancos (%)",
        linhas: d.brancos,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Participação da cor Branca (slug ${SLUG_BRANCA}) na frota do município, dividida pela frota total da dimensão cor (todas as cores, inclusive sem informação — mesmo critério de combustível).`,
          notaPisoRecorte(d.brancos, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "cor", SLUG_BRANCA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos brancos (%)</h4><p class="carregando-mm">Carregando o perfil de cor…</p></article>`;
  const pesados = eixosPronto
    ? cartaoPodio({
        titulo: "Mais veículos pesados (3+ eixos, %)",
        linhas: d.pesados,
        formato: "pct",
        filtro,
        nota: juntarNotas(
          `${notaPiso()} Soma das faixas 3 eixos, 4 eixos e 5 ou mais eixos, dividida pela frota total da dimensão eixos (todas as faixas, inclusive não informado — mesmo critério de combustível).`,
          notaPisoRecorte(d.pesados, filtro),
        ),
        acoesExtra: [
          `<a href="${esc(linkMapaDimensao(window.location.pathname, "eixos", SLUG_EIXOS_PESADOS_MAPA, filtro))}">Ver no mapa</a>`,
        ],
      })
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Mais veículos pesados (3+ eixos, %)</h4><p class="carregando-mm">Carregando o perfil de eixos…</p></article>`;
  const tituloCor = "Cor predominante" + sufixoNacional(filtro);
  const tituloComb = "Combustível predominante" + sufixoNacional(filtro);
  const cor = d.corPredominante
    ? cartaoCategoria(tituloCor, d.corPredominante, "cor")
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">${esc(tituloCor)}</h4><p class="carregando-mm">Carregando…</p></article>`;
  const comb = d.combustivelPredominante
    ? cartaoCategoria(tituloComb, d.combustivelPredominante, "combustivel")
    : `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">${esc(tituloComb)}</h4><p class="carregando-mm">Carregando…</p></article>`;
  return (
    carregando +
    elet +
    diesel +
    gnv +
    flex +
    etanol +
    altaPot +
    colecao +
    alienacao +
    judicial +
    brancos +
    pesados +
    cor +
    comb
  );
}

function htmlMarcas(
  d: DestaquesCalculados,
  pronto: boolean,
  filtro: FiltroDestaques,
  idadePronta = false,
): string {
  const sufixo = temRecorteDestaques(filtro) ? " no Brasil inteiro" : "";
  const notaNacional = temRecorteDestaques(filtro)
    ? "Totais nacionais do RENAVAM — não filtrados pelo recorte geográfico."
    : undefined;
  const brasil = !temRecorteDestaques(filtro);
  const cartoesIdade = (): string => {
    if (!brasil) return "";
    if (!pronto || !idadePronta)
      return (
        `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Marcas com frota mais nova</h4><p class="carregando-mm">Carregando idade média das marcas…</p></article>` +
        `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Marcas com frota mais antiga</h4><p class="carregando-mm">Carregando…</p></article>` +
        `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Marcas mais importadas</h4><p class="carregando-mm">Carregando importados das marcas…</p></article>` +
        `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Marcas mais espalhadas no Brasil</h4><p class="carregando-mm">Carregando…</p></article>` +
        `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Modelos com frota mais nova</h4><p class="carregando-mm">Carregando idade média dos modelos…</p></article>` +
        `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Modelos com frota mais antiga</h4><p class="carregando-mm">Carregando…</p></article>` +
        `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Modelos mais importados</h4><p class="carregando-mm">Carregando importados dos modelos…</p></article>` +
        `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Modelos mais espalhados no Brasil</h4><p class="carregando-mm">Carregando…</p></article>`
      );
    return (
      cartaoMarcasIdade(
        "Marcas com frota mais nova",
        d.marcasMaisNovas,
        "mais-novos",
      ) +
      cartaoMarcasIdade(
        "Marcas com frota mais antiga",
        d.marcasMaisAntigas,
        "mais-antigos",
      ) +
      cartaoMarcasImportadas(d.marcasMaisImportadas) +
      cartaoMarcasEspalhadas(d.marcasMaisEspalhadas) +
      cartaoModelosIdade(
        "Modelos com frota mais nova",
        d.modelosMaisNovos,
        "mais-novos",
      ) +
      cartaoModelosIdade(
        "Modelos com frota mais antiga",
        d.modelosMaisAntigos,
        "mais-antigos",
      ) +
      cartaoModelosImportados(d.modelosMaisImportados) +
      cartaoModelosEspalhados(d.modelosMaisEspalhados)
    );
  };
  if (!pronto)
    return (
      `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Marcas líderes${esc(sufixo)}</h4><p class="carregando-mm">Carregando marcas e modelos…</p></article>` +
      `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Modelos líderes${esc(sufixo)}</h4><p class="carregando-mm">Carregando…</p></article>` +
      cartoesIdade() +
      `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Carros exclusivos${esc(sufixo)}</h4><p class="carregando-mm">Carregando…</p></article>` +
      `<article class="dst-cartao" aria-busy="true"><h4 class="dst-cartao-titulo">Motos exclusivas${esc(sufixo)}</h4><p class="carregando-mm">Carregando…</p></article>`
    );
  return (
    cartaoSimples({
      titulo: "Marcas líderes" + sufixo,
      corpo: listaMarcas(d.marcas),
      nota: notaNacional,
      acoes: [
        compararTop3MM(
          linkCompararTopMM(
            "marcas",
            d.marcas.map((m) => m.slug),
          ),
        ),
        `<a href="${esc(hashRanking(null))}">Ver ranking</a>`,
      ],
    }) +
    cartaoSimples({
      titulo: "Modelos líderes" + sufixo,
      corpo: listaModelos(d.modelos),
      nota: notaNacional,
      acoes: [
        compararTop3MM(
          linkCompararTopMM(
            "modelos",
            d.modelos.map((m) => `${m.marcaSlug}/${m.slug}`),
          ),
        ),
        `<a href="${esc(hashRankingModelosDestaques())}">Ver ranking</a>`,
      ],
    }) +
    cartoesIdade() +
    cartaoSimples({
      titulo: "Carros exclusivos" + sufixo,
      corpo: listaMarcas(d.exclusivasCarros),
      nota: notaNacional,
      acoes: [
        compararTop3MM(
          linkCompararTopMM(
            "marcas",
            d.exclusivasCarros.map((m) => m.slug),
          ),
        ),
        `<a href="${HASH_EXCLUSIVOS}">Ver todas em Exclusivos →</a>`,
      ],
    }) +
    cartaoSimples({
      titulo: "Motos exclusivas" + sufixo,
      corpo: listaMarcas(d.exclusivasMotos),
      nota: notaNacional,
      acoes: [
        compararTop3MM(
          linkCompararTopMM(
            "marcas",
            d.exclusivasMotos.map((m) => m.slug),
          ),
        ),
        `<a href="${esc(hashExclusivos("motos-exclusivas"))}">Ver todas em Exclusivos →</a>`,
      ],
    })
  );
}

function guardarCacheCartao(
  dados: Dados,
  d: DestaquesCalculados,
  filtro: FiltroDestaques,
): void {
  atualizarCacheCartaoDestaques({
    filtro,
    destaques: d,
    mes: dados.frota.mes,
    ufs: dados.meta.ufs,
  });
}

/** Rótulo do recorte no título do Copiar resumo. */
function rotuloResumoDestaques(
  filtro: FiltroDestaques,
  ufs: Record<string, string>,
): string {
  if (filtro.uf) {
    const nome = ufs[filtro.uf] ?? filtro.uf;
    return `${nome} (${filtro.uf})`;
  }
  const rotulo = rotuloRecorteDestaques(filtro, ufs);
  return rotulo ?? "Brasil";
}

function municipioResumo(
  r: RecordeMunicipio | null | undefined,
): { nome: string; uf: string; valor: number } | null {
  if (!r) return null;
  return { nome: r.nome, uf: r.uf, valor: r.valor };
}

/** Monta o texto do Copiar resumo a partir do cache/atual da página. */
function montarTextoResumoDestaques(
  dados: Dados,
  filtro: FiltroDestaques,
  d: DestaquesCalculados,
): string {
  const comModelo = lerComModeloDoHash(window.location.hash);
  const autos = d.autosPorMil[0] ?? d.autosPorMilGeral;
  const modelo =
    (comModelo
      ? d.modelos.find((m) => !eModeloSemInformacao(m))
      : d.modelos[0]) ?? null;
  const carro = d.exclusivasCarros[0] ?? null;
  const moto = d.exclusivasMotos[0] ?? null;
  return resumoTextoDestaques({
    recorte: rotuloResumoDestaques(filtro, dados.meta.ufs),
    mes: dados.frota.mes,
    autosPorMil: municipioResumo(autos),
    motosPorMil: municipioResumo(d.motosPorMil[0]),
    caminhoesPorMil: municipioResumo(d.caminhoesPorMil[0]),
    crescimento: municipioResumo(d.crescimento[0]),
    marcaLider: d.marcas[0]
      ? { nome: d.marcas[0].nome, total: d.marcas[0].total }
      : null,
    modeloLider: modelo
      ? {
          nome: `${modelo.marcaNome} ${modelo.nome}`,
          total: modelo.total,
        }
      : null,
    carroExclusivo: carro ? { nome: carro.nome, total: carro.total } : null,
    motoExclusiva: moto ? { nome: moto.nome, total: moto.total } : null,
    comModelo,
    url: window.location.href,
  });
}

function redesenhar(
  container: HTMLElement,
  d: DestaquesCalculados,
  periodo: string | null,
  mmPronto: boolean,
  filtro: FiltroDestaques,
  combustivelPronto: boolean,
  dados: Dados,
  idadePronta = false,
  potenciaPronto = false,
  especiePronto = false,
  restricaoPronto = false,
  corMapaPronto = false,
  eixosPronto = false,
): void {
  const mun = container.querySelector<HTMLElement>("[data-dst-municipios]");
  const evo = container.querySelector<HTMLElement>("[data-dst-evolucao]");
  const mm = container.querySelector<HTMLElement>("[data-dst-marcas]");
  if (mun) mun.innerHTML = htmlMunicipios(d, filtro);
  if (evo)
    evo.innerHTML = htmlEvolucao(
      d,
      periodo,
      filtro,
      combustivelPronto,
      potenciaPronto,
      especiePronto,
      restricaoPronto,
      corMapaPronto,
      eixosPronto,
    );
  if (mm) mm.innerHTML = htmlMarcas(d, mmPronto, filtro, idadePronta);
  guardarCacheCartao(dados, d, filtro);
}

async function carregarExtras(): Promise<
  ExtrasDestaques & { periodo: string | null }
> {
  const [
    historico,
    metaDim,
    mapaComb,
    mapaPot,
    mapaEsp,
    mapaRest,
    mapaCor,
    mapaEixos,
    nacional,
    indice,
  ] = await Promise.all([
    carregarTipoHistorico("total").catch(() => null),
    carregarMetaDim().catch(() => null),
    carregarMapaDim("combustivel").catch(() => null),
    carregarMapaDim("potencia").catch(() => null),
    carregarMapaDim("especie").catch(() => null),
    carregarMapaDim("restricao").catch(() => null),
    carregarMapaDim("cor").catch(() => null),
    carregarMapaDim("eixos").catch(() => null),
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

  const potencia =
    metaDim && mapaPot
      ? {
          mapa: mapaPot,
          categorias: (metaDim.dimensoes.potencia?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const especie =
    metaDim && mapaEsp
      ? {
          mapa: mapaEsp,
          categorias: (metaDim.dimensoes.especie?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const restricao =
    metaDim && mapaRest
      ? {
          mapa: mapaRest,
          categorias: (metaDim.dimensoes.restricao?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const cor =
    metaDim && mapaCor
      ? {
          mapa: mapaCor,
          categorias: (metaDim.dimensoes.cor?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;

  const eixos =
    metaDim && mapaEixos
      ? {
          mapa: mapaEixos,
          categorias: (metaDim.dimensoes.eixos?.categorias ?? []).map(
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
    potencia,
    especie,
    restricao,
    cor,
    eixos,
    indice,
    nacionalDim: nacional,
    categoriasCor: metaDim?.dimensoes.cor?.categorias ?? [],
    categoriasCombustivel: metaDim?.dimensoes.combustivel?.categorias ?? [],
    periodo,
  };
}

/** Municípios do recorte ativo (Brasil, região ou UF) para o sorteio. */
function municipiosDoRecorte(
  dados: Dados,
  filtro: FiltroDestaques,
): { codigo: string; nome: string }[] {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const ufsRegiao =
    !uf && regiao ? new Set(regiaoPorSlug(regiao)?.ufs ?? []) : null;
  const lista: { codigo: string; nome: string }[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    if (uf && m.uf !== uf) continue;
    if (ufsRegiao && !ufsRegiao.has(m.uf)) continue;
    lista.push({ codigo, nome: m.nome });
  }
  return lista;
}

function ligarControles(
  container: HTMLElement,
  dados: Dados,
  filtro: FiltroDestaques,
): void {
  const regiaoSel = document.querySelector<HTMLSelectElement>("#dst-regiao");
  const ufSel = document.querySelector<HTMLSelectElement>("#dst-uf");
  if (regiaoSel) {
    regiaoSel.addEventListener("change", () => {
      const regiao = regiaoSel.value || null;
      let uf = ufSel?.value || null;
      if (regiao && uf) {
        const r = regiaoPorSlug(regiao);
        if (r && !r.ufs.includes(uf)) uf = null;
      }
      if (!regiao) {
        window.location.hash = hashDestaques(
          uf ? { regiao: null, uf } : FILTRO_DESTAQUES_PADRAO,
        );
        return;
      }
      window.location.hash = hashDestaques(reconciliarRegiaoUf(regiao, uf));
    });
  }
  if (ufSel) {
    ufSel.addEventListener("change", () => {
      const uf = ufSel.value || null;
      if (uf) {
        window.location.hash = hashDestaques({ regiao: null, uf });
        return;
      }
      const regiao =
        filtro.regiao ??
        (filtro.uf ? (regiaoDaUf(filtro.uf)?.slug ?? null) : null);
      window.location.hash = hashDestaques({ uf: null, regiao });
    });
  }
  container
    .querySelector("[data-dst-municipio-aleatorio]")
    ?.addEventListener("click", () => {
      const sorteado = sortearMunicipioAleatorio(
        municipiosDoRecorte(dados, filtro),
      );
      if (!sorteado) return;
      window.location.hash = hashMunicipio(sorteado.codigo, sorteado.nome);
    });
}

export function renderizarDestaques(
  container: HTMLElement,
  dados: Dados,
): void {
  const id = ++renderAtual;
  const filtro = lerFiltroDestaques(window.location.hash);
  const inicial = montarDestaques(dados, {}, filtro);
  const titulo = tituloDestaques(filtro, dados.meta.ufs);
  const rotulo = rotuloRecorteDestaques(filtro, dados.meta.ufs);
  const introRecorte = rotulo
    ? `Recordes dos municípios ${filtro.uf ? "do " + rotulo : "da " + rotulo}. Marcas, modelos, cor e combustível continuam nacionais.`
    : "Uma porta de entrada editorial para a frota brasileira: cada cartão mostra números reais e leva direto à cidade, ao ranking, ao comparador ou ao mapa.";

  container.innerHTML =
    navegacao() +
    `<header class="municipio-cabecalho">` +
    `<h2 class="municipio-titulo">${esc(titulo)}</h2>` +
    `<p class="municipio-sub">Recordes calculados a partir da frota registrada · ` +
    `${linkMapaRecorte(filtro)} · ${botaoCopiarLink()} · ${botaoCopiarResumo()} · ${botaoBaixarCsv()} · ${botaoBaixarCartao()} · ${botaoImprimir()} · ` +
    `<button type="button" class="copiar-link" data-dst-municipio-aleatorio title="Abrir um município aleatório deste recorte">Município aleatório</button> · ` +
    `Dados de ${esc(formatarMes(dados.frota.mes))}</p></header>` +
    controles(dados, filtro) +
    faixaResumoRecorte(dados, filtro) +
    `<p class="dst-intro-pagina">${esc(introRecorte)}</p>` +
    secao(
      "Municípios",
      `<div data-dst-municipios>${htmlMunicipios(inicial, filtro)}</div>`,
      notaPiso() + " Nos extremos de frota, entram todos os municípios.",
    ) +
    secao(
      "Evolução e eletrificação",
      `<div data-dst-evolucao>${htmlEvolucao(inicial, null, filtro)}</div>`,
    ) +
    secao(
      "Marcas e modelos",
      `<div data-dst-marcas>${htmlMarcas(inicial, false, filtro)}</div>`,
      temRecorteDestaques(filtro)
        ? "Totais nacionais do RENAVAM (grupo veículo) — no Brasil inteiro, independente do recorte."
        : "Totais nacionais do RENAVAM (grupo veículo, sem reboques e máquinas).",
    ) +
    `<p class="nota dst-rodape-nota">Fonte: SENATRAN (frota por município e tipo, combustível, cor, marcas/modelos) e IBGE (população). ` +
    `<a href="${HASH_BRASIL}">Visão geral do Brasil</a> · <a href="${esc(hashRanking(null))}">Rankings</a> · ` +
    `<a href="${HASH_EXCLUSIVOS}">Exclusivos</a>.</p>`;

  document.title = tituloPagina(titulo);
  ligarControles(container, dados, filtro);
  guardarCacheCartao(dados, inicial, filtro);
  conectarCopiarResumo(container, () => {
    const cache = lerCacheCartaoDestaques();
    const d = cache?.destaques ?? inicial;
    const filtroAtual = cache?.filtro ?? filtro;
    return montarTextoResumoDestaques(dados, filtroAtual, d);
  });

  void carregarExtras().then(async (extras) => {
    if (id !== renderAtual) return;
    const { periodo, ...resto } = extras;
    const completo = montarDestaques(dados, resto, filtro);
    redesenhar(
      container,
      completo,
      periodo,
      !!resto.indice,
      filtro,
      resto.combustivel != null,
      dados,
      false,
      resto.potencia != null,
      resto.especie != null,
      resto.restricao != null,
      resto.cor != null,
      resto.eixos != null,
    );

    // Idade média das marcas só no Brasil (detalhes dos arquivos de marca).
    if (!resto.indice || temRecorteDestaques(filtro)) return;
    const detalhes = await carregarDetalhesMM(resto.indice).catch(() => null);
    if (id !== renderAtual || !detalhes) return;
    const comIdade = montarDestaques(dados, { ...resto, detalhes }, filtro);
    redesenhar(
      container,
      comIdade,
      periodo,
      true,
      filtro,
      resto.combustivel != null,
      dados,
      true,
      resto.potencia != null,
      resto.especie != null,
      resto.restricao != null,
      resto.cor != null,
      resto.eixos != null,
    );
  });
}
