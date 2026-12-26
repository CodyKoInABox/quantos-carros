/**
 * Página `#/pesquisa`: consulta avançada da frota (filtros + resultados oficiais).
 */

import "./pesquisa-chips.css";
import "./pesquisa-moderna.css";
import "./pesquisa-resultados-moderno.css";
import { criarIndice, criarIndiceVeiculos, normalizar } from "./busca";
import {
  HASH_BRASIL_HISTORICO_INTENCAO,
  ehHrefCompararIntencao,
  ehHrefRankingIntencao,
  ehHrefRankingMmIntencao,
  interpretarIntencaoBuscaGlobal,
} from "./busca-global-intencao";
import { criarBusca } from "./busca-ui";
import { compartilharRota, podeCompartilharNativo } from "./compartilhar";
import { botaoCartaoImagem, ligarCartaoImagem } from "./cartao-imagem-botao";
import { criarBotaoFavorito, itemFavoritoPesquisa } from "./favoritos";
import type { Dados } from "./dados";
import {
  carregarMetaDim,
  carregarNacionalDim,
  carregarUfDim,
  type MetaDim,
} from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import {
  formatarInteiro,
  formatarMes,
  formatarPct,
  formatarPorMil,
} from "./format";
import { esc } from "./html";
import { botaoImprimir } from "./imprimir";
import { eModeloSemInformacao } from "./dados-mm";
import { htmlCheckboxComModelo, htmlNotaComModeloAtivo } from "./filtro-modelo";
import {
  buscarCatalogoExclusivo,
  hashExclusivosDoGrupo,
  tipoExclusivoDaCategoria,
} from "./exclusivos";
import { linkMapa } from "./link-mapa";
import { carregarIndice, carregarMarca, type IndiceMM } from "./mm";
import { montarGeografia } from "./mm-geo-base";
import {
  catalogoPadraoParser,
  chaveModeloParser,
  hrefExclusivosDoParser,
  parsearBuscaRapida,
  type CatalogoParser,
} from "./pesquisa-parser";
import {
  ACAO_FILTRO_PESQUISA_UF,
  STATUS_SEM_FILTRO_PESQUISA_UF,
  htmlCartogramaUf,
  ligarCartogramaUf,
  totalNacionalUf,
} from "./mapa-uf-cartograma";
import { htmlVerNoMapa, ponteMapaDaPesquisa } from "./ponte-mapa";
import {
  NOTA_PLANILHAS_SEPARADAS,
  TOP_N,
  aplicarFiltrosParser,
  calcularComparativoPesquisa,
  calcularResultadoPesquisa,
  chipsFiltrosAtivos,
  criteriosAtivos,
  dadosGraficoPesquisa,
  hashConsultaNaturalPendente,
  hashPesquisa,
  lerAnoParam,
  lerEstadoPesquisa,
  limparFiltrosPesquisa,
  locaisIguais,
  opcoesDimensao,
  quantidadeCriterios,
  regiaoPorSlug,
  removerChipFiltro,
  rotuloConsultaPesquisa,
  rotuloLocalPesquisa,
  serializarAno,
  serializarLocal,
  soConsultaNaturalPendente,
  totaisUfCartogramaPesquisa,
  trocarLocaisPesquisa,
  type ComparativoPesquisa,
  type CriterioAtivo,
  type DadosGraficoPesquisa,
  type DadosPesquisaExtras,
  type EstadoPesquisa,
  type FaixaAno,
  type IdChipPesquisa,
  type LocalPesquisa,
  type ResultadoPesquisa,
  type TotaisUfCartogramaPesquisa,
} from "./pesquisa";
import {
  baixarCsvPesquisa,
  botaoExportarCsvPesquisa,
  podeExportarCsvPesquisa,
} from "./pesquisa-csv";
import {
  adicionarPesquisaHistorico,
  htmlHistoricoPesquisa,
  lerPesquisaHistorico,
  limparPesquisaHistorico,
  removerPesquisaHistorico,
} from "./pesquisa-historico";
import {
  gerarSugestoesPesquisa,
  htmlListaSugestoesPesquisa,
  indiceAtivoSugestoesAposAtualizar,
  moverIndiceSugestaoPesquisa,
  submitBuscaRapidaUsaSugestao,
  type CtxRotulosSugestao,
  type SugestaoPesquisa,
} from "./pesquisa-sugestoes";
import {
  consumirScrollAposExemplo,
  htmlGaleriaExemplosPesquisa,
  ligarGaleriaExemplosPesquisa,
} from "./pesquisa-exemplos";
import { REGIOES } from "./regiao-estado-base";
import { hashMarca, hashModelo, hashMunicipio } from "./rotas";
import { ordenarTipos } from "./selecao";
import {
  nomeModeloSeoSeguro,
  type ContextoSeoMetadados,
} from "./seo-metadados";
import { aplicarMetaSeo, filtrosPesquisaDoHash, metaPorRota } from "./seo-meta";
import { renderizarSkeletonPagina } from "./skeleton";

const pctRel = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

let renderAtual = 0;

/**
 * Percentual da frota local (escala 0–100) em pt-BR com 2 casas.
 * Delega a `formatarPct` (piso `< 0,01%` para fatias positivas minúsculas).
 * Não use para variações com sinal — veja `diffRelTxt` / `pctRel`.
 */
export function formatarPctFrotaPesquisa(v: number | null): string {
  return formatarPct(v, 2);
}

function porMilTxt(v: number | null): string {
  return v === null ? "–" : formatarPorMil(v);
}

function lerEstado(dados: Dados, marcas?: ReadonlySet<string>): EstadoPesquisa {
  return lerEstadoPesquisa(window.location.hash, {
    tipos: dados.meta.tipos,
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
    marcasValidas: marcas,
  });
}

function irPara(e: EstadoPesquisa): void {
  const h = hashPesquisa(e);
  if (h !== window.location.hash) window.location.hash = h;
}

/** Título curto para favoritar a consulta (ex.: "Elétricos em SP"). */
function tituloFavoritoPesquisa(
  crits: readonly CriterioAtivo[],
  localTxt: string,
): string {
  const dims = crits
    .map((c) => {
      const i = c.rotulo.indexOf(": ");
      return i >= 0 ? c.rotulo.slice(i + 2) : c.rotulo;
    })
    .filter(Boolean);
  const uf = /\(([A-Z]{2})\)$/.exec(localTxt)?.[1];
  const local = uf || (localTxt !== "Brasil" ? localTxt : "");
  if (dims.length && local) return `${dims[0]} em ${local}`;
  if (dims.length) return dims.slice(0, 2).join(" · ");
  return local || "Consulta salva";
}

/**
 * Catálogo do parser/autocomplete enriquecido com municípios e, quando
 * disponível, marcas/modelos reais do índice `mm` (sem “Sem modelo informado”).
 */
function catalogoComMunicipios(
  dados: Dados,
  indice: IndiceMM | null,
): CatalogoParser {
  const base = catalogoPadraoParser();
  const municipios = new Map<string, readonly string[]>();
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    municipios.set(codigo, [
      normalizar(m.nome),
      normalizar(m.nome + " " + m.uf),
    ]);
  }
  const marcas = new Map(base.marcas);
  const modelos = new Map(base.modelos);
  if (indice) {
    for (const m of indice.marcas) {
      if (
        m.grupo === "sem_informacao" ||
        m.slug === "sem-informacao" ||
        eModeloSemInformacao(m)
      )
        continue;
      if (!marcas.has(m.slug))
        marcas.set(m.slug, [normalizar(m.nome), normalizar(m.slug)]);
    }
    for (const mod of indice.modelos) {
      if (eModeloSemInformacao(mod) || mod.grupo === "sem_informacao") continue;
      const marca = indice.marcas[mod.marca];
      if (
        !marca ||
        marca.grupo === "sem_informacao" ||
        marca.slug === "sem-informacao" ||
        eModeloSemInformacao(marca)
      )
        continue;
      const chave = chaveModeloParser(marca.slug, mod.slug);
      if (modelos.has(chave)) continue;
      modelos.set(chave, [
        normalizar(mod.nome),
        normalizar(mod.slug),
        normalizar(marca.nome + " " + mod.nome),
      ]);
    }
  }
  return { ...base, municipios, marcas, modelos };
}

/**
 * Destino de intenções NL estruturais (comparar, ranking, evolução) quando
 * a busca rápida as reconhece — evita que o parser local “roube” frases como
 * `"ferrari vs porsche"` (só marca) ou `"comparar sp e rj"` (só UF).
 * Não inclui páginas temáticas de combustível/cores (ficam no parser local).
 */
export function hrefIntencaoEstruturalPesquisa(
  texto: string,
  dados: Dados,
  indice: IndiceMM | null,
): string | null {
  const intencao = interpretarIntencaoBuscaGlobal(texto, {
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
    marcas: indice ? criarIndiceVeiculos(indice) : undefined,
  });
  for (const href of intencao.paginasPrioritarias) {
    if (
      ehHrefCompararIntencao(href) &&
      (href.includes("itens=") || href.includes("cidades="))
    ) {
      return href;
    }
    if (ehHrefRankingIntencao(href) || ehHrefRankingMmIntencao(href)) {
      return href;
    }
    const base = href.split("?")[0] ?? href;
    if (
      href === HASH_BRASIL_HISTORICO_INTENCAO ||
      base.endsWith("/historico")
    ) {
      return href;
    }
  }
  return null;
}

function ufParaLocal(local: LocalPesquisa, dados: Dados): string | null {
  if (local.tipo === "municipio")
    return dados.municipios[local.codigo]?.uf ?? null;
  if (local.tipo === "uf") return local.uf;
  return null;
}

/**
 * Carrega dimensões SENATRAN e, sob demanda, o índice/arquivo de marca-modelo.
 * O índice `mm` só é buscado quando há filtro de marca (evita atrasar o 1º render).
 */
async function carregarExtras(
  e: EstadoPesquisa,
  dados: Dados,
  indicePrevio: IndiceMM | null = null,
): Promise<DadosPesquisaExtras> {
  const precisaDim = !!(
    e.cor ||
    e.combustivel ||
    e.potencia ||
    e.especie ||
    e.eixos ||
    e.restricao ||
    e.anoFab !== null ||
    e.anoMod !== null ||
    quantidadeCriterios(e) === 0
  );
  const precisaMm = !!e.marca;

  const [metaDim, nacional, indice] = await Promise.all([
    carregarMetaDim().catch(() => null),
    precisaDim
      ? carregarNacionalDim().catch(() => null)
      : Promise.resolve(null),
    precisaMm
      ? indicePrevio
        ? Promise.resolve(indicePrevio)
        : carregarIndice().catch(() => null)
      : Promise.resolve(indicePrevio),
  ]);

  const precisaUfDim = (local: LocalPesquisa) =>
    !!metaDim &&
    (local.tipo === "municipio" ||
      (local.tipo === "uf" && (e.anoFab !== null || e.anoMod !== null)));

  let ufDim = null;
  if (precisaUfDim(e.local)) {
    const uf = ufParaLocal(e.local, dados);
    if (uf) ufDim = await carregarUfDim(uf).catch(() => null);
  }

  let ufDimComparar = null;
  if (e.comparar && precisaUfDim(e.comparar)) {
    const ufB = ufParaLocal(e.comparar, dados);
    const ufA = ufParaLocal(e.local, dados);
    if (ufB && ufB === ufA && ufDim) ufDimComparar = ufDim;
    else if (ufB) ufDimComparar = await carregarUfDim(ufB).catch(() => null);
  }

  const mapas: DadosPesquisaExtras["mapas"] = {};
  if (metaDim) {
    const dims = (
      [
        e.cor && "cor",
        e.combustivel && "combustivel",
        e.potencia && "potencia",
        e.especie && "especie",
        e.eixos && "eixos",
        e.restricao && "restricao",
      ] as (string | false | null)[]
    ).filter((d): d is string => !!d);
    await Promise.all(
      dims.map(async (d) => {
        if (metaDim.mapa.includes(d)) {
          const m = await carregarMapaDim(d).catch(() => undefined);
          if (m) mapas[d] = m;
        }
      }),
    );
  }

  let arquivoMarca = null;
  let geo = null;
  if (precisaMm && indice && e.marca) {
    const marca = indice.marcas.find((m) => m.slug === e.marca);
    if (marca) {
      arquivoMarca = await carregarMarca(indice, marca.id).catch(() => null);
      geo = montarGeografia(dados);
    }
  }

  return {
    metaDim,
    nacional,
    ufDim,
    ufDimComparar,
    mapas,
    indice,
    arquivoMarca,
    geo,
  };
}

function chipsCriteriosHtml(
  e: EstadoPesquisa,
  dados: Dados,
  metaDim: MetaDim | null,
  indice: IndiceMM | null,
): string {
  const chips = chipsFiltrosAtivos(e, {
    tipos: dados.meta.tipos,
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
    metaDim,
    nomeMarca: indice?.marcas.find((m) => m.slug === e.marca)?.nome,
    nomeModelo: e.modelo
      ? indice?.modelos.find((m) => m.slug === e.modelo)?.nome
      : null,
  });
  // Zero ruído: barra ausente no estado padrão (sem filtros ativos).
  if (chips.length === 0) return "";
  const limpar =
    chips.length >= 2
      ? '<button type="button" class="pq-chips-limpar" role="listitem" data-pq-limpar>Limpar filtros</button>'
      : "";
  return (
    '<div class="pq-chips-ativos" role="list" aria-label="Filtros ativos">' +
    chips
      .map(
        (c) =>
          '<span class="pq-chip-filtro" role="listitem">' +
          '<span class="pq-chip-rotulo">' +
          esc(c.rotulo) +
          "</span>" +
          '<button type="button" class="pq-chip-remover" data-pq-remover="' +
          esc(c.id) +
          '" aria-label="Remover filtro ' +
          esc(c.rotulo) +
          '"><span aria-hidden="true">×</span></button></span>',
      )
      .join("") +
    limpar +
    "</div>"
  );
}

function ctxRotulosSugestao(
  dados: Dados,
  metaDim: MetaDim | null,
): CtxRotulosSugestao {
  const rotulosDim: NonNullable<CtxRotulosSugestao["rotulosDim"]> = {};
  if (metaDim) {
    for (const dim of [
      "cor",
      "combustivel",
      "potencia",
      "especie",
      "eixos",
      "restricao",
    ] as const) {
      const cats = metaDim.dimensoes[dim]?.categorias ?? [];
      const mapa: Record<string, string> = {};
      for (const c of cats) mapa[c.slug] = c.rotulo;
      rotulosDim[dim] = mapa;
    }
  }
  return {
    tipos: dados.meta.tipos,
    ufs: dados.meta.ufs,
    municipios: Object.fromEntries(
      Object.entries(dados.municipios).map(([codigo, m]) => [
        codigo,
        { nome: m.nome, uf: m.uf },
      ]),
    ),
    rotulosDim,
  };
}

function opcoesSelect(
  itens: { valor: string; rotulo: string }[],
  atual: string | null,
  placeholder: string,
): string {
  return (
    '<option value="">' +
    esc(placeholder) +
    "</option>" +
    itens
      .map(
        (i) =>
          '<option value="' +
          esc(i.valor) +
          '"' +
          (i.valor === atual ? " selected" : "") +
          ">" +
          esc(i.rotulo) +
          "</option>",
      )
      .join("")
  );
}

function valorAnoInput(v: number | FaixaAno | null): string {
  return serializarAno(v) ?? "";
}

/**
 * Filtros fora da linha essencial (escopo/tipo/marca).
 * Usado no badge de “Mais filtros” — o painel permanece fechado por padrão.
 */
function quantidadeFiltrosSecundarios(e: EstadoPesquisa): number {
  let n = 0;
  if (e.modelo) n += 1;
  if (e.comModelo) n += 1;
  if (e.cor) n += 1;
  if (e.combustivel) n += 1;
  if (e.anoFab !== null) n += 1;
  if (e.anoMod !== null) n += 1;
  if (e.potencia) n += 1;
  if (e.especie) n += 1;
  if (e.eixos) n += 1;
  if (e.restricao) n += 1;
  if (e.comparar) n += 1;
  return n;
}

function badgeFiltrosSecundarios(n: number): string {
  if (n <= 0) return "";
  return (
    '<span class="pq-mais-badge" aria-hidden="true">' +
    esc(String(n)) +
    "</span>" +
    '<span class="sr-only">, ' +
    esc(String(n)) +
    " ativo" +
    (n === 1 ? "" : "s") +
    "</span>"
  );
}

type CtxControlesPesquisa = {
  tipos: { coluna: string; rotulo: string }[];
  marcas: { slug: string; nome: string }[];
  modelosDaMarca: { slug: string; nome: string }[];
  opcoesGeo: (atual: LocalPesquisa | null, munExtra: string) => string;
  munOpt: string;
  munCmpOpt: string;
  metaDim: MetaDim | null;
};

function ctxControles(
  dados: Dados,
  e: EstadoPesquisa,
  metaDim: MetaDim | null,
  indice: IndiceMM | null,
): CtxControlesPesquisa {
  const tipos = ordenarTipos(dados.meta.tipos).filter(
    (t) => t.coluna !== "TOTAL",
  );
  const ufs = Object.entries(dados.meta.ufs).sort((a, b) =>
    a[1].localeCompare(b[1], "pt-BR"),
  );
  const marcas = (indice?.marcas ?? [])
    .slice()
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const modelosDaMarca = e.marca
    ? (indice?.modelos ?? [])
        .filter((m) => indice!.marcas[m.marca]?.slug === e.marca)
        .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
    : [];

  const munAtual =
    e.local.tipo === "municipio" ? dados.municipios[e.local.codigo] : null;
  const munOpt =
    munAtual && e.local.tipo === "municipio"
      ? '<option value="municipio:' +
        esc(e.local.codigo) +
        '" selected>' +
        esc(munAtual.nome + " (" + munAtual.uf + ")") +
        "</option>"
      : "";

  const munCmp =
    e.comparar?.tipo === "municipio"
      ? dados.municipios[e.comparar.codigo]
      : null;
  const munCmpOpt =
    munCmp && e.comparar?.tipo === "municipio"
      ? '<option value="municipio:' +
        esc(e.comparar.codigo) +
        '" selected>' +
        esc(munCmp.nome + " (" + munCmp.uf + ")") +
        "</option>"
      : "";

  const opcoesGeo = (atual: LocalPesquisa | null, munExtra: string) =>
    REGIOES.map(
      (r) =>
        '<option value="regiao:' +
        r.slug +
        '"' +
        (atual?.tipo === "regiao" && atual.slug === r.slug ? " selected" : "") +
        ">Região " +
        esc(r.nome) +
        "</option>",
    ).join("") +
    ufs
      .map(
        ([s, n]) =>
          '<option value="uf:' +
          s +
          '"' +
          (atual?.tipo === "uf" && atual.uf === s ? " selected" : "") +
          ">" +
          esc(n) +
          " (" +
          s +
          ")</option>",
      )
      .join("") +
    munExtra;

  return {
    tipos,
    marcas,
    modelosDaMarca,
    opcoesGeo,
    munOpt,
    munCmpOpt,
    metaDim,
  };
}

/**
 * Hero de filtros: escopo/tipo/marca (+ modelo) + “Mais filtros” (details).
 * O painel secundário começa fechado; o badge indica quantos estão ativos.
 */
function controles(
  dados: Dados,
  e: EstadoPesquisa,
  metaDim: MetaDim | null,
  indice: IndiceMM | null,
): string {
  const ctx = ctxControles(dados, e, metaDim, indice);
  const nSec = quantidadeFiltrosSecundarios(e);
  return (
    '<div class="pq-filtros-topo pq-filtros-mod">' +
    '<div class="pq-essenciais" role="group" aria-label="Filtros principais">' +
    '<label class="pq-essencial">Onde <select id="pq-escopo" aria-label="Escopo geográfico">' +
    '<option value=""' +
    (e.local.tipo === "brasil" ? " selected" : "") +
    ">Brasil</option>" +
    ctx.opcoesGeo(e.local, ctx.munOpt) +
    "</select></label>" +
    '<label class="pq-essencial">Tipo <select id="pq-tipo" aria-label="Tipo de veículo">' +
    opcoesSelect(
      ctx.tipos.map((t) => ({ valor: t.coluna, rotulo: t.rotulo })),
      e.tipo,
      "Qualquer tipo",
    ) +
    "</select></label>" +
    '<label class="pq-essencial">Marca <select id="pq-marca" aria-label="Marca">' +
    opcoesSelect(
      ctx.marcas.map((m) => ({ valor: m.slug, rotulo: m.nome })),
      e.marca,
      "Qualquer marca",
    ) +
    "</select></label>" +
    (e.marca
      ? '<label class="pq-essencial">Modelo <select id="pq-modelo" aria-label="Modelo">' +
        opcoesSelect(
          ctx.modelosDaMarca.map((m) => ({ valor: m.slug, rotulo: m.nome })),
          e.modelo,
          "Qualquer modelo",
        ) +
        "</select></label>"
      : "") +
    '<details class="pq-mais-filtros pq-controles lista-controles" id="pq-mais-filtros">' +
    '<summary class="pq-mais-filtros-summary">' +
    "<span>Mais filtros</span>" +
    badgeFiltrosSecundarios(nSec) +
    "</summary>" +
    '<div class="pq-mais-filtros-corpo">' +
    '<fieldset class="pq-fieldset pq-fieldset-suave"><legend>Local fino</legend>' +
    '<div class="pq-local-linha">' +
    (typeof navigator !== "undefined" && "geolocation" in navigator
      ? '<button type="button" class="botao-mais pq-minha-cidade" data-pq-minha-cidade ' +
        'title="Preencher o município da sua localização (só no navegador, sem enviar coordenadas)">' +
        "Minha cidade</button>"
      : "") +
    "</div>" +
    '<div id="pq-cidade" class="pq-cidade-busca"></div>' +
    '<div class="pq-comparar-bloco">' +
    '<label>Comparar com outro local <select id="pq-comparar" aria-label="Comparar com outro local">' +
    '<option value=""' +
    (!e.comparar ? " selected" : "") +
    ">Não comparar</option>" +
    '<option value="brasil"' +
    (e.comparar?.tipo === "brasil" ? " selected" : "") +
    ">Brasil</option>" +
    ctx.opcoesGeo(e.comparar, ctx.munCmpOpt) +
    "</select></label>" +
    '<div id="pq-cidade-comparar" class="pq-cidade-busca"></div>' +
    (e.comparar
      ? '<div class="pq-comparar-acoes">' +
        '<button type="button" class="botao-mais" data-pq-trocar-locais>Trocar A ↔ B</button>' +
        '<button type="button" class="botao-mais" data-pq-limpar-comparar>Limpar segundo local</button>' +
        "</div>"
      : "") +
    "</div></fieldset>" +
    '<fieldset class="pq-fieldset pq-fieldset-suave"><legend>Dimensões</legend>' +
    (e.marca
      ? htmlCheckboxComModelo({
          id: "pq-com-modelo",
          checked: e.comModelo,
          dataAttr: true,
          className: "pq-com-modelo",
        })
      : "") +
    '<label>Cor <select id="pq-cor" aria-label="Cor">' +
    opcoesSelect(
      opcoesDimensao(metaDim, "cor").map((c) => ({
        valor: c.slug,
        rotulo: c.rotulo,
      })),
      e.cor,
      "Qualquer cor",
    ) +
    "</select></label>" +
    '<label>Combustível <select id="pq-combustivel" aria-label="Combustível">' +
    opcoesSelect(
      opcoesDimensao(metaDim, "combustivel").map((c) => ({
        valor: c.slug,
        rotulo: c.rotulo,
      })),
      e.combustivel,
      "Qualquer combustível",
    ) +
    "</select></label>" +
    '<label>Ano de fabricação <input type="text" id="pq-ano-fab" inputmode="numeric" autocomplete="off" placeholder="Ex.: 2025 ou 2020-2026" value="' +
    esc(valorAnoInput(e.anoFab)) +
    '" aria-label="Ano de fabricação (exato ou faixa)"></label>' +
    '<label>Ano do modelo <input type="text" id="pq-ano-mod" inputmode="numeric" autocomplete="off" placeholder="Ex.: 2025 ou 2020-2026" value="' +
    esc(valorAnoInput(e.anoMod)) +
    '" aria-label="Ano do modelo (exato ou faixa)"></label>' +
    '<label>Potência <select id="pq-potencia" aria-label="Potência">' +
    opcoesSelect(
      opcoesDimensao(metaDim, "potencia").map((c) => ({
        valor: c.slug,
        rotulo: c.rotulo,
      })),
      e.potencia,
      "Qualquer potência",
    ) +
    "</select></label>" +
    '<label>Espécie <select id="pq-especie" aria-label="Espécie">' +
    opcoesSelect(
      opcoesDimensao(metaDim, "especie").map((c) => ({
        valor: c.slug,
        rotulo: c.rotulo,
      })),
      e.especie,
      "Qualquer espécie",
    ) +
    "</select></label>" +
    '<label>Eixos <select id="pq-eixos" aria-label="Eixos">' +
    opcoesSelect(
      opcoesDimensao(metaDim, "eixos").map((c) => ({
        valor: c.slug,
        rotulo: c.rotulo,
      })),
      e.eixos,
      "Qualquer nº de eixos",
    ) +
    "</select></label>" +
    '<label>Restrição <select id="pq-restricao" aria-label="Restrição">' +
    opcoesSelect(
      opcoesDimensao(metaDim, "restricao").map((c) => ({
        valor: c.slug,
        rotulo: c.rotulo,
      })),
      e.restricao,
      "Qualquer restrição",
    ) +
    "</select></label>" +
    "</fieldset></div></details></div></div>"
  );
}

function htmlKpi(
  total: number,
  pct: number | null,
  porMil: number | null,
): string {
  return (
    '<dl class="resumo pq-resumo pq-kpi" aria-label="Totais oficiais">' +
    "<div><dt>Total oficial</dt><dd>" +
    esc(formatarInteiro(total)) +
    "</dd></div>" +
    "<div><dt>% da frota local</dt><dd>" +
    esc(formatarPctFrotaPesquisa(pct)) +
    "</dd></div>" +
    "<div><dt>Por 1.000 hab.</dt><dd>" +
    esc(porMilTxt(porMil)) +
    "</dd></div>" +
    "</dl>"
  );
}

/**
 * Card destacado de marca/modelo com contagem oficial do escopo e links
 * para `#/marca`, `#/modelo` e `#/exclusivos` (quando a marca é curada).
 */
function htmlCardMarcaModelo(
  e: EstadoPesquisa,
  total: number,
  pct: number | null,
  porMil: number | null,
  localTxt: string,
  nomeMarca: string,
  nomeModelo: string | null,
): string {
  const titulo = nomeModelo ? nomeMarca + " " + nomeModelo : nomeMarca;
  const hrefDetalhe = nomeModelo
    ? hashModelo(e.marca!, e.modelo!)
    : hashMarca(e.marca!, { comModelo: e.comModelo });
  const rotuloDetalhe = nomeModelo ? "Página do modelo" : "Página da marca";
  const exc = e.marca ? buscarCatalogoExclusivo(e.marca) : null;
  let linkExc = "";
  if (exc) {
    const grupo = tipoExclusivoDaCategoria(exc.categoria);
    const hrefGrupo = hashExclusivosDoGrupo(grupo);
    linkExc =
      '<a class="botao-mais pq-mm-link" href="' +
      esc(exc.hrefCategoria) +
      '">' +
      esc(exc.rotuloCategoria) +
      "</a> " +
      '<a class="botao-mais pq-mm-link" href="' +
      esc(hrefGrupo) +
      '">' +
      (grupo === "motos" ? "Motos exclusivas" : "Carros exclusivos") +
      "</a>";
  }
  const notaComModelo = e.comModelo
    ? htmlNotaComModeloAtivo("nota filtro-com-modelo-nota pq-mm-nota-modelo")
    : "";
  return (
    '<article class="pq-card-mm" aria-label="' +
    esc(titulo) +
    " em " +
    esc(localTxt) +
    '">' +
    '<header class="pq-card-mm-cabecalho">' +
    '<p class="pq-card-mm-eyebrow">Marca/modelo · dados oficiais SENATRAN</p>' +
    "<h3>" +
    esc(titulo) +
    " em " +
    esc(localTxt) +
    "</h3></header>" +
    htmlKpi(total, pct, porMil) +
    notaComModelo +
    '<div class="pq-card-mm-acoes">' +
    '<a class="botao-mais pq-mm-link" href="' +
    esc(hrefDetalhe) +
    '">' +
    esc(rotuloDetalhe) +
    "</a> " +
    linkExc +
    "</div></article>"
  );
}

function diffRelTxt(v: number | null): string {
  if (v === null) return "–";
  return pctRel.format(v) + "%";
}

function diffAbsTxt(v: number): string {
  const sinal = v > 0 ? "+" : v < 0 ? "−" : "";
  return sinal + formatarInteiro(Math.abs(v));
}

function htmlGrafico(g: DadosGraficoPesquisa): string {
  const max = Math.max(...g.barras.map((b) => b.valor), 1);
  const n = g.barras.length;
  const rowH = 28;
  const labelW = 108;
  const gap = 8;
  const padL = labelW + 8;
  const padR = 64;
  const padT = 8;
  const padB = 8;
  const w = 560;
  const h = padT + n * (rowH + gap) - gap + padB;
  const barMax = w - padL - padR;

  const bars = g.barras
    .map((b, i) => {
      const y = padT + i * (rowH + gap);
      const bw = Math.max(2, Math.round((barMax * b.valor) / max));
      const cls = b.destacado ? "pq-barra-destaque" : "pq-barra";
      return (
        '<g class="' +
        cls +
        '">' +
        '<text class="pq-barra-rotulo" x="' +
        (padL - 8) +
        '" y="' +
        (y + rowH / 2) +
        '" text-anchor="end" dominant-baseline="middle">' +
        esc(b.rotulo) +
        "</text>" +
        '<rect class="pq-barra-fundo" x="' +
        padL +
        '" y="' +
        y +
        '" width="' +
        barMax +
        '" height="' +
        rowH +
        '" rx="3"/>' +
        '<rect class="pq-barra-valor" x="' +
        padL +
        '" y="' +
        y +
        '" width="' +
        bw +
        '" height="' +
        rowH +
        '" rx="3"/>' +
        '<text class="pq-barra-qtd" x="' +
        (padL + bw + 6) +
        '" y="' +
        (y + rowH / 2) +
        '" dominant-baseline="middle">' +
        esc(formatarInteiro(b.valor)) +
        "</text></g>"
      );
    })
    .join("");

  return (
    '<section class="secao pq-grafico" aria-label="' +
    esc(g.titulo) +
    '"><h3>' +
    esc(g.titulo) +
    '</h3><div class="pq-grafico-wrap">' +
    '<svg class="pq-grafico-svg" viewBox="0 0 ' +
    w +
    " " +
    h +
    '" role="img" aria-label="' +
    esc(g.titulo) +
    '">' +
    bars +
    "</svg></div></section>"
  );
}

function htmlComparativo(cmp: ComparativoPesquisa, dados: Dados): string {
  const rotuloA = rotuloLocalPesquisa(cmp.localA, {
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
  });
  const rotuloB = rotuloLocalPesquisa(cmp.localB, {
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
  });
  const nota = cmp.multiplo
    ? '<p class="nota pq-nota-planilhas" role="note">' +
      esc(NOTA_PLANILHAS_SEPARADAS) +
      "</p>"
    : "";

  return (
    '<section class="secao pq-comparativo" aria-label="Placar comparativo">' +
    "<h3>Placar: " +
    esc(rotuloA) +
    " × " +
    esc(rotuloB) +
    "</h3>" +
    nota +
    '<div class="pq-placar">' +
    cmp.linhas
      .map((l) => {
        const lider =
          l.totalA === l.totalB ? "empate" : l.totalA > l.totalB ? "a" : "b";
        return (
          '<article class="pq-placar-linha">' +
          (cmp.multiplo
            ? '<h4 class="pq-placar-criterio">' +
              esc(l.criterio.rotulo) +
              "</h4>"
            : "") +
          '<div class="pq-placar-cols">' +
          '<div class="pq-placar-lado' +
          (lider === "a" ? " pq-placar-lider" : "") +
          '"><span class="pq-placar-local">' +
          esc(rotuloA) +
          '</span><span class="pq-placar-total">' +
          esc(formatarInteiro(l.totalA)) +
          '</span><span class="pq-placar-pct">% frota: ' +
          esc(formatarPctFrotaPesquisa(l.pctA)) +
          "</span></div>" +
          '<div class="pq-placar-delta" aria-label="Diferença">' +
          '<span class="pq-placar-diff-abs">' +
          esc(diffAbsTxt(l.diffAbs)) +
          '</span><span class="pq-placar-diff-rel">' +
          esc(diffRelTxt(l.diffRel)) +
          "</span></div>" +
          '<div class="pq-placar-lado' +
          (lider === "b" ? " pq-placar-lider" : "") +
          '"><span class="pq-placar-local">' +
          esc(rotuloB) +
          '</span><span class="pq-placar-total">' +
          esc(formatarInteiro(l.totalB)) +
          '</span><span class="pq-placar-pct">% frota: ' +
          esc(formatarPctFrotaPesquisa(l.pctB)) +
          "</span></div></div></article>"
        );
      })
      .join("") +
    "</div></section>"
  );
}

function htmlRanking(
  resultado: Extract<ResultadoPesquisa, { modo: "unico" }>,
): string {
  if (!resultado.tipoRanking || resultado.ranking.length === 0) return "";
  const titulo =
    resultado.tipoRanking === "uf" ? "Top estados" : "Top municípios";
  const max = resultado.ranking[0]?.qtd || 1;
  return (
    '<section class="secao pq-ranking" aria-label="' +
    esc(titulo) +
    '"><h3>' +
    esc(titulo) +
    " (até " +
    TOP_N +
    ')</h3><div class="tabela-rolagem"><table class="tabela tabela-cartoes pq-tabela pq-rank-tabela"><thead><tr>' +
    '<th scope="col">#</th><th scope="col">' +
    (resultado.tipoRanking === "uf" ? "Estado" : "Município") +
    '</th><th scope="col" class="num">Veículos</th>' +
    '<th scope="col" class="num">% frota</th>' +
    '<th scope="col" class="num">/1.000 hab.</th>' +
    '<th scope="col" class="barra-celula"><span class="sr-only">Proporção</span></th>' +
    "</tr></thead><tbody>" +
    resultado.ranking
      .map((l, i) => {
        const largura = Math.max(2, Math.round((100 * l.qtd) / max));
        const nome =
          resultado.tipoRanking === "municipio" && l.uf
            ? esc(l.nome) +
              ' <span class="pq-uf pq-rank-meta">' +
              esc(l.uf) +
              "</span>"
            : esc(l.nome);
        return (
          '<tr class="pq-rank-linha">' +
          '<td class="pq-rank-pos" data-rotulo="#">' +
          (i + 1) +
          '</td><td class="pq-rank-nome" data-rotulo="Nome">' +
          '<a class="cmp-link-cidade pq-rank-link" href="' +
          esc(l.hash) +
          '">' +
          nome +
          "</a></td>" +
          '<td class="num pq-rank-qtd" data-rotulo="Veículos">' +
          esc(formatarInteiro(l.qtd)) +
          '</td><td class="num pq-rank-pct" data-rotulo="% frota">' +
          esc(formatarPctFrotaPesquisa(l.pct)) +
          '</td><td class="num pq-rank-pormil" data-rotulo="/1.000">' +
          esc(porMilTxt(l.porMil)) +
          '</td><td class="barra-celula pq-rank-barra"><span class="barra" style="width:' +
          largura +
          '%"></span></td></tr>'
        );
      })
      .join("") +
    "</tbody></table></div></section>"
  );
}

/** Cartograma das 27 UFs com totais oficiais da consulta. */
function htmlCartogramaPesquisa(
  cartouf: TotaisUfCartogramaPesquisa,
  dados: Dados,
  rotuloCriterio: string,
): string {
  if (totalNacionalUf(cartouf.totais) <= 0) return "";
  const cartograma = htmlCartogramaUf({
    totais: cartouf.totais,
    ufSelecionada: cartouf.ufSelecionada,
    nomes: dados.meta.ufs,
    idPrefixo: "pq-cartouf",
    titulo: "Mapa de concentração por UF",
    ariaLabel: `Distribuição de ${rotuloCriterio} pelas 27 UFs do Brasil`,
    statusSemFiltro: STATUS_SEM_FILTRO_PESQUISA_UF,
    acaoFiltro: ACAO_FILTRO_PESQUISA_UF,
    semUnidades: "Sem unidades neste recorte da consulta.",
  });
  const pai =
    cartouf.localPai.tipo === "regiao"
      ? "regiao:" + cartouf.localPai.slug
      : "brasil";
  return (
    '<section class="secao pq-cartouf-secao" data-pq-cartouf-secao data-pq-cartouf-pai="' +
    esc(pai) +
    '">' +
    "<h3>Onde se concentra</h3>" +
    '<p class="nota">Clique numa UF para filtrar a pesquisa naquele estado. ' +
    "Clique de novo ou em &quot;Todas as UFs&quot; para limpar o filtro de estado.</p>" +
    cartograma +
    "</section>"
  );
}

function htmlResultado(
  e: EstadoPesquisa,
  dados: Dados,
  resultado: ResultadoPesquisa,
  extras: DadosPesquisaExtras,
  comparativo: ComparativoPesquisa | null,
  grafico: DadosGraficoPesquisa | null,
  cartouf: TotaisUfCartogramaPesquisa | null,
): string {
  const metaDim = extras.metaDim;
  const indice = extras.indice;
  const localTxt = rotuloLocalPesquisa(e.local, {
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
  });
  const crits = criteriosAtivos(e, {
    tipos: dados.meta.tipos,
    metaDim,
    nomeMarca: indice?.marcas.find((m) => m.slug === e.marca)?.nome,
    nomeModelo: e.modelo
      ? indice?.modelos.find((m) => m.slug === e.modelo)?.nome
      : null,
  });

  if (resultado.modo === "vazio") {
    return (
      '<div class="pq-resultado pq-resultados-mod rm-vazio" data-pq-resultado>' +
      "<p>Escolha um filtro acima ou use uma consulta pronta para ver os totais oficiais do SENATRAN em " +
      esc(localTxt) +
      ".</p></div>"
    );
  }

  const ponte = ponteMapaDaPesquisa(e, crits, { rotuloLocal: localTxt });
  const linkMapa = htmlVerNoMapa(
    ponte,
    window.location.pathname + ponte.busca,
    "botao-mais pq-ver-mapa",
  );

  const mostrarPaginaCidade =
    e.local.tipo === "municipio" &&
    !(crits.length === 1 && crits[0]!.id === "marca");
  const hrefCidade =
    mostrarPaginaCidade && e.local.tipo === "municipio"
      ? hashMunicipio(e.local.codigo, dados.municipios[e.local.codigo]?.nome)
      : "";

  const hrefConsulta = hashPesquisa(e);
  const tituloFav = tituloFavoritoPesquisa(crits, localTxt);
  const itemFav =
    crits.length > 0 ? itemFavoritoPesquisa(hrefConsulta, tituloFav) : null;
  const botaoFav = itemFav
    ? criarBotaoFavorito(itemFav, undefined, { classeExtra: "botao-mais" }) +
      " "
    : "";

  const rotuloCompartilhar = podeCompartilharNativo()
    ? "Compartilhar"
    : "Copiar link";
  const botaoCsvHtml = podeExportarCsvPesquisa(resultado, comparativo)
    ? botaoExportarCsvPesquisa({
        ariaLabel:
          "Exportar CSV do resultado da pesquisa (lista ou ranking visível)",
      }).replace(
        'class="cmp-link-cidade rm-csv baixar-csv"',
        'class="pq-mais-item cmp-link-cidade rm-csv baixar-csv" role="menuitem" tabindex="-1"',
      )
    : "";

  const itensMenu =
    '<button type="button" class="pq-mais-item" role="menuitem" tabindex="-1" data-pq-copiar-consulta>' +
    esc(rotuloCompartilhar) +
    "</button>" +
    botaoCsvHtml +
    botaoCartaoImagem("pq-mais-item cartao-imagem").replace(
      "<button ",
      '<button role="menuitem" tabindex="-1" ',
    ) +
    botaoImprimir("Imprimir")
      .replace("<button ", '<button role="menuitem" tabindex="-1" ')
      .replace('class="', 'class="pq-mais-item ') +
    (hrefCidade
      ? '<a class="pq-mais-item" role="menuitem" tabindex="-1" href="' +
        esc(hrefCidade) +
        '">Página da cidade</a>'
      : "");

  const menuAcoes =
    '<div class="pq-mais-acoes-wrap">' +
    '<button type="button" class="botao-mais pq-mais-acoes-trigger" data-pq-mais-acoes ' +
    'aria-haspopup="menu" aria-expanded="false" aria-controls="pq-mais-acoes-menu" ' +
    'popovertarget="pq-mais-acoes-menu" popovertargetaction="toggle">Exportar / Ações</button>' +
    '<div id="pq-mais-acoes-menu" class="pq-mais-acoes-menu" popover="auto" data-pq-mais-acoes-menu>' +
    '<div class="pq-mais-acoes-lista" role="menu" aria-label="Exportar e ações">' +
    itensMenu +
    "</div></div></div>";

  const acoes =
    '<div class="pq-acoes acoes-pagina" role="group" aria-label="Ações do resultado">' +
    botaoFav +
    (linkMapa ? linkMapa + " " : "") +
    menuAcoes +
    "</div>";

  const blocoCmp = comparativo ? htmlComparativo(comparativo, dados) : "";
  const blocoGraf = grafico ? htmlGrafico(grafico) : "";
  const blocoCartouf =
    cartouf && resultado.modo === "unico"
      ? htmlCartogramaPesquisa(cartouf, dados, resultado.kpi.criterio.rotulo)
      : "";

  const nomeMarca =
    indice?.marcas.find((m) => m.slug === e.marca)?.nome ?? e.marca ?? "";
  const nomeModelo = e.modelo
    ? (indice?.modelos.find((m) => m.slug === e.modelo)?.nome ?? e.modelo)
    : null;

  if (resultado.modo === "multiplo") {
    const kpisHtml = resultado.kpis
      .map((k) => {
        if (k.criterio.id === "marca" && e.marca) {
          return htmlCardMarcaModelo(
            e,
            k.total,
            k.pct,
            k.porMil,
            localTxt,
            nomeMarca,
            nomeModelo,
          );
        }
        return (
          '<article class="pq-card-criterio"><h3>' +
          esc(k.criterio.rotulo) +
          "</h3>" +
          htmlKpi(k.total, k.pct, k.porMil) +
          "</article>"
        );
      })
      .join("");
    return (
      '<div class="pq-resultado pq-resultados-mod" data-pq-resultado>' +
      '<div class="pq-resultado-cabecalho">' +
      '<p class="pq-escopo-rotulo">Resultados oficiais em <strong>' +
      esc(localTxt) +
      "</strong></p>" +
      acoes +
      "</div>" +
      '<p class="nota pq-nota-planilhas" role="note">' +
      esc(NOTA_PLANILHAS_SEPARADAS) +
      '</p><div class="pq-grade-multi">' +
      kpisHtml +
      "</div>" +
      blocoCmp +
      "</div>"
    );
  }

  const blocoMm =
    resultado.kpi.criterio.id === "marca" && e.marca
      ? htmlCardMarcaModelo(
          e,
          resultado.kpi.total,
          resultado.kpi.pct,
          resultado.kpi.porMil,
          localTxt,
          nomeMarca,
          nomeModelo,
        )
      : htmlKpi(resultado.kpi.total, resultado.kpi.pct, resultado.kpi.porMil);

  return (
    '<div class="pq-resultado pq-resultados-mod" data-pq-resultado>' +
    '<div class="pq-resultado-cabecalho">' +
    '<p class="pq-escopo-rotulo"><strong>' +
    esc(resultado.kpi.criterio.rotulo) +
    "</strong> em <strong>" +
    esc(localTxt) +
    "</strong></p>" +
    acoes +
    "</div>" +
    blocoMm +
    blocoCmp +
    blocoGraf +
    blocoCartouf +
    htmlRanking(resultado) +
    "</div>"
  );
}

function lerLocalDoSelect(valor: string): LocalPesquisa {
  if (!valor || valor === "brasil") return { tipo: "brasil" };
  if (valor.startsWith("regiao:"))
    return { tipo: "regiao", slug: valor.slice(7) };
  if (valor.startsWith("uf:")) return { tipo: "uf", uf: valor.slice(3) };
  if (valor.startsWith("municipio:"))
    return { tipo: "municipio", codigo: valor.slice(10) };
  return { tipo: "brasil" };
}

function lerCompararDoSelect(
  valor: string,
  local: LocalPesquisa,
): LocalPesquisa | null {
  if (!valor) return null;
  const segundo = lerLocalDoSelect(valor);
  return locaisIguais(segundo, local) ? null : segundo;
}

function estadoDosControles(
  base: EstadoPesquisa,
  root: HTMLElement,
): EstadoPesquisa {
  const sel = (id: string) =>
    (root.querySelector("#" + id) as HTMLSelectElement | null)?.value ?? "";
  const inp = (id: string) =>
    (root.querySelector("#" + id) as HTMLInputElement | null)?.value ?? "";
  const marca = sel("pq-marca") || null;
  const local = lerLocalDoSelect(sel("pq-escopo"));
  return {
    ...base,
    local,
    comparar: lerCompararDoSelect(sel("pq-comparar"), local),
    tipo: sel("pq-tipo") || null,
    marca,
    modelo: marca ? sel("pq-modelo") || null : null,
    comModelo: !!(
      root.querySelector("#pq-com-modelo") as HTMLInputElement | null
    )?.checked,
    cor: sel("pq-cor") || null,
    combustivel: sel("pq-combustivel") || null,
    anoFab: lerAnoParam(inp("pq-ano-fab") || null),
    anoMod: lerAnoParam(inp("pq-ano-mod") || null),
    potencia: sel("pq-potencia") || null,
    especie: sel("pq-especie") || null,
    eixos: sel("pq-eixos") || null,
    restricao: sel("pq-restricao") || null,
  };
}

function ligarControles(
  container: HTMLElement,
  dados: Dados,
  e: EstadoPesquisa,
  extras: DadosPesquisaExtras,
  resultado: ResultadoPesquisa,
  comparativo: ComparativoPesquisa | null = null,
): void {
  const aoMudar = () => irPara(estadoDosControles(e, container));

  for (const id of [
    "pq-escopo",
    "pq-comparar",
    "pq-tipo",
    "pq-marca",
    "pq-modelo",
    "pq-cor",
    "pq-combustivel",
    "pq-potencia",
    "pq-especie",
    "pq-eixos",
    "pq-restricao",
  ]) {
    container.querySelector("#" + id)?.addEventListener("change", aoMudar);
  }
  container
    .querySelector("#pq-com-modelo")
    ?.addEventListener("change", aoMudar);

  const aplicarAno = () => aoMudar();
  for (const id of ["pq-ano-fab", "pq-ano-mod"]) {
    const el = container.querySelector("#" + id);
    el?.addEventListener("change", aplicarAno);
    el?.addEventListener("keydown", (ev) => {
      if ((ev as KeyboardEvent).key === "Enter") {
        ev.preventDefault();
        aplicarAno();
      }
    });
  }

  container.querySelector("[data-pq-limpar]")?.addEventListener("click", () => {
    irPara(limparFiltrosPesquisa(e));
  });

  ligarMaisAcoesPesquisa(container);

  container
    .querySelector("[data-pq-trocar-locais]")
    ?.addEventListener("click", () => {
      irPara(trocarLocaisPesquisa(e));
    });

  container
    .querySelector("[data-pq-limpar-comparar]")
    ?.addEventListener("click", () => {
      irPara({ ...e, comparar: null });
    });

  container
    .querySelector("[data-pq-limpar-historico]")
    ?.addEventListener("click", () => {
      limparPesquisaHistorico();
      const bloco = container.querySelector("[data-pq-historico]");
      bloco?.remove();
    });

  for (const btn of container.querySelectorAll("[data-pq-remover-historico]")) {
    btn.addEventListener("click", (ev) => {
      ev.preventDefault();
      ev.stopPropagation();
      const href =
        (btn as HTMLElement).getAttribute("data-pq-remover-historico") ?? "";
      if (!href) return;
      const next = removerPesquisaHistorico(href);
      const item = btn.closest(".pq-recente-item");
      item?.remove();
      if (next.length === 0) {
        container.querySelector("[data-pq-historico]")?.remove();
      }
    });
  }

  for (const btn of container.querySelectorAll("[data-pq-remover]")) {
    btn.addEventListener("click", () => {
      const id = (btn as HTMLElement).dataset.pqRemover as IdChipPesquisa;
      irPara(removerChipFiltro(e, id));
    });
  }

  const cidadeEl = container.querySelector("#pq-cidade");
  if (cidadeEl instanceof HTMLElement) {
    criarBusca(cidadeEl, criarIndice(dados.municipios), {
      id: "pq-busca-cidade",
      rotulo: "Município",
      aoEscolher: (item) => {
        if (!item.codigo) return;
        const local: LocalPesquisa = {
          tipo: "municipio",
          codigo: item.codigo,
        };
        irPara({
          ...e,
          local,
          comparar:
            e.comparar && locaisIguais(e.comparar, local) ? null : e.comparar,
        });
      },
    });
  }

  const botaoMinhaCidade = container.querySelector<HTMLButtonElement>(
    "[data-pq-minha-cidade]",
  );
  if (botaoMinhaCidade) {
    botaoMinhaCidade.addEventListener("click", () => {
      if (botaoMinhaCidade.getAttribute("aria-busy") === "true") return;
      void import("./minha-cidade").then(async (mod) => {
        mod.definirEstadoBotaoLocalizando(botaoMinhaCidade, true);
        try {
          const { municipiosGeoJSON } = await import("./dados-geo");
          const malha = municipiosGeoJSON(dados.topo);
          const r = await mod.localizarMinhaCidade(malha);
          if (!r.ok) {
            mod.avisarMinhaCidade(mod.mensagemFalha(r.motivo));
            return;
          }
          if (!dados.municipios[r.codigo]) {
            mod.avisarMinhaCidade(mod.MSG_FALHA_MALHA);
            return;
          }
          const local: LocalPesquisa = {
            tipo: "municipio",
            codigo: r.codigo,
          };
          mod.avisarMinhaCidade(
            mod.mensagemLocalizado(r.codigo, dados.municipios),
          );
          irPara({
            ...e,
            local,
            comparar:
              e.comparar && locaisIguais(e.comparar, local) ? null : e.comparar,
          });
        } catch {
          mod.avisarMinhaCidade(mod.MSG_FALHA_MALHA);
        } finally {
          if (botaoMinhaCidade.isConnected) {
            mod.definirEstadoBotaoLocalizando(botaoMinhaCidade, false);
          }
        }
      });
    });
  }

  const cidadeCmpEl = container.querySelector("#pq-cidade-comparar");
  if (cidadeCmpEl instanceof HTMLElement) {
    criarBusca(cidadeCmpEl, criarIndice(dados.municipios), {
      id: "pq-busca-cidade-comparar",
      rotulo: "Município para comparar",
      aoEscolher: (item) => {
        if (!item.codigo) return;
        const segundo: LocalPesquisa = {
          tipo: "municipio",
          codigo: item.codigo,
        };
        irPara({
          ...e,
          comparar: locaisIguais(segundo, e.local) ? null : segundo,
        });
      },
    });
  }

  ligarBuscaRapidaAutocomplete(container, dados, e, extras);

  ligarGaleriaExemplosPesquisa(
    container,
    dados,
    e,
    irPara,
    catalogoComMunicipios(dados, extras.indice),
  );

  container
    .querySelector("[data-pq-copiar-consulta]")
    ?.addEventListener("click", () => {
      const url =
        window.location.origin +
        window.location.pathname +
        window.location.search +
        hashPesquisa(e);
      void compartilharRota({
        titulo: document.title,
        texto: document.title,
        url,
      });
    });

  container.querySelector("[data-pq-csv]")?.addEventListener("click", () => {
    const rotulo = rotuloLocalPesquisa(e.local, {
      ufs: dados.meta.ufs,
      municipios: dados.municipios,
    });
    const rotuloB = e.comparar
      ? rotuloLocalPesquisa(e.comparar, {
          ufs: dados.meta.ufs,
          municipios: dados.municipios,
        })
      : null;
    baixarCsvPesquisa(e, resultado, rotulo, {
      comparativo,
      rotuloComparar: rotuloB,
      mes: dados.frota.mes,
    });
  });

  if (resultado.modo !== "vazio") {
    const localTxt = rotuloLocalPesquisa(e.local, {
      ufs: dados.meta.ufs,
      municipios: dados.municipios,
    });
    const marcaIndice = extras.indice?.marcas.find((m) => m.slug === e.marca);
    const modeloIndice =
      marcaIndice && e.modelo
        ? extras.indice?.modelos.find(
            (m) => m.marca === marcaIndice.id && m.slug === e.modelo,
          )
        : undefined;
    const tituloConsulta = rotuloConsultaPesquisa(e, {
      tipos: dados.meta.tipos,
      ufs: dados.meta.ufs,
      municipios: dados.municipios,
      metaDim: extras.metaDim,
      nomeMarca: marcaIndice?.nome,
      nomeModelo: modeloIndice?.nome ?? null,
    });
    ligarCartaoImagem(container, async (api) => {
      const metricas =
        resultado.modo === "unico"
          ? [
              {
                rotulo: "Total oficial",
                valor: formatarInteiro(resultado.kpi.total),
              },
              {
                rotulo: "% da frota local",
                valor: formatarPctFrotaPesquisa(resultado.kpi.pct),
              },
              {
                rotulo: "Por 1.000 hab.",
                valor: porMilTxt(resultado.kpi.porMil),
              },
            ]
          : resultado.kpis.slice(0, 4).map((k) => ({
              rotulo: k.criterio.rotulo,
              valor: formatarInteiro(k.total),
              detalhe: formatarPctFrotaPesquisa(k.pct),
            }));
      const payload = api.montarPayloadPesquisa({
        titulo: tituloConsulta || localTxt,
        subtitulo: `Resultados oficiais em ${localTxt}`,
        metricas,
        mes: dados.frota.mes,
        partesArquivo: ["pesquisa", tituloConsulta || localTxt],
      });
      if (!payload) return "falhou";
      return api.gerarECompartilharCartao(payload);
    });
  }

  ligarCartogramaPesquisa(container, e);
}

const DEBOUNCE_SUGESTOES_MS = 160;

/** Combobox acessível da busca rápida (listbox + setas/Enter/Esc). */
function ligarBuscaRapidaAutocomplete(
  container: HTMLElement,
  dados: Dados,
  e: EstadoPesquisa,
  extras: DadosPesquisaExtras,
): void {
  const buscaRapida = container.querySelector(
    "#pq-busca-rapida",
  ) as HTMLInputElement | null;
  const lista = container.querySelector(
    "#pq-busca-sugestoes",
  ) as HTMLElement | null;
  if (!buscaRapida || !lista) return;

  /** Catálogo vivo: incorpora marcas/modelos do índice mm quando ele chega. */
  const catDe = () => catalogoComMunicipios(dados, extras.indice);
  const ctxSug: CtxRotulosSugestao = {
    ...ctxRotulosSugestao(dados, extras.metaDim),
    comModelo: e.comModelo,
  };
  let sugestoes: SugestaoPesquisa[] = [];
  let ativo = -1;
  let debounceTimer = 0;
  const ctxParser = {
    tipos: dados.meta.tipos,
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
  };

  const aplicarFiltrosOuExclusivos = (
    filtros: ReturnType<typeof parsearBuscaRapida>,
    q: string,
  ) => {
    const hrefExc = hrefExclusivosDoParser(filtros);
    if (hrefExc) {
      if (window.location.hash !== hrefExc) window.location.hash = hrefExc;
      return;
    }
    const proximo = aplicarFiltrosParser(e, filtros, ctxParser);
    proximo.q = q.slice(0, 120);
    irPara(proximo);
  };

  const aplicarTexto = (texto: string) => {
    const t = texto.trim();
    if (!t) return;
    // Comparar / ranking / evolução: mesma rota que Ctrl+K (antes do parser local).
    const hrefEstrutural = hrefIntencaoEstruturalPesquisa(
      t,
      dados,
      extras.indice,
    );
    if (hrefEstrutural) {
      if (window.location.hash !== hrefEstrutural) {
        window.location.hash = hrefEstrutural;
      }
      return;
    }
    aplicarFiltrosOuExclusivos(parsearBuscaRapida(t, catDe()), t);
  };

  const aplicarSugestao = (s: SugestaoPesquisa) => {
    if (s.tipo === "aplicar") {
      aplicarFiltrosOuExclusivos(s.filtros, buscaRapida.value.trim());
      return;
    }
    const texto = s.texto ?? buscaRapida.value;
    // Completar: mescla o que já foi digitado com o filtro da sugestão.
    const ja = parsearBuscaRapida(buscaRapida.value, catDe());
    const mesclado = aplicarFiltrosParser(
      aplicarFiltrosParser(e, ja, ctxParser),
      s.filtros,
      ctxParser,
    );
    const hrefExc = hrefExclusivosDoParser({
      ...ja,
      ...s.filtros,
      resto: [],
      exclusivos: s.filtros.exclusivos ?? ja.exclusivos,
    });
    if (hrefExc) {
      if (window.location.hash !== hrefExc) window.location.hash = hrefExc;
      return;
    }
    mesclado.q = texto.slice(0, 120);
    irPara(mesclado);
  };

  const fecharLista = () => {
    sugestoes = [];
    ativo = -1;
    lista.hidden = true;
    lista.innerHTML = "";
    buscaRapida.removeAttribute("aria-activedescendant");
    buscaRapida.setAttribute("aria-expanded", "false");
  };

  const pintarLista = () => {
    if (sugestoes.length === 0) {
      fecharLista();
      return;
    }
    lista.hidden = false;
    buscaRapida.setAttribute("aria-expanded", "true");
    lista.innerHTML = htmlListaSugestoesPesquisa(sugestoes, ativo);
    if (ativo >= 0) {
      buscaRapida.setAttribute(
        "aria-activedescendant",
        "pq-sug-" + String(ativo),
      );
    } else {
      buscaRapida.removeAttribute("aria-activedescendant");
    }
  };

  const atualizarSugestoes = () => {
    sugestoes = gerarSugestoesPesquisa(buscaRapida.value, catDe(), ctxSug);
    // Sem pré-selecionar a 1ª opção — Enter/Buscar usam o texto digitado
    // até o usuário destacar uma sugestão com ↑/↓.
    ativo = indiceAtivoSugestoesAposAtualizar(sugestoes.length);
    pintarLista();
  };

  const agendarSugestoes = () => {
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(
      atualizarSugestoes,
      DEBOUNCE_SUGESTOES_MS,
    );
  };

  const submeterBuscaRapida = () => {
    if (
      submitBuscaRapidaUsaSugestao(!lista.hidden, ativo) &&
      sugestoes[ativo]
    ) {
      aplicarSugestao(sugestoes[ativo]!);
      fecharLista();
      return;
    }
    aplicarTexto(buscaRapida.value);
    fecharLista();
  };

  buscaRapida.addEventListener("input", agendarSugestoes);
  buscaRapida.addEventListener("focus", () => {
    if (buscaRapida.value.trim()) atualizarSugestoes();
  });

  buscaRapida.addEventListener("keydown", (ev) => {
    const key = ev.key;
    if (key === "ArrowDown") {
      if (!sugestoes.length) {
        atualizarSugestoes();
        if (!sugestoes.length) return;
      }
      ev.preventDefault();
      ativo = moverIndiceSugestaoPesquisa(ativo, 1, sugestoes.length);
      pintarLista();
      return;
    }
    if (key === "ArrowUp") {
      if (!sugestoes.length) {
        atualizarSugestoes();
        if (!sugestoes.length) return;
      }
      ev.preventDefault();
      ativo = moverIndiceSugestaoPesquisa(ativo, -1, sugestoes.length);
      pintarLista();
      return;
    }
    if (key === "Escape") {
      if (!lista.hidden) {
        ev.preventDefault();
        fecharLista();
      }
      return;
    }
    if (key === "Enter") {
      ev.preventDefault();
      submeterBuscaRapida();
    }
  });

  lista.addEventListener("mousedown", (ev) => {
    const alvo = (ev.target as HTMLElement | null)?.closest?.(
      "[data-pq-sug]",
    ) as HTMLElement | null;
    if (!alvo) return;
    ev.preventDefault();
    const i = Number(alvo.dataset.pqSug);
    if (!Number.isInteger(i) || !sugestoes[i]) return;
    aplicarSugestao(sugestoes[i]!);
    fecharLista();
  });

  buscaRapida.addEventListener("blur", () => {
    // Atraso leve para permitir mousedown na sugestão antes de fechar.
    window.setTimeout(() => {
      if (container.contains(document.activeElement)) return;
      fecharLista();
    }, 120);
  });

  // No mobile o listbox absoluto pode sobrepor o botão; z-index em
  // .pq-buscar-btn (pesquisa-moderna.css ≤600px) garante que o clique
  // chegue aqui em vez de numa sugestão.
  container
    .querySelector("[data-pq-aplicar-busca]")
    ?.addEventListener("click", () => {
      submeterBuscaRapida();
    });
}

/** Menu “Exportar / Ações”: popover nativo + teclado (padrão município). */
function ligarMaisAcoesPesquisa(container: HTMLElement): void {
  const trigger = container.querySelector<HTMLButtonElement>(
    "[data-pq-mais-acoes]",
  );
  const menu = container.querySelector<HTMLElement>(
    "[data-pq-mais-acoes-menu]",
  );
  if (!trigger || !menu) return;
  if (trigger.dataset.pqMaisLigado === "1") return;
  trigger.dataset.pqMaisLigado = "1";

  const itens = () =>
    Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter(
      (el) => !el.hasAttribute("disabled"),
    );

  const syncExpanded = () => {
    const aberto =
      typeof menu.matches === "function" && menu.matches(":popover-open");
    trigger.setAttribute("aria-expanded", aberto ? "true" : "false");
  };

  menu.addEventListener("toggle", (ev) => {
    syncExpanded();
    const te = ev as ToggleEvent;
    if (te.newState !== "open") return;
    if (trigger.dataset.pqMaisTeclado === "1") {
      trigger.dataset.pqMaisTeclado = "";
      itens()[0]?.focus();
    }
  });

  trigger.addEventListener("keydown", (ev) => {
    if (ev.key !== "ArrowDown") return;
    ev.preventDefault();
    trigger.dataset.pqMaisTeclado = "1";
    if (!menu.matches(":popover-open")) {
      try {
        menu.showPopover();
      } catch {
        trigger.click();
      }
    } else {
      itens()[0]?.focus();
    }
  });

  menu.addEventListener("keydown", (ev) => {
    const items = itens();
    if (!items.length) return;
    const atual = document.activeElement as HTMLElement | null;
    const i = atual ? items.indexOf(atual) : -1;
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      items[(i + 1) % items.length]?.focus();
    } else if (ev.key === "ArrowUp") {
      ev.preventDefault();
      items[(i - 1 + items.length) % items.length]?.focus();
    } else if (ev.key === "Home") {
      ev.preventDefault();
      items[0]?.focus();
    } else if (ev.key === "End") {
      ev.preventDefault();
      items[items.length - 1]?.focus();
    } else if (ev.key === "Escape") {
      ev.preventDefault();
      try {
        menu.hidePopover();
      } catch {
        /* popover indisponível */
      }
      trigger.focus();
    }
  });

  menu.addEventListener("click", (ev) => {
    const item = (ev.target as Element | null)?.closest?.('[role="menuitem"]');
    if (!item || item.tagName !== "BUTTON") return;
    queueMicrotask(() => {
      try {
        menu.hidePopover();
      } catch {
        /* ignore */
      }
      trigger.setAttribute("aria-expanded", "false");
    });
  });
}

/** Clique no cartograma atualiza `?local=` (UF ↔ Brasil/região). */
function ligarCartogramaPesquisa(
  container: HTMLElement,
  e: EstadoPesquisa,
): void {
  const secao = container.querySelector<HTMLElement>("[data-pq-cartouf-secao]");
  if (!secao) return;
  const cartouf = secao.querySelector<HTMLElement>("[data-cartouf]");
  if (!cartouf) return;
  const paiBruto = secao.getAttribute("data-pq-cartouf-pai") || "brasil";
  const localPai = lerLocalDoSelect(paiBruto);

  ligarCartogramaUf(cartouf, {
    ufInicial: e.local.tipo === "uf" ? e.local.uf : "",
    statusSemFiltro: STATUS_SEM_FILTRO_PESQUISA_UF,
    acaoFiltro: ACAO_FILTRO_PESQUISA_UF,
    onFiltro: (uf) => {
      if (!uf) {
        irPara({
          ...e,
          local: localPai,
          comparar:
            e.comparar && locaisIguais(e.comparar, localPai)
              ? null
              : e.comparar,
        });
        return;
      }
      const local: LocalPesquisa = { tipo: "uf", uf };
      irPara({
        ...e,
        local,
        comparar:
          e.comparar && locaisIguais(e.comparar, local) ? null : e.comparar,
      });
    },
  });
}

/** Renderiza a página de pesquisa avançada. */
export async function renderizarPesquisa(
  container: HTMLElement,
  dados: Dados,
): Promise<void> {
  const id = ++renderAtual;
  container.dataset.pqAba = String(id);
  container.innerHTML = renderizarSkeletonPagina({ kpis: 3, linhas: 6 });

  const e0 = lerEstado(dados);
  const extras = await carregarExtras(e0, dados);
  if (container.dataset.pqAba !== String(id)) return;

  const marcasValidas = extras.indice
    ? new Set(extras.indice.marcas.map((m) => m.slug))
    : undefined;
  const e = lerEstado(dados, marcasValidas);

  // Abertura direta `#/pesquisa?q=…` sem filtros estruturados: interpreta a
  // consulta natural (mesmo parser do submit) e navega uma vez — evita ficar
  // em "Escolha um filtro acima…" até Enter/Buscar, sem loop de hashchange.
  // Intenções NL estruturais (comparar / ranking / evolução) têm prioridade.
  if (soConsultaNaturalPendente(e)) {
    const hrefEstrutural = hrefIntencaoEstruturalPesquisa(
      e.q,
      dados,
      extras.indice,
    );
    if (hrefEstrutural && hrefEstrutural !== window.location.hash) {
      window.location.hash = hrefEstrutural;
      return;
    }
  }
  const destinoNatural = hashConsultaNaturalPendente(
    e,
    catalogoComMunicipios(dados, extras.indice),
    {
      tipos: dados.meta.tipos,
      ufs: dados.meta.ufs,
      municipios: dados.municipios,
    },
  );
  if (destinoNatural && destinoNatural !== window.location.hash) {
    window.location.hash = destinoNatural;
    return;
  }

  const resultado = calcularResultadoPesquisa(e, dados, extras);
  const comparativo = calcularComparativoPesquisa(e, dados, extras);
  const grafico = dadosGraficoPesquisa(e, dados, extras);
  const cartouf = totaisUfCartogramaPesquisa(e, dados, extras);

  const localTxt = rotuloLocalPesquisa(e.local, {
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
  });
  const nomeMarca = extras.indice?.marcas.find((m) => m.slug === e.marca)?.nome;
  const nomeModelo = e.modelo
    ? extras.indice?.modelos.find((m) => m.slug === e.modelo)?.nome
    : null;
  const critsSeo = criteriosAtivos(e, {
    tipos: dados.meta.tipos,
    metaDim: extras.metaDim,
    nomeMarca,
    nomeModelo,
  });
  const hrefConsulta = hashPesquisa(e);
  if (critsSeo.length > 0 || e.local.tipo !== "brasil" || e.comparar) {
    adicionarPesquisaHistorico({
      rotulo: rotuloConsultaPesquisa(e, {
        tipos: dados.meta.tipos,
        ufs: dados.meta.ufs,
        municipios: dados.municipios,
        metaDim: extras.metaDim,
        nomeMarca,
        nomeModelo,
      }),
      href: hrefConsulta,
    });
  }

  // SEO dinâmico: ?q= tem prioridade; senão filtros estruturados com nomes reais.
  // Não sobrescreve document.title com título genérico via tituloPagina.
  const nomeModeloSeo = nomeModelo
    ? nomeModeloSeoSeguro(nomeModelo, e.modelo ?? "")
    : "";
  const ctxSeo: ContextoSeoMetadados = {
    ...filtrosPesquisaDoHash(hrefConsulta),
    ...(e.q.trim() ? { consultaPesquisa: e.q.trim() } : {}),
    ...(nomeMarca ? { nomeMarca } : {}),
    ...(nomeModeloSeo ? { nomeModelo: nomeModeloSeo } : {}),
  };
  if (e.local.tipo === "municipio") {
    const m = dados.municipios[e.local.codigo];
    if (m) {
      ctxSeo.nomeMunicipio = m.nome;
      ctxSeo.uf = m.uf;
      ctxSeo.localPesquisa = serializarLocal(e.local) ?? undefined;
    }
  } else if (e.local.tipo === "uf") {
    ctxSeo.uf = e.local.uf;
    ctxSeo.nomeEstado = dados.meta.ufs[e.local.uf] || e.local.uf;
    ctxSeo.localPesquisa = serializarLocal(e.local) ?? undefined;
  } else if (e.local.tipo === "regiao") {
    const reg = regiaoPorSlug(e.local.slug);
    if (reg) ctxSeo.nomeRegiaoExclusivos = reg.nome;
    ctxSeo.localPesquisa = serializarLocal(e.local) ?? undefined;
  }
  aplicarMetaSeo(metaPorRota({ pagina: "pesquisa" }, ctxSeo));

  const temResultado = resultado.modo !== "vazio";
  const htmlHistorico = htmlHistoricoPesquisa(lerPesquisaHistorico(), {
    comModelo: e.comModelo,
  });
  const temHistorico = htmlHistorico.length > 0;
  const atalhos =
    '<section class="pq-atalhos' +
    (temResultado ? " pq-atalhos-com-resultado" : "") +
    '" data-pq-atalhos aria-label="Sugestões e recentes">' +
    htmlHistorico +
    htmlGaleriaExemplosPesquisa(e, {
      temHistorico,
      ctx: {
        tipos: dados.meta.tipos,
        ufs: dados.meta.ufs,
        municipios: dados.municipios,
      },
      catalogo: catalogoComMunicipios(dados, extras.indice),
    }) +
    "</section>";

  container.innerHTML =
    '<div class="pq-moderna">' +
    '<nav class="pq-voltar pq-breadcrumb" aria-label="Você está em">' +
    '<a class="pq-breadcrumb-link" href="' +
    esc(linkMapa()) +
    '" data-voltar>Início</a>' +
    '<span class="pq-breadcrumb-sep" aria-hidden="true">›</span>' +
    '<span class="pq-breadcrumb-atual" aria-current="page">Pesquisar</span>' +
    '<span class="pq-breadcrumb-meta sub-data">Dados de ' +
    esc(formatarMes(dados.frota.mes)) +
    "</span></nav>" +
    '<header class="pq-hero municipio-cabecalho">' +
    '<h2 class="municipio-titulo pq-hero-titulo">Pesquisa</h2>' +
    '<p class="municipio-sub pq-hero-sub">Totais oficiais do SENATRAN · ' +
    esc(localTxt) +
    "</p></header>" +
    '<search class="pq-hero-busca" aria-label="Busca da frota">' +
    '<div class="pq-busca-rapida-wrap">' +
    '<label class="sr-only" for="pq-busca-rapida">Busca rápida</label>' +
    '<div class="pq-busca-rapida-campo">' +
    '<input type="search" id="pq-busca-rapida" class="pq-busca-rapida" placeholder="Ex.: comparar sp e rj, ferrari vs porsche" value="' +
    esc(e.q) +
    '" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="pq-busca-sugestoes" aria-haspopup="listbox">' +
    '<div id="pq-busca-sugestoes" class="pq-busca-sugestoes ac-lista" role="listbox" aria-label="Sugestões de busca" hidden></div>' +
    "</div>" +
    '<button type="button" class="pq-buscar-btn" data-pq-aplicar-busca>Buscar</button>' +
    "</div>" +
    controles(dados, e, extras.metaDim, extras.indice) +
    "</search>" +
    chipsCriteriosHtml(e, dados, extras.metaDim, extras.indice) +
    atalhos +
    htmlResultado(e, dados, resultado, extras, comparativo, grafico, cartouf) +
    "</div>";

  ligarControles(container, dados, e, extras, resultado, comparativo);
  consumirScrollAposExemplo(container);

  // Pré-aquece o índice mm em segundo plano (selects/autocomplete) sem
  // bloquear o primeiro render quando a consulta não usa marca/modelo.
  if (!extras.indice) {
    void carregarIndice()
      .then((indice) => {
        if (container.dataset.pqAba !== String(id)) return;
        const sel = container.querySelector(
          "#pq-marca",
        ) as HTMLSelectElement | null;
        if (!sel || sel.options.length > 1) return;
        const atual = sel.value;
        const marcas = indice.marcas
          .filter(
            (m) =>
              m.grupo !== "sem_informacao" &&
              m.slug !== "sem-informacao" &&
              !eModeloSemInformacao(m),
          )
          .slice()
          .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
        sel.innerHTML =
          '<option value="">Qualquer marca</option>' +
          marcas
            .map(
              (m) =>
                '<option value="' +
                esc(m.slug) +
                '"' +
                (m.slug === atual ? " selected" : "") +
                ">" +
                esc(m.nome) +
                "</option>",
            )
            .join("");
        extras.indice = indice;
      })
      .catch(() => {
        /* silencioso: autocomplete continua com catálogo embutido */
      });
  }
}
