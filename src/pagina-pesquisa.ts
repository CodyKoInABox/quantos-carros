/**
 * Página `#/pesquisa`: consulta avançada da frota (filtros + resultados oficiais).
 */

import { criarIndice, normalizar } from "./busca";
import { criarBusca } from "./busca-ui";
import { botaoCopiarLink, copiarTexto } from "./copiar-link";
import { criarBotaoFavorito, itemFavoritoPesquisa } from "./favoritos";
import { baixarCsv } from "./csv";
import type { Dados } from "./dados";
import {
  carregarMetaDim,
  carregarNacionalDim,
  carregarUfDim,
  type MetaDim,
} from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { esc } from "./html";
import { botaoImprimir } from "./imprimir";
import { carregarIndice, carregarMarca, type IndiceMM } from "./mm";
import { montarGeografia } from "./mm-geo-base";
import {
  catalogoPadraoParser,
  parsearBuscaRapida,
  type CatalogoParser,
} from "./pesquisa-parser";
import {
  NOTA_PLANILHAS_SEPARADAS,
  PRESETS_PESQUISA,
  TOP_N,
  aplicarFiltrosParser,
  aplicarPresetPesquisa,
  buscaMapaDaPesquisa,
  calcularResultadoPesquisa,
  criteriosAtivos,
  csvResultadoPesquisa,
  hashPesquisa,
  lerAnoParam,
  lerEstadoPesquisa,
  limparFiltrosPesquisa,
  nomeArquivoCsvPesquisa,
  opcoesDimensao,
  quantidadeCriterios,
  removerCriterio,
  rotuloLocalPesquisa,
  serializarAno,
  type CriterioAtivo,
  type DadosPesquisaExtras,
  type EstadoPesquisa,
  type FaixaAno,
  type IdCriterio,
  type LocalPesquisa,
  type ResultadoPesquisa,
} from "./pesquisa";
import { REGIOES } from "./regiao-estado-base";
import { hashMarca, hashModelo, hashMunicipio } from "./rotas";
import { ordenarTipos } from "./selecao";
import { URL_CANONICA, aplicarMetaSeo } from "./seo-meta";
import { renderizarSkeletonPagina } from "./skeleton";
import { tituloPagina } from "./titulos";

const pct2 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

let renderAtual = 0;

function pctTxt(v: number | null): string {
  return v === null ? "–" : pct2.format(v) + "%";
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
  if (indice) {
    for (const m of indice.marcas) {
      if (!marcas.has(m.slug))
        marcas.set(m.slug, [normalizar(m.nome), normalizar(m.slug)]);
    }
  }
  return { ...base, municipios, marcas };
}

async function carregarExtras(
  e: EstadoPesquisa,
  dados: Dados,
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
    carregarIndice().catch(() => null),
  ]);

  let ufDim = null;
  if (
    metaDim &&
    (e.local.tipo === "municipio" ||
      (e.local.tipo === "uf" && (e.anoFab !== null || e.anoMod !== null)))
  ) {
    const uf =
      e.local.tipo === "municipio"
        ? dados.municipios[e.local.codigo]?.uf
        : e.local.uf;
    if (uf) ufDim = await carregarUfDim(uf).catch(() => null);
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

  return { metaDim, nacional, ufDim, mapas, indice, arquivoMarca, geo };
}

function chipsPresets(e: EstadoPesquisa): string {
  return (
    '<div class="pq-presets rm-presets" role="group" aria-label="Consultas prontas">' +
    PRESETS_PESQUISA.map((p) => {
      const href = hashPesquisa(aplicarPresetPesquisa(e, p));
      return (
        '<a class="preset-chip" href="' +
        esc(href) +
        '">' +
        esc(p.rotulo) +
        "</a>"
      );
    }).join("") +
    "</div>"
  );
}

function chipsCriteriosHtml(
  e: EstadoPesquisa,
  dados: Dados,
  metaDim: MetaDim | null,
  indice: IndiceMM | null,
): string {
  const crits = criteriosAtivos(e, {
    tipos: dados.meta.tipos,
    metaDim,
    nomeMarca: indice?.marcas.find((m) => m.slug === e.marca)?.nome,
    nomeModelo: e.modelo
      ? indice?.modelos.find((m) => m.slug === e.modelo)?.nome
      : null,
  });
  if (crits.length === 0) return "";
  return (
    '<div class="pq-chips-ativos" role="list" aria-label="Filtros ativos">' +
    crits
      .map(
        (c) =>
          '<button type="button" class="pq-chip-filtro" role="listitem" data-pq-remover="' +
          esc(c.id) +
          '" aria-label="Remover filtro ' +
          esc(c.rotulo) +
          '">' +
          esc(c.rotulo) +
          ' <span aria-hidden="true">×</span></button>',
      )
      .join("") +
    '<button type="button" class="filtro-limpar" data-pq-limpar>Limpar filtros</button>' +
    "</div>"
  );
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

function controles(
  dados: Dados,
  e: EstadoPesquisa,
  metaDim: MetaDim | null,
  indice: IndiceMM | null,
): string {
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

  return (
    '<div class="pq-controles lista-controles">' +
    '<fieldset class="pq-fieldset"><legend>Onde</legend>' +
    '<label>Escopo <select id="pq-escopo" aria-label="Escopo geográfico">' +
    '<option value=""' +
    (e.local.tipo === "brasil" ? " selected" : "") +
    ">Brasil</option>" +
    REGIOES.map(
      (r) =>
        '<option value="regiao:' +
        r.slug +
        '"' +
        (e.local.tipo === "regiao" && e.local.slug === r.slug
          ? " selected"
          : "") +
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
          (e.local.tipo === "uf" && e.local.uf === s ? " selected" : "") +
          ">" +
          esc(n) +
          " (" +
          s +
          ")</option>",
      )
      .join("") +
    munOpt +
    "</select></label>" +
    '<div id="pq-cidade" class="pq-cidade-busca"></div>' +
    "</fieldset>" +
    '<fieldset class="pq-fieldset"><legend>O quê</legend>' +
    '<label>Tipo de veículo <select id="pq-tipo" aria-label="Tipo de veículo">' +
    opcoesSelect(
      tipos.map((t) => ({ valor: t.coluna, rotulo: t.rotulo })),
      e.tipo,
      "Qualquer tipo",
    ) +
    "</select></label>" +
    '<label>Marca <select id="pq-marca" aria-label="Marca">' +
    opcoesSelect(
      marcas.map((m) => ({ valor: m.slug, rotulo: m.nome })),
      e.marca,
      "Qualquer marca",
    ) +
    "</select></label>" +
    (e.marca
      ? '<label>Modelo <select id="pq-modelo" aria-label="Modelo">' +
        opcoesSelect(
          modelosDaMarca.map((m) => ({ valor: m.slug, rotulo: m.nome })),
          e.modelo,
          "Qualquer modelo",
        ) +
        "</select></label>" +
        '<label class="pq-com-modelo"><input type="checkbox" id="pq-com-modelo" data-com-modelo' +
        (e.comModelo ? " checked" : "") +
        "> Ignorar “Sem modelo informado”</label>"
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
    "</fieldset></div>"
  );
}

function htmlKpi(
  total: number,
  pct: number | null,
  porMil: number | null,
): string {
  return (
    '<dl class="resumo pq-resumo">' +
    "<div><dt>Total oficial</dt><dd>" +
    esc(formatarInteiro(total)) +
    "</dd></div>" +
    "<div><dt>% da frota local</dt><dd>" +
    esc(pctTxt(pct)) +
    "</dd></div>" +
    "<div><dt>Por 1.000 hab.</dt><dd>" +
    esc(porMilTxt(porMil)) +
    "</dd></div>" +
    "</dl>"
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
    ')</h3><div class="tabela-rolagem"><table class="tabela tabela-cartoes pq-tabela"><thead><tr>' +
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
            ? esc(l.nome) + ' <span class="pq-uf">' + esc(l.uf) + "</span>"
            : esc(l.nome);
        return (
          '<tr><td data-rotulo="#">' +
          (i + 1) +
          '</td><td data-rotulo="Nome"><a class="cmp-link-cidade" href="' +
          esc(l.hash) +
          '">' +
          nome +
          '</a></td><td class="num" data-rotulo="Veículos">' +
          esc(formatarInteiro(l.qtd)) +
          '</td><td class="num" data-rotulo="% frota">' +
          esc(pctTxt(l.pct)) +
          '</td><td class="num" data-rotulo="/1.000">' +
          esc(porMilTxt(l.porMil)) +
          '</td><td class="barra-celula"><span class="barra" style="width:' +
          largura +
          '%"></span></td></tr>'
        );
      })
      .join("") +
    "</tbody></table></div></section>"
  );
}

function htmlResultado(
  e: EstadoPesquisa,
  dados: Dados,
  resultado: ResultadoPesquisa,
  metaDim: MetaDim | null,
  indice: IndiceMM | null,
): string {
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
      '<div class="pq-resultado rm-vazio" data-pq-resultado>' +
      "<p>Escolha um filtro acima ou use uma consulta pronta para ver os totais oficiais do SENATRAN em " +
      esc(localTxt) +
      ".</p></div>"
    );
  }

  const mapaBusca = buscaMapaDaPesquisa(e, crits);
  const linkMapa =
    mapaBusca !== null
      ? '<a class="botao-mais" href="' +
        esc(window.location.pathname + mapaBusca) +
        '">Ver no mapa</a>'
      : "";

  let linkDetalhe = "";
  if (crits.length === 1 && crits[0]!.id === "marca" && e.marca) {
    linkDetalhe = e.modelo
      ? '<a class="botao-mais" href="' +
        esc(hashModelo(e.marca, e.modelo)) +
        '">Página do modelo</a>'
      : '<a class="botao-mais" href="' +
        esc(hashMarca(e.marca, { comModelo: e.comModelo })) +
        '">Página da marca</a>';
  } else if (e.local.tipo === "municipio") {
    const m = dados.municipios[e.local.codigo];
    linkDetalhe =
      '<a class="botao-mais" href="' +
      esc(hashMunicipio(e.local.codigo, m?.nome)) +
      '">Página da cidade</a>';
  }

  const hrefConsulta = hashPesquisa(e);
  const tituloFav = tituloFavoritoPesquisa(crits, localTxt);
  const itemFav =
    crits.length > 0 ? itemFavoritoPesquisa(hrefConsulta, tituloFav) : null;
  const botaoFav = itemFav
    ? criarBotaoFavorito(itemFav, undefined, { classeExtra: "botao-mais" }) +
      " "
    : "";

  const acoes =
    '<div class="pq-acoes acoes-pagina">' +
    botaoFav +
    '<button type="button" class="botao-mais" data-pq-copiar-consulta>Copiar link da consulta</button> ' +
    '<button type="button" class="botao-mais" data-pq-csv>Exportar CSV</button> ' +
    linkMapa +
    (linkMapa && linkDetalhe ? " " : "") +
    linkDetalhe +
    "</div>";

  if (resultado.modo === "multiplo") {
    return (
      '<div class="pq-resultado" data-pq-resultado>' +
      '<p class="pq-escopo-rotulo">Resultados oficiais em <strong>' +
      esc(localTxt) +
      "</strong></p>" +
      acoes +
      '<p class="nota pq-nota-planilhas" role="note">' +
      esc(NOTA_PLANILHAS_SEPARADAS) +
      '</p><div class="pq-grade-multi">' +
      resultado.kpis
        .map(
          (k) =>
            '<article class="pq-card-criterio"><h3>' +
            esc(k.criterio.rotulo) +
            "</h3>" +
            htmlKpi(k.total, k.pct, k.porMil) +
            "</article>",
        )
        .join("") +
      "</div></div>"
    );
  }

  return (
    '<div class="pq-resultado" data-pq-resultado>' +
    '<p class="pq-escopo-rotulo"><strong>' +
    esc(resultado.kpi.criterio.rotulo) +
    "</strong> em <strong>" +
    esc(localTxt) +
    "</strong></p>" +
    acoes +
    htmlKpi(resultado.kpi.total, resultado.kpi.pct, resultado.kpi.porMil) +
    htmlRanking(resultado) +
    "</div>"
  );
}

function lerLocalDoSelect(valor: string): LocalPesquisa {
  if (!valor) return { tipo: "brasil" };
  if (valor.startsWith("regiao:"))
    return { tipo: "regiao", slug: valor.slice(7) };
  if (valor.startsWith("uf:")) return { tipo: "uf", uf: valor.slice(3) };
  if (valor.startsWith("municipio:"))
    return { tipo: "municipio", codigo: valor.slice(10) };
  return { tipo: "brasil" };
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
  return {
    ...base,
    local: lerLocalDoSelect(sel("pq-escopo")),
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
): void {
  const aoMudar = () => irPara(estadoDosControles(e, container));

  for (const id of [
    "pq-escopo",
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

  for (const btn of container.querySelectorAll("[data-pq-remover]")) {
    btn.addEventListener("click", () => {
      const id = (btn as HTMLElement).dataset.pqRemover as IdCriterio;
      irPara(removerCriterio(e, id));
    });
  }

  const cidadeEl = container.querySelector("#pq-cidade");
  if (cidadeEl instanceof HTMLElement) {
    criarBusca(cidadeEl, criarIndice(dados.municipios), {
      id: "pq-busca-cidade",
      rotulo: "Município",
      aoEscolher: (item) => {
        if (!item.codigo) return;
        irPara({
          ...e,
          local: { tipo: "municipio", codigo: item.codigo },
        });
      },
    });
  }

  const buscaRapida = container.querySelector(
    "#pq-busca-rapida",
  ) as HTMLInputElement | null;
  buscaRapida?.addEventListener("keydown", (ev) => {
    if (ev.key !== "Enter") return;
    ev.preventDefault();
    const texto = buscaRapida.value.trim();
    if (!texto) return;
    const cat = catalogoComMunicipios(dados, extras.indice);
    const filtros = parsearBuscaRapida(texto, cat);
    const proximo = aplicarFiltrosParser(e, filtros, {
      tipos: dados.meta.tipos,
      ufs: dados.meta.ufs,
      municipios: dados.municipios,
    });
    proximo.q = texto.slice(0, 120);
    irPara(proximo);
  });
  container
    .querySelector("[data-pq-aplicar-busca]")
    ?.addEventListener("click", () => {
      buscaRapida?.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
      );
    });

  container
    .querySelector("[data-pq-copiar-consulta]")
    ?.addEventListener("click", () => {
      const url =
        window.location.origin +
        window.location.pathname +
        window.location.search +
        hashPesquisa(e);
      void copiarTexto(url);
    });

  container.querySelector("[data-pq-csv]")?.addEventListener("click", () => {
    const rotulo = rotuloLocalPesquisa(e.local, {
      ufs: dados.meta.ufs,
      municipios: dados.municipios,
    });
    baixarCsv(
      nomeArquivoCsvPesquisa(e),
      csvResultadoPesquisa(e, resultado, rotulo),
    );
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
  const resultado = calcularResultadoPesquisa(e, dados, extras);

  const localTxt = rotuloLocalPesquisa(e.local, {
    ufs: dados.meta.ufs,
    municipios: dados.municipios,
  });
  const critsSeo = criteriosAtivos(e, {
    tipos: dados.meta.tipos,
    metaDim: extras.metaDim,
    nomeMarca: extras.indice?.marcas.find((m) => m.slug === e.marca)?.nome,
    nomeModelo: e.modelo
      ? extras.indice?.modelos.find((m) => m.slug === e.modelo)?.nome
      : null,
  });
  const tituloSeo =
    critsSeo.length === 0
      ? tituloPagina("Pesquisa avançada")
      : tituloPagina(
          critsSeo.map((c) => c.rotulo).join(" · ") + " — " + localTxt,
        );
  document.title = tituloSeo;
  const descSeo =
    critsSeo.length === 0
      ? "Pesquisa avançada da frota brasileira: combine localização com tipo, marca, cor, combustível, ano, potência e outras dimensões oficiais da SENATRAN."
      : `Consulta oficial SENATRAN: ${critsSeo.map((c) => c.rotulo).join("; ")} em ${localTxt}. Totais exatos por planilha, sem cruzamentos inventados.`;
  aplicarMetaSeo({
    titulo: tituloSeo,
    descricao: descSeo.slice(0, 300),
    url: URL_CANONICA + hashPesquisa(e),
  });

  container.innerHTML =
    '<p class="pq-voltar"><a href="#/" data-voltar>← Voltar ao mapa</a> · ' +
    botaoCopiarLink() +
    " · " +
    botaoImprimir() +
    ' · <span class="sub-data">Dados de ' +
    esc(formatarMes(dados.frota.mes)) +
    "</span></p>" +
    '<header class="municipio-cabecalho">' +
    '<h2 class="municipio-titulo">Pesquisa avançada</h2>' +
    '<p class="municipio-sub">Consulte totais oficiais do SENATRAN por localização e dimensão da frota. Escopo atual: ' +
    esc(localTxt) +
    ".</p></header>" +
    '<div class="pq-busca-rapida-wrap">' +
    '<label class="sr-only" for="pq-busca-rapida">Busca rápida</label>' +
    '<input type="search" id="pq-busca-rapida" class="pq-busca-rapida" placeholder="Ex.: elétrico Curitiba, vermelha SP, Porsche, 2025 RJ…" value="' +
    esc(e.q) +
    '" autocomplete="off">' +
    '<button type="button" class="botao-mais" data-pq-aplicar-busca>Buscar</button>' +
    "</div>" +
    chipsPresets(e) +
    chipsCriteriosHtml(e, dados, extras.metaDim, extras.indice) +
    controles(dados, e, extras.metaDim, extras.indice) +
    htmlResultado(e, dados, resultado, extras.metaDim, extras.indice);

  ligarControles(container, dados, e, extras, resultado);
}
